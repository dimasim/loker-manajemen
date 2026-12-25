import path from 'path';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { PrismaClient, RoleType } from '@prisma/client';

// Load .env dari cwd atau root monorepo
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

const defaultPlatforms = [
  { name: 'LinkedIn', url: 'https://linkedin.com' },
  { name: 'Glints', url: 'https://glints.com' },
  { name: 'Jobstreet', url: 'https://jobstreet.co.id' },
  { name: 'Kalibrr', url: 'https://kalibrr.com' },
  { name: 'Indeed', url: 'https://id.indeed.com' },
  { name: 'Dealls', url: 'https://dealls.com' },
  { name: 'Tech in Asia Jobs', url: 'https://techinasia.com/jobs' },
  { name: 'Website Perusahaan / Direct Career', url: '' },
  { name: 'Lainnya (Twitter / Info Teman / WA)', url: '' },
];

async function seedAdminUser(): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminFullName = process.env.ADMIN_FULL_NAME?.trim() || 'Administrator';

  if (!adminEmail || !adminPassword) {
    console.log(
      'ℹ️  ADMIN_EMAIL / ADMIN_PASSWORD tidak disetel — melewati seeding akun ADMIN.'
    );
    return;
  }

  if (adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD minimal harus 8 karakter untuk akun ADMIN.');
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: RoleType.ADMIN,
      isActive: true,
    },
    create: {
      fullName: adminFullName,
      email: adminEmail,
      passwordHash,
      role: RoleType.ADMIN,
      isActive: true,
    },
  });

  console.log(`🔐 Akun ADMIN (${adminEmail}) berhasil dipastikan tersedia!`);
}

async function main() {
  console.log('🌱 Memulai proses seeding data default...');

  for (const platform of defaultPlatforms) {
    await prisma.jobPlatform.upsert({
      where: { name: platform.name },
      update: {},
      create: {
        name: platform.name,
        url: platform.url,
      },
    });
  }

  console.log('✅ Seeding platform lowongan kerja default berhasil diselesaikan!');

  await seedAdminUser();
}

main()
  .catch((e) => {
    console.error('❌ Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
