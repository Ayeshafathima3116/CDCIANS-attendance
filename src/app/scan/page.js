'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import Sidebar from '@/components/Sidebar';

export default function ScanPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  // GPS state
  const [gpsLatitude, setGpsLatitude] = useState(null);
  const [gpsLongitude, setGpsLongitude] = useState(null);
  const [gpsError, setGpsError] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(true);

  const scannerRef = useRef(null);
  const isProcessing = useRef(false);

  // Step 1: Check authentication
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  // Step 2: Request GPS coordinates from student browser on mount
  const requestLocation = () => {
    setGpsLoading(true);
    setGpsError(null);

    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your mobile browser. Try Chrome or Safari.');
      setGpsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsLatitude(position.coords.latitude);
        setGpsLongitude(position.coords.longitude);
        setGpsError(null);
        setGpsLoading(false);
      },
      (err) => {
        let msg = 'Failed to fetch GPS coordinates. ';
        if (err.code === 1) {
          msg += 'Please enable/allow GPS location permission in your browser settings to verify you are on campus.';
        } else {
          msg += err.message;
        }
        setGpsError(msg);
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  useEffect(() => {
    if (status === 'authenticated') {
      requestLocation();
    }
  }, [status]);

  // Step 3: Initialize camera scanner once coordinates are available
  useEffect(() => {
    if (status !== 'authenticated' || gpsLoading || gpsError || !gpsLatitude) return;

    const qrCodeSuccessCallback = async (decodedText) => {
      // Avoid double scan processing using ref instead of state to prevent re-renders
      if (isProcessing.current) return;
      isProcessing.current = true;
      
      setLoading(true);
      setError(null);

      try {
        const response = await fetch('/api/qr/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            qrData: decodedText,
            latitude: gpsLatitude,
            longitude: gpsLongitude,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.error || 'Verification failed');
          isProcessing.current = false;
        } else {
          setSuccessMsg(data.message || 'Attendance marked successfully! 🎉');
          setScanResult(data);
          // Play success beep
          try {
            const context = new (window.AudioContext || window.webkitAudioContext)();
            const osc = context.createOscillator();
            const gain = context.createGain();
            osc.connect(gain);
            gain.connect(context.destination);
            osc.frequency.setValueAtTime(880, context.currentTime); // A5 note
            gain.gain.setValueAtTime(0.1, context.currentTime);
            osc.start();
            osc.stop(context.currentTime + 0.15);
          } catch {}
        }
      } catch (err) {
        setError('Network error, please try again.');
        isProcessing.current = false;
      } finally {
        setLoading(false);
      }
    };

    // Only initialize scanner if it doesn't exist to prevent strict mode crashes
    if (!scannerRef.current) {
      const scanner = new Html5QrcodeScanner(
        'reader',
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        false
      );

      scanner.render(qrCodeSuccessCallback, (errorMessage) => {
        // Ignore routine scan errors
      });

      scannerRef.current = scanner;
    }

    // Cleanup function
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch((err) => console.error('Failed to clear scanner', err));
        scannerRef.current = null;
      }
    };
  }, [status, gpsLoading, gpsError, gpsLatitude, gpsLongitude]);

  if (status === 'loading') {
    return (
      <div className="loading-page">
        <span className="loading-spinner lg"></span>
        <p className="loading-text">Loading scanner...</p>
      </div>
    );
  }

  const resetScanner = () => {
    isProcessing.current = false;
    setSuccessMsg(null);
    setError(null);
    setScanResult(null);
    requestLocation();
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content fade-in">
        <header className="page-header">
          <h1 className="page-title">📷 Scan Wall QR Poster</h1>
          <p className="page-subtitle">Scan the printed wall QR code. GPS location verification will match you with college coordinates.</p>
        </header>

        <div className="scanner-container">
          <div className="glass-card-static text-center">
            {gpsLoading ? (
              <div style={{ padding: '3rem 1rem' }}>
                <span className="loading-spinner lg"></span>
                <p className="loading-text mt-2" style={{ fontWeight: 600 }}>📡 Securing GPS coordinates...</p>
                <p className="text-secondary" style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>
                  Please click &quot;Allow Location Permission&quot; if prompted by your phone browser.
                </p>
              </div>
            ) : gpsError ? (
              <div className="scan-result error">
                <div className="scan-result-icon">📍</div>
                <h3 className="scan-result-text mb-2">Location Required</h3>
                <p className="mb-3" style={{ fontSize: '0.875rem' }}>{gpsError}</p>
                <button className="btn btn-primary" onClick={requestLocation}>
                  🔄 Try Capturing GPS Again
                </button>
              </div>
            ) : successMsg ? (
              <div className="scan-result success">
                <div className="scan-result-icon">✅</div>
                <h3 className="scan-result-text mb-2">Check-in Complete!</h3>
                <p className="mb-2">{successMsg}</p>
                {scanResult?.streak !== undefined && (
                  <div className="streak-display flex-center mb-3">
                    <span className="streak-fire">🔥</span>
                    <span>Current Streak: {scanResult.streak} Days</span>
                  </div>
                )}
                <a href="/dashboard/student" className="btn btn-primary mt-2" style={{ width: '100%' }}>
                  Go to Dashboard
                </a>
              </div>
            ) : error ? (
              <div className="scan-result error">
                <div className="scan-result-icon">❌</div>
                <h3 className="scan-result-text mb-2">Check-in Failed</h3>
                <p className="mb-3" style={{ fontSize: '0.9rem' }}>{error}</p>
                <button className="btn btn-primary" onClick={resetScanner}>
                  Try Again
                </button>
              </div>
            ) : (
              <div>
                <p className="text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                  Point camera at the printed wall QR code.<br />
                  <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                    📡 GPS Lock: Ready ({gpsLatitude.toFixed(4)}, {gpsLongitude.toFixed(4)})
                  </span>
                </p>
                <div id="reader" className="scanner-viewfinder"></div>
                {loading && (
                  <div className="flex-center gap-1 mt-2">
                    <span className="loading-spinner"></span>
                    <span className="loading-text">Checking coordinates...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
