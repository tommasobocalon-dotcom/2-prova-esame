# Spiegazione passo passo del progetto

Diario di tutto quello che è stato fatto, per sapere **cosa**, **dove** e **perché**.
Aggiornato prima di ogni commit.

Ogni voce indica:
- **File / righe**: dove si trova
- **Cosa**: cosa è stato fatto
- **Collegato con**: con quali altre parti del progetto interagisce
- **Perché**: il motivo della scelta (e quale regola della traccia soddisfa)

Indice:
1. [DOCUMENTAZIONE](#documentazione)
2. [DOCKER](#docker)
3. [DATABASE](#database)
4. [BACKEND](#backend)
5. [FRONTEND](#frontend)

---

## DOCUMENTAZIONE

### D1. Direttive del progetto — 09/12/2026
- **File / righe**: `CLAUDE.md` (tutto il file)
- **Cosa**: regole di lavoro: workflow controllo → commit → push, stack, struttura, requisiti della traccia, regole Docker.
- **Collegato con**: `prd.md` (dettagli), `SPIEGAZIONE.md` (questo file).
- **Perché**: avere in un posto solo le regole da rispettare a ogni passo, così nessuna regola della traccia viene dimenticata.

### D2. Documento dei requisiti (PRD) — 09/12/2026
- **File / righe**: `prd.md` (tutto il file)
- **Cosa**: traduzione della traccia in specifiche: ruoli, user story, modello dati, API, validazioni, sicurezza, pagine, seed, piano di sviluppo, criteri di accettazione.
- **Collegato con**: tutto il progetto; il piano di sviluppo (sezione 13) decide l'ordine dei passi.
- **Perché**: la traccia lascia libere molte scelte (nomi, endpoint, come calcolare "Scaduto"...). Il PRD le fissa una volta per tutte.

### D3. Diario `SPIEGAZIONE.md` — 09/12/2026
- **File / righe**: `SPIEGAZIONE.md` (questo file); regola in `CLAUDE.md` (punto 4 del workflow e sezione "SPIEGAZIONE.md").
- **Cosa**: registro di ogni parte del progetto con file, righe, collegamenti e motivi. Viene aggiornato prima di ogni commit.
- **Collegato con**: `CLAUDE.md`, che obbliga ad aggiornarlo; `prd.md`, che lo elenca nella struttura del progetto.
- **Perché**: all'esame devo saper spiegare cosa ho fatto e perché. Il diario lo tiene in ordine passo per passo.

### D4. README — 09/12/2026
- **File / righe**: `README.md`
  - righe 1–11: cos'è l'applicazione e con quali tecnologie è fatta;
  - righe 15–43: requisiti (solo Docker), comandi di avvio, indirizzi dei servizi (web, API, **Swagger**, pgAdmin), comandi utili;
  - riga 7: indirizzi online (frontend e Swagger);
  - righe 45–56: **credenziali di test** (referente e tre dipendenti, password `Password123!`);
  - righe 58–62: dati di prova (corso non attivo, corso eliminabile, assegnazioni in tutti gli stati);
  - righe 64–69: come provare le API in Swagger con il pulsante Authorize;
  - righe 71–81: funzionalità per ruolo e pagina;
  - righe 83–92: regole applicate nel backend con gli status HTTP;
  - righe 94–110: struttura delle cartelle; righe 112–136: deploy su Render e Neon.
- **Collegato con**: `.env.example` e `docker-compose.yml` (avvio e porte), `db/seed.sql` (credenziali e dati), `api/openapi.json` (Swagger), `SPIEGAZIONE.md` (dettagli).
- **Perché**: la consegna chiede un README con istruzioni di avvio, URL dello strumento di test delle API e **credenziali degli utenti di test**. È la prima cosa che legge l'esaminatore: gli permette di avviare e provare tutto senza chiedere niente.

### D5. Domande per l'orale — 09/12/2026
- **File / righe**: `DOMANDE_ORALE.md` (tutto il file): 51 domande con risposta in 9 sezioni (architettura, autenticazione e ruoli, registrazione, corsi, assegnazioni, statistiche, database, frontend, trabocchetti). Le risposte sono nascoste in blocchi `<details>` apribili.
- **Cosa**: per ogni domanda la risposta indica **file e righe** del codice, cosa fa, quale regola della traccia soddisfa e quale status HTTP risponde.
- **Collegato con**: tutto il codice del backend e del frontend; questo diario (`SPIEGAZIONE.md`) per i dettagli. I numeri di riga valgono per il commit `b7cb1f6`.
- **Perché**: l'orale vale il 25% del voto (griglia: "Individuazione del codice" e "Comprensione del codice", peso 2 ciascuna). Allenarsi a trovare e spiegare il codice è il modo più efficace per prendere quei punti.

---

## DOCKER

### K1. Perché Docker
Docker esegue ogni parte dell'app (database, backend, frontend) in un **container** già configurato.
- un solo comando avvia tutto: `docker compose up -d --build`;
- chi valuta non deve installare PostgreSQL né Node.js;
- stesso ambiente su ogni computer e sul server;
- il database si crea da solo con tabelle e dati di prova, e si azzera con `docker compose down -v`.

### K2. File `docker-compose.yml` — 09/12/2026
- **File / righe**: `docker-compose.yml`
  - righe 4–23: servizio `db` (PostgreSQL 16)
  - righe 25–38: servizio `api` (backend Node.js)
  - righe 40–47: servizio `web` (frontend con Nginx)
  - righe 49–64: servizio `pgadmin` (interfaccia grafica per il DB)
  - righe 66–67: volume `pgdata`
- **Cosa**: descrive i 4 container e come comunicano.
- **Collegato con**:
  - righe 17–18 → montano `db/schema.sql` e `db/seed.sql` come script di avvio di PostgreSQL (eseguiti solo a database vuoto);
  - riga 31 → `DATABASE_URL` usato da `api/src/db.js`; l'host è `db`, cioè il nome del servizio;
  - riga 26 → costruisce l'immagine da `api/Dockerfile`;
  - riga 47 → pubblica la cartella `web/`;
  - riga 62 → `db/pgadmin/servers.json` (connessione pgAdmin già pronta);
  - tutte le `${...}` → valori presi da `.env`.
- **Perché**:
  - `healthcheck` (righe 19–23) + `depends_on: condition: service_healthy` (righe 36–38): il backend parte solo quando il DB è pronto, altrimenti andrebbe in errore all'avvio;
  - volume `pgdata`: i dati restano anche se il container viene riavviato;
  - porta DB 5434 (non 5432): sul computer giravano già altri PostgreSQL sulle porte 5432 e 5433.

### K3. Configurazione `.env.example` e `.gitignore` — 09/12/2026
- **File / righe**: `.env.example` (righe 1–11), `.gitignore` (righe 1–3)
- **Cosa**: elenco delle variabili (utente DB, password, porte, segreto JWT...). `.env` è la copia reale e **non** viene committato.
- **Collegato con**: `docker-compose.yml` legge `.env` automaticamente.
- **Perché**: password e segreti non devono finire su GitHub. `.env.example` mostra quali variabili servono, senza valori reali.

### K4. Immagine del backend `api/Dockerfile` — 09/12/2026
- **File / righe**: `api/Dockerfile` righe 1–11, `api/.dockerignore`
- **Cosa**: parte da Node 20 (riga 1), installa le dipendenze (righe 5–6), copia il codice (riga 8), avvia `src/server.js` (riga 11).
- **Collegato con**: `docker-compose.yml` riga 26; `api/package.json` e `api/package-lock.json`.
- **Perché**: copiare prima solo `package*.json` permette a Docker di riusare le dipendenze già installate quando cambia solo il codice, quindi la ricostruzione è più veloce. `npm ci` installa le versioni esatte del lock file.

### K5. Deploy su Render (API e frontend) e Neon (database) — 09/12/2026
- **File / righe**:
  - `render.yaml` (nuovo, nella cartella principale): **Blueprint** di Render, cioè la descrizione di cosa creare online.
    - righe 7–24: servizio API `api-academy-tommaso-bocalon`: regione Francoforte come il database Neon (riga 11), parte dalla cartella `api` (riga 12), installa con `npm ci` (riga 13), avvia con `npm start` (riga 14), controlla che risponda su `/api/health` (riga 15);
      - righe 19–20: `DATABASE_URL` con `sync: false` → Render la chiede durante la creazione e si incolla la connection string di **Neon**: la password del database non finisce né nel codice né su GitHub;
      - righe 21–22: `JWT_SECRET` **generato da Render** (`generateValue`);
      - righe 23–24: `CORS_ORIGIN` = indirizzo del frontend online;
    - righe 27–31: frontend `academy-tommaso-bocalon` come **sito statico**: pubblica la cartella `web/` così com'è (nessuna build).
  - Database su **Neon** (progetto `academy-tommaso-bocalon`, PostgreSQL 16, regione Francoforte, piano free), database `academy`: tabelle e dati caricati una volta eseguendo `db/schema.sql` e `db/seed.sql` nel SQL Editor di Neon. Verifica: 4 utenti, 6 corsi, 22 assegnazioni, 5 scadute.
  - `web/js/api.js` righe 2–4: l'indirizzo dell'API dipende da dove gira la pagina: `localhost` → `http://localhost:3000/api`, altrimenti l'API su Render.
  - `api/openapi.json` riga 8: `"servers": [{ "url": "/" }]` → Swagger chiama le API sullo **stesso indirizzo** da cui è aperto, quindi funziona sia in locale sia online (prima puntava sempre a `localhost:3000`).
  - `README.md` sezione "Deploy su Render": indirizzi online e passi per ripetere il deploy.
- **Collegato con**: `api/src/server.js` (usa `PORT`, impostata da Render), `api/src/db.js` (`DATABASE_URL`; la stringa di Neon contiene `sslmode=require`, quindi `pg` usa una connessione cifrata), `api/src/auth.js` (`JWT_SECRET`), `api/src/app.js` riga 9 (`CORS_ORIGIN`).
- **Perché**:
  - la traccia assegna punteggio aggiuntivo al deployment, con **nome e cognome nell'URL** (`academy-tommaso-bocalon.onrender.com`);
  - Neon per il database: il PostgreSQL gratuito di Neon **non scade**, quello gratuito di Render sì; in più Neon ha un editor SQL nel browser per caricare schema e seed;
  - con il Blueprint la configurazione di Render è in un file del repository: si rifà il deploy uguale in pochi clic;
  - su Render e Neon non c'è Docker Compose: i servizi del `docker-compose.yml` diventano un servizio Node e un sito statico su Render più un database su Neon. Gli script di `docker-entrypoint-initdb.d` non esistono, per questo schema e seed si eseguono una volta a mano.
- **Come è stato fatto**: progetto Neon creato e schema + seed eseguiti nel SQL Editor; su Render **New → Blueprint** dal repository, `DATABASE_URL` incollata dalla finestra "Connect" di Neon (database `academy`, connection pooling), poi **Deploy Blueprint**.
- **Indirizzi**: frontend https://academy-tommaso-bocalon.onrender.com · API https://api-academy-tommaso-bocalon.onrender.com/api · Swagger https://api-academy-tommaso-bocalon.onrender.com/api-docs
- **Test fatto** (online): `/api/health` → database connesso; CORS consentito solo dal frontend; login errato 401; referente vede 6 corsi e 22 assegnazioni; dipendente su `/api/corsi` 403; Mario con `dipendente_id=3` vede solo le sue 10; eliminazione di un corso con assegnazioni 409; statistiche con 67% / 100% / 33%; Swagger 200; dal browser login del referente → dashboard 10 / 10 / 5 e pagina statistiche corretta.
- **Limiti del piano gratuito**: l'API su Render si sospende dopo 15 minuti senza richieste (la prima risposta può impiegare circa un minuto); anche Neon sospende il database quando non è usato, ma si riattiva da solo in pochi secondi.

---

## DATABASE

Tutto in `db/schema.sql`. Le tabelle sono in ordine di dipendenza: una tabella può riferirsi solo a tabelle già create.

```
utenti ◄──────────── assegnazioni ────────────► corsi ────► categorie
        dipendente_id              corso_id          categoria_id
```

### DB1. Tabella `utenti` — 09/12/2026
- **File / righe**: `db/schema.sql` righe 2–10
- **Cosa**: tabella unica per dipendenti e referenti, distinti dal campo `ruolo`.
  - riga 3 `id SERIAL PRIMARY KEY` → id generato automaticamente;
  - riga 6 `email ... NOT NULL UNIQUE` → obbligatoria e senza duplicati;
  - riga 7 `password VARCHAR(255)` → contiene l'**hash bcrypt**, non la password;
  - righe 8–9 `ruolo ... DEFAULT 'DIPENDENTE' CHECK (...)` → solo `DIPENDENTE` o `REFERENTE`.
- **Collegato con**: `assegnazioni.dipendente_id` (riga 32) punta a `utenti.id`.
- **Perché**:
  - la traccia chiede "email obbligatoria e univoca" e "password non vuota";
  - `UNIQUE` da solo accetta più email NULL, per questo serve anche `NOT NULL`;
  - hash bcrypt: è irreversibile e ha il salt, quindi se il DB viene rubato le password restano illeggibili. L'hash è lungo 60 caratteri; 255 lascia margine per algoritmi futuri;
  - `SERIAL` e non `AUTO_INCREMENT`: `AUTO_INCREMENT` è sintassi MySQL, non PostgreSQL;
  - nomi in minuscolo: PostgreSQL converte comunque in minuscolo i nomi senza virgolette.

### DB2. Tabella `categorie` — 09/12/2026
- **File / righe**: `db/schema.sql` righe 13–16
- **Cosa**: elenco delle categorie, con `nome` univoco (riga 15).
- **Collegato con**: `corsi.categoria_id` (riga 23) punta a `categorie.id`.
- **Perché**: se la categoria fosse testo libero dentro ogni corso, "Sicurezza", "sicurezza" e "Sicureza" sarebbero 3 categorie diverse, e filtri e statistiche per categoria verrebbero sbagliati. Con una tabella dedicata ogni categoria esiste una volta sola.

### DB3. Tabella `corsi` — 09/12/2026
- **File / righe**: `db/schema.sql` righe 19–27
- **Cosa**: catalogo dei corsi.
  - riga 21 `CHECK (trim(titolo) <> '')` → titolo non vuoto né di soli spazi;
  - riga 22 `descrizione TEXT` → facoltativa;
  - riga 23 `categoria_id ... REFERENCES categorie(id)` → **chiave esterna**;
  - riga 24 `CHECK (durata_ore > 0)` → durata positiva; `NUMERIC(5,2)` permette valori come 1,5 ore;
  - righe 25–26 `obbligatorio` / `attivo` → booleani; un corso nuovo nasce attivo e non obbligatorio.
- **Collegato con**: `categorie` (riga 23); `assegnazioni.corso_id` (riga 31) punta a `corsi.id`.
- **Perché**:
  - la traccia chiede "titolo obbligatorio", "categoria obbligatoria", "durata maggiore di zero";
  - la chiave esterna impedisce di usare una categoria inesistente e di cancellare una categoria ancora usata da un corso;
  - `attivo` serve per la regola "un corso non attivo non può essere usato per nuove assegnazioni".

### DB4. Tabella `assegnazioni` — 09/12/2026
- **File / righe**: `db/schema.sql` righe 29–40
- **Cosa**: collega un corso a un dipendente.
  - riga 31 `corso_id ... REFERENCES corsi(id)` → chiave esterna verso il corso;
  - riga 32 `dipendente_id ... REFERENCES utenti(id)` → chiave esterna verso l'utente;
  - riga 33 `DEFAULT CURRENT_DATE` → se non indicata, la data di assegnazione è oggi;
  - righe 35–36 `stato ... CHECK (IN ...)` → solo `Assegnato`, `Completato`, `Scaduto`, `Annullato`;
  - riga 37 `data_completamento` → senza `NOT NULL`, resta vuota finché il corso non è completato;
  - riga 38 `CHECK (data_scadenza >= data_assegnazione)`;
  - riga 39 `CHECK (data_completamento IS NULL OR data_completamento >= data_assegnazione)`.
- **Collegato con**: `corsi` (riga 31), `utenti` (riga 32).
- **Perché**:
  - riga 31: la chiave esterna soddisfa da sola la regola "un corso non può essere eliminato se ha assegnazioni collegate". PostgreSQL rifiuta il `DELETE` di un corso ancora usato, senza scrivere altro codice;
  - righe 35–39: sono le validazioni della traccia su stato e date, controllate direttamente dal database come ultima difesa (il backend le ricontrollerà per dare messaggi chiari);
  - riga 39: `IS NULL OR ...` traduce il "se presente" della traccia: data vuota va bene, data presente deve venire dopo l'assegnazione;
  - i `CHECK` su più colonne si scrivono come righe a parte, dopo le colonne.

### DB5. View `v_assegnazioni` (stato "Scaduto") — 09/12/2026
- **File / righe**: `db/schema.sql` righe 43–49
  - riga 43 `CREATE VIEW v_assegnazioni AS` → crea una "tabella virtuale": una query salvata con un nome, senza dati propri;
  - riga 44 `SELECT a.*` → prende tutte le colonne di `assegnazioni` (`a` è l'alias della tabella);
  - righe 45–48 `CASE WHEN ... THEN 'Scaduto' ELSE a.stato END AS stato_effettivo` → aggiunge la colonna `stato_effettivo`: se lo stato è `Assegnato` **e** la scadenza è prima di oggi (`CURRENT_DATE`) mostra `Scaduto`, altrimenti lo stato salvato;
  - riga 49 `FROM assegnazioni a` → i dati vengono dalla tabella `assegnazioni`.
- **Collegato con**: tabella `assegnazioni` (righe 29–40). In futuro tutte le **letture** del backend (liste, filtri, statistiche) useranno `v_assegnazioni` e `stato_effettivo`; le **scritture** (inserire, completare, annullare) restano sulla tabella `assegnazioni`.
- **Perché**:
  - nessuno cambia lo stato quando la scadenza passa: la view lo calcola da sola a ogni lettura, quindi è sempre aggiornato alla data di oggi;
  - meglio di un programma notturno che aggiorna gli stati: niente codice in più e niente stati sbagliati fra un passaggio e l'altro;
  - il dato salvato non viene toccato: se il referente sposta la scadenza in avanti, l'assegnazione torna `Assegnato` da sola;
  - serve anche `stato = 'Assegnato'` nella condizione: un corso `Completato` o `Annullato` con scadenza passata non deve diventare `Scaduto`.
- **Test fatto**: 4 assegnazioni di prova con scadenza futura, scadenza passata, completata e annullata. Solo quella "Assegnato" con scadenza passata risulta `Scaduto`.

### DB6. Caricamento dello schema nel database — 09/12/2026
- **File / righe**: nessun file modificato; comandi `docker compose down -v` e `docker compose up -d`.
- **Cosa**: cancellato il volume del database (era vuoto) e riavviato. PostgreSQL ha trovato il volume vuoto ed eseguito `schema.sql`; ora il DB contiene le 4 tabelle e la view.
- **Collegato con**: `docker-compose.yml` righe 17–18 (gli script montati in `/docker-entrypoint-initdb.d`).
- **Perché**: gli script di avvio di PostgreSQL girano **solo a volume vuoto**. Ogni volta che cambiano `schema.sql` o `seed.sql` bisogna rifare `down -v` + `up` (cancella i dati del DB).

### DB7. Dati di prova `seed.sql` — 09/12/2026
- **File / righe**: `db/seed.sql`
  - righe 1–8: intestazione; tutti gli utenti di prova hanno password `Password123!`;
  - riga 10 `BEGIN;` e riga 90 `COMMIT;` → tutto il seed è una **transazione**: o entra tutto o niente;
  - riga 13 `TRUNCATE ... RESTART IDENTITY CASCADE` → svuota le tabelle e fa ripartire gli id da 1, così il seed si può rieseguire;
  - righe 19–23: 4 utenti di test → Alvise Marchi (`REFERENTE`, id 1), Mario Rossi (id 2), Luca Verdi (id 3) e Sara Neri (id 4), `DIPENDENTE`;
  - righe 30–35: le 5 categorie (Sicurezza, Privacy e GDPR, Soft skill, Informatica, Qualità), con id da 1 a 5;
  - righe 43–49: 6 corsi, uno per categoria più un secondo di Sicurezza. "Primo soccorso aziendale" (riga 45) ha `attivo = FALSE`; 3 corsi obbligatori e 3 no; durate da 1,5 a 8 ore;
  - righe 63–73: 10 assegnazioni di Mario Rossi (id 2), da luglio a dicembre 2026:
    - 5 `Completato` con data di completamento, 1 `Annullato`;
    - 2 `Assegnato` con scadenza passata (righe 68 e 70) → la view le mostra `Scaduto`;
    - 2 `Assegnato` con scadenza futura;
    - "Primo soccorso" (corso non attivo) ha un'assegnazione completata ad agosto, fatta prima della disattivazione;
    - "Norme ISO 9001" non ha assegnazioni: è l'unico corso eliminabile.
  - righe 74–80: 6 assegnazioni di Luca Verdi (id 3), luglio–dicembre, su GDPR, Comunicazione, Excel e Antincendio: 2 `Completato`, 1 `Annullato`, 1 scaduta (riga 77), 2 in corso.
  - righe 81–87: 6 assegnazioni di Sara Neri (id 4) negli stessi mesi e categorie degli altri: 3 `Completato`, 2 scadute, 1 in corso. Servono alle statistiche per avere percentuali intermedie (es. luglio Privacy 67%, settembre Informatica 33%, ottobre Sicurezza 50%).
- **Collegato con**: tabelle di `db/schema.sql`; `docker-compose.yml` riga 18 lo esegue dopo lo schema. Nei corsi, `categoria_id` usa gli id delle categorie delle righe 30–35 (l'ordine di inserimento decide l'id).
- **Perché**:
  - la traccia chiede dati iniziali realistici e le credenziali degli utenti di test;
  - nel campo `password` c'è l'**hash bcrypt** di `Password123!` (60 caratteri, inizia con `$2b$10$`), mai la password in chiaro. È generato con `docker compose exec api node -e "console.log(require('bcryptjs').hashSync('Password123!', 10))"`; lo stesso hash vale per tutti gli utenti di prova;
  - ogni `INSERT` finisce con `;`, altrimenti PostgreSQL legge l'istruzione successiva come parte della stessa;
  - corso non attivo: serve a provare la regola "un corso non attivo non può essere usato per nuove assegnazioni";
  - corsi in tutte le categorie, obbligatori e non: servono a provare filtri e statistiche;
  - più dipendenti con assegnazioni: servono a provare che ognuno vede **solo le proprie** e il filtro per dipendente del referente (voce "Dati di test predisposti" della griglia);
  - assegnazioni in tutti gli stati: servono a provare filtri per stato e la view dello "Scaduto";
  - mesi e categorie diversi: le statistiche per mese e categoria hanno dati da mostrare (luglio–dicembre, 4 categorie su 5: manca Qualità, perché il suo unico corso non ha assegnazioni);
  - un corso con assegnazioni e uno senza: servono a provare la regola "un corso non può essere eliminato se ha assegnazioni collegate";
  - lo stato salvato per gli scaduti è `Assegnato`: lo "Scaduto" lo calcola la view (DB5), non si scrive a mano.
- **Test fatto**: seed eseguito in una transazione annullata. Risultano 2 utenti, 5 categorie, 6 corsi, 10 assegnazioni; la view mostra 2 `Scaduto`; l'anteprima delle statistiche dà 9 righe mese × categoria; l'unico corso senza assegnazioni è "Norme ISO 9001".
- **Aggiornamento 09/12/2026 (terza dipendente)**: aggiunta Sara Neri (riga 23, `sara.neri@gmail.example`) con 6 assegnazioni (righe 81–87), inserita nel DB con degli `INSERT` senza cancellare i dati: risultano 4 utenti, 6 corsi, 22 assegnazioni.
- **Aggiornamento 09/12/2026 (secondo dipendente)**: aggiunto Luca Verdi (riga 22, `luca.verdi@gmail.example`) con 6 assegnazioni (righe 72–78). Seed ricaricato nel DB: risultano 3 utenti, 6 corsi, 16 assegnazioni (Mario 10 con 2 scadute, Luca 6 con 1 scaduta).

---

## BACKEND

### B1. Avvio del server Express — 09/12/2026
- **File / righe**: `api/src/server.js` righe 1–7
- **Cosa**: avvia l'app sulla porta `PORT` (default 3000).
- **Collegato con**: `api/src/app.js`; `PORT` da `docker-compose.yml` riga 30.
- **Perché**: tenere l'avvio separato dalla configurazione dell'app è la struttura standard di Express.

### B2. Configurazione dell'app — 09/12/2026
- **File / righe**: `api/src/app.js`
  - riga 9: CORS, permette solo all'indirizzo del frontend di chiamare le API;
  - riga 10: lettura del JSON nel corpo delle richieste;
  - riga 12: Swagger UI su `/api-docs`;
  - righe 14–17: `/api/health`, verifica che API e database rispondano;
  - righe 19–23: collegano i router di utenti (B4), categorie e corsi (B10), assegnazioni (B12), statistiche (B14);
  - righe 25–27: risposta 404 in JSON per le API inesistenti;
  - righe 29–32: gestione degli errori imprevisti (500), senza mostrare dettagli interni.
- **Collegato con**: `api/openapi.json` (Swagger), `api/src/db.js`, `CORS_ORIGIN` da `.env`.
- **Perché**: frontend e backend sono su porte diverse (8080 e 3000), quindi senza CORS il browser blocca le chiamate. Swagger è lo strumento di test delle API richiesto dalla traccia.

### B3. Connessione al database — 09/12/2026
- **File / righe**: `api/src/db.js` righe 1–6
- **Cosa**: crea un `Pool` di connessioni PostgreSQL con `DATABASE_URL` (riga 6). Riga 4: le colonne `DATE` arrivano come testo `"2026-12-31"` (vedi B12).
- **Collegato con**: `docker-compose.yml` riga 31; usato da `app.js` e in futuro da tutte le route.
- **Perché**: un pool riusa le connessioni invece di aprirne una nuova a ogni richiesta. Non usiamo un ORM: le query SQL scritte a mano sono più semplici da spiegare.

### B4. Router degli utenti e file dei middleware — 09/12/2026
- **File / righe**:
  - `api/src/routes/utenti.js` righe 1–3 e 99: crea un `express.Router()` (un "mini-app" dove registrare gli endpoint degli utenti) e lo esporta;
  - `api/src/app.js` riga 19: `app.use('/api/utenti', require('./routes/utenti'))` → tutte le richieste che iniziano con `/api/utenti` passano a quel file;
  - `api/src/auth.js`: contiene i middleware `autenticazione` (vedi B6) e `richiediRuolo` (vedi B7).
- **Collegato con**: `app.js` (montaggio), in futuro tutte le route useranno `auth.js`.
- **Perché**:
  - un file per risorsa: tutto ciò che riguarda gli utenti si trova in `routes/utenti.js`;
  - le righe 19–23 devono stare **prima** del 404 (righe 25–27): `app.use('/api', ...)` cattura tutto ciò che inizia con `/api`, ed Express controlla le righe dall'alto in basso. Se il router fosse sotto, non verrebbe mai raggiunto.

### B5. Login `POST /api/utenti/login` — 09/12/2026
- **File / righe**: `api/src/routes/utenti.js`
  - righe 4–6: carica `bcryptjs` (confronto password), `jsonwebtoken` (creazione token) e `../db` (connessione al DB; `..` = sali da `routes/` a `src/`);
  - riga 11: `router.post('/login', async (req, res) => ...)` → endpoint `/api/utenti/login`;
  - riga 12: prende `email` e `password` dal JSON inviato dal browser (`req.body`);
  - riga 12: `req.body ?? {}` → in Express 5 `req.body` è `undefined` se la richiesta non ha un corpo JSON; senza `?? {}` la riga andrebbe in errore (500);
  - righe 14–18: se manca uno dei due, o non è testo (`typeof`, es. password numerica che farebbe fallire `bcrypt.compare`) → **400**;
  - righe 20–23: cerca l'utente con `SELECT * FROM utenti WHERE email = $1`;
  - righe 25–27: se l'utente non esiste **o** `bcrypt.compare` dice che la password non corrisponde all'hash → **401**;
  - righe 29–34: `jwt.sign({ id, ruolo }, JWT_SECRET, { expiresIn: '8h' })` → crea il token firmato, valido 8 ore;
  - righe 36–46: risponde con `token` e dati dell'utente (id, nome, cognome, email, ruolo), **mai** la password.
- **Collegato con**: tabella `utenti` (DB1) e hash del seed (DB7); `JWT_SECRET` da `.env` tramite `docker-compose.yml` riga 32; il frontend (`web/js/api.js`) salverà il token e lo manderà nell'header `Authorization: Bearer ...`; la chiave `errore` è letta da `web/js/api.js` riga 32.
- **Perché**:
  - `$1` è un segnaposto: il valore dell'email viene passato separato dalla query, così nessuno può inserire codice SQL (**SQL injection**);
  - stesso messaggio per email inesistente e password sbagliata: chi prova a indovinare non scopre quali email esistono;
  - il token contiene id e ruolo: le richieste successive non devono più mandare la password, e il backend sa chi è l'utente e cosa può fare;
  - la firma con `JWT_SECRET` impedisce di modificare il token (es. cambiare il ruolo in `REFERENTE`): la firma non tornerebbe più;
  - messaggi di errore nella chiave `errore`, come nel resto del progetto, così il frontend li mostra.
- **Test fatto**: login referente → 200 con token `{ id: 1, ruolo: 'REFERENTE' }`; login dipendente → 200; password sbagliata → 401; email inesistente → 401 con lo stesso messaggio; email senza password → 400.

### B6. Middleware `autenticazione` e `GET /api/utenti/me` — 09/12/2026
- **File / righe**:
  - `api/src/auth.js` righe 7–27: funzione `autenticazione(req, res, next)`;
    - righe 9–10: legge l'header `Authorization` e lo divide in due parti: `tipo` (`Bearer`) e `token`;
    - righe 12–17: se l'header manca o non è nel formato `Bearer <token>` → **401**;
    - riga 20: `jwt.verify(token, JWT_SECRET)` controlla firma e scadenza; se va bene mette `{ id, ruolo }` in `req.utente`;
    - riga 21: `next()` passa la richiesta all'endpoint vero e proprio;
    - righe 22–26: token falso, modificato o scaduto → **401**;
  - `api/src/auth.js` riga 44: `module.exports = { autenticazione, richiediRuolo }` → le rende usabili dagli altri file;
  - `api/src/routes/utenti.js` riga 7: importa `autenticazione`;
  - `api/src/routes/utenti.js` righe 48–60: `GET /api/utenti/me`, protetto da `autenticazione`;
    - righe 49–52: cerca l'utente con l'id preso dal token (`req.utente.id`), senza la colonna `password`;
    - righe 54–57: se l'utente non esiste più (token valido ma utente cancellato) → **404**;
    - riga 59: restituisce id, nome, cognome, email, ruolo.
- **Collegato con**: login (B5), che crea il token con `id` e `ruolo` (righe 29–34); `JWT_SECRET` da `.env`; `web/js/api.js` riga 15, che manda l'header `Authorization: Bearer ...`; in futuro tutte le route protette useranno `autenticazione`.
- **Perché**:
  - la traccia vieta API pubbliche, tranne login e registrazione: ogni endpoint protetto passa prima da questo middleware;
  - un middleware unico evita di ripetere il controllo del token in ogni endpoint;
  - **401** = "non so chi sei" (token mancante o non valido); il **403** per il ruolo sbagliato lo dà `richiediRuolo` (B7);
  - `/me` serve al frontend per sapere chi è loggato e quale menu mostrare (menu diverso per ruolo);
  - si rilegge l'utente dal DB invece di fidarsi solo del token, così i dati sono aggiornati;
  - messaggi nella chiave `errore`, come nel resto del progetto, così il frontend li mostra.
- **Test fatto** (nel container): con token valido → 200 con i dati di Mario Rossi; senza header → 401; token falso → 401.

### B7. Middleware `richiediRuolo` — 09/12/2026
- **File / righe**: `api/src/auth.js`
  - righe 29–30: commento: riceve il ruolo e va usato sempre **dopo** `autenticazione`;
  - riga 31: `function richiediRuolo(ruolo)` → non è il middleware, ma una funzione che lo **costruisce**;
  - riga 32: `return (req, res, next) => { ... }` → il middleware vero e proprio, quello che Express esegue;
  - riga 34: confronta `req.utente.ruolo` (dal token) con il `ruolo` richiesto;
  - righe 36–38: ruolo diverso → **403** con `{ errore: "Operazione non consentita per il tuo ruolo" }`; il `return` ferma tutto;
  - riga 40: ruolo giusto → `next()` passa all'endpoint;
  - riga 44: esportato insieme ad `autenticazione`.
- **Collegato con**: `autenticazione` (righe 7–27), che mette `req.utente` (riga 20); login (B5), che scrive il ruolo nel token; valori `REFERENTE` / `DIPENDENTE` dal CHECK della tabella `utenti` (DB1). Le prossime route solo per referente (corsi, assegnazioni, statistiche, elenco dipendenti) lo useranno così:
  `router.get("/", autenticazione, richiediRuolo("REFERENTE"), async (req, res) => { ... })`.
- **Perché**:
  - Express vuole middleware con la forma `(req, res, next)`: non si può aggiungere un parametro `ruolo`. Per questo una funzione esterna riceve il ruolo e restituisce quella interna, che se lo "ricorda" (**closure**);
  - Express esegue i middleware da sinistra a destra: prima `autenticazione` (chi sei? altrimenti 401), poi `richiediRuolo` (puoi farlo? altrimenti 403), poi l'endpoint. Se l'ordine fosse invertito, `req.utente` non esisterebbe ancora → errore 500;
  - la traccia chiede che ogni regola sia applicata **nel backend**: nascondere un pulsante nel frontend non basta, perché un dipendente potrebbe chiamare l'API direttamente (es. da Swagger);
  - **401** = non autenticato, **403** = autenticato ma senza permesso: sono gli status richiesti dalla traccia.
- **Errori corretti in revisione**: mancava l'`if` (tutti ricevevano 403); `next()` era fuori dalla funzione interna (mai eseguito); chiave `error` invece di `errore`; messaggio "consentita" invece di "non consentita".
- **Test fatto**: middleware chiamato con utente `DIPENDENTE` → 403; con utente `REFERENTE` → `next()` eseguito. API ricostruita nel container e `/api/health` → 200.

### B8. Swagger: login e `/me` in `openapi.json` — 09/12/2026
- **File / righe**: `api/openapi.json`
  - riga 32: `"security": [{ "bearerAuth": [] }]` (già presente) → di default **tutti** gli endpoint chiedono il token;
  - righe 42–68: `POST /api/utenti/login`;
    - riga 44 `"tags": ["Utenti"]` → in Swagger raggruppa gli endpoint degli utenti;
    - riga 46 `"security": []` → toglie l'obbligo del token solo per il login (il token si ottiene proprio facendo il login);
    - righe 47–61 `requestBody` → JSON con `email` e `password` obbligatori; gli `example` precompilano le credenziali del referente del seed;
    - righe 62–66 → risposte 200, 400, 401;
  - righe 99–109: `GET /api/utenti/me` (spostato in basso da B9, che ha aggiunto la registrazione alle righe 69–98); non ha `"security"`, quindi eredita il token obbligatorio della riga 32; risposte 200, 401, 404.
- **Collegato con**: `api/src/app.js` righe 4 e 12 (legge il file e lo mostra su `/api-docs`); gli status documentati sono gli stessi di `api/src/routes/utenti.js` (login: righe 15, 26, 36; `/me`: righe 56, 59) e di `api/src/auth.js` (401, righe 14–16 e 23–25); credenziali di esempio da `db/seed.sql` riga 20.
- **Perché**:
  - la traccia chiede uno strumento di test delle API (Swagger/OpenAPI preferito);
  - in Swagger il pulsante **Authorize** salva il token e lo manda a ogni richiesta: così si provano anche gli endpoint protetti;
  - documentare anche gli errori (400, 401, 404) mostra che sono stati previsti;
  - il file viene copiato nell'immagine Docker: dopo ogni modifica serve `docker compose up -d --build api`.
- **Come provarlo**: http://localhost:3000/api-docs → login "Try it out" → "Execute" → copia il `token` → **Authorize** (incolla il token, senza scrivere "Bearer") → `/me` risponde 200; dopo "Logout" risponde 401.
- **Test fatto**: JSON valido; API ricostruita; Swagger mostra `/api/health`, `/api/utenti/login`, `/api/utenti/me`.

### B9. Registrazione `POST /api/utenti/register` — 09/12/2026
- **File / righe**: `api/src/routes/utenti.js`
  - riga 62: `vuoto(valore)` → piccola funzione riusata 4 volte: vero se il campo manca, non è testo (`typeof`) o contiene solo spazi (`trim()`);
  - riga 65: `router.post("/register", ...)` **senza** `autenticazione`: chi si registra non ha ancora un account;
  - riga 66: `req.body ?? {}` → oggetto vuoto se la richiesta non ha corpo (Express 5), così si arriva al 400 invece di un 500;
  - righe 68–72: nome, cognome, email o password mancanti → **400**;
  - righe 74–78: ruolo diverso da `DIPENDENTE` / `REFERENTE` → **400**;
  - riga 80: `bcrypt.hash(password, 10)` → salva solo l'hash, mai la password in chiaro (10 = costo, lo stesso del seed);
  - righe 83–88: `INSERT ... RETURNING` con segnaposto `$1...$5`: inserisce e restituisce i dati creati **senza password**;
  - riga 89: **201** = risorsa creata;
  - righe 90–96: se PostgreSQL risponde con il codice `23505` (violazione di `UNIQUE`) l'email esiste già → **409**; ogni altro errore va al gestore 500 di `app.js`.
  - `api/openapi.json` righe 69–98: endpoint in Swagger, pubblico (`"security": []`), con `"enum"` sul ruolo (menu a tendina con i soli due valori).
- **Collegato con**: tabella `utenti` (DB1: `email UNIQUE`, `CHECK` sul ruolo); login (B5), che con `bcrypt.compare` confronta la password con l'hash creato qui; pagina `registrazione.html` (F6); gestore errori di `app.js` righe 29–32.
- **Perché**:
  - voce "Registrazione utente" della griglia: la scelta del ruolo è ammessa per semplificare il test;
  - la traccia ammette come API pubbliche solo login e registrazione;
  - validazioni lato server richieste: email obbligatoria e univoca, password non vuota, errori 400 con messaggio leggibile; i `required` dell'HTML si possono aggirare (es. da Swagger);
  - 409 usando il vincolo del DB invece di una `SELECT` prima dell'insert: se due persone si registrano nello stesso istante con la stessa email, il DB le blocca comunque;
  - `typeof` nel controllo: senza, un nome numerico farebbe fallire `.trim()` con un 500 invece di un 400.
- **Test fatto** (nel container): dati validi → 201 senza password; stessa email → 409; ruolo `ADMIN` → 400; nome di soli spazi → 400; nome numerico → 400; login con il nuovo utente → 200; nel DB la password inizia con `$2b$10$` (hash bcrypt). Utenti di prova cancellati dopo il test.

### B10. Catalogo corsi e categorie (API) — 09/12/2026
- **File / righe**:
  - `api/src/routes/categorie.js` righe 9–12: `GET /api/categorie` → elenco delle categorie per menu a tendina e filtri; basta essere autenticati (serve a entrambi i ruoli).
  - `api/src/routes/corsi.js`:
    - riga 9: `router.use(autenticazione, richiediRuolo("REFERENTE"))` → **una riga** protegge tutte le route del file: senza token 401, dipendente 403;
    - righe 12–17: `router.param("id", ...)` → prima di ogni route con `:id` controlla che sia un numero intero positivo, altrimenti **400** (senza, `/api/corsi/abc` farebbe un errore 500 nel DB);
    - righe 20–42: `validaCorso()` → restituisce il messaggio di errore o `null`: titolo obbligatorio (massimo 100 caratteri, come la colonna), categoria obbligatoria (numero intero), durata numero > 0 e ≤ 999 (la colonna `NUMERIC(5,2)` arriva a 999,99), obbligatorio/attivo vero o falso;
    - righe 45–51: `leggiCorso()` → mette i valori predefiniti ai campi facoltativi (descrizione vuota, non obbligatorio, attivo) e trasforma una descrizione di soli spazi in `null`;
    - righe 54–83: `GET /api/corsi` con filtri facoltativi `categoria_id` e `attivo`. Le condizioni `WHERE` si aggiungono solo per i filtri presenti; il numero del segnaposto (`$1`, `$2`) è la posizione del valore nell'array `valori`. `JOIN categorie` aggiunge il nome della categoria;
    - righe 86–108: `POST` → valida, `INSERT ... RETURNING *`, **201**; categoria inesistente (codice `23503`, chiave esterna) → **400**;
    - righe 111–136: `PUT /:id` → stessa validazione, `UPDATE ... RETURNING *`; nessuna riga aggiornata → **404**;
    - righe 139–148: `PATCH /:id/disattiva` → `attivo = FALSE`; il corso resta nel catalogo;
    - righe 151–167: `DELETE /:id` → **204** se eliminato, **404** se non esiste; se il corso ha assegnazioni PostgreSQL blocca il `DELETE` con il codice `23503` e noi rispondiamo **409** con un messaggio che suggerisce di disattivarlo.
  - `api/src/app.js` righe 20–21: montaggio di `/api/categorie` e `/api/corsi`.
  - `api/openapi.json`: righe 13–25 schema `Corso` (riusato da POST e PUT con `$ref`), righe 27–30 parametri `idCorso` e `idAssegnazione`, righe 110–199 endpoint di categorie e corsi (dettaglio `GET /api/corsi/{id}` in B15).
- **Collegato con**: tabelle `corsi` e `categorie` (DB2, DB3); chiave esterna `assegnazioni.corso_id` (DB4), che fa scattare il 409; middleware `autenticazione` e `richiediRuolo` (B6, B7); pagina `corsi.html` (F7).
- **Perché**:
  - voci della griglia "Gestione catalogo corsi" e "Disattivazione ed eliminazione corso";
  - la traccia chiede: solo il referente gestisce i corsi; titolo e categoria obbligatori, durata > 0, errori 400 leggibili; corso con assegnazioni non eliminabile ma solo disattivabile;
  - il 409 sfrutta il vincolo del DB: non serve contare le assegnazioni prima, ed è impossibile eliminare per errore un corso usato;
  - i controlli sul tipo (`typeof`, `Number.isInteger`) danno 400 invece di 500 anche con dati scritti male (es. durata `"2"` come testo da Swagger);
  - filtri con segnaposto `$1`, `$2`: i valori non entrano mai nel testo della query (niente SQL injection).
- **Test fatto** (nel container): senza token 401; dipendente 403; elenco 6 corsi; filtri `attivo=false` (1 corso) e `categoria_id=1` (2 corsi); `categoria_id=abc` 400; crea 201; titolo vuoto, durata 0, durata testo, senza categoria, categoria 99, senza body → 400; modifica 200; modifica id 9999 → 404; id `abc` → 400; disattiva 200; disattiva da dipendente 403; elimina "Formazione antincendio" (ha assegnazioni) → 409; elimina corso nuovo 204, poi di nuovo → 404.

### B11. Correzione: login e registrazione senza corpo o con tipi sbagliati — 09/12/2026
- **File / righe**: `api/src/routes/utenti.js` riga 12 (login) e riga 66 (registrazione): `req.body ?? {}`; riga 14: controllo `typeof` su email e password del login.
- **Cosa**: una richiesta senza JSON, o con la password come numero, ora riceve **400** con messaggio leggibile invece di **500**.
- **Collegato con**: B5 (login), B9 (registrazione); gestore 500 di `app.js` righe 29–32, che ora non viene più raggiunto in questi casi.
- **Perché**:
  - in Express 5 `req.body` resta `undefined` quando non arriva un corpo JSON: `const { email } = undefined` va in errore;
  - `bcrypt.compare` accetta solo testo: con un numero va in errore;
  - la traccia chiede errori di validazione **400** con messaggio leggibile; l'esaminatore può provare l'API da Swagger o Postman anche con dati sbagliati.
- **Test fatto** (nel container): login e registrazione senza corpo → 400; login con password numerica → 400; login senza password → 400; login corretto → 200; password sbagliata → 401.

### B12. Assegnazioni (API) ed elenco dipendenti — 09/12/2026
- **File / righe**:
  - `api/src/db.js` riga 4: `types.setTypeParser(1082, ...)` → le colonne `DATE` arrivano come testo `"2026-12-31"`. Senza, `pg` le trasforma in date JavaScript con ora e fuso orario (`"2026-12-31T00:00:00.000Z"`), scomode da confrontare e mostrare.
  - `api/src/routes/utenti.js` righe 99–105: `GET /api/utenti/dipendenti` (solo referente) → id, nome, cognome, email dei dipendenti, **mai** la password; serve ai menu a tendina.
  - `api/src/routes/assegnazioni.js`:
    - riga 9: `router.use(autenticazione)` → tutte le route richiedono il login; `richiediRuolo("REFERENTE")` è aggiunto solo sulle route di gestione;
    - riga 11: `STATI` → i soli 4 stati ammessi;
    - riga 14: `isData()` → controlla il formato `AAAA-MM-GG`;
    - righe 17–22: `router.param("id")` → id non numerico → 400;
    - righe 26–33: `SELECT_ASSEGNAZIONI` → la query comune a elenco e dettaglio: legge dalla view `v_assegnazioni` (DB5) e unisce corso, categoria e dipendente con `JOIN`; lo stato restituito è quello **calcolato**;
    - righe 37–91: `GET /api/assegnazioni` con filtri `stato`, `categoria_id`, `corso_id`, `dipendente_id`, `scadenza_entro`:
      - righe 43–46: `aggiungi()` mette insieme condizione e segnaposto (`$1`, `$2`...);
      - righe 50–57: **controllo di proprietà** → se chi chiama è un dipendente, il filtro `a.dipendente_id = <id dal token>` è sempre presente e il parametro `dipendente_id` viene ignorato: un dipendente non può vedere le assegnazioni di altri nemmeno cambiando l'indirizzo;
      - righe 59–64: stato fuori dai 4 ammessi → 400; il filtro usa `stato_effettivo`, quindi "Scaduto" funziona;
      - righe 86–89: la query = `SELECT_ASSEGNAZIONI` + `WHERE` costruito con i filtri;
    - righe 106–132: `controllaAssegnazione()` → controlli comuni a creazione e modifica (B15): corso e dipendente obbligatori, date nel formato giusto, scadenza non prima dell'assegnazione (con `AAAA-MM-GG` il confronto tra testi equivale a quello tra date), **corso non attivo → errore** (righe 123–125), dipendente esistente con ruolo `DIPENDENTE` (righe 127–130);
    - righe 135–161: `POST` (solo referente): riga 139 data di assegnazione predefinita = oggi; righe 141–144 controlli → 400; righe 146–153 `INSERT` con stato `Assegnato`, **201**; data inesistente (es. 30 febbraio, codice `22008`) → 400;
    - righe 165–171: `nonModificabile()` → **404** se l'assegnazione non esiste (o, se si passa `dipendenteId`, è di un altro dipendente, vedi B13), **409** se è già completata o annullata;
    - righe 209–220: `PATCH /:id/annulla` (solo referente): `stato = 'Annullato'` solo se era `Assegnato`, altrimenti 404/409.
  - *Aggiornamento B15*: il vecchio `PATCH /:id/scadenza` è stato tolto e sostituito dalla modifica completa `PUT /:id`.
  - `api/src/app.js` riga 22: montaggio di `/api/assegnazioni`.
  - `api/openapi.json` riga 29 parametro `idAssegnazione`; righe 200–308: `GET /api/utenti/dipendenti` e gli endpoint delle assegnazioni (dettaglio e modifica in B15, `/completa` in B13).
- **Collegato con**: tabella `assegnazioni` e view `v_assegnazioni` (DB4, DB5); `corsi.attivo` (DB3); middleware B6/B7; pagina `assegnazioni.html` (F8); la stessa `GET` servirà alla pagina "I miei corsi" del dipendente.
- **Perché**:
  - voci della griglia "Gestione delle assegnazioni" (assegnazione, scadenza, annullamento nei casi consentiti) ed "Elenco assegnazioni e filtri" (dipendente, corso, categoria, stato);
  - regole della traccia: solo il referente gestisce le assegnazioni; il dipendente vede **solo** le proprie; corso non attivo non usabile per nuove assegnazioni; `DataScadenza >= DataAssegnazione`; stati solo nell'insieme previsto; "Scaduto" calcolato in modo coerente (dalla view, mai scritto a mano);
  - le regole sono **nel backend**: anche chiamando l'API da Swagger un dipendente riceve 403 o vede solo le sue righe;
  - `WHERE ... AND stato = 'Assegnato'` nell'`UPDATE`: controllo e modifica in una sola query, non si può annullare un corso già completato.
- **Test fatto** (nel container): senza token 401; referente 16 righe; Mario 10 righe (solo sue) anche chiedendo `dipendente_id=3`; filtri dipendente, stato Scaduto (3), categoria+corso, scadenza entro; stato `Pippo` 400; dipendenti 200, da dipendente 403. Creazione 201; corso non attivo, corso inesistente, referente come dipendente, senza corso, senza scadenza, scadenza prima, 30 febbraio, senza body → 400; creazione da dipendente 403. Scadenza 200; scadenza prima dell'assegnazione 400; da dipendente 403. Annulla 200; di nuovo 409; scadenza su annullata 409; annulla completata 409; id 9999 404; id `abc` 400. Assegnazioni di prova cancellate.

### B13. Completamento da parte del dipendente — 09/12/2026
- **File / righe**: `api/src/routes/assegnazioni.js`
  - righe 223–245: `PATCH /api/assegnazioni/:id/completa`, solo ruolo `DIPENDENTE`;
    - riga 224: data di completamento = oggi, decisa dal **server** (il dipendente non può inventarla);
    - righe 228–233: `UPDATE ... WHERE id = $2 AND dipendente_id = $3 AND stato = 'Assegnato'` → `$3` è l'id **dal token**: si completa solo un'assegnazione propria e non già completata/annullata. Anche gli scaduti si possono completare (nel DB sono "Assegnato");
    - righe 234–236: nessuna riga aggiornata → `nonModificabile(id, res, req.utente.id)`: **404** se non esiste **o è di un altro** dipendente, **409** se è già completata o annullata;
    - righe 238–242: data di assegnazione futura → il `CHECK` del DB (`data_completamento >= data_assegnazione`, codice `23514`) → **400**.
  - righe 165–171: `nonModificabile()` ora accetta `dipendenteId`.
  - `api/openapi.json` righe 309–322: endpoint in Swagger.
- **Collegato con**: vincoli della tabella `assegnazioni` (DB4); pagina `miei-corsi.html` (F9); `richiediRuolo` (B7).
- **Perché**:
  - regola della traccia: il dipendente vede e completa **solo** le proprie assegnazioni; accesso a quella di un altro → 403/404. Si risponde **404** (non 403) per non rivelare che l'assegnazione esiste;
  - voce della griglia "Completamento e riepilogo personale";
  - il referente riceve 403: completare è un'azione del dipendente.
- **Test fatto** (nel container): Mario completa una sua assegnazione in corso e una scaduta → 200 con data di oggi; di nuovo → 409; una sua annullata → 409; quella di Luca → 404; id 9999 → 404; referente → 403; senza token → 401; assegnazione con data futura → 400. Dati riportati allo stato del seed.

### B14. Statistiche (API) — 09/12/2026
- **File / righe**: `api/src/routes/statistiche.js`
  - riga 8: `router.use(autenticazione, richiediRuolo("REFERENTE"))` → solo il referente;
  - riga 11: `isMese()` → formato `AAAA-MM` (quello che invia `<input type="month">`);
  - riga 18: condizione fissa `a.stato <> 'Annullato'` → le assegnazioni annullate non contano: non si possono più completare e abbasserebbero la percentuale;
  - righe 26–41: filtri facoltativi `da`, `a` (mese di assegnazione), `categoria_id`, `dipendente_id`; valori non validi → 400;
  - righe 44–57: la query:
    - `to_char(a.data_assegnazione, 'YYYY-MM') AS mese` → trasforma la data nel mese, così si può raggruppare per mese;
    - `COUNT(*)` → assegnati; `COUNT(*) FILTER (WHERE a.stato = 'Completato')` → conta solo i completati;
    - `ROUND(100.0 * completati / assegnati)` → percentuale intera (`100.0` con il punto evita la divisione tra interi, che darebbe 0);
    - `::int` → PostgreSQL restituisce i conteggi come testo, così arrivano come numeri;
    - `GROUP BY mese, cat.nome` → una riga per ogni coppia mese–categoria.
  - `api/src/app.js` riga 23: montaggio di `/api/statistiche`.
  - `api/openapi.json` righe 323–340: endpoint in Swagger.
- **Collegato con**: tabelle `assegnazioni`, `corsi`, `categorie` (DB2–DB4); seed con assegnazioni da luglio a dicembre su più categorie (DB7); pagina `statistiche.html` (F10).
- **Perché**:
  - voce della griglia "Riepilogo e statistiche": assegnati, completati e percentuale con filtri;
  - traccia: statistiche per mese e categoria con filtri mese/periodo, categoria, dipendente; solo il referente;
  - il calcolo lo fa il database con una sola query (`GROUP BY`): è più semplice e veloce che contare riga per riga in JavaScript.
- **Test fatto** (nel container): senza filtri 11 righe, in totale 14 assegnati e 7 completati (verificato con una query SQL diretta); ottobre–novembre di Mario → 3 righe; categoria Sicurezza → 4 righe al 100%; `da=2026-7` → 400; dipendente → 403; senza token → 401.

### B15. Dettaglio di corso e assegnazione, modifica completa dell'assegnazione — 09/12/2026
- **File / righe**:
  - `api/src/routes/corsi.js` righe 170–183: `GET /api/corsi/:id` (solo referente, come tutto il file) → un corso con il nome della categoria; **404** se non esiste.
  - `api/src/routes/assegnazioni.js`:
    - righe 94–102: `GET /api/assegnazioni/:id` → usa la stessa `SELECT_ASSEGNAZIONI` dell'elenco; il referente vede tutte le assegnazioni, il dipendente **solo le proprie**: se chiede quella di un altro riceve **404** (riga 98);
    - righe 106–132: `controllaAssegnazione(dati, corsoAttuale)` → i controlli di creazione e modifica stanno in **una sola funzione**, così non sono scritti due volte; `corsoAttuale` permette in modifica di lasciare il corso già assegnato anche se nel frattempo è stato disattivato (riga 123), ma non di sceglierne uno non attivo;
    - righe 174–206: `PUT /api/assegnazioni/:id` (solo referente) → modifica corso, dipendente e date:
      - righe 177–180: assegnazione inesistente → 404, già completata o annullata → 409 (con `nonModificabile`);
      - righe 182–185: stessi controlli della creazione → 400;
      - righe 189–195: `UPDATE ... WHERE id = $5 AND stato = 'Assegnato'`;
      - righe 201–203: data inesistente → 400.
    - Tolto `PATCH /:id/scadenza`: la modifica completa comprende anche la scadenza.
  - `api/openapi.json`: righe 151–160 dettaglio corso; righe 255–295 dettaglio e modifica dell'assegnazione.
- **Collegato con**: pagine `assegnazioni.html` (form di modifica) e `miei-corsi.html` (dettaglio), F11; vincoli della tabella `assegnazioni` (DB4).
- **Perché**: la traccia elenca tra le "operazioni minime" delle API il **dettaglio** di un corso e di un'assegnazione e la **modifica** di un'assegnazione; tra le funzioni del referente "modificare o annullare una assegnazione". Un'unica funzione di controllo per creazione e modifica rende le regole uguali nei due casi e più facili da trovare all'orale.
- **Test fatto** (nel container): dettaglio corso 200 / 404 / 403 da dipendente; dettaglio assegnazione: referente 200, Mario sulla sua 200, Mario su quella di Luca 404, id 999 404, id `abc` 400. Modifica: valida 200; corso non attivo, scadenza prima, referente come dipendente, 30 febbraio, senza dati, senza body → 400; completata o annullata → 409; id 999 → 404; da dipendente → 403; modifica di un'assegnazione il cui corso è stato disattivato, lasciando lo stesso corso → 200. Elenco, creazione, annullamento e completamento invariati. Dati di prova ripristinati.

---

## FRONTEND

### F1. Funzione `api()` per chiamare il backend — 09/12/2026
- **File / righe**: `web/js/api.js` righe 1–35
- **Cosa**:
  - righe 2–4: indirizzo del backend: `localhost:3000` in locale, il servizio API di Render online (K5);
  - riga 8: legge il token salvato dopo il login;
  - riga 15: lo aggiunge come header `Authorization: Bearer ...`;
  - righe 19–22: se `fetch` fallisce (server spento o rete assente) → messaggio "Server non raggiungibile" invece dell'errore tecnico in inglese (aggiunto in F11);
  - righe 25–30: se la risposta è 401 **e** c'era un token (token scaduto o non valido) → cancella i dati e torna al login (aggiunto in F5);
  - righe 31–33: se la risposta è un errore, lancia un `Error` con il messaggio del server.
- **Collegato con**: tutte le pagine HTML (per ora `web/index.html` riga 15).
- **Perché**: una sola funzione gestisce token ed errori per tutte le pagine, così ogni pagina non deve ripetere lo stesso codice.

### F2. Pagina iniziale di prova — 09/12/2026
- **File / righe**: `web/index.html` righe 1–29, `web/css/style.css`
- **Cosa**: chiama `/api/health` e mostra se backend e database sono raggiungibili.
- **Collegato con**: `web/js/api.js`, `api/src/app.js` righe 14–17.
- **Perché**: verifica che tutta la catena browser → Nginx → API → PostgreSQL funzioni.
- **Aggiornamento**: sostituita dalla pagina di login (F3); ora la catena la verifica il login stesso.

### F3. Pagina di login — 09/12/2026
- **File / righe**:
  - `web/index.html`
    - riga 6: titolo della scheda del browser;
    - riga 10: classe `login` → form stretto (400px);
    - righe 13–25: `<form id="form-login">` con email (righe 16–17), password (righe 19–20), bottone (riga 22) e spazio per i messaggi (riga 24, nascosto con `hidden`);
    - `type="email"` e `required` → validazione HTML5, solo un aiuto: il controllo vero lo fa il backend;
    - righe 28–29: prima `api.js` (funzione `api()`), poi `index.js` che la usa.
  - `web/js/index.js`
    - righe 4–6: se c'è già un token, l'utente è loggato → va subito alla dashboard;
    - righe 8–10: prende form, bottone e messaggio dall'HTML;
    - riga 12: ascolta l'invio del form (bottone o tasto Invio);
    - riga 13: `preventDefault()` blocca il ricaricamento della pagina: la chiamata la facciamo con `fetch` (CSR);
    - righe 16–18: **stato di caricamento**: bottone disabilitato e testo "Accesso in corso...", così non si invia due volte;
    - righe 21–27: `POST /api/utenti/login` con email (senza spazi ai lati, `trim()`) e password;
    - righe 30–31: salva `token` e `utente` in `localStorage` (restano anche chiudendo la scheda);
    - riga 33: va alla dashboard;
    - righe 34–38: **errore**: mostra in rosso il messaggio del backend (es. "Email o password non corretti");
    - righe 39–43: `finally` riabilita sempre il bottone.
  - `web/css/style.css` righe 32–72: stile di login (`.login`), riquadro (`.scheda`), etichette, campi (`input`, `select`), bottoni e bottone disabilitato. Le regole di `input`, `select` e `button` sono generiche: valgono anche per i form futuri.
- **Collegato con**: `web/js/api.js` (riga 8 legge il token salvato qui; righe 31–33 trasformano gli errori del backend nel messaggio mostrato); backend `POST /api/utenti/login` (B5); colori da `:root` in `style.css` righe 1–10; dopo il login porta a `dashboard.html` (F5).
- **Perché**:
  - la traccia chiede un frontend **CSR** separato che comunica solo via API: la pagina non si ricarica, il login passa da `fetch`;
  - la traccia chiede un messaggio chiaro per credenziali errate e la gestione di caricamento ed errore;
  - il ruolo salvato in `localStorage` serve **solo** a decidere cosa mostrare: se qualcuno lo modifica dal browser non ottiene niente, perché il backend legge il ruolo dal token firmato (`richiediRuolo`, B7).
- **Errori corretti in revisione**: in `index.html` l'attributo `autocomplete="user` era troncato (mancavano `name">`), il campo email rompeva il form; `style.css` era stato sostituito invece di aggiunto in fondo, quindi erano spariti colori, `body`, `.contenitore` e `.messaggio` (ripristinati, righe 1–29).
- **Test fatto**: Nginx serve `index.html`, `js/index.js` e `css/style.css` (200). La dashboard ancora non esiste: dopo il login si vede un 404, normale fino al prossimo passo.

### F4. `js/auth.js`: protezione delle pagine, menu per ruolo, logout — 09/12/2026
- **File / righe**: `web/js/auth.js`
  - righe 5–17: `VOCI_MENU` → per ogni ruolo la lista dei link del menu. Il dipendente ha Dashboard e I miei corsi; il referente ha Dashboard, Corsi, Assegnazioni, Dipendenti (F11), Statistiche. Le chiavi `DIPENDENTE` e `REFERENTE` sono uguali ai valori del ruolo nel DB, quindi `VOCI_MENU[utente.ruolo]` prende subito la lista giusta;
  - righe 21–24: `esci()` → `localStorage.clear()` cancella token e utente e torna al login (è il logout);
  - righe 29–43: `proteggiPagina(ruoloAmmesso)` → da chiamare all'inizio di ogni pagina riservata;
    - riga 30: `JSON.parse` trasforma il testo salvato in `localStorage` di nuovo in oggetto;
    - righe 32–35: senza token o senza utente → `esci()`, quindi al login;
    - righe 37–40: ruolo diverso da quello ammesso → alla dashboard (es. dipendente che scrive a mano `/corsi.html`);
    - righe 41–42: disegna il menu e restituisce l'utente;
    - restituisce `null` quando cambia pagina: cambiare `location.href` **non ferma** il JavaScript, così la pagina sa che non deve continuare;
  - righe 46–65: `disegnaMenu(utente)` → crea un link per ogni voce (`createElement` + `append`), evidenzia la pagina corrente (`location.pathname`), aggiunge nome e cognome e il bottone **Esci**.
- **Collegato con**: `web/js/index.js` righe 30–31 (salva `token` e `utente` dopo il login); `<nav id="menu">` delle pagine riservate (es. `dashboard.html`, F5); valori dei ruoli dal CHECK della tabella `utenti` (DB1).
- **Perché**:
  - la traccia chiede: menu diversi per ruolo, utente non autenticato rediretto al login, mostrare solo le funzioni del ruolo corrente;
  - un solo file condiviso: ogni pagina chiama `proteggiPagina()` in una riga invece di ripetere i controlli;
  - nome scritto con `textContent` e non `innerHTML`: se un nome contiene codice HTML viene mostrato come testo e non eseguito (protezione da **XSS**);
  - **per l'orale**: questa protezione è solo grafica. Se un dipendente forza una pagina del referente, le API rispondono comunque **403** grazie a `richiediRuolo` nel backend (B7). La sicurezza vera è nel backend.
- **Errori corretti in revisione**: `proteggiPagina()` senza il parametro `ruoloAmmesso` (usato alla riga 36 → `ReferenceError`); `parse.JSON` invece di `JSON.parse` (→ `ReferenceError`); mancava la voce Statistiche nel menu del referente; maiuscola in "I miei corsi" e refusi nei commenti.
- **Test fatto**: funzioni eseguite con oggetti del browser simulati: senza token → login; dipendente su pagina da referente → dashboard; menu dipendente = Dashboard, I miei corsi, nome, Esci; menu referente = Dashboard, Corsi, Assegnazioni, Statistiche, nome, Esci.

### F5. Dashboard e ritorno al login con token scaduto — 09/12/2026
- **File / righe**:
  - `web/dashboard.html`
    - riga 10: `<nav id="menu">` vuoto, lo riempie `disegnaMenu()` di `auth.js` (F4);
    - righe 13–14: titolo (`saluto`) e descrizione, riempiti da `dashboard.js`; righe 15–20: messaggio, riepilogo e prossime scadenze (F9);
    - righe 23–25: script in ordine `api.js` → `auth.js` → `dashboard.js`: ognuno usa funzioni dei precedenti.
  - `web/js/dashboard.js`
    - riga 3: `proteggiPagina()` senza ruolo → la dashboard è per entrambi i ruoli; se non c'è login rimanda a `/`;
    - riga 42: `if (utente)` → se è `null` la pagina sta già cambiando, non si fa altro;
    - riga 43: saluto con il nome;
    - righe 45–48: descrizione diversa per ruolo con l'operatore ternario (`condizione ? A : B`, un if/else in una riga).
  - `web/js/api.js` righe 25–30: se il backend risponde **401** e c'era un token, cancella `localStorage` e torna al login.
  - `web/css/style.css` righe 74–86: barra del menu (`display: flex` mette le voci in fila, `flex-wrap` le manda a capo su schermi piccoli, `margin-left: auto` spinge nome ed Esci a destra).
- **Collegato con**: `web/js/auth.js` (`proteggiPagina`, `disegnaMenu`, `esci`); `web/js/index.js` riga 33 (dopo il login porta qui); `autenticazione` nel backend (B6), che dà 401 quando il token è scaduto.
- **Perché**:
  - la traccia chiede dashboard e menu diversi per ruolo (voce "Login e accesso per ruolo" della griglia);
  - il token dura 8 ore: quando scade, senza il blocco 401 l'utente vedrebbe solo errori; così torna al login;
  - `&& token`: al login non c'è ancora un token, quindi lì il 401 resta il messaggio "Email o password non corretti" e la pagina non si ricarica;
  - più avanti nella dashboard del dipendente aggiungeremo il riepilogo dei corsi completati e da completare (voce della griglia).
- **Test fatto** (in Chrome): login referente → menu Dashboard, Corsi, Assegnazioni, Statistiche, "Ciao, Alvise"; Esci → login con `localStorage` vuoto; login dipendente → menu Dashboard, I miei corsi, "Ciao, Mario"; token falso + chiamata API → 401 → ritorno al login; `/dashboard.html` senza login → rimanda a `/`.

### F6. Pagina di registrazione — 09/12/2026
- **File / righe**:
  - `web/registrazione.html`
    - righe 13–38: form con nome, cognome, email, password (`autocomplete="new-password"`: il browser può proporre una password nuova) e ruolo;
    - righe 29–32: `<select>` del ruolo: il `value` (`DIPENDENTE`) è inviato al backend, il testo (`Dipendente`) è quello che vede l'utente;
    - riga 37: link per tornare al login;
    - stesse classi del login (`login`, `scheda`): nessun CSS nuovo.
  - `web/js/registrazione.js`
    - riga 8: `preventDefault()` → niente ricaricamento, i dati partono con `fetch`;
    - righe 11–13: stato di caricamento sul bottone;
    - righe 16–25: `POST /api/utenti/register`;
    - riga 27: `form.reset()` svuota il form dopo il successo;
    - righe 28–29: messaggio **verde** con link al login (`innerHTML` sicuro: il testo è scritto da noi);
    - righe 30–33: messaggio **rosso** con l'errore del server (`textContent`: il testo arriva dal server);
    - righe 34–38: `finally` mostra il messaggio e riabilita il bottone.
  - `web/index.html` riga 25: link "Registrati" sotto il form di login.
- **Collegato con**: backend `POST /api/utenti/register` (B9); `web/js/api.js` (chiamata ed errori); `web/index.html` (link di andata e ritorno).
- **Perché**: voce "Registrazione utente" della griglia; la traccia chiede conferma ed errore visibili nelle azioni principali.
- **Test fatto** (in Chrome): dal login il link porta alla registrazione; registrazione valida → messaggio verde e form svuotato; stessa email → messaggio rosso "Email già registrata".

### F7. Pagina catalogo corsi — 09/12/2026
- **File / righe**:
  - `web/corsi.html`
    - righe 16–27: filtri categoria e stato (Tutti / Attivi / Non attivi);
    - righe 29–38: tabella dei corsi, le righe le crea `corsi.js` dentro `<tbody id="righe">`;
    - righe 40–60: form unico per creare e modificare: titolo (`maxlength="100"`), descrizione, categoria, durata (`type="number"`, `min="0.5"`), caselle obbligatorio e attivo; bottoni Salva e Annulla.
  - `web/js/corsi.js`
    - riga 3: `proteggiPagina("REFERENTE")` → il dipendente viene rimandato alla dashboard;
    - riga 12: `idInModifica` → `null` = nuovo corso, altrimenti l'id del corso in modifica: così lo stesso form fa POST o PUT;
    - righe 15–21: `caricaCategorie()` riempie il filtro e il menu del form con `new Option(testo, valore)`;
    - righe 24–63: `caricaCorsi()` → mostra "Caricamento...", costruisce l'indirizzo con i filtri (`URLSearchParams`), crea le righe con `insertRow`/`insertCell` e `textContent` (testo mai eseguito, niente XSS); il bottone Disattiva compare solo sui corsi attivi;
    - `creaBottone()` (bottoni della colonna Azioni) è in `auth.js` righe 89–97, condivisa (F9);
    - righe 66–76: `modifica()` copia i dati del corso nel form e lo porta in vista;
    - righe 79–83: `nuovoCorso()` svuota il form;
    - righe 85–93: `disattiva()` → `PATCH`, messaggio verde, ricarica la tabella;
    - righe 95–107: `elimina()` → chiede conferma (`confirm`), poi `DELETE`; se il backend risponde 409 mostra in rosso "Il corso ha assegnazioni collegate...";
    - righe 110–141: salvataggio con stato di caricamento ("Salvataggio..."), POST o PUT, messaggio di conferma o di errore;
    - righe 143–151: collega filtri e bottone Annulla, poi carica categorie e corsi.
  - `web/js/auth.js` righe 67–74: `mostraMessaggio(testo, tipo)` condivisa da tutte le pagine: paragrafo verde o rosso, portato in vista se è fuori schermo.
  - `web/css/style.css` righe 88–128: textarea, caselle di spunta, bottoni grigio (`secondario`) e rosso (`pericolo`), filtri, tabella (con scorrimento orizzontale su schermi piccoli).
- **Collegato con**: API `/api/categorie` e `/api/corsi` (B10); `proteggiPagina` e menu (F4); `api.js` (F1).
- **Perché**:
  - voci della griglia "Gestione catalogo corsi" e "Disattivazione ed eliminazione corso"; filtri richiesti dalla traccia: categoria e attivo/non attivo;
  - la traccia chiede caricamento, errore e conferma nelle azioni principali e un messaggio chiaro per le operazioni non consentite (il 409);
  - tabella e filtri in alto, form sotto: il catalogo si vede subito.
- **Test fatto** (in Chrome, come referente): tabella con 6 corsi; filtro "Non attivi" → solo Primo soccorso; filtro Sicurezza → 2 corsi; creazione → "Corso creato"; Modifica → form compilato, salvataggio → riga aggiornata (obbligatorio Sì); Disattiva → messaggio verde; Elimina "Formazione antincendio" → messaggio rosso del 409; Elimina corso nuovo → eliminato. Corso di prova cancellato a fine test.

### F8. Pagina assegnazioni (referente) — 09/12/2026
- **File / righe**:
  - `web/assegnazioni.html`
    - righe 16–35: filtri stato, categoria, corso, dipendente;
    - righe 37–47: tabella (dipendente, corso, categoria, date, stato, azioni);
    - righe 49–70: form "Nuova assegnazione" (anche per la modifica, F11): dipendente, corso (solo attivi), data di assegnazione e scadenza con `type="date"` (calendario del browser, invia `AAAA-MM-GG`).
  - `web/js/assegnazioni.js`
    - riga 3: `proteggiPagina("REFERENTE")`;
    - righe 10–15: oggetto `filtri` → le chiavi sono già i nomi dei parametri dell'API, così il ciclo delle righe 53–55 costruisce l'indirizzo da solo;
    - righe 22–46: `caricaMenu()` → con `Promise.all` scarica categorie, corsi e dipendenti **in parallelo**; nel form mette **solo i corsi attivi** (riga 35), nel filtro tutti;
    - righe 49–89: `caricaAssegnazioni()` → caricamento, chiamata con filtri, righe con `textContent`; i bottoni Modifica e Annulla compaiono solo per assegnazioni "Assegnato" o "Scaduto";
    - righe 118–129: `annulla()` → conferma con `confirm`, poi `PATCH /annulla`;
    - righe 132–162: invio del form → `POST` (nuova) o `PUT` (modifica, F11), messaggio di conferma o errore del server (es. scadenza prima dell'assegnazione);
    - righe 164–174: data di oggi come valore iniziale, filtri collegati, primo caricamento.
  - `web/js/auth.js` righe 76–79 `formattaData()` (`2026-12-31` → `31/12/2026`) e righe 81–87 `etichettaStato()` (etichetta colorata dello stato), condivise con le prossime pagine.
  - `web/css/style.css` righe 130–140: colori degli stati (blu Assegnato, verde Completato, rosso Scaduto, grigio Annullato); riga 141: bottoni delle azioni sulla stessa riga.
- **Collegato con**: API B12, `/api/categorie` e `/api/corsi` (B10); `proteggiPagina` e `mostraMessaggio` (F4, F7).
- **Perché**:
  - voci della griglia "Gestione delle assegnazioni" ed "Elenco assegnazioni e filtri"; filtri richiesti dalla traccia per il referente: stato, categoria, corso, dipendente;
  - "corso non attivo non usabile né in UI né in API": nel form non compare (UI) e il backend lo rifiuta comunque (API, B12);
  - stato colorato: si legge subito quali corsi sono scaduti;
  - conferma prima di annullare, messaggi verdi e rossi, stato di caricamento (regole frontend della traccia).
- **Test fatto** (in Chrome, come referente): 16 righe; filtro Luca → 6; Scaduto → 3; Privacy e GDPR → 4; Excel → 3; nel form non compare "Primo soccorso" (non attivo); nuova assegnazione → "Corso assegnato" e 17 righe; Scadenza → "Scadenza aggiornata" (15/05/2027); scadenza 2020 → messaggio rosso; Annulla → stato Annullato e bottoni spariti; scadenza prima dell'assegnazione nel form → messaggio rosso. Assegnazione di prova cancellata.

### F9. Area dipendente "I miei corsi" e riepilogo nella dashboard — 09/12/2026
- **File / righe**:
  - `web/miei-corsi.html`
    - righe 16–21: riquadro del dettaglio (nascosto finché non si clicca "Dettaglio"); riga 19: elenco `<dl>` con i dati (F11);
    - righe 23–39: filtri stato, categoria e "Scadenza entro il" (`type="date"`);
    - righe 41–51: tabella con titolo, categoria, durata, data di assegnazione, scadenza, stato, data di completamento (le colonne chieste dalla traccia).
  - `web/js/miei-corsi.js`
    - riga 3: `proteggiPagina("DIPENDENTE")` → il referente viene rimandato alla dashboard;
    - righe 7–11: filtri con i nomi dei parametri dell'API (`stato`, `categoria_id`, `scadenza_entro`);
    - righe 21–61: `caricaMieiCorsi()` → chiama la stessa `GET /api/assegnazioni` del referente: è il **backend** che restituisce solo le assegnazioni del dipendente loggato (B12); bottone "Completa" solo per "Assegnato" o "Scaduto";
    - righe 65–97: `mostraDettaglio(id)` → legge i dati da `GET /api/assegnazioni/:id` (F11) e mostra titolo, descrizione e tutti i dati con `textContent`;
    - righe 99–110: `completa()` → conferma, `PATCH /completa`, messaggio verde, tabella aggiornata;
    - righe 112–123: filtri collegati, bottone Chiudi, primo caricamento.
  - `web/js/dashboard.js` righe 7–40: `caricaRiepilogo()` → conta le assegnazioni per stato (Completati, Da completare = in corso + scaduti, Di cui scaduti) e mostra le 5 prossime scadenze. Lo **stesso codice** vale per i due ruoli: il dipendente riceve dal backend solo le proprie, il referente tutte (per il referente si aggiunge il nome del dipendente, riga 36).
  - `web/js/auth.js` righe 89–97: `creaBottone()` spostata qui da `corsi.js` e `assegnazioni.js`: ora la usano tre pagine, una sola copia.
  - `web/css/style.css` righe 143–154: riquadri del riepilogo (colori presi dalle classi `stato-...`).
- **Collegato con**: API `GET /api/assegnazioni` e `PATCH /completa` (B12, B13); `formattaData`, `etichettaStato`, `mostraMessaggio`, `creaBottone` in `auth.js`; menu "I miei corsi" (F4).
- **Perché**:
  - voci della griglia "Assegnazioni del dipendente" (vede solo le proprie e può filtrarle) e "Completamento e riepilogo personale" (dettaglio, completamento, riepilogo dei corsi completati e da completare);
  - filtri chiesti dalla traccia per il dipendente: stato, categoria, scadenza;
  - la dashboard diversa per ruolo migliora anche la voce "Login e accesso per ruolo".
- **Test fatto** (in Chrome): come Mario → dashboard 5 completati, 4 da completare, 2 scaduti e 2 prossime scadenze; "I miei corsi" 10 righe con le colonne richieste; filtro Scaduto → 2; Sicurezza → 4; scadenza entro 30/09/2026 → 4; Dettaglio → descrizione mostrata; Segna completato su un corso scaduto → messaggio verde e stato Completato; Mario su `assegnazioni.html` e Alvise su `miei-corsi.html` → rimandati alla dashboard; come Alvise → dashboard con i totali (7 / 7 / 3) e i nomi dei dipendenti; corsi e assegnazioni funzionano ancora dopo lo spostamento di `creaBottone`. Dati riportati allo stato del seed.

### F10. Pagina statistiche — 09/12/2026
- **File / righe**:
  - `web/statistiche.html`
    - riga 14: spiegazione per chi legge (mese di assegnazione, annullate escluse);
    - righe 17–30: filtri "Dal mese" / "Al mese" (`type="month"`), categoria, dipendente;
    - righe 32–40: tabella con `<tfoot>` per la riga del totale.
  - `web/js/statistiche.js`
    - riga 3: `proteggiPagina("REFERENTE")`;
    - righe 15–18: `nomeMese()` → `"2026-09"` diventa `"settembre 2026"` con `toLocaleDateString("it-IT")`;
    - righe 21–29: `cellaPercentuale()` → numero e barra verde lunga quanto la percentuale (`style.width`);
    - righe 31–39: menu di categorie e dipendenti, scaricati in parallelo;
    - righe 41–83: `caricaStatistiche()` → caricamento, chiamata con filtri, righe della tabella; righe 74–82: riga **Totale** con `reduce` (somma di assegnati e completati) e percentuale complessiva;
    - righe 85–93: filtri collegati e primo caricamento.
  - `web/css/style.css` righe 156–171: riga del totale in grassetto e barra della percentuale.
- **Collegato con**: API B14; `/api/categorie` (B10) e `/api/utenti/dipendenti` (B12); `proteggiPagina`, `mostraMessaggio` (F4, F7).
- **Perché**: voce della griglia "Riepilogo e statistiche"; la traccia chiede di mostrare assegnati, completati e % di completamento per mese e categoria con filtri periodo, categoria, dipendente. La barra rende la percentuale leggibile a colpo d'occhio, senza librerie di grafici.
- **Test fatto** (in Chrome, come referente): 11 righe, totale 14 / 7 / 50%; ottobre–novembre → 3 righe, 4 / 1 / 25%; più filtro Mario → 3 / 1 / 33%; Sicurezza → 4 righe, 100%; Qualità → "Nessun dato per i filtri scelti".

### F11. Modifica assegnazione, pagina Dipendenti, dettaglio dall'API e nuovi colori — 09/12/2026
- **File / righe**:
  - `web/assegnazioni.html` riga 50: titolo del form con id (cambia tra "Nuova assegnazione" e "Modifica assegnazione"); riga 69: bottone "Annulla modifica", nascosto finché non si modifica.
  - `web/js/assegnazioni.js`:
    - riga 17: `idInModifica` → `null` = nuova assegnazione, altrimenti l'id da modificare: lo stesso form fa POST o PUT (come nei corsi);
    - righe 43–45: se l'indirizzo è `assegnazioni.html?dipendente_id=3` (dalla pagina Dipendenti) il filtro dipendente è già impostato;
    - righe 92–106: `modifica()` → copia l'assegnazione nel form; se il corso nel frattempo è stato disattivato lo aggiunge al menu solo per questa modifica (righe 96–98);
    - righe 109–116: `nuovaAssegnazione()` → svuota il form e torna in modalità "nuova";
    - righe 147–153: `PUT /api/assegnazioni/:id` se c'è `idInModifica`, altrimenti `POST`;
    - il vecchio cambio scadenza con `prompt()` è stato tolto: ora si usa il form.
  - `web/dipendenti.html` + `web/js/dipendenti.js` (nuovi): tabella dei dipendenti con assegnati, completati, da completare e scaduti;
    - riga 3: `proteggiPagina("REFERENTE")`;
    - riga 12: scarica dipendenti e assegnazioni in parallelo;
    - righe 27–28: per ogni dipendente filtra le sue assegnazioni (senza le annullate) e le conta per stato;
    - righe 39–43: bottone "Vedi assegnazioni" → apre la pagina Assegnazioni già filtrata su quel dipendente.
  - `web/js/auth.js` riga 14: voce "Dipendenti" nel menu del referente.
  - `web/js/miei-corsi.js` righe 65–97: il dettaglio ora viene letto da `GET /api/assegnazioni/:id` e mostrato come elenco `<dl>` etichetta–valore; `web/miei-corsi.html` riga 19.
  - `web/corsi.html` riga 33 e `web/js/corsi.js` riga 50: colonna **Descrizione** nel catalogo; riga 52: durata in formato italiano (`1,5` invece di `1.5`) con `toLocaleString("it-IT")`.
  - `web/js/api.js` righe 19–22: messaggio "Server non raggiungibile" se il backend è spento.
  - `web/css/style.css`:
    - righe 1–11: **nuovi colori** (verde bosco `#2e5e4e`, sfondo color carta `#f5f2ea`, accento ocra `#c98a2c`); la struttura delle pagine è rimasta la stessa, cambiano solo i colori (anche le tinte di messaggi, intestazioni di tabella e stati);
    - riga 84: voce attiva del menu sottolineata in ocra; riga 169: barra delle statistiche in ocra;
    - righe 173–176: stile dell'elenco `.dati` del dettaglio.
- **Collegato con**: API B15; `GET /api/utenti/dipendenti` e `GET /api/assegnazioni` (B12); `creaBottone`, `etichettaStato`, `formattaData` in `auth.js`.
- **Perché**:
  - la traccia chiede che il referente possa "modificare o annullare una assegnazione" e "visualizzare l'elenco dei dipendenti", e che per ogni corso sia visibile la **descrizione**;
  - un form al posto di `prompt()` è più chiaro e permette di cambiare anche corso, dipendente e data di assegnazione (voci della griglia "Gestione delle assegnazioni" e "Usabilità");
  - colori propri: l'interfaccia resta semplice ma non è identica a quelle generate in modo standard.
- **Test fatto** (in Chrome): login con password errata → messaggio rosso; referente: dashboard, corsi con descrizione e durata "1,5", Dipendenti (Sara 6/3/3/2, Mario 9/5/4/2, Luca 5/2/3/1) → "Vedi assegnazioni" su Luca apre Assegnazioni filtrata su Luca (6 righe); Modifica di un'assegnazione → form compilato, scadenza prima dell'assegnazione → errore rosso, scadenza valida → "Assegnazione modificata" e stato da Scaduto ad Assegnato; statistiche con percentuali 67%, 33%, 50%; dipendente Sara: menu Dashboard e I miei corsi, Dettaglio con i dati presi dall'API; Sara su `dipendenti.html` → rimandata alla dashboard. Dati di prova ripristinati.
