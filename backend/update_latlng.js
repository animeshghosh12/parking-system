const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.parkingStation.update({ where: { station_id: 1 }, data: { lat: 22.5735, lng: 88.4331 } });
  await prisma.parkingStation.update({ where: { station_id: 2 }, data: { lat: 22.5835, lng: 88.4431 } });
  await prisma.parkingStation.update({ where: { station_id: 3 }, data: { lat: 22.9751, lng: 88.4345 } });
  console.log('Updated DB');
}

main().finally(() => prisma.$disconnect());
