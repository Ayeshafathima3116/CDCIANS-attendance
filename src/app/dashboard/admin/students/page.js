'use client';

import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import Sidebar from '@/components/Sidebar';

function StudentsListContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState(initialSearch);
  const [branch, setBranch] = useState('');
  const [year, setYear] = useState('');

  // Selected student details modal
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [studentDetails, setStudentDetails] = useState(null);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const url = new URL('/api/admin/students', window.location.origin);
      if (search) url.searchParams.append('search', search);
      if (branch) url.searchParams.append('branch', branch);
      if (year) url.searchParams.append('year', year);

      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load students');
      setStudents(data.students);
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
      fetchStudents();
    }
  }, [status, session, branch, year]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchStudents();
  };

  const handleViewDetails = async (student) => {
    setSelectedStudent(student);
    setDetailLoading(true);
    setStudentDetails(null);
    try {
      const res = await fetch(`/api/attendance?userId=${student.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load details');
      setStudentDetails(data);
    } catch (err) {
      alert(`Error loading details: ${err.message}`);
      setSelectedStudent(null);
    } finally {
      setDetailLoading(false);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading student list...</p>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content fade-in">
        <header className="page-header">
          <h1 className="page-title">👥 Student Consistency Directory</h1>
          <p className="page-subtitle">Track individual participation, streaks, and contact details of all registered CDCIANS.</p>
        </header>

        {/* Filter Bar */}
        <div className="glass-card-static mb-3">
          <div className="filter-bar">
            <form onSubmit={handleSearchSubmit} className="search-bar" style={{ flex: 1, minWidth: '240px' }}>
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Search by name or roll number..."
                className="search-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">Search</button>
            </form>

            <select
              className="form-select"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
            >
              <option value="">All Branches</option>
              <option value="ECE">ECE</option>
              <option value="EEE">EEE</option>
              <option value="CSE">CSE</option>
              <option value="CSE-AI">CSE-AI</option>
              <option value="CSE-AIML">CSE-AI&amp;ML</option>
              <option value="CSE-DS">CSE-DS</option>
              <option value="MECH">MECH</option>
              <option value="CIV">CIV</option>
            </select>

            <select
              className="form-select"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              <option value="">All Years</option>
              <option value="1st">1st Year</option>
              <option value="2nd">2nd Year</option>
              <option value="3rd">3rd Year</option>
              <option value="4th">4th Year</option>
              <option value="Others">Others</option>
            </select>

            {(search || branch || year) && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearch('');
                  setBranch('');
                  setYear('');
                  setTimeout(fetchStudents, 50);
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="alert alert-error mb-3">
            <span className="alert-icon">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Data Table */}
        <div className="glass-card-static" style={{ padding: 0 }}>
          {students.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👥</div>
              <div className="empty-state-title">No students found</div>
              <p className="empty-state-text">No students match your active filters or search term.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Roll Number</th>
                    <th>Name</th>
                    <th>Branch</th>
                    <th>Year</th>
                    <th>Attendance %</th>
                    <th>Current Streak</th>
                    <th>Last Attended</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{student.rollNumber}</td>
                      <td>{student.name}</td>
                      <td>{student.branch}</td>
                      <td>{student.year}</td>
                      <td style={{ fontWeight: 800 }}>
                        <span style={{
                          color: student.percentage >= 85
                            ? 'var(--accent-green)'
                            : student.percentage >= 60
                            ? 'var(--accent-yellow)'
                            : 'var(--accent-red)'
                        }}>
                          {student.percentage}%
                        </span>
                      </td>
                      <td>
                        {student.currentStreak > 0 ? (
                          <span style={{ color: 'var(--accent-orange)', fontWeight: 600 }}>
                            🔥 {student.currentStreak} Days
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-dim)' }}>0</span>
                        )}
                      </td>
                      <td>
                        {student.lastAttended
                          ? new Date(student.lastAttended).toLocaleDateString('en-IN', { dateStyle: 'short' })
                          : <span style={{ color: 'var(--text-dim)' }}>Never</span>
                        }
                      </td>
                      <td>
                        <span className={`badge ${
                          student.status === 'excellent'
                            ? 'badge-green'
                            : student.status === 'average'
                            ? 'badge-yellow'
                            : 'badge-red'
                        }`}>
                          {student.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleViewDetails(student)}
                        >
                          👁️ View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Student Details Drawer / Modal */}
        {selectedStudent && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.7)',
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
            onClick={() => setSelectedStudent(null)}
          >
            <div
              className="glass-card-static"
              style={{
                width: '100%',
                maxWidth: '560px',
                maxHeight: '90vh',
                overflowY: 'auto',
                position: 'relative',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-primary)',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                }}
                onClick={() => setSelectedStudent(null)}
              >
                ✕
              </button>

              <h2 className="section-title mb-2">👤 Student Profile</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                <div
                  style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '50%',
                    background: 'var(--gradient-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '1.25rem',
                  }}
                >
                  {selectedStudent.name[0].toUpperCase()}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{selectedStudent.name}</h3>
                  <p className="text-secondary" style={{ fontSize: '0.8rem' }}>
                    {selectedStudent.rollNumber} • {selectedStudent.branch} • {selectedStudent.year} Year
                  </p>
                </div>
              </div>

              {detailLoading ? (
                <div className="text-center" style={{ padding: '2rem 0' }}>
                  <span className="loading-spinner lg"></span>
                  <p className="loading-text mt-1">Loading profile details...</p>
                </div>
              ) : studentDetails ? (
                <div>
                  {/* Quick stats box */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '0.5rem',
                      background: 'var(--bg-glass)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1rem',
                      textAlign: 'center',
                      marginBottom: '1.5rem',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>
                        {studentDetails.stats.percentage}%
                      </div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Attendance</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-orange)' }}>
                        🔥 {studentDetails.stats.currentStreak}
                      </div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Streak</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-green)' }}>
                        {studentDetails.stats.totalPresent}
                      </div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Present Days</div>
                    </div>
                  </div>

                  {/* Profile info list */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '0.5rem' }}>
                      <span className="text-secondary">Email</span>
                      <span style={{ fontWeight: 500 }}>{selectedStudent.email || 'N/A'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '0.5rem' }}>
                      <span className="text-secondary">Phone</span>
                      <span style={{ fontWeight: 500 }}>{selectedStudent.phone || 'N/A'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '0.5rem' }}>
                      <span className="text-secondary">Best Streak</span>
                      <span style={{ fontWeight: 500 }}>{studentDetails.stats.bestStreak} Days</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex-center gap-1">
                    {selectedStudent.phone && (
                      <a href={`tel:${selectedStudent.phone}`} className="btn btn-primary" style={{ flex: 1 }}>
                        📞 Call Student
                      </a>
                    )}
                    {selectedStudent.email && (
                      <a href={`mailto:${selectedStudent.email}`} className="btn btn-secondary" style={{ flex: 1 }}>
                        ✉️ Email Student
                      </a>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function StudentsListPage() {
  return (
    <Suspense fallback={
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading student directory...</p>
      </div>
    }>
      <StudentsListContent />
    </Suspense>
  );
}
