'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import Sidebar from '@/components/Sidebar';

function LeaderboardContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [branch, setBranch] = useState('');
  const [year, setYear] = useState('');

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const url = new URL('/api/leaderboard', window.location.origin);
      if (branch) url.searchParams.append('branch', branch);
      if (year) url.searchParams.append('year', year);

      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load leaderboard');
      setLeaderboard(data.leaderboard);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchLeaderboard();
    }
  }, [status, branch, year]);

  if (status === 'loading' || loading) {
    return (
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading leaderboard rankings...</p>
      </div>
    );
  }

  // Extract top 3 for podium
  const topThree = leaderboard.slice(0, 3);
  const restOfStudents = leaderboard.slice(3);

  // Helper to place podium items in correct order: [Silver, Gold, Bronze]
  const getPodiumOrder = (podiumItems) => {
    const ordered = [];
    if (podiumItems[1]) ordered.push({ ...podiumItems[1], class: 'silver', medal: '🥈' }); // 2nd place
    if (podiumItems[0]) ordered.push({ ...podiumItems[0], class: 'gold', medal: '🥇' });  // 1st place
    if (podiumItems[2]) ordered.push({ ...podiumItems[2], class: 'bronze', medal: '🥉' }); // 3rd place
    return ordered;
  };

  const podiumSorted = getPodiumOrder(topThree);

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content fade-in">
        <header className="page-header">
          <h1 className="page-title">🏆 Consistency Leaderboard</h1>
          <p className="page-subtitle">Celebrating the most consistent CDCIANS attending regular evening training sessions.</p>
        </header>

        {/* Filters */}
        <div className="glass-card-static mb-3">
          <div className="filter-bar">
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
          </div>
        </div>

        {error && (
          <div className="alert alert-error mb-3">
            <span className="alert-icon">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {leaderboard.length === 0 ? (
          <div className="glass-card-static text-center">
            <div className="empty-state">
              <div className="empty-state-icon">🏆</div>
              <div className="empty-state-title">No rankings yet</div>
              <p className="empty-state-text">No student data fits the selected filters or there are no active sessions yet.</p>
            </div>
          </div>
        ) : (
          <div>
            {/* Podium */}
            {topThree.length > 0 && (
              <div className="leaderboard-podium">
                {podiumSorted.map((player) => (
                  <div key={player.id} className={`podium-item ${player.class}`}>
                    <div className="podium-rank">{player.medal}</div>
                    <div className="podium-name">{player.name}</div>
                    <div className="podium-stats">
                      {player.rollNumber} • {player.branch}
                    </div>
                    <div className="podium-percentage">{player.percentage}%</div>
                    <div className="badge badge-yellow mt-1">
                      🔥 {player.currentStreak} Day Streak
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Rest of Students */}
            <div className="glass-card-static" style={{ padding: 0 }}>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: '80px', textAlign: 'center' }}>Rank</th>
                      <th>Roll Number</th>
                      <th>Name</th>
                      <th>Branch</th>
                      <th>Year</th>
                      <th>Attendance Rate</th>
                      <th>Current Streak</th>
                      <th>Best Streak</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Add back top three in regular rows if desired, or show rest of students */}
                    {leaderboard.map((student) => {
                      const isTop3 = student.rank <= 3;
                      const medal = student.rank === 1 ? '🥇' : student.rank === 2 ? '🥈' : student.rank === 3 ? '🥉' : null;

                      return (
                        <tr
                          key={student.id}
                          style={
                            isTop3
                              ? { background: 'rgba(255, 255, 255, 0.02)' }
                              : {}
                          }
                        >
                          <td style={{ textAlign: 'center', fontWeight: 800, fontSize: isTop3 ? '1.1rem' : '0.9rem' }}>
                            {medal || `#${student.rank}`}
                          </td>
                          <td style={{ fontWeight: 700 }}>{student.rollNumber}</td>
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
                          <td style={{ color: 'var(--text-muted)' }}>{student.bestStreak} Days</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function LeaderboardPage() {
  return (
    <Suspense fallback={
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading consistency rankings...</p>
      </div>
    }>
      <LeaderboardContent />
    </Suspense>
  );
}
