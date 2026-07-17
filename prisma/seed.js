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

  // Create sample students for testing
  const students = [
    { name: 'Rahul Kumar', rollNumber: '21CS001', branch: 'CSE', year: '3rd' },
    { name: 'Priya Sharma', rollNumber: '21CS002', branch: 'CSE', year: '3rd' },
    { name: 'Amit Singh', rollNumber: '21EC003', branch: 'ECE', year: '3rd' },
    { name: 'Sneha Patel', rollNumber: '21ME004', branch: 'ME', year: '3rd' },
    { name: 'Vikram Reddy', rollNumber: '21CS005', branch: 'CSE', year: '2nd' },
  ];

  const studentPassword = await bcrypt.hash('student123', 12);

  for (const student of students) {
    const created = await prisma.user.upsert({
      where: { rollNumber: student.rollNumber },
      update: {},
      create: {
        ...student,
        email: `${student.rollNumber.toLowerCase()}@cdcians.edu`,
        password: studentPassword,
        role: 'STUDENT',
        phone: '9876543210',
      },
    });
    console.log('✅ Created student:', created.name);
  }

  console.log('\\n🎉 Seeding complete!');
  console.log('\\n📋 Login Credentials:');
  console.log('  TPO Admin  → Roll: TPO001, Password: admin123');
  console.log('  Students   → Roll: 21CS001 (etc.), Password: student123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
