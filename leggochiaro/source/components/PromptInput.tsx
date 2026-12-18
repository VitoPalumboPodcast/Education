
import React, { useRef, useState, useEffect } from 'react';
import { getSystemPrompt, generateLessonAI } from '../services/geminiService';
import { STUDENT_PROFILES } from '../services/profiles';
import { StudentProfileType, LessonData } from '../types';
import * as mammoth from 'mammoth';
import * as pdfjs from 'pdfjs-dist';

// Configurazione worker PDF.js usando unpkg con estensione .mjs (richiesta da v5+)
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface ControlsProps {
  onImport: (data: any) => void;
  onSaveJSON: () => void;
  onDownloadTemplate: () => void;
  onDownloadExample: () => void;
  onExportHTML: () => void;
  onProfileSelect: (profile: StudentProfileType) => void;
}

const Controls: React.FC<ControlsProps> = ({ onImport, onSaveJSON, onDownloadTemplate, onDownloadExample, onExportHTML, onProfileSelect }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteContent, setPasteContent] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);
  
  // Stati per la generazione AI
  const [aiTopic, setAiTopic] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<StudentProfileType>('standard');
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiKey,setApiKey]=useState('');

  // Stato per inserimento manuale
  const [manualText, setManualText] = useState('');
  const editorRef = useRef<HTMLDivElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();

    if (fileName.endsWith('.json')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const json = JSON.parse(event.target?.result as string);
          onImport(json);
          setIsOpen(false);
        } catch (error) {
          alert(error instanceof SyntaxError?"JSON non valido.":error instanceof Error?error.message:"Importazione non riuscita.");
        }
      };
      reader.readAsText(file);
    } else if (fileName.endsWith('.docx')) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        let html = result.value;
        if(!html.replace(/<[^>]*>/g,'').trim())throw new Error('Il documento Word non contiene testo leggibile.');
        
        // Aggiungiamo un \n prima di ogni chiusura di paragrafo per forzare la pausa nel TTS
        html = html.replace(/<\/p>/g, '\n</p>');
        
        const customLesson: LessonData = {
          title: file.name.replace('.docx', ''),
          subtitle: "Importato da DOCX",
          placeholders: {
            "intro": {
              "standard": html,
              "simplified": html
            }
          },
          sectionTitles: { "intro": "Contenuto" },
          sectionIcons: { "intro": "fa-solid fa-file-word" },
          image: {},
          mermaid: {},
          glossario: [],
          quiz: []
        };
        onImport(customLesson);
        setIsOpen(false);
      } catch (error) {
        console.error(error);
        alert(error instanceof Error?error.message:"Errore durante la conversione del file DOCX.");
      }
    } else if (fileName.endsWith('.pdf')) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
        let fullHtml = "";
        
        try{for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          
          let pageHtml = "";
          
          for (const item of textContent.items as any[]) {
            if(typeof item.str!=='string')continue;
            pageHtml += String(item.str).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]!));
            pageHtml += item.hasEOL?'\n<br/>':' ';
          }
          
          fullHtml += `<div class="pdf-page mb-8">${pageHtml}</div>`;
        }}finally{await pdf.destroy();}
        if(!fullHtml.replace(/<[^>]*>/g,'').trim())throw new Error('Il PDF non contiene testo estraibile. Usa una versione con OCR.');
        const customLesson: LessonData = {
          title: file.name.replace('.pdf', ''),
          subtitle: "Importato da PDF",
          placeholders: {
            "intro": {
              "standard": fullHtml,
              "simplified": fullHtml
            }
          },
          sectionTitles: { "intro": "Contenuto" },
          sectionIcons: { "intro": "fa-solid fa-file-pdf" },
          image: {},
          mermaid: {},
          glossario: [],
          quiz: []
        };
        onImport(customLesson);
        setIsOpen(false);
      } catch (error) {
        console.error(error);
        alert(error instanceof Error?error.message:"Errore durante la lettura del file PDF.");
      }
    } else {
      alert("Formato file non supportato. Usa .json, .pdf o .docx");
    }
    
    // Reset input per permettere di ricaricare lo stesso file
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePasteImport = () => {
    if (!pasteContent.trim()) return;
    try {
      const json = JSON.parse(pasteContent);
      onImport(json);
      setShowPasteModal(false);
      setPasteContent('');
      setIsOpen(false);
    } catch (error) {
      alert(error instanceof SyntaxError?"Il testo incollato non è un JSON valido.":error instanceof Error?error.message:"Importazione non riuscita.");
    }
  };

  const handleLoadManualText = () => {
    const content = editorRef.current?.innerHTML || manualText;
    if (!content || content === '<br>' || content.trim() === '') return;

    // Pulizia e normalizzazione degli accapo per il manuale
    let htmlContent = content;
    
    // Se è testo incollato come plain text (senza tag p/div), convertiamo i \n in <p> con \n finale
    if (!content.includes('<p>') && !content.includes('<div>') && !content.includes('<br>')) {
        htmlContent = content.split('\n').map(p => p.trim() ? `<p>${p}\n</p>` : '<br/>').join('');
    } else {
        // Se ha già HTML, aggiungiamo \n prima dei tag di chiusura blocco se mancano
        htmlContent = content.replace(/<\/p>/g, '\n</p>').replace(/<\/div>/g, '\n</div>').replace(/<br\s*\/?>/g, '\n<br/>');
    }

    const inferredTitle = editorRef.current?.innerText.split('\n')[0].substring(0, 50) || "Testo Personalizzato";

    const customLesson: LessonData = {
      title: inferredTitle,
      subtitle: "Inserimento manuale",
      placeholders: {
        "intro": {
          "standard": htmlContent,
          "simplified": htmlContent
        }
      },
      sectionTitles: {
        "intro": "Contenuto"
      },
      sectionIcons: {
        "intro": "fa-solid fa-file-lines"
      },
      image: {},
      mermaid: {},
      glossario: [],
      quiz: []
    };

    onImport(customLesson);
    setManualText('');
    if (editorRef.current) editorRef.current.innerHTML = '';
    setIsOpen(false);
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(getSystemPrompt());
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      alert("Impossibile copiare il prompt.");
    }
  };

  const handleGenerateAI = async () => {
    if (!aiTopic.trim()) {
      alert("Inserisci un argomento per la lezione.");
      return;
    }

    setIsGenerating(true);
    try {
      onProfileSelect(selectedProfile);
      const lessonData = await generateLessonAI(aiTopic, selectedProfile,apiKey);
      onImport(lessonData);
      setIsOpen(false);
      setAiTopic('');
    } catch (error) {
      console.error(error);
      alert("Generazione non riuscita. Controlla la chiave Gemini, la connessione e la disponibilità del servizio.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Opzioni"
        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-colors"
      >
        <i className="fa-solid fa-gear"></i>
        <span className="hidden md:inline">Opzioni</span>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)}></div>
          <div className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-2rem)] bg-white text-slate-900 rounded-xl shadow-xl border border-slate-200 z-20 py-2 overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
            
            <div className="overflow-y-auto">
              {/* SEZIONE AI GENERATOR */}
              <div className="px-4 py-2 border-b border-slate-100 bg-indigo-50/50">
                <p className="text-xs font-bold text-indigo-500 uppercase tracking-wider flex items-center gap-2">
                   <i className="fa-solid fa-wand-magic-sparkles"></i> AI Generator
                </p>
              </div>
              
              <div className="p-4 space-y-3">
                <label className="block text-xs font-bold text-slate-500 uppercase">Profilo Studente</label>
                <select 
                  value={selectedProfile}
                  onChange={(e) => setSelectedProfile(e.target.value as StudentProfileType)}
                  className="w-full text-sm p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                  disabled={isGenerating}
                >
                  {Object.values(STUDENT_PROFILES).map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>

                <label className="block text-xs font-bold text-slate-500 uppercase pt-2">Argomento</label>
                <textarea
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Es. Il Ciclo dell'Acqua..."
                  className="w-full text-sm p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none h-16 bg-white"
                  disabled={isGenerating}
                />
                <label className="block text-xs font-bold text-slate-500 uppercase" htmlFor="gemini-key">Chiave Gemini personale (facoltativa)</label>
                <input id="gemini-key" type="password" autoComplete="off" value={apiKey} onChange={event=>setApiKey(event.target.value)} className="w-full text-sm p-2 border rounded-lg" placeholder="Necessaria solo per generare con IA" />
                <p className="text-xs text-slate-600">La chiave resta in memoria durante questa sessione. La generazione invia l'argomento a Gemini e può comportare costi.</p>
                <a className="text-xs text-indigo-700 underline" href="https://service-8-leggochiaro-552441125436.us-west1.run.app/" target="_blank" rel="noopener noreferrer">Apri il servizio AI Studio originale</a>
                
                <button 
                  onClick={handleGenerateAI}
                  disabled={isGenerating || !aiTopic.trim() || !apiKey.trim()}
                  className="w-full py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg font-bold text-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isGenerating ? (
                    <><i className="fa-solid fa-circle-notch fa-spin"></i> Generazione...</>
                  ) : (
                    <><i className="fa-solid fa-bolt"></i> Genera con AI</>
                  )}
                </button>
              </div>

              {/* SEZIONE INSERIMENTO MANUALE */}
              <div className="px-4 py-2 border-b border-slate-100 bg-emerald-50/50 border-t">
                <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-2">
                   <i className="fa-solid fa-pen-to-square"></i> Testo Manuale
                </p>
              </div>
              
              <div className="p-4 space-y-3">
                <label className="block text-xs font-bold text-slate-500 uppercase">Incolla qui il tuo testo (mantiene formattazione)</label>
                <div
                  ref={editorRef}
                  contentEditable
                  onInput={(e) => setManualText(e.currentTarget.innerText)}
                  placeholder="Scrivi o incolla il testo da leggere..."
                  className="w-full text-sm p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none h-32 bg-white overflow-y-auto prose prose-sm max-w-none"
                  style={{ minHeight: '8rem' }}
                />
                <button 
                  onClick={handleLoadManualText}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-sm shadow-md flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-file-import"></i> Visualizza Testo
                </button>
              </div>

              {/* SEZIONE GESTIONE FILE */}
              <div className="px-4 py-2 border-b border-slate-100 mt-1 border-t bg-slate-50">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Gestione File</p>
              </div>
              
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full text-left px-4 py-3 hover:bg-slate-50 text-slate-700 text-sm flex items-center gap-3 transition-colors"
              >
                <div className="flex gap-1">
                    <i className="fa-solid fa-file-import text-indigo-500"></i>
                    <i className="fa-solid fa-file-pdf text-red-400"></i>
                    <i className="fa-solid fa-file-word text-blue-500"></i>
                </div>
                <span>Carica JSON, PDF o DOCX</span>
              </button>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json,.pdf,.docx" className="hidden" />

              <button 
                onClick={() => { setShowPasteModal(true); setIsOpen(false); }}
                className="w-full text-left px-4 py-3 hover:bg-slate-50 text-slate-700 text-sm flex items-center gap-3 transition-colors"
              >
                <i className="fa-solid fa-paste text-indigo-400"></i> Incolla JSON
              </button>

              <button 
                onClick={onExportHTML}
                className="w-full text-left px-4 py-3 hover:bg-slate-50 text-slate-700 text-sm flex items-center gap-3 transition-colors border-t border-slate-50"
              >
                <i className="fa-solid fa-file-export text-orange-500"></i> Esporta come App (HTML)
              </button>
              <button onClick={onSaveJSON} className="w-full text-left px-4 py-3 hover:bg-slate-50 text-slate-700 text-sm flex items-center gap-3">
                <i className="fa-solid fa-floppy-disk text-indigo-500"></i> Salva JSON modificabile
              </button>

              <div className="px-4 py-2 border-b border-slate-100 mt-1 border-t">
                 <button 
                   onClick={onDownloadTemplate}
                   className="w-full text-left text-slate-400 hover:text-slate-600 text-[10px] uppercase font-bold"
                 >
                   Scarica Modello Vuoto
                 </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Modale Incolla JSON */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
           <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                 <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <i className="fa-solid fa-paste text-indigo-600"></i> Importa JSON
                 </h3>
                 <button onClick={() => setShowPasteModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-500">
                    <i className="fa-solid fa-xmark"></i>
                 </button>
              </div>
              <div className="p-4 flex-1 overflow-auto">
                 <textarea 
                    autoFocus
                    className="w-full h-80 p-4 border border-slate-200 rounded-xl font-mono text-xs focus:ring-2 focus:ring-indigo-500 outline-none bg-slate-50 text-slate-700"
                    placeholder='Incolla qui il JSON...'
                    value={pasteContent}
                    onChange={(e) => setPasteContent(e.target.value)}
                 ></textarea>
              </div>
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                 <button onClick={() => setShowPasteModal(false)} className="px-5 py-2 rounded-lg font-bold text-slate-600 hover:bg-slate-200">Annulla</button>
                 <button onClick={handlePasteImport} className="px-5 py-2 rounded-lg font-bold bg-indigo-600 text-white shadow-lg hover:bg-indigo-700">Importa</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default Controls;
