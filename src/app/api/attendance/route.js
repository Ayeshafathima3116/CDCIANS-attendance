import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || session.user.id;

    // Only admins can view other students' data
    if (userId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get user info
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, rollNumber: true, branch: true, year: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Get all attendance records
    const attendanceRecords = await prisma.attendanceRecord.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
    });

    // Get all unique dates where attendance was recorded group-wide (actual session days)
    const allSessionRecords = await prisma.attendanceRecord.findMany({
      select: { date: true },
      distinct: ['date'],
      orderBy: { date: 'desc' },
    });

    const sessionDates = allSessionRecords.map((s) => s.date);
    const attendedDates = new Set(attendanceRecords.map((a) => a.date));
    const totalSessions = sessionDates.length;
    const totalPresent = attendanceRecords.length;

    // Calculate attendance percentage
    const percentage = totalSessions > 0
      ? Math.round((totalPresent / totalSessions) * 100)
      : 0;

    // Calculate current streak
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

    // Calculate best streak (consecutive calendar days)
    let bestStreak = 0;
    let tempStreak = 0;
    
    // Sort student's records chronologically
    const chronologicalAttendance = [...attendanceRecords].reverse();
    if (chronologicalAttendance.length > 0) {
      let prevDate = null;
      for (const record of chronologicalAttendance) {
        const currentDate = new Date(record.date);
        if (prevDate === null) {
          tempStreak = 1;
        } else {
          const diffTime = Math.abs(currentDate - prevDate);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          if (diffDays <= 1) {
            tempStreak++;
          } else {
            tempStreak = 1;
          }
        }
        bestStreak = Math.max(bestStreak, tempStreak);
        prevDate = currentDate;
      }
    }


    // Get this month's data for calendar
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const monthEnd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-31`;

    const monthSessions = sessionDates.filter((d) => d >= monthStart && d <= monthEnd);
    const monthAttendance = attendanceRecords
      .filter((a) => a.date >= monthStart && a.date <= monthEnd)
      .map((a) => a.date);

    // Last 30 days trend data
    const last30Days = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const isSession = sessionDates.includes(dateStr);
      const isPresent = attendedDates.has(dateStr);
      last30Days.push({
        date: dateStr,
        label: `${date.getDate()}/${date.getMonth() + 1}`,
        isSession,
        isPresent,
        status: !isSession ? 'no-session' : isPresent ? 'present' : 'absent',
      });
    }

    return NextResponse.json({
      user,
      stats: {
        totalSessions,
        totalPresent,
        percentage,
        currentStreak,
        bestStreak,
      },
      calendar: {
        monthSessions,
        monthAttendance,
        year: now.getFullYear(),
        month: now.getMonth(),
      },
      trend: last30Days,
      records: attendanceRecords.slice(0, 30),
    });
  } catch (error) {
    console.error('Attendance data error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch attendance data' },
      { status: 500 }
    );
  }
}
