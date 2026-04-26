import React from 'react';
import { useStore } from '../store.js';

export default function LoadingScreen() {
  const { progress, error, setStatus, reset } = useStore();
  const { stage, percent } = progress;

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.errorIcon}>⚠</div>
          <div style={styles.errorTitle}>Analysis Failed</div>
          <div style={styles.errorMsg}>{error}</div>
          <div style={styles.errorHints}>
            <div style={styles.hint}>• Check if the repository is public</div>
            <div style={styles.hint}>• Add a Personal Access Token for private repos or higher rate limits</div>
            <div style={styles.hint}>• Ensure the URL format is correct (github.com/owner/repo)</div>
          </div>
          <button style={styles.retryBtn} onClick={reset}>← Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.scanLines} />
        
        <div style={styles.iconWrap}>
          <div style={styles.pulseRing} />
          <div style={styles.pulseRing2} />
          <span style={styles.icon}>⬡</span>
        </div>

        <div style={styles.stageText}>{stage || 'Initializing...'}</div>

        <div style={styles.progressBar}>
          <div style={{ ...styles.progressFill, width: `${percent}%` }}>
            <div style={styles.progressGlow} />
          </div>
        </div>

        <div style={styles.percentText}>{percent}%</div>

        <div style={styles.subText}>
          Fetching files and analyzing import statements...
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg)',
  },
  card: {
    position: 'relative',
    width: '380px',
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: '20px',
    padding: '40px 36px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '20px',
    overflow: 'hidden',
    boxShadow: '0 0 80px rgba(0,212,255,0.04)',
  },
  scanLines: {
    position: 'absolute',
    inset: 0,
    backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,212,255,0.015) 2px, rgba(0,212,255,0.015) 4px)',
    pointerEvents: 'none',
  },
  iconWrap: {
    position: 'relative',
    width: '72px',
    height: '72px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: '72px',
    height: '72px',
    border: '1px solid var(--accent)',
    borderRadius: '50%',
    opacity: 0,
    animation: 'pulse 2s ease-out infinite',
  },
  pulseRing2: {
    position: 'absolute',
    width: '72px',
    height: '72px',
    border: '1px solid var(--accent)',
    borderRadius: '50%',
    opacity: 0,
    animation: 'pulse 2s ease-out infinite 0.7s',
  },
  icon: {
    fontSize: '36px',
    color: 'var(--accent)',
    animation: 'rotate 4s linear infinite',
    display: 'block',
  },
  stageText: {
    fontFamily: 'var(--font-mono)',
    fontSize: '13px',
    color: 'var(--text-primary)',
    textAlign: 'center',
    minHeight: '20px',
  },
  progressBar: {
    width: '100%',
    height: '4px',
    background: 'var(--bg-elevated)',
    borderRadius: '2px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: 'var(--accent)',
    borderRadius: '2px',
    transition: 'width 0.4s ease',
    position: 'relative',
  },
  progressGlow: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '40px',
    height: '100%',
    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.5))',
    animation: 'shimmer 1.5s ease infinite',
  },
  percentText: {
    fontFamily: 'var(--font-display)',
    fontSize: '28px',
    fontWeight: '700',
    color: 'var(--accent)',
    letterSpacing: '-1px',
  },
  subText: {
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    color: 'var(--text-muted)',
    textAlign: 'center',
    lineHeight: '1.6',
  },
  errorIcon: {
    fontSize: '32px',
    color: 'var(--orange)',
  },
  errorTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '20px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  errorMsg: {
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    color: 'var(--orange)',
    textAlign: 'center',
    padding: '10px 14px',
    background: 'rgba(247,129,102,0.08)',
    border: '1px solid rgba(247,129,102,0.2)',
    borderRadius: '6px',
    width: '100%',
    wordBreak: 'break-word',
  },
  errorHints: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  hint: {
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    color: 'var(--text-secondary)',
    lineHeight: '1.6',
  },
  retryBtn: {
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-bright)',
    borderRadius: '6px',
    padding: '8px 16px',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    cursor: 'pointer',
  },
};

const style = document.createElement('style');
style.textContent = `
  @keyframes pulse { 0% { transform: scale(0.8); opacity: 0.8; } 100% { transform: scale(1.8); opacity: 0; } }
  @keyframes rotate { to { transform: rotate(360deg); } }
  @keyframes shimmer { 0%,100% { opacity: 0; } 50% { opacity: 1; } }
`;
document.head.appendChild(style);
