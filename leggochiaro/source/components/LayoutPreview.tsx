
import React, { useEffect, useState, useRef, memo } from 'react';
import { LessonData, AccessibilitySettings, ThemeType, LessonImage, DualContent } from '../types';
import { splitIntoSyllables } from '../services/syllableService';
import { ItalianSpeech } from '../services/italianSpeech';
import DOMPurify from 'dompurify';

declare global {
  interface Window {
    mermaid: {
      contentLoaded: () => void;
      run: (options?: { nodes?: NodeListOf<HTMLElement> | HTMLElement[]; querySelector?: string }) => Promise<void>;
      initialize: (config: any) => void;
    };
    speechSynthesisUtteranceHolder: SpeechSynthesisUtterance | null;
  }
}

interface LessonViewProps {
  data: LessonData;
  settings: AccessibilitySettings;
}

interface TooltipState {
  visible: boolean;
  x: number;
  y: number;
  term: string;
  def: string;
}

const SectionContent = memo(({ 
    htmlContent, 
    sectionKey, 
    settings 
}: { 
    htmlContent: string; 
    sectionKey: string; 
    settings: AccessibilitySettings 
}) => {
    const processedHtml = settings.syllableSplitting ? splitIntoSyllables(htmlContent) : htmlContent;
    
    return (
        <div 
            id={`section-content-${sectionKey}`} 
            className={`prose max-w-none 
                ${settings.theme === 'dark' ? 'prose-invert' : ''} 
                ${settings.theme === 'high-contrast' ? 'prose-p:text-yellow-300 prose-headings:text-yellow-400 prose-strong:text-yellow-400 prose-a:text-yellow-200 prose-li:text-yellow-300' : ''} 
                ${settings.theme === 'sepia' ? 'prose-headings:text-[#433422] prose-p:text-[#5b4636] prose-strong:text-[#433422] prose-li:text-[#5b4636]' : ''}
                prose-headings:font-bold prose-headings:tracking-tight prose-p:leading-relaxed prose-li:marker:text-indigo-400 prose-ul:list-disc prose-ul:pl-5 prose-strong:font-extrabold prose-strong:text-indigo-700
            `}
            dangerouslySetInnerHTML={{ __html: processedHtml }} 
        />
    );
}, (prevProps, nextProps) => {
    return (
        prevProps.htmlContent === nextProps.htmlContent &&
        prevProps.settings.theme === nextProps.settings.theme &&
        prevProps.settings.font === nextProps.settings.font &&
        prevProps.settings.fontSize === nextProps.settings.fontSize &&
        prevProps.settings.textMode === nextProps.settings.textMode &&
        prevProps.settings.syllableSplitting === nextProps.settings.syllableSplitting
    );
});

const LessonView: React.FC<LessonViewProps> = ({ data, settings }) => {
  const [playingSection, setPlayingSection] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const reader = useRef(new ItalianSpeech());
  const [speechError,setSpeechError] = useState('');
  useEffect(()=>()=>reader.current.stop(),[]);
  const playingSectionRef = useRef<string | null>(null); 
  const currentKaraokeContainerRef = useRef<{ element: HTMLElement, originalHTML: string } | null>(null);
  
  const [progress, setProgress] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [tooltip, setTooltip] = useState<TooltipState>({ visible: false, x: 0, y: 0, term: '', def: '' });
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Sincronizza lo stato globale per l'header e altri componenti
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('tts-state-change', { 
      detail: { playing: playingSection !== null, paused: isPaused } 
    }));
  }, [playingSection, isPaused]);

  const handlePause = () => {
    reader.current.pause();
    setIsPaused(true);
  };

  const resumeSpeaking = () => {
    reader.current.resume();
    setIsPaused(false);
  };

  useEffect(() => {
    const handleGlobalToggle = () => {
      if (playingSectionRef.current) {
        if (isPaused) {
            resumeSpeaking();
        } else {
            handlePause();
        }
      } else {
        const sections = Object.keys(data.sectionTitles).filter(k => k !== 'glossario' && k !== 'quiz');
        if (sections.length > 0) handleSpeak(sections[0]);
      }
    };
    
    const handleGlobalStop = () => stopSpeaking();
    
    window.addEventListener('toggle-manual-tts', handleGlobalToggle);
    window.addEventListener('stop-manual-tts', handleGlobalStop);
    return () => {
        window.removeEventListener('toggle-manual-tts', handleGlobalToggle);
        window.removeEventListener('stop-manual-tts', handleGlobalStop);
    };
  }, [data, isPaused]);

  useEffect(() => {
    let interval: number;
    if (settings.showTimer) {
        interval = window.setInterval(() => {
            setElapsedTime(prev => prev + 1);
        }, 1000);
    }
    return () => clearInterval(interval);
  }, [settings.showTimer]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const handleScroll = () => {
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        const scrollPosition = window.scrollY;
        const percentage = Math.floor((scrollPosition / totalHeight) * 100);
        setProgress(percentage > 100 ? 100 : percentage);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const processHtmlWithGlossary = (html: string) => {
    const root=document.createElement('template');
    root.innerHTML=DOMPurify.sanitize(html);
    if(!data.glossario?.length)return root.innerHTML;
    const terms=[...data.glossario].sort((a,b)=>b.term.length-a.term.length);
    const lookup=new Map(terms.map(entry=>[entry.term.toLocaleLowerCase('it'),entry]));
    const escaped=terms.map(entry=>entry.term.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&'));
    const regex=new RegExp('(?<![\\p{L}\\p{N}])('+escaped.join('|')+')(?![\\p{L}\\p{N}])','giu');
    const walker=document.createTreeWalker(root.content,NodeFilter.SHOW_TEXT);
    const nodes:Text[]=[];
    while(walker.nextNode()){
      const node=walker.currentNode as Text;
      if(!node.parentElement?.closest('a,code,pre,script,style'))nodes.push(node);
    }
    for(const node of nodes){
      regex.lastIndex=0;
      const matches=[...node.data.matchAll(regex)];
      if(!matches.length)continue;
      let index=0;
      const fragment=document.createDocumentFragment();
      for(const match of matches){
        const entry=lookup.get(match[0].toLocaleLowerCase('it'));
        if(!entry)continue;
        const offset=match.index!;
        fragment.append(document.createTextNode(node.data.slice(index,offset)));
        const mark=document.createElement('span');
        mark.className='glossary-term cursor-pointer border-b-2 border-dashed border-indigo-400 text-indigo-700 font-semibold';
        mark.dataset.term=entry.term;
        mark.dataset.def=entry.def;
        mark.tabIndex=0;
        mark.setAttribute('role','button');
        mark.textContent=match[0];
        fragment.append(mark);
        index=offset+match[0].length;
      }
      fragment.append(document.createTextNode(node.data.slice(index)));
      node.replaceWith(fragment);
    }
    return root.innerHTML;
  };

  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const glossaryTerm = target.closest('.glossary-term') as HTMLElement;

    if (glossaryTerm) {
       e.preventDefault(); 
       e.stopPropagation(); 

       const term = glossaryTerm.getAttribute('data-term');
       const def = glossaryTerm.getAttribute('data-def');
       
       if (term && def) {
          const rect = glossaryTerm.getBoundingClientRect();
          setTooltip({
              visible: true,
              x: rect.left + (rect.width / 2),
              y: rect.top, 
              term,
              def
          });
       }
    } else {
        if (tooltip.visible) setTooltip({ ...tooltip, visible: false });
    }
  };

  useEffect(() => {
    if (window.mermaid) {
      const fontSizePx = Math.max(16, Math.round(16 * settings.fontSize));
      let fontFamily = '"Atkinson Hyperlegible", sans-serif';
      if (settings.font === 'serif') fontFamily = '"Lora", serif';
      if (settings.font === 'dyslexic') fontFamily = '"Comic Sans MS", "Chalkboard SE", sans-serif';

      let themeName = 'default';
      let themeVariables = {
        fontSize: `${fontSizePx}px`,
        fontFamily: fontFamily,
        nodeBorder: '#000000',
        mainBkg: '#ffffff',
        lineColor: '#333333',
        textColor: '#000000'
      };

      if (settings.theme === 'dark') {
        themeName = 'dark';
        themeVariables = { ...themeVariables, mainBkg: '#1e293b', textColor: '#e2e8f0', lineColor: '#94a3b8', nodeBorder: '#475569' };
      } else if (settings.theme === 'sepia') {
        themeName = 'base';
        themeVariables = { ...themeVariables, mainBkg: '#fffbf0', textColor: '#5b4636', lineColor: '#8c6b5d', nodeBorder: '#e8dcc0' };
      } else if (settings.theme === 'high-contrast') {
        themeName = 'base';
        themeVariables = { ...themeVariables, mainBkg: '#000000', textColor: '#facc15', lineColor: '#facc15', nodeBorder: '#facc15' };
      }

      window.mermaid.initialize({
        startOnLoad: false,
        theme: themeName,
        themeVariables: themeVariables,
        securityLevel: 'strict',
        flowchart: { useMaxWidth: false, htmlLabels: true }
      });

      setTimeout(() => {
        const nodes = document.querySelectorAll('.mermaid');
        if (nodes.length > 0) {
            nodes.forEach(node => {
                node.removeAttribute('data-processed');
            });
            window.mermaid.run({ nodes: nodes as any, querySelector: '.mermaid' }).catch(e => console.error(e));
        }
      }, 50);
    }
  }, [data, settings.theme, settings.textMode, settings.fontSize, settings.font]);

  const getContent = (key: string): string | null => {
    const content = data.placeholders[key];
    if (!content) return null;
    
    let rawText = '';
    if (typeof content === 'string') {
        rawText = content;
    } else if (typeof content === 'object') {
        const text = settings.textMode === 'simplified' ? content.simplified : content.standard;
        rawText = text || content.standard || content.simplified || '';
    }
    
    return processHtmlWithGlossary(rawText);
  };

  const cleanupKaraoke = () => {
    if (currentKaraokeContainerRef.current) {
      currentKaraokeContainerRef.current.element.innerHTML = currentKaraokeContainerRef.current.originalHTML;
      currentKaraokeContainerRef.current = null;
    }
    window.speechSynthesisUtteranceHolder = null;
    document.querySelectorAll('.has-playing-element').forEach(el => el.classList.remove('has-playing-element'));
  };

  const stopSpeaking = () => {
    playingSectionRef.current = null;
    reader.current.stop();
    cleanupKaraoke();
    setPlayingSection(null);
    setIsPaused(false);
  };

  const wrapSentencesInDOM = (rootElement: HTMLElement) => {
     const walker = document.createTreeWalker(rootElement, NodeFilter.SHOW_TEXT);
     const textNodes: Node[] = [];
     while(walker.nextNode()) textNodes.push(walker.currentNode);

     const precision = settings.karaokePrecision;
     const splitRegex=precision==='clause'?/(?<=[.,!?;:\n])/u:/(?<=[.!?\n])/u;

     textNodes.forEach(node => {
         const text = node.nodeValue;
         if (!text || !text.trim()) return;
         
         const sentences = text.split(splitRegex).filter(Boolean);
         
         if (sentences && sentences.length > 0) {
             const fragment = document.createDocumentFragment();
             sentences.forEach(s => {
                 const span = document.createElement('span');
                 span.className = 'karaoke-sentence transition-colors duration-200 rounded px-0.5';
                 span.textContent = s;
                 fragment.appendChild(span);
             });
             node.parentNode?.replaceChild(fragment, node);
         } else {
             const span = document.createElement('span');
             span.className = 'karaoke-sentence transition-colors duration-200 rounded px-0.5';
             span.textContent = text;
             node.parentNode?.replaceChild(span, node);
         }
     });
  };

  const highlightGroup = (elements: HTMLElement[]) => {
      document.querySelectorAll('.karaoke-highlight').forEach((el: any) => {
          el.style.backgroundColor = ''; 
          el.style.color = ''; 
          el.style.outline = ''; 
          el.classList.remove('karaoke-highlight');
      });

      elements.forEach(el => {
          el.classList.add('karaoke-highlight');
          
          if (settings.highlightReading) {
            if (settings.theme === 'dark') { 
                el.style.backgroundColor = '#d97706'; 
                el.style.color = '#ffffff'; 
            }
            else if (settings.theme === 'high-contrast') { 
                el.style.backgroundColor = '#facc15'; 
                el.style.color = '#000000'; 
                el.style.outline = '3px solid red'; 
                el.style.fontWeight = 'bold'; 
            }
            else { 
                el.style.backgroundColor = '#fde047'; 
                el.style.color = '#000000'; 
            }
          }
      });
      
      if (elements.length > 0) {
          elements[0].scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
  };

  const handleSpeak = (sectionKey: string) => {
    if (playingSection === sectionKey) {
        if (isPaused) {
            resumeSpeaking();
        } else {
            handlePause();
        }
        return;
    }

    stopSpeaking();
    setSpeechError('');
    setPlayingSection(sectionKey);
    playingSectionRef.current = sectionKey;
    setIsPaused(false);

    setTimeout(() => {
       if (playingSectionRef.current !== sectionKey) return;
       const container = document.getElementById(`section-content-${sectionKey}`);
       const sectionEl = container?.closest('section');
       if (!container || !sectionEl) return;

       currentKaraokeContainerRef.current = { element: container, originalHTML: container.innerHTML };
       
       sectionEl.classList.add('has-playing-element');
       wrapSentencesInDOM(container);

       const precision = settings.karaokePrecision;
       
       let elementsToRead: HTMLElement[] = [];
       elementsToRead = Array.from(container.querySelectorAll('.karaoke-sentence'));

       const sentenceGroups: { elements: HTMLElement[], text: string }[] = [];
       let currentGroupElements: HTMLElement[] = [];
       let currentGroupText = "";

       const groupEndRegex = precision === 'clause' 
          ? /[.,!?;:\n](\s+|$)/ 
          : /[.!?\n](\s+|$)/;

       let lastParentElement: HTMLElement | null = null;

       elementsToRead.forEach(el => {
           const text = el.textContent || "";
           const currentParentElement = el.parentElement;

           // Se cambiamo genitore (es. da h1 a p), chiudiamo il gruppo precedente per forzare una pausa
           if (lastParentElement && lastParentElement !== currentParentElement && currentGroupElements.length > 0) {
               sentenceGroups.push({ elements: [...currentGroupElements], text: currentGroupText });
               currentGroupElements = [];
               currentGroupText = "";
           }

           currentGroupElements.push(el);
           currentGroupText += text;
           lastParentElement = currentParentElement;

           if (groupEndRegex.test(text)) {
               sentenceGroups.push({ elements: [...currentGroupElements], text: currentGroupText });
               currentGroupElements = [];
               currentGroupText = "";
           }
       });

       if (currentGroupElements.length > 0) {
           sentenceGroups.push({ elements: currentGroupElements, text: currentGroupText });
       }

       let currentIndex = 0;
       
       const speakNext = () => {
           if (playingSectionRef.current !== sectionKey) return;
           if (currentIndex >= sentenceGroups.length) { stopSpeaking(); return; }

           const group = sentenceGroups[currentIndex];
           const text = group.text.trim();
           if (!text) { currentIndex++; speakNext(); return; }

           highlightGroup(group.elements);

           // Se il testo non finisce con punteggiatura, aggiungiamo una virgola per forzare una sosta naturale del TTS
           let textToSpeak = text;
           if (!/[.,!?;:]$/.test(textToSpeak.trim())) {
               textToSpeak += ",";
           }

           reader.current.speak(textToSpeak.replaceAll('·',''),() => {
             if (playingSectionRef.current === sectionKey) { 
               currentIndex++; 
               speakNext(); 
             } 
           },message=>{
             stopSpeaking();
             setSpeechError(message);
           });
       };
       
       speakNext();
    }, 150);
  };

  const theme = ((type: ThemeType) => {
    switch (type) {
      case 'dark': return { bg: 'bg-slate-900', text: 'text-slate-100', cardBg: 'bg-slate-800', border: 'border-slate-700', iconBg: 'bg-slate-700' };
      case 'sepia': return { bg: 'bg-[#f4ecd8]', text: 'text-[#5b4636]', cardBg: 'bg-[#fffbf0]', border: 'border-[#e8dcc0]', iconBg: 'bg-[#e8dcc0]' };
      case 'high-contrast': return { bg: 'bg-black', text: 'text-yellow-400', cardBg: 'bg-black', border: 'border-yellow-400', iconBg: 'bg-yellow-900' };
      default: return { bg: 'bg-slate-50', text: 'text-slate-900', cardBg: 'bg-white', border: 'border-slate-200', iconBg: 'bg-slate-50' };
    }
  })(settings.theme);

  const containerStyle = {
    fontFamily: settings.font === 'dyslexic' ? '"Comic Sans MS", "Chalkboard SE", sans-serif' : 
                settings.font === 'serif' ? '"Lora", serif' : 
                '"Atkinson Hyperlegible", sans-serif',
    fontSize: `${settings.fontSize}rem`,
    lineHeight: settings.lineHeight,
    letterSpacing: `${settings.letterSpacing}em`,
    wordSpacing: `${settings.wordSpacing}em`
  };

  const renderImage = (imgData: any, key: string) => {
     if (!imgData) return null;
     return (
       <div key={key} className={`my-6 p-2 rounded-xl shadow-sm border overflow-hidden ${theme.cardBg} ${theme.border}`}>
         {imgData.inlineSvg ? (
           <img src={'data:image/svg+xml,'+encodeURIComponent(imgData.inlineSvg)} alt={imgData.caption||key} className="w-full h-auto max-h-[500px] object-contain rounded-lg bg-white" />
         ) : (
           <img src={imgData.src} alt={imgData.caption || key} className="w-full h-auto max-h-[500px] object-contain rounded-lg mx-auto bg-white" />
         )}
         {imgData.caption && (
           <p className={`text-center mt-2 italic ${settings.theme === 'high-contrast' ? 'text-yellow-200' : 'opacity-70'} line-clamp-2`} style={{ fontSize: '0.8em' }}>{imgData.caption}</p>
         )}
       </div>
     );
  };

  const renderMermaid = (key: string) => {
    const diagram = data.mermaid?.[key];
    if (!diagram) return null;
    const preview=data.diagramPreviews?.[key];
    if(!window.mermaid&&preview?.startsWith('data:image/svg+xml,')){
      return <figure className="my-8 rounded-lg border p-3 bg-white">
        <img src={preview} alt="Mappa concettuale" className="max-w-full h-auto mx-auto" />
        <figcaption className="text-center text-slate-600">Mappa concettuale</figcaption>
      </figure>;
    }
    const diagramKey = `${key}-${settings.theme}-${settings.textMode}-${settings.fontSize}-${settings.font}`;
    return (
      <div className="my-8 w-full overflow-x-auto bg-white rounded-lg p-2 border border-slate-200">
        <div className="mermaid text-center flex justify-center min-w-min" data-diagram-key={key} key={diagramKey}>{diagram}</div>
        <p className="text-center text-slate-400 mt-1" style={{ fontSize: '0.8em' }}>Mappa Concettuale</p>
      </div>
    );
  };

  const sectionsToShow = Object.keys(data.sectionTitles).filter(k => k !== 'glossario' && k !== 'quiz');
  const hasSimplified=(Object.values(data.placeholders) as (string|DualContent)[]).some(value=>typeof value==='object'&&value.simplified&&value.standard!==value.simplified);
  const heroImage = data.image?.['hero'];
  const schemaImages = data.image 
    ? (Object.entries(data.image) as [string, LessonImage][])
        .filter(([key]) => key !== 'hero')
        .map(([key, val]) => ({
          key,
          src: val.src,
          caption: val.caption,
          inlineSvg: val.inlineSvg
        }))
    : [];

  return (
    <div 
      style={containerStyle} 
      className={`${theme.text} pb-20 transition-colors duration-300 relative ${settings.readingWindow && playingSection ? 'reading-window-active' : ''}`}
      onClick={handleContainerClick}
      onKeyDown={event=>{
        const target=event.target as HTMLElement;
        if(target.classList.contains('glossary-term')&&(event.key==='Enter'||event.key===' ')){
          event.preventDefault();
          target.click();
        }
        if(event.key==='Escape')setTooltip(prev=>({...prev,visible:false}));
      }}
    >
      {speechError && <p role="alert" className="my-4 rounded-lg border border-red-500 p-3">{speechError}</p>}
      <div className="fixed top-16 left-0 w-full h-1.5 z-40 bg-slate-200/50">
        <div 
            className="h-full bg-indigo-500 transition-all duration-300 ease-out" 
            style={{ width: `${progress}%` }}
        ></div>
      </div>

      {settings.showTimer && (
        <div className="fixed top-20 right-4 z-40 bg-white/90 backdrop-blur border border-slate-200 rounded-lg px-3 py-1 shadow-sm font-mono text-sm font-bold text-indigo-600 animate-in fade-in">
            <i className="fa-regular fa-clock mr-2"></i>
            {formatTime(elapsedTime)}
        </div>
      )}

      {tooltip.visible && (
          <div 
            ref={tooltipRef}
            className="fixed z-[100] p-4 max-w-xs rounded-xl shadow-2xl animate-in fade-in zoom-in-95 duration-200 border border-indigo-100"
            style={{ 
                left: 0,
                top: 0,
                transform: `translate(${tooltip.x}px, ${tooltip.y - 10}px) translate(-50%, -100%)`, 
                backgroundColor: settings.theme === 'dark' ? '#1e293b' : settings.theme === 'high-contrast' ? '#000000' : '#ffffff',
                color: settings.theme === 'high-contrast' ? '#facc15' : settings.theme === 'dark' ? '#ffffff' : '#1e293b',
                borderColor: settings.theme === 'high-contrast' ? '#facc15' : 'transparent'
            }}
          >
              <div className="font-bold mb-1 text-lg border-b border-opacity-20 pb-1 border-current">{tooltip.term}</div>
              <div className="text-sm leading-relaxed opacity-90">{tooltip.def}</div>
              <div className="absolute bottom-[-8px] left-1/2 -translate-x-1/2 w-4 h-4 transform rotate-45" style={{ backgroundColor: settings.theme === 'dark' ? '#1e293b' : settings.theme === 'high-contrast' ? '#000000' : '#ffffff' }}></div>
          </div>
      )}

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1">
            <div className="text-center py-10 px-4">
                {settings.textMode === 'simplified' && hasSimplified && (
                <div className="inline-block mb-4 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200" style={{ fontSize: '0.9em' }}>
                    <i className="fa-solid fa-child-reaching mr-2"></i> Versione Semplificata
                </div>
                )}
                <h1 className="font-extrabold tracking-tight mb-3 leading-tight" style={{ fontSize: '2.5em' }}>{data.title}</h1>
                {data.subtitle && <p className="opacity-80 font-light" style={{ fontSize: '1.25em' }}>{data.subtitle}</p>}
            </div>

            {heroImage && renderImage(heroImage, 'hero')}
            {schemaImages.map(img => renderImage(img, img.key))}

            <div className="space-y-12 mt-8 px-4 md:px-0 section-content-container">
                {sectionsToShow.map((sectionKey) => {
                const isThisSectionPlaying = playingSection === sectionKey;
                const hasContent = !!getContent(sectionKey);
                
                return (
                    <section 
                    key={sectionKey} 
                    className={`rounded-2xl shadow-sm border overflow-hidden transition-all duration-300 isolate relative z-0 ${theme.cardBg} ${theme.border} ${isThisSectionPlaying ? 'ring-4 ring-indigo-400 scale-[1.01] transform' : ''}`}
                    >
                    <div className={`border-b p-4 flex items-center justify-between ${theme.border} ${theme.bg}`}>
                        <div className="flex items-center gap-3">
                        {data.sectionIcons[sectionKey] && (
                            <div className={`rounded-full border flex items-center justify-center shadow-sm ${theme.iconBg} ${theme.border}`} style={{ width: '2.5em', height: '2.5em', minWidth: '2.5em' }}>
                            <i className={`${data.sectionIcons[sectionKey]}`} style={{ fontSize: '1.2em' }}></i>
                            </div>
                        )}
                        <h2 className="font-bold opacity-90 leading-tight" style={{ fontSize: '1.5em' }}>{data.sectionTitles[sectionKey] || sectionKey}</h2>
                        </div>
                        
                        {hasContent && (
                        <div className="flex items-center gap-2">
                            {isThisSectionPlaying && (
                                <button 
                                    onClick={(e) => { e.stopPropagation(); isPaused ? resumeSpeaking() : handlePause(); }}
                                    className={`flex items-center justify-center w-8 h-8 rounded-full font-bold transition-all shadow-sm ${isPaused ? 'bg-emerald-500 text-white animate-pulse scale-110' : 'bg-amber-500 text-white'}`}
                                    title={isPaused ? "Riprendi" : "Pausa"}
                                >
                                    <i className={`fa-solid ${isPaused ? 'fa-play' : 'fa-pause'}`}></i>
                                </button>
                            )}
                            <button 
                                onClick={(e) => { e.stopPropagation(); isThisSectionPlaying ? stopSpeaking() : handleSpeak(sectionKey); }}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-full font-bold transition-colors ${isThisSectionPlaying ? 'bg-red-500 text-white' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'}`}
                                style={{ fontSize: '0.85em' }}
                            >
                                <i className={`fa-solid ${isThisSectionPlaying ? 'fa-stop' : 'fa-volume-high'}`}></i>
                                <span className="hidden sm:inline">{isThisSectionPlaying ? 'Stop' : 'Ascolta'}</span>
                            </button>
                        </div>
                        )}
                    </div>
                    
                    <div className="p-6 md:p-8">
                        <SectionContent 
                            htmlContent={getContent(sectionKey) || ''} 
                            sectionKey={sectionKey}
                            settings={settings}
                        />
                        {renderMermaid(sectionKey)}
                        {data.image?.[sectionKey] && renderImage(data.image[sectionKey], sectionKey)}
                    </div>
                    </section>
                );
                })}
            </div>
        </div>

        {data.glossario && data.glossario.length > 0 && (
             <div className="lg:w-80 shrink-0">
                 <div className={`sticky top-24 rounded-2xl p-6 shadow-lg border ${theme.cardBg} ${theme.border}`}>
                     <div className="flex items-center gap-2 mb-4 text-indigo-500 font-bold border-b border-opacity-10 border-current pb-2">
                         <i className="fa-solid fa-tags"></i>
                         <h3 className="uppercase tracking-wide text-sm">Concetti Chiave</h3>
                     </div>
                     <ul className="space-y-3">
                         {data.glossario.map((g, idx) => (
                             <li key={idx} className="group">
                                 <details className="cursor-pointer">
                                     <summary className="font-bold hover:text-indigo-500 transition-colors list-none flex justify-between items-center">
                                         <span>{g.term}</span>
                                         <i className="fa-solid fa-chevron-down text-xs opacity-50 group-open:rotate-180 transition-transform"></i>
                                     </summary>
                                     <p className="mt-2 text-sm opacity-80 pl-2 border-l-2 border-indigo-200 leading-relaxed">
                                         {g.def}
                                     </p>
                                 </details>
                             </li>
                         ))}
                     </ul>
                 </div>
             </div>
        )}
      </div>
    </div>
  );
};

export default LessonView;
