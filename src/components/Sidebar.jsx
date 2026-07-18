'use client';

import { useSession, signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';

const adminNavItems = [
  { label: 'Overview', href: '/dashboard/admin', icon: '📊' },
  { label: 'Generate QR', href: '/dashboard/admin/qr', icon: '📱' },
  { label: 'Students', href: '/dashboard/admin/students', icon: '👥' },
  { label: 'Reports', href: '/dashboard/admin/reports', icon: '📄' },
  { label: 'Daily Logs', href: '/dashboard/admin/logs', icon: '⏱️' },
  { label: 'Leaderboard', href: '/leaderboard', icon: '🏆' },
  { label: 'Change Password', href: '/dashboard/change-password', icon: '🔑' },
];

const studentNavItems = [
  { label: 'Dashboard', href: '/dashboard/student', icon: '📊' },
  { label: 'Scan QR', href: '/scan', icon: '📷' },
  { label: 'Leaderboard', href: '/leaderboard', icon: '🏆' },
  { label: 'Change Password', href: '/dashboard/change-password', icon: '🔑' },
];

export default function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  if (!session) return null;

  const isAdmin = session.user.role === 'ADMIN';
  const navItems = isAdmin ? adminNavItems : studentNavItems;

  const getInitials = (name) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const isActive = (href) => {
    if (href === '/dashboard/admin' || href === '/dashboard/student') {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Header */}
      <div className="mobile-header">
        <button className="mobile-menu-btn" onClick={() => setIsOpen(true)}>
          ☰
        </button>
        <span className="mobile-logo">CDCIANS</span>
        <button
          className="mobile-menu-btn"
          onClick={() => signOut({ callbackUrl: '/' })}
          title="Logout"
        >
          🚪
        </button>
      </div>

      {/* Sidebar Overlay */}
      <div
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">CDCIANS</div>
          <div className="sidebar-subtitle">Attendance Tracker</div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">
            {isAdmin ? 'Administration' : 'My Space'}
          </div>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${isActive(item.href) ? 'active' : ''}`}
              onClick={() => setIsOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{getInitials(session.user.name)}</div>
            <div className="user-details">
              <div className="user-name">{session.user.name}</div>
              <div className="user-role">
                {isAdmin ? 'TPO Admin' : session.user.rollNumber}
              </div>
            </div>
          </div>
          <button
            className="btn btn-ghost"
            style={{ width: '100%', marginTop: '0.5rem' }}
            onClick={() => signOut({ callbackUrl: '/' })}
          >
            🚪 Logout
          </button>
        </div>
      </aside>
    </>
  );
}
