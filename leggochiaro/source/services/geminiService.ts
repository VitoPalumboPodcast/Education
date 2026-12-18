
import { LessonData, StudentProfileType } from "../types";
import { getProfilePrompt } from "./profiles";
import { GoogleGenAI } from "@google/genai";

// Modello vuoto per l'utente
export const getTemplateJSON = (): LessonData => ({
  title: "Titolo della Lezione",
  subtitle: "Sottotitolo o Descrizione Breve",
  placeholders: {
    "intro": {
      "standard": "<p>Inserisci qui il testo completo e dettagliato per la modalità standard...</p>",
      "simplified": "<p>Inserisci qui la versione semplificata e riassuntiva...</p>"
    },
    "approfondimento": {
      "standard": "<p>Contenuto principale dettagliato...</p>",
      "simplified": "<p>Contenuto principale semplificato...</p>"
    },
    "conclusione": {
      "standard": "<p>Conclusioni estese...</p>",
      "simplified": "<p>Conclusioni brevi...</p>"
    }
  },
  sectionTitles: {
    "intro": "Introduzione",
    "approfondimento": "Approfondimento",
    "conclusione": "Conclusioni",
    "glossario": "Glossario",
    "quiz": "Verifica le tue conoscenze"
  },
  sectionIcons: {
    "intro": "fa-solid fa-star",
    "approfondimento": "fa-solid fa-glasses",
    "conclusione": "fa-solid fa-flag-checkered",
    "glossario": "fa-solid fa-book-open",
    "quiz": "fa-solid fa-question-circle"
  },
  image: {},
  mermaid: {},
  glossario: [],
  quiz: []
});

// Prompt Base
export const BASE_SYSTEM_PROMPT = `
Agisci come un Instructional Designer esperto in Didattica Inclusiva e Universal Design for Learning (UDL).
Devi generare un file JSON valido per una lezione interattiva.

STRUTTURA JSON OBBLIGATORIA:
{
  "title": "Titolo Accattivante",
  "subtitle": "Sottotitolo descrittivo",
  "sectionTitles": { "intro": "...", "storia": "...", "conclusione": "...", "glossario": "...", "quiz": "..." },
  "sectionIcons": { "intro": "fa-solid fa-star", ... },
  "placeholders": {
    "intro": { "standard": "HTML...", "simplified": "HTML..." },
    ... altre sezioni ...
  },
  "mermaid": {
    "intro": "graph TD; A[Nodo] --> B[Nodo];" 
  },
  "image": {
    "schema_concettuale": {
      "inlineSvg": "<svg>...</svg>", 
      "caption": "Schema concettuale vettoriale"
    }
  },
  "glossario": [ { "term": "Parola", "def": "Definizione semplice" }, { "term": "Concetto", "def": "Spiegazione" } ],
  "quiz": [
    {
      "question": "Domanda...",
      "options": ["Opzione A", "Opzione B", "Opzione C"],
      "answer": 0
    }
  ]
}

REGOLE FONDAMENTALI:
1. **Mermaid (OBBLIGATORIO)**: Inserisci ALMENO un grafico nel campo "mermaid". Usa sintassi SEMPLICE.
2. **SVG Inline (OBBLIGATORIO)**: Nel campo "image", crea una chiave "schema_concettuale" con un SVG VALIDO.
3. **Contenuti Duali**: 
   - "standard": Testo ricco. Usa <strong> per i concetti chiave. Usa <ul><li> per elenchi.
   - "simplified": Testo altamente accessibile, frasi brevi, sintassi semplice.
4. **GLOSSARIO (CRUCIALE)**: DEVI popolare l'array "glossario" con 5-8 definizioni di termini chiave usati nel testo. Non lasciarlo vuoto.
5. **Accessibilità**: Usa tag semantici (h3, p, ul, li, strong).
`;

export const getSystemPrompt = () => BASE_SYSTEM_PROMPT;

export const generateLessonAI = async (topic: string, profile: StudentProfileType = 'standard', apiKey=''): Promise<LessonData> => {
  if (!apiKey.trim()) {
    throw new Error("API Key mancante. Impossibile generare la lezione.");
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  
  // Costruzione Prompt Dinamico
  const profileInstructions = getProfilePrompt(profile);
  const fullSystemPrompt = `${BASE_SYSTEM_PROMPT}\n\n${profileInstructions}`;

  try {
    // 1. Generazione Testo e Struttura (JSON + SVG + Mermaid)
    // Fix: Updated model to 'gemini-3-flash-preview' for general text tasks.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview', 
      contents: `Argomento lezione: "${topic}".
      Profilo Studente Target: ${profile.toUpperCase()}.
      Genera il JSON completo. Assicurati di compilare il campo 'glossario' con almeno 5 voci chiave del testo.
      `,
      config: {
        systemInstruction: fullSystemPrompt,
        responseMimeType: 'application/json',
        temperature: 0.3, 
      },
    });

    if (!response.text) {
      throw new Error("Risposta vuota dall'AI (Testo).");
    }

    let data: LessonData;
    try {
        data = JSON.parse(response.text) as LessonData;
    } catch (e) {
        console.error("Errore parsing JSON:", e);
        throw new Error("L'AI ha generato un formato non valido. Riprova.");
    }

    // 2. Generazione Immagine DECORATIVA (Nano Banana) - Prompt Semplificato per Icone
    try {
        const imagePrompt = `Icona lineare stilizzata di: ${topic}.
        STILE: Pittogramma "Flat Design" ultra-semplice.
        DETTAGLI: Solo contorni neri o blu scuro su sfondo bianco. Niente sfumature. Niente dettagli realistici.
        ELEMENTO: Un singolo oggetto o simbolo centrale rappresentativo.
        IMPORTANTE: Semplicità estrema, come un'icona stradale o di interfaccia utente.`;
        
        const imageResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [{ text: imagePrompt }]
            }
        });

        if (imageResponse.candidates && imageResponse.candidates[0].content.parts) {
            for (const part of imageResponse.candidates[0].content.parts) {
                if (part.inlineData) {
                    const base64String = part.inlineData.data;
                    const mimeType = part.inlineData.mimeType || 'image/png';
                    
                    if (!data.image) data.image = {};
                    data.image['hero'] = {
                        src: `data:${mimeType};base64,${base64String}`,
                        caption: `Icona: ${data.title}` 
                    };
                    break;
                }
            }
        }
    } catch (imgError) {
        console.warn("Generazione immagine decorativa fallita, mantengo solo SVG.", imgError);
    }

    return data;
  } catch (error) {
    console.error("Errore generazione AI:", error);
    throw error;
  }
};

export const getExampleJSON = (): LessonData => ({
  title: "Publio Virgilio Marone",
  subtitle: "Il Sommo Poeta di Roma: Vita, Opere e il destino dell'Impero",
  placeholders: {
    "intro": {
      "standard": "<p><strong>Publio Virgilio Marone</strong> non è semplicemente un poeta, ma la voce stessa dell'identità romana nel momento più delicato della sua storia. Vissuto nel I secolo a.C., fu testimone oculare del crollo della Repubblica e della sanguinosa nascita dell'Impero.</p><p>La sua grandezza risiede nella capacità di unire la perfezione stilistica dell'<strong>esametro</strong> con una profonda sensibilità umana. Virgilio è il poeta della natura, della malinconia e del destino, capace di celebrare la grandezza di Roma senza mai dimenticare il prezzo, spesso doloroso, pagato dai vinti e dagli umili per ottenerla.</p>",
      "simplified": "<p><strong>Virgilio</strong> è stato il più grande poeta dell'antica Roma. È vissuto in un periodo molto difficile, pieno di guerre.</p><p>È famoso perché scriveva poesie bellissime usando un ritmo speciale chiamato <strong>esametro</strong>. Virgilio parlava della natura e della gloria di Roma, ma anche della tristezza delle persone che soffrono a causa della guerra.</p>"
    },
    "origini": {
      "standard": "<p>Virgilio nacque il 15 ottobre del <strong>70 a.C.</strong> ad <strong>Andes</strong>, un piccolo villaggio agricolo nei pressi di <strong>Mantova</strong>. Le sue origini non erano aristocratiche: la sua famiglia era composta da piccoli proprietari terrieri.</p><p>Questo legame viscerale con la terra e i cicli della natura rimarrà una costante in tutta la sua opera. Nonostante la provenienza provinciale, la famiglia garantì al giovane un'istruzione d'eccellenza, permettendogli di studiare a Cremona, Milano e infine a Roma. Tuttavia, il caos della capitale non si addiceva al suo carattere riservato e riflessivo, spingendolo verso sud.</p>",
      "simplified": "<p>Virgilio nacque nel <strong>70 a.C.</strong> vicino a <strong>Mantova</strong>, nel nord Italia. La sua famiglia lavorava la terra, ma aveva abbastanza soldi per farlo studiare.</p><p>Virgilio amava molto la natura e la campagna. Studiò in grandi città come Milano e Roma, ma non gli piaceva la confusione della capitale, così decise di spostarsi a sud.</p>"
    },
    "formazione": {
      "standard": "<p>Fu a Napoli che Virgilio trovò la sua vera patria spirituale. Qui entrò in contatto con il circolo del filosofo Sirone e abbracciò l'<strong>Epicureismo</strong>. Questa filosofia, che predicava la ricerca della felicità attraverso l'<em>atarassia</em> (assenza di turbamento) e il ritiro dalla vita politica attiva (<em>lathe biosas</em>, vivi nascosto), influenzò profondamente la sua visione del mondo.</p><p>Napoli offriva a Virgilio quel rifugio di pace, o <strong>otium</strong> letterario, necessario per comporre i suoi capolavori, lontano dai tumulti delle guerre civili che stavano dilaniando Roma dopo la morte di Cesare.</p>",
      "simplified": "<p>A Napoli, Virgilio imparò una filosofia chiamata <strong>Epicureismo</strong>. Questa filosofia insegnava che per essere felici bisogna vivere una vita semplice, tranquilla e circondati da amici, lontano dalla politica.</p><p>Napoli era il posto perfetto per lui: qui poteva studiare e scrivere in pace (questo riposo studioso si chiamava <strong>otium</strong>), lontano dalle guerre di Roma.</p>"
    },
    "opere": {
      "standard": "<p>La produzione di Virgilio segue un'evoluzione precisa. Di seguito un confronto tra le sue opere principali:</p><table class='w-full border-collapse border border-slate-300 my-4 text-sm'><thead><tr class='bg-slate-100'><th class='border border-slate-300 p-2'>Opera</th><th class='border border-slate-300 p-2'>Anno</th><th class='border border-slate-300 p-2'>Tema</th></tr></thead><tbody><tr><td class='border border-slate-300 p-2'><strong>Bucoliche</strong></td><td class='border border-slate-300 p-2'>39 a.C.</td><td class='border border-slate-300 p-2'>Vita dei pastori, natura ideale</td></tr><tr><td class='border border-slate-300 p-2'><strong>Georgiche</strong></td><td class='border border-slate-300 p-2'>29 a.C.</td><td class='border border-slate-300 p-2'>Agricoltura, lavoro umano</td></tr><tr><td class='border border-slate-300 p-2'><strong>Eneide</strong></td><td class='border border-slate-300 p-2'>19 a.C.</td><td class='border border-slate-300 p-2'>Mito di Enea, origini di Roma</td></tr></tbody></table><p>Dedicò gli ultimi dieci anni della sua vita all'<strong>Eneide</strong>, il poema epico che narra il viaggio di Enea da Troia all'Italia, fondando la stirpe che darà origine a Roma e alla famiglia di Augusto.</p>",
      "simplified": "<p>Virgilio scrisse tre grandi opere:</p><ul><li>Le <strong>Bucoliche</strong>: poesie che parlano di pastori. Qui racconta anche un fatto triste: lo Stato fece un <strong>esproprio</strong>, cioè tolse le terre ai contadini (compresa la sua famiglia) per darle ai soldati.</li><li>Le <strong>Georgiche</strong>: un lungo poema che insegna come coltivare la terra.</li><li>L'<strong>Eneide</strong>: la storia dell'eroe Enea che scappa da Troia e viaggia verso l'Italia per dare origine al popolo romano.</li></ul>"
    },
    "svolta": {
      "standard": "<p>Il talento di Virgilio attirò l'attenzione di Gaio Cilnio <strong>Mecenate</strong>, il potente consigliere di Ottaviano Augusto. Mecenate aveva un compito cruciale: creare il consenso attorno al nuovo regime imperiale attraverso la cultura.</p><p>Virgilio entrò così nel Circolo di Mecenate, non come semplice propagandista, ma come interprete sincero della necessità di pace. L'Eneide, pur celebrando Augusto, non nasconde il costo umano della guerra (il \"labor\") e la pietà per i vinti, rendendo Virgilio un poeta universale ben oltre la politica del suo tempo.</p>",
      "simplified": "<p>Virgilio divenne amico di un uomo molto ricco e potente: <strong>Mecenate</strong>. Mecenate aiutava i poeti, ma chiedeva loro di scrivere opere che parlassero bene dell'imperatore Augusto.</p><p>Virgilio accettò, ma nelle sue opere non celebrò solo il potere: raccontò anche quanto è brutta la guerra e quanto soffrono le persone, anche i nemici sconfitti.</p>"
    }
  },
  sectionTitles: {
    "intro": "Chi era Virgilio?",
    "origini": "Le Radici Mantovane",
    "formazione": "Napoli e la Filosofia",
    "opere": "I Tre Capolavori",
    "svolta": "L'Incontro con Mecenate",
    "glossario": "Parole Chiave",
    "quiz": "Mettiti alla Prova"
  },
  sectionIcons: {
    "intro": "fa-solid fa-feather-pointed",
    "origini": "fa-solid fa-seedling",
    "formazione": "fa-solid fa-masks-theater",
    "opere": "fa-solid fa-book-journal-whills",
    "svolta": "fa-solid fa-handshake",
    "glossario": "fa-solid fa-key",
    "quiz": "fa-solid fa-clipboard-question"
  },
  image: {
    "hero": {
      "src": "https://upload.wikimedia.org/wikipedia/commons/8/85/Virgilio.png",
      "caption": "Ritratto tradizionale di Virgilio (Wikimedia Commons)"
    },
    "opere": {
      "inlineSvg": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200' class='w-full h-auto bg-slate-50 rounded'><rect x='50' y='50' width='80' height='100' fill='#818cf8' rx='4' /><text x='90' y='100' text-anchor='middle' fill='white' font-size='14' font-family='sans-serif'>Bucoliche</text><rect x='160' y='50' width='80' height='100' fill='#34d399' rx='4' /><text x='200' y='100' text-anchor='middle' fill='white' font-size='14' font-family='sans-serif'>Georgiche</text><rect x='270' y='50' width='80' height='100' fill='#fbbf24' rx='4' /><text x='310' y='100' text-anchor='middle' fill='white' font-size='14' font-family='sans-serif'>Eneide</text><text x='200' y='180' text-anchor='middle' fill='#475569' font-size='12'>Le Tre Opere Maggiori</text></svg>",
      "caption": "Schema grafico delle opere maggiori generato via SVG"
    }
  },
  mermaid: {
    "intro": "graph TD\n    Start[70 a.C.] -->|Nascita| Andes[Andes / Mantova]\n    Andes -->|Origini| Fam[Piccoli Proprietari]\n    Fam -->|Educazione| Studi[Cremona, Milano, Roma]\n    Studi -->|Rifugio| Napoli[Napoli]\n    Napoli -->|Maestro| Sirone[Filosofia Epicurea]\n    style Start fill:#f9f,stroke:#333,stroke-width:2px\n    style Sirone fill:#bbf,stroke:#333,stroke-width:2px",
    "opere": "graph LR\n    Buc[Bucoliche] -->|Tema| Pastori[Natura e Pastori]\n    Geo[Georgiche] -->|Tema| Lavoro[Lavoro nei Campi]\n    Ene[Eneide] -->|Tema| Mito[Mito ed Eroi]\n    Confische[Esproprio Terre] -.->|Influenza| Buc\n    Mecenate -.->|Commissiona| Geo\n    Augusto -.->|Ispira| Ene\n    style Ene fill:#ff9,stroke:#333"
  },
  glossario: [
    { "term": "Esametro", "def": "Il ritmo poetico 'nobile' usato nell'epica antica, simile al battito del cuore." },
    { "term": "Epicureismo", "def": "Filosofia che invita a godere delle piccole gioie della vita, evitando la politica e il dolore." },
    { "term": "Otium", "def": "Il tempo libero dallo studio e dalla scrittura, non inteso come pigrizia ma come cura dello spirito." },
    { "term": "Bucoliche", "def": "Raccolta di 10 poesie di Virgilio ambientate in una campagna ideale abitata da pastori." },
    { "term": "Georgiche", "def": "Poema didascalico (che insegna) sull'agricoltura, l'allevamento e la vita contadina." },
    { "term": "Eneide", "def": "Il capolavoro di Virgilio: poema epico che narra le avventure di Enea, antenato dei Romani." },
    { "term": "Esproprio", "def": "L'atto con cui lo Stato toglie forzatamente una proprietà privata (terre) ai cittadini." },
    { "term": "Mecenate", "def": "Ricco protettore di artisti e poeti; oggi si usa per indicare chi finanzia la cultura." },
    { "term": "Andes", "def": "Il piccolo villaggio vicino a Mantova dove nacque Virgilio." }
  ],
  quiz: [
    {
      "question": "Quale filosofia influenzò maggiormente Virgilio a Napoli?",
      "options": ["Stoicismo", "Epicureismo", "Platonismo", "Cristianesimo"],
      "answer": 1
    },
    {
      "question": "Cosa si intende per 'Bucoliche'?",
      "options": ["Poesie di guerra", "Canti funebri", "Poesie pastorali", "Leggi romane"],
      "answer": 2
    },
    {
      "question": "Chi era Mecenate?",
      "options": ["Un generale nemico", "Un imperatore", "Un protettore dei poeti", "Il padre di Virgilio"],
      "answer": 2
    }
  ]
});

export const downloadJSON = (data: object, filename: string) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
