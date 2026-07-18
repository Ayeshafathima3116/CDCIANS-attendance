const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create default TPO Admin account
  const hashedPassword = await bcrypt.hash('admin123', 12);

  const tpo = await prisma.user.upsert({
    where: { rollNumber: 'TPO001' },
    update: {},
    create: {
      name: 'TPO Sir',
      rollNumber: 'TPO001',
      email: 'tpo@cdcians.edu',
      password: hashedPassword,
      role: 'ADMIN',
      phone: '9999999999',
      branch: 'Administration',
      year: 'N/A',
    },
  });

  console.log('✅ Created TPO Admin:', tpo.name);



  // Create permanent Wall QR Code
  const farFuture = new Date();
  farFuture.setFullYear(farFuture.getFullYear() + 50);

  const permanentQR = await prisma.qRCode.upsert({
    where: { code: 'CDCIANS_PERMANENT_WALL_QR' },
    update: {},
    create: {
      code: 'CDCIANS_PERMANENT_WALL_QR',
      date: 'STATIC',
      expiresAt: farFuture,
      generatedBy: tpo.id,
      isActive: true,
    },
  });

  console.log('✅ Seeded Permanent Wall QR Code Token');

  console.log('\n🎉 Seeding complete!');
  console.log('\n📋 Login Credentials:');
  console.log('  TPO Admin  → Roll: TPO001, Password: admin123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
