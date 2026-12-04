# MathSolver Pro

Versione ricostruita dal progetto fornito dall'utente, con il capitolo **Equazioni di secondo grado**.

La cartella `../mathsolver-pro/` contiene la versione statica pubblicata dalla biblioteca GitHub Pages. Per aggiornare l'app, installa le dipendenze in questa cartella ed esegui `npm run build`, poi copia il contenuto di `dist/` in `../mathsolver-pro/`.

Il nuovo capitolo propone una spiegazione della forma normale, del discriminante, della formula risolutiva, del completamento del quadrato e delle relazioni di Viète. Gli esercizi guidano a identificare i coefficienti, calcolare delta, scegliere il caso corretto, trovare le radici e verificare somma e prodotto. La difficoltà alta include anche delta nullo, negativo ed equazioni spurie.

In **Con i clic** si seleziona ogni coefficiente numerico nell'equazione e poi la lettera corrispondente nella formula risolutiva. Anche delta, radici, somma e prodotto si scelgono con pulsanti. **Scrivendo** conserva l'inserimento numerico originale. Cambiare modalità ricomincia l'esercizio corrente dal primo passaggio.

L'abbinamento dei coefficienti procede nell'ordine a, b, c: ogni coppia numero-lettera si completa prima di attivare la successiva. Il discriminante si calcola in tre verifiche separate: b², 4ac, poi Δ = b² − 4ac. Questa sequenza vale in entrambe le modalità.

Le formule del capitolo usano il carattere matematico serif dell'app. Le frazioni mostrate nella teoria, nella formula interattiva, nelle risposte e nel riepilogo hanno numeratore e denominatore separati da una barra orizzontale.

La versione pubblica usa la sintesi vocale del browser. Non richiede chiavi API.

## Equazioni e disequazioni di primo grado con parentesi

Tre nuove attività mantengono le precedenti: equazioni con parentesi, disequazioni con parentesi e soluzioni sulla retta reale. L'apertura delle parentesi avviene trascinando il fattore esterno su ciascun termine, oppure selezionando fattore e termine con due clic; i prodotti compaiono progressivamente. Dopo lo sviluppo si usa lo stesso risolutore a trascinamento delle equazioni originali, anche quando i termini con x si cancellano. Solo quando rimane un confronto numerico si verifica se valgono tutti i reali o nessuna soluzione. Nelle disequazioni si individua il confine, il verso e l'inclusione; infine si selezionano i valori della retta che soddisfano la soluzione. Sono previsti tre livelli e soluzioni anche frazionarie. Il modulo `components/linearParentheses.js` contiene la logica matematica e l'interfaccia riutilizzabile. Eseguire `npm run test:linear` per i controlli matematici automatici.
