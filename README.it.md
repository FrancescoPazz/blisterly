<p align="center">
  <img src="docs/logo.png" alt="Icona di Blisterly: un piccolo blister, appena inclinato, con un alveolo vuoto e la prossima compressa color frutti di bosco" width="128">
</p>

<h1 align="center">Blisterly</h1>

<p align="center">
  Un diario Android per la pillola anticoncezionale che prendi: la scegli dall'elenco delle pillole in commercio in
  Italia, oppure ne inserisci lo schema.<br>
  Tiene il conto del blister, prevede il ciclo e manda promemoria a cui rispondi direttamente dalla notifica.
</p>

<p align="center">
  Leggi in: <a href="README.md">English</a> · Italiano
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Android-8.0%2B-a92d58?style=flat&labelColor=24181b" alt="Android 8.0 o successivo">
  <img src="https://img.shields.io/badge/Capacitor-9-a92d58?style=flat&labelColor=24181b" alt="Capacitor 9">
  <img src="https://img.shields.io/badge/Material-3-962a4b?style=flat&labelColor=24181b" alt="Material 3">
  <img src="https://img.shields.io/badge/lingue-IT%20%C2%B7%20EN-a92d58?style=flat&labelColor=24181b" alt="Lingue: italiano e inglese">
  <img src="https://img.shields.io/badge/dati-solo%20sul%20telefono-a92d58?style=flat&labelColor=24181b" alt="I dati restano sul telefono">
  <img src="https://img.shields.io/badge/license-MIT-a92d58?style=flat&labelColor=24181b" alt="Licenza MIT">
</p>

## Da dove partire

| Vuoi | Vai a |
|---|---|
| **Installarla sul telefono** | [Installazione](#installazione): l'APK è nelle Releases di questo repository. |
| **Passare da Diario Yaz** | [Se usavi Diario Yaz](#se-usavi-diario-yaz): un backup, copiato e incollato. |
| **Vederla prima** | [Com'è fatta](#comè-fatta): gli screenshot di ogni schermata. |
| **Controllare che la tua pillola ci sia** | [Pillole](#pillole): da dove viene l'elenco e cosa fare se la tua manca. |
| **Sapere quando arrivano i promemoria** | [Promemoria](#promemoria): cosa chiede ogni notifica e quando. |
| **Modificare il codice** | [Sviluppo](#sviluppo): npm, test e un APK compilato sul tuo computer. |

[Come funziona](#come-funziona) · [Pillole](#pillole) · [Com'è fatta](#comè-fatta) · [Promemoria](#promemoria) ·
[Installazione](#installazione) · [Sviluppo](#sviluppo) · [Domande](#domande-frequenti)

## Come funziona

Scegli la tua pillola e inserisci il giorno in cui hai preso la prima compressa del blister attuale. Da lì l'app conta
i giorni con lo schema di quella pillola e ti chiede solo quello che non può sapere da sola: se hai preso le placebo o
fatto la pausa, e quando hai cominciato il blister successivo.

| Giorno del blister | Cosa fa l'app |
|---|---|
| **Compresse attive** | La schermata Oggi mostra a quale sei e quante ne restano. |
| **Il giorno dopo l'ultima attiva** | Chiede se cominci le placebo (o la pausa) oppure un nuovo blister, se il foglietto della tua pillola spiega come saltarle. Con il blister nuovo il conteggio riparte da quel giorno e quel mese salti il ciclo. |
| **Ultimo giorno di placebo o di pausa** | Ciclo previsto. Per le pillole solo progestiniche non c'è previsione: i loro foglietti descrivono un sanguinamento irregolare. |
| **Il giorno dopo la fine del blister** | Chiede se hai cominciato un nuovo blister. Se rispondi No, te lo richiede il giorno dopo. |
| **Una settimana prima della fine dell'ultimo blister di una ricetta** | Ricorda di chiedere la nuova ricetta al medico di base. |

| Pillola | Domanda | Ciclo previsto | Nuovo blister |
|---|---|---|---|
| 24 attive + 4 placebo (Yaz) | giorno 25 | giorno 28 | giorno 29 |
| 21 attive + 7 di pausa (Yasmin) | giorno 22 | giorno 28 | giorno 29 |
| 28 attive, senza pausa (Cerazette) | nessuna | nessuno | giorno 29 |

Le previsioni per i blister successivi suppongono che tu prenda tutte le placebo o faccia tutte le pause, e ogni
risposta ricalcola le date che seguono. Ogni blister tiene lo schema con cui l'hai preso, quindi cambiare pillola non
sposta le date già registrate.

## Pillole

L'elenco contiene 81 pillole anticoncezionali autorizzate in Italia, quattro delle quali in due confezioni (21 + 7 con
pausa o con placebo). Viene dagli open data dell'AIFA, l'Agenzia Italiana del Farmaco (CC BY 4.0), ed entra nell'app
quando si compila il codice, quindi l'app non va mai in rete. Per ogni pillola lo schema, quello che il foglietto dice
sul sanguinamento e il ritardo entro cui una compressa dimenticata non riduce la protezione sono stati controllati a
mano nel suo foglietto illustrativo.

| Se la tua pillola è | Scegli |
|---|---|
| Nell'elenco | Il suo nome. Puoi cercarla per nome o per principio attivo. |
| Fuori elenco, con uno schema comune | Uno schema generico: 21 + 7 pausa, 21 + 7 placebo, 24 + 4, 26 + 2 o 28 senza pausa. |
| Fuori elenco, con un altro schema | Una pillola personalizzata: da 7 a 84 compresse attive, poi da 0 a 7 giorni di placebo o pausa. |

La pillola è sempre in alto a destra. Toccandola si aprono le sue informazioni: tipo, principi attivi, schema e, per
le pillole dell'elenco, ciclo e compressa dimenticata come li riporta il foglietto, con il link al foglietto ufficiale
sul sito dell'AIFA. Per gli schemi generici e le pillole personalizzate le informazioni rimandano al tuo foglietto.
Le informazioni non sostituiscono il parere del medico né il foglietto illustrativo.

Se cambi pillola a metà blister, l'app chiede se il cambio vale dal blister in corso o dal prossimo.

## Com'è fatta

| | |
|---|---|
| <img src="docs/screenshots/it/today.png" alt="Schermata Oggi con Yasmin: compressa attiva 15 di 21, il blister con sette giorni di pausa e le prossime date" width="270"> | <img src="docs/screenshots/it/question.png" alt="Giorno 22: la domanda su pausa o blister nuovo, con due pulsanti" width="270"> |
| *Oggi: la compressa a cui sei, il blister e le prossime date* | *Giorno 22: pausa o blister nuovo, con un tocco* |
| <img src="docs/screenshots/it/calendar.png" alt="Calendario di novembre con giorni attivi, giorni di pausa e ciclo previsto" width="270"> | <img src="docs/screenshots/it/picker.png" alt="Il pannello per scegliere la pillola, con la ricerca e l'elenco delle pillole" width="270"> |
| *Calendario: ogni blister è una fascia sul mese* | *Scelta della pillola* |
| <img src="docs/screenshots/it/info.png" alt="Informazioni su Yasmin: tipo, principi attivi, schema, ciclo, compressa dimenticata, link al foglietto e avviso" width="270"> | <img src="docs/screenshots/it/add.png" alt="Storico con blister di Yaz e di Yasmin e il pannello per aggiungere un blister passato" width="270"> |
| *Le informazioni della pillola, dal foglietto* | *Storico: aggiunta di un blister passato* |
| <img src="docs/screenshots/it/settings.png" alt="Impostazioni: pillola, orario dei promemoria, notifiche, ricetta, blister per ricetta, lingua e backup" width="270"> | <img src="docs/screenshots/it/dark.png" alt="Schermata Oggi con il tema scuro e l'avviso del ciclo saltato" width="270"> |
| *Impostazioni: pillola, promemoria, ricetta, lingua, backup* | *Tema scuro, dopo un ciclo saltato* |

| Schermata | Cosa c'è |
|---|---|
| **Oggi** | La domanda del giorno quando c'è, il blister con le compresse già prese e le prossime date in ordine: placebo o pausa, ciclo, nuovo blister, ricetta. |
| **Calendario** | Giorni attivi, di placebo e di pausa, cicli previsti e saltati, mese per mese (scorri di lato o usa le frecce per cambiare mese); toccando un giorno vedi cos'è. Sotto, l'elenco dei prossimi cicli. |
| **Storico** | I blister registrati, con le placebo o la pausa fatte o saltate e, quando ce n'è più di una, la pillola. Puoi aggiungere blister passati, modificarne data di inizio ed esito, o eliminarne uno (per qualche secondo il pulsante "Annulla" lo riporta indietro). Se un blister inizia prima che finiscano le attive di un altro, un avviso ti chiede di controllare la data. |
| **Impostazioni** | Pillola, orario dei promemoria, prova delle notifiche, orario esatto, promemoria della ricetta, blister per ricetta, lingua e backup. |

L'app segue la lingua del telefono (italiano, altrimenti inglese) e il suo tema chiaro o scuro. La lingua si può
anche scegliere nelle Impostazioni.

## Promemoria

| Notifica | Quando | Pulsanti |
|---|---|---|
| **Placebo (o pausa) o blister nuovo?** | Il giorno dopo l'ultima attiva, ripetuta i due giorni seguenti finché non rispondi. Solo per le pillole il cui foglietto spiega come saltarle | Placebo o Pausa, Blister nuovo |
| **Nuovo blister** | Il giorno dopo la fine del blister, per quattro giorni | Sì, No |
| **Ciclo previsto oggi** | L'ultimo giorno di placebo o di pausa | |
| **Questo mese salti il ciclo** | Il giorno in cui sarebbe arrivato il ciclo saltato | |
| **Ricetta dal medico** | Una settimana prima della fine dell'ultimo blister coperto dalla ricetta (due blister, se non lo cambi nelle Impostazioni) | |

Le notifiche sono locali, senza server e senza connessione. L'app programma i 100 giorni successivi nelle sveglie di
Android, che le mostrano anche ad app chiusa, e dopo un riavvio il plugin delle notifiche le riprogramma. A ogni
apertura dell'app l'elenco si allunga, quindi i promemoria finiscono solo se non la apri per più di tre mesi.

Su Android 14 e successivi i promemoria possono arrivare con qualche minuto di ritardo finché non premi **Consenti**
alla voce "Orario esatto" nelle Impostazioni dell'app.

## Installazione

| Dove | Cosa succede |
|---|---|
| **GitHub** | A ogni push su `main` parte [`build-apk.yml`](.github/workflows/build-apk.yml): test, APK di release e una nuova versione nelle [Releases](https://github.com/FrancescoPazz/blisterly/releases/latest), con tag `v2.0.N` e il file `blisterly-N.apk`, dove N è il numero della build. Una build dura circa quattro minuti. |
| **Sul telefono** | Apri l'[ultima release](https://github.com/FrancescoPazz/blisterly/releases/latest) nel browser del telefono e scarica l'APK; non serve un account GitHub. Android chiede il permesso di installare app da quel browser, e Play Protect può segnalare l'app come sconosciuta perché non arriva dal Play Store. |
| **Aggiornamenti** | Ogni versione 2.x si installa sopra la precedente senza perdere i dati: la chiave di firma è sempre la stessa e il numero di versione cresce con la build. |

### Se usavi Diario Yaz

Le versioni 1.x si chiamavano Diario Yaz e funzionavano solo con Yaz. Blisterly ha un nuovo identificativo, quindi
Android la installa come un'app separata che da sola non vede i vecchi dati:

1. In Diario Yaz apri Impostazioni › Backup e premi Copia.
2. Installa Blisterly e, nella prima schermata, scegli "Ho un backup da ripristinare". Incolla il testo e conferma.
3. I blister arrivano come blister di Yaz. Se ora prendi un'altra pillola, sceglila nelle Impostazioni: l'app chiede
   se il cambio vale dal blister in corso o dal prossimo.
4. Disinstalla Diario Yaz, altrimenti riceverai i promemoria da tutte e due le app.

## Sviluppo

Servono Node.js 24, JDK 21 e l'SDK Android, che si installa con Android Studio. Capacitor 9 compila per Java 21: con
`JAVA_HOME` su Java 17 Gradle si ferma.

```bash
npm install      # una volta sola
npm test         # calcoli sulle date, traduzioni e contrasto dei colori
npm run check    # tutto prima di un commit: test, codice inutilizzato, percorsi dell'utente in Chromium, accessibilità
npm run build    # crea www/; aprendo www/index.html vedi l'interfaccia nel browser, senza notifiche
npm run sync     # build e copia di www/ nel progetto Android
npm run open     # apre android/ in Android Studio
```

Dopo ogni modifica in `src/` lancia `npm run sync`, poi in Android Studio premi Run ▶ con il telefono collegato via
USB (debug USB attivo) o con un emulatore.

Senza Android Studio, l'APK di debug si compila con `npm run apk` su macOS e Linux. Su Windows npm esegue gli script
con `cmd`, che non riconosce `./gradlew`, quindi da PowerShell:

```powershell
$env:JAVA_HOME = "C:\percorso\del\jdk-21"
npm run sync
cd android; .\gradlew.bat assembleDebug
```

Il file finisce in `android/app/build/outputs/apk/debug/app-debug.apk`. Con il telefono collegato lo installi con
`adb install -r` seguito dal percorso (`adb` è nella cartella `platform-tools` dell'SDK); `-r` sostituisce la versione
installata e conserva i dati.

Una build locale ha numero di versione 1, e Android non la installa sopra una versione scaricata da GitHub, che ha un
numero più alto. Per provarla su un telefono che ha già l'app da GitHub bisogna disinstallare l'app, dopo aver fatto
un backup, oppure usare un emulatore.

<details>
<summary><b>Traduzioni</b></summary>

Tutti i testi stanno in [`src/i18n.js`](src/i18n.js), un blocco per lingua con le stesse chiavi, notifiche comprese.
`npm test` fallisce se a una delle due lingue manca una chiave, se una notifica esce senza titolo o senza testo, o se
un principio attivo dell'elenco delle pillole non ha un nome. La lingua è quella scelta nelle Impostazioni; con
Automatica è l'italiano se il telefono è in italiano e l'inglese in tutti gli altri casi. Cambiando lingua anche le
notifiche vengono riprogrammate con i nuovi testi.

</details>

<details>
<summary><b>Struttura del progetto</b></summary>

| Percorso | Contenuto |
|---|---|
| `src/logic.js` | Calcoli: giorno del blister, placebo e pause, cicli previsti e saltati, ricetta, programma delle notifiche, risposte, cambio di pillola |
| `src/pills.js` | Le pillole che l'app conosce: l'elenco, gli schemi generici e la pillola personalizzata |
| `src/catalog.js` | L'elenco delle pillole in forma compatta, generato da `npm run pills` (non si modifica a mano) |
| `src/i18n.js` | Testi in italiano e inglese, formati delle date |
| `src/app.js` | Stato, pulsanti e gesti, salvataggio sul telefono, disegno dello schermo |
| `src/views.js`, `src/dialogs.js` | Le quattro sezioni e la prima schermata; i fogli e i dialog (HTML, senza DOM) |
| `src/icons.js` | Le icone Material Symbols usate dall'app |
| `src/reminders.js` | Le notifiche da programmare, e quelle di Android tenute allineate |
| `src/checks.js`, `src/store.js` | Controlli sulle date inserite, lettura del diario salvato |
| `src/index.html`, `src/styles.css` | Pagina e stile, con i token di colori, forme, spazi e movimento in cima al CSS |
| `scripts/pills.mjs`, `scripts/pills-checked.json` | Crea l'elenco delle pillole dagli open data AIFA, solo con le pillole controllate a mano nel foglietto |
| `scripts/catalog-format.mjs` | La forma compatta di `src/catalog.js` |
| `scripts/test-logic.mjs` | Test (`npm test`) |
| `scripts/test-contrast.mjs` | Controllo del contrasto nel tema chiaro e scuro (`npm test`) |
| `scripts/test-e2e.mjs`, `scripts/golden/` | Percorsi dell'utente in Chromium e l'HTML salvato di ogni schermata (`npm run test:e2e`) |
| `scripts/unused.mjs` | Cerca export e testi che nessuno usa (`npm run check`) |
| `scripts/bench.mjs` | Peso di ogni modulo nel bundle e velocità dei calcoli |
| `scripts/build.mjs` | Crea la cartella `www/` che va nell'app (minificata) |
| `scripts/subset-font.py`, `src/fonts/` | Riduce Roboto Flex all'alfabeto latino e agli assi usati dall'app (Python, si lancia a mano) |
| `scripts/shots.mjs` | Screenshot e misure con Playwright, anche quelli di questo README (`--readme`) |
| `assets/` | Icona e schermata di avvio, disegnate da `scripts/draw-icons.py`; `npm run icons` ne ricava i file Android |
| `docs/` | Logo e screenshot di questo README; in `docs/design/` ci sono le note della riprogettazione, in `docs/optimization/` quelle dell'ottimizzazione del codice |
| `android/` | Progetto Android generato da Capacitor |
| `.github/workflows/build-apk.yml` | Build dell'APK su GitHub |

</details>

<details>
<summary><b>Firma</b></summary>

`android/app/build.gradle` firma le build di debug e di release con la chiave dell'app, che **non** è nel repository.
Su GitHub il workflow la legge da quattro secret del repository (Settings › Secrets and variables › Actions):

| Secret | Contenuto |
|---|---|
| `SIGNING_KEYSTORE_BASE64` | il file keystore codificato in base64 (`base64 -w0 blisterly.keystore`) |
| `SIGNING_STORE_PASSWORD` | la password del keystore |
| `SIGNING_KEY_ALIAS` | l'alias della chiave |
| `SIGNING_KEY_PASSWORD` | la password della chiave |

Per un APK firmato sul computer, crea `android/keystore.properties` (escluso da git) con `storeFile` (un percorso
assoluto, o relativo a `android/app`), `storePassword`, `keyAlias` e `keyPassword`. Senza quel file le build locali
usano la chiave di debug standard di Android. Se la chiave cambia, Android rifiuta l'aggiornamento: l'app va
disinstallata e i dati si perdono, a meno di averne fatto un backup.

</details>

<details>
<summary><b>Elenco delle pillole</b></summary>

`npm run pills` scarica `confezioni_fornitura.csv` e `PA_confezioni.csv` dagli open data AIFA
(`https://drive.aifa.gov.it/farmaci/`) e scrive `src/catalog.js`; `npm run pills <cartella>` legge invece i due file
da una cartella. Tiene le confezioni di compresse autorizzate con codice ATC G03AA, G03AB o G03AC, le raggruppa per
nome e numero di compresse, e lascia fuori ogni prodotto che non è in `scripts/pills-checked.json`, elencandolo perché
venga controllato. Ogni voce di quel file riporta quello che dice il foglietto illustrativo: il ritardo massimo in ore
per una compressa dimenticata, se spiega come ritardare il ciclo saltando placebo o pausa, e il tipo di sanguinamento.

</details>

L'app usa [Capacitor 9](https://capacitorjs.com) con i plugin ufficiali `@capacitor/preferences` per il salvataggio,
`@capacitor/local-notifications` per i promemoria con i pulsanti e `@capacitor/app` per aggiornare la pagina quando
l'app torna in primo piano. L'interfaccia mantiene la struttura di Material 3 (ruoli colore, barre, fogli, finestre di dialogo) con un aspetto
suo, "carta e lamina": colori caldi di carta e inchiostro, un solo accento color frutti di bosco (`#962A4B`) e il
blister di Oggi disegnato con compresse e alveoli vuoti. Le icone sono Material Symbols e il font è Roboto Flex, ridotto
a quello che serve all'app e incluso così l'app funziona anche offline. Le scelte di design sono spiegate in
`docs/design/`.

## Domande frequenti

<details>
<summary><b>L'app manda i miei dati da qualche parte?</b></summary>

No. I dati stanno nelle preferenze dell'app su Android e il codice non fa richieste di rete. Anche le notifiche sono
programmate sul telefono. Il backup di Android sull'account Google lascia fuori il diario. I dati restano se chiudi
l'app o riavvii il telefono e spariscono solo se la disinstalli.

</details>

<details>
<summary><b>Un promemoria è arrivato con qualche minuto di ritardo. Perché?</b></summary>

Da Android 14 il sistema può ritardare le sveglie delle app che non hanno il permesso "orario esatto". Apri le
Impostazioni dell'app e premi **Consenti** alla voce "Orario esatto".

</details>

<details>
<summary><b>Cambio telefono. Come tengo lo storico?</b></summary>

Nelle Impostazioni apri Backup e copia il testo. Sul nuovo telefono la prima schermata ha "Ho un backup da
ripristinare": incolla lì il testo.

Sotto Backup le Impostazioni mostrano il giorno dell'ultima copia e avvisano se da allora il diario è cambiato, così
sai quando è il momento di farne una nuova.

Se configuri il nuovo telefono trasferendo tutto direttamente da quello vecchio, da Android 9 il diario può arrivare
insieme al resto, ma non tutti i telefoni lo fanno: copia comunque il backup.

</details>

<details>
<summary><b>L'app dice che non riesce a leggere i dati salvati.</b></summary>

L'app riparte vuota ma tiene una copia dei dati non leggibili: apri Backup (dalla prima schermata o dalle Impostazioni)
e copia il testo sotto "Dati salvati non leggibili". Può servire a recuperare i blister; eliminala quando non ti serve
più.

</details>

<details>
<summary><b>Il promemoria della ricetta cade nel blister sbagliato.</b></summary>

L'app non sa quando hai preso l'ultima ricetta, quindi conta dal primo blister del diario. Nelle Impostazioni,
**Sposta** alla voce "Ricetta dal medico" lo porta al blister accanto, e tutti i promemoria successivi si adeguano.

</details>

<details>
<summary><b>La mia pillola non è nell'elenco.</b></summary>

Scegli lo schema generico che corrisponde al tuo blister, oppure una pillola personalizzata con il suo numero di
compresse attive e di giorni di placebo o pausa. Alcune pillole sono escluse di proposito: Aglae e Dailyprev (il
foglietto non si poteva scaricare dall'AIFA quando l'elenco è stato creato), Soraya (il foglietto descrive uno schema
prolungato flessibile, da 24 a 120 giorni) e Seasonique (84 + 7, dove le ultime sette compresse non sono placebo).
Sono escluse anche le confezioni 21 + 7 con placebo di Briladona Trifase, perché il foglietto descrive solo quella da
21 compresse.

</details>

Le previsioni e le informazioni sulle pillole non sostituiscono le indicazioni del medico o del foglietto illustrativo.
