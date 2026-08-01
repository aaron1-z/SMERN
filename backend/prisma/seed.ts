import { PrismaClient, Role, TaskStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const userPassword = await bcrypt.hash('User@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@saarthiai.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@saarthiai.com',
      password: adminPassword,
      role: Role.ADMIN,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@saarthiai.com' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'user@saarthiai.com',
      password: userPassword,
      role: Role.USER,
    },
  });

  await prisma.task.createMany({
    data: [
      {
        title: 'Generate monthly report',
        description: 'Aggregate sales data and generate PDF report',
        status: TaskStatus.COMPLETED,
        userId: user.id,
      },
      {
        title: 'Send welcome emails',
        description: 'Batch email job for new signups',
        status: TaskStatus.PENDING,
        userId: user.id,
      },
      {
        title: 'Resize uploaded images',
        description: 'Thumbnail generation job',
        status: TaskStatus.FAILED,
        errorMessage: 'Unsupported image format',
        userId: admin.id,
      },
    ],
    skipDuplicates: true,
  });

  console.log('Seed data created:', { admin: admin.email, user: user.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
