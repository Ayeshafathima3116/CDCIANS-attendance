import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const today = new Date().toISOString().split('T')[0];

    // Total students
    const totalStudents = await prisma.user.count({
      where: { role: 'STUDENT' },
    });

    // Present today
    const presentToday = await prisma.attendanceRecord.count({
      where: { date: today },
    });

    // Get all unique dates where attendance was recorded group-wide (actual session days)
    const totalSessions = await prisma.attendanceRecord.findMany({
      select: { date: true },
      distinct: ['date'],
    });

    // Overall attendance rate
    const totalRecords = await prisma.attendanceRecord.count();
    const overallRate = totalSessions.length > 0 && totalStudents > 0
      ? Math.round((totalRecords / (totalSessions.length * totalStudents)) * 100)
      : 0;

    // Today's active QR is always true because the wall QR code is permanently active
    const hasActiveQR = true;

    // Last 7 days trend
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const count = await prisma.attendanceRecord.count({
        where: { date: dateStr },
      });

      // Mark as session day if either a record exists or it's today (active wall checkin)
      const isSession = totalSessions.some((s) => s.date === dateStr) || dateStr === today;

      last7Days.push({
        date: dateStr,
        label: date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }),
        count,
        isSession,
      });
    }


    // Students at risk (below 60%)
    const students = await prisma.user.findMany({
      where: { role: 'STUDENT' },
      select: {
        id: true,
        name: true,
        rollNumber: true,
        branch: true,
        _count: { select: { attendanceRecords: true } },
      },
    });

    const atRiskStudents = students
      .map((s) => ({
        ...s,
        totalPresent: s._count.attendanceRecords,
        percentage: totalSessions.length > 0
          ? Math.round((s._count.attendanceRecords / totalSessions.length) * 100)
          : 0,
      }))
      .filter((s) => s.percentage < 60 && totalSessions.length > 0)
      .sort((a, b) => a.percentage - b.percentage)
      .slice(0, 5);

    return NextResponse.json({
      totalStudents,
      presentToday,
      totalSessions: totalSessions.length,
      overallRate,
      hasActiveQR,
      trend: last7Days,
      atRiskStudents,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch overview data' },
      { status: 500 }
    );
  }
}
