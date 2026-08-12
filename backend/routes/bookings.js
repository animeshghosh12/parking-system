const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { verifyToken, verifyAdmin } = require('../middleware/auth');

// Get bookings for current user
router.get('/', verifyToken, async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { user_id: req.user.user_id },
      include: { Slot: { include: { Station: true } }, Vehicle: true }
    });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a booking
router.post('/', verifyToken, async (req, res) => {
  const { vehicle_id, slot_id, booking_type, expected_exit_time, entry_time, booking_date } = req.body;
  try {
    const result = await prisma.$transaction(async (tx) => {
      // Check slot availability
      const slot = await tx.parkingSlot.findUnique({ 
        where: { slot_id: parseInt(slot_id) },
        include: { Station: true }
      });
      if (!slot || slot.status !== 'Available') {
        throw new Error('Slot is not available');
      }

      // Determine rates for 1 hr upfront payment
      let rate = 10;
      if (slot.slot_type === 'Car') rate = slot.Station.car_rate;
      else if (slot.slot_type === 'Bike') rate = slot.Station.bike_rate;
      else if (slot.slot_type === 'EV') rate = slot.Station.ev_rate;
      else if (slot.slot_type === 'Bicycle') rate = slot.Station.bicycle_rate;
      else rate = slot.Station.other_rate;

      const bType = booking_type || 'Live';
      const initialPayment = rate; // 1 hour upfront

      // Update slot status
      await tx.parkingSlot.update({
        where: { slot_id: parseInt(slot_id) },
        data: { status: bType === 'Live' ? 'Occupied' : 'Reserved' }
      });

      // Create booking
      const booking = await tx.booking.create({
        data: {
          user_id: req.user.user_id,
          vehicle_id: parseInt(vehicle_id),
          slot_id: parseInt(slot_id),
          booking_type: bType,
          entry_time: bType === 'Live' ? new Date() : new Date(entry_time),
          expected_exit_time: bType === 'Reservation' ? new Date(expected_exit_time) : null,
          booking_date: new Date(booking_date),
          status: bType === 'Live' ? 'Active' : 'Reserved',
          amount_paid: initialPayment
        }
      });
      return booking;
    });
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Complete Booking and Generate Final Billing
router.post('/:id/complete', verifyToken, async (req, res) => {
  const { id } = req.params;
  
  try {
    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { booking_id: parseInt(id) },
        include: { Slot: { include: { Station: true } }, User: true, Vehicle: true }
      });

      if (!booking || (booking.status !== 'Active' && booking.status !== 'Reserved')) {
        throw new Error('Valid booking not found for completion');
      }

      const exit_time = new Date();
      
      // Compute dynamic fee based on station pricing
      const hours = Math.max(1, Math.ceil(Math.abs(exit_time - new Date(booking.entry_time)) / 36e5));
      
      let rate = 10; // default fallback
      if (booking.Slot.slot_type === 'Car') rate = booking.Slot.Station.car_rate;
      else if (booking.Slot.slot_type === 'Bike') rate = booking.Slot.Station.bike_rate;
      else if (booking.Slot.slot_type === 'EV') rate = booking.Slot.Station.ev_rate;
      else if (booking.Slot.slot_type === 'Bicycle') rate = booking.Slot.Station.bicycle_rate;
      else rate = booking.Slot.Station.other_rate;
      
      const total_amount = hours * rate;
      const due_amount = Math.max(0, total_amount - (booking.amount_paid || 0));

      // Update booking
      await tx.booking.update({
        where: { booking_id: booking.booking_id },
        data: { exit_time, status: 'Completed', total_amount }
      });

      // Update slot
      await tx.parkingSlot.update({
        where: { slot_id: booking.slot_id },
        data: { status: 'Available' }
      });

      return { ...booking, exit_time, total_amount, due_amount };
    });

    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Cancel a booking
router.post('/:id/cancel', verifyToken, async (req, res) => {
    const { id } = req.params;
    try {
      const result = await prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({ where: { booking_id: parseInt(id) } });
        if (!booking || booking.status !== 'Active') throw new Error('Cannot cancel this booking');
  
        // Free slot
        await tx.parkingSlot.update({
          where: { slot_id: booking.slot_id },
          data: { status: 'Available' }
        });
  
        // Update booking status
        const cancelled = await tx.booking.update({
          where: { booking_id: parseInt(id) },
          data: { status: 'Cancelled' }
        });
        return cancelled;
      });
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

module.exports = router;
