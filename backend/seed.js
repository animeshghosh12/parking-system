const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');

  // Create Admin
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.admin.upsert({
    where: { email: 'admin@parking.com' },
    update: {},
    create: {
      full_name: 'System Admin',
      email: 'admin@parking.com',
      password_hash: adminPassword,
      role: 'admin',
    },
  });
  console.log(`Created admin user: ${admin.email}`);

  // Create Test User
  const userPassword = await bcrypt.hash('user123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'user@test.com' },
    update: {},
    create: {
      full_name: 'Test User',
      email: 'user@test.com',
      phone: '1234567890',
      password_hash: userPassword,
      address: '123 Test St',
      vehicles: {
        create: [
          { vehicle_number: 'AB-12-CD-3456', vehicle_type: 'Car', model: 'Honda Civic' },
          { vehicle_number: 'XY-98-ZA-7654', vehicle_type: 'Bike', model: 'Yamaha R15' },
        ],
      },
    },
  });
  console.log(`Created test user: ${user.email} with vehicles`);

  // Create Parking Stations
  const station1 = await prisma.parkingStation.create({
    data: {
      name: 'Downtown Main Station',
      address: '100 Main St',
      city: 'Downtown',
      car_rate_per_hour: 10.0,
      bike_rate_per_hour: 5.0,
      ev_rate_per_hour: 12.0
    }
  });

  const station2 = await prisma.parkingStation.create({
    data: {
      name: 'Airport Terminal A Parking',
      address: 'Terminal A',
      city: 'Airport',
      car_rate_per_hour: 20.0,
      bike_rate_per_hour: 10.0,
      ev_rate_per_hour: 25.0
    }
  });

  // Create Parking Slots
  const slots = [
    { station_id: station1.station_id, slot_number: 'A-101', floor_number: 1, slot_type: 'Car', status: 'Available' },
    { station_id: station1.station_id, slot_number: 'A-102', floor_number: 1, slot_type: 'Car', status: 'Available' },
    { station_id: station1.station_id, slot_number: 'B-101', floor_number: 2, slot_type: 'Bike', status: 'Available' },
    { station_id: station2.station_id, slot_number: 'E-101', floor_number: 1, slot_type: 'EV', status: 'Available' },
    { station_id: station2.station_id, slot_number: 'C-101', floor_number: 1, slot_type: 'Car', status: 'Available' },
  ];

  for (const slot of slots) {
    const s = await prisma.parkingSlot.upsert({
      where: { slot_number: slot.slot_number },
      update: {},
      create: slot,
    });
    console.log(`Created slot: ${s.slot_number}`);
  }

  console.log('Seeding finished.');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
