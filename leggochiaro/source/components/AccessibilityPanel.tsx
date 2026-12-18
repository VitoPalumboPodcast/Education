
import React from 'react';
import { AccessibilitySettings, ThemeType, FontType, ContentWidth, TextMode, KaraokePrecision, StudentProfileType } from '../types';
import {STUDENT_PROFILES} from '../services/profiles';

interface AccessibilityPanelProps {
  settings: AccessibilitySettings;
  onUpdate: (newSettings: AccessibilitySettings) => void;
  onClose: () => void;
  onProfileSelect: (profile:StudentProfileType)=>void;
}

const AccessibilityPanel: React.FC<AccessibilityPanelProps> = ({ settings, onUpdate, onClose,onProfileSelect }) => {
  
  const update = (key: keyof AccessibilitySettings, value: any) => {
    onUpdate({ ...settings, [key]: value });
  };

  const widthOptions: ContentWidth[] = ['narrow', 'normal', 'wide', 'full'];
  const currentWidthIndex = widthOptions.indexOf(settings.contentWidth);

  return (
    <div className="fixed inset-y-0 right-0 w-[600px] max-w-full bg-white text-slate-900 border-l border-slate-200 shadow-2xl z-50 overflow-y-auto transform transition-transform animate-in slide-in-from-right duration-300" role="dialog" aria-label="Impostazioni leggibilità">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 sticky top-0 z-10">
        <h2 className="font-bold text-slate-800 flex items-center gap-2">
          <i className="fa-solid fa-universal-access text-indigo-600"></i>
          Impostazioni Leggibilità
        </h2>
        <button onClick={onClose} aria-label="Chiudi impostazioni leggibilità" className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
          <i className="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
        <div className="sm:col-span-2">
          <label htmlFor="reading-profile" className="block text-xs font-bold text-slate-600 mb-2">Profilo di lettura</label>
          <select id="reading-profile" value={settings.studentProfile} onChange={event=>onProfileSelect(event.target.value as StudentProfileType)} className="w-full border rounded-lg p-2">
            {Object.values(STUDENT_PROFILES).map(profile=><option key={profile.id} value={profile.id}>{profile.label}</option>)}
          </select>
          <p className="text-sm text-slate-600 mt-2">Modifica le preferenze di lettura. Puoi regolare liberamente ogni impostazione.</p>
        </div>
        
        {/* COLONNA SINISTRA: STRUTTURA E STILE */}
        <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Tema Colore</label>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => update('theme', 'light')}
                  className={`p-2.5 rounded border text-sm font-medium flex items-center justify-center gap-2 ${settings.theme === 'light' ? 'ring-2 ring-indigo-500 border-indigo-500' : 'border-slate-200 hover:bg-slate-50'}`}
                >
                   Chiaro
                </button>
                <button 
                  onClick={() => update('theme', 'sepia')}
                  className={`p-2.5 rounded border text-sm font-medium flex items-center justify-center gap-2 bg-[#f4ecd8] text-[#5b4636] ${settings.theme === 'sepia' ? 'ring-2 ring-[#5b4636] border-[#5b4636]' : 'border-slate-200'}`}
                >
                   Seppia
                </button>
                <button 
                  onClick={() => update('theme', 'dark')}
                  className={`p-2.5 rounded border text-sm font-medium flex items-center justify-center gap-2 bg-slate-900 text-slate-100 ${settings.theme === 'dark' ? 'ring-2 ring-indigo-400 border-indigo-400' : 'border-slate-700'}`}
                >
                   Scuro
                </button>
                <button 
                  onClick={() => update('theme', 'high-contrast')}
                  className={`p-2.5 rounded border text-sm font-medium flex items-center justify-center gap-2 bg-black text-yellow-400 ${settings.theme === 'high-contrast' ? 'ring-2 ring-yellow-400 border-yellow-400' : 'border-black'}`}
                >
                   Alto C.
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Carattere</label>
              <div className="space-y-2">
                <button 
                  onClick={() => update('font', 'sans')}
                  className={`w-full p-2.5 rounded border text-left text-sm flex items-center justify-between ${settings.font === 'sans' ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'border-slate-200 text-slate-700'}`}
                  style={{ fontFamily: '"Atkinson Hyperlegible", sans-serif' }}
                >
                  <span>Alta Leggibilità</span>
                  {settings.font === 'sans' && <i className="fa-solid fa-check"></i>}
                </button>
                <button 
                  onClick={() => update('font', 'dyslexic')}
                  className={`w-full p-2.5 rounded border text-left text-sm flex items-center justify-between ${settings.font === 'dyslexic' ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'border-slate-200 text-slate-700'}`}
                  style={{ fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif' }}
                >
                  <span>Carattere disteso</span>
                  {settings.font === 'dyslexic' && <i className="fa-solid fa-check"></i>}
                </button>
              </div>
            </div>

            <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex justify-between">
                <span>Larghezza Area</span>
                <span className="text-indigo-600 text-[10px]">
                    {settings.contentWidth === 'narrow' ? 'Compatta' : 
                    settings.contentWidth === 'normal' ? 'Media' : 
                    settings.contentWidth === 'wide' ? 'Ampia' : 'Full'}
                </span>
                </label>
                <input 
                type="range" 
                min="0" 
                max="3" 
                step="1"
                value={currentWidthIndex}
                onChange={(e) => update('contentWidth', widthOptions[parseInt(e.target.value)])}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
            </div>
        </div>

        {/* COLONNA DESTRA: ASSISTENZA ALLA LETTURA */}
        <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Semplificazione</label>
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => update('textMode', 'standard')}
                  className={`flex-1 py-1.5 px-2 rounded text-[10px] font-bold transition-all ${
                    settings.textMode === 'standard' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  STANDARD
                </button>
                <button
                  onClick={() => update('textMode', 'simplified')}
                  className={`flex-1 py-1.5 px-2 rounded text-[10px] font-bold transition-all ${
                    settings.textMode === 'simplified' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  SEMPLIFICATO
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-sm font-bold text-slate-600">
                  <i className="fa-solid fa-highlighter mr-2 opacity-50"></i> Karaoke Giallo
                </span>
                <input 
                    type="checkbox" 
                    checked={settings.highlightReading}
                    onChange={(e) => update('highlightReading', e.target.checked)}
                    className="accent-indigo-600 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-sm font-bold text-slate-600">
                  <i className="fa-solid fa-bullseye mr-2 opacity-50"></i> Finestra di Contesto
                </span>
                <input 
                    type="checkbox" 
                    checked={settings.readingWindow}
                    onChange={(e) => update('readingWindow', e.target.checked)}
                    className="accent-indigo-600 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-sm font-bold text-slate-600">
                  <i className="fa-solid fa-scissors mr-2 opacity-50"></i> Divisione indicativa in sillabe
                </span>
                <input 
                    type="checkbox" 
                    checked={settings.syllableSplitting}
                    onChange={(e) => update('syllableSplitting', e.target.checked)}
                    className="accent-indigo-600 w-4 h-4"
                />
              </label>
              
              {(settings.highlightReading || settings.readingWindow) && (
                <div className="pl-4 border-l-2 border-indigo-100 animate-in slide-in-from-top-2 duration-200">
                   <div className="flex bg-slate-50 p-1 rounded-lg border border-slate-100 flex-wrap gap-1">
                      <button 
                        onClick={() => update('karaokePrecision', 'sentence')}
                        className={`flex-1 min-w-[60px] py-1 px-1 rounded text-[9px] font-bold transition-all ${settings.karaokePrecision === 'sentence' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400'}`}
                      >
                        FRASI
                      </button>
                      <button 
                        onClick={() => update('karaokePrecision', 'clause')}
                        className={`flex-1 min-w-[60px] py-1 px-1 rounded text-[9px] font-bold transition-all ${settings.karaokePrecision === 'clause' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400'}`}
                      >
                        VIRGOLE
                      </button>
                   </div>
                </div>
              )}
            </div>

            <div className="pt-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex justify-between">
                    <span>Dimensione Testo</span>
                    <span className="text-indigo-600">{(settings.fontSize * 100).toFixed(0)}%</span>
                </label>
                <input 
                    type="range" min="0.8" max="4.0" step="0.1"
                    value={settings.fontSize}
                    onChange={(e) => update('fontSize', parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
            </div>
        </div>

        {/* SLIDERS IN BASSO (A PIENA LARGHEZZA) */}
        <div className="col-span-2 border-t border-slate-100 pt-6 grid grid-cols-3 gap-6">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 flex justify-between">
              <span>Interlinea</span>
              <span className="text-indigo-600">{settings.lineHeight.toFixed(1)}</span>
            </label>
            <input 
              type="range" min="1.0" max="3.5" step="0.1" value={settings.lineHeight}
              onChange={(e) => update('lineHeight', parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 flex justify-between">
              <span>Spazio Lettere</span>
              <span className="text-indigo-600">{settings.letterSpacing.toFixed(2)}</span>
            </label>
            <input 
              type="range" min="0" max="0.3" step="0.01" value={settings.letterSpacing}
              onChange={(e) => update('letterSpacing', parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 flex justify-between">
              <span>Spazio Parole</span>
              <span className="text-indigo-600">{settings.wordSpacing.toFixed(2)}</span>
            </label>
            <input 
              type="range" min="0" max="0.5" step="0.01" value={settings.wordSpacing}
              onChange={(e) => update('wordSpacing', parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>
        </div>

      </div>
      
      <div className="p-4 bg-slate-50 text-[10px] text-slate-400 border-t italic">
        * La Finestra di Contesto riduce il carico cognitivo isolando visivamente ciò che viene letto.
      </div>
    </div>
  );
};

export default AccessibilityPanel;
