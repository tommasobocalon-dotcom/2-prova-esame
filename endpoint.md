# Endpoint dell'API

Base URL: `http://localhost:3000` · Swagger: http://localhost:3000/api-docs

Il percorso completo si forma così: il prefisso è in `api/src/app.js` righe 19–23 (es. `/api/corsi`), il resto è nel file della route (es. `/:id`).

Legenda stato: ✅ fatto · ➖ non richiesto

## Tabella completa

| Stato | Metodo | URL | Chi può usarlo | Cosa fa | Risposte | Backend | Frontend | Swagger (`api/openapi.json`) |
|---|---|---|---|---|---|---|---|---|
| ✅ | GET | `/api/health` | pubblico | verifica che API e database rispondano | 200 | `api/src/app.js:14` | — | riga 34 |
| ✅ | POST | `/api/utenti/register` | pubblico | registrazione con scelta del ruolo | 201, 400, 409 | `api/src/routes/utenti.js:65` | `web/js/registrazione.js:16` | riga 69 |
| ✅ | POST | `/api/utenti/login` | pubblico | login: restituisce token JWT e dati utente | 200, 400, 401 | `api/src/routes/utenti.js:11` | `web/js/index.js:21` | riga 42 |
| ✅ | — | logout | autenticato | con JWT non serve un'API: il frontend cancella il token | — | — | `web/js/auth.js:21` (`esci()`) | — |
| ✅ | GET | `/api/utenti/me` | autenticato | dati dell'utente loggato | 200, 401, 404 | `api/src/routes/utenti.js:48` | non usato | riga 99 |
| ✅ | GET | `/api/utenti/dipendenti` | referente | elenco dei dipendenti (senza password) | 200, 401, 403 | `api/src/routes/utenti.js:100` | `web/js/assegnazioni.js:26`, `web/js/statistiche.js:32`, `web/js/dipendenti.js:12` | riga 200 |
| ✅ | GET | `/api/categorie` | autenticato | elenco delle categorie | 200, 401 | `api/src/routes/categorie.js:9` | `web/js/corsi.js:16`, `web/js/miei-corsi.js:14`, `web/js/assegnazioni.js:24`, `web/js/statistiche.js:32` | riga 110 |
| ✅ | GET | `/api/corsi?categoria_id=&attivo=` | referente | elenco dei corsi con filtri categoria e attivo/non attivo | 200, 400, 401, 403 | `api/src/routes/corsi.js:54` | `web/js/corsi.js:33`, `web/js/assegnazioni.js:25` | riga 120 |
| ✅ | GET | `/api/corsi/{id}` | referente | dettaglio di un corso | 200, 400, 403, 404 | `api/src/routes/corsi.js:170` | solo Swagger | riga 151 |
| ✅ | POST | `/api/corsi` | referente | crea un corso | 201, 400, 401, 403 | `api/src/routes/corsi.js:86` | `web/js/corsi.js:130` | riga 135 |
| ✅ | PUT | `/api/corsi/{id}` | referente | modifica un corso (tutti i campi) | 200, 400, 403, 404 | `api/src/routes/corsi.js:111` | `web/js/corsi.js:127` | riga 161 |
| ✅ | DELETE | `/api/corsi/{id}` | referente | elimina un corso, solo se non ha assegnazioni | 204, 403, 404, 409 | `api/src/routes/corsi.js:151` | `web/js/corsi.js:99` | riga 176 |
| ✅ | PATCH | `/api/corsi/{id}/disattiva` | referente | disattiva un corso (la traccia usa PUT) | 200, 403, 404 | `api/src/routes/corsi.js:139` | `web/js/corsi.js:87` | riga 189 |
| ✅ | GET | `/api/assegnazioni?stato=&categoria_id=&corso_id=&dipendente_id=&scadenza_entro=` | entrambi | elenco con filtri; il dipendente vede solo le proprie | 200, 400, 401 | `api/src/routes/assegnazioni.js:37` | `web/js/assegnazioni.js:59`, `web/js/miei-corsi.js:31`, `web/js/dashboard.js:8`, `web/js/dipendenti.js:12` | riga 212 |
| ✅ | GET | `/api/assegnazioni/{id}` | entrambi | dettaglio di un'assegnazione (404 se il dipendente chiede quella di un altro) | 200, 400, 401, 404 | `api/src/routes/assegnazioni.js:94` | `web/js/miei-corsi.js:68` | riga 256 |
| ✅ | POST | `/api/assegnazioni` | referente | nuova assegnazione (solo corsi attivi) | 201, 400, 403 | `api/src/routes/assegnazioni.js:135` | `web/js/assegnazioni.js:151` | riga 228 |
| ✅ | PUT | `/api/assegnazioni/{id}` | referente | modifica corso, dipendente e date (solo se non completata o annullata) | 200, 400, 403, 404, 409 | `api/src/routes/assegnazioni.js:174` | `web/js/assegnazioni.js:148` | riga 266 |
| ✅ | PATCH | `/api/assegnazioni/{id}/annulla` | referente | annulla un'assegnazione non completata (la traccia usa PUT) | 200, 403, 404, 409 | `api/src/routes/assegnazioni.js:209` | `web/js/assegnazioni.js:122` | riga 297 |
| ✅ | PATCH | `/api/assegnazioni/{id}/completa` | dipendente | completa una propria assegnazione (la traccia usa PUT) | 200, 400, 403, 404, 409 | `api/src/routes/assegnazioni.js:223` | `web/js/miei-corsi.js:103` | riga 310 |
| ➖ | DELETE | `/api/assegnazioni/{id}` | referente | eliminazione: solo esempio nella traccia, non tra le operazioni minime (basta l'annullamento) | — | — | — | — |
| ✅ | GET | `/api/statistiche?da=&a=&categoria_id=&dipendente_id=` | referente | assegnati, completati e % per mese e categoria | 200, 400, 401, 403 | `api/src/routes/statistiche.js:15` | `web/js/statistiche.js:52` | riga 324 |

## Riepilogo rispetto alle "operazioni minime" della traccia

Tutte presenti: 17 su 17, più 4 di supporto (`/health`, `/me`, `/dipendenti`, `/categorie`).

## Significato delle risposte

| Status | Significato |
|---|---|
| 200 | OK |
| 201 | creato |
| 204 | eliminato, nessun contenuto |
| 400 | dati non validi (messaggio nel campo `errore`) |
| 401 | non autenticato: token mancante, falso o scaduto |
| 403 | autenticato, ma il ruolo non può fare l'operazione |
| 404 | risorsa non trovata (o, per il dipendente, di un altro dipendente) |
| 409 | conflitto: email già usata, corso con assegnazioni, assegnazione già completata o annullata |

## Perché PATCH e non PUT

- **PUT** sostituisce **tutta** la risorsa: per questo `PUT /api/corsi/{id}` e `PUT /api/assegnazioni/{id}` ricevono tutti i campi.
- **PATCH** modifica **solo una parte**: disattivare, annullare o completare cambia uno o due campi (`attivo`, `stato`, `data_completamento`).
- La traccia usa `PUT` negli esempi, ma dice che gli endpoint sono indicativi: si possono usare nomi, percorsi e organizzazione diversi, purché le operazioni ci siano e rispettino le regole.
