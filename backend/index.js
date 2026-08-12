require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const slotRoutes = require('./routes/slots');
const stationRoutes = require('./routes/stations');
const vehicleRoutes = require('./routes/vehicles');
const bookingRoutes = require('./routes/bookings');
const adminRoutes = require('./routes/admin');

const dotenv = require('dotenv');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Seed Super Admin
const seedSuperAdmin = async () => {
  const existing = await prisma.user.findUnique({ where: { email: 'superadmin@smartparking.com' } });
  if (!existing) {
    const hashedPassword = await bcrypt.hash('superadmin123', 10);
    await prisma.user.create({
      data: {
        full_name: 'System Admin',
        email: 'superadmin@smartparking.com',
        phone: '0000000000',
        password: hashedPassword,
        role: 'SUPER_ADMIN'
      }
    });
    console.log('Super Admin seeded.');
  }
};
seedSuperAdmin();

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/stations', stationRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);

app.get('/', (req, res) => {
  res.send('Smart Parking Management API is running...');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong on the server!' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
