# PRD – Academy aziendale: gestione percorsi formativi interni

Riferimento: `Prova_03_Academy_Aziendale_Percorsi_Formativi_Interni.pdf`.

## 1. Obiettivo

Piattaforma web interna per l'Academy aziendale:

- i **Referenti Academy** creano corsi, li organizzano per categoria, li assegnano ai dipendenti e monitorano l'avanzamento con statistiche per mese e categoria;
- i **Dipendenti** consultano i corsi assegnati, vedono le scadenze e segnano i corsi come completati.

Valutazione basata sul comportamento osservabile dal frontend: ogni caso d'uso deve essere eseguibile dall'interfaccia, con regole, validazioni e autorizzazioni applicate anche dal backend.

## 2. Stack tecnologico

| Livello | Tecnologia |
|---|---|
| Database | PostgreSQL |
| Backend | Node.js + Express (API REST JSON) |
| Frontend | HTML, CSS, JavaScript vanilla (CSR, `fetch` verso le API) |
| Autenticazione | JWT (header `Authorization: Bearer <token>`), password con `bcryptjs` |
| Documentazione / test API | Swagger UI (`swagger-ui-express` + `openapi.json`) |
| Esecuzione | Docker + Docker Compose (container `db`, `api`, `web`, `pgadmin`) |

Dipendenze backend: `express` 5, `pg`, `bcryptjs`, `jsonwebtoken`, `cors`, `swagger-ui-express`. Nessun ORM: query SQL parametrizzate con `pg`. Niente `dotenv`: le variabili d'ambiente arrivano da Docker Compose.

Frontend senza framework e senza build: pagine HTML statiche, ognuna con il proprio script; il contenuto è renderizzato da JS dopo le chiamate API.

## 3. Struttura del progetto

```
/
├── api/                        # BACKEND (container api)
│   ├── src/
│   │   ├── server.js           # avvio server
│   │   ├── app.js              # setup Express: CORS, JSON, Swagger, router, gestione errori
│   │   ├── db.js               # Pool pg
│   │   ├── auth.js             # middleware: autenticazione (JWT) e richiediRuolo
│   │   ├── validazione.js      # funzioni di validazione dei dati ricevuti
│   │   └── routes/             # un file per risorsa: endpoint + query SQL
│   │       ├── utenti.js
│   │       ├── categorie.js
│   │       ├── corsi.js
│   │       ├── assegnazioni.js
│   │       └── statistiche.js
│   ├── openapi.json            # specifica Swagger
│   ├── Dockerfile
│   ├── .dockerignore
│   └── package.json
├── web/                        # FRONTEND (container web, Nginx)
│   ├── index.html              # login
│   ├── dashboard.html
│   ├── miei-corsi.html         # area dipendente
│   ├── corsi.html              # catalogo (referente)
│   ├── assegnazioni.html       # gestione assegnazioni (referente)
│   ├── utenti.html             # elenco e creazione utenti (referente)
│   ├── statistiche.html        # riepilogo (referente)
│   ├── css/style.css
│   └── js/
│       ├── api.js              # fetch + token + errori
│       ├── auth.js             # sessione, protezione pagine, menu per ruolo, messaggi
│       └── <pagina>.js         # uno script per pagina (corsi.js, assegnazioni.js, ...)
├── db/
│   ├── schema.sql              # tabelle, vincoli, view (montato come 01_schema.sql)
│   ├── seed.sql                # dati iniziali (montato come 02_seed.sql)
│   └── pgadmin/servers.json    # connessione pgAdmin preconfigurata
├── docker-compose.yml
├── .env.example                # variabili usate da Compose (copiare in .env)
├── README.md
├── CLAUDE.md
├── SPIEGAZIONE.md              # diario: cosa è stato fatto, dove e perché
└── prd.md
```

Struttura volutamente semplice: ogni risorsa ha **un solo file** nel backend (`routes/corsi.js` contiene tutti gli endpoint dei corsi con le relative query) e **una pagina + uno script** nel frontend (`corsi.html` + `js/corsi.js`). Per sapere dove si trova qualcosa basta il nome della risorsa.

Flusso di una richiesta nel backend: `app.js` → `auth.js` (token e ruolo) → `routes/<risorsa>.js` (validazione con `validazione.js`, query SQL, risposta) → PostgreSQL. La sicurezza resta centralizzata nel middleware `auth.js`, applicato a ogni router.

Backend e frontend sono separati, ognuno nel proprio container: il backend espone solo API (porta 3000), il frontend è servito come statico da Nginx (porta 8080). CORS abilitato per l'origine del frontend.

## 3bis. Docker

### Perché usiamo Docker

Docker impacchetta ogni parte dell'applicazione (database, backend, frontend) in un **container**: un ambiente isolato che contiene già tutto ciò che serve per farla girare (sistema base, Node.js, PostgreSQL, Nginx, dipendenze, configurazione).

Vantaggi concreti per questo progetto:

- **Un solo comando per avviare tutto**: `docker compose up` avvia database, backend e frontend. Chi valuta la prova non deve installare PostgreSQL, Node.js o configurare nulla a mano: basta Docker.
- **Stesso ambiente ovunque**: le versioni sono fissate nei file Docker (es. `postgres:16`, `node:20`). Se funziona sul mio computer, funziona anche su quello dell'esaminatore e sul server di deployment. Niente "da me andava".
- **Database pronto con i dati di test**: al primo avvio il container PostgreSQL esegue automaticamente `db/schema.sql` e `db/seed.sql`, quindi l'app parte già con tabelle e utenti demo.
- **Reset facile**: `docker compose down -v` cancella il database; al successivo `up` viene ricreato pulito con il seed. Utile per ripetere i test da zero.
- **Isolamento**: niente PostgreSQL installato sul sistema, niente conflitti con altri progetti. Spento il container, il computer resta pulito.
- **Separazione frontend/backend/DB resa evidente**: ogni componente richiesto dalla traccia è un servizio distinto, che comunica con gli altri solo tramite rete (API HTTP e connessione al DB).
- **Deployment semplificato**: le stesse immagini possono essere pubblicate su un server o su servizi cloud (punteggio extra della traccia).

### Concetti base

| Termine | Significato |
|---|---|
| Immagine | "Stampo" di sola lettura con sistema e software (es. `postgres:16-alpine`) |
| Container | Istanza in esecuzione di un'immagine |
| Dockerfile | Ricetta per costruire un'immagine personalizzata (qui: il backend) |
| Docker Compose | File `docker-compose.yml` che descrive e avvia più container insieme |
| Volume | Spazio persistente: i dati del DB sopravvivono al riavvio dei container |
| Rete | I container si raggiungono per nome di servizio (il backend usa host `db`) |

### Servizi

| Servizio | Immagine | Porta host | Ruolo |
|---|---|---|---|
| `db` | `postgres:16-alpine` | 5434 (`DB_PORT`, evita conflitti con altri Postgres locali su 5432-5433) | Database; volume `pgdata`; esegue `db/schema.sql` e `db/seed.sql` al primo avvio; healthcheck `pg_isready` |
| `api` | build da `api/Dockerfile` (`node:20-alpine`) | 3000 | API Express + Swagger; parte solo quando `db` è healthy |
| `web` | `nginx:alpine` | 8080 | Serve i file statici di `web/` (montati: le modifiche sono visibili subito, basta ricaricare) |
| `pgadmin` | `dpage/pgadmin4:9` | 5051 | Interfaccia web per consultare il DB; server "Academy" già configurato (password: quella del DB) |

Il backend si collega al DB con `DATABASE_URL=postgres://<utente>:<password>@db:5432/<database>` (host `db` = nome del servizio, non `localhost`).

### Comandi principali

```bash
cp .env.example .env              # prima volta
docker compose up -d --build      # avvia tutto (ricostruisce l'api se cambiata)
docker compose ps                 # stato dei container
docker compose logs -f api        # log del backend
docker compose down               # ferma i container (i dati restano)
docker compose down -v            # ferma e cancella il DB (al prossimo up rigenera schema + seed)
docker compose exec db psql -U academy -d academy   # console SQL
```

`db/schema.sql` e `db/seed.sql` vengono eseguiti **solo quando il volume è vuoto**: dopo una modifica a schema o seed serve `docker compose down -v`.

Dopo modifiche al codice di `api/` serve `docker compose up -d --build api`. Le modifiche a `web/` sono immediate.

URL in locale:
- Frontend: http://localhost:8080
- API: http://localhost:3000/api (verifica: `/api/health`)
- Swagger: http://localhost:3000/api-docs
- pgAdmin: http://localhost:5051

## 4. Ruoli

| Codice | Nome | Descrizione |
|---|---|---|
| `DIPENDENTE` | Dipendente | Vede e completa solo le proprie assegnazioni |
| `REFERENTE` | Referente Academy | Gestisce catalogo, assegnazioni, utenti, statistiche |

## 5. User story

### Dipendente
- D1. Accedo con email e password; con credenziali errate vedo un messaggio chiaro.
- D2. Vedo la dashboard con i miei corsi in scadenza e i contatori per stato.
- D3. Vedo l'elenco dei corsi assegnati a me con: titolo, categoria, durata, data assegnazione, scadenza, stato, data completamento.
- D4. Filtro i miei corsi per stato, categoria e scadenza (entro una data).
- D5. Apro il dettaglio di un corso assegnato (con la descrizione del corso).
- D6. Segno un corso come completato; vedo un messaggio di conferma.
- D7. Vedo separatamente i corsi completati e quelli non completati o scaduti (tramite filtro stato / tab).

### Referente Academy
- R1. Accedo e vedo la dashboard con le funzioni del mio ruolo.
- R2. Vedo il catalogo corsi, filtrabile per categoria e attivo/non attivo.
- R3. Creo e modifico un corso (titolo, descrizione, categoria, durata ore, obbligatorio, attivo).
- R4. Disattivo un corso; lo elimino solo se non ha assegnazioni collegate.
- R5. Vedo l'elenco dei dipendenti.
- R6. Creo un dipendente (registrazione utente).
- R7. Assegno un corso attivo a un dipendente con data di scadenza.
- R8. Vedo tutte le assegnazioni, filtrabili per stato, categoria, corso e dipendente.
- R9. Modifico un'assegnazione (scadenza, dipendente, corso) o la annullo.
- R10. Vedo il riepilogo per mese e categoria: assegnati, completati, % completamento, con filtri per periodo, categoria e dipendente.

## 6. Modello dati

### Tabelle

```sql
CREATE TABLE utenti (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(100) NOT NULL,
  cognome     VARCHAR(100) NOT NULL,
  email       VARCHAR(255) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,          -- hash bcrypt
  ruolo       VARCHAR(20)  NOT NULL CHECK (ruolo IN ('DIPENDENTE', 'REFERENTE'))
);

CREATE TABLE categorie (
  id    SERIAL PRIMARY KEY,
  nome  VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE corsi (
  id            SERIAL PRIMARY KEY,
  titolo        VARCHAR(100) NOT NULL CHECK (trim(titolo) <> ''),
  descrizione   TEXT,
  categoria_id  INT NOT NULL REFERENCES categorie(id),
  durata_ore    NUMERIC(5,2) NOT NULL CHECK (durata_ore > 0),
  obbligatorio  BOOLEAN NOT NULL DEFAULT false,
  attivo        BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE assegnazioni (
  id                  SERIAL PRIMARY KEY,
  corso_id            INT  NOT NULL REFERENCES corsi(id) ON DELETE RESTRICT,
  dipendente_id       INT  NOT NULL REFERENCES utenti(id),
  data_assegnazione   DATE NOT NULL DEFAULT CURRENT_DATE,
  data_scadenza       DATE NOT NULL,
  stato               VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                      CHECK (stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')),
  data_completamento  DATE,
  CHECK (data_scadenza >= data_assegnazione),
  CHECK (data_completamento IS NULL OR data_completamento >= data_assegnazione)
);
```

`ON DELETE RESTRICT` su `corso_id` garantisce a livello DB che un corso con assegnazioni non sia eliminabile.

### Stato "Scaduto"

Lo stato `Scaduto` non viene scritto da un job: è calcolato in lettura da una view, così è sempre coerente con la data corrente.

```sql
CREATE VIEW v_assegnazioni AS
SELECT a.*,
       CASE WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE
            THEN 'Scaduto' ELSE a.stato END AS stato_effettivo
FROM assegnazioni a;
```

Tutte le letture (liste, filtri, statistiche) usano `v_assegnazioni` e `stato_effettivo`.

### Transizioni di stato

| Da | Azione | A | Chi |
|---|---|---|---|
| Assegnato / Scaduto | completa | Completato (+ `data_completamento = oggi`) | Dipendente proprietario |
| Assegnato / Scaduto | annulla | Annullato | Referente |
| Completato / Annullato | qualsiasi | — rifiutata con 409 | — |

Un corso scaduto si può ancora completare (completamento in ritardo).

## 7. API

Base path `/api`. Tutte le API richiedono JWT tranne `POST /api/utenti/login`. Errori nel formato `{ "errore": "messaggio", "dettagli": [...] }`.

### Autenticazione e utenti

| Metodo | Path | Ruolo | Descrizione |
|---|---|---|---|
| POST | `/api/utenti/login` | pubblica | `{email, password}` → `{token, utente}`; 401 se errate |
| POST | `/api/utenti/register` | REFERENTE | Crea utente `{nome, cognome, email, password, ruolo}` |
| GET | `/api/utenti/me` | autenticato | Dati dell'utente corrente |
| GET | `/api/utenti?ruolo=DIPENDENTE` | REFERENTE | Elenco utenti (senza password) |

La traccia non prevede API pubbliche: la registrazione è riservata al Referente. Il logout è lato client (rimozione token).

### Categorie

| Metodo | Path | Ruolo | Descrizione |
|---|---|---|---|
| GET | `/api/categorie` | autenticato | Elenco categorie (per select e filtri) |

### Corsi

| Metodo | Path | Ruolo | Descrizione |
|---|---|---|---|
| GET | `/api/corsi?categoria=&attivo=` | REFERENTE | Elenco con filtri |
| GET | `/api/corsi/:id` | REFERENTE | Dettaglio |
| POST | `/api/corsi` | REFERENTE | Crea |
| PUT | `/api/corsi/:id` | REFERENTE | Modifica |
| PUT | `/api/corsi/:id/disattiva` | REFERENTE | Imposta `attivo = false` |
| DELETE | `/api/corsi/:id` | REFERENTE | Elimina; 409 se ha assegnazioni |

Il dipendente vede i dati del corso tramite le proprie assegnazioni.

### Assegnazioni

| Metodo | Path | Ruolo | Descrizione |
|---|---|---|---|
| GET | `/api/assegnazioni-corsi?stato=&categoria=&corso=&dipendente=&scadenzaEntro=` | autenticato | Referente: tutte. Dipendente: solo le proprie (filtro `dipendente` ignorato) |
| GET | `/api/assegnazioni-corsi/:id` | autenticato | Dipendente: 404 se non sua |
| POST | `/api/assegnazioni-corsi` | REFERENTE | `{corsoId, dipendenteId, dataScadenza, dataAssegnazione?}`; 400 se corso non attivo |
| PUT | `/api/assegnazioni-corsi/:id` | REFERENTE | Modifica corso, dipendente, date |
| PUT | `/api/assegnazioni-corsi/:id/annulla` | REFERENTE | Stato → Annullato |
| PUT | `/api/assegnazioni-corsi/:id/completa` | DIPENDENTE proprietario | Stato → Completato |
| DELETE | `/api/assegnazioni-corsi/:id` | REFERENTE | Elimina (errore di inserimento) |

Ogni risposta include i dati del corso (titolo, categoria, durata) e del dipendente (nome, cognome) tramite JOIN.

### Statistiche

| Metodo | Path | Ruolo |
|---|---|---|
| GET | `/api/statistiche/academy?da=2026-01&a=2026-06&categoria=&dipendente=` | REFERENTE |

Risposta:

```json
[
  { "mese": "2026-05", "categoria": "Sicurezza",
    "numeroAssegnazioni": 18, "numeroCompletamenti": 12,
    "percentualeCompletamento": 66.67 }
]
```

Regole di calcolo:
- mese = mese di `data_assegnazione`;
- le assegnazioni `Annullato` sono escluse dal conteggio;
- percentuale = completamenti / assegnazioni × 100, arrotondata a 2 decimali (0 se nessuna assegnazione).

```sql
SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
       c.nome AS categoria,
       COUNT(*) AS numero_assegnazioni,
       COUNT(*) FILTER (WHERE a.stato_effettivo = 'Completato') AS numero_completamenti
FROM v_assegnazioni a
JOIN corsi co ON co.id = a.corso_id
JOIN categorie c ON c.id = co.categoria_id
WHERE a.stato_effettivo <> 'Annullato'
  -- + filtri opzionali parametrizzati
GROUP BY mese, categoria
ORDER BY mese, categoria;
```

## 8. Validazioni lato server

Risposta 400 con elenco errori per campo.

| Entità | Regola |
|---|---|
| Utente | email obbligatoria, formato valido, univoca (409 se esiste); password non vuota; nome e cognome obbligatori; ruolo in `DIPENDENTE`/`REFERENTE` |
| Corso | titolo obbligatorio (non solo spazi); categoria obbligatoria ed esistente; durata ore numero > 0; `obbligatorio`/`attivo` booleani |
| Assegnazione | corso obbligatorio, esistente e **attivo** (in creazione o cambio corso); dipendente obbligatorio, esistente, con ruolo `DIPENDENTE`; date valide; `dataScadenza >= dataAssegnazione`; `dataCompletamento >= dataAssegnazione` se presente; stato nell'insieme previsto |
| Parametri | `:id` intero positivo (400 altrimenti); filtri con valori ammessi |

I vincoli `CHECK`, `UNIQUE` e `FOREIGN KEY` nel DB sono una seconda difesa; gli errori Postgres (`23505`, `23503`, `23514`) vengono tradotti in 409/400 leggibili, mai 500.

## 9. Sicurezza

- Password hashate con `bcryptjs` (mai restituite dalle API).
- JWT firmato con `JWT_SECRET` da `.env`, scadenza 8 ore, payload `{id, ruolo}`.
- Middleware `auth` su tutte le route tranne login: 401 se token mancante o non valido.
- Middleware `richiediRuolo('REFERENTE')` sulle route di gestione: 403 altrimenti.
- Controllo di proprietà: per il dipendente ogni query sulle assegnazioni include `WHERE dipendente_id = req.utente.id`.
- Query SQL sempre parametrizzate (`$1, $2`), mai concatenazione di stringhe.
- Frontend: testo inserito nel DOM con `textContent` (no `innerHTML` con dati utente) per evitare XSS.

## 10. Frontend

### Comportamento comune
- `js/api.js`: aggiunge il token, converte gli errori in messaggi, su 401 rimuove il token e torna al login.
- `js/auth.js`: ogni pagina riservata verifica il token all'avvio; se il ruolo non è ammesso reindirizza alla dashboard.
- Menu generato in base al ruolo: il dipendente non vede Corsi, Assegnazioni, Statistiche.
- Ogni azione mostra: indicatore di caricamento, messaggio di conferma (verde) o di errore (rosso).
- Errori di validazione mostrati vicino ai campi del form; validazione HTML5 (`required`, `min`, `type="date"`) come aiuto, non sostituto del server.
- Stati visualizzati con badge colorati: Assegnato (blu), Completato (verde), Scaduto (rosso), Annullato (grigio).
- Azioni non consentite disabilitate (es. "Completa" su un corso già completato).
- Layout responsive, stile coerente in un solo `style.css`.

### Pagine

| Pagina | Ruolo | Contenuto |
|---|---|---|
| `index.html` | pubblica | Form login, messaggio credenziali errate, credenziali demo indicate nel README |
| `dashboard.html` | entrambi | Dipendente: contatori per stato e prossime scadenze. Referente: contatori globali e link rapidi |
| `miei-corsi.html` | DIPENDENTE | Tabella corsi assegnati, filtri stato/categoria/scadenza, dettaglio in modale, pulsante "Segna completato" |
| `corsi.html` | REFERENTE | Tabella catalogo, filtri, form crea/modifica, disattiva, elimina (con conferma) |
| `assegnazioni.html` | REFERENTE | Tabella assegnazioni, filtri stato/categoria/corso/dipendente, form nuova assegnazione (select solo corsi attivi), modifica, annulla |
| `utenti.html` | REFERENTE | Elenco dipendenti e form di creazione utente (nome, cognome, email, password, ruolo) |
| `statistiche.html` | REFERENTE | Filtri periodo/categoria/dipendente, tabella mese × categoria con %; grafico opzionale (Chart.js da CDN) |

## 11. Dati iniziali (seed)

`db/seed.sql` (password hashate generate con bcrypt) contiene almeno:

- **2 referenti** e **5 dipendenti**;
- **5 categorie**: Sicurezza, Privacy e GDPR, Soft skill, Informatica, Qualità;
- **12 corsi**, di cui 2 non attivi, alcuni obbligatori;
- **~40 assegnazioni** distribuite su almeno 6 mesi, con tutti gli stati: Assegnato (scadenza futura), Scaduto (Assegnato con scadenza passata), Completato, Annullato;
- almeno un corso con assegnazioni (non eliminabile) e uno senza (eliminabile);
- almeno un corso non attivo con assegnazioni storiche.

Credenziali di test (riportate nel README):

| Ruolo | Email | Password |
|---|---|---|
| Referente | `referente@academy.it` | `Password123!` |
| Dipendente | `mario.rossi@academy.it` | `Password123!` |
| Dipendente | `laura.bianchi@academy.it` | `Password123!` |

## 12. Configurazione

`.env.example` nella root (letto automaticamente da Docker Compose):

```
POSTGRES_USER=academy
POSTGRES_PASSWORD=academy
POSTGRES_DB=academy
DB_PORT=5434
PORT=3000
JWT_SECRET=cambiami
CORS_ORIGIN=http://localhost:8080
WEB_PORT=8080
PGADMIN_EMAIL=admin@academy.it
PGADMIN_PASSWORD=admin
PGADMIN_PORT=5051
```

`DATABASE_URL` del backend è composto in `docker-compose.yml` a partire da queste variabili, con host `db`. L'indirizzo dell'API usato dal frontend è in `web/js/api.js` (`API_URL`).

Script `api/package.json`:
- `npm start` – avvia il server (comando del container);
- `npm run dev` – avvio con `node --watch` (sviluppo).

Inizializzazione DB: automatica tramite Docker (vedi sezione 3bis).

Swagger UI disponibile su `http://localhost:3000/api-docs`, con autenticazione Bearer configurata.

## 13. Piano di sviluppo

Ogni passo è una funzionalità da controllare e committare secondo il workflow di `CLAUDE.md`.

0. **Docker – database**: `docker-compose.yml` con servizio `db`, `.env.example`, `.gitignore`. ✅
1. **Struttura progetto**: cartelle `api/`, `web/`, `db/`; Express base con `/api/health` e Swagger; connessione DB; `api/Dockerfile`; servizi `api`, `web`, `pgadmin` in Compose. ✅
2. **Database**: `db/schema.sql` con vincoli e view, `db/seed.sql`.
3. **Autenticazione**: login, JWT, middleware `auth` e `richiediRuolo`, `/me`.
4. **Frontend base**: login (`index.html`), `js/auth.js`, `dashboard.html`, menu per ruolo, CSS.
5. **Corsi**: API CRUD + disattiva + filtri; pagina `corsi.html`.
6. **Utenti**: register (referente), elenco dipendenti; pagina `utenti.html`.
7. **Assegnazioni (referente)**: API CRUD, annulla, filtri; pagina `assegnazioni.html`.
8. **Area dipendente**: lista proprie assegnazioni, dettaglio, completa; pagina `miei-corsi.html`.
9. **Statistiche**: API aggregata + pagina con filtri (+ grafico opzionale).
10. **Swagger**: `openapi.json` completo.
11. **README**: avvio con Docker, credenziali, URL Swagger.
12. **Deployment** (opzionale): server con Docker Compose o servizio cloud che esegue le immagini, URL con nome e cognome.

## 14. Criteri di accettazione

- [ ] Senza token tutte le API (tranne login) rispondono 401; le pagine riservate rimandano al login.
- [ ] Dipendente che chiama API da referente riceve 403.
- [ ] Dipendente che legge o completa l'assegnazione di un altro riceve 404.
- [ ] Corso con assegnazioni: DELETE → 409 con messaggio; senza assegnazioni → eliminato.
- [ ] Corso non attivo: non compare nella select di nuova assegnazione; POST via API → 400.
- [ ] Assegnazione con scadenza passata e non completata appare come "Scaduto".
- [ ] Completare un'assegnazione già completata o annullata → 409.
- [ ] Tutte le validazioni della sezione 8 restituiscono 400 con messaggio mostrato nel form.
- [ ] Email duplicata → 409.
- [ ] Statistiche coerenti con i dati del seed; filtri periodo, categoria e dipendente funzionanti; dipendente riceve 403.
- [ ] Tutti i filtri richiesti presenti e funzionanti dall'interfaccia.
- [ ] Ogni endpoint documentato e provabile da Swagger.
- [ ] Da clone pulito, `cp .env.example .env && docker compose up -d --build` avvia l'app funzionante con i dati di test.

## 15. Fuori ambito

- Recupero password, gestione profilo, upload materiali didattici.
- CRUD delle categorie da interfaccia (categorie fornite dal seed).
- Notifiche email per le scadenze.
- Refresh token e revoca token lato server.
