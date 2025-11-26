import React, { useState, useEffect } from 'react';
import { VERB_DATA } from '../constants';
import { Verb } from '../types';

interface FlashcardsProps {
  onBack: () => void;
}

const Flashcards: React.FC<FlashcardsProps> = ({ onBack }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [shuffledVerbs, setShuffledVerbs] = useState<Verb[]>([]);

  useEffect(() => {
    const shuffled = [...VERB_DATA].sort(() => Math.random() - 0.5);
    setShuffledVerbs(shuffled);
  }, []);

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % shuffledVerbs.length);
    }, 150);
  };

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + shuffledVerbs.length) % shuffledVerbs.length);
    }, 150);
  };

  if (shuffledVerbs.length === 0) return <div className="p-10 text-center text-delta-muted">Loading Intel...</div>;

  const currentVerb = shuffledVerbs[currentIndex];

  return (
    <div className="max-w-3xl mx-auto p-4 flex flex-col h-full items-center justify-center min-h-[80vh]">
      <div className="w-full flex justify-between items-center mb-8">
        <button onClick={onBack} className="text-delta-muted hover:text-delta-accent font-bold font-mono">
          &lt; ABORT
        </button>
        <div className="text-delta-cyan font-mono text-sm border border-delta-cyan/30 px-3 py-1 rounded-sm">
          FILE {currentIndex + 1} / {shuffledVerbs.length}
        </div>
      </div>

      <div className="relative w-full max-w-lg perspective-1000 group cursor-pointer" onClick={() => setIsFlipped(!isFlipped)}>
        <div 
          className={`relative w-full aspect-[4/3] duration-500 preserve-3d transition-transform ${isFlipped ? 'rotate-y-180' : ''}`}
          style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
        >
          {/* Front of Card */}
          <div className="absolute w-full h-full backface-hidden bg-delta-panel border-2 border-delta-border flex flex-col items-center justify-center p-8 shadow-2xl clip-corner">
             <div className="absolute top-4 left-4 w-2 h-2 bg-delta-accent animate-pulse"></div>
             <div className="absolute top-4 right-4 text-xs font-mono text-delta-muted">CONFIDENTIAL</div>
             
             <span className="text-sm uppercase tracking-[0.3em] text-delta-muted font-bold mb-4 border-b border-delta-muted/30 pb-1">Target Base</span>
             <h2 className="text-6xl font-black text-white mb-4 tracking-tighter uppercase">{currentVerb.base}</h2>
             
             <div className="absolute bottom-4 left-0 w-full text-center">
                <p className="text-delta-cyan/50 text-xs font-mono flex items-center justify-center gap-2">
                   <span>[ CLICK TO DECRYPT ]</span>
                </p>
             </div>
          </div>

          {/* Back of Card */}
          <div 
            className="absolute w-full h-full backface-hidden bg-delta-bg border-2 border-delta-accent flex flex-col items-center justify-center p-8 rotate-y-180 clip-corner"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
             <div className="absolute inset-0 bg-grid-pattern opacity-20"></div>
             <div className="grid grid-cols-1 gap-8 w-full text-center relative z-10">
               <div className="bg-delta-panel/50 p-4 border border-delta-border">
                  <span className="text-delta-accent text-xs uppercase font-bold tracking-wider font-mono block mb-1">Past Tense</span>
                  <p className="text-3xl font-bold text-white">{currentVerb.past}</p>
               </div>
               <div className="w-px h-8 bg-delta-border mx-auto"></div>
               <div className="bg-delta-panel/50 p-4 border border-delta-border">
                  <span className="text-delta-accent text-xs uppercase font-bold tracking-wider font-mono block mb-1">Past Participle</span>
                  <p className="text-3xl font-bold text-white">{currentVerb.participle}</p>
               </div>
             </div>
          </div>
        </div>
      </div>

      <div className="flex gap-4 mt-12">
        <button 
          onClick={handlePrev}
          className="px-8 py-3 bg-delta-bg border border-delta-border text-delta-muted font-bold font-mono hover:text-white hover:border-white clip-corner-sm"
        >
          PREV
        </button>
        <button 
          onClick={handleNext}
          className="px-8 py-3 bg-delta-accent text-black font-bold font-mono hover:bg-white clip-corner-sm"
        >
          NEXT TARGET
        </button>
      </div>
    </div>
  );
};

export default Flashcards;