const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/auth');

const prisma = new PrismaClient();

// Get all stations (for users to search)
router.get('/', async (req, res) => {
  try {
    const { q, lat, lng, vehicleType } = req.query;
    let filter = { show_on_map: true };
    if (q && q.trim() !== '') {
      filter.OR = [
        { name: { contains: q } },
        { location: { contains: q } },
        { city: { contains: q } }
      ];
    }
    if (vehicleType) {
      filter.Slots = {
        some: {
          slot_type: vehicleType,
          status: 'Available'
        }
      };
    }
    const stations = await prisma.parkingStation.findMany({
      where: filter,
      include: {
        _count: {
          select: { Slots: { where: { status: 'Available', ...(vehicleType && { slot_type: vehicleType }) } } }
        }
      }
    });

    let sortedStations = stations;
    if (lat && lng) {
      const userLat = parseFloat(lat);
      const userLng = parseFloat(lng);
      
      const calculateDistance = (lat1, lon1, lat2, lon2) => {
        if (!lat1 || !lon1 || !lat2 || !lon2) return 999999;
        const R = 6371; // km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                  Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c;
      };

      sortedStations = stations.map(st => ({
        ...st,
        distance: calculateDistance(userLat, userLng, st.lat, st.lng)
      })).sort((a, b) => a.distance - b.distance);
    }

    res.json(sortedStations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin: Get stations owned by admin
router.get('/my-stations', verifyToken, async (req, res) => {
  try {
    if (req.user.role === 'USER') return res.status(403).json({ error: 'Access denied' });
    let filter = {};
    if (req.user.role === 'STATION_ADMIN') {
      filter = { admin_id: req.user.user_id };
    }
    const stations = await prisma.parkingStation.findMany({ where: filter });
    res.json(stations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new station
router.post('/', verifyToken, async (req, res) => {
  try {
    if (req.user.role === 'USER') return res.status(403).json({ error: 'Access denied' });
    
    // STATION_ADMIN creates for themselves, SUPER_ADMIN can create for anyone
    const admin_id = req.user.role === 'SUPER_ADMIN' ? (req.body.admin_id || req.user.user_id) : req.user.user_id;

    const { 
      name, location, city, type, capacity, opening_time, closing_time, 
      bicycle_rate, bike_rate, car_rate, ev_rate, other_rate,
      owner_name, father_name, aadhar_no, mobile_no, state, district,
      police_station, post_office, village_ward, landmark, photos
    } = req.body;

    if (aadhar_no || mobile_no) {
      const existingStation = await prisma.parkingStation.findFirst({
        where: {
          OR: [
            { aadhar_no: aadhar_no },
            { mobile_no: mobile_no }
          ]
        }
      });
      if (existingStation) {
        return res.status(400).json({ error: 'An account or station with this Aadhar number or Mobile number already exists.' });
      }
    }

    const station = await prisma.parkingStation.create({
      data: {
        admin_id: parseInt(admin_id),
        name,
        location,
        city,
        type: type || 'building',
        capacity: parseInt(capacity) || 100,
        opening_time: opening_time || '00:00',
        closing_time: closing_time || '23:59',
        bicycle_rate: parseFloat(bicycle_rate) || 10,
        bike_rate: parseFloat(bike_rate) || 20,
        car_rate: parseFloat(car_rate) || 50,
        ev_rate: parseFloat(ev_rate) || 60,
        other_rate: parseFloat(other_rate) || 40,
        owner_name,
        father_name,
        aadhar_no,
        mobile_no,
        state,
        district,
        police_station,
        post_office,
        village_ward,
        landmark,
        photos,
        payment_status: 'Paid'
      }
    });
    res.status(201).json(station);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update station status or schedule
router.patch('/:id', verifyToken, async (req, res) => {
  try {
    if (req.user.role === 'USER') return res.status(403).json({ error: 'Access denied' });
    
    const stationId = parseInt(req.params.id);
    const station = await prisma.parkingStation.findUnique({ where: { station_id: stationId } });
    if (!station) return res.status(404).json({ error: 'Station not found' });
    if (req.user.role === 'STATION_ADMIN' && station.admin_id !== req.user.user_id) {
      return res.status(403).json({ error: 'Not authorized to update this station' });
    }

    const { is_open, weekly_schedule, show_on_map } = req.body;
    let data = {};
    if (is_open !== undefined) data.is_open = is_open;
    if (weekly_schedule !== undefined) data.weekly_schedule = weekly_schedule;
    if (show_on_map !== undefined) data.show_on_map = show_on_map;

    const updated = await prisma.parkingStation.update({
      where: { station_id: stationId },
      data
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// Delete station
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    if (req.user.role === 'USER') return res.status(403).json({ error: 'Access denied' });
    
    const stationId = parseInt(req.params.id);
    const station = await prisma.parkingStation.findUnique({ where: { station_id: stationId } });
    
    if (!station) return res.status(404).json({ error: 'Station not found' });
    if (req.user.role === 'STATION_ADMIN' && station.admin_id !== req.user.user_id) {
      return res.status(403).json({ error: 'Not authorized to delete this station' });
    }

    await prisma.parkingStation.delete({ where: { station_id: stationId } });
    res.json({ message: 'Station deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
