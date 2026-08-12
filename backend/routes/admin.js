const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');

const prisma = new PrismaClient();

// Get Admin Stats
router.get('/stats', verifyToken, async (req, res) => {
  try {
    const role = req.user.role;
    if (role === 'USER') return res.status(403).json({ error: 'Access denied' });

    let stationFilter = {};
    if (role === 'STATION_ADMIN') {
      stationFilter = { admin_id: req.user.user_id };
    }

    const stations = await prisma.parkingStation.findMany({ where: stationFilter });
    const stationIds = stations.map(s => s.station_id);

    const total_slots = await prisma.parkingSlot.count({
      where: { station_id: { in: stationIds } }
    });

    const occupied_slots = await prisma.parkingSlot.count({
      where: { station_id: { in: stationIds }, status: 'Occupied' }
    });

    const active_bookings = await prisma.booking.count({
      where: {
        status: 'Active',
        Slot: { station_id: { in: stationIds } }
      }
    });

    // Mock today's revenue (for demo purposes)
    const today_revenue = active_bookings * 25.50; // Random calc

    res.json({
      total_slots,
      occupied_slots,
      available_slots: total_slots - occupied_slots,
      active_bookings,
      today_revenue
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add Slot
router.post('/slots', verifyToken, async (req, res) => {
  try {
    if (req.user.role === 'USER') return res.status(403).json({ error: 'Access denied' });

    const { station_id, slot_number, floor_number, slot_type } = req.body;
    
    // Check if user owns this station (or is super admin)
    if (req.user.role === 'STATION_ADMIN') {
      const station = await prisma.parkingStation.findUnique({ where: { station_id: parseInt(station_id) } });
      if (!station || station.admin_id !== req.user.user_id) {
        return res.status(403).json({ error: 'You do not have permission to add slots to this station' });
      }
    }

    const slot = await prisma.parkingSlot.create({
      data: {
        station_id: parseInt(station_id),
        slot_number,
        floor_number: parseInt(floor_number) || null,
        slot_type
      }
    });
    res.status(201).json(slot);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Admin Slots
router.get('/slots', verifyToken, async (req, res) => {
  try {
    const role = req.user.role;
    if (role === 'USER') return res.status(403).json({ error: 'Access denied' });

    let stationFilter = {};
    if (role === 'STATION_ADMIN') {
      stationFilter = { admin_id: req.user.user_id };
    }
    const stations = await prisma.parkingStation.findMany({ where: stationFilter });
    const stationIds = stations.map(s => s.station_id);

    const slots = await prisma.parkingSlot.findMany({
      where: { station_id: { in: stationIds } },
      include: { Station: true }
    });
    res.json(slots);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Admin Bookings
router.get('/bookings', verifyToken, async (req, res) => {
  try {
    const role = req.user.role;
    if (role === 'USER') return res.status(403).json({ error: 'Access denied' });

    let stationFilter = {};
    if (role === 'STATION_ADMIN') {
      stationFilter = { admin_id: req.user.user_id };
    }
    const stations = await prisma.parkingStation.findMany({ where: stationFilter });
    const stationIds = stations.map(s => s.station_id);

    let dateFilter = {};
    if (req.query.date) {
      const startOfDay = new Date(req.query.date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(req.query.date);
      endOfDay.setHours(23, 59, 59, 999);
      dateFilter = {
        booking_date: {
          gte: startOfDay,
          lte: endOfDay
        }
      };
    }

    const bookings = await prisma.booking.findMany({
      where: { 
        Slot: { station_id: { in: stationIds } },
        ...dateFilter
      },
      include: { Slot: { include: { Station: true } }, User: true, Vehicle: true }
    });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all Users
router.get('/users', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'SUPER_ADMIN') return res.status(403).json({ error: 'Access denied' });
    const users = await prisma.user.findMany();
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete User
router.delete('/users/:id', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'SUPER_ADMIN') return res.status(403).json({ error: 'Access denied' });
    const userId = parseInt(req.params.id);
    await prisma.user.delete({ where: { user_id: userId } });
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all Vehicles
router.get('/vehicles', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'SUPER_ADMIN') return res.status(403).json({ error: 'Access denied' });
    const vehicles = await prisma.vehicle.findMany({ include: { User: true } });
    res.json(vehicles);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete Vehicle
router.delete('/vehicles/:id', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'SUPER_ADMIN') return res.status(403).json({ error: 'Access denied' });
    const vehicleId = parseInt(req.params.id);
    await prisma.vehicle.delete({ where: { vehicle_id: vehicleId } });
    res.json({ message: 'Vehicle deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// Manual Booking
router.post('/bookings/manual', verifyToken, async (req, res) => {
  try {
    const role = req.user.role;
    if (role === 'USER') return res.status(403).json({ error: 'Access denied' });

    const { slot_id, guest_name, guest_phone, guest_vehicle_number, guest_vehicle_type } = req.body;

    // Verify slot belongs to admin's station
    const slot = await prisma.parkingSlot.findUnique({
      where: { slot_id: parseInt(slot_id) },
      include: { Station: true }
    });

    if (!slot) return res.status(404).json({ error: 'Slot not found' });

    if (role === 'STATION_ADMIN' && slot.Station.admin_id !== req.user.user_id) {
      return res.status(403).json({ error: 'You do not have permission to book this slot' });
    }

    if (slot.status !== 'Available') {
      return res.status(400).json({ error: 'Slot is not available' });
    }

    // Mark slot as occupied
    await prisma.parkingSlot.update({
      where: { slot_id: parseInt(slot_id) },
      data: { status: 'Occupied' }
    });

    // Determine rate
    let rate = slot.Station.car_rate;
    const lType = guest_vehicle_type.toLowerCase();
    if (lType.includes('bike') || lType.includes('scooty')) rate = slot.Station.bike_rate;
    else if (lType.includes('bicycle')) rate = slot.Station.bicycle_rate;
    else if (lType.includes('ev')) rate = slot.Station.ev_rate;
    else if (lType.includes('other')) rate = slot.Station.other_rate;

    const booking = await prisma.booking.create({
      data: {
        slot_id: parseInt(slot_id),
        entry_time: new Date(),
        status: 'Active',
        total_amount: rate,
        is_manual: true,
        guest_name,
        guest_phone,
        guest_vehicle_number,
        guest_vehicle_type
      }
    });

    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete Booking
router.delete('/bookings/:id', verifyToken, async (req, res) => {
  try {
    if (req.user.role === 'USER') return res.status(403).json({ error: 'Access denied' });
    
    const bookingId = parseInt(req.params.id);
    const booking = await prisma.booking.findUnique({ 
      where: { booking_id: bookingId },
      include: { Slot: { include: { Station: true } } }
    });
    
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (req.user.role === 'STATION_ADMIN' && booking.Slot.Station.admin_id !== req.user.user_id) {
      return res.status(403).json({ error: 'Not authorized to delete this booking' });
    }

    await prisma.booking.delete({ where: { booking_id: bookingId } });
    
    // Free up the slot if it was Active
    if (booking.status === 'Active') {
      await prisma.parkingSlot.update({
        where: { slot_id: booking.slot_id },
        data: { status: 'Available' }
      });
    }

    res.json({ message: 'Booking deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
