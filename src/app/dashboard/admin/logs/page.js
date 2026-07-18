'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import Sidebar from '@/components/Sidebar';

function LogsContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Default to today
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);

  const fetchLogs = async (date) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/logs?date=${date}`);
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to load logs');
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    } else if (status === 'authenticated' && session.user.role !== 'ADMIN') {
      router.push('/dashboard/student');
    }
  }, [status, session, router]);

  useEffect(() => {
    if (status === 'authenticated' && session.user.role === 'ADMIN') {
      fetchLogs(selectedDate);
    }
  }, [status, session, selectedDate]);

  if (status === 'loading' || (loading && !data)) {
    return (
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading daily logs...</p>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content fade-in">
        <header className="page-header">
          <h1 className="page-title">📅 Daily Session Logs</h1>
          <p className="page-subtitle">Track Check-In, Check-Out, and total duration spent by students on any given day.</p>
        </header>

        {/* Date Filter */}
        <div className="glass-card-static mb-3" style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <label htmlFor="datePicker" style={{ fontWeight: 600 }}>Select Date:</label>
          <input 
            type="date" 
            id="datePicker"
            className="form-input" 
            style={{ maxWidth: '200px' }}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <button className="btn btn-primary" onClick={() => fetchLogs(selectedDate)}>
            Refresh
          </button>
        </div>

        {error && (
          <div className="alert alert-error mb-3">
            <span className="alert-icon">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {data && (
          <>
            <section className="stats-grid mb-3">
              <div className="stat-card cyan">
                <div className="stat-icon">👥</div>
                <div className="stat-value">{data.stats.totalPresent}</div>
                <div className="stat-label">Total Check-Ins</div>
              </div>
              <div className="stat-card green">
                <div className="stat-icon">✅</div>
                <div className="stat-value">{data.stats.totalCompleted}</div>
                <div className="stat-label">Check-Outs Completed</div>
              </div>
              <div className="stat-card gold">
                <div className="stat-icon">⏱️</div>
                <div className="stat-value">{data.stats.averageDuration} mins</div>
                <div className="stat-label">Average Session Duration</div>
              </div>
            </section>

            <div className="glass-card-static" style={{ padding: 0 }}>
              {data.logs.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📭</div>
                  <div className="empty-state-title">No logs for this date</div>
                  <p className="empty-state-text">No students have scanned the QR code on {new Date(selectedDate).toLocaleDateString('en-IN')}.</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Roll Number</th>
                        <th>Name</th>
                        <th>Check-in Time</th>
                        <th>Check-out Time</th>
                        <th>Duration</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.logs.map((log) => (
                        <tr key={log.id}>
                          <td style={{ fontWeight: 700 }}>{log.rollNumber}</td>
                          <td>{log.name}</td>
                          <td>{new Date(log.checkInTime).toLocaleTimeString('en-IN', { timeStyle: 'short' })}</td>
                          <td>
                            {log.checkOutTime 
                              ? new Date(log.checkOutTime).toLocaleTimeString('en-IN', { timeStyle: 'short' }) 
                              : <span className="text-secondary">--</span>}
                          </td>
                          <td style={{ fontWeight: log.durationMinutes ? 800 : 400 }}>
                            {log.durationMinutes ? `${log.durationMinutes} mins` : <span className="text-secondary">--</span>}
                          </td>
                          <td>
                            <span className={`badge ${log.status === 'Completed' ? 'badge-green' : 'badge-yellow'}`}>
                              {log.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function LogsPage() {
  return (
    <Suspense fallback={
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading Daily Logs...</p>
      </div>
    }>
      <LogsContent />
    </Suspense>
  );
}
