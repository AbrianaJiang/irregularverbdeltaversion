import React from 'react';
import { GameMode } from '../types';

interface DashboardProps {
  onSelectMode: (mode: GameMode) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onSelectMode }) => {
  return (
    <div className="max-w-7xl mx-auto py-12 px-4">
      {/* Intro Section */}
      <div className="mb-12 border-l-4 border-delta-accent pl-6 py-2">
        <h1 className="text-5xl md:text-7xl font-bold text-white mb-2 tracking-tighter uppercase">
          Mission <span className="text-delta-accent">Select</span>
        </h1>
        <p className="text-xl text-delta-muted font-mono max-w-2xl">
          Select your deployment package. Mastery of irregular verbs is required for field operations.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Main Operation: Quest */}
        <div className="lg:col-span-3">
            <button 
              onClick={() => onSelectMode('QUEST')}
              className="w-full group relative overflow-hidden bg-delta-panel border border-delta-border hover:border-delta-accent transition-all duration-300 clip-corner text-left h-80"
            >
               {/* Background Image/Gradient */}
               <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-delta-cyan/20 via-transparent to-transparent opacity-50 group-hover:opacity-100 transition-opacity"></div>
               <div className="absolute inset-0 bg-grid-pattern opacity-20"></div>
               
               <div className="absolute top-0 right-0 p-4">
                  <div className="px-3 py-1 bg-delta-accent text-black text-xs font-black uppercase tracking-widest clip-corner-sm animate-pulse">
                    Active Operation
                  </div>
               </div>

               <div className="relative z-10 p-10 h-full flex flex-col justify-end">
                  <div className="mb-2 flex items-center gap-3 text-delta-cyan font-mono text-sm tracking-widest uppercase">
                    <span>Target: Hazard Alpha</span>
                    <span className="h-px flex-grow bg-delta-cyan/30"></span>
                  </div>
                  <h2 className="text-5xl font-black text-white mb-4 group-hover:text-delta-accent transition-colors uppercase">
                    Operation: Delta Strike
                  </h2>
                  <p className="text-delta-muted text-lg max-w-2xl font-mono">
                    Tactical RPG Mode. Engage hostiles, defend the perimeter, and execute verb patterns to survive.
                  </p>
                  
                  <div className="mt-6 flex items-center gap-2 text-sm font-bold text-delta-accent">
                    <span>DEPLOY NOW</span>
                    <span className="group-hover:translate-x-2 transition-transform">→</span>
                  </div>
               </div>
            </button>
        </div>

        {/* Study Mode -> Intel Archive */}
        <button 
          onClick={() => onSelectMode('STUDY')}
          className="group relative p-8 bg-delta-panel border border-delta-border hover:border-delta-cyan transition-all duration-300 clip-corner text-left h-64 flex flex-col justify-between"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-delta-cyan/5 rounded-bl-full group-hover:bg-delta-cyan/10 transition-colors"></div>
          <div>
            <div className="text-4xl mb-4 text-delta-cyan">📂</div>
            <h3 className="text-2xl font-bold text-white mb-2 uppercase group-hover:text-delta-cyan transition-colors">Intel Archive</h3>
            <p className="text-delta-muted text-sm font-mono">Review classified verb patterns and data tables.</p>
          </div>
          <div className="w-full h-1 bg-delta-border mt-4 overflow-hidden">
             <div className="h-full bg-delta-cyan w-0 group-hover:w-full transition-all duration-500"></div>
          </div>
        </button>

        {/* Flashcards -> Target ID */}
        <button 
          onClick={() => onSelectMode('FLASHCARDS')}
          className="group relative p-8 bg-delta-panel border border-delta-border hover:border-delta-accent transition-all duration-300 clip-corner text-left h-64 flex flex-col justify-between"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-delta-accent/5 rounded-bl-full group-hover:bg-delta-accent/10 transition-colors"></div>
          <div>
            <div className="text-4xl mb-4 text-delta-accent">🆔</div>
            <h3 className="text-2xl font-bold text-white mb-2 uppercase group-hover:text-delta-accent transition-colors">Target ID</h3>
            <p className="text-delta-muted text-sm font-mono">Rapid identification drill. Flashcard memorization.</p>
          </div>
          <div className="w-full h-1 bg-delta-border mt-4 overflow-hidden">
             <div className="h-full bg-delta-accent w-0 group-hover:w-full transition-all duration-500"></div>
          </div>
        </button>

        {/* Quiz -> Field Report */}
        <button 
          onClick={() => onSelectMode('QUIZ')}
          className="group relative p-8 bg-delta-panel border border-delta-border hover:border-white transition-all duration-300 clip-corner text-left h-64 flex flex-col justify-between"
        >
           <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-bl-full group-hover:bg-white/10 transition-colors"></div>
           <div>
            <div className="text-4xl mb-4 text-white">📝</div>
            <h3 className="text-2xl font-bold text-white mb-2 uppercase group-hover:text-gray-300 transition-colors">Field Report</h3>
            <p className="text-delta-muted text-sm font-mono">Written examination. Verify intel accuracy.</p>
           </div>
           <div className="w-full h-1 bg-delta-border mt-4 overflow-hidden">
             <div className="h-full bg-white w-0 group-hover:w-full transition-all duration-500"></div>
          </div>
        </button>

        {/* Time Attack -> Rapid Extraction */}
        <button 
          onClick={() => onSelectMode('TIME_ATTACK')}
          className="group relative p-8 bg-delta-panel border border-delta-border hover:border-delta-danger transition-all duration-300 clip-corner text-left h-64 flex flex-col justify-between"
        >
           <div className="absolute top-0 right-0 w-24 h-24 bg-delta-danger/5 rounded-bl-full group-hover:bg-delta-danger/10 transition-colors"></div>
           <div>
             <div className="text-4xl mb-4 text-delta-danger">⏱️</div>
             <h3 className="text-2xl font-bold text-white mb-2 uppercase group-hover:text-delta-danger transition-colors">Extraction</h3>
             <p className="text-delta-muted text-sm font-mono">Timed objective. High stress environment.</p>
           </div>
           <div className="w-full h-1 bg-delta-border mt-4 overflow-hidden">
             <div className="h-full bg-delta-danger w-0 group-hover:w-full transition-all duration-500"></div>
          </div>
        </button>

        {/* Match -> Signal Patching */}
        <button 
          onClick={() => onSelectMode('MATCH')}
          className="group relative p-8 bg-delta-panel border border-delta-border hover:border-delta-success transition-all duration-300 clip-corner text-left h-64 flex flex-col justify-between lg:col-span-2"
        >
           <div className="absolute top-0 right-0 w-24 h-24 bg-delta-success/5 rounded-bl-full group-hover:bg-delta-success/10 transition-colors"></div>
           <div>
             <div className="text-4xl mb-4 text-delta-success">🔌</div>
             <h3 className="text-2xl font-bold text-white mb-2 uppercase group-hover:text-delta-success transition-colors">Signal Patching</h3>
             <p className="text-delta-muted text-sm font-mono">Reconstruct data streams. Match base verb with derivatives.</p>
           </div>
           <div className="w-full h-1 bg-delta-border mt-4 overflow-hidden">
             <div className="h-full bg-delta-success w-0 group-hover:w-full transition-all duration-500"></div>
          </div>
        </button>

      </div>
    </div>
  );
};

export default Dashboard;