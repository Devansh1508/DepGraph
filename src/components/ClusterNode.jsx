import React, { memo } from 'react';
import { Folder } from 'lucide-react';

const ClusterNode = memo(({ data }) => {
  const { label, fileCount } = data;
  const shortLabel = label === '(root)' ? '/ root' : label;

  return (
    <div style={styles.cluster}>
      <div style={styles.header}>
        <Folder size={11} color="var(--yellow)" strokeWidth={2} />
        <span style={styles.label}>{shortLabel}</span>
        <span style={styles.count}>{fileCount}</span>
      </div>
    </div>
  );
});

ClusterNode.displayName = 'ClusterNode';
export default ClusterNode;

const styles = {
  cluster: {
    width: '100%',
    height: '100%',
    borderRadius: '14px',
    border: '1px dashed rgba(227,179,65,0.25)',
    background: 'rgba(227,179,65,0.03)',
    pointerEvents: 'none',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 12px',
  },
  label: {
    fontFamily: 'var(--font-mono)',
    fontSize: '10px',
    color: 'var(--yellow)',
    opacity: 0.8,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    maxWidth: '200px',
  },
  count: {
    fontFamily: 'var(--font-mono)',
    fontSize: '9px',
    color: 'var(--text-muted)',
    background: 'rgba(227,179,65,0.1)',
    borderRadius: '3px',
    padding: '1px 5px',
  },
};
