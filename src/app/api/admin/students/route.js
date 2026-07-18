import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const branch = searchParams.get('branch') || '';
    const year = searchParams.get('year') || '';

    const whereClause = { role: 'STUDENT' };
    if (branch) whereClause.branch = branch;
    if (year) whereClause.year = year;
    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { rollNumber: { contains: search.toUpperCase() } },
      ];
    }

    const students = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        rollNumber: true,
        email: true,
        phone: true,
        branch: true,
        year: true,
        createdAt: true,
        attendanceRecords: {
          select: { date: true },
          orderBy: { date: 'desc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Get all unique dates where attendance was recorded group-wide (actual session days)
    const allSessionRecords = await prisma.attendanceRecord.findMany({
      select: { date: true },
      distinct: ['date'],
      orderBy: { date: 'desc' },
    });

    const sessionDates = allSessionRecords.map((s) => s.date);
    const totalSessions = sessionDates.length;

    const studentList = students.map((student) => {
      const attendedDates = new Set(student.attendanceRecords.map((a) => a.date));
      const totalPresent = student.attendanceRecords.length;
      const percentage = totalSessions > 0
        ? Math.round((totalPresent / totalSessions) * 100)
        : 0;

      // Current streak (consecutive calendar days)
      let currentStreak = 0;
      const checkDate = new Date();
      for (let i = 0; i < 365; i++) {
        const dateStr = checkDate.toISOString().split('T')[0];
        if (attendedDates.has(dateStr)) {
          currentStreak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          if (i === 0) {
            checkDate.setDate(checkDate.getDate() - 1);
            const yesterdayStr = checkDate.toISOString().split('T')[0];
            if (attendedDates.has(yesterdayStr)) {
              currentStreak++;
              checkDate.setDate(checkDate.getDate() - 1);
              continue;
            }
          }
          break;
        }
      }


      const lastAttended = student.attendanceRecords.length > 0
        ? student.attendanceRecords[0].date
        : null;

      let status = 'excellent';
      if (percentage < 60) status = 'at-risk';
      else if (percentage < 85) status = 'average';

      return {
        id: student.id,
        name: student.name,
        rollNumber: student.rollNumber,
        email: student.email,
        phone: student.phone,
        branch: student.branch,
        year: student.year,
        createdAt: student.createdAt,
        totalPresent,
        percentage,
        currentStreak,
        lastAttended,
        status,
      };
    });

    return NextResponse.json({
      students: studentList,
      totalSessions,
      total: studentList.length,
    });
  } catch (error) {
    console.error('Students list error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch students' },
      { status: 500 }
    );
  }
}
