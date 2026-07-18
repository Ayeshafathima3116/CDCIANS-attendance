import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, rollNumber, email, password, phone, branch, year } = body;

    // Validation
    if (!name || !rollNumber || !password) {
      return NextResponse.json(
        { error: 'Name, roll number, and password are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Check if roll number already exists
    const existingUser = await prisma.user.findUnique({
      where: { rollNumber: rollNumber.toUpperCase() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this roll number already exists' },
        { status: 409 }
      );
    }

    // Check if email already exists (if provided)
    if (email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });
      if (existingEmail) {
        return NextResponse.json(
          { error: 'An account with this email already exists' },
          { status: 409 }
        );
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        rollNumber: rollNumber.toUpperCase().trim(),
        email: email ? email.toLowerCase().trim() : null,
        password: hashedPassword,
        role: 'STUDENT',
        phone: phone?.trim() || null,
        branch: branch?.trim() || null,
        year: year?.trim() || null,
      },
    });

    return NextResponse.json(
      {
        message: 'Registration successful! You can now login.',
        user: {
          id: user.id,
          name: user.name,
          rollNumber: user.rollNumber,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    );
  }
}
