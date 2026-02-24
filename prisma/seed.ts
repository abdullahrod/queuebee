import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const adminHash = await bcrypt.hash('Admin123!', 10);
  const userHash = await bcrypt.hash('User123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@queuebee.com' },
    update: {},
    create: {
      email: 'admin@queuebee.com',
      passwordHash: adminHash,
      fullName: 'Admin User',
      role: 'ADMIN',
      isActive: true,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@queuebee.com' },
    update: {},
    create: {
      email: 'user@queuebee.com',
      passwordHash: userHash,
      fullName: 'Test User',
      phone: '+40123456789',
      role: 'USER',
      isActive: true,
    },
  });

  const haircut = await prisma.service.upsert({
    where: { id: 'seed-service-haircut' },
    update: {},
    create: {
      id: 'seed-service-haircut',
      name: 'Haircut',
      description: 'Standard haircut',
      durationMinutes: 30,
      isActive: true,
    },
  });

  const massage = await prisma.service.upsert({
    where: { id: 'seed-service-massage' },
    update: {},
    create: {
      id: 'seed-service-massage',
      name: 'Relaxing Massage',
      description: '60 min full body massage',
      durationMinutes: 60,
      isActive: true,
    },
  });

  const location = await prisma.location.upsert({
    where: { id: 'seed-location-main' },
    update: {},
    create: {
      id: 'seed-location-main',
      name: 'Main Salon',
      address: '123 Main St, Bucharest',
      timezone: 'Europe/Bucharest',
      isActive: true,
    },
  });

  const days = [0, 1, 2, 3, 4, 5, 6];
  for (const dayOfWeek of days) {
    await prisma.businessHours.upsert({
      where: {
        locationId_dayOfWeek: { locationId: location.id, dayOfWeek },
      },
      update: {},
      create: {
        locationId: location.id,
        dayOfWeek,
        startTime: dayOfWeek === 0 ? '00:00' : '09:00',
        endTime: dayOfWeek === 0 ? '00:00' : '18:00',
        isClosed: dayOfWeek === 0,
      },
    });
  }

  console.log('Seeded:', { admin: admin.email, user: user.email, services: [haircut.name, massage.name], location: location.name });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
