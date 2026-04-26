import React from 'react';
import { useStore } from './store.js';
import LandingScreen from './components/LandingScreen.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import GraphView from './components/GraphView.jsx';

export default function App() {
  const { status } = useStore();

  if (status === 'idle') return <LandingScreen />;
  if (status === 'loading' || status === 'error') return <LoadingScreen />;
  if (status === 'done') return <GraphView />;

  return <LandingScreen />;
}
