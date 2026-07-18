import './globals.css';
import AuthProvider from '@/components/AuthProvider';

export const metadata = {
  title: 'CDCIANS Attendance | Track Your Consistency',
  description:
    'CDCIANS Attendance Tracking System — Mark your daily attendance, track your streak, and climb the leaderboard. Powered by QR Code scanning.',
  keywords: ['CDCIANS', 'attendance', 'college', 'TPO', 'consistency', 'leaderboard'],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
