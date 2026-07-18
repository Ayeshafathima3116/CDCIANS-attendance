import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="landing-page">
      <div className="landing-hero">
        <div className="landing-badge">
          ⚡ Powered by Consistency
        </div>

        <h1 className="landing-title">
          Track Your <span className="gradient-text">CDCIANS</span>
          <br />
          Attendance
        </h1>

        <p className="landing-description">
          Stay consistent, stay ahead. Mark your daily attendance with a simple QR scan,
          track your streak, and prove your dedication to the CDCIANS community.
        </p>

        <div className="landing-actions">
          <Link href="/login" className="btn btn-primary btn-lg">
            🔐 Login
          </Link>
          <Link href="/register" className="btn btn-secondary btn-lg">
            📝 Register
          </Link>
        </div>
      </div>

      <div className="landing-features">
        <div className="feature-card">
          <div className="feature-icon">📱</div>
          <h3 className="feature-title">QR Code Scan</h3>
          <p className="feature-text">
            Your TPO generates a daily QR code. Simply scan it with your phone to mark
            your attendance — no proxy, no shortcuts.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">🔥</div>
          <h3 className="feature-title">Streak Tracker</h3>
          <p className="feature-text">
            Build your consistency streak day by day. See your current and best streaks,
            and never break the chain!
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">🏆</div>
          <h3 className="feature-title">Leaderboard</h3>
          <p className="feature-text">
            Compete with your peers. The leaderboard ranks students by attendance
            percentage and consistency — are you in the top 3?
          </p>
        </div>
      </div>
    </div>
  );
}
