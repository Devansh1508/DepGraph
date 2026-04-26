import { create } from 'zustand';

export const useStore = create((set, get) => ({
  // Auth
  token: localStorage.getItem('gh_token') || '',
  setToken: (token) => {
    if (token) localStorage.setItem('gh_token', token);
    else localStorage.removeItem('gh_token');
    set({ token });
  },

  // Repo input
  repoUrl: '',
  setRepoUrl: (url) => set({ repoUrl: url }),

  // Analysis state
  status: 'idle', // idle | loading | done | error
  progress: { stage: '', percent: 0 },
  error: null,
  analysisResult: null,

  setStatus: (status) => set({ status }),
  setProgress: (progress) => set({ progress }),
  setError: (error) => set({ error, status: 'error' }),
  setAnalysisResult: (result) => set({ analysisResult: result, status: 'done', error: null }),

  // Graph view state
  selectedFile: null,
  filter: 'all', // all | dependencies | dependents | impact
  searchQuery: '',

  setSelectedFile: (file) => set({ selectedFile: file }),
  setFilter: (filter) => set({ filter }),
  setSearchQuery: (q) => set({ searchQuery: q }),

  // Panel state
  sidebarOpen: true,
  setSidebarOpen: (v) => set({ sidebarOpen: v }),

  reset: () => set({
    status: 'idle',
    progress: { stage: '', percent: 0 },
    error: null,
    analysisResult: null,
    selectedFile: null,
    filter: 'all',
    searchQuery: '',
  }),
}));
