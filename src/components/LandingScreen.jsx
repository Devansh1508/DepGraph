import React, { useState } from 'react';
import { Github, Key, ChevronRight, AlertCircle, Zap } from 'lucide-react';
import { useStore } from '../store.js';
import { parseGithubUrl, analyzeRepo } from '../utils/github.js';

const EXAMPLE_REPOS = [
  'https://github.com/vitejs/vite',
  'https://github.com/facebook/react',
  'https://github.com/vuejs/vue',
];

export default function LandingScreen() {
  const { token, setToken, repoUrl, setRepoUrl, setProgress, setAnalysisResult, setError, setStatus, status } = useStore();
  const [showToken, setShowToken] = useState(false);
  const [localError, setLocalError] = useState('');

  const loading = status === 'loading';

  async function handleAnalyze() {
    setLocalError('');
    const parsed = parseGithubUrl(repoUrl);
    if (!parsed) {
      setLocalError('Invalid GitHub URL. Try: https://github.com/owner/repo');
      return;
    }
    setStatus('loading');
    try {
      const result = await analyzeRepo(parsed.owner, parsed.repo, token || null, (p) => {
        setProgress(p);
      });
      setAnalysisResult(result);
    } catch (e) {
      setError(e.message || 'Failed to analyze repository');
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleAnalyze();
  }

  return (
    <div style={styles.container}>
      {/* Animated grid background */}
      <div style={styles.gridOverlay} />

      {/* Glow orbs */}
      <div style={{ ...styles.orb, left: '10%', top: '20%' }} />
      <div style={{ ...styles.orb, right: '15%', bottom: '25%', background: 'radial-gradient(circle, rgba(188,140,255,0.08) 0%, transparent 70%)' }} />

      <div style={styles.content}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.logo}>
            <div style={styles.logoIcon}>
              <Zap size={20} color="#00d4ff" />
            </div>
            <span style={styles.logoText}>DepGraph</span>
          </div>
          <div style={styles.tagline}>GitHub File Dependency Visualizer</div>
        </div>

        {/* Main card */}
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <Github size={18} color="#8b949e" />
            <span style={styles.cardTitle}>Enter Repository URL</span>
          </div>

          <div style={styles.inputRow}>
            <input
              style={styles.input}
              type="text"
              placeholder="https://github.com/owner/repo"
              value={repoUrl}
              onChange={e => setRepoUrl(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
            />
            <button
              style={{ ...styles.analyzeBtn, ...(loading ? styles.analyzeBtnDisabled : {}) }}
              onClick={handleAnalyze}
              disabled={loading || !repoUrl.trim()}
            >
              {loading ? (
                <span style={styles.spinner} />
              ) : (
                <>Analyze <ChevronRight size={16} /></>
              )}
            </button>
          </div>

          {/* Token section */}
          <div style={styles.tokenSection}>
            <button style={styles.tokenToggle} onClick={() => setShowToken(s => !s)}>
              <Key size={13} />
              <span>{showToken ? 'Hide' : 'Add'} Personal Access Token</span>
              <span style={styles.tokenOptional}>(optional — increases rate limit)</span>
            </button>

            {showToken && (
              <div style={styles.tokenInputWrap}>
                <input
                  style={{ ...styles.input, ...styles.tokenInput }}
                  type="password"
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  value={token}
                  onChange={e => setToken(e.target.value)}
                />
                <div style={styles.tokenHint}>
                  Without a token: 60 requests/hour · With token: 5,000 requests/hour
                </div>
                {token && (
                  <button style={styles.clearToken} onClick={() => setToken('')}>
                    Clear token
                  </button>
                )}
              </div>
            )}
          </div>

          {localError && (
            <div style={styles.errorBox}>
              <AlertCircle size={14} />
              <span>{localError}</span>
            </div>
          )}

          {/* Examples */}
          <div style={styles.examples}>
            <span style={styles.examplesLabel}>Try:</span>
            {EXAMPLE_REPOS.map(url => (
              <button key={url} style={styles.exampleBtn} onClick={() => setRepoUrl(url)} disabled={loading}>
                {url.replace('https://github.com/', '')}
              </button>
            ))}
          </div>
        </div>

        {/* Features */}
        <div style={styles.features}>
          {[
            { icon: '🗂', text: 'Folder clusters' },
            { icon: '🔗', text: 'Import chains' },
            { icon: '💥', text: 'Impact analysis' },
            { icon: '🔍', text: 'File search' },
          ].map(f => (
            <div key={f.text} style={styles.feature}>
              <span>{f.icon}</span>
              <span style={styles.featureText}>{f.text}</span>
            </div>
          ))}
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
    position: 'relative',
    overflow: 'hidden',
    background: 'var(--bg)',
  },
  gridOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundImage: `
      linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)
    `,
    backgroundSize: '40px 40px',
    mask: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%)',
  },
  orb: {
    position: 'absolute',
    width: '500px',
    height: '500px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(0,212,255,0.06) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  content: {
    position: 'relative',
    width: '100%',
    maxWidth: '560px',
    padding: '0 24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '28px',
    alignItems: 'center',
  },
  header: {
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  logoIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    background: 'var(--accent-dim)',
    border: '1px solid var(--accent-glow)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: 'var(--font-display)',
    fontSize: '28px',
    fontWeight: '800',
    color: 'var(--text-primary)',
    letterSpacing: '-0.5px',
  },
  tagline: {
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    color: 'var(--text-secondary)',
    letterSpacing: '2px',
    textTransform: 'uppercase',
  },
  card: {
    width: '100%',
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: '16px',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    boxShadow: '0 8px 40px rgba(0,0,0,0.4)',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '4px',
  },
  cardTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--text-secondary)',
    letterSpacing: '0.5px',
  },
  inputRow: {
    display: 'flex',
    gap: '10px',
  },
  input: {
    flex: 1,
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-bright)',
    borderRadius: '8px',
    padding: '10px 14px',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-mono)',
    fontSize: '13px',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  analyzeBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 18px',
    background: 'var(--accent)',
    border: 'none',
    borderRadius: '8px',
    color: '#000',
    fontFamily: 'var(--font-display)',
    fontWeight: '700',
    fontSize: '13px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'opacity 0.2s',
  },
  analyzeBtnDisabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
  spinner: {
    width: '14px',
    height: '14px',
    border: '2px solid rgba(0,0,0,0.3)',
    borderTop: '2px solid #000',
    borderRadius: '50%',
    animation: 'spin 0.7s linear infinite',
    display: 'inline-block',
  },
  tokenSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  tokenToggle: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    cursor: 'pointer',
    padding: '0',
    textAlign: 'left',
  },
  tokenOptional: {
    color: 'var(--text-muted)',
    fontSize: '11px',
  },
  tokenInputWrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  tokenInput: {
    fontSize: '12px',
  },
  tokenHint: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    fontFamily: 'var(--font-mono)',
  },
  clearToken: {
    alignSelf: 'flex-start',
    background: 'none',
    border: 'none',
    color: 'var(--orange)',
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    cursor: 'pointer',
    padding: '0',
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    background: 'rgba(247,129,102,0.08)',
    border: '1px solid rgba(247,129,102,0.2)',
    borderRadius: '6px',
    color: 'var(--orange)',
    fontSize: '12px',
    fontFamily: 'var(--font-mono)',
  },
  examples: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    alignItems: 'center',
    borderTop: '1px solid var(--border)',
    paddingTop: '14px',
  },
  examplesLabel: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    fontFamily: 'var(--font-mono)',
  },
  exampleBtn: {
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: '4px',
    padding: '3px 8px',
    color: 'var(--accent)',
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    cursor: 'pointer',
  },
  features: {
    display: 'flex',
    gap: '24px',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  feature: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  featureText: {
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    color: 'var(--text-secondary)',
  },
};

// Inject keyframe animation
const style = document.createElement('style');
style.textContent = `@keyframes spin { to { transform: rotate(360deg); } }`;
document.head.appendChild(style);
