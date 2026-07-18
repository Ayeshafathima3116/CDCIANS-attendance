import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getCollegeConfig } from '@/lib/collegeConfig';

// Haversine formula to calculate distance in meters between two coordinates
function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Radius of the Earth in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - c));
  // Wait, let's fix the mathematical typo in standard c calculation: c = 2 * atan2(sqrt(a), sqrt(1-a))
  // The correct calculation is:
  const cCorrect = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * cCorrect;
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: 'Please login first' }, { status: 401 });
    }

    if (session.user.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Only students can scan QR codes' }, { status: 403 });
    }

    const body = await request.json();
    let qrData;

    try {
      qrData = typeof body.qrData === 'string' ? JSON.parse(body.qrData) : body.qrData;
    } catch {
      return NextResponse.json({ error: 'Invalid QR code format' }, { status: 400 });
    }

    const { code, type } = qrData;
    const { latitude: studentLat, longitude: studentLng } = body;

    // 1. Verify QR contents
    if (type !== 'CDCIANS_STATIONARY_QR' || code !== 'CDCIANS_PERMANENT_WALL_QR') {
      return NextResponse.json({ error: 'Invalid QR code scanned. Make sure you are scanning the official wall QR.' }, { status: 400 });
    }

    // 2. Verify GPS location coordinates are present
    if (studentLat === undefined || studentLng === undefined) {
      return NextResponse.json(
        { error: 'GPS location is required. Please enable location services on your device to mark attendance.' },
        { status: 400 }
      );
    }

    // 3. Time Window Check (India Standard Time)
    const config = await getCollegeConfig();
    
    const now = new Date();
    // Get current time in IST
    const istTimeStr = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit' });
    const [currentHour, currentMinute] = istTimeStr.split(':');
    const currentHHMM = `${currentHour}:${currentMinute}`;
    
    const [startHour, startMinute] = config.startTime.split(':');
    const [endHour, endMinute] = config.endTime.split(':');
    
    // Simple lexicographical comparison works for HH:MM format
    if (currentHHMM < config.startTime || currentHHMM > config.endTime) {
      return NextResponse.json(
        { error: `Attendance is currently closed. Allowed time: ${config.startTime} to ${config.endTime}. Current time: ${currentHHMM}` },
        { status: 403 }
      );
    }

    // 4. Distance Check
    const distance = getDistanceMeters(
      parseFloat(studentLat),
      parseFloat(studentLng),
      config.latitude,
      config.longitude
    );

    if (distance > config.radius) {
      return NextResponse.json(
        {
          error: `Verification failed. You are physically too far from the college coordinates (${Math.round(distance)} meters away). Target radius: ${config.radius} meters.`,
          distance: Math.round(distance),
        },
        { status: 400 }
      );
    }

    // Find the QR code in database
    const qrRecord = await prisma.qRCode.findUnique({
      where: { code },
    });

    if (!qrRecord) {
      return NextResponse.json({ error: 'System error: Permanent QR code record not found in database.' }, { status: 400 });
    }

    // Check if student already marked attendance today
    const today = new Date().toISOString().split('T')[0];
    const existingRecord = await prisma.attendanceRecord.findUnique({
      where: {
        userId_date: {
          userId: session.user.id,
          date: today,
        },
      },
    });

    let attendance;
    let message = '';

    if (existingRecord) {
      if (existingRecord.checkOutTime) {
        return NextResponse.json(
          {
            error: 'You have already completed your check-in and check-out for today!',
            alreadyMarked: true,
          },
          { status: 409 }
        );
      } else {
        // Perform Check-Out
        const checkOutTime = new Date();
        const durationMs = checkOutTime - existingRecord.checkInTime;
        const durationMinutes = Math.round(durationMs / 60000);
        
        attendance = await prisma.attendanceRecord.update({
          where: { id: existingRecord.id },
          data: {
            checkOutTime,
            durationMinutes,
          },
        });
        message = `Check-out successful! 🎉 Duration: ${durationMinutes} minutes.`;
      }
    } else {
      // Perform Check-In
      attendance = await prisma.attendanceRecord.create({
        data: {
          userId: session.user.id,
          date: today,
          status: 'PRESENT',
          qrCodeId: qrRecord.id,
        },
      });
      message = 'Check-in successful! 🎉 Welcome to today\\'s session!';
    }

    // Calculate current streak
    const allAttendance = await prisma.attendanceRecord.findMany({
      where: { userId: session.user.id },
      orderBy: { date: 'desc' },
      select: { date: true },
    });

    // Since it's a permanent wall QR, session dates are any unique day where any student has attended, OR we count every day a student has recorded checkin.
    // For streak logic: Count consecutive calendar days or consecutive session days.
    // We can count how many consecutive active calendar days the student was present, which is standard.
    const attendedDates = new Set(allAttendance.map((a) => a.date));
    
    let currentStreak = 0;
    const checkDate = new Date();
    
    // Check consecutive days starting today or yesterday
    for (let i = 0; i < 365; i++) {
      const dateStr = checkDate.toISOString().split('T')[0];
      if (attendedDates.has(dateStr)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        // If they haven't checked in today yet, they could still maintain the streak if they checked in yesterday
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

    return NextResponse.json({
      success: true,
      message: message,
      attendance: {
        date: attendance.date,
        checkInTime: attendance.checkInTime,
        checkOutTime: attendance.checkOutTime,
        durationMinutes: attendance.durationMinutes,
      },
      streak: currentStreak,
    });
  } catch (error) {
    console.error('QR verification error:', error);
    return NextResponse.json(
      { error: 'Failed to verify QR code. Please try again.' },
      { status: 500 }
    );
  }
}
