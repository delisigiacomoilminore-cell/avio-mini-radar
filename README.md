# Avio Mini Radar — The Sky Over Alessandria

Tracker aereo live in stile **minimalista retro-aviation**: una Web App / PWA completa che mostra in tempo reale gli aerei sopra Alessandria (o qualsiasi altra città), con la foto reale dell'aeromobile, i dati di volo e un allarme di stallo.

Funziona anche come **estensione Chrome (Manifest V3)**.

## Cosa fa

- **Radar live multi-sorgente**: dati da OpenSky Network (sorgente primaria, senza problemi CORS su Safari iOS e GitHub Pages) arricchiti dal feed Flightradar24 (rotte, matricole, modelli).
- **Aggiornamento automatico ogni 15 secondi**, voli ordinati dal più vicino al più lontano rispetto alla stazione.
- **Foto reale dell'aeromobile** da Planespotters.net (prima per matricola esatta, poi per modello), con badge `REG:` e credito del fotografo. Tocca la foto per passare al volo successivo.
- **Allarme stallo**: se un aereo sopra i 3.000 m scende sotto i 135 nodi, appare una barra rossa lampeggiante "STALL ALERT" con segnale acustico (Web Audio, attivabile/disattivabile).
- **Impostazioni**: tocca il titolo o l'orologio per cambiare città, latitudine, longitudine e raggio (default Alessandria, 44.9125, 8.6152, 45 km), con preset rapidi (Alessandria, Milano MXP, Torino TRN, Genova GOA, Roma FCO), pulsante "Test Stallo" e sezione per l'account Flightradar24.
- **Pulsante "✈ SEGUI [CALLSIGN]"** giallo che apre il volo su Flightradar24.com.
- **Dizionari integrati**: compagnie (prefissi ICAO), modelli di aereo e aeroporti (codici IATA) con nomi in chiaro.

## File del progetto

| File | Descrizione |
|---|---|
| `index.html` | Struttura della Web App (cielo 70% / footer 30%) |
| `style.css` | Stile retro-aviation, nuvole animate, layout 100dvh |
| `app.js` | Tutta la logica: radar, foto, allarme, impostazioni, dizionari |
| `manifest.webmanifest` | Manifest PWA (installabile su iPhone) |
| `icon.svg` | Icona dell'app |
| `manifest.json` | Manifest dell'estensione Chrome (Manifest V3) |
| `bg.js` | Service worker dell'estensione (fetch con cookie/sessione FR24) |

Nessun passaggio di build: sono solo file statici con percorsi relativi.

## Attivare GitHub Pages

1. Su GitHub crea un nuovo repository chiamato **`avio-mini-radar`** (pubblico).
2. Carica tutti i file di questa cartella nella radice del repository (branch `main`).
3. Vai su **Settings → Pages**.
4. In **Build and deployment → Source** scegli **Deploy from a branch**.
5. Seleziona il branch **`main`** e la cartella **`/ (root)`**, poi **Save**.
6. Dopo circa un minuto l'app sarà online all'indirizzo:
   `https://<tuo-username>.github.io/avio-mini-radar/`

## Installarla su iPhone (Aggiungi alla schermata Home)

1. Apri l'indirizzo GitHub Pages in **Safari** (non in Chrome o in-app browser).
2. Tocca il pulsante **Condividi** (il quadrato con la freccia in alto).
3. Scorri e tocca **"Aggiungi alla schermata Home"**.
4. Tocca **Aggiungi** in alto a destra.
5. L'icona "Avio Radar" apparirà sulla Home: si apre a schermo intero come un'app, senza barra di Safari.

> Suggerimento: alla prima apertura, tocca il titolo per verificare che città e raggio siano quelli giusti. L'allarme sonoro parte solo dopo che hai toccato lo schermo almeno una volta (è una regola di Safari).

## Caricarla come estensione su Google Chrome

1. Apri Chrome e vai su `chrome://extensions`.
2. Attiva **Modalità sviluppatore** in alto a destra.
3. Clicca **"Carica estensione non pacchettizzata"**.
4. Seleziona la cartella di questo progetto (quella che contiene `manifest.json`).
5. Clicca l'icona dell'estensione nella barra degli strumenti: l'app si apre in un popup.
6. Come estensione, il feed Flightradar24 viene caricato direttamente con la tua sessione/cookie FR24 (senza proxy).

> Nota: se Chrome mostra un avviso, è normale per le estensioni caricate manualmente. Per usarla come pagina web normale, apri invece `index.html` o usa GitHub Pages.

## Note sulle API

- **OpenSky Network** (`opensky-network.org`): gratuita, senza chiave, e con CORS aperto: è la sorgente principale. Ha un limite di richieste (circa 400 al giorno per gli utenti anonimi): l'app fa una richiesta ogni 15 secondi, quindi in uso continuativo il limite può essere raggiunto. In quel caso l'app continua a provare e mostra l'ultimo dato disponibile.
- **Flightradar24** (`data-cloud.flightradar24.com`): feed pubblico non ufficiale. Sul web l'app prova prima il collegamento diretto e poi, se serve, un proxy CORS pubblico (`api.allorigins.win`, poi `corsproxy.io`). Come estensione Chrome il feed viene letto direttamente dal service worker con i tuoi cookie.
- **Planespotters.net** (`api.planespotters.net/pub/photos/...`): endpoint pubblico delle foto. Di solito funziona senza chiave. Se in futuro dovesse richiederla, inseriscila nelle impostazioni dell'app (campo "Chiave API Planespotters.net"): viene salvata solo nel `localStorage` del tuo dispositivo. Se la foto non è disponibile, l'app mostra un riquadro con il modello dell'aereo e una nota, senza rompersi.

## Compatibilità

- **GitHub Pages / qualsiasi hosting statico**: sì, percorsi relativi, nessun build.
- **Safari su iOS (iPhone 7 / iOS 15)**: sì, layout con fallback `100vh` prima di `100dvh`, `fetch` standard, sintassi JavaScript compatibile.
- **Chrome (desktop e Android)**: sì, anche come estensione Manifest V3.

## Licenza

Progetto personale, uso non commerciale. I dati di volo appartengono ai rispettivi servizi (OpenSky Network, Flightradar24, Planespotters.net): rispetta i loro termini d'uso.
