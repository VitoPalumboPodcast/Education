
import React from 'react';

interface GuideModalProps {
  onClose: () => void;
}

const GuideModal: React.FC<GuideModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 border border-slate-200">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 text-white w-10 h-10 rounded-lg flex items-center justify-center text-lg shadow-sm">
                <i className="fa-solid fa-graduation-cap"></i>
            </div>
            <div>
                <h2 className="text-xl font-bold text-slate-800">Guida Docente LeggoChiaro</h2>
                <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Inclusione & Universal Design for Learning</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-500 transition-colors">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-8 text-slate-700 leading-relaxed">
          
          {/* Sezione 1: Cos'è */}
          <section>
            <h3 className="text-lg font-bold text-indigo-700 mb-3 flex items-center gap-2">
                <i className="fa-solid fa-eye"></i> Focus sulla Leggibilità
            </h3>
            <p className="mb-3">
                <strong>LeggoChiaro</strong> è un visualizzatore di contenuti didattici che permette agli studenti di personalizzare l'esperienza di lettura in base alle proprie esigenze sensoriali e cognitive. Non è solo un player, ma un mediatore didattico.
            </p>
            <div className="grid md:grid-cols-3 gap-4 mt-4">
                <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100 text-sm">
                    <strong className="block text-indigo-700 mb-1"><i className="fa-solid fa-font"></i> Font e Spazi</strong>
                    Carattere ad alta leggibilità Atkinson Hyperlegible e alternativa distesa Comic Sans, con regolazione degli spazi.
                </div>
                <div className="bg-purple-50 p-3 rounded-lg border border-purple-100 text-sm">
                    <strong className="block text-purple-700 mb-1"><i className="fa-solid fa-highlighter"></i> Karaoke</strong>
                    Lettura italiana con evidenziazione per frase o clausola. Se manca una voce italiana del dispositivo, viene usata una voce sintetica integrata.
                </div>
                <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100 text-sm">
                    <strong className="block text-emerald-700 mb-1"><i className="fa-solid fa-wand-magic"></i> Semplificazione AI</strong>
                    Ogni lezione può essere switchata istantaneamente tra versione Standard e Semplificata (Easy-to-Read).
                </div>
            </div>
          </section>

          <hr className="border-slate-100" />

          {/* Sezione 2: Focus Pedagogico Karaoke */}
          <section>
            <h3 className="text-lg font-bold text-indigo-700 mb-3 flex items-center gap-2">
                <i className="fa-solid fa-headphones"></i> Scegliere la precisione del Karaoke
            </h3>
            <p className="text-sm mb-4">
                L'evidenziazione gialla può aiutare a seguire il testo. Puoi scegliere il gruppo letto.
            </p>
            <div className="space-y-3">
                <div className="flex gap-3 items-start">
                    <div className="shrink-0 w-6 h-6 rounded bg-slate-100 flex items-center justify-center text-[10px] font-bold">FRASI</div>
                    <p className="text-sm"><strong>Standard:</strong> Ottimo per studenti che hanno bisogno di supporto nel ritmo della lettura senza troppe distrazioni visive.</p>
                </div>
                <div className="flex gap-3 items-start">
                    <div className="shrink-0 w-6 h-6 rounded bg-slate-100 flex items-center justify-center text-[10px] font-bold">VIRGOLE</div>
                    <p className="text-sm"><strong>Intermedio:</strong> Aiuta a segmentare le frasi lunghe, facilitando la comprensione della struttura sintattica.</p>
                </div>
            </div>
          </section>

          <hr className="border-slate-100" />

          {/* Sezione 3: Creazione e IA */}
          <section>
            <h3 className="text-lg font-bold text-indigo-700 mb-3 flex items-center gap-2">
                <i className="fa-solid fa-wand-magic-sparkles"></i> Creazione con AI
            </h3>
            <div className="flex gap-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">AI</div>
                <div>
                    <h4 className="font-bold text-slate-800 text-sm">Automazione Completa</h4>
                    <p className="text-xs mt-1">
                        Utilizzando il generatore integrato, l'IA non si limita a scrivere il testo, ma popola il <strong>Glossario Interattivo</strong> e i <strong>Quiz</strong>. Suggerimento: Seleziona il profilo dello studente (DSA, ADHD, etc.) prima di generare per ottenere un testo già calibrato.
                    </p>
                </div>
            </div>
          </section>

          <hr className="border-slate-100" />

          {/* Sezione 4: Glossario */}
          <section>
            <h3 className="text-lg font-bold text-indigo-700 mb-3 flex items-center gap-2">
                <i className="fa-solid fa-tag"></i> Concetti Chiave Interattivi
            </h3>
            <p className="text-sm">
                Le parole sottolineate nel testo aprono un <strong>tooltip istantaneo</strong> con la definizione. Questo riduce il carico cognitivo, evitando che lo studente debba cambiare pagina o cercare altrove termini difficili.
            </p>
          </section>

        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-100 bg-slate-50 flex justify-end">
            <button onClick={onClose} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition-colors shadow-sm">
                Inizia la Lezione
            </button>
        </div>
      </div>
    </div>
  );
};

export default GuideModal;
