const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { JWT_SECRET, verifyToken } = require('../middleware/auth');
const { uploadImage } = require('../utils/cloudinary');

const prisma = new PrismaClient();

// User Register
router.post('/register', async (req, res) => {
  try {
    const { full_name, email, phone, password, address, role } = req.body;
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ message: 'User already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role === 'STATION_ADMIN' ? 'STATION_ADMIN' : 'USER'; // Prevent self-assigning SUPER_ADMIN

    const user = await prisma.user.create({
      data: {
        full_name,
        email,
        phone,
        password: hashedPassword,
        address,
        role: userRole
      }
    });
    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ user_id: user.user_id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    
    // Remove password from response
    delete user.password;
    
    res.json({ token, user, admin: user.role !== 'USER' ? user : undefined });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Current User Info
router.get('/me', verifyToken, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const admin = await prisma.admin.findUnique({ where: { admin_id: req.user.admin_id }, select: { admin_id: true, full_name: true, email: true, role: true }});
      return res.json(admin);
    } else {
      const user = await prisma.user.findUnique({ where: { user_id: req.user.user_id }, select: { user_id: true, full_name: true, email: true, phone: true, address: true, photo: true, gender: true, dob: true }});
      return res.json(user);
    }
  } catch(error) {
     res.status(500).json({ error: error.message });
  }
});

// Reset Password (for demo purposes, direct reset)
router.post('/reset-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { email },
      data: { password: hashedPassword }
    });
    
    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update Profile
router.put('/update-profile', verifyToken, async (req, res) => {
  try {
    const { full_name, email, phone, address, gender, dob, photo } = req.body;
    
    // Check if email is taken by someone else
    if (email) {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing && existing.user_id !== req.user.user_id) {
        return res.status(400).json({ error: 'Email is already in use by another account' });
      }
    }

    let photoUrl = photo;
    if (photo && photo.startsWith('data:image')) {
      photoUrl = await uploadImage(photo, 'smartparking_avatars');
    }

    const updatedUser = await prisma.user.update({
      where: { user_id: req.user.user_id },
      data: { full_name, email, phone, address, gender, dob, photo: photoUrl }
    });

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
