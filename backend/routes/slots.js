const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { verifyAdmin } = require('../middleware/auth');

// Get all slots (can be filtered by station, type, floor, status)
router.get('/', async (req, res) => {
  const { station_id, slot_type, floor_number, status } = req.query;
  const where = {};
  if (station_id) where.station_id = parseInt(station_id);
  if (slot_type) where.slot_type = slot_type;
  if (floor_number) where.floor_number = parseInt(floor_number);
  if (status) where.status = status;

  try {
    const slots = await prisma.parkingSlot.findMany({ 
      where,
      include: { 
        Station: true,
        Bookings: {
          where: { status: { in: ['Active', 'Reserved'] } },
          orderBy: { entry_time: 'asc' },
          take: 1
        }
      }
    });
    res.json(slots);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin: Add a new slot
router.post('/', verifyAdmin, async (req, res) => {
  const { station_id, slot_number, floor_number, slot_type, status } = req.body;
  try {
    const slot = await prisma.parkingSlot.create({
      data: { station_id: parseInt(station_id), slot_number, floor_number: parseInt(floor_number), slot_type, status: status || 'Available' }
    });
    res.status(201).json(slot);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin: Edit a slot
router.put('/:id', verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const { station_id, slot_number, floor_number, slot_type, status } = req.body;
  try {
    const slot = await prisma.parkingSlot.update({
      where: { slot_id: parseInt(id) },
      data: { station_id: parseInt(station_id), slot_number, floor_number: parseInt(floor_number), slot_type, status }
    });
    res.json(slot);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin: Delete a slot
router.delete('/:id', verifyAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.parkingSlot.delete({
      where: { slot_id: parseInt(id) }
    });
    res.json({ message: 'Slot deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
