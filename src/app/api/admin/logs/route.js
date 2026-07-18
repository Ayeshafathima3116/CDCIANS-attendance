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
    const dateQuery = searchParams.get('date'); // YYYY-MM-DD
    
    // Default to today if no date provided
    const date = dateQuery || new Date().toISOString().split('T')[0];

    // Fetch all attendance records for the given date, including student details
    const records = await prisma.attendanceRecord.findMany({
      where: { date },
      include: {
        user: {
          select: {
            name: true,
            rollNumber: true,
            branch: true,
            year: true,
          }
        }
      },
      orderBy: { checkInTime: 'desc' }
    });

    const logs = records.map(record => ({
      id: record.id,
      rollNumber: record.user.rollNumber,
      name: record.user.name,
      branch: record.user.branch,
      year: record.user.year,
      checkInTime: record.checkInTime,
      checkOutTime: record.checkOutTime,
      durationMinutes: record.durationMinutes,
      status: record.checkOutTime ? 'Completed' : 'Checked In'
    }));

    // Aggregate stats
    const totalPresent = logs.length;
    const totalCompleted = logs.filter(l => l.checkOutTime).length;
    const averageDuration = totalCompleted > 0 
      ? Math.round(logs.reduce((acc, curr) => acc + (curr.durationMinutes || 0), 0) / totalCompleted)
      : 0;

    return NextResponse.json({
      date,
      logs,
      stats: {
        totalPresent,
        totalCompleted,
        averageDuration
      }
    });

  } catch (error) {
    console.error('Daily Logs Error:', error);
    return NextResponse.json(
      { error: 'Failed to load daily logs' },
      { status: 500 }
    );
  }
}
