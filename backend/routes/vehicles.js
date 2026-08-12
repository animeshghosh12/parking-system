const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { verifyToken } = require('../middleware/auth');
const { uploadImage } = require('../utils/cloudinary');

// Get all vehicles for the current user
router.get('/', verifyToken, async (req, res) => {
  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { user_id: req.user.user_id }
    });
    res.json(vehicles);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add a vehicle
router.post('/', verifyToken, async (req, res) => {
  const { vehicle_number, vehicle_type, model, brand, color, photo } = req.body;
  try {
    let photoUrl = photo;
    if (photo && photo.startsWith('data:image')) {
      photoUrl = await uploadImage(photo, 'smartparking_vehicles');
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        user_id: req.user.user_id,
        vehicle_number,
        vehicle_type,
        model,
        brand,
        color,
        photo: photoUrl
      }
    });
    res.status(201).json(vehicle);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'A vehicle with this license plate already exists.' });
    }
    res.status(500).json({ error: error.message });
  }
});

// Delete a vehicle
router.delete('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.vehicle.delete({
      where: { vehicle_id: parseInt(id), user_id: req.user.user_id }
    });
    res.json({ message: 'Vehicle deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
