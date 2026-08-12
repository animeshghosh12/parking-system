const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const s = await prisma.parkingStation.findMany({ select: { station_id: true, name: true, lat: true, lng: true } });
  console.log(s);
}

main().finally(() => prisma.$disconnect());
