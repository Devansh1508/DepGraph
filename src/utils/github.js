// GitHub API utilities - pure frontend, no backend

const GITHUB_API = 'https://api.github.com';
const RAW_GITHUB = 'https://raw.githubusercontent.com';

export function parseGithubUrl(url) {
  const patterns = [
    /github\.com\/([^\/]+)\/([^\/\s#?]+)/,
    /^([^\/]+)\/([^\/\s]+)$/,
  ];
  for (const pat of patterns) {
    const m = url.trim().match(pat);
    if (m) return { owner: m[1], repo: m[2].replace(/\.git$/, '') };
  }
  return null;
}

function buildHeaders(token) {
  const headers = { Accept: 'application/vnd.github.v3+json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function apiGet(path, token) {
  const res = await fetch(`${GITHUB_API}${path}`, { headers: buildHeaders(token) });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub API error: ${res.status}`);
  }
  return res.json();
}

// Recursively get all files in a repo tree
export async function getRepoTree(owner, repo, token, branch = null) {
  // Get default branch if not given
  if (!branch) {
    const repoInfo = await apiGet(`/repos/${owner}/${repo}`, token);
    branch = repoInfo.default_branch;
  }
  const tree = await apiGet(
    `/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`,
    token
  );
  return { files: tree.tree, branch };
}

// Fetch file content as text
export async function fetchFileContent(owner, repo, branch, path, token) {
  // Try raw content first (no rate limit issues)
  try {
    const rawUrl = `${RAW_GITHUB}/${owner}/${repo}/${branch}/${path}`;
    const res = await fetch(rawUrl, token ? { headers: { Authorization: `Bearer ${token}` } } : {});
    if (res.ok) return res.text();
  } catch {}

  // Fallback: API
  const data = await apiGet(`/repos/${owner}/${repo}/contents/${path}`, token);
  if (data.encoding === 'base64') {
    return atob(data.content.replace(/\n/g, ''));
  }
  return data.content;
}

// Code extensions we analyze for imports
export const ANALYZABLE_EXTENSIONS = new Set([
  'js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs',
  'py', 'go', 'rs', 'java', 'kt',
  'rb', 'php', 'c', 'cpp', 'h', 'hpp',
  'cs', 'swift', 'vue', 'svelte',
  'css', 'scss', 'sass', 'less',
  'html', 'htm',
]);

export function getFileExtension(path) {
  const parts = path.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

export function shouldAnalyze(path) {
  return ANALYZABLE_EXTENSIONS.has(getFileExtension(path));
}

// Language-specific import patterns
const IMPORT_PATTERNS = [
  // JS/TS: import ... from '...'
  /import\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g,
  // JS/TS: require('...')
  /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  // JS: export ... from '...'
  /export\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g,
  // Python: import X, from X import Y
  /^(?:from\s+(\S+)\s+import|import\s+(\S+))/gm,
  // Go: import "..."
  /import\s+(?:\w+\s+)?["']([^"']+)["']/g,
  // Rust: mod X; use X::
  /(?:^|\s)(?:mod|use)\s+([\w:]+)/gm,
  // CSS/SCSS: @import
  /@import\s+(?:url\()?['"]?([^'"\s\)]+)['"]?\)?/g,
  // HTML: src="...", href="..."
  /(?:src|href)=["']([^"']+)["']/g,
  // Java/Kotlin: import X.Y.Z
  /^import\s+([\w\.]+)/gm,
  // PHP: require/include
  /(?:require|include)(?:_once)?\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];

export function extractImports(content, filePath) {
  const imports = new Set();
  for (const pattern of IMPORT_PATTERNS) {
    let m;
    const re = new RegExp(pattern.source, pattern.flags);
    while ((m = re.exec(content)) !== null) {
      const imp = m[1] || m[2];
      if (imp) imports.add(imp);
    }
  }
  return [...imports];
}

// Resolve relative import to absolute path
export function resolveImport(importPath, fromFile, allFilePaths) {
  // Skip node_modules / external packages
  if (!importPath.startsWith('.') && !importPath.startsWith('/')) {
    // Could still be a src-aliased path like @/components/...
    if (!importPath.startsWith('@/') && !importPath.startsWith('~/') && !importPath.startsWith('#/')) {
      return null;
    }
  }

  const fromDir = fromFile.split('/').slice(0, -1).join('/');
  let resolved = '';

  if (importPath.startsWith('@/') || importPath.startsWith('~/')) {
    resolved = importPath.replace(/^[@~]\//, 'src/');
  } else if (importPath.startsWith('#/')) {
    resolved = importPath.replace(/^#\//, '');
  } else if (importPath.startsWith('/')) {
    resolved = importPath.slice(1);
  } else {
    // Relative
    const parts = (fromDir + '/' + importPath).split('/');
    const normalized = [];
    for (const p of parts) {
      if (p === '' || p === '.') continue;
      if (p === '..') normalized.pop();
      else normalized.push(p);
    }
    resolved = normalized.join('/');
  }

  // Try exact match
  if (allFilePaths.includes(resolved)) return resolved;

  // Try with extensions
  const extensions = ['', '.js', '.jsx', '.ts', '.tsx', '.mjs', '.vue', '.svelte', '.css', '.scss', '/index.js', '/index.jsx', '/index.ts', '/index.tsx'];
  for (const ext of extensions) {
    const candidate = resolved + ext;
    if (allFilePaths.includes(candidate)) return candidate;
  }

  return null;
}

export function getFileColor(ext) {
  const colorMap = {
    js: '#f7df1e', jsx: '#61dafb', ts: '#3178c6', tsx: '#61dafb',
    py: '#3572A5', go: '#00ADD8', rs: '#dea584', java: '#b07219',
    kt: '#A97BFF', rb: '#701516', php: '#4F5D95', c: '#555555',
    cpp: '#f34b7d', cs: '#178600', swift: '#ffac45', vue: '#41b883',
    svelte: '#ff3e00', css: '#563d7c', scss: '#c6538c', sass: '#a53b70',
    less: '#1d365d', html: '#e34c26', htm: '#e34c26', mjs: '#f7df1e',
    cjs: '#f7df1e',
  };
  return colorMap[ext] || '#8b949e';
}

// Main analysis function
export async function analyzeRepo(owner, repo, token, onProgress) {
  onProgress({ stage: 'Fetching repository info...', percent: 2 });

  const { files, branch } = await getRepoTree(owner, repo, token);

  const codeFiles = files.filter(f =>
    f.type === 'blob' && shouldAnalyze(f.path) && f.size < 500000
  );

  onProgress({ stage: `Found ${codeFiles.length} analyzable files`, percent: 10 });

  const allFilePaths = codeFiles.map(f => f.path);
  const dependencyMap = {}; // file -> Set of files it imports
  const dependentsMap = {}; // file -> Set of files that import it

  for (const f of codeFiles) {
    dependencyMap[f.path] = new Set();
    dependentsMap[f.path] = new Set();
  }

  // Batch fetch file contents
  const batchSize = 8;
  let processed = 0;

  for (let i = 0; i < codeFiles.length; i += batchSize) {
    const batch = codeFiles.slice(i, i + batchSize);
    await Promise.all(batch.map(async (file) => {
      try {
        const content = await fetchFileContent(owner, repo, branch, file.path, token);
        const imports = extractImports(content, file.path);

        for (const imp of imports) {
          const resolved = resolveImport(imp, file.path, allFilePaths);
          if (resolved && resolved !== file.path) {
            dependencyMap[file.path].add(resolved);
            dependentsMap[resolved].add(file.path);
          }
        }
      } catch (e) {
        // Skip files we can't read
      }
      processed++;
    }));

    const percent = 10 + Math.floor((processed / codeFiles.length) * 85);
    onProgress({
      stage: `Analyzing files... (${processed}/${codeFiles.length})`,
      percent
    });
  }

  onProgress({ stage: 'Building dependency graph...', percent: 97 });

  return {
    files: codeFiles,
    allFilePaths,
    dependencyMap: Object.fromEntries(
      Object.entries(dependencyMap).map(([k, v]) => [k, [...v]])
    ),
    dependentsMap: Object.fromEntries(
      Object.entries(dependentsMap).map(([k, v]) => [k, [...v]])
    ),
    branch,
    owner,
    repo,
  };
}
