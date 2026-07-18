'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import Sidebar from '@/components/Sidebar';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

function ReportsContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [branch, setBranch] = useState('');
  const [year, setYear] = useState('');
  const [search, setSearch] = useState('');

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const url = new URL('/api/admin/students', window.location.origin);
      if (branch) url.searchParams.append('branch', branch);
      if (year) url.searchParams.append('year', year);
      if (search) url.searchParams.append('search', search);

      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load report data');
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
      fetchReportData();
    }
  }, [status, session, branch, year]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchReportData();
  };

  const exportToCSV = () => {
    if (students.length === 0) return;

    const headers = ['Roll Number', 'Name', 'Branch', 'Year', 'Total Present Days', 'Attendance Rate (%)', 'Current Streak (Days)'];
    const rows = students.map((s) => [
      s.rollNumber,
      s.name,
      s.branch,
      s.year,
      s.totalPresent,
      `${s.percentage}%`,
      s.currentStreak,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((val) => `"${val}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CDCIANS_Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = () => {
    if (students.length === 0) return;

    const doc = new jsPDF();
    const today = new Date().toLocaleDateString('en-IN', { dateStyle: 'long' });

    // Document title header
    doc.setFillColor(10, 14, 26); // #0a0e1a
    doc.rect(0, 0, 210, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('Helvetica', 'bold');
    doc.text('CDCIANS COLLEGE GROUP', 14, 18);

    doc.setFontSize(10);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text('Training and Placement Cell (TPO) Office', 14, 25);
    doc.text(`Report Generated: ${today}`, 14, 32);

    // Filter labels
    doc.setFontSize(12);
    doc.setTextColor(51, 65, 85); // slate-700
    doc.setFont('Helvetica', 'bold');
    doc.text('Attendance Performance Report', 14, 52);

    doc.setFontSize(10);
    doc.setFont('Helvetica', 'normal');
    doc.text(`Branch Filter: ${branch || 'All Branches'}`, 14, 60);
    doc.text(`Year Filter: ${year || 'All Years'}`, 14, 66);
    doc.text(`Total Records: ${students.length}`, 14, 72);

    // Construct table rows
    const tableHeaders = [['Roll No', 'Full Name', 'Branch', 'Year', 'Present', 'Attendance %', 'Streak']];
    const tableRows = students.map((s) => [
      s.rollNumber,
      s.name,
      s.branch,
      s.year,
      s.totalPresent,
      `${s.percentage}%`,
      s.currentStreak,
    ]);

    doc.autoTable({
      head: tableHeaders,
      body: tableRows,
      startY: 80,
      theme: 'grid',
      headStyles: {
        fillColor: [6, 182, 212], // #06b6d4 (Cyan)
        textColor: 255,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 9,
        cellPadding: 3,
      },
      columnStyles: {
        0: { cellWidth: 25 },
        1: { cellWidth: 55 },
        2: { cellWidth: 20 },
        3: { cellWidth: 20 },
        4: { cellWidth: 25 },
        5: { cellWidth: 30 },
        6: { cellWidth: 20 },
      },
    });

    doc.save(`CDCIANS_Attendance_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  if (status === 'loading' || loading) {
    return (
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Generating report views...</p>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content fade-in">
        <header className="page-header">
          <h1 className="page-title">📄 Training Reports & Exports</h1>
          <p className="page-subtitle">Filter training attendance data, review consistency, and export customized PDF/CSV reports for TPO records.</p>
        </header>

        {/* Filters */}
        <div className="glass-card-static mb-3">
          <div className="filter-bar">
            <form onSubmit={handleSearchSubmit} className="search-bar" style={{ flex: 1, minWidth: '240px' }}>
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Search student..."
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

            <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-success btn-sm" onClick={exportToPDF} disabled={students.length === 0}>
                📄 Export PDF
              </button>
              <button className="btn btn-secondary btn-sm" onClick={exportToCSV} disabled={students.length === 0}>
                📊 Export CSV
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-error mb-3">
            <span className="alert-icon">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Data View */}
        <div className="glass-card-static" style={{ padding: 0 }}>
          {students.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📄</div>
              <div className="empty-state-title">No report data found</div>
              <p className="empty-state-text">No attendance files match your search criteria.</p>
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
                    <th>Present Sessions</th>
                    <th>Attendance %</th>
                    <th>Current Streak</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td style={{ fontWeight: 700 }}>{student.rollNumber}</td>
                      <td>{student.name}</td>
                      <td>{student.branch}</td>
                      <td>{student.year}</td>
                      <td>{student.totalPresent} days</td>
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
                      <td>🔥 {student.currentStreak} Days</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading reports panel...</p>
      </div>
    }>
      <ReportsContent />
    </Suspense>
  );
}
