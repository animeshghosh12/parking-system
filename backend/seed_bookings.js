const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedBookings() {
  const user = await prisma.user.findFirst();
  const station = await prisma.parkingStation.findFirst({ where: { station_id: 3 } });
  
  if (!user || !station) {
    console.log("Not enough data to mock bookings");
    return;
  }

  // Get a slot
  let slot = await prisma.parkingSlot.findFirst({ where: { station_id: station.station_id } });
  
  if (!slot) {
    slot = await prisma.parkingSlot.create({
      data: {
        station_id: station.station_id,
        slot_number: 'A-01',
        floor_number: 1,
        slot_type: 'Car',
        status: 'Occupied'
      }
    });
  } else {
    await prisma.parkingSlot.update({
      where: { slot_id: slot.slot_id },
      data: { status: 'Occupied' }
    });
  }

  // Create a mock booking
  await prisma.booking.create({
    data: {
      user_id: user.user_id,
      slot_id: slot.slot_id,
      booking_type: 'Live',
      entry_time: new Date(),
      status: 'Active',
      is_manual: false,
      total_amount: 50.0,
      amount_paid: 50.0
    }
  });

  console.log("Mock booking created successfully.");
}

seedBookings()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
