import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import QRCode from 'qrcode';
import { getCollegeConfig, saveCollegeConfig } from '@/lib/collegeConfig';

// GET: Check QR status, return permanent QR and coordinates
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const today = new Date().toISOString().split('T')[0];

    // Find our seeded permanent QR
    const permanentQR = await prisma.qRCode.findUnique({
      where: { code: 'CDCIANS_PERMANENT_WALL_QR' },
    });

    if (!permanentQR) {
      return NextResponse.json({ error: 'Database not seeded with permanent QR code' }, { status: 500 });
    }

    // Scans completed today
    const todayCount = await prisma.attendanceRecord.count({
      where: { date: today },
    });

    const totalStudents = await prisma.user.count({
      where: { role: 'STUDENT' },
    });

    const collegeConfig = await getCollegeConfig();

    // Generate static QR code image
    const qrPayload = JSON.stringify({
      type: 'CDCIANS_STATIONARY_QR',
      code: permanentQR.code,
    });

    const qrImageDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 400,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'H',
    });

    return NextResponse.json({
      active: true,
      qrImage: qrImageDataUrl,
      code: permanentQR.code,
      scannedCount: todayCount,
      totalStudents,
      collegeConfig,
    });
  } catch (error) {
    console.error('QR status check error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve QR status' },
      { status: 500 }
    );
  }
}

// POST: Update college GPS coordinates / radius
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { latitude, longitude, radius, startTime, endTime } = body;

    if (!latitude || !longitude || !radius) {
      return NextResponse.json({ error: 'Latitude, longitude, and radius are required' }, { status: 400 });
    }

    const success = await saveCollegeConfig({ latitude, longitude, radius, startTime, endTime });

    if (!success) {
      return NextResponse.json({ error: 'Failed to save configuration' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'College location settings updated successfully!',
      collegeConfig: { latitude, longitude, radius, startTime, endTime },
    });
  } catch (error) {
    console.error('Location update error:', error);
    return NextResponse.json(
      { error: 'Failed to update location parameters' },
      { status: 500 }
    );
  }
}
