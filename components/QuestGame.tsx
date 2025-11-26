import React, { useState, useEffect, useRef } from 'react';
import { VERB_DATA } from '../constants';
import { Verb, VerbCategory } from '../types';

interface QuestGameProps {
  onBack: () => void;
}

// --- Types for the Quest Logic ---
interface QuestItem {
  id: string;
  verb: Verb;
  monster: string;
  targetForm: 'Past' | 'Participle';
  stage: 'CHOICE' | 'SPELL'; 
  mistakes: number;
}

interface SessionLog {
  verb: string;
  form: string;
  correctAnswer: string;
  mistakes: number;
  status: 'PERFECT' | 'PRACTICED';
}

interface HistoryEntry {
    date: number;
    score: number;
    mode: string;
    difficulty: Difficulty;
    rankTitle: string;
}

type Difficulty = 'EASY' | 'HARD' | 'INFINITE';

interface GameState {
  totalDefeated: number;
  hearts: number; // Armor plates
  maxHearts: number;
  score: number;
  difficulty: Difficulty;
  queue: QuestItem[];
  currentItem: QuestItem | null;
  options: string[];
  isWalking: boolean;
  isAttacking: boolean;
  isDamaged: boolean;
  showHint: boolean;
  feedbackOverlay: { type: 'ERROR', title: string, content: string } | null;
  hitEffect: { text: string; color: string } | null;
  gameOver: boolean;
  timeLeft: number;
  totalTime: number;
  showRoundSummary: boolean; 
  showFinalReport: boolean;
  sessionHistory: SessionLog[];
}

type QuestMode = 'RANDOM' | 'N_ENDING' | 'ABB' | 'MIXED';

// Delta Force Themed Icons
const HOSTILES = ['🪖', '🚁', '🚙', '🚤', '✈️', '📡', '💣', '🎯'];

// Rank System
const getRank = (count: number) => {
  if (count < 5) return { title: 'Recruit', icon: '🔹', color: 'bg-slate-600' };
  if (count < 15) return { title: 'Operator', icon: '🎖️', color: 'bg-delta-cyan' };
  if (count < 30) return { title: 'Veteran', icon: '⭐', color: 'bg-indigo-500' };
  if (count < 50) return { title: 'Elite', icon: '🦅', color: 'bg-delta-accent' };
  return { title: 'Legend', icon: '💀', color: 'bg-delta-danger' };
};

// --- Audio Helpers ---
const speak = (text: string, interrupt = true) => {
    if ('speechSynthesis' in window) {
        if (interrupt) window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US';
        u.rate = 1.0; 
        const voices = window.speechSynthesis.getVoices();
        const preferred = voices.find(v => v.lang === 'en-US' && !v.name.includes('Microsoft')); 
        if (preferred) u.voice = preferred;
        window.speechSynthesis.speak(u);
    }
};

let audioCtx: AudioContext | null = null;
const getAudioContext = () => {
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
};

const playSound = (type: 'hit' | 'damage' | 'heal' | 'tick' | 'win') => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    switch (type) {
      case 'hit': // Gunshot-ish
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      case 'damage': // Low impact
        osc.type = 'square';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.linearRampToValueAtTime(50, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
      case 'heal': // Reload sound ish (high pitch slide)
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.linearRampToValueAtTime(1200, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      case 'win':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(880, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
        break;
      case 'tick':
        osc.type = 'square';
        osc.frequency.setValueAtTime(2000, now);
        gain.gain.setValueAtTime(0.01, now);
        osc.start(now);
        osc.stop(now + 0.02);
        break;
    }
  } catch (e) { console.error(e); }
};

// --- Storage Helper ---
const saveHistory = (entry: HistoryEntry) => {
    try {
        const existing = localStorage.getItem('quest_history');
        const history: HistoryEntry[] = existing ? JSON.parse(existing) : [];
        const newHistory = [entry, ...history].slice(0, 10);
        localStorage.setItem('quest_history', JSON.stringify(newHistory));
    } catch (e) { console.error("Save failed", e); }
}

const getHistory = (): HistoryEntry[] => {
    try {
        const existing = localStorage.getItem('quest_history');
        return existing ? JSON.parse(existing) : [];
    } catch (e) { return []; }
}

const QuestGame: React.FC<QuestGameProps> = ({ onBack }) => {
  const [view, setView] = useState<'LEVEL_SELECT' | 'GAME' | 'REPORT' | 'HISTORY'>('LEVEL_SELECT');
  const [questMode, setQuestMode] = useState<QuestMode>('RANDOM');
  const [difficulty, setDifficulty] = useState<Difficulty>('HARD');

  const [state, setState] = useState<GameState>({
    totalDefeated: 0,
    hearts: 5,
    maxHearts: 5,
    score: 0,
    difficulty: 'HARD',
    queue: [],
    currentItem: null,
    options: [],
    isWalking: false,
    isAttacking: false,
    isDamaged: false,
    showHint: false,
    feedbackOverlay: null,
    hitEffect: null,
    gameOver: false,
    timeLeft: 15,
    totalTime: 15,
    showRoundSummary: false,
    showFinalReport: false,
    sessionHistory: [],
  });

  const [spellingInput, setSpellingInput] = useState('');
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<any>(null);

  useEffect(() => {
     if (view === 'GAME' && state.currentItem && !state.gameOver && !state.showRoundSummary) {
         if (state.currentItem.stage === 'CHOICE' && state.difficulty === 'INFINITE') {
             setTimeout(() => {
                 if (state.currentItem?.verb?.base) {
                    speak(state.currentItem.verb.base, true);
                 }
             }, 500);
         }
     }
  }, [state.currentItem?.id, view, state.gameOver, state.showRoundSummary, state.difficulty]);

  useEffect(() => {
    if (view !== 'GAME' || state.gameOver || state.showRoundSummary || !state.currentItem) return;
    if (state.difficulty === 'INFINITE' || state.feedbackOverlay) return;

    timerRef.current = setInterval(() => {
      setState(prev => {
        if (prev.timeLeft <= 1) {
          handleDamage(true);
          return { ...prev, timeLeft: prev.totalTime };
        }
        if (prev.timeLeft <= 4) playSound('tick');
        return { ...prev, timeLeft: prev.timeLeft - 1, isDamaged: false };
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [state.currentItem, state.gameOver, state.showRoundSummary, view, state.difficulty, state.feedbackOverlay]);

  const startNewRound = (overrideMode?: QuestMode) => {
    const mode = overrideMode || questMode;
    if (overrideMode) setQuestMode(overrideMode);
    
    let maxHP = 5;
    let timeMult = 1;
    
    if (difficulty === 'EASY') {
        maxHP = 10;
        timeMult = 2;
    } else if (difficulty === 'HARD') {
        maxHP = 5;
        timeMult = 1;
    } else if (difficulty === 'INFINITE') {
        maxHP = 1;
        timeMult = 1;
    }

    const hearts = maxHP;

    let validVerbs = VERB_DATA;
    if (mode === 'RANDOM') {
        validVerbs = VERB_DATA.filter(v => v.category !== VerbCategory.MODAL);
    } else if (mode === 'N_ENDING') {
        validVerbs = VERB_DATA.filter(v => v.category === VerbCategory.N_ENDING);
    } else if (mode === 'ABB') {
        validVerbs = VERB_DATA.filter(v => v.category === VerbCategory.ABB);
    } else if (mode === 'MIXED') {
        validVerbs = VERB_DATA.filter(v => 
            v.category === VerbCategory.AAA || 
            v.category === VerbCategory.ABA || 
            v.category === VerbCategory.IAU || 
            v.category === VerbCategory.MODAL
        );
    }
    if (validVerbs.length === 0) validVerbs = VERB_DATA; 

    const roundSize = 5;
    const shuffled = [...validVerbs].sort(() => Math.random() - 0.5).slice(0, roundSize);

    const newQueue: QuestItem[] = shuffled.map((verb, i) => {
      const isModal = verb.category === VerbCategory.MODAL;
      const targetForm = isModal ? 'Past' : (Math.random() > 0.5 ? 'Past' : 'Participle');
      return {
        id: `hostile-${Date.now()}-${i}`,
        verb,
        monster: HOSTILES[Math.floor(Math.random() * HOSTILES.length)],
        targetForm,
        stage: 'CHOICE',
        mistakes: 0,
      };
    });

    const baseTimeRaw = Math.max(5, 15 - Math.floor(state.totalDefeated / 5)); 
    const finalTime = baseTimeRaw * timeMult;
    const isContinuation = state.showRoundSummary;
    
    const nextState: GameState = {
        totalDefeated: isContinuation ? state.totalDefeated : 0,
        hearts: isContinuation ? state.hearts : hearts,
        maxHearts: maxHP,
        score: isContinuation ? state.score : 0,
        difficulty,
        queue: newQueue,
        currentItem: newQueue[0],
        options: generateOptions(newQueue[0]),
        timeLeft: finalTime,
        totalTime: finalTime,
        showRoundSummary: false,
        showFinalReport: false,
        sessionHistory: isContinuation ? state.sessionHistory : [],
        isWalking: false,
        isAttacking: false,
        isDamaged: false,
        showHint: false,
        feedbackOverlay: null,
        hitEffect: null,
        gameOver: false,
    };

    setState(nextState);
    setView('GAME');
  };

  const generateOptions = (item: QuestItem) => {
    const { verb, targetForm } = item;
    const correct = targetForm === 'Past' ? verb.past : verb.participle;
    const base = verb.base;
    const otherForm = targetForm === 'Past' ? verb.participle : verb.past;

    const wrongCandidates = new Set<string>();
    wrongCandidates.add(base + 'ed');
    if (base.endsWith('e')) wrongCandidates.add(base + 'd');
    else wrongCandidates.add(base + 'ed');
    
    if (otherForm !== '-' && otherForm !== correct && !otherForm.includes('/')) {
        wrongCandidates.add(otherForm);
    }
    if (base !== correct) wrongCandidates.add(base);
    wrongCandidates.add(base + 'en');
    const lastChar = base.slice(-1);
    if (/[bcdfghjklmnpqrstvwxyz]/.test(lastChar)) {
        wrongCandidates.add(base + lastChar + 'ed');
    }

    const validWrongs = Array.from(wrongCandidates)
        .filter(w => w !== correct && !correct.includes(w) && w !== '')
        .sort(() => Math.random() - 0.5);

    while (validWrongs.length < 2) {
        const randomVerb = VERB_DATA[Math.floor(Math.random() * VERB_DATA.length)];
        const randomForm = Math.random() > 0.5 ? randomVerb.past : randomVerb.participle;
        if (randomForm !== '-' && randomForm !== correct && !validWrongs.includes(randomForm)) {
            validWrongs.push(randomForm);
        }
    }
    return [correct, validWrongs[0], validWrongs[1]].sort(() => Math.random() - 0.5);
  };

  const handleHint = () => {
    if (!state.currentItem) return;
    const v = state.currentItem.verb;
    const text = `${v.base}, ${v.past}, ${v.participle}`;
    speak(text, true);
    setState(prev => ({ ...prev, showHint: true }));
  };

  const handleMistake = (wrongAnswer: string, verb: Verb) => {
     playSound('damage');
     const fullContent = `${verb.base} - ${verb.past} - ${verb.participle}`;
     speak(fullContent, true);
     setState(prev => ({
         ...prev,
         feedbackOverlay: {
             type: 'ERROR',
             title: 'TARGET MISSED',
             content: fullContent
         }
     }));
     setTimeout(() => {
         setState(prev => ({ ...prev, feedbackOverlay: null }));
         handleDamage(false, true); 
     }, 3000); 
  };

  const handleDamage = (isTimeout = false, silent = false) => {
    if (state.difficulty === 'INFINITE' && !isTimeout) {
        setState(s => ({ ...s, isDamaged: true }));
        setTimeout(() => setState(s => ({ ...s, isDamaged: false })), 500);
        return;
    }

    if (!silent) playSound('damage');
    
    setState(prev => {
      const newHearts = prev.hearts - 1;
      const isDead = newHearts <= 0 && prev.difficulty !== 'INFINITE';
      
      if (isDead) {
          saveHistory({
             date: Date.now(),
             score: prev.score,
             mode: questMode,
             difficulty: prev.difficulty,
             rankTitle: getRank(prev.totalDefeated).title
          });
      }

      if (!prev.currentItem) return prev;
      
      const correct = prev.currentItem.targetForm === 'Past' ? prev.currentItem.verb.past : prev.currentItem.verb.participle;

      const current = { ...prev.currentItem, mistakes: prev.currentItem.mistakes + 1 };
      const remainingQueue = prev.queue.slice(1);
      const newQueue = [...remainingQueue, current];

      const history = [...prev.sessionHistory];
      const existingLogIndex = history.findIndex(h => h.verb === current.verb.base && h.form === current.targetForm);
      
      if (existingLogIndex >= 0) {
         history[existingLogIndex].mistakes += 1;
         history[existingLogIndex].status = 'PRACTICED';
      } else {
         history.push({
             verb: current.verb.base,
             form: current.targetForm,
             correctAnswer: correct,
             mistakes: 1,
             status: 'PRACTICED'
         });
      }

      return {
        ...prev,
        hearts: newHearts,
        gameOver: isDead,
        isDamaged: true,
        queue: newQueue,
        currentItem: newQueue[0],
        options: generateOptions(newQueue[0]),
        timeLeft: prev.totalTime,
        sessionHistory: history,
        hitEffect: null,
        showHint: false, 
        feedbackOverlay: null
      };
    });

    setTimeout(() => setState(s => ({ ...s, isDamaged: false })), 500);
  };

  const triggerSuccessEffect = (text: string, points: number) => {
     playSound('hit');
     setState(s => ({ 
         ...s, 
         isAttacking: true,
         score: s.score + points,
         hitEffect: { text, color: points > 20 ? 'text-delta-accent' : 'text-white' }
     }));
     setTimeout(() => setState(s => ({ ...s, isAttacking: false })), 300);
     setTimeout(() => setState(s => ({ ...s, hitEffect: null })), 800);
  };

  const handleChoice = (selected: string) => {
    if (!state.currentItem) return;
    getAudioContext();

    const correct = state.currentItem.targetForm === 'Past' 
      ? state.currentItem.verb.past 
      : state.currentItem.verb.participle;
    
    if (correct.includes(selected)) {
      speak(selected, true);
      triggerSuccessEffect("ARMOR BROKEN", 20);
      setState(prev => {
        if (!prev.currentItem) return prev;
        const updatedItem: QuestItem = { ...prev.currentItem, stage: 'SPELL' };
        const remainingQueue = prev.queue.slice(1);
        const newQueue = [...remainingQueue, updatedItem];
        const nextItem = newQueue[0];
        return {
          ...prev,
          queue: newQueue,
          currentItem: nextItem,
          options: generateOptions(nextItem),
          timeLeft: prev.totalTime,
          showHint: false
        };
      });
    } else {
      handleMistake(selected, state.currentItem.verb);
    }
  };

  const handleSpellingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!state.currentItem) return;
    getAudioContext();

    const correct = state.currentItem.targetForm === 'Past' 
      ? state.currentItem.verb.past 
      : state.currentItem.verb.participle;
    
    const cleanInput = spellingInput.trim().toLowerCase();
    const cleanCorrect = correct.split(' / ').map(s => s.trim().toLowerCase());

    if (cleanCorrect.includes(cleanInput)) {
      speak(correct, true);
      const defeatedVerb = state.currentItem.verb.base;
      const defeatedForm = state.currentItem.targetForm;
      triggerSuccessEffect("TARGET ELIMINATED", 50);

      setState(prev => {
        const newDefeated = prev.totalDefeated + 1;
        
        let heal = false;
        if (prev.difficulty === 'EASY') heal = true;
        if (prev.difficulty === 'HARD' && newDefeated % 5 === 0) heal = true; 
        
        if (heal && prev.difficulty !== 'INFINITE' && prev.hearts < prev.maxHearts) {
            setTimeout(() => playSound('heal'), 300);
        }

        const history = [...prev.sessionHistory];
        const existingLog = history.find(h => h.verb === defeatedVerb && h.form === defeatedForm);
        if (!existingLog) {
            history.push({ 
                verb: defeatedVerb, 
                form: defeatedForm, 
                correctAnswer: correct,
                mistakes: 0, 
                status: 'PERFECT' 
            });
        }

        const remainingQueue = prev.queue.slice(1);
        
        if (remainingQueue.length === 0) {
          setTimeout(() => playSound('win'), 500);
          return {
            ...prev,
            totalDefeated: newDefeated,
            hearts: heal ? Math.min(prev.hearts + 1, prev.maxHearts) : prev.hearts,
            queue: [],
            currentItem: null,
            showRoundSummary: true,
            sessionHistory: history,
            showHint: false,
            feedbackOverlay: null
          };
        }

        return {
          ...prev,
          totalDefeated: newDefeated,
          hearts: heal ? Math.min(prev.hearts + 1, prev.maxHearts) : prev.hearts,
          queue: remainingQueue,
          currentItem: remainingQueue[0],
          options: generateOptions(remainingQueue[0]),
          timeLeft: prev.totalTime,
          sessionHistory: history,
          showHint: false,
          feedbackOverlay: null
        };
      });
      setSpellingInput('');
    } else {
      handleMistake(spellingInput, state.currentItem.verb); 
      setSpellingInput('');
    }
  };

  const finishSession = () => {
    saveHistory({
        date: Date.now(),
        score: state.score,
        mode: questMode,
        difficulty: state.difficulty,
        rankTitle: getRank(state.totalDefeated).title
    });
    setState(prev => ({ ...prev, showFinalReport: true, showRoundSummary: false }));
    setView('REPORT');
  };

  const handleCopyReport = () => {
    const rank = getRank(state.totalDefeated);
    const perfects = state.sessionHistory.filter(l => l.status === 'PERFECT');
    const practice = state.sessionHistory.filter(l => l.status === 'PRACTICED');

    let text = `🛡️ Delta Verb Ops Report (${state.difficulty})\n`;
    text += `Rank: ${rank.title} | Score: ${state.score}\n\n`;
    
    if (perfects.length > 0) {
        text += `✅ CONFIRMED KILLS:\n`;
        perfects.forEach(p => text += `- ${p.verb} [${p.form}] → ${p.correctAnswer}\n`);
        text += `\n`;
    }
    if (practice.length > 0) {
        text += `⚠️ MISSED SHOTS:\n`;
        practice.forEach(p => text += `- ${p.verb} [${p.form}] → ${p.correctAnswer} (${p.mistakes} misses)\n`);
    }

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderLevelSelect = () => {
    return (
        <div className="max-w-4xl mx-auto p-6 h-full flex flex-col items-center justify-center relative">
           <button 
             onClick={onBack}
             className="absolute top-4 left-4 text-delta-muted font-mono font-bold hover:text-delta-accent"
           >
             &lt; ABORT MISSION
           </button>
           
           <div className="flex gap-4 absolute top-4 right-4">
              <button onClick={() => setView('HISTORY')} className="text-sm font-bold text-delta-muted hover:text-delta-cyan flex items-center gap-1">
                 <span>📂</span> ARCHIVE
              </button>
           </div>
           
           <div className="text-center mb-8 border-b-2 border-delta-accent pb-4 px-12">
              <h1 className="text-5xl font-black text-white mb-2 uppercase tracking-tighter">Mission Select</h1>
           </div>

           <div className="bg-delta-panel p-2 rounded-none clip-corner-sm flex gap-2 mb-8 border border-delta-border">
              {(['HARD', 'EASY', 'INFINITE'] as Difficulty[]).map(d => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`px-6 py-2 font-bold font-mono text-sm transition-all uppercase ${
                        difficulty === d 
                        ? d === 'HARD' ? 'bg-delta-accent text-black' 
                          : d === 'EASY' ? 'bg-delta-success text-black'
                          : 'bg-delta-cyan text-black'
                        : 'text-delta-muted hover:bg-delta-bg'
                    }`}
                  >
                    {d === 'HARD' && '🔥 Hard'}
                    {d === 'EASY' && '🌱 Recruit'}
                    {d === 'INFINITE' && '♾️ Endless'}
                  </button>
              ))}
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
              <button 
                 onClick={() => startNewRound('RANDOM')}
                 className="group relative p-6 bg-delta-panel border border-delta-border hover:border-delta-cyan transition-all text-left clip-corner"
              >
                  <div className="absolute top-0 right-0 p-2 opacity-20 text-4xl text-delta-cyan font-black">01</div>
                  <h3 className="text-xl font-bold text-white group-hover:text-delta-cyan">Standard Ops</h3>
                  <p className="text-delta-muted text-sm font-mono">Mixed engagement. All unit types.</p>
              </button>

              <button 
                 onClick={() => startNewRound('N_ENDING')}
                 className="group relative p-6 bg-delta-panel border border-delta-border hover:border-delta-success transition-all text-left clip-corner"
              >
                  <div className="absolute top-0 right-0 p-2 opacity-20 text-4xl text-delta-success font-black">02</div>
                  <h3 className="text-xl font-bold text-white group-hover:text-delta-success">-N Sector</h3>
                  <p className="text-delta-muted text-sm font-mono">Targets: Given, Seen, Taken.</p>
              </button>

              <button 
                 onClick={() => startNewRound('ABB')}
                 className="group relative p-6 bg-delta-panel border border-delta-border hover:border-delta-accent transition-all text-left clip-corner"
              >
                   <div className="absolute top-0 right-0 p-2 opacity-20 text-4xl text-delta-accent font-black">03</div>
                  <h3 className="text-xl font-bold text-white group-hover:text-delta-accent">A-B-B Pattern</h3>
                  <p className="text-delta-muted text-sm font-mono">Mirror Match targets.</p>
              </button>

              <button 
                 onClick={() => startNewRound('MIXED')}
                 className="group relative p-6 bg-delta-panel border border-delta-border hover:border-purple-500 transition-all text-left clip-corner"
              >
                  <div className="absolute top-0 right-0 p-2 opacity-20 text-4xl text-purple-500 font-black">04</div>
                  <h3 className="text-xl font-bold text-white group-hover:text-purple-500">Spec Ops</h3>
                  <p className="text-delta-muted text-sm font-mono">Complex patterns & Modals.</p>
              </button>
           </div>
        </div>
      );
  }

  const renderHistory = () => {
      const history = getHistory();
      return (
          <div className="max-w-3xl mx-auto p-6 h-full flex flex-col">
              <div className="flex items-center mb-6">
                 <button onClick={() => setView('LEVEL_SELECT')} className="text-delta-muted font-mono font-bold hover:text-delta-accent mr-4">&lt; BACK</button>
                 <h2 className="text-2xl font-black text-white uppercase tracking-wider">Mission Logs</h2>
              </div>
              <div className="bg-delta-panel border border-delta-border clip-corner flex-grow overflow-hidden">
                  {history.length === 0 ? (
                      <div className="p-10 text-center text-delta-muted font-mono">No data found in archive.</div>
                  ) : (
                      <table className="w-full text-left font-mono text-sm">
                          <thead className="bg-delta-bg border-b border-delta-border text-delta-muted">
                              <tr>
                                  <th className="px-6 py-4 uppercase">Rank</th>
                                  <th className="px-6 py-4 uppercase">Score</th>
                                  <th className="px-6 py-4 uppercase">Mode</th>
                                  <th className="px-6 py-4 uppercase">Date</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-delta-border">
                              {history.map((h, i) => (
                                  <tr key={i} className="hover:bg-delta-bg/50 text-white">
                                      <td className="px-6 py-4 font-bold text-delta-accent">{h.rankTitle}</td>
                                      <td className="px-6 py-4 text-delta-cyan">{h.score}</td>
                                      <td className="px-6 py-4">
                                          <span className="bg-delta-bg px-2 py-1 rounded mr-2 border border-delta-border">{h.mode}</span>
                                      </td>
                                      <td className="px-6 py-4 text-delta-muted">{new Date(h.date).toLocaleDateString()}</td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  )}
              </div>
          </div>
      )
  }

  const renderReport = () => {
    const perfects = state.sessionHistory.filter(l => l.status === 'PERFECT');
    const practice = state.sessionHistory.filter(l => l.status === 'PRACTICED');
    const rank = getRank(state.totalDefeated);

    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-delta-panel border border-delta-border clip-corner p-8">
          <div className="border-b border-delta-border pb-4 mb-6 flex justify-between items-end">
              <div>
                  <h1 className="text-4xl font-black text-white uppercase tracking-tighter">Debriefing</h1>
                  <p className="text-delta-muted font-mono text-sm">Mission Complete</p>
              </div>
              <div className="text-right">
                  <div className={`text-xl font-bold ${rank.color} text-white px-4 py-1 inline-block clip-corner-sm`}>
                     {rank.icon} {rank.title}
                  </div>
                  <div className="text-2xl font-black text-delta-accent mt-2">{state.score} PTS</div>
              </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-delta-bg/50 border border-delta-border p-4 clip-corner-sm">
                <h3 className="text-delta-success font-bold mb-4 font-mono flex items-center uppercase tracking-wider">
                    <span>Confirmed Kills ({perfects.length})</span>
                </h3>
                <ul className="space-y-2 max-h-64 overflow-y-auto font-mono text-sm custom-scrollbar pr-2">
                    {perfects.map((log, i) => (
                        <li key={i} className="flex justify-between items-center p-2 bg-black/20 border-l-2 border-delta-success mb-1 hover:bg-black/30 transition-colors">
                            <div className="flex flex-col">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-white font-black uppercase tracking-wider">{log.verb}</span>
                                    <span className="text-[10px] font-mono text-delta-muted uppercase border border-delta-muted/30 px-1 rounded-sm">
                                        {log.form === 'Past' ? 'PAST' : 'PART.'}
                                    </span>
                                </div>
                                <div className="text-xs font-mono text-delta-success flex items-center gap-1 mt-1">
                                    <span className="opacity-50">Target:</span>
                                    <span className="font-bold">{log.correctAnswer}</span>
                                </div>
                            </div>
                            <div className="text-delta-success text-xs font-bold font-mono tracking-widest bg-delta-success/10 px-2 py-1 rounded">
                                +50 XP
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="bg-delta-bg/50 border border-delta-border p-4 clip-corner-sm">
                <h3 className="text-delta-danger font-bold mb-4 font-mono flex items-center uppercase tracking-wider">
                    <span>Missed Targets ({practice.length})</span>
                </h3>
                <ul className="space-y-2 max-h-64 overflow-y-auto font-mono text-sm custom-scrollbar pr-2">
                    {practice.map((log, i) => (
                        <li key={i} className="flex justify-between items-center p-2 bg-black/20 border-l-2 border-delta-danger mb-1 hover:bg-black/30 transition-colors">
                            <div className="flex flex-col">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-white font-black uppercase tracking-wider">{log.verb}</span>
                                    <span className="text-[10px] font-mono text-delta-muted uppercase border border-delta-muted/30 px-1 rounded-sm">
                                        {log.form === 'Past' ? 'PAST' : 'PART.'}
                                    </span>
                                </div>
                                <div className="text-xs font-mono text-delta-danger flex items-center gap-1 mt-1">
                                    <span className="opacity-50">Target:</span>
                                    <span className="font-bold">{log.correctAnswer}</span>
                                    <span className="opacity-50 ml-1">({log.mistakes}x)</span>
                                </div>
                            </div>
                            <div className="text-delta-danger text-xs font-bold font-mono tracking-widest bg-delta-danger/10 px-2 py-1 rounded">
                                FAILED
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
          </div>

          <div className="mt-8 flex justify-center gap-4">
             <button 
                onClick={() => setView('LEVEL_SELECT')}
                className="px-8 py-3 bg-delta-bg border border-delta-border text-white font-bold hover:border-white transition-colors clip-corner-sm uppercase font-mono tracking-widest"
             >
                Return to Base
             </button>
             <button 
                onClick={handleCopyReport}
                className="px-8 py-3 bg-delta-accent text-black font-bold hover:bg-white transition-colors clip-corner-sm flex items-center uppercase font-mono tracking-widest"
             >
                {copied ? 'Data Copied' : 'Export Data'}
             </button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'LEVEL_SELECT') return renderLevelSelect();
  if (view === 'HISTORY') return renderHistory();
  if (view === 'REPORT') return renderReport();

  if (state.showRoundSummary) {
     return (
        <div className="h-[80vh] flex flex-col items-center justify-center p-4">
            <div className="bg-delta-panel border border-delta-border clip-corner p-12 text-center max-w-md w-full relative">
                <div className="absolute inset-0 bg-grid-pattern opacity-10"></div>
                <div className="text-6xl mb-4 text-delta-cyan">🛡️</div>
                <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tighter">Sector Secure</h2>
                <p className="text-delta-muted mb-8 font-mono">Hostiles neutralized. Resupply and proceed?</p>
                <div className="space-y-4 relative z-10">
                    <button 
                        onClick={() => startNewRound()}
                        className="w-full py-4 bg-delta-accent text-black font-black uppercase tracking-widest hover:bg-white transition-colors clip-corner-sm"
                    >
                        Next Sector &gt;&gt;
                    </button>
                    <button 
                        onClick={finishSession}
                        className="w-full py-4 bg-transparent border border-delta-muted text-delta-muted font-bold hover:text-white hover:border-white transition-colors clip-corner-sm"
                    >
                        Exfil & Debrief
                    </button>
                </div>
            </div>
        </div>
     )
  }

  if (state.gameOver) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-red-900/10 z-0 animate-pulse"></div>
        <div className="z-10 text-center">
            <div className="text-8xl mb-4 text-delta-danger font-black">KIA</div>
            <h1 className="text-5xl font-black text-white mb-4 uppercase tracking-tighter">Mission Failed</h1>
            <p className="text-xl text-delta-muted mb-8 font-mono">Operator status: Critical.</p>
            <div className="text-2xl font-bold mb-8 text-delta-accent font-mono">SCORE: {state.score}</div>
            <button 
                onClick={finishSession}
                className="px-8 py-4 bg-delta-panel border border-delta-border text-white font-bold hover:border-delta-danger transition-colors clip-corner-sm uppercase tracking-widest"
            >
                View Report
            </button>
        </div>
      </div>
    );
  }

  const item = state.currentItem;
  const rank = getRank(state.totalDefeated);
  if (!item) return <div className="p-10 text-center text-delta-cyan font-mono animate-pulse">Initializing Battle Protocol...</div>;

  return (
    <div className="max-w-5xl mx-auto h-full flex flex-col p-4 relative overflow-hidden">
      {/* Feedback Overlay */}
      {state.feedbackOverlay && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-hud-appear">
              <div className="bg-delta-panel border-2 border-delta-danger p-8 clip-corner text-center max-w-sm w-full relative">
                  <div className="absolute inset-0 bg-red-500/10 animate-pulse"></div>
                  <h3 className="text-3xl font-black text-delta-danger mb-2 tracking-tighter">TARGET MISSED</h3>
                  <p className="text-xl font-bold text-white mb-4 font-mono">{state.feedbackOverlay.content}</p>
                  <p className="text-xs text-delta-danger font-mono animate-pulse">Correction Protocol Active...</p>
              </div>
          </div>
      )}

      {/* Header Stats */}
      <div className="flex justify-between items-start mb-8 z-10 border-b border-delta-border pb-4 bg-delta-bg/80 backdrop-blur-sm sticky top-0">
        <div className="flex flex-col gap-2">
           <div className="flex items-center gap-2">
              <button onClick={finishSession} className="text-[10px] font-bold text-delta-muted border border-delta-muted px-2 py-1 hover:bg-delta-danger hover:text-white hover:border-delta-danger transition-colors uppercase">ABORT</button>
              <div className={`px-3 py-1 text-[10px] font-bold text-white ${rank.color} clip-corner-sm uppercase tracking-wider`}>
                 {rank.icon} {rank.title} (KILLS: {state.totalDefeated})
              </div>
           </div>
           {/* Armor Bar */}
           <div className="flex items-center gap-1 h-6">
             {state.difficulty === 'INFINITE' ? (
                 <span className="text-2xl font-black text-delta-cyan animate-pulse">∞ ARMOR</span>
             ) : (
                 [...Array(state.maxHearts)].map((_, i) => (
                    <div 
                        key={i} 
                        className={`w-6 h-4 skew-x-12 transition-all ${
                            i < state.hearts 
                            ? 'bg-delta-accent shadow-[0_0_10px_rgba(245,158,11,0.5)]' 
                            : 'bg-delta-border opacity-30'
                        }`}
                    ></div>
                 ))
             )}
           </div>
        </div>
        <div className="text-right">
           <div className="text-4xl font-black text-white font-mono">{state.score}</div>
           <div className="text-[10px] font-bold text-delta-cyan uppercase tracking-[0.2em]">Score</div>
        </div>
      </div>

      {/* Battle Scene */}
      <div className="flex-grow flex flex-col md:flex-row items-center justify-between px-4 md:px-12 relative my-4">
        {state.hitEffect && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none">
                 <div className={`text-6xl md:text-8xl font-black ${state.hitEffect.color} font-mono animate-target-lock whitespace-nowrap`}>
                    {state.hitEffect.text}
                 </div>
            </div>
        )}

        {/* Player Position */}
        <div className={`hidden md:block transition-all duration-100 ${state.isAttacking ? 'translate-x-10' : ''} ${state.isDamaged ? 'opacity-50 blur-sm' : ''}`}>
           {/* Futuristic HUD Crosshair */}
           <div className="w-32 h-32 border-2 border-delta-cyan/30 rounded-full flex items-center justify-center relative">
              <div className="absolute inset-0 border-t-2 border-b-2 border-delta-cyan animate-spin-slow"></div>
              <div className="w-2 h-2 bg-delta-cyan rounded-full"></div>
              <div className="absolute -bottom-6 text-xs text-delta-cyan font-mono tracking-widest">SYS.READY</div>
           </div>
        </div>

        {/* VS / Timer */}
        {state.difficulty !== 'INFINITE' ? (
            <div className="flex flex-col items-center z-10 my-4 md:my-0">
                <div className={`text-4xl font-black font-mono mb-2 ${state.timeLeft <= 5 ? 'text-delta-danger animate-pulse' : 'text-white'}`}>
                    00:{state.timeLeft.toString().padStart(2, '0')}
                </div>
                <div className="w-48 h-1 bg-delta-panel rounded-full overflow-hidden">
                <div 
                    className={`h-full transition-all duration-1000 linear ${state.timeLeft < 5 ? 'bg-delta-danger' : 'bg-delta-cyan'}`}
                    style={{ width: `${(state.timeLeft / state.totalTime) * 100}%` }}
                />
                </div>
                <div className="mt-4 text-[10px] font-bold text-delta-accent uppercase tracking-wider bg-delta-accent/10 px-2 py-1 rounded border border-delta-accent/20">
                {item.stage === 'CHOICE' ? '⚠ BREAK SHIELD' : '⚡ ELIMINATE'}
                </div>
            </div>
        ) : (
            <div className="flex flex-col items-center z-10 text-delta-muted my-4 md:my-0">
                <div className="text-4xl font-black opacity-50 font-mono">TRAINING</div>
            </div>
        )}

        {/* Hostile */}
        <div className="flex flex-col items-center relative group">
          <div className={`text-9xl mb-8 transition-all ${state.hitEffect ? 'opacity-50 scale-90' : 'animate-pulse-fast'}`}>
              {item.monster}
          </div>
          
          {/* Target Info Panel */}
          <div className="bg-delta-panel/90 backdrop-blur border border-delta-cyan/50 p-6 clip-corner text-center min-w-[240px] relative shadow-[0_0_20px_rgba(6,182,212,0.1)]">
             <button 
                onClick={handleHint}
                className="absolute -top-3 -right-3 w-6 h-6 bg-delta-accent text-black text-xs font-bold z-20 flex items-center justify-center hover:scale-110 transition-transform clip-corner-sm"
                title="Request Intel"
             >
                ?
             </button>

             {/* Scanner Lines */}
             <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(6,182,212,0.1)_50%)] bg-[length:100%_4px] pointer-events-none"></div>

             <div className="text-[10px] font-bold text-delta-cyan uppercase mb-1 tracking-widest">Target Configuration</div>
             <div className="text-3xl font-black text-white uppercase leading-none font-mono mb-2">{item.targetForm}</div>
             
             <div className="w-full h-px bg-delta-border my-3"></div>
             
             <div className="text-xl font-bold text-delta-muted font-mono uppercase tracking-widest">Base: {item.verb.base}</div>
             <button 
                onClick={() => speak(item.verb.base, true)} 
                className="mt-2 text-delta-cyan hover:text-white transition-colors text-xs uppercase tracking-wider border border-delta-cyan/30 px-2 py-1"
             >
                ▶ Audio Ref
             </button>

             {/* Hint Display */}
             {state.showHint && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 p-2 bg-delta-accent text-black text-xs font-bold font-mono w-max shadow-sm z-30 clip-corner-sm">
                    {item.verb.base} &gt; {item.verb.past} &gt; {item.verb.participle}
                </div>
             )}
          </div>
          
          {item.stage === 'CHOICE' && (
             <div className="mt-2 px-3 py-1 bg-blue-500/20 text-blue-400 text-xs font-bold border border-blue-500/50 uppercase tracking-widest">
                🛡️ Armor Active
             </div>
          )}
          {item.stage === 'SPELL' && (
             <div className="mt-2 px-3 py-1 bg-red-500/20 text-red-400 text-xs font-bold border border-red-500/50 uppercase tracking-widest animate-pulse">
                🎯 Target Exposed
             </div>
          )}
        </div>
      </div>

      {/* Controls Area */}
      <div className="h-48 md:h-40 mt-4 flex items-center justify-center bg-delta-panel/30 border-t border-delta-border">
         {item.stage === 'CHOICE' ? (
            <div className="grid grid-cols-3 gap-4 w-full max-w-3xl px-4">
               {state.options.map((opt, i) => (
                 <button
                   key={i}
                   onClick={() => handleChoice(opt)}
                   className="py-4 bg-delta-bg border border-delta-border hover:border-delta-cyan text-xl md:text-2xl font-bold text-delta-text hover:bg-delta-cyan/10 hover:text-delta-cyan transition-all shadow-lg font-mono uppercase tracking-wide clip-corner-sm"
                 >
                   {opt}
                 </button>
               ))}
            </div>
         ) : (
            <form onSubmit={handleSpellingSubmit} className="w-full max-w-xl relative px-4">
               <div className="relative">
                   <input 
                      ref={inputRef}
                      type="text"
                      value={spellingInput}
                      onChange={e => setSpellingInput(e.target.value)}
                      placeholder="ENTER COMMAND..."
                      className="w-full text-center text-3xl font-bold font-mono p-6 bg-delta-bg border-2 border-delta-accent text-delta-accent placeholder-delta-border outline-none focus:shadow-[0_0_20px_rgba(245,158,11,0.3)] clip-corner"
                      autoFocus
                      autoComplete="off"
                   />
                   <div className="absolute right-4 top-1/2 -translate-y-1/2">
                        <button 
                            type="submit"
                            className="bg-delta-accent text-black p-2 font-bold hover:bg-white transition-colors clip-corner-sm"
                        >
                            EXEC
                        </button>
                   </div>
               </div>
               <div className="text-center mt-2 text-delta-muted text-xs font-bold font-mono tracking-[0.2em] animate-pulse">AWAITING INPUT...</div>
            </form>
         )}
      </div>
    </div>
  );
};

export default QuestGame;