import dagre from 'dagre';
import { getFileColor, getFileExtension } from './github.js';

const NODE_W = 170;
const NODE_H = 48;
const NODE_GAP_X = 20;
const NODE_GAP_Y = 14;
const CLUSTER_PAD = 36;
const HEADER_H = 30;
const CLUSTER_GAP_X = 80;
const CLUSTER_GAP_Y = 60;

// How many columns per cluster (based on file count)
function clusterCols(count) {
  if (count <= 3) return count;
  if (count <= 8) return Math.ceil(count / 2);
  if (count <= 18) return Math.ceil(count / 3);
  return Math.ceil(count / 4);
}

// Layout files inside a cluster as a tight grid
function layoutClusterContents(filePaths) {
  const cols = clusterCols(filePaths.length);
  const positions = {};
  filePaths.forEach((p, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    positions[p] = {
      x: CLUSTER_PAD + col * (NODE_W + NODE_GAP_X),
      y: CLUSTER_PAD + HEADER_H + row * (NODE_H + NODE_GAP_Y),
    };
  });
  const rows = Math.ceil(filePaths.length / cols);
  const width  = CLUSTER_PAD * 2 + cols * NODE_W + (cols - 1) * NODE_GAP_X;
  const height = CLUSTER_PAD * 2 + HEADER_H + rows * NODE_H + (rows - 1) * NODE_GAP_Y;
  return { positions, width, height };
}

// Position clusters relative to each other using dagre
function layoutClusters(clusterMap, edges, fileToCluster, clusterDims) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: 'LR',
    nodesep: CLUSTER_GAP_Y,
    ranksep: CLUSTER_GAP_X,
    marginx: 60,
    marginy: 60,
  });

  for (const [name, dim] of Object.entries(clusterDims)) {
    g.setNode(name, { width: dim.width, height: dim.height });
  }

  const seenPairs = new Set();
  for (const e of edges) {
    const src = fileToCluster[e.from];
    const tgt = fileToCluster[e.to];
    if (src && tgt && src !== tgt) {
      const key = `${src}|||${tgt}`;
      if (!seenPairs.has(key)) {
        seenPairs.add(key);
        if (g.hasNode(src) && g.hasNode(tgt)) g.setEdge(src, tgt);
      }
    }
  }

  dagre.layout(g);

  const positions = {};
  for (const name of Object.keys(clusterDims)) {
    const n = g.node(name);
    if (n) {
      positions[name] = {
        x: n.x - n.width / 2,
        y: n.y - n.height / 2,
      };
    }
  }
  return positions;
}

// Full BFS traversal in a given adjacency map
function bfsAll(startFile, adjacencyMap) {
  const visited = new Set();
  const queue = [startFile];
  while (queue.length) {
    const cur = queue.shift();
    if (visited.has(cur)) continue;
    visited.add(cur);
    (adjacencyMap[cur] || []).forEach(next => queue.push(next));
  }
  visited.delete(startFile); // don't include the file itself
  return visited;
}

// ─────────────────────────────────────────────────────────────────────────────

export function buildGraphData(analysisResult, options = {}) {
  const { files, dependencyMap, dependentsMap } = analysisResult;
  const { filter = 'all', selectedFile = null } = options;

  // ── Build full undirected adjacency for "all connected" traversal ──────────
  // For impact: everything reachable from selectedFile via dependentsMap (transitively)
  // For dependencies: everything selectedFile imports, transitively
  // For dependents: everything that imports selectedFile, transitively

  let visibleFiles = new Set(files.map(f => f.path));

  if (selectedFile && filter !== 'all') {
    const related = new Set([selectedFile]);

    if (filter === 'dependencies') {
      // Full transitive: everything this file pulls in (imports of imports of imports...)
      bfsAll(selectedFile, dependencyMap).forEach(f => related.add(f));
    }

    if (filter === 'dependents') {
      // Full transitive: everything that will be affected if THIS file changes
      // i.e. files that import it, files that import those, and so on
      bfsAll(selectedFile, dependentsMap).forEach(f => related.add(f));
    }

    if (filter === 'impact') {
      // Both directions — everything connected to this file in any way
      bfsAll(selectedFile, dependencyMap).forEach(f => related.add(f));
      bfsAll(selectedFile, dependentsMap).forEach(f => related.add(f));
      // Also walk transitively upward: dependents of dependents
      const upwardQueue = [...(dependentsMap[selectedFile] || [])];
      const upwardVisited = new Set([selectedFile]);
      while (upwardQueue.length) {
        const cur = upwardQueue.shift();
        if (upwardVisited.has(cur)) continue;
        upwardVisited.add(cur);
        related.add(cur);
        (dependentsMap[cur] || []).forEach(d => upwardQueue.push(d));
      }
    }

    visibleFiles = related;
  }

  // ── Build edge list (only between visible files) ───────────────────────────
  let edges = [];
  const seenEdges = new Set();
  for (const [from, deps] of Object.entries(dependencyMap)) {
    for (const to of deps) {
      if (visibleFiles.has(from) && visibleFiles.has(to)) {
        // Deduplicate undirected edges: always store as smaller→larger key
        const key = [from, to].sort().join('|||');
        if (!seenEdges.has(key)) {
          seenEdges.add(key);
          edges.push({ from, to });
        }
      }
    }
  }

  let finalFiles = files.filter(f => visibleFiles.has(f.path));

  // When a filter is active, drop files with no connections (isolated)
  if (filter !== 'all' && selectedFile) {
    const connected = new Set([selectedFile]);
    edges.forEach(e => { connected.add(e.from); connected.add(e.to); });
    finalFiles = finalFiles.filter(f => connected.has(f.path));
    edges = edges.filter(e => connected.has(e.from) && connected.has(e.to));
  }

  // ── Build cluster map ─────────────────────────────────────────────────────
  const fileToCluster = {};
  const clusterMap = {};

  for (const file of finalFiles) {
    const parts = file.path.split('/');
    const dir = parts.length > 1 ? parts.slice(0, -1).join('/') : '(root)';
    fileToCluster[file.path] = dir;
    if (!clusterMap[dir]) clusterMap[dir] = [];
    clusterMap[dir].push(file.path);
  }

  // ── Layout ────────────────────────────────────────────────────────────────
  const clusterContents = {};
  const clusterDims = {};
  for (const [name, filePaths] of Object.entries(clusterMap)) {
    const layout = layoutClusterContents(filePaths);
    clusterContents[name] = layout;
    clusterDims[name] = { width: layout.width, height: layout.height };
  }

  const clusterPositions = layoutClusters(clusterMap, edges, fileToCluster, clusterDims);

  // ── Assemble ReactFlow nodes ──────────────────────────────────────────────
  const rfNodes = [];

  // Cluster backgrounds — not draggable
  for (const [name, pos] of Object.entries(clusterPositions)) {
    const dim = clusterDims[name];
    rfNodes.push({
      id: `cluster_${name}`,
      type: 'clusterNode',
      position: pos,
      style: { width: dim.width, height: dim.height, zIndex: 0 },
      data: { label: name, fileCount: clusterMap[name].length },
      draggable: false,
      selectable: false,
      zIndex: 0,
    });
  }

  // File nodes — DRAGGABLE (no draggable: false)
  for (const file of finalFiles) {
    const clusterName = fileToCluster[file.path];
    const clusterPos = clusterPositions[clusterName];
    const localPos = clusterContents[clusterName].positions[file.path];
    if (!clusterPos || !localPos) continue;

    const ext = getFileExtension(file.path);
    const isSelected = file.path === selectedFile;

    // Categorize this node relative to selected file
    let nodeRole = 'normal'; // normal | selected | dependency | dependent
    if (selectedFile && filter !== 'all') {
      if (file.path === selectedFile) nodeRole = 'selected';
      else if ((dependencyMap[selectedFile] || []).includes(file.path) ||
               bfsAll(selectedFile, dependencyMap).has(file.path)) nodeRole = 'dependency';
      else nodeRole = 'dependent';
    }

    rfNodes.push({
      id: file.path,
      type: 'fileNode',
      position: {
        x: clusterPos.x + localPos.x,
        y: clusterPos.y + localPos.y,
      },
      draggable: true,   // ← nodes are freely draggable
      data: {
        path: file.path,
        fileName: file.path.split('/').pop(),
        ext,
        color: getFileColor(ext),
        importCount: (dependencyMap[file.path] || []).length,
        exportCount: (dependentsMap[file.path] || []).length,
        isSelected,
        nodeRole,
        size: file.size,
      },
      zIndex: isSelected ? 1000 : 1,
    });
  }

  // ── Assemble ReactFlow edges (undirected — no arrowheads) ─────────────────
  const rfEdges = edges.map((e, idx) => {
    const touchesSelected = e.from === selectedFile || e.to === selectedFile;
    const isDependency = selectedFile &&
      (bfsAll(selectedFile, dependencyMap).has(e.from) ||
       bfsAll(selectedFile, dependencyMap).has(e.to));
    const isDependent = selectedFile &&
      (bfsAll(selectedFile, dependentsMap).has(e.from) ||
       bfsAll(selectedFile, dependentsMap).has(e.to));

    let strokeColor = '#6e7681';
    if (touchesSelected) strokeColor = '#00d4ff';
    else if (isDependency && filter !== 'all') strokeColor = '#00d4ff';
    else if (isDependent && filter !== 'all') strokeColor = '#f78166';

    return {
      id: `e-${idx}-${e.from}-${e.to}`,
      source: e.from,
      target: e.to,
      type: 'smoothstep',
      animated: touchesSelected,
      // Undirected: no markerEnd, no markerStart
      markerEnd: undefined,
      markerStart: undefined,
      style: {
        stroke: strokeColor,
        strokeWidth: touchesSelected ? 2.5 : 1.5,
        opacity: touchesSelected ? 1 : 0.75,
      },
    };
  });

  return { nodes: rfNodes, edges: rfEdges };
}
