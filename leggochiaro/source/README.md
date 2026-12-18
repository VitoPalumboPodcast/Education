# LeggoChiaro

Lettore didattico inclusivo con testi completi e semplificati, glossari, quiz e mappe. Questa versione deriva dal progetto Google AI Studio [LeggoChiaro](https://ai.studio/apps/fd21b03d-dcd5-4ffc-9ad1-90740c2e4b74).

## Utilizzo

- Apri le **Opzioni** per incollare un testo, caricare un JSON, un PDF con testo selezionabile o un documento DOCX. La conversione avviene nel dispositivo. I PDF ottenuti da scansioni richiedono un OCR preliminare.
- Puoi importare anche le lezioni JSON di PageLayout. Gli esercizi guidati vengono trasferiti come contenuto da leggere, mentre mappe, glossario e quiz restano consultabili.
- **Leggibilità** permette di scegliere un profilo, carattere, dimensioni, spaziatura, finestra di contesto e divisione indicativa in sillabe.
- La lettura sceglie una voce italiana del dispositivo. In alternativa carica [Spellophone](https://spellophone.spellingcreator.org/) (eSpeak NG, GPL-3.0-or-later) via CDN e produce l'audio nel browser. La divisione indicativa usa [hyphen](https://github.com/ytiurin/hyphen).
- **Salva JSON modificabile** conserva la lezione. **Esporta come App (HTML)** incorpora il lettore compilato, i CSS, i dati, le mappe già disegnate e le immagini remote che autorizzano il download. Per alcune immagini, font, nuovi diagrammi, conversione di documenti e voce integrata può essere necessaria la rete. Le opzioni di lettura selezionate sono incorporate nel file.
- La generazione con Gemini è facoltativa. Richiede una chiave personale inserita nel menu Opzioni, conservata in memoria durante la sessione. L'argomento viene inviato a Gemini e l'uso del servizio può comportare costi.

## Sviluppo

Con Node.js recente e pnpm installati, esegui `pnpm install`, quindi `pnpm build` per compilare in `dist`. `pnpm dev` avvia il server di sviluppo. L'esportazione HTML incorpora il bundle di produzione, quindi va provata usando la versione compilata.

Con Playwright e Chrome disponibili, esegui `node tests/lettore.cjs` per verificare la versione compilata. I test usano documenti fittizi, un profilo temporaneo del browser e la lezione di storia di PageLayout.
