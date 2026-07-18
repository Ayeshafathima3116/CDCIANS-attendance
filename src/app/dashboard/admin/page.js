'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import Link from 'next/link';

export default function AdminDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    } else if (status === 'authenticated' && session.user.role !== 'ADMIN') {
      router.push('/dashboard/student');
    }
  }, [status, session, router]);

  useEffect(() => {
    if (status === 'authenticated' && session.user.role === 'ADMIN') {
      fetch('/api/admin/overview')
        .then((res) => {
          if (!res.ok) throw new Error('Failed to load overview data');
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
  }, [status, session]);

  if (status === 'loading' || loading) {
    return (
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading overview dashboard...</p>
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

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content fade-in">
        <header className="page-header">
          <h1 className="page-title">TPO Command Center</h1>
          <p className="page-subtitle">CDCIANS Attendance Overview & Analytics</p>
        </header>

        {/* Stats Grid */}
        <section className="stats-grid">
          <div className="stat-card cyan">
            <div className="stat-icon">👥</div>
            <div className="stat-value">{data.totalStudents}</div>
            <div className="stat-label">Total Registered Students</div>
          </div>

          <div className="stat-card green">
            <div className="stat-icon">✅</div>
            <div className="stat-value">{data.presentToday}</div>
            <div className="stat-label">Present Today</div>
          </div>

          <div className="stat-card gold">
            <div className="stat-icon">📈</div>
            <div className="stat-value">{data.overallRate}%</div>
            <div className="stat-label">Overall Group Attendance</div>
          </div>

          <div className="stat-card fire">
            <div className="stat-icon">📅</div>
            <div className="stat-value">{data.totalSessions}</div>
            <div className="stat-label">Total Sessions Tracked</div>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="section">
          <h3 className="section-title mb-2">⚡ Quick Actions</h3>
          <div className="grid-2">
            <div className="glass-card flex-center gap-2" style={{ justifyContent: 'space-between', padding: '2rem' }}>
              <div>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>⏱️ Daily Logs</h4>
                <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
                  Track individual Check-in, Check-out, and duration.
                </p>
              </div>
              <Link href="/dashboard/admin/logs" className="btn btn-primary btn-lg">
                View Logs
              </Link>
            </div>

            <div className="glass-card flex-center gap-2" style={{ justifyContent: 'space-between', padding: '2rem' }}>
              <div>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>📱 Daily QR Code</h4>
                <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
                  {data.hasActiveQR ? 'QR Code is currently active!' : 'Generate today\'s QR code for students to scan.'}
                </p>
              </div>
              <Link href="/dashboard/admin/qr" className={`btn ${data.hasActiveQR ? 'btn-success' : 'btn-primary'} btn-lg`}>
                {data.hasActiveQR ? '👁️ View QR Code' : '⚡ Generate QR'}
              </Link>
            </div>

            <div className="glass-card flex-center gap-2" style={{ justifyContent: 'space-between', padding: '2rem' }}>
              <div>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>📄 Export Reports</h4>
                <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
                  Download high quality PDF or CSV reports for college records.
                </p>
              </div>
              <Link href="/dashboard/admin/reports" className="btn btn-secondary btn-lg">
                📄 Go to Reports
              </Link>
            </div>
          </div>
        </section>

        <div className="grid-2 mt-3">
          {/* Trend chart / daily counts */}
          <div className="glass-card-static">
            <h3 className="section-title mb-2">📊 Weekly Trend (Students Attended)</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.5rem' }}>
              {data.trend.map((day) => {
                const percentage = data.totalStudents > 0 ? (day.count / data.totalStudents) * 100 : 0;
                return (
                  <div key={day.date} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ width: '80px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{day.label}</div>
                    <div style={{ flex: 1, height: '16px', background: 'var(--bg-glass)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${percentage}%`,
                          height: '100%',
                          background: day.isSession ? 'var(--gradient-primary)' : 'var(--text-dim)',
                          borderRadius: '999px',
                          transition: 'width 0.5s ease',
                        }}
                      />
                    </div>
                    <div style={{ width: '60px', fontSize: '0.8rem', fontWeight: 600, textAlign: 'right' }}>
                      {day.isSession ? `${day.count} studs` : 'No session'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* At risk alerts */}
          <div className="glass-card-static">
            <h3 className="section-title mb-2">⚠️ At-Risk Students (&lt; 60% Attendance)</h3>
            <div style={{ marginTop: '1rem' }}>
              {data.atRiskStudents.length === 0 ? (
                <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                  <div className="empty-state-icon" style={{ fontSize: '2rem' }}>🎉</div>
                  <div className="empty-state-title">Excellent performance!</div>
                  <p className="empty-state-text" style={{ fontSize: '0.8rem' }}>No students are currently falling below the 60% attendance threshold.</p>
                </div>
              ) : (
                <div>
                  <p className="text-secondary mb-2" style={{ fontSize: '0.8rem' }}>
                    These students require immediate guidance due to inconsistent attendance:
                  </p>
                  {data.atRiskStudents.map((student) => (
                    <div key={student.id} className="notification-card danger">
                      <div className="notification-icon">⚠️</div>
                      <div className="notification-content">
                        <div className="notification-title">{student.name} ({student.rollNumber})</div>
                        <div className="notification-desc">
                          Branch: {student.branch} • Attendance: <strong style={{ color: 'var(--accent-red)' }}>{student.percentage}%</strong> ({student.totalPresent} sessions)
                        </div>
                      </div>
                      <Link href={`/dashboard/admin/students?search=${student.rollNumber}`} className="btn btn-sm btn-secondary">
                        View
                      </Link>
                    </div>
                  ))}
                  <div className="text-center mt-2">
                    <Link href="/dashboard/admin/students" className="btn btn-ghost btn-sm">
                      View all students →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
