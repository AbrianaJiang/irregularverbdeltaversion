import React, { useState, useEffect, useRef } from 'react';
import { VERB_DATA } from '../constants';
import { Verb } from '../types';

interface TimeAttackProps {
  onBack: () => void;
}

const GAME_DURATION = 60;

const TimeAttack: React.FC<TimeAttackProps> = ({ onBack }) => {
  const [gameState, setGameState] = useState<'PLAYING' | 'GAME_OVER'>('PLAYING');
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [score, setScore] = useState(0);
  const [currentVerb, setCurrentVerb] = useState<Verb | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const [targetForm, setTargetForm] = useState<'past' | 'participle'>('past');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    startRound();
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setGameState('GAME_OVER');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const generateOptions = (correctAnswer: string, allVerbs: Verb[]) => {
    const wrongOptions = new Set<string>();
    while (wrongOptions.size < 3) {
      const randomVerb = allVerbs[Math.floor(Math.random() * allVerbs.length)];
      const distractor = Math.random() > 0.5 ? randomVerb.past : randomVerb.participle;
      if (distractor !== correctAnswer && !distractor.includes('/')) {
        wrongOptions.add(distractor);
      }
    }
    return [...Array.from(wrongOptions), correctAnswer].sort(() => Math.random() - 0.5);
  };

  const startRound = () => {
    setSelectedOption(null);
    setIsCorrect(null);
    
    const randomVerb = VERB_DATA[Math.floor(Math.random() * VERB_DATA.length)];
    const mode = Math.random() > 0.5 ? 'past' : 'participle';
    const safeMode = randomVerb.category.includes('Modal') ? 'past' : mode;
    const correctAnswer = safeMode === 'past' ? randomVerb.past : randomVerb.participle;

    setCurrentVerb(randomVerb);
    setTargetForm(safeMode);
    setOptions(generateOptions(correctAnswer, VERB_DATA));
  };

  const handleAnswer = (option: string) => {
    if (selectedOption || gameState === 'GAME_OVER' || !currentVerb) return;
    
    setSelectedOption(option);
    const correctAnswer = targetForm === 'past' ? currentVerb.past : currentVerb.participle;
    const isRight = correctAnswer.includes(option);
    
    setIsCorrect(isRight);

    if (isRight) {
      setScore(s => s + 100);
      setTimeout(() => {
        startRound();
      }, 600);
    } else {
      setTimeout(() => {
        startRound();
      }, 1500);
    }
  };

  if (gameState === 'GAME_OVER') {
    return (
      <div className="max-w-2xl mx-auto p-8 text-center min-h-[60vh] flex flex-col justify-center items-center">
        <div className="text-8xl mb-4 text-delta-danger font-black animate-pulse">00:00</div>
        <h2 className="text-4xl font-black text-white mb-4 uppercase tracking-tighter">Extraction Point Reached</h2>
        <p className="text-xl text-delta-muted mb-8 font-mono">Mission Debrief: {score} PTS</p>
        
        <div className="flex gap-4">
          <button onClick={onBack} className="px-8 py-3 font-bold text-delta-muted border border-delta-muted hover:border-white hover:text-white uppercase font-mono clip-corner-sm">
            Exit
          </button>
          <button onClick={() => window.location.reload()} className="px-8 py-3 font-bold text-black bg-delta-accent hover:bg-white uppercase font-mono clip-corner-sm">
            Redeploy
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4 h-full">
      <div className="flex justify-between items-center mb-6">
        <button onClick={onBack} className="text-delta-muted font-bold font-mono hover:text-white">&lt; ABORT</button>
        <div className="font-mono text-xl font-black text-delta-accent">{score} PTS</div>
      </div>

      {/* Timer Bar */}
      <div className="w-full h-4 bg-delta-bg border border-delta-border mb-8 relative">
        <div 
          className={`h-full transition-all duration-1000 linear ${timeLeft < 10 ? 'bg-delta-danger' : 'bg-delta-cyan'}`}
          style={{ width: `${(timeLeft / GAME_DURATION) * 100}%` }}
        ></div>
        <div className="absolute right-0 top-6 text-delta-muted font-mono text-xs font-bold">
           T-MINUS: {timeLeft}s
        </div>
      </div>

      {currentVerb && (
        <div className="bg-delta-panel border border-delta-border p-8 text-center clip-corner">
          <div className="mb-8">
            <p className="text-delta-cyan font-bold uppercase tracking-widest text-xs mb-2 font-mono">
               Target Form: <span className="text-white">{targetForm}</span>
            </p>
            <h1 className="text-6xl font-black text-white uppercase tracking-tighter">{currentVerb.base}</h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {options.map((opt, idx) => {
               const isSelected = selectedOption === opt;
               const correctAnswer = targetForm === 'past' ? currentVerb.past : currentVerb.participle;
               const isReallyCorrect = correctAnswer.includes(opt);
               
               let btnClass = "bg-delta-bg border-delta-border text-delta-text hover:border-delta-cyan";
               
               if (selectedOption) {
                 if (isSelected && isCorrect) btnClass = "bg-delta-success text-black border-delta-success";
                 else if (isSelected && !isCorrect) btnClass = "bg-delta-danger text-white border-delta-danger";
                 else if (!isSelected && isReallyCorrect && !isCorrect) btnClass = "border-delta-success text-delta-success opacity-75"; 
                 else btnClass = "opacity-20 bg-delta-bg";
               }

               return (
                 <button
                  key={idx}
                  disabled={!!selectedOption}
                  onClick={() => handleAnswer(opt)}
                  className={`py-6 text-2xl font-bold font-mono uppercase tracking-wide border-2 transition-all ${btnClass} clip-corner-sm`}
                 >
                   {opt}
                 </button>
               )
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default TimeAttack;