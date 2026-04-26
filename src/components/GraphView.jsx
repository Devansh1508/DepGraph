import React, { useCallback, useMemo, useEffect, useState } from 'react';
import ReactFlow, {
  ReactFlowProvider,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  useReactFlow,
  useNodesState,
  useEdgesState,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useStore } from '../store.js';
import { buildGraphData } from '../utils/layout.js';
import FileNode from './FileNode.jsx';
import ClusterNode from './ClusterNode.jsx';
import Sidebar from './Sidebar.jsx';
import { Info } from 'lucide-react';

const nodeTypes = {
  fileNode: FileNode,
  clusterNode: ClusterNode,
};

function GraphCanvas() {
  const { fitView } = useReactFlow();
  const { analysisResult, selectedFile, setSelectedFile, filter } = useStore();
  const didInitialFit = React.useRef(false);
  const prevFilterRef = React.useRef(filter);
  const prevAnalysisRef = React.useRef(null);

  const layoutData = useMemo(() => {
    if (!analysisResult) return { nodes: [], edges: [] };
    return buildGraphData(analysisResult, { filter, selectedFile });
  }, [analysisResult, selectedFile, filter]);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutData.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutData.edges);

  // When layout recomputes (new repo, filter change), push new layout into state.
  // When only selectedFile changes, only update edges + node data (preserve positions).
  useEffect(() => {
    const analysisChanged = prevAnalysisRef.current !== analysisResult;
    const filterChanged = prevFilterRef.current !== filter;
    prevAnalysisRef.current = analysisResult;
    prevFilterRef.current = filter;

    if (analysisChanged || filterChanged) {
      // Full reset — new positions from layout
      setNodes(layoutData.nodes);
      setEdges(layoutData.edges);
      const timer = setTimeout(() => {
        fitView({ padding: 0.12, duration: 700, maxZoom: 0.85 });
        didInitialFit.current = true;
      }, 120);
      return () => clearTimeout(timer);
    } else {
      // Only selection changed — update node highlight data + edges, keep positions
      setNodes(prev => prev.map(n => {
        const fresh = layoutData.nodes.find(ln => ln.id === n.id);
        if (!fresh) return n;
        return { ...n, data: fresh.data, zIndex: fresh.zIndex };
      }));
      setEdges(layoutData.edges);
    }
  }, [layoutData]);

  const onNodeClick = useCallback((_, node) => {
    if (node.type === 'fileNode') {
      setSelectedFile(node.id === selectedFile ? null : node.id);
    }
  }, [selectedFile, setSelectedFile]);

  const onPaneClick = useCallback(() => {
    setSelectedFile(null);
  }, [setSelectedFile]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={onNodeClick}
      onPaneClick={onPaneClick}
      fitView
      fitViewOptions={{ padding: 0.12, maxZoom: 0.85 }}
      minZoom={0.05}
      maxZoom={2}
      proOptions={{ hideAttribution: true }}
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={24}
        size={1}
        color="rgba(255,255,255,0.04)"
      />
      <Controls showInteractive={false} />
      <MiniMap
        nodeColor={(n) => {
          if (n.type === 'clusterNode') return 'rgba(227,179,65,0.15)';
          if (n.id === selectedFile) return '#00d4ff';
          return n.data?.color || '#484f58';
        }}
        maskColor="rgba(8,12,16,0.7)"
        style={{ bottom: 60 }}
      />
    </ReactFlow>
  );
}

export default function GraphView() {
  const { analysisResult, sidebarOpen } = useStore();

  if (!analysisResult) return null;

  const stats = {
    files: analysisResult.files.length,
    edges: Object.values(analysisResult.dependencyMap).reduce((s, v) => s + v.length, 0),
  };

  return (
    <div style={styles.container}>
      <Sidebar />

      <div style={styles.graphArea}>
        {/* Top bar */}
        <div style={styles.topBar}>
          <div style={styles.topBarLeft}>
            <div style={styles.badge}>
              <div style={styles.liveDot} />
              <span>
                {stats.files} nodes · {stats.edges} edges
              </span>
            </div>
          </div>
          <div style={styles.legend}>
            {[
              { color: 'var(--accent)', label: 'selected connections' },
              { color: 'var(--orange)', label: 'affected files' },
              { color: 'var(--yellow)', label: 'folder cluster' },
            ].map(l => (
              <div key={l.label} style={styles.legendItem}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: l.color }} />
                <span style={styles.legendLabel}>{l.label}</span>
              </div>
            ))}
          </div>
        </div>

        <ReactFlowProvider>
          <GraphCanvas />
        </ReactFlowProvider>

        {/* Empty state */}
        {stats.files === 0 && (
          <div style={styles.emptyState}>
            <Info size={24} color="var(--text-muted)" />
            <span>No analyzable files found in this repository</span>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    width: '100%',
    height: '100%',
    display: 'flex',
    overflow: 'hidden',
  },
  graphArea: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 5,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 16px',
    background: 'linear-gradient(to bottom, rgba(8,12,16,0.9) 0%, transparent 100%)',
    pointerEvents: 'none',
  },
  topBarLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  badge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '4px 10px',
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: '20px',
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    color: 'var(--text-secondary)',
    pointerEvents: 'auto',
  },
  liveDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: 'var(--green)',
    animation: 'livePulse 2s ease infinite',
  },
  legend: {
    display: 'flex',
    gap: '16px',
    alignItems: 'center',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    pointerEvents: 'auto',
  },
  legendLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize: '10px',
    color: 'var(--text-muted)',
  },
  emptyState: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    fontFamily: 'var(--font-mono)',
    fontSize: '13px',
    color: 'var(--text-muted)',
    pointerEvents: 'none',
  },
};

const style = document.createElement('style');
style.textContent = `@keyframes livePulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }`;
document.head.appendChild(style);
