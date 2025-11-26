import React, { useState, useEffect, useRef } from 'react';
import { VERB_DATA } from '../constants';
import { Verb, VerbCategory } from '../types';

interface QuizProps {
  onBack: () => void;
}

const clean = (str: string) => str.toLowerCase().trim();
const isCorrect = (input: string, answer: string) => {
  const possibilities = answer.split('/').map(clean);
  return possibilities.includes(clean(input));
};

const Quiz: React.FC<QuizProps> = ({ onBack }) => {
  const [currentVerb, setCurrentVerb] = useState<Verb | null>(null);
  const [inputPast, setInputPast] = useState('');
  const [inputPart, setInputPart] = useState('');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'success' | 'error'>('idle');
  const [showAnswer, setShowAnswer] = useState(false);
  
  const pastInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    pickRandomVerb();
  }, []);

  const pickRandomVerb = () => {
    const validVerbs = VERB_DATA.filter(v => v.category !== VerbCategory.MODAL);
    const random = validVerbs[Math.floor(Math.random() * validVerbs.length)];
    setCurrentVerb(random);
    setInputPast('');
    setInputPart('');
    setFeedback('idle');
    setShowAnswer(false);
    
    setTimeout(() => {
        pastInputRef.current?.focus();
    }, 50);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentVerb) return;

    const pastCorrect = isCorrect(inputPast, currentVerb.past);
    const partCorrect = isCorrect(inputPart, currentVerb.participle);

    if (pastCorrect && partCorrect) {
      setFeedback('success');
      setScore(s => s + 10 + (streak * 2));
      setStreak(s => s + 1);
      setTimeout(pickRandomVerb, 1500);
    } else {
      setFeedback('error');
      setStreak(0);
    }
  };

  const handleGiveUp = () => {
    setShowAnswer(true);
    setStreak(0);
  };

  if (!currentVerb) return <div>Loading...</div>;

  return (
    <div className="max-w-2xl mx-auto p-4 min-h-[80vh] flex flex-col">
      {/* Header with Stats */}
      <div className="flex justify-between items-center mb-8 bg-delta-panel p-4 border border-delta-border clip-corner">
        <button onClick={onBack} className="text-delta-muted hover:text-delta-danger font-bold text-sm font-mono uppercase">
          Abandon Mission
        </button>
        <div className="flex gap-6 font-mono">
          <div className="text-center">
            <span className="block text-xs font-bold text-delta-muted uppercase">Streak</span>
            <span className={`block text-2xl font-black ${streak > 2 ? 'text-delta-accent' : 'text-white'}`}>
              {streak}
            </span>
          </div>
          <div className="text-center">
            <span className="block text-xs font-bold text-delta-muted uppercase">Score</span>
            <span className="block text-2xl font-black text-delta-cyan">{score}</span>
          </div>
        </div>
      </div>

      {/* Main Quiz Card */}
      <div className="bg-delta-panel border-2 border-delta-border p-8 flex-grow flex flex-col justify-center relative overflow-hidden clip-corner">
        
        {/* Success Overlay */}
        {feedback === 'success' && (
          <div className="absolute inset-0 bg-delta-success/20 z-20 flex items-center justify-center backdrop-blur-sm">
            <div className="text-center text-white border-2 border-delta-success p-6 bg-delta-bg/90 clip-corner-sm">
              <h2 className="text-4xl font-black uppercase tracking-tighter text-delta-success">Confirmed</h2>
              <p className="font-bold font-mono">+10 XP</p>
            </div>
          </div>
        )}

        <div className="text-center mb-8">
          <span className="text-delta-cyan text-sm font-bold uppercase tracking-[0.2em] font-mono">Input Required</span>
          <h1 className="text-6xl font-black text-white mt-2 mb-2 uppercase">{currentVerb.base}</h1>
          <span className="inline-block px-3 py-1 bg-delta-bg text-delta-muted border border-delta-border text-xs font-bold font-mono uppercase">
            {currentVerb.category}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 max-w-md mx-auto w-full">
          <div>
            <label className="block text-xs font-bold text-delta-muted mb-2 font-mono uppercase tracking-wider">Past Simple</label>
            <input
              ref={pastInputRef}
              type="text"
              value={inputPast}
              onChange={e => setInputPast(e.target.value)}
              disabled={feedback === 'success' || showAnswer}
              placeholder="..."
              autoComplete="off"
              className={`w-full text-center text-2xl font-bold font-mono p-4 bg-delta-bg border-2 outline-none transition-all uppercase ${
                showAnswer 
                  ? 'border-delta-accent text-delta-accent' 
                  : feedback === 'error' && !isCorrect(inputPast, currentVerb.past)
                    ? 'border-delta-danger text-delta-danger animate-wiggle'
                    : 'border-delta-border text-white focus:border-delta-cyan'
              }`}
            />
             {showAnswer && (
              <div className="text-center mt-2 text-delta-accent font-bold font-mono">
                 &gt; {currentVerb.past}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-delta-muted mb-2 font-mono uppercase tracking-wider">Past Participle</label>
            <input
              type="text"
              value={inputPart}
              onChange={e => setInputPart(e.target.value)}
              disabled={feedback === 'success' || showAnswer}
              placeholder="..."
              autoComplete="off"
              className={`w-full text-center text-2xl font-bold font-mono p-4 bg-delta-bg border-2 outline-none transition-all uppercase ${
                 showAnswer 
                  ? 'border-delta-accent text-delta-accent' 
                  : feedback === 'error' && !isCorrect(inputPart, currentVerb.participle)
                    ? 'border-delta-danger text-delta-danger animate-wiggle'
                    : 'border-delta-border text-white focus:border-delta-cyan'
              }`}
            />
            {showAnswer && (
              <div className="text-center mt-2 text-delta-accent font-bold font-mono">
                 &gt; {currentVerb.participle}
              </div>
            )}
          </div>

          <div className="pt-4 flex gap-3">
            {!showAnswer && (
                <button 
                type="button"
                onClick={handleGiveUp}
                className="flex-1 py-4 font-bold text-delta-muted bg-delta-bg border border-delta-border hover:bg-delta-border transition-colors font-mono uppercase clip-corner-sm"
                >
                Reveal
                </button>
            )}
            
            {showAnswer ? (
                <button 
                type="button"
                onClick={pickRandomVerb}
                className="flex-1 py-4 font-bold text-black bg-delta-cyan hover:bg-white transition-all font-mono uppercase clip-corner-sm"
                >
                Next Intel
                </button>
            ) : (
                <button 
                type="submit"
                className="flex-[2] py-4 font-bold text-black bg-delta-accent hover:bg-white transition-all font-mono uppercase clip-corner-sm"
                >
                Submit Data
                </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default Quiz;