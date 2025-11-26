import React, { useState } from 'react';
import { VERB_DATA } from '../constants';
import { VerbCategory } from '../types';

interface StudyGroupsProps {
  onBack: () => void;
}

const StudyGroups: React.FC<StudyGroupsProps> = ({ onBack }) => {
  const categories = Object.values(VerbCategory);
  const [selectedCategory, setSelectedCategory] = useState<string>('All Verbs (A-Z)');

  let filteredVerbs = VERB_DATA;
  
  if (selectedCategory !== 'All Verbs (A-Z)') {
    filteredVerbs = VERB_DATA.filter(v => v.category === selectedCategory);
  } else {
    filteredVerbs = [...VERB_DATA].sort((a, b) => a.base.localeCompare(b.base));
  }

  return (
    <div className="max-w-7xl mx-auto p-4 h-full flex flex-col">
      <div className="flex items-center mb-6">
        <button 
          onClick={onBack}
          className="flex items-center text-delta-muted hover:text-delta-accent font-mono font-bold transition-colors mr-4"
        >
          &lt; BACK TO MENU
        </button>
        <h2 className="text-3xl font-black text-white uppercase tracking-tight">Intel Archive</h2>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-grow">
        {/* Sidebar */}
        <div className="lg:w-1/4 space-y-1 overflow-y-auto max-h-60 lg:max-h-none pr-2 custom-scrollbar">
          <button
            onClick={() => setSelectedCategory('All Verbs (A-Z)')}
            className={`w-full text-left px-4 py-3 text-xs font-bold font-mono uppercase tracking-wider transition-all clip-corner-sm ${
              selectedCategory === 'All Verbs (A-Z)' 
                ? 'bg-delta-accent text-black' 
                : 'bg-delta-panel text-delta-muted hover:bg-delta-border'
            }`}
          >
            <span>All Data (A-Z)</span>
          </button>

          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`w-full text-left px-4 py-3 text-xs font-bold font-mono uppercase tracking-wider transition-all clip-corner-sm ${
                selectedCategory === cat 
                  ? 'bg-delta-cyan text-black' 
                  : 'bg-delta-panel text-delta-muted hover:bg-delta-border'
              }`}
            >
              <span>{cat}</span>
            </button>
          ))}
        </div>

        {/* Table Area */}
        <div className="lg:w-3/4 bg-delta-panel border border-delta-border flex flex-col clip-corner relative">
          <div className="absolute inset-0 bg-grid-pattern opacity-5 pointer-events-none"></div>
          
          <div className="bg-delta-bg/50 p-6 border-b border-delta-border flex justify-between items-end">
             <div>
                <h3 className="text-2xl font-black text-white uppercase">{selectedCategory}</h3>
                <p className="text-delta-cyan text-xs font-mono mt-1">
                    RECORDS FOUND: {filteredVerbs.length}
                </p>
             </div>
             <div className="text-delta-muted text-4xl opacity-20">📂</div>
          </div>
          
          <div className="overflow-auto flex-grow p-0">
            <table className="w-full text-left text-sm font-mono">
              <thead className="bg-delta-bg sticky top-0 z-10 border-b border-delta-border">
                <tr>
                  <th className="px-6 py-4 text-delta-muted uppercase tracking-wider">Base</th>
                  <th className="px-6 py-4 text-delta-muted uppercase tracking-wider">Past</th>
                  <th className="px-6 py-4 text-delta-muted uppercase tracking-wider">Participle</th>
                  {selectedCategory === 'All Verbs (A-Z)' && (
                     <th className="px-6 py-4 text-delta-muted uppercase tracking-wider">Pattern</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-delta-border">
                {filteredVerbs.map((verb, idx) => (
                  <tr key={verb.base} className={`hover:bg-delta-cyan/10 transition-colors ${idx % 2 === 0 ? 'bg-delta-panel' : 'bg-delta-bg'}`}>
                    <td className="px-6 py-4 font-bold text-white text-lg">{verb.base}</td>
                    <td className="px-6 py-4 text-delta-text text-lg">{verb.past}</td>
                    <td className="px-6 py-4 text-delta-text text-lg">{verb.participle}</td>
                    {selectedCategory === 'All Verbs (A-Z)' && (
                        <td className="px-6 py-4 text-delta-muted text-xs uppercase">{verb.category}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudyGroups;