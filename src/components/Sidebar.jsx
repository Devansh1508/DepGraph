import React, { useState, useMemo } from 'react';
import { X, Search, ChevronRight, GitBranch, ArrowUpRight, ArrowDownLeft, Layers, RotateCcw } from 'lucide-react';
import { useStore } from '../store.js';
import { getFileColor, getFileExtension } from '../utils/github.js';

export default function Sidebar() {
  const {
    analysisResult,
    selectedFile,
    setSelectedFile,
    filter,
    setFilter,
    searchQuery,
    setSearchQuery,
    reset,
    sidebarOpen,
    setSidebarOpen,
  } = useStore();

  const { dependencyMap, dependentsMap, files, owner, repo } = analysisResult;

  const deps = selectedFile ? (dependencyMap[selectedFile] || []) : [];
  const dependents = selectedFile ? (dependentsMap[selectedFile] || []) : [];

  const allFiles = useMemo(() => {
    const sorted = [...files].sort((a, b) => {
      const aScore = (dependentsMap[a.path] || []).length;
      const bScore = (dependentsMap[b.path] || []).length;
      return bScore - aScore;
    });
    if (!searchQuery) return sorted;
    return sorted.filter(f => f.path.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [files, dependencyMap, dependentsMap, searchQuery]);

  const totalFiles = files.length;
  const totalEdges = Object.values(dependencyMap).reduce((s, v) => s + v.length, 0);

  // Impact: transitively affected files
  const impactCount = useMemo(() => {
    if (!selectedFile) return 0;
    const visited = new Set();
    const queue = [...(dependentsMap[selectedFile] || [])];
    while (queue.length) {
      const cur = queue.shift();
      if (!visited.has(cur)) {
        visited.add(cur);
        (dependentsMap[cur] || []).forEach(d => queue.push(d));
      }
    }
    return visited.size;
  }, [selectedFile, dependentsMap]);

  if (!sidebarOpen) {
    return (
      <button style={styles.openBtn} onClick={() => setSidebarOpen(true)}>
        <Layers size={16} />
      </button>
    );
  }

  return (
    <div style={styles.sidebar}>
      {/* Repo header */}
      <div style={styles.repoHeader}>
        <div style={styles.repoInfo}>
          <GitBranch size={13} color="var(--accent)" />
          <span style={styles.repoName}>{owner}/{repo}</span>
        </div>
        <div style={styles.headerActions}>
          <button style={styles.iconBtn} onClick={() => setSidebarOpen(false)} title="Collapse sidebar">
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div style={styles.statsRow}>
        <div style={styles.stat}>
          <span style={styles.statNum}>{totalFiles}</span>
          <span style={styles.statLabel}>files</span>
        </div>
        <div style={styles.statDivider} />
        <div style={styles.stat}>
          <span style={styles.statNum}>{totalEdges}</span>
          <span style={styles.statLabel}>deps</span>
        </div>
        <div style={styles.statDivider} />
        <button style={styles.resetBtn} onClick={reset} title="Analyze another repo">
          <RotateCcw size={12} />
          <span>New repo</span>
        </button>
      </div>

      {/* Filter tabs */}
      <div style={styles.filterSection}>
        <div style={styles.filterLabel}>View</div>
        <div style={styles.filterTabs}>
          {[
            { id: 'all', label: 'All', icon: null },
            { id: 'dependencies', label: 'Imports', icon: <ArrowUpRight size={10} /> },
            { id: 'dependents', label: 'Importers', icon: <ArrowDownLeft size={10} /> },
            { id: 'impact', label: 'Impact', icon: '💥' },
          ].map(f => (
            <button
              key={f.id}
              style={{
                ...styles.filterTab,
                ...(filter === f.id ? styles.filterTabActive : {}),
              }}
              onClick={() => setFilter(f.id)}
              disabled={f.id !== 'all' && !selectedFile}
              title={f.id !== 'all' && !selectedFile ? 'Select a file first' : undefined}
            >
              {f.icon && <span>{f.icon}</span>}
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Selected file panel */}
      {selectedFile && (
        <div style={styles.selectedPanel}>
          <div style={styles.selectedHeader}>
            <div style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: getFileColor(getFileExtension(selectedFile)),
              flexShrink: 0,
            }} />
            <span style={styles.selectedPath}>{selectedFile}</span>
            <button style={styles.iconBtn} onClick={() => setSelectedFile(null)}>
              <X size={12} />
            </button>
          </div>

          <div style={styles.selectedStats}>
            <div style={styles.selectedStat}>
              <span style={{ color: 'var(--accent)', fontSize: '16px', fontWeight: '700' }}>
                {deps.length}
              </span>
              <span style={styles.selectedStatLabel}>imports</span>
            </div>
            <div style={styles.selectedStat}>
              <span style={{ color: 'var(--orange)', fontSize: '16px', fontWeight: '700' }}>
                {dependents.length}
              </span>
              <span style={styles.selectedStatLabel}>importers</span>
            </div>
            <div style={styles.selectedStat}>
              <span style={{ color: 'var(--purple)', fontSize: '16px', fontWeight: '700' }}>
                {impactCount}
              </span>
              <span style={styles.selectedStatLabel}>impact</span>
            </div>
          </div>

          {deps.length > 0 && (
            <div style={styles.depList}>
              <div style={styles.depListLabel}>
                <ArrowUpRight size={10} color="var(--accent)" /> Imports ({deps.length})
              </div>
              {deps.slice(0, 8).map(d => (
                <button key={d} style={styles.depItem} onClick={() => setSelectedFile(d)}>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: getFileColor(getFileExtension(d)), flexShrink: 0 }} />
                  <span style={styles.depPath}>{d.split('/').pop()}</span>
                  <ChevronRight size={10} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                </button>
              ))}
              {deps.length > 8 && <div style={styles.more}>+{deps.length - 8} more</div>}
            </div>
          )}

          {dependents.length > 0 && (
            <div style={styles.depList}>
              <div style={styles.depListLabel}>
                <ArrowDownLeft size={10} color="var(--orange)" /> Importers ({dependents.length})
              </div>
              {dependents.slice(0, 8).map(d => (
                <button key={d} style={styles.depItem} onClick={() => setSelectedFile(d)}>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: getFileColor(getFileExtension(d)), flexShrink: 0 }} />
                  <span style={styles.depPath}>{d.split('/').pop()}</span>
                  <ChevronRight size={10} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                </button>
              ))}
              {dependents.length > 8 && <div style={styles.more}>+{dependents.length - 8} more</div>}
            </div>
          )}
        </div>
      )}

      {/* File search */}
      <div style={styles.searchWrap}>
        <Search size={12} color="var(--text-muted)" style={{ flexShrink: 0 }} />
        <input
          style={styles.searchInput}
          placeholder="Search files..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
        />
      </div>

      {/* File list */}
      <div style={styles.fileList}>
        {allFiles.map(f => {
          const ext = getFileExtension(f.path);
          const color = getFileColor(ext);
          const depCount = (dependentsMap[f.path] || []).length;
          const impCount = (dependencyMap[f.path] || []).length;
          const isSelected = f.path === selectedFile;

          return (
            <button
              key={f.path}
              style={{
                ...styles.fileItem,
                ...(isSelected ? styles.fileItemSelected : {}),
                borderLeftColor: isSelected ? color : 'transparent',
              }}
              onClick={() => setSelectedFile(isSelected ? null : f.path)}
            >
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: color, flexShrink: 0 }} />
              <div style={styles.fileInfo}>
                <span style={styles.fileItemName}>{f.path.split('/').pop()}</span>
                <span style={styles.fileItemPath}>{f.path.split('/').slice(0, -1).join('/')}</span>
              </div>
              <div style={styles.fileItemStats}>
                {depCount > 0 && <span style={styles.tagOrange}>↓{depCount}</span>}
                {impCount > 0 && <span style={styles.tagCyan}>↑{impCount}</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const styles = {
  sidebar: {
    width: '260px',
    minWidth: '260px',
    height: '100%',
    background: 'var(--bg-panel)',
    borderRight: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  openBtn: {
    position: 'absolute',
    left: '12px',
    top: '12px',
    zIndex: 10,
    width: '36px',
    height: '36px',
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repoHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 14px 10px',
    borderBottom: '1px solid var(--border)',
    gap: '8px',
  },
  repoInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    overflow: 'hidden',
  },
  repoName: {
    fontFamily: 'var(--font-display)',
    fontSize: '13px',
    fontWeight: '700',
    color: 'var(--text-primary)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    flexShrink: 0,
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    display: 'flex',
    alignItems: 'center',
    padding: '10px 14px',
    gap: '10px',
    borderBottom: '1px solid var(--border)',
  },
  stat: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '2px',
  },
  statNum: {
    fontFamily: 'var(--font-display)',
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--text-primary)',
    lineHeight: 1,
  },
  statLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize: '10px',
    color: 'var(--text-muted)',
  },
  statDivider: {
    width: '1px',
    height: '28px',
    background: 'var(--border)',
  },
  resetBtn: {
    marginLeft: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: '5px',
    padding: '4px 8px',
    color: 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: '10px',
    cursor: 'pointer',
  },
  filterSection: {
    padding: '10px 14px',
    borderBottom: '1px solid var(--border)',
  },
  filterLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize: '10px',
    color: 'var(--text-muted)',
    marginBottom: '6px',
    textTransform: 'uppercase',
    letterSpacing: '1px',
  },
  filterTabs: {
    display: 'flex',
    gap: '4px',
    flexWrap: 'wrap',
  },
  filterTab: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 8px',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: '5px',
    color: 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: '10px',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  filterTabActive: {
    background: 'var(--accent-dim)',
    borderColor: 'var(--accent)',
    color: 'var(--accent)',
  },
  selectedPanel: {
    padding: '10px 14px',
    borderBottom: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    maxHeight: '340px',
    overflowY: 'auto',
  },
  selectedHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '6px',
  },
  selectedPath: {
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    color: 'var(--text-primary)',
    wordBreak: 'break-all',
    flex: 1,
    lineHeight: '1.4',
  },
  selectedStats: {
    display: 'flex',
    gap: '14px',
  },
  selectedStat: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    alignItems: 'flex-start',
  },
  selectedStatLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize: '9px',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  depList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
  },
  depListLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontFamily: 'var(--font-mono)',
    fontSize: '10px',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '2px',
  },
  depItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '4px 6px',
    background: 'var(--bg-elevated)',
    border: '1px solid transparent',
    borderRadius: '4px',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.1s',
  },
  depPath: {
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    color: 'var(--text-secondary)',
    flex: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  more: {
    fontFamily: 'var(--font-mono)',
    fontSize: '10px',
    color: 'var(--text-muted)',
    paddingLeft: '6px',
  },
  searchWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 14px',
    borderBottom: '1px solid var(--border)',
  },
  searchInput: {
    flex: 1,
    background: 'none',
    border: 'none',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    outline: 'none',
  },
  fileList: {
    flex: 1,
    overflowY: 'auto',
    padding: '6px 0',
  },
  fileItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 14px',
    background: 'none',
    border: 'none',
    borderLeft: '2px solid transparent',
    cursor: 'pointer',
    textAlign: 'left',
    width: '100%',
    transition: 'all 0.1s',
  },
  fileItemSelected: {
    background: 'var(--bg-elevated)',
  },
  fileInfo: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
    minWidth: 0,
  },
  fileItemName: {
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    color: 'var(--text-primary)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  fileItemPath: {
    fontFamily: 'var(--font-mono)',
    fontSize: '9px',
    color: 'var(--text-muted)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  fileItemStats: {
    display: 'flex',
    gap: '3px',
    flexShrink: 0,
  },
  tagCyan: {
    fontFamily: 'var(--font-mono)',
    fontSize: '9px',
    color: 'var(--accent)',
    background: 'var(--accent-dim)',
    borderRadius: '3px',
    padding: '1px 4px',
  },
  tagOrange: {
    fontFamily: 'var(--font-mono)',
    fontSize: '9px',
    color: 'var(--orange)',
    background: 'var(--orange-dim)',
    borderRadius: '3px',
    padding: '1px 4px',
  },
};
