# Roadmap: ottimizzazione del codice di Blisterly

Piano in fasi per rendere il codice più veloce, più semplice e più sicuro **senza cambiare quello che l'app fa né
come appare**. Le regole sono le stesse della riprogettazione grafica, più una: ogni fase deve lasciare identico il
comportamento, e lo dimostra con test automatici, non a occhio.

Si parte dal branch `redesign`, perché il codice da ottimizzare è quello riprogettato, non ancora unito a `main`.

## Regole

**Autonomia.** Non fare domande e non aspettare conferme: esegui tutte le fasi dalla 0 alla 8 senza fermarti.
Quando serve una scelta, decidi, scrivi il motivo nel documento della fase e vai avanti. Se una verifica fallisce,
correggi. Dopo 3 tentativi falliti annulla quella modifica, annota il problema in `docs/optimization/KNOWN-ISSUES.md`
e continua.

**Git.**
- Mai `git push`, `git fetch`, `git pull` né altri comandi che toccano il remoto. Non modificare i remote.
- Non toccare `main` e non toccare `redesign`: niente commit, merge o riscritture della loro storia.
- Il branch di integrazione è `optimize`, creato da `redesign`. Ogni fase ha un branch `optimize-NN-nome` creato da
  `optimize`. Si usa il trattino perché git non permette di avere insieme `optimize` e `optimize/…`.
- Commit piccoli e frequenti, in stile Conventional Commits, con i messaggi in inglese.
- A fine fase fai `git merge --no-ff` in `optimize`, solo se passano tutte le verifiche elencate sotto.
- Non committare `www/`, `node_modules/`, build Android, chiavi o file segreti. Mai `git push --force`, mai
  `git reset --hard` su `optimize` dopo un merge.

**Vincoli.**
- `src/logic.js` e le regole di calcolo non si toccano. Se un'ottimizzazione richiede di modificarlo, non farla:
  scrivila nel report come proposta.
- L'app resta offline: niente font, immagini o script esterni.
- Nessuna nuova dipendenza runtime. Le devDependencies solo se indispensabili, con il motivo nel DEVLOG.
- Compatibilità con la WebView di Android 7.0+ (target esbuild `chrome90`). Le API più recenti solo con controllo
  del supporto o con un fallback.
- Temi chiaro e scuro, italiano e inglese. Accessibilità almeno pari a oggi: `npm test`, `shots.mjs --a11y`,
  TalkBack, `prefers-reduced-motion`, testo al 200 %.
- Ogni modifica ha la sua voce nel `DEVLOG.md` (What / Why / Files / Checks) e aggiorna `ROADMAP.md`.
- Niente aggiornamento a Capacitor 9.

**Comportamento invariato (regola nuova).** Dalla Fase 0 esistono due reti di sicurezza, e ogni fase successiva le
deve superare:
1. **Snapshot del DOM.** L'HTML di ogni scena, in italiano e in inglese, deve restare identico byte per byte.
   Se una fase cambia il DOM di proposito, elenca le differenze nel suo documento e aggiorna gli snapshot in un commit
   separato, con il motivo nel messaggio.
2. **Test dei percorsi utente** con Playwright, tutti verdi.

**Misure.** Prima e dopo ogni fase, misura con gli stessi strumenti della Fase 0. Se una metrica peggiora, correggi
o annulla la modifica.

**Verifiche a fine fase:** `npm test`, `npm run build`, `npm run test:e2e` (snapshot + percorsi),
`node scripts/shots.mjs --a11y`, e `node scripts/shots.mjs docs/optimization/shots/<fase>` senza overflow né errori in
console. Usa le skill (verification-before-completion, systematic-debugging, test-driven-development) senza chiedere.

## Situazione di partenza (misurata il 12/12/2026)

| Dove | Cosa | Numero |
|---|---|---|
| Bundle `app.js` (130 KB minificato) | codice dell'interfaccia / testi it+en / catalogo pillole / icone SVG / Capacitor | 36,5 / 27,9 / 22,8 / 19,5 / 15 KB |
| `src/app.js` | righe / variabili globali modificabili | 963 / 13 |
| Controllo dei blister sovrapposti (`checks.js`), desktop | 6 / 30 / 130 blister (10 anni di diario) | 0,02 / 0,45 / **8 ms per render** |
| `compute`, `buildMap`, `planNotifications` con 130 blister | | sotto 0,12 ms: non serve ottimizzarli |
| Tocco → frame, CPU 4× | Calendario / Storico / Impostazioni | 20–25 / 11–13 / 10 ms |
| Promemoria | a ogni salvataggio, a ogni ritorno dell'app in primo piano e al cambio di giorno | tutti i promemoria annullati e fino a 60 riprogrammati, anche se non è cambiato nulla |
| Test | funzioni pure (`test-logic.mjs`) e contrasto | nessun test automatico dei percorsi nell'interfaccia |

Sono proprio i due test che mancano a rendere rischioso il resto del lavoro: per questo la Fase 0 li costruisce prima
di qualunque modifica.

## Fasi

### Fase 0: misure e reti di sicurezza (`optimize-00-baseline`)
- `docs/optimization/01-baseline.md`, con:
  - le misure della tabella sopra, rifatte con gli script (nessun numero a memoria);
  - la mappa dei moduli e delle variabili globali di `app.js`, con chi le legge e chi le scrive;
  - l'elenco delle interpolazioni `${…}` che finiscono in `innerHTML`.
- `scripts/bench.mjs`: tempi delle funzioni pure con diari di 6, 30 e 130 blister.
- **Snapshot del DOM:**
  - `scripts/shots.mjs --dom` salva l'HTML normalizzato di barra superiore, `#app`, `#nav` e dialog aperto per le 15
    scene, in italiano e in inglese, in `scripts/golden/`;
  - `--dom-check` lo confronta e stampa le differenze.
- **Percorsi utente**, in `scripts/test-e2e.mjs` (nuovo script `npm run test:e2e`, insieme al controllo del DOM):
  - primo avvio;
  - risposta alla domanda placebo/pausa e alla domanda sul nuovo blister, anche con un'altra data;
  - aggiunta, modifica ed eliminazione di un blister, con Annulla;
  - pillola cambiata da subito e dal prossimo blister, e regime personalizzato;
  - ora del promemoria vuota o a metà, che non viene salvata;
  - cambio di mese con le frecce e con lo swipe;
  - cambio lingua;
  - copia e importazione del backup, compreso un backup non valido;
  - dati salvati illeggibili.

  Ogni percorso controlla il risultato salvato in `localStorage` e dove va il focus.
- Nessun codice dell'app cambia in questa fase.

### Fase 1: algoritmi (`optimize-01-checks`)
- Il controllo dei blister sovrapposti oggi confronta ogni blister con tutti gli altri, e lo fa a ogni render:
  per il conteggio di Oggi, per ogni riga dello Storico e per il pulsante "Apri storico".
- Riscrivilo in `src/checks.js` con un solo passaggio sui blister ordinati, O(n log n). Una funzione calcola una
  volta per render la mappa "blister → blister con cui si sovrappone", e le funzioni esistenti la usano, con le stesse
  firme e gli stessi risultati.
- Test: oltre a quelli che esistono, un confronto tra la vecchia e la nuova versione su 1000 diari casuali (stesso
  output).
- Obiettivo: meno di 0,5 ms con 130 blister.
- Aggiunto dopo la Fase 0, che ha profilato i render: `date()` in `i18n.js` crea un formattatore `Intl` a ogni chiamata
  ed è il 48 % del render dello Storico (381–426 ms con 130 blister, CPU 4×). Crea un `Intl.DateTimeFormat` per
  formato e lingua, una volta sola in `strings()`.
- `compute` e `buildMap` non si memorizzano: costano meno di 0,12 ms, quindi la cache sarebbe solo codice in più.

### Fase 2: render mirato (`optimize-02-render`)
- Oggi ogni azione ricostruisce tutta la pagina e anche il dialog. Toccare un giorno del calendario ricrea 42
  pulsanti e l'intera pagina.
- Prima la soluzione più semplice: `render()` costruisce l'HTML come ora, ma assegna `innerHTML` solo alla parte
  (pagina o dialog) il cui testo è cambiato.
- Poi, se serve ancora: la selezione di un giorno aggiorna solo la classe, `aria-pressed` e il riquadro dei
  dettagli.
- Da verificare: il focus dopo ogni azione (i test della Fase 0), l'animazione di entrata, le View Transitions e il
  dialog che non si deve riaprire.
- Obiettivo: tocco → frame del Calendario sotto i 15 ms (CPU 4×). Se non migliora, annulla.

### Fase 3: promemoria (`optimize-03-reminders`)
- Sposta in un nuovo `src/reminders.js`, come funzione pura testabile in Node, la costruzione della lista dei
  promemoria (titolo, testo, ora, canale, icona, colore). La usano sia la riprogrammazione sia "Prova notifica", e il
  colore e l'icona stanno in un posto solo.
- Salta la riprogrammazione quando la lista prevista è identica all'ultima programmata e i promemoria in attesa hanno
  gli stessi id. In tutti gli altri casi resta il comportamento di oggi: annulla tutto e riprogramma.
- Test in Node con un finto `LocalNotifications` che conta le chiamate. Un cambio di lingua o di ora riprogramma; un ritorno in
  primo piano senza cambiamenti non chiama nulla.
- Non si può verificare su un telefono: nel report va segnato come "da provare sul dispositivo prima di unire a
  `main`".

### Fase 4: struttura di `app.js` (`optimize-04-modules`)
- Dividi per responsabilità, con pochi file nuovi: `src/icons.js` (mappa e attributi preparati una volta sola),
  `src/views.js` (le quattro pagine) e `src/dialogs.js` (i fogli e i dialog).
- Le viste diventano funzioni pure, `ctx => html`, dove `ctx` contiene stato, calcolo del giorno, `ui`, testi e
  permessi. Niente variabili globali dentro: si possono provare in Node sugli stessi dati degli snapshot.
- `app.js` tiene stato, eventi, salvataggio e `render()`.
- Pulizie nello stesso giro:
  - i due `style="…"` nel markup diventano classi CSS;
  - il controllo di `prefers-reduced-motion`, ripetuto, diventa una costante;
  - i numeri magici (60 promemoria, 15 s, 4,5 s e 8 s per lo snackbar, 24 px per il FAB, 48 px e 800 ms per lo swipe)
    diventano costanti con nome e commento.
- Obiettivo: `app.js` sotto le 400 righe, bundle gzip non più grande di oggi, snapshot identici.

### Fase 5: HTML sicuro (`optimize-05-escaping`)
- L'interfaccia usa `innerHTML` con stringhe composte. Classifica ogni interpolazione: testi dell'app, numeri, dati
  dell'utente. I dati dell'utente arrivano anche da un backup incollato (date, id della pillola, ora, lingua).
- Test e2e: importa un backup costruito per iniettare HTML (date, id e ora con `"><img onerror=…>`) e verifica che
  nessun elemento estraneo entri nella pagina.
- Se un buco si chiude in `app.js`, chiudilo lì con `esc()`. Se dipende da `normalizeState` in `logic.js`, documentalo
  nel report.

### Fase 6: peso del bundle (`optimize-06-bundle`)
- **Icone:** un piccolo plugin esbuild in `scripts/build.mjs` toglie `xmlns`, `width` e `height` e aggiunge già
  `class`, `aria-hidden` e `focusable`. `icon()` diventa una semplice ricerca.
- **Catalogo:** formato compatto in `scripts/pills.mjs` (prefisso dell'URL AIFA scritto una volta, valori di default
  omessi). Il file attuale si converte senza scaricare di nuovo i dati: niente rete. Un test verifica che il catalogo
  decodificato sia identico al vecchio.
- **Testi:** misura quanto costa interpretare i testi delle due lingue. Separali solo se costano più di qualche
  millisecondo a CPU 4×, con caricamento locale (resta offline).
- Si tiene solo ciò che riduce in modo misurabile il gzip o la prima visualizzazione; il resto si annulla.

### Fase 7: strumenti (`optimize-07-tooling`)
- `npm run check` lancia in sequenza test, build, test e2e, snapshot e controllo di accessibilità.
- La CI su GitHub resta com'è (`npm test` e build), perché le verifiche con Playwright scaricano un browser: scrivi
  la scelta nel DEVLOG.
- Cerca export e chiavi di traduzione non usati con uno script, non a mano, e rimuovi quelli morti. Esclusi:
  `logic.js` e quanto usano i test.
- Aggiorna nei due README la tabella dei file, se i moduli sono cambiati.

### Fase 8: report (`optimize-08-report`)
- `docs/optimization/REPORT.md`, con:
  - cosa è stato fatto, le decisioni e il loro motivo;
  - la tabella prima/dopo di tutte le misure della Fase 0;
  - i problemi aperti;
  - quello che va provato sul telefono;
  - l'elenco di branch e commit.
- Fine: repository sul branch `optimize`, working tree pulito, `main` e `redesign` intatti. Messaggio finale breve in
  italiano: branch creati, numero di commit (`git rev-list --count redesign..optimize`), decisioni principali,
  problemi aperti e il comando `git diff redesign..optimize --stat`.

## Fuori da questo piano

Queste cose richiedono un telefono, l'SDK Android o una tua decisione, quindi non entrano nel giro autonomo:
- **R8 per l'APK di release.** In `android/app/build.gradle` c'è `minifyEnabled false`: attivandolo l'APK diventa più
  piccolo, ma la verifica richiede una build Android, impossibile qui senza SDK e senza push alla CI.
- **TypeScript o `// @ts-check` con `tsc`.** Servirebbe una devDependency in più, e non è indispensabile.
- **Modifiche a `src/logic.js`**, e Capacitor 9.

Inizia dalla Fase 0.
