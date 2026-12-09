# Academy aziendale – Prova d'esame

Traccia completa: `Prova_03_Academy_Aziendale_Percorsi_Formativi_Interni.pdf`. Le specifiche funzionali sono vincolanti; endpoint e modello dati del PDF sono solo suggeriti.

Lingua: rispondi sempre in italiano. Nomi di dominio (Corso, Assegnazione, Utente, Ruolo...) in italiano come nella traccia.

## Workflow (obbligatorio)

Repository: https://github.com/tommasobocalon-dotcom/2-prova-esame.git

1. Implemento una funzionalità e te la faccio controllare.
2. Controlla la funzionalità: correttezza rispetto alla traccia, autorizzazioni lato backend, validazioni lato server, bug evidenti. Segnala i problemi, non riscrivere codice non richiesto.
3. Alla fine chiedimi sempre: **"Vuoi committare e pushare?"**
4. Se rispondo sì, **prima del commit aggiorna sempre `SPIEGAZIONE.md` senza che te lo chieda** (vedi sotto) e includilo nel commit. Poi `git add` dei soli file pertinenti, commit con messaggio Conventional Commits in italiano (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`), push sul branch corrente.
5. Mai committare o pushare senza la mia conferma esplicita. Mai `--force`, mai riscrivere la history.
6. Mai committare file `.env`, credenziali reali, `node_modules`, build output, database locali.

## SPIEGAZIONE.md (obbligatorio a ogni commit)

Diario del progetto per l'esame. Prima di ogni commit aggiungi o aggiorna le voci per ciò che è cambiato:
- Metti la voce nella sezione giusta: DOCUMENTAZIONE, DOCKER, DATABASE, BACKEND, FRONTEND (aggiungine una nuova se serve). Codice progressivo (es. DB5, B4, F3) e data.
- Campi di ogni voce: **File / righe** (numeri di riga reali e aggiornati), **Cosa**, **Collegato con** (altri file e righe con cui interagisce), **Perché** (motivo e regola della traccia soddisfatta).
- Se una modifica sposta le righe di voci già scritte, aggiorna anche quei numeri.
- Linguaggio semplice: deve servirmi per spiegare all'esame cosa ho fatto.

## Stack

- Database: PostgreSQL (query SQL parametrizzate con `pg`, niente ORM).
- Backend: Node.js + Express 5 in `api/`, JWT + `bcryptjs`, Swagger su `/api-docs`.
- Frontend: HTML, CSS, JS vanilla in `web/` (CSR, `fetch`, nessun framework né build), servito da Nginx.
- Database: script in `db/` (`schema.sql`, `seed.sql`).
- Esecuzione: **Docker Compose**, servizi `db` (postgres:16-alpine), `api` (node:20-alpine), `web` (nginx:alpine), `pgadmin`.

Struttura semplice (dettagli in `prd.md` sezione 3), da mantenere così:
- `api/src/`: `server.js`, `app.js`, `db.js`, `auth.js` (middleware JWT + ruolo), `validazione.js`, `routes/<risorsa>.js` (endpoint + query SQL della risorsa in un unico file).
- `web/`: una pagina `<pagina>.html` nella root + `js/<pagina>.js`; codice condiviso solo in `js/api.js` e `js/auth.js`; stile in `css/style.css`.
- Non aggiungere livelli (controllers, services, repositories...) né cartelle nuove senza chiedermelo.

Perché Docker: tutto parte con un solo comando, senza installare PostgreSQL o Node; stesso ambiente su ogni macchina (mia, dell'esaminatore, server); il DB si crea da solo con schema e seed e si resetta con `docker compose down -v`. Spiegazione completa in `prd.md`, sezione 3bis.

Regole Docker:
- Avvio: `docker compose up -d --build`. Verifica ogni funzionalità girando nei container, non con Node o Postgres locali.
- Dentro i container il DB si raggiunge con host `db`, non `localhost`.
- `db/schema.sql` e `db/seed.sql` girano solo a volume vuoto: dopo modifiche serve `docker compose down -v`. Avvisami prima di farlo, cancella i dati.
- Dopo modifiche in `api/`: `docker compose up -d --build api`. Modifiche in `web/` visibili subito (volume montato).
- URL: web http://localhost:8080, API http://localhost:3000/api, Swagger http://localhost:3000/api-docs, pgAdmin http://localhost:5051, DB da host `localhost:5434`.
- Configurazione solo tramite `.env` (mai committato) e `.env.example` (committato).

Dettagli completi (struttura, modello dati, API, piano di sviluppo): vedi `prd.md`. Segui il piano di sviluppo della sezione 13 un passo alla volta.

## Requisiti non negoziabili (dalla traccia)

- Frontend CSR separato dal backend; comunicazione solo via API.
- Database relazionale con vincoli (FK, unique email, check durata > 0).
- Autenticazione su tutte le API: **nessuna API pubblica** tranne login/registrazione.
- Ruoli: `Dipendente`, `Referente Academy`.
- Ogni regola va applicata **nel backend**, non solo nascondendo pulsanti nel frontend.
- Strumento di test API (Swagger/OpenAPI preferito).
- Seed con dati realistici: almeno un utente per ruolo, più dipendenti, corsi attivi e non attivi, assegnazioni in tutti gli stati, su più mesi e categorie (per testare statistiche e filtri).

## Regole funzionali (da verificare in ogni review)

- Dipendente vede e completa **solo** le proprie assegnazioni. Accesso all'assegnazione di altri: 403/404.
- Solo Referente: CRUD corsi, assegnazioni, modifica/annullamento, statistiche, elenco dipendenti.
- Corso con assegnazioni collegate: non eliminabile (solo disattivabile).
- Corso non attivo: non usabile per nuove assegnazioni (né in UI né in API).
- Stati assegnazione: `Assegnato`, `Completato`, `Scaduto`, `Annullato`. Nessun altro valore accettato.
- `Scaduto` = scadenza passata e non completato. Calcolarlo in modo coerente (in lettura o con job), mai lasciarlo incoerente.

## Validazioni lato server (obbligatorie)

- Email obbligatoria e univoca; password non vuota.
- Corso: titolo obbligatorio, categoria obbligatoria, durata ore > 0.
- Assegnazione: corso e dipendente obbligatori; `DataScadenza >= DataAssegnazione`; `DataCompletamento >= DataAssegnazione` se presente; stato nell'insieme previsto.
- Errori di validazione: HTTP 400 con messaggio leggibile, mostrato nel frontend.

## Frontend

- Menu e dashboard diversi per ruolo; mostra solo le funzioni del ruolo corrente.
- Route riservate protette: utente non autenticato rediretto al login.
- Gestisci sempre stati di caricamento, errore e conferma nelle azioni principali.
- Messaggio chiaro per credenziali errate e per operazioni non consentite.
- Liste assegnazioni dipendente: titolo, categoria, durata, data assegnazione, scadenza, stato, data completamento.
- Filtri richiesti:
  - Dipendente: stato, categoria, scadenza.
  - Referente (assegnazioni): stato, categoria, corso, dipendente.
  - Corsi: categoria, attivo/non attivo.
  - Statistiche: mese/periodo, categoria, dipendente. Mostra assegnati, completati, % completamento per mese e categoria.

## Stile del codice

- Codice semplice e leggibile, coerente con le convenzioni del framework scelto.
- Niente astrazioni o dipendenze non necessarie.
- Password sempre hashate (bcrypt o equivalente). Segreti in variabili d'ambiente, con `.env.example` committato.
- Status HTTP corretti: 200/201/204, 400 validazione, 401 non autenticato, 403 non autorizzato, 404 non trovato, 409 conflitto (es. eliminazione corso con assegnazioni).

## Consegna

- README con: istruzioni di avvio, URL Swagger/strumento test API, **credenziali utenti di test**.
- Deployment opzionale (punteggio extra): URL con nome e cognome, es. `https://app-nome-cognome.host.dominio`.
