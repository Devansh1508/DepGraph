import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';

const FileNode = memo(({ data, selected }) => {
  const { fileName, ext, color, importCount, exportCount, isSelected } = data;

  const isHighlighted = isSelected || selected;

  return (
    <div style={{
      ...styles.node,
      borderColor: isHighlighted ? color : (selected ? 'var(--border-bright)' : 'var(--border)'),
      boxShadow: isHighlighted
        ? `0 0 0 2px ${color}40, 0 4px 20px rgba(0,0,0,0.5)`
        : '0 2px 10px rgba(0,0,0,0.4)',
      background: isHighlighted
        ? `linear-gradient(135deg, var(--bg-elevated) 0%, ${color}10 100%)`
        : 'var(--bg-elevated)',
      transform: isHighlighted ? 'scale(1.04)' : 'scale(1)',
    }}>
      <Handle
        type="target"
        position={Position.Left}
        style={styles.handle}
      />

      <div style={styles.inner}>
        {/* Language dot */}
        <div style={{ ...styles.langDot, background: color }} />

        {/* File name */}
        <div style={styles.nameWrap}>
          <span style={{ ...styles.fileName, color: isHighlighted ? 'var(--text-primary)' : 'var(--text-primary)' }}>
            {fileName.length > 20 ? fileName.slice(0, 18) + '…' : fileName}
          </span>
          {ext && (
            <span style={{ ...styles.ext, color }}>
              .{ext}
            </span>
          )}
        </div>

        {/* Stats */}
        <div style={styles.stats}>
          {importCount > 0 && (
            <span style={styles.statIn} title={`Imports ${importCount} file(s)`}>
              ↑{importCount}
            </span>
          )}
          {exportCount > 0 && (
            <span style={styles.statOut} title={`Imported by ${exportCount} file(s)`}>
              ↓{exportCount}
            </span>
          )}
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        style={styles.handle}
      />
    </div>
  );
});

FileNode.displayName = 'FileNode';
export default FileNode;

const styles = {
  node: {
    width: '180px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    position: 'relative',
  },
  inner: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
  },
  langDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    flexShrink: 0,
  },
  nameWrap: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
    minWidth: 0,
  },
  fileName: {
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    fontWeight: '700',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    color: 'var(--text-primary)',
  },
  ext: {
    fontFamily: 'var(--font-mono)',
    fontSize: '9px',
    opacity: 0.8,
  },
  stats: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    flexShrink: 0,
  },
  statIn: {
    fontFamily: 'var(--font-mono)',
    fontSize: '9px',
    color: 'var(--accent)',
    fontWeight: '700',
  },
  statOut: {
    fontFamily: 'var(--font-mono)',
    fontSize: '9px',
    color: 'var(--orange)',
    fontWeight: '700',
  },
  handle: {
    background: 'var(--border-bright)',
    border: '2px solid var(--bg-elevated)',
    width: '8px',
    height: '8px',
  },
};
