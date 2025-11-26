import React, { useState, useEffect } from 'react';
import { VERB_DATA } from '../constants';
import { Verb, VerbCategory } from '../types';

interface MatchGameProps {
  onBack: () => void;
}

interface CardItem {
  id: string;
  text: string;
  type: 'BASE' | 'TARGET';
  matchId: string;
}

const MatchGame: React.FC<MatchGameProps> = ({ onBack }) => {
  const [cards, setCards] = useState<CardItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [wrongIds, setWrongIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    startLevel();
  }, []);

  const startLevel = () => {
    const validVerbs = VERB_DATA.filter(v => v.category !== VerbCategory.MODAL);
    const shuffledVerbs = [...validVerbs].sort(() => Math.random() - 0.5).slice(0, 6);
    
    const newCards: CardItem[] = [];
    
    shuffledVerbs.forEach((v, i) => {
        newCards.push({
            id: `base-${i}`,
            text: v.base,
            type: 'BASE',
            matchId: v.base
        });
        const targetText = Math.random() > 0.5 ? v.past : v.participle;
        newCards.push({
            id: `target-${i}`,
            text: targetText,
            type: 'TARGET',
            matchId: v.base
        });
    });

    setCards(newCards.sort(() => Math.random() - 0.5));
    setMatchedIds(new Set());
    setSelectedId(null);
  };

  const handleCardClick = (card: CardItem) => {
    if (matchedIds.has(card.id) || wrongIds.has(card.id)) return;
    
    if (selectedId === null) {
      setSelectedId(card.id);
      return;
    }

    if (selectedId === card.id) {
      setSelectedId(null);
      return;
    }

    const firstCard = cards.find(c => c.id === selectedId);
    if (!firstCard) return;

    if (firstCard.matchId === card.matchId && firstCard.type !== card.type) {
        const newMatched = new Set(matchedIds);
        newMatched.add(firstCard.id);
        newMatched.add(card.id);
        setMatchedIds(newMatched);
        setSelectedId(null);
    } else {
        const newWrong = new Set([firstCard.id, card.id]);
        setWrongIds(newWrong);
        setTimeout(() => {
            setWrongIds(new Set());
            setSelectedId(null);
        }, 800);
    }
  };

  const isComplete = cards.length > 0 && matchedIds.size === cards.length;

  return (
    <div className="max-w-4xl mx-auto p-4 flex flex-col h-full">
      <div className="flex justify-between items-center mb-6">
        <button onClick={onBack} className="text-delta-muted font-bold font-mono hover:text-white">
          &lt; ABORT
        </button>
        <h2 className="text-xl font-bold text-white font-mono uppercase">Signal Patching Protocol</h2>
      </div>

      {isComplete ? (
        <div className="flex-grow flex flex-col items-center justify-center">
           <div className="text-8xl mb-4 text-delta-success animate-pulse">⚡</div>
           <h1 className="text-4xl font-black text-white mb-6 uppercase tracking-tighter">Circuit Complete</h1>
           <button 
             onClick={startLevel}
             className="px-8 py-4 bg-delta-accent text-black font-bold font-mono uppercase hover:bg-white clip-corner-sm"
           >
             Next Sequence
           </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 md:grid-cols-4 gap-4 flex-grow content-center">
            {cards.map(card => {
                const isSelected = selectedId === card.id;
                const isMatched = matchedIds.has(card.id);
                const isWrong = wrongIds.has(card.id);
                
                let bgClass = "bg-delta-panel border-delta-border hover:border-delta-cyan text-delta-text";
                if (isSelected) bgClass = "bg-delta-cyan text-black border-white shadow-[0_0_15px_rgba(6,182,212,0.5)]";
                if (isMatched) bgClass = "opacity-0 scale-0 border-delta-success";
                if (isWrong) bgClass = "bg-delta-danger text-white border-white animate-wiggle";

                return (
                    <button
                        key={card.id}
                        onClick={() => handleCardClick(card)}
                        className={`
                            relative aspect-square md:aspect-[4/3] border-2 font-bold font-mono text-lg md:text-2xl 
                            flex items-center justify-center p-2 transition-all duration-300 uppercase clip-corner-sm
                            ${bgClass}
                        `}
                        disabled={isMatched}
                    >
                        {card.text}
                        {card.type === 'BASE' && !isMatched && (
                            <div className="absolute top-1 right-1 w-2 h-2 bg-delta-muted rounded-full"></div>
                        )}
                    </button>
                )
            })}
        </div>
      )}
    </div>
  );
};

export default MatchGame;