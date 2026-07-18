'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';

export default function StudentDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetch('/api/attendance')
        .then((res) => {
          if (!res.ok) throw new Error('Failed to load data');
          return res.json();
        })
        .then((data) => {
          setData(data);
          setLoading(false);
        })
        .catch((err) => {
          setError(err.message);
          setLoading(false);
        });
    }
  }, [status]);

  if (status === 'loading' || loading) {
    return (
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading student dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <div className="alert alert-error">
            <span className="alert-icon">⚠️</span>
            <span>Error: {error}</span>
          </div>
        </main>
      </div>
    );
  }

  const { stats, calendar, user } = data;

  // Generate simple Calendar Heatmap cells for current month
  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const daysInMonth = getDaysInMonth(calendar.year, calendar.month);
  const firstDay = getFirstDayOfMonth(calendar.year, calendar.month);
  const monthName = new Date(calendar.year, calendar.month).toLocaleString('default', { month: 'long' });

  const calendarCells = [];
  // Empty slots before first day of month
  for (let i = 0; i < firstDay; i++) {
    calendarCells.push(<div key={`empty-${i}`} className="calendar-day empty" />);
  }

  // Days in month
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${calendar.year}-${String(calendar.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isSession = calendar.monthSessions.includes(dateStr);
    const isPresent = calendar.monthAttendance.includes(dateStr);

    let dayClass = 'no-session';
    if (isSession) {
      dayClass = isPresent ? 'present' : 'absent';
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const isToday = dateStr === todayStr;

    calendarCells.push(
      <div
        key={`day-${day}`}
        className={`calendar-day ${dayClass} ${isToday ? 'today' : ''}`}
        title={`${dateStr}: ${!isSession ? 'No Session' : isPresent ? 'Present' : 'Absent'}`}
      >
        {day}
      </div>
    );
  }

  // Circular progress stroke calculation
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stats.percentage / 100) * circumference;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content fade-in">
        <header className="page-header">
          <h1 className="page-title">Welcome, {user.name} 👋</h1>
          <p className="page-subtitle">CDCIANS • {user.branch} ({user.year} Year) • {user.rollNumber}</p>
        </header>

        {/* Stats Grid */}
        <section className="stats-grid">
          <div className="stat-card cyan">
            <div className="stat-icon">📊</div>
            <div className="stat-value">{stats.percentage}%</div>
            <div className="stat-label">Attendance Rate</div>
          </div>

          <div className="stat-card fire">
            <div className="stat-icon streak-fire">🔥</div>
            <div className="stat-value">{stats.currentStreak} Days</div>
            <div className="stat-label">Current Streak</div>
          </div>

          <div className="stat-card gold">
            <div className="stat-icon">🏆</div>
            <div className="stat-value">{stats.bestStreak} Days</div>
            <div className="stat-label">Best Streak</div>
          </div>

          <div className="stat-card green">
            <div className="stat-icon">✅</div>
            <div className="stat-value">{stats.totalPresent} / {stats.totalSessions}</div>
            <div className="stat-label">Days Attended</div>
          </div>
        </section>

        <div className="grid-2">
          {/* Calendar Heatmap */}
          <div className="glass-card-static">
            <h3 className="section-title mb-2">📅 Attendance Heatmap ({monthName} {calendar.year})</h3>
            <div className="calendar-grid">
              <div className="calendar-header">Su</div>
              <div className="calendar-header">Mo</div>
              <div className="calendar-header">Tu</div>
              <div className="calendar-header">We</div>
              <div className="calendar-header">Th</div>
              <div className="calendar-header">Fr</div>
              <div className="calendar-header">Sa</div>
              {calendarCells}
            </div>
            <div className="flex-center mt-3 gap-2" style={{ fontSize: '0.75rem' }}>
              <span className="badge badge-green">🟢 Present</span>
              <span className="badge badge-red">🔴 Absent</span>
              <span className="badge badge-secondary">⚪ No Session</span>
            </div>
          </div>

          {/* Quick Scanner & Progress Ring */}
          <div className="glass-card-static text-center flex-center" style={{ flexDirection: 'column' }}>
            <h3 className="section-title mb-2">Consistency Status</h3>

            <div className="progress-ring-container mb-3">
              <svg className="progress-ring" width="120" height="120">
                <circle
                  className="progress-ring-bg"
                  cx="60"
                  cy="60"
                  r={radius}
                  strokeWidth="8"
                />
                <circle
                  className="progress-ring-fill"
                  cx="60"
                  cy="60"
                  r={radius}
                  strokeWidth="8"
                  stroke={stats.percentage >= 85 ? 'var(--accent-green)' : stats.percentage >= 60 ? 'var(--accent-yellow)' : 'var(--accent-red)'}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="progress-ring-text">
                <div className="progress-ring-value">{stats.percentage}%</div>
                <div className="progress-ring-label">Attendance</div>
              </div>
            </div>

            <p className="text-secondary mb-3" style={{ fontSize: '0.85rem', maxWidth: '280px' }}>
              {stats.percentage >= 85
                ? "Excellent! You are maintaining outstanding consistency. Keep it up! 🌟"
                : stats.percentage >= 60
                ? "Good job, but try to stay more regular to cross the 85% mark! 📈"
                : "Your attendance is low. Please attend regularly to show your interest. ⚠️"}
            </p>

            <a href="/scan" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
              📷 Open QR Scanner
            </a>
          </div>
        </div>

        {/* Recent Records */}
        <section className="section mt-3">
          <div className="section-header">
            <h2 className="section-title">🕒 Recent History</h2>
          </div>
          <div className="glass-card-static" style={{ padding: 0 }}>
            {data.records.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📭</div>
                <div className="empty-state-title">No attendance records yet</div>
                <p className="empty-state-text">Your attendance history will show up here once you scan your first session QR code.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Check-in Time</th>
                      <th>Check-out Time</th>
                      <th>Duration</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.records.map((rec) => (
                      <tr key={rec.id}>
                        <td>{new Date(rec.date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td>
                        <td>{new Date(rec.checkInTime).toLocaleTimeString('en-IN', { timeStyle: 'short' })}</td>
                        <td>{rec.checkOutTime ? new Date(rec.checkOutTime).toLocaleTimeString('en-IN', { timeStyle: 'short' }) : <span className="text-secondary">-</span>}</td>
                        <td>{rec.durationMinutes ? `${rec.durationMinutes} mins` : <span className="text-secondary">-</span>}</td>
                        <td>
                          <span className={`badge ${rec.checkOutTime ? 'badge-green' : 'badge-yellow'}`}>
                            {rec.checkOutTime ? 'Completed' : 'Checked In'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
