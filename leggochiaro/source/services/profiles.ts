
import { AccessibilitySettings, StudentProfileDef, StudentProfileType } from "../types";

export const STUDENT_PROFILES: Record<StudentProfileType, StudentProfileDef> = {
  standard: {
    id: 'standard',
    label: 'Standard / Generale',
    description: 'Nessun adattamento specifico.'
  },
  dsa: {
    id: 'dsa',
    label: 'DSA (Dislessia/Disgrafia)',
    icfCodes: ['b1670', 'b1671'],
    description: 'Focus su alta leggibilità, font specifici e spaziatura aumentata.'
  },
  adhd: {
    id: 'adhd',
    label: 'ADHD (Deficit Attenzione)',
    icfCodes: ['b1300', 'b140'],
    description: 'Testi brevi, suddivisione in punti elenco, riduzione distrazioni.'
  },
  autism: {
    id: 'autism',
    label: 'Spettro Autistico (Liv. 1/Alto Funz.)',
    icfCodes: ['b122', 'd720'],
    description: 'Linguaggio letterale, struttura logica prevedibile, riduzione metafore.'
  },
  cognitive_mild: {
    id: 'cognitive_mild',
    label: 'Disabilità Intellettiva Lieve',
    icfCodes: ['b117', 'd160'],
    description: 'Linguaggio Easy-to-Read, concetti concreti, supporto visivo.'
  },
  down_syndrome: {
    id: 'down_syndrome',
    label: 'Sindrome di Down',
    icfCodes: ['b117', 'b167', 'd160'],
    description: 'Massima concretezza, chunking estremo, riferimenti a vita quotidiana, feedback immediato.'
  }
};

// Configurazione UI consigliata per ogni profilo
export const getProfileSettings = (profile: StudentProfileType, current: AccessibilitySettings): Partial<AccessibilitySettings> => {
  switch (profile) {
    case 'dsa':
      return { font: 'dyslexic', lineHeight: 2.0, letterSpacing: 0.05, textMode: 'standard' };
    case 'adhd':
      return { font: 'sans', contentWidth: 'narrow', highlightReading: true, textMode: 'simplified', showTimer: true };
    case 'autism':
      return { theme: 'sepia', font: 'sans', textMode: 'standard', highlightReading: false }; // Sepia riduce stress visivo
    case 'cognitive_mild':
      return { font: 'sans', fontSize: 1.2, textMode: 'simplified', theme: 'light' };
    case 'down_syndrome':
      return { font: 'sans', fontSize: 1.3, textMode: 'simplified', theme: 'light', highlightReading: true, showTimer: true, contentWidth: 'normal' };
    default:
      return { font: 'sans', textMode: 'standard' };
  }
};

// Prompt specifico per l'AI in base al profilo
export const getProfilePrompt = (profile: StudentProfileType): string => {
  switch (profile) {
    case 'dsa':
      return `
      ADATTAMENTO DSA (Dislessia):
      - Evita muri di testo: usa paragrafi brevi (max 3-4 righe).
      - Usa GRASSETTO per le parole chiave.
      - Evita parole visivamente simili vicine.
      - Struttura: Titolo -> Elenco Puntato -> Spiegazione breve.
      `;
    case 'adhd':
      return `
      ADATTAMENTO ADHD:
      - Massima concisione. Vai dritto al punto.
      - Usa elenchi puntati o numerati per ogni concetto.
      - Inserisci "Domande stimolo" nel testo per riattivare l'attenzione.
      - Tono dinamico e coinvolgente.
      `;
    case 'autism':
      return `
      ADATTAMENTO AUTISMO:
      - Usa linguaggio letterale e preciso. VIETATO usare metafore, modi di dire o sarcasmo.
      - Struttura logica e prevedibile: Prima definizione, poi esempio.
      - Evita ambiguità. Se c'è un'emozione, spiegane la causa esplicitamente.
      `;
    case 'cognitive_mild':
      return `
      ADATTAMENTO DISABILITÀ INTELLETTIVA (Easy-to-Read):
      - Sintassi elementare: Soggetto + Verbo + Oggetto.
      - Evita subordinate e frasi passive.
      - Un solo concetto per paragrafo.
      - Usa esempi molto concreti (cibo, casa, amici).
      `;
    case 'down_syndrome':
      return `
      ADATTAMENTO SINDROME DI DOWN (Trisomia 21):
      - OBIETTIVO: Massimizzare facilitatori visivi e concretezza.
      - LESSICO: Alta frequenza d'uso, frasi brevissime.
      - CHUNKING: Spezza ogni informazione in micro-step.
      - ANCORAGGIO: Collega ogni concetto astratto a un esempio di vita quotidiana (sport, musica, famiglia, routine).
      - VISUALE: Nel campo 'mermaid', crea diagrammi di flusso lineari e semplici.
      - SVG: Crea schemi visivi con icone grandi e colori distinti.
      - QUIZ: Domande molto semplici con feedback immediato chiaro.
      `;
    default:
      return "";
  }
};
