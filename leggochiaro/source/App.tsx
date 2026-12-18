
import React, { useState, useEffect } from 'react';
import Controls from './components/PromptInput';
import LessonView from './components/LayoutPreview';
import QuizView from './components/CodeViewer';
import AccessibilityPanel from './components/AccessibilityPanel';
import GuideModal from './components/GuideModal';
import { LessonData, AccessibilitySettings, ContentWidth, StudentProfileType } from './types';
import { getExampleJSON, getTemplateJSON, downloadJSON } from './services/geminiService';
import { generateStandaloneHTML } from './services/exportService';
import { getProfileSettings } from './services/profiles';
import {normalizeLesson} from './services/lessonImport';

const DEFAULT_SETTINGS: AccessibilitySettings = {
  theme: 'light',
  font: 'sans',
  fontSize: 1,
  lineHeight: 1.5,
  letterSpacing: 0,
  wordSpacing: 0,
  highlightReading: true,
  readingWindow: false,
  karaokePrecision: 'clause',
  contentWidth: 'wide',
  textMode: 'standard',
  studentProfile: 'standard',
  showTimer: false,
  syllableSplitting: false
};

const App: React.FC = () => {
  const [data, setData] = useState<LessonData | null>(null);
  const [revision,setRevision]=useState(0);
  const [exporting,setExporting]=useState(false);
  const [settings, setSettings] = useState<AccessibilitySettings>(()=>{
    try{return {...DEFAULT_SETTINGS,...JSON.parse(document.getElementById('leggo-settings')?.textContent||'{}')};}
    catch{return DEFAULT_SETTINGS;}
  });
  const [showAccessibility, setShowAccessibility] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const embedded=document.getElementById('leggo-lesson')?.textContent;
    try{setData(normalizeLesson(embedded?JSON.parse(embedded):getExampleJSON()));}
    catch{setData(getExampleJSON());}

    const handleTTSState = (e: any) => {
      setIsPlaying(e.detail.playing);
      setIsPaused(e.detail.paused);
    };
    window.addEventListener('tts-state-change', handleTTSState);
    return () => window.removeEventListener('tts-state-change', handleTTSState);
  }, []);

  const handleImport = (newData: any) => {
    const normalized=normalizeLesson(newData);
    window.dispatchEvent(new CustomEvent('stop-manual-tts'));
    setData(normalized);
    setRevision(value=>value+1);
    setIsPlaying(false);
    setIsPaused(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleManualTTS = () => {
    window.dispatchEvent(new CustomEvent('toggle-manual-tts'));
  };

  const handleStopManualTTS = () => {
    window.dispatchEvent(new CustomEvent('stop-manual-tts'));
  };

  const handleDownloadTemplate = () => {
    downloadJSON(getTemplateJSON(), 'modello-import.json');
  };

  const handleDownloadExample = () => {
    downloadJSON(getExampleJSON(), 'esempio-lezione.json');
  };

  const handleExportHTML = async () => {
    if (!data||exporting) return;
    setExporting(true);
    try{
    const htmlContent = await generateStandaloneHTML(data,settings);
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_leggochiaro.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(error){alert(error instanceof Error?error.message:'Esportazione non riuscita.');}
    finally{setExporting(false);}
  };

  const updateSettings=(next:AccessibilitySettings)=>{
    window.dispatchEvent(new CustomEvent('stop-manual-tts'));
    setSettings(next);
  };

  const handleProfileSelect = (profile: StudentProfileType) => {
    window.dispatchEvent(new CustomEvent('stop-manual-tts'));
    const preset = getProfileSettings(profile, DEFAULT_SETTINGS);
    setSettings({
      ...DEFAULT_SETTINGS,
      ...preset,
      studentProfile: profile
    });
  };

  useEffect(() => {
    const body = document.body;
    body.className = ''; 
    switch (settings.theme) {
      case 'dark': body.classList.add('bg-slate-900', 'text-slate-100'); break;
      case 'sepia': body.classList.add('bg-[#f4ecd8]', 'text-[#5b4636]'); break;
      case 'high-contrast': body.classList.add('bg-black', 'text-yellow-400'); break;
      default: body.classList.add('bg-slate-50', 'text-slate-900');
    }
  }, [settings.theme]);

  const getWidthClass = (width: ContentWidth) => {
    switch (width) {
      case 'narrow': return 'max-w-2xl';
      case 'normal': return 'max-w-4xl';
      case 'wide': return 'max-w-6xl';
      case 'full': return 'max-w-[95%]';
      default: return 'max-w-6xl';
    }
  };

  const widthClass = getWidthClass(settings.contentWidth);
  const isManualMode = data?.subtitle === "Inserimento manuale";

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300`}>
      <header className={`sticky top-0 z-30 backdrop-blur-md border-b transition-colors
        ${settings.theme === 'dark' ? 'bg-slate-900/80 border-slate-700' : 
          settings.theme === 'high-contrast' ? 'bg-black border-yellow-400' : 
          settings.theme === 'sepia' ? 'bg-[#f4ecd8]/90 border-[#e8dcc0]' : 
          'bg-white/80 border-slate-200'}`}
      >
        <div className={`${widthClass} mx-auto px-4 h-16 flex items-center justify-between transition-all duration-500`}>
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white
              ${settings.theme === 'high-contrast' ? 'bg-yellow-600' : 'bg-indigo-600'}`}
            >
              <i className="fa-solid fa-book-open-reader"></i>
            </div>
            <h1 className="text-lg font-bold tracking-tight hidden sm:block">LeggoChiaro</h1>
            <h1 className="text-lg font-bold tracking-tight sm:hidden">LeggoChiaro</h1>
            
            <button 
              onClick={() => setShowGuide(true)}
              className="ml-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2 py-1 rounded-md text-xs font-bold transition-colors flex items-center gap-1 border border-indigo-200"
              title="Guida per il docente"
            >
              <i className="fa-solid fa-circle-info"></i> Guida
            </button>
          </div>
          
          <div className="flex items-center gap-2">
            {isManualMode ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleToggleManualTTS}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all shadow-md transform active:scale-95
                    ${isPlaying 
                        ? (isPaused ? 'bg-emerald-500 text-white animate-pulse' : 'bg-amber-500 text-white') 
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'}
                  `}
                  title={isPaused ? "Riprendi" : isPlaying ? "Pausa" : "Avvia Lettura"}
                >
                  <i className={`fa-solid ${!isPlaying ? 'fa-play' : (isPaused ? 'fa-play' : 'fa-pause')}`}></i>
                  <span>{!isPlaying ? 'Avvia' : (isPaused ? 'Riprendi' : 'Pausa')}</span>
                </button>
                {isPlaying && (
                    <button
                        onClick={handleStopManualTTS}
                        className="flex items-center justify-center w-8 h-8 rounded-full bg-red-500 text-white shadow-md hover:bg-red-600 transition-colors"
                        title="Ferma Lettura"
                    >
                        <i className="fa-solid fa-stop"></i>
                    </button>
                )}
              </div>
            ) : (
              <button
                 onClick={() => updateSettings({...settings, textMode: settings.textMode === 'standard' ? 'simplified' : 'standard'})}
                 className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all
                   ${settings.textMode === 'standard' 
                      ? 'bg-emerald-500 text-white shadow-md hover:bg-emerald-600' 
                      : settings.theme === 'dark' ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}
                 `}
                 title={settings.textMode === 'standard' ? "Attiva versione semplificata" : "Torna alla versione standard"}
              >
                 <i className={`fa-solid ${settings.textMode === 'standard' ? 'fa-child-reaching' : 'fa-align-left'}`}></i>
                 <span>{settings.textMode === 'standard' ? 'Semplificato' : 'Standard'}</span>
              </button>
            )}

            <div className="h-6 w-px bg-current opacity-20 mx-2 hidden md:block"></div>

            <button 
              onClick={() => setShowAccessibility(!showAccessibility)}
              className={`p-2 rounded-lg transition-colors flex items-center gap-2 font-medium
                ${settings.theme === 'high-contrast' ? 'text-yellow-400 border border-yellow-400 hover:bg-yellow-900' : 'hover:bg-black/5'}`}
              title="Opzioni di Accessibilità"
            >
              <i className="fa-solid fa-universal-access text-xl"></i>
              <span className="hidden sm:inline text-sm">Leggibilità</span>
            </button>
            
            <div className="h-6 w-px bg-current opacity-20 mx-2"></div>

            <Controls 
              onImport={handleImport}
              onSaveJSON={()=>data&&downloadJSON(data,data.title+'.json')}
              onDownloadTemplate={handleDownloadTemplate}
              onDownloadExample={handleDownloadExample}
              onExportHTML={handleExportHTML}
              onProfileSelect={handleProfileSelect}
            />
          </div>
        </div>
      </header>

      {showAccessibility && (
        <AccessibilityPanel 
          settings={settings} 
          onUpdate={updateSettings}
          onProfileSelect={handleProfileSelect}
          onClose={() => setShowAccessibility(false)} 
        />
      )}

      {showGuide && (
        <GuideModal onClose={() => setShowGuide(false)} />
      )}

      <main className={`flex-1 w-full ${widthClass} mx-auto p-4 md:p-6 relative transition-all duration-500`}>
        {data ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <LessonView key={revision} data={data} settings={settings} />
            {data.quiz && data.quiz.length > 0 && (
              <QuizView key={revision}
                questions={data.quiz} 
                title={data.sectionTitles['quiz'] || 'Quiz'}
                settings={settings}
                icon={data.sectionIcons['quiz']}
              />
            )}
            <div className="text-center opacity-50 text-sm py-12 border-t border-current mt-12">
              <p>Fine della lezione: "{data.title}"</p>
            </div>
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="animate-spin w-8 h-8 border-4 border-current border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="opacity-70">Caricamento contenuti...</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
