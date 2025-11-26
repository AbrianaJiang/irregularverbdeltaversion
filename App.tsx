import React, { useState } from 'react';
import { GameMode } from './types';
import Dashboard from './components/Dashboard';
import StudyGroups from './components/StudyGroups';
import Flashcards from './components/Flashcards';
import Quiz from './components/Quiz';
import TimeAttack from './components/TimeAttack';
import MatchGame from './components/MatchGame';
import QuestGame from './components/QuestGame';

const App: React.FC = () => {
  const [mode, setMode] = useState<GameMode>('HOME');

  const renderContent = () => {
    switch (mode) {
      case 'STUDY':
        return <StudyGroups onBack={() => setMode('HOME')} />;
      case 'FLASHCARDS':
        return <Flashcards onBack={() => setMode('HOME')} />;
      case 'QUIZ':
        return <Quiz onBack={() => setMode('HOME')} />;
      case 'TIME_ATTACK':
        return <TimeAttack onBack={() => setMode('HOME')} />;
      case 'MATCH':
        return <MatchGame onBack={() => setMode('HOME')} />;
      case 'QUEST':
        return <QuestGame onBack={() => setMode('HOME')} />;
      case 'HOME':
      default:
        return <Dashboard onSelectMode={setMode} />;
    }
  };

  return (
    <div className="min-h-screen bg-delta-bg text-delta-text font-sans relative overflow-x-hidden selection:bg-delta-accent selection:text-black">
      {/* Global CRT Scanline Overlay */}
      <div className="fixed inset-0 crt-overlay pointer-events-none z-50 opacity-40"></div>
      
      {/* Background Grid */}
      <div className="fixed inset-0 bg-grid-pattern opacity-10 pointer-events-none z-0"></div>
      
      {/* Header */}
      <header className={`border-b border-delta-border bg-delta-bg/90 backdrop-blur-md py-3 sticky top-0 z-40 ${mode === 'QUEST' ? 'hidden' : ''}`}>
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
            <button 
                className="flex items-center gap-3 group" 
                onClick={() => setMode('HOME')}
            >
                <div className="w-10 h-10 bg-delta-accent text-black clip-corner flex items-center justify-center font-bold text-xl shadow-[0_0_15px_rgba(245,158,11,0.5)]">
                  DV
                </div>
                <div className="flex flex-col items-start">
                  <span className="font-bold text-xl tracking-tighter uppercase font-mono text-white group-hover:text-delta-accent transition-colors">
                    Delta Verb Ops
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-delta-muted">Tactical Training Sim</span>
                </div>
            </button>
            
            <div className="hidden md:flex items-center gap-4">
              <div className="flex items-center gap-2 text-xs font-mono text-delta-cyan">
                 <span className="animate-pulse">●</span> ONLINE
              </div>
              <div className="px-3 py-1 bg-delta-panel border border-delta-border text-xs font-mono text-delta-muted rounded clip-corner-sm">
                  V.1.0.4 // HAWK
              </div>
            </div>
        </div>
      </header>

      <main className={`w-full relative z-10 ${mode === 'QUEST' ? '' : 'pb-12'}`}>
        {renderContent()}
      </main>
    </div>
  );
};

export default App;