
export interface LessonImage {
  src?: string;
  caption?: string;
  inlineSvg?: string; // Per SVG inseriti direttamente nel JSON
}

export interface GlossaryTerm {
  term: string;
  def: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number; // Indice della risposta corretta (0-based)
  hint?: string;
  explain?: string;
}

export interface DualContent {
  standard: string;
  simplified: string;
}

// Struttura principale del file JSON
export interface LessonData {
  title: string;
  subtitle?: string;
  // Mappa ID -> Contenuto HTML (Stringa per retrocompatibilità, DualContent per nuova feature)
  placeholders: Record<string, DualContent | string>; 
  // Mappa ID -> Titolo Sezione
  sectionTitles: Record<string, string>;
  // Mappa ID -> Classe Icona FontAwesome (es. "fa-solid fa-book")
  sectionIcons: Record<string, string>;
  // Mappa ID -> Dati Immagine
  image?: Record<string, LessonImage>;
  // Mappa ID -> Codice Diagramma Mermaid
  mermaid?: Record<string, string>;
  diagramPreviews?: Record<string,string>;
  // Lista termini glossario
  glossario?: GlossaryTerm[];
  // Lista domande quiz
  quiz?: QuizQuestion[];
}

export const SECTION_ORDER = ['intro', 'percorso', 'approfondimento', 'conclusione'];

// Accessibilità
export type ThemeType = 'light' | 'dark' | 'sepia' | 'high-contrast';
export type FontType = 'sans' | 'serif' | 'dyslexic';
export type ContentWidth = 'narrow' | 'normal' | 'wide' | 'full';
export type TextMode = 'standard' | 'simplified';
export type KaraokePrecision = 'sentence' | 'clause'; // Rimosse 'half_line' e 'word'

// Definizioni Profili Studente
export type StudentProfileType = 'standard' | 'dsa' | 'adhd' | 'autism' | 'cognitive_mild' | 'down_syndrome';

export interface StudentProfileDef {
  id: StudentProfileType;
  label: string;
  icfCodes?: string[]; // Es. b117, d160
  description: string;
}

export interface AccessibilitySettings {
  theme: ThemeType;
  font: FontType;
  fontSize: number; // Moltiplicatore base (es. 1, 1.2, 1.5)
  lineHeight: number; // Es. 1.5, 2.0
  letterSpacing: number;
  wordSpacing: number; // Nuova opzione
  highlightReading: boolean; // Effetto Karaoke
  readingWindow: boolean; // NUOVA: Finestra di contesto (focus mode)
  karaokePrecision: KaraokePrecision; // Precisione: frase o clausola (virgole)
  contentWidth: ContentWidth; // Gestione larghezza layout
  textMode: TextMode; // Standard o Semplificato
  studentProfile: StudentProfileType; // Profilo attivo
  showTimer?: boolean; // Timer visivo per gestione tempo
  syllableSplitting?: boolean; // NUOVA: Divisione in sillabe
}
