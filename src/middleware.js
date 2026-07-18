import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // Check if trying to access admin dashboard but not an admin
    if (pathname.startsWith('/dashboard/admin') && token?.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard/student', req.url));
    }

    // Check if trying to access student dashboard but is an admin
    if (pathname.startsWith('/dashboard/student') && token?.role === 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard/admin', req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: ['/dashboard/:path*', '/scan/:path*', '/leaderboard/:path*'],
};
