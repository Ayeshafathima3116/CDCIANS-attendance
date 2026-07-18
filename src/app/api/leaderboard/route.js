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
    const filterBranch = searchParams.get('branch') || '';
    const filterYear = searchParams.get('year') || '';

    // Get all students
    const whereClause = { role: 'STUDENT' };
    if (filterBranch) whereClause.branch = filterBranch;
    if (filterYear) whereClause.year = filterYear;

    const students = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        rollNumber: true,
        branch: true,
        year: true,
        attendanceRecords: {
          select: { date: true },
        },
      },
    });

    // Get all unique dates where attendance was recorded group-wide (actual session days)
    const allSessionRecords = await prisma.attendanceRecord.findMany({
      select: { date: true },
      distinct: ['date'],
      orderBy: { date: 'desc' },
    });

    const sessionDates = allSessionRecords.map((s) => s.date);
    const totalSessions = sessionDates.length;

    // Calculate stats for each student
    const leaderboard = students.map((student) => {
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

      // Best streak (consecutive calendar days)
      let bestStreak = 0;
      let tempStreak = 0;
      const chronologicalAttendance = [...student.attendanceRecords].reverse();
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


      return {
        id: student.id,
        name: student.name,
        rollNumber: student.rollNumber,
        branch: student.branch,
        year: student.year,
        totalPresent,
        percentage,
        currentStreak,
        bestStreak,
      };
    });

    // Sort: percentage desc, then currentStreak desc, then bestStreak desc
    leaderboard.sort((a, b) => {
      if (b.percentage !== a.percentage) return b.percentage - a.percentage;
      if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
      return b.bestStreak - a.bestStreak;
    });

    // Add rank
    leaderboard.forEach((student, index) => {
      student.rank = index + 1;
    });

    return NextResponse.json({
      leaderboard,
      totalSessions,
      totalStudents: students.length,
    });
  } catch (error) {
    console.error('Leaderboard error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leaderboard' },
      { status: 500 }
    );
  }
}
