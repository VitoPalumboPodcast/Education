
import React, { useState } from 'react';
import { QuizQuestion, AccessibilitySettings } from '../types';

interface QuizViewProps {
  questions: QuizQuestion[];
  title: string;
  settings: AccessibilitySettings;
  icon?: string;
}

const QuizView: React.FC<QuizViewProps> = ({ questions, title, settings, icon }) => {
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);

  const handleSelect = (qIndex: number, optionIndex: number) => {
    if (showResults) return;
    setUserAnswers(prev => ({ ...prev, [qIndex]: optionIndex }));
  };

  const calculateScore = () => {
    let score = 0;
    questions.forEach((q: any, idx) => {
      if (userAnswers[idx] === q.answer) score++;
    });
    return score;
  };

  const resetQuiz = () => {
    setUserAnswers({});
    setShowResults(false);
  };

  if (!questions || questions.length === 0) return null;

  const theme = (() => {
    switch (settings.theme) {
      case 'dark': return { bg: 'bg-slate-800', text: 'text-slate-100', border: 'border-slate-700', header: 'bg-indigo-900', option: 'bg-slate-700 border-slate-600' };
      case 'sepia': return { bg: 'bg-[#fffbf0]', text: 'text-[#5b4636]', border: 'border-[#e8dcc0]', header: 'bg-[#8c6b5d]', option: 'bg-[#f4ecd8] border-[#e8dcc0]' };
      case 'high-contrast': return { bg: 'bg-black', text: 'text-yellow-400', border: 'border-yellow-400', header: 'bg-yellow-900', option: 'bg-black border-yellow-400' };
      default: return { bg: 'bg-white', text: 'text-slate-800', border: 'border-indigo-100', header: 'bg-indigo-600', option: 'bg-white border-slate-200' };
    }
  })();

  const containerStyle = {
    fontFamily: settings.font === 'dyslexic' ? '"Comic Sans MS", "Chalkboard SE", sans-serif' : 
                settings.font === 'serif' ? '"Lora", serif' : 
                '"Atkinson Hyperlegible", sans-serif',
    fontSize: `${settings.fontSize}rem`,
    lineHeight: settings.lineHeight,
    letterSpacing: `${settings.letterSpacing}em`,
    wordSpacing: `${settings.wordSpacing}em`
  };

  return (
    <div className="max-w-4xl mx-auto mt-16 px-4 md:px-0 mb-20 relative z-50 isolate" style={containerStyle}>
      <div className={`${theme.bg} rounded-2xl shadow-xl border ${theme.border} overflow-hidden relative`}>
        <div className={`${theme.header} p-6 text-white flex items-center justify-between relative z-10`}>
          <div className="flex items-center gap-3">
             <i className={`${icon || 'fa-solid fa-question-circle'} text-2xl`}></i>
             <h2 className="text-2xl font-bold" style={{ fontSize: '1.2em' }}>{title}</h2>
          </div>
          {showResults && (
            <div className="bg-white/20 px-4 py-1 rounded-full text-sm font-medium">
              Punteggio: {calculateScore()} / {questions.length}
            </div>
          )}
        </div>

        <div className={`p-6 md:p-8 space-y-8 ${theme.bg} relative z-0`}>
          {questions.map((q: any, idx) => {
            const isAnswered = userAnswers[idx] !== undefined;
            
            return (
              <div key={idx} className={`border-b ${theme.border} last:border-0 pb-6 last:pb-0`}>
                <h3 className={`text-lg font-semibold ${theme.text} mb-4 flex gap-2`} style={{ fontSize: '1.1em' }}>
                  <span className="text-indigo-500 font-bold">#{idx + 1}.</span> {q.question}
                </h3>
                
                <div className="space-y-2 pl-4">
                  {q.options && Array.isArray(q.options) && q.options.map((opt: any, optIdx: number) => {
                    const optionText = typeof opt === 'object' && opt !== null && opt.text 
                        ? opt.text 
                        : String(opt);

                    let optionClass = `w-full text-left p-3 rounded-lg border transition-all flex justify-between items-center ${theme.text} `;
                    
                    if (showResults) {
                      if (optIdx === q.answer) {
                        optionClass += "bg-emerald-50 border-emerald-500 text-emerald-800 font-medium";
                        if (settings.theme === 'high-contrast') optionClass = "w-full text-left p-3 rounded-lg border-4 border-emerald-400 bg-black text-emerald-400 font-bold flex justify-between items-center";
                      } else if (userAnswers[idx] === optIdx && optIdx !== q.answer) {
                        optionClass += "bg-red-50 border-red-500 text-red-800 opacity-70";
                        if (settings.theme === 'high-contrast') optionClass = "w-full text-left p-3 rounded-lg border-4 border-red-500 bg-black text-red-500 opacity-70 flex justify-between items-center";
                      } else {
                        optionClass += "bg-slate-50 border-transparent opacity-50";
                        if (settings.theme === 'high-contrast') optionClass += " bg-black border-slate-800";
                      }
                    } else {
                      if (userAnswers[idx] === optIdx) {
                        optionClass += "bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm ring-1 ring-indigo-200";
                        if (settings.theme === 'high-contrast') optionClass = "w-full text-left p-3 rounded-lg border-4 border-yellow-400 bg-yellow-900 text-yellow-400 shadow-sm flex justify-between items-center";
                      } else {
                        optionClass += `${theme.option} hover:border-indigo-300 hover:bg-slate-50`;
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        onClick={() => handleSelect(idx, optIdx)}
                        disabled={showResults}
                        aria-pressed={userAnswers[idx]===optIdx}
                        className={optionClass}
                        style={{ fontSize: '0.95em' }}
                      >
                        <span>{optionText}</span>
                        {showResults && optIdx === q.answer && <i className="fa-solid fa-check text-emerald-600"></i>}
                        {showResults && userAnswers[idx] === optIdx && optIdx !== q.answer && <i className="fa-solid fa-xmark text-red-500"></i>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-center gap-4 relative z-10">
          {!showResults ? (
            <button
              onClick={() => setShowResults(true)}
              disabled={Object.keys(userAnswers).length < questions.length}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white px-8 py-3 rounded-lg font-bold shadow-md transition-all transform hover:-translate-y-0.5"
            >
              Controlla Risposte
            </button>
          ) : (
            <button
              onClick={resetQuiz}
              className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-6 py-2 rounded-lg font-medium transition-colors"
            >
              Riprova
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizView;
