# Academy aziendale – Percorsi formativi interni

Applicazione web per gestire i corsi di formazione interni di un'azienda:
il **Referente Academy** gestisce catalogo corsi, assegnazioni ai dipendenti e statistiche;
il **Dipendente** consulta i propri corsi assegnati e li segna come completati.

**Online:** https://academy-tommaso-bocalon.onrender.com · Swagger: https://api-academy-tommaso-bocalon.onrender.com/api-docs (vedi "Deploy su Render" in fondo)

- **Frontend**: HTML, CSS e JavaScript (rendering lato client, `fetch` verso le API), servito da Nginx
- **Backend**: Node.js + Express 5, autenticazione JWT, password con hash bcrypt
- **Database**: PostgreSQL 16 con vincoli (chiavi esterne, email univoca, durata > 0, stati ammessi)
- **Test API**: Swagger / OpenAPI
- **Esecuzione**: Docker Compose

## Requisiti

Solo [Docker Desktop](https://www.docker.com/products/docker-desktop/) (con Docker Compose). Non serve installare Node.js né PostgreSQL.

## Avvio

```bash
cp .env.example .env              # configurazione (i valori di esempio vanno bene in locale)
docker compose up -d --build      # avvia database, API, frontend e pgAdmin
```

Al primo avvio il database viene creato da solo con tabelle (`db/schema.sql`) e dati di prova (`db/seed.sql`).

| Servizio | Indirizzo |
|---|---|
| Applicazione web | http://localhost:8080 |
| API | http://localhost:3000/api |
| **Swagger (test delle API)** | **http://localhost:3000/api-docs** |
| pgAdmin (database) | http://localhost:5051 |
| PostgreSQL dall'host | `localhost:5434` (utente, password e DB in `.env`) |

Comandi utili:

```bash
docker compose ps                 # stato dei servizi
docker compose logs api           # log del backend
docker compose down               # ferma tutto (i dati restano)
docker compose down -v            # ferma tutto e CANCELLA i dati: al prossimo avvio il DB riparte dal seed
```

## Credenziali di test

Tutti gli utenti di prova hanno la password **`Password123!`**

| Ruolo | Nome | Email |
|---|---|---|
| Referente Academy | Alvise Marchi | `alvise.marchi@gmail.example` |
| Dipendente | Mario Rossi | `mario.rossi@gmail.example` |
| Dipendente | Luca Verdi | `luca.verdi@gmail.example` |
| Dipendente | Sara Neri | `sara.neri@gmail.example` |

Dalla pagina di login si può anche **registrare un nuovo utente** scegliendo il ruolo (ammesso dalla traccia per semplificare il test).

## Dati di prova

- 5 categorie e 6 corsi, di cui uno **non attivo** ("Primo soccorso aziendale") e uno **senza assegnazioni** ("Norme ISO 9001", l'unico eliminabile)
- 22 assegnazioni da luglio a dicembre 2026, su tre dipendenti e quattro categorie, in tutti gli stati: `Assegnato`, `Completato`, `Scaduto`, `Annullato`; più dipendenti nello stesso mese e categoria, così le statistiche mostrano percentuali intermedie
- "Scaduto" non è salvato: lo calcola la view `v_assegnazioni` (scadenza passata e corso non completato), quindi è sempre coerente con la data di oggi

## Come provare le API con Swagger

1. Aprire http://localhost:3000/api-docs
2. `POST /api/utenti/login` → **Try it out** → **Execute** (le credenziali del referente sono già precompilate) → copiare il `token` dalla risposta
3. Cliccare **Authorize** in alto, incollare il token (senza scrivere "Bearer") e confermare
4. Provare gli altri endpoint. Per vedere i controlli per ruolo, rifare il login con un dipendente e chiamare un'API del referente: risposta **403**

## Funzionalità

| Ruolo | Pagina | Cosa fa |
|---|---|---|
| Tutti | Login / Registrazione | Accesso con messaggio chiaro per credenziali errate; registrazione con scelta del ruolo |
| Tutti | Dashboard | Riepilogo per stato (completati, da completare, scaduti) e prossime scadenze; menu diverso per ruolo |
| Dipendente | I miei corsi | Solo le proprie assegnazioni; filtri per stato, categoria, scadenza; dettaglio del corso; "Completa" |
| Referente | Corsi | Catalogo (con descrizione) e filtri per categoria e attivo/non attivo; crea, modifica, disattiva, elimina |
| Referente | Assegnazioni | Tutte le assegnazioni con filtri per stato, categoria, corso, dipendente; nuova assegnazione (solo corsi attivi), modifica, annullamento |
| Referente | Dipendenti | Elenco dei dipendenti con assegnati, completati, da completare e scaduti; link alle loro assegnazioni |
| Referente | Statistiche | Assegnati, completati e % di completamento per mese e categoria, con filtri per periodo, categoria, dipendente |

## Regole applicate nel backend

Ogni regola è controllata dalle API, non solo nascosta nell'interfaccia:

- tutte le API richiedono il token JWT, tranne login e registrazione (**401** senza token)
- le API di gestione (corsi, assegnazioni, statistiche, elenco dipendenti) sono solo per il referente (**403**)
- il dipendente vede e completa **solo** le proprie assegnazioni: quella di un altro dà **404**
- un corso con assegnazioni non si può eliminare (**409**), solo disattivare
- un corso non attivo non si può usare per nuove assegnazioni (**400**)
- validazioni con messaggio leggibile (**400**): email e password obbligatorie, email univoca (**409**), titolo e categoria obbligatori, durata > 0, scadenza non prima della data di assegnazione, stato tra quelli ammessi

## Struttura del progetto

```
api/                    backend Node.js + Express
  openapi.json          documentazione Swagger
  src/app.js            configurazione Express (CORS, JSON, Swagger, router, errori)
  src/auth.js           middleware: autenticazione JWT e controllo del ruolo
  src/db.js             connessione a PostgreSQL
  src/routes/           un file per risorsa: endpoint + query SQL
web/                    frontend (una pagina .html + uno script in js/ per pagina)
  js/api.js             chiamate alle API con il token
  js/auth.js            protezione delle pagine, menu per ruolo, funzioni condivise
db/schema.sql           tabelle, vincoli e view
db/seed.sql             dati di prova
docker-compose.yml      servizi db, api, web, pgadmin
SPIEGAZIONE.md          diario dettagliato del progetto (file, righe, motivi)
```

## Deploy su Render

L'applicazione è pubblicata su [Render](https://render.com) (API e frontend, file `render.yaml`) con il database su [Neon](https://neon.com):

| Risorsa | Indirizzo |
|---|---|
| Frontend (sito statico, cartella `web/`) | https://academy-tommaso-bocalon.onrender.com |
| API (Node.js, cartella `api/`) | https://api-academy-tommaso-bocalon.onrender.com/api |
| Swagger | https://api-academy-tommaso-bocalon.onrender.com/api-docs |
| Database | PostgreSQL su Neon (piano free) |

Note:
- con il piano gratuito l'API si "addormenta" dopo 15 minuti senza richieste: **la prima chiamata può impiegare fino a un minuto**, poi è veloce;
- il frontend sceglie da solo l'API giusta: `localhost:3000` in locale, quella di Render online (`web/js/api.js` righe 2–4);
- le credenziali di test sono le stesse della tabella sopra.

Passi per ripetere il deploy:
1. Su Neon: creare un progetto (PostgreSQL 16), aprire **SQL Editor** ed eseguire prima il contenuto di `db/schema.sql`, poi quello di `db/seed.sql`. Copiare la **connection string** (pulsante Connect).
2. Su Render: **New → Blueprint**, scegliere questo repository: vengono creati API e frontend. Quando chiede `DATABASE_URL`, incollare la connection string di Neon.
3. Aprire il frontend e fare il login.
