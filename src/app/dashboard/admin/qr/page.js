'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';

export default function AdminQRPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Form coordinates state
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [radius, setRadius] = useState('50');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');

  const checkQRStatus = async () => {
    try {
      const res = await fetch('/api/qr/generate');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch status');
      setQrData(data);
      if (data.collegeConfig) {
        setLatitude(data.collegeConfig.latitude.toString());
        setLongitude(data.collegeConfig.longitude.toString());
        setRadius(data.collegeConfig.radius.toString());
        setStartTime(data.collegeConfig.startTime || '09:00');
        setEndTime(data.collegeConfig.endTime || '17:00');
      }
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
      checkQRStatus();

      // Poll scanned counts every 10 seconds to show dynamic updates
      const pollInterval = setInterval(() => {
        fetch('/api/qr/generate')
          .then((res) => res.json())
          .then((data) => {
            setQrData((prev) => ({ ...prev, scannedCount: data.scannedCount }));
          })
          .catch(() => {});
      }, 10000);

      return () => clearInterval(pollInterval);
    }
  }, [status, session]);

  const captureCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setLocationLoading(true);
    setError(null);
    setSuccess(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setLocationLoading(false);
        setSuccess('Successfully captured your current coordinates!');
      },
      (err) => {
        setError(`Failed to retrieve location: ${err.message}. Make sure to allow browser location access.`);
        setLocationLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/qr/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          radius: parseInt(radius, 10),
          startTime,
          endTime,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save config');

      setSuccess('College location settings updated successfully!');
      setQrData((prev) => ({ ...prev, collegeConfig: data.collegeConfig }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaveLoading(false);
    }
  };

  const printFlyer = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Print CDCIANS Attendance QR Code</title>
          <style>
            body {
              font-family: 'Helvetica', sans-serif;
              text-align: center;
              padding: 3rem;
              color: #0f172a;
            }
            .border-box {
              border: 10px double #06b6d4;
              border-radius: 20px;
              padding: 3rem;
              max-width: 600px;
              margin: 0 auto;
            }
            h1 {
              font-size: 2.5rem;
              margin-bottom: 0.5rem;
              letter-spacing: -1px;
            }
            h2 {
              font-size: 1.25rem;
              color: #64748b;
              margin-bottom: 2rem;
              font-weight: 500;
            }
            img {
              width: 320px;
              height: 320px;
              margin-bottom: 2rem;
            }
            .instructions {
              font-size: 1.1rem;
              line-height: 1.6;
              color: #334155;
            }
            .bold {
              font-weight: bold;
              color: #06b6d4;
            }
            .footer {
              margin-top: 3rem;
              font-size: 0.8rem;
              color: #94a3b8;
              text-transform: uppercase;
              letter-spacing: 2px;
            }
          </style>
        </head>
        <body onload="window.print()">
          <div class="border-box">
            <h1>CDCIANS ATTENDANCE</h1>
            <h2>Training & Placement Office (TPO)</h2>
            <img src="${qrData.qrImage}" alt="Attendance QR Code" />
            <div class="instructions">
              <p>1. Open <span class="bold">http://${window.location.host}</span> on your phone</p>
              <p>2. Log in with your Roll Number & Password</p>
              <p>3. Click "Scan QR Code" and scan this wall poster</p>
              <p><span class="bold">Note:</span> Browser GPS location must be enabled to check-in successfully.</p>
            </div>
            <div class="footer">CDCIANS College Group</div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (status === 'loading' || loading) {
    return (
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading QR flyer panel...</p>
      </div>
    );
  }

  const progressPercent = qrData?.totalStudents > 0 
    ? Math.round((qrData.scannedCount / qrData.totalStudents) * 100) 
    : 0;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content fade-in">
        <header className="page-header">
          <h1 className="page-title">📱 Wall QR & Geofence Manager</h1>
          <p className="page-subtitle">Print a permanent wall check-in QR code for the classroom, and set college GPS boundaries.</p>
        </header>

        {error && (
          <div className="alert alert-error mb-2">
            <span className="alert-icon">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success mb-2">
            <span className="alert-icon">✅</span>
            <span>{success}</span>
          </div>
        )}

        <div className="grid-2">
          {/* Printable QR Display Panel */}
          <div className="glass-card-static text-center" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <h3 className="section-title">Static Wall poster QR</h3>
            <p className="text-secondary mt-1" style={{ fontSize: '0.8rem', maxWidth: '280px' }}>
              Print this QR code and mount it permanently on your college seminar hall or classroom wall.
            </p>
            
            <div className="qr-container" style={{ animation: 'none' }}>
              <img src={qrData?.qrImage} alt="CDCIANS Permanent Wall QR Code" />
            </div>

            <button className="btn btn-primary" onClick={printFlyer}>
              🖨️ Print Wall QR Flyer
            </button>
          </div>

          {/* Location Settings Form */}
          <div className="glass-card-static" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3 className="section-title mb-2">📍 College Geofence & Time Settings</h3>
              <p className="text-secondary mb-3" style={{ fontSize: '0.8rem' }}>
                Define the physical center coordinates and the daily allowed time window for marking attendance.
              </p>

              <form onSubmit={handleSaveConfig}>
                <div className="form-group">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: '100%', marginBottom: '1.25rem' }}
                    onClick={captureCurrentLocation}
                    disabled={locationLoading}
                  >
                    {locationLoading ? (
                      <>
                        <span className="loading-spinner"></span> Retrieving GPS...
                      </>
                    ) : (
                      '📍 Use My Current Location (TPO GPS)'
                    )}
                  </button>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="latitude">Latitude</label>
                    <input
                      id="latitude"
                      type="number"
                      step="0.000001"
                      className="form-input"
                      placeholder="e.g. 17.38504"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="longitude">Longitude</label>
                    <input
                      id="longitude"
                      type="number"
                      step="0.000001"
                      className="form-input"
                      placeholder="e.g. 78.48667"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="radius">Check-in Radius (Meters)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <input
                      id="radius"
                      type="range"
                      min="10"
                      max="1000"
                      step="5"
                      style={{ flex: 1, accentColor: 'var(--accent-cyan)' }}
                      value={radius}
                      onChange={(e) => setRadius(e.target.value)}
                    />
                    <span style={{ fontWeight: 800, width: '50px', textAlign: 'right' }}>{radius}m</span>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="startTime">Start Time</label>
                    <input
                      id="startTime"
                      type="time"
                      className="form-input"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="endTime">End Time</label>
                    <input
                      id="endTime"
                      type="time"
                      className="form-input"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-success"
                  style={{ width: '100%', marginTop: '1rem' }}
                  disabled={saveLoading}
                >
                  {saveLoading ? 'Saving Settings...' : '💾 Save Geofence Settings'}
                </button>
              </form>
            </div>

            <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '1.5rem', marginTop: '1.5rem' }}>
              <div className="flex-center mb-1" style={{ justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <span>Scans completed today:</span>
                <span style={{ fontWeight: 800, color: 'var(--accent-cyan)' }}>{qrData?.scannedCount || 0} students</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
