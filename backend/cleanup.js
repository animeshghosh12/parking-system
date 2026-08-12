const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.parkingStation.deleteMany({ where: { station_id: { gt: 3 } } });
  await prisma.booking.deleteMany();
  console.log('Deleted stations > 3 and all bookings');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
