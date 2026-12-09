# Domande per l'orale

La griglia valuta due cose, ognuna da 0 a 10 e con peso 2:
- **Individuazione del codice**: trovare rapidamente il punto del backend richiesto;
- **Comprensione del codice**: spiegare comportamento, controlli e responsabilità.

Come usare questo file: leggi la domanda, **apri il codice e rispondi ad alta voce** indicando file e riga, poi apri la risposta per controllare.
I numeri di riga valgono per la versione finale del progetto: se modifichi un file, ricontrollali.

Schema per rispondere bene:
1. **Dove**: file e riga.
2. **Cosa fa**: in una frase.
3. **Perché**: quale regola della traccia soddisfa.
4. **Cosa succede se sbaglio**: quale status HTTP risponde.

---

## 1. Architettura e avvio

**1.1 Descrivi l'architettura dell'applicazione.**
<details><summary>Risposta</summary>

Tre parti separate, ognuna nel suo container Docker (`docker-compose.yml`):
- **web**: Nginx serve i file statici di `web/` (HTML, CSS, JS). Il rendering è lato client (CSR): le pagine chiamano le API con `fetch`.
- **api**: Node.js + Express 5 (`api/src/`), espone solo API JSON su `/api`, porta 3000.
- **db**: PostgreSQL 16, tabelle e dati creati da `db/schema.sql` e `db/seed.sql` al primo avvio.

Frontend e backend comunicano **solo via API**, come chiede la traccia.
</details>

**1.2 Segui il percorso di una richiesta, ad esempio `GET /api/corsi`.**
<details><summary>Risposta</summary>

1. `web/js/api.js` riga 11: `fetch` con l'header `Authorization: Bearer <token>` (riga 15).
2. `api/src/app.js` riga 21: `/api/corsi` passa a `routes/corsi.js`.
3. `routes/corsi.js` riga 9: `autenticazione` (token valido? altrimenti 401) e `richiediRuolo("REFERENTE")` (altrimenti 403).
4. `routes/corsi.js` riga 54: la route `GET /` costruisce la query con i filtri e interroga PostgreSQL tramite `pool` (`api/src/db.js`).
5. Risposta JSON; il frontend la mostra in tabella (`web/js/corsi.js` riga 24).
</details>

**1.3 Perché Docker? Cosa succede con `docker compose down -v`?**
<details><summary>Risposta</summary>

Un solo comando avvia tutto senza installare Node o PostgreSQL, e l'ambiente è uguale su ogni computer.
`down -v` cancella anche il volume `pgdata`: al prossimo avvio PostgreSQL trova il volume vuoto ed esegue di nuovo `schema.sql` e `seed.sql`. Gli script di inizializzazione girano **solo a volume vuoto**.
</details>

**1.4 Dove sta la configurazione segreta (password del DB, chiave JWT)? Perché non nel codice?**
<details><summary>Risposta</summary>

Nel file `.env`, letto da `docker-compose.yml` e passato ai container come variabili d'ambiente (es. `process.env.JWT_SECRET`). `.env` è in `.gitignore`, quindi non finisce su GitHub; su GitHub c'è solo `.env.example` con valori di esempio.
</details>

**1.5 Dove sono montati i router? Perché l'ordine conta?**
<details><summary>Risposta</summary>

`api/src/app.js` righe 19–23. Devono stare **prima** del 404 (righe 25–27): `app.use('/api', ...)` cattura tutto ciò che inizia con `/api`, ed Express controlla le righe dall'alto in basso. Se il router fosse sotto, non verrebbe mai raggiunto.
</details>

**1.6 Cosa succede se nel backend c'è un errore imprevisto?**
<details><summary>Risposta</summary>

`api/src/app.js` righe 29–32: il gestore degli errori scrive l'errore nel log (`console.error`) e risponde **500** con un messaggio generico, senza mostrare dettagli interni. Express 5 inoltra da solo a questo gestore anche gli errori delle funzioni `async`.
</details>

---

## 2. Autenticazione e ruoli

**2.1 Dove avviene il login? Cosa controlla?**
<details><summary>Risposta</summary>

`api/src/routes/utenti.js` riga 11.
- righe 14–18: email e password mancanti o non testo → **400**;
- righe 20–23: cerca l'utente per email con query parametrizzata (`$1`);
- riga 25: `bcrypt.compare` confronta la password con l'hash; utente inesistente o password sbagliata → **401** con lo **stesso messaggio** (non si rivela quali email esistono);
- righe 29–34: crea il token con `jwt.sign({ id, ruolo }, JWT_SECRET, { expiresIn: "8h" })`;
- righe 36–46: risponde con token e dati utente, **mai la password**.
</details>

**2.2 Come sono salvate le password? Perché?**
<details><summary>Risposta</summary>

Come **hash bcrypt** (`utenti.js` riga 80, `bcrypt.hash(password, 10)`). L'hash è irreversibile e contiene un salt: se il database venisse rubato, le password resterebbero illeggibili. `10` è il costo: più è alto, più è lento provare password a caso. Il seed contiene già l'hash, non la password in chiaro.
</details>

**2.3 Cos'è il token JWT e cosa contiene?**
<details><summary>Risposta</summary>

Una stringa firmata con `JWT_SECRET` che contiene `id` e `ruolo` dell'utente, valida 8 ore (`utenti.js` righe 29–34). Il frontend la salva in `localStorage` (`web/js/index.js` riga 30) e la manda a ogni richiesta nell'header `Authorization: Bearer ...` (`web/js/api.js` riga 15). Grazie alla firma nessuno può modificarla (ad esempio cambiare il ruolo in REFERENTE): la verifica fallirebbe.
</details>

**2.4 Dove controlli che l'utente sia autenticato?**
<details><summary>Risposta</summary>

`api/src/auth.js` righe 7–27, middleware `autenticazione`:
- righe 9–10: legge l'header `Authorization` e lo divide in `tipo` e `token`;
- righe 12–17: formato sbagliato o token mancante → **401**;
- riga 20: `jwt.verify` controlla firma e scadenza; se va bene mette `{ id, ruolo }` in `req.utente`;
- riga 21: `next()` passa all'endpoint;
- righe 22–26: token falso o scaduto → **401**.
</details>

**2.5 Dove controlli il ruolo? Perché `richiediRuolo` restituisce una funzione?**
<details><summary>Risposta</summary>

`api/src/auth.js` righe 31–42. Express vuole middleware con la forma `(req, res, next)`, quindi non si può aggiungere un parametro `ruolo`. `richiediRuolo(ruolo)` riceve il ruolo e restituisce la funzione interna, che se lo "ricorda" (**closure**). Riga 34: ruolo diverso → **403**.
</details>

**2.6 Differenza tra 401 e 403?**
<details><summary>Risposta</summary>

- **401**: non so chi sei (token mancante, falso o scaduto) → `autenticazione`.
- **403**: so chi sei, ma il tuo ruolo non può farlo → `richiediRuolo`.
</details>

**2.7 Perché l'ordine `autenticazione, richiediRuolo(...)` è obbligatorio?**
<details><summary>Risposta</summary>

Express esegue i middleware da sinistra a destra. `richiediRuolo` legge `req.utente.ruolo`, che esiste solo dopo `autenticazione`. Invertendoli, `req.utente` sarebbe `undefined` → errore 500.
</details>

**2.8 Come proteggi con una sola riga tutte le route dei corsi?**
<details><summary>Risposta</summary>

`api/src/routes/corsi.js` riga 9: `router.use(autenticazione, richiediRuolo("REFERENTE"))`. Vale per tutte le route registrate in quel router. Lo stesso in `statistiche.js` riga 8. In `assegnazioni.js` riga 9 c'è solo `autenticazione`, perché le assegnazioni servono a entrambi i ruoli; il ruolo si controlla route per route.
</details>

**2.9 Quali API sono pubbliche?**
<details><summary>Risposta</summary>

Solo `POST /api/utenti/login` (riga 11) e `POST /api/utenti/register` (riga 65) in `utenti.js`, più `/api/health` per verificare che il server funzioni. Tutte le altre passano da `autenticazione`. Regola della traccia: nessuna API pubblica tranne login e registrazione.
</details>

**2.10 Il frontend nasconde i menu del referente al dipendente. Basta per la sicurezza?**
<details><summary>Risposta</summary>

No. `web/js/auth.js` (`VOCI_MENU` righe 5–17, `proteggiPagina` riga 29) decide solo cosa **mostrare**. Un dipendente potrebbe chiamare l'API direttamente (es. da Swagger o modificando `localStorage`), ma il backend risponde comunque **403** grazie a `richiediRuolo`, perché legge il ruolo dal **token firmato**, non da ciò che manda il browser. La traccia chiede che ogni regola sia applicata nel backend.
</details>

---

## 3. Registrazione e validazioni

**3.1 Dove avviene la registrazione e cosa valida?**
<details><summary>Risposta</summary>

`api/src/routes/utenti.js` righe 65–97:
- riga 62: `vuoto()` → vero se il campo manca, non è testo o è fatto di spazi;
- righe 68–72: nome, cognome, email, password obbligatori → **400**;
- righe 74–78: ruolo solo `DIPENDENTE` o `REFERENTE` → **400**;
- riga 80: hash della password;
- righe 83–89: `INSERT ... RETURNING` senza password, **201**;
- righe 90–96: email già usata → codice PostgreSQL `23505` → **409**.
</details>

**3.2 Come garantisci che l'email sia univoca?**
<details><summary>Risposta</summary>

Con il vincolo del DB: `db/schema.sql` riga 6, `email ... NOT NULL UNIQUE`. Se l'email esiste, PostgreSQL rifiuta l'`INSERT` con il codice `23505` e il backend risponde **409** (`utenti.js` righe 91–94). È più sicuro di una `SELECT` prima dell'insert: anche due registrazioni nello stesso istante vengono bloccate.
</details>

**3.3 Perché `req.body ?? {}`?**
<details><summary>Risposta</summary>

In Express 5 `req.body` è `undefined` se la richiesta non ha un corpo JSON. `const { email } = undefined` andrebbe in errore (500). Con `?? {}` diventa un oggetto vuoto e si arriva al **400** con messaggio leggibile (`utenti.js` righe 12 e 66).
</details>

**3.4 Perché validi anche nel backend se l'HTML ha già `required`?**
<details><summary>Risposta</summary>

Le validazioni HTML si possono aggirare (Swagger, Postman, console del browser). Il backend è l'unico punto affidabile. In più ci sono i vincoli del database (`CHECK`, `NOT NULL`, `UNIQUE`, `REFERENCES`) come ultima difesa.
</details>

---

## 4. Corsi

**4.1 Dove validi titolo, categoria e durata di un corso?**
<details><summary>Risposta</summary>

`api/src/routes/corsi.js` righe 20–42, funzione `validaCorso()`: titolo obbligatorio (massimo 100 caratteri), categoria intera, durata numero > 0 e ≤ 999, obbligatorio/attivo booleani. Restituisce il messaggio di errore oppure `null`; POST (riga 86) e PUT (riga 111) rispondono **400** se c'è un errore. Nel DB ci sono anche i `CHECK` (`schema.sql` righe 21 e 24).
</details>

**4.2 Dove impedisci di eliminare un corso con assegnazioni?**
<details><summary>Risposta</summary>

Due punti che lavorano insieme:
- `db/schema.sql` riga 31: `assegnazioni.corso_id ... REFERENCES corsi(id)` → PostgreSQL rifiuta il `DELETE` di un corso ancora usato, con il codice `23503`;
- `api/src/routes/corsi.js` righe 151–167: la route `DELETE` intercetta `23503` (righe 159–164) e risponde **409** "Il corso ha assegnazioni collegate: non si può eliminare, puoi solo disattivarlo".

Senza assegnazioni → **204**; corso inesistente → **404**.
</details>

**4.3 Come si disattiva un corso?**
<details><summary>Risposta</summary>

`api/src/routes/corsi.js` righe 139–148: `PATCH /api/corsi/:id/disattiva` → `UPDATE corsi SET attivo = FALSE`. Il corso resta nel catalogo e nelle assegnazioni esistenti, ma non si può più assegnare.
</details>

**4.4 Come funzionano i filtri dell'elenco corsi senza rischio di SQL injection?**
<details><summary>Risposta</summary>

`api/src/routes/corsi.js` righe 54–83. Per ogni filtro presente si aggiunge una condizione all'array `condizioni` e il valore all'array `valori`; il segnaposto `$1`, `$2` è la posizione nell'array. I valori non entrano mai nel testo della query: li passa `pg` separatamente. Filtro categoria non numerico → **400**.
</details>

**4.5 A cosa serve `router.param("id", ...)`?**
<details><summary>Risposta</summary>

`corsi.js` righe 12–17 (e `assegnazioni.js` righe 17–22): prima di ogni route con `:id` controlla che sia un intero positivo. Senza, `/api/corsi/abc` arriverebbe al DB e produrrebbe un errore 500; così risponde **400**.
</details>

**4.6 Cosa significa il codice `23503` nella creazione di un corso?**
<details><summary>Risposta</summary>

Violazione di chiave esterna: `categoria_id` punta a una categoria che non esiste (`schema.sql` riga 23). Il backend risponde **400** "Categoria inesistente" (`corsi.js` righe 102–105).
</details>

---

## 5. Assegnazioni

**5.1 Dove impedisci a un dipendente di vedere le assegnazioni di un altro?**
<details><summary>Risposta</summary>

`api/src/routes/assegnazioni.js` righe 50–57: se `req.utente.ruolo === "DIPENDENTE"` si aggiunge **sempre** la condizione `a.dipendente_id = <id dal token>` e il parametro `dipendente_id` della richiesta viene ignorato. L'id arriva dal token firmato, quindi il dipendente non può cambiarlo. Prova: Mario che chiede `?dipendente_id=3` riceve comunque solo le sue 10 righe.
</details>

**5.2 Dove impedisci di assegnare un corso non attivo?**
<details><summary>Risposta</summary>

- **API**: `api/src/routes/assegnazioni.js` righe 119–125, dentro `controllaAssegnazione()` (usata da creazione e modifica): legge `attivo` del corso; se è `false` → **400** "Il corso non è attivo: non si può assegnare".
- **Interfaccia**: `web/js/assegnazioni.js` riga 35: nel menu del form vengono aggiunti solo i corsi attivi.

La traccia chiede entrambe ("né in UI né in API").
</details>

**5.3 Come controlli che la scadenza non sia prima della data di assegnazione?**
<details><summary>Risposta</summary>

- `assegnazioni.js` righe 114–116, in `controllaAssegnazione()` (creazione e modifica): confronto tra testi `AAAA-MM-GG`, che equivale al confronto tra date → **400**;
- `db/schema.sql` riga 38: `CHECK (data_scadenza >= data_assegnazione)` come ultima difesa nel database.
</details>

**5.4 Come gestisci lo stato "Scaduto"?**
<details><summary>Risposta</summary>

Non viene mai salvato. La view `v_assegnazioni` (`db/schema.sql` righe 43–49) calcola `stato_effettivo`: se lo stato è `Assegnato` **e** la scadenza è prima di oggi (`CURRENT_DATE`) mostra `Scaduto`, altrimenti lo stato salvato. Tutte le letture usano la view (`assegnazioni.js` righe 26–33, `SELECT_ASSEGNAZIONI`), quindi lo stato è sempre coerente con la data di oggi, senza programmi notturni. Se il referente sposta la scadenza in avanti, l'assegnazione torna "Assegnato" da sola.
</details>

**5.5 Quali stati sono ammessi e dove lo controlli?**
<details><summary>Risposta</summary>

`Assegnato`, `Completato`, `Scaduto`, `Annullato`:
- `db/schema.sql` riga 36: `CHECK (stato IN (...))`;
- `api/src/routes/assegnazioni.js` riga 11: costante `STATI`; righe 59–64: filtro con uno stato diverso → **400**.
</details>

**5.6 Dove avviene l'annullamento e in quali casi è consentito?**
<details><summary>Risposta</summary>

`assegnazioni.js` righe 209–220, solo referente: `UPDATE ... SET stato = 'Annullato' WHERE id = $1 AND stato = 'Assegnato'`. Il controllo è dentro la query: un'assegnazione già completata o annullata non viene toccata. In quel caso `nonModificabile()` (righe 165–171) risponde **409**, oppure **404** se non esiste.
</details>

**5.7 Dove il dipendente completa un corso? Cosa succede se prova a completare quello di un altro?**
<details><summary>Risposta</summary>

`assegnazioni.js` righe 223–245, solo ruolo `DIPENDENTE`:
- riga 224: la data di completamento la decide il server (oggi);
- righe 228–233: `WHERE id = $2 AND dipendente_id = $3 AND stato = 'Assegnato'` con `$3` = id dal token;
- assegnazione di un altro → `nonModificabile(..., req.utente.id)` risponde **404** (non 403, per non rivelare che esiste);
- già completata o annullata → **409**;
- data di assegnazione futura → `CHECK` del DB (`schema.sql` riga 39), codice `23514` → **400**.
</details>

**5.8 A cosa serve `types.setTypeParser(1082, ...)` in `db.js`?**
<details><summary>Risposta</summary>

`api/src/db.js` riga 4. 1082 è il tipo `DATE` di PostgreSQL. Senza, `pg` trasforma le date in oggetti `Date` con ora e fuso orario (`"2026-12-31T00:00:00.000Z"`); così arrivano come semplice testo `"2026-12-31"`, facile da confrontare e mostrare.
</details>


**5.9 Dove si vede il dettaglio di un'assegnazione? Cosa succede se un dipendente chiede quella di un altro?**
<details><summary>Risposta</summary>

`api/src/routes/assegnazioni.js` righe 94–102, `GET /api/assegnazioni/:id`. Usa la stessa query dell'elenco (`SELECT_ASSEGNAZIONI`, righe 26–33). Riga 98: se chi chiama è un dipendente e l'assegnazione non è sua → **404**. Nel frontend la usa il bottone "Dettaglio" di "I miei corsi" (`web/js/miei-corsi.js` riga 65).
</details>

**5.10 Come si modifica un'assegnazione? Perché c'è una funzione `controllaAssegnazione`?**
<details><summary>Risposta</summary>

`assegnazioni.js` righe 174–206, `PUT /api/assegnazioni/:id`, solo referente: cambia corso, dipendente e date, solo se l'assegnazione non è completata o annullata (altrimenti 409, righe 177–180).
`controllaAssegnazione()` (righe 106–132) contiene **tutti i controlli** comuni a creazione (POST) e modifica (PUT): così le regole sono scritte una volta sola e valgono uguali nei due casi. Nel frontend il form è lo stesso della nuova assegnazione: `idInModifica` decide se fare POST o PUT (`web/js/assegnazioni.js` righe 147–153).
</details>

---

## 6. Statistiche

**6.1 Dove calcoli le statistiche? Spiega la query.**
<details><summary>Risposta</summary>

`api/src/routes/statistiche.js` righe 15–59, solo referente (riga 8):
- `to_char(data_assegnazione, 'YYYY-MM')` → il mese;
- `COUNT(*)` → assegnati;
- `COUNT(*) FILTER (WHERE stato = 'Completato')` → completati;
- `ROUND(100.0 * completati / assegnati)` → percentuale (con `100.0` la divisione non è tra interi);
- `GROUP BY mese, cat.nome` → una riga per mese e categoria;
- riga 18: le annullate sono escluse.
</details>

**6.2 Quali filtri hanno le statistiche e come sono validati?**
<details><summary>Risposta</summary>

`da` e `a` (mese `AAAA-MM`, controllato da `isMese` riga 11), `categoria_id`, `dipendente_id` (righe 26–41). Valori non validi → **400**.
</details>

---

## 7. Database

**7.1 Elenca i vincoli del database e cosa garantiscono.**
<details><summary>Risposta</summary>

`db/schema.sql`:
- riga 6: email `NOT NULL UNIQUE`;
- riga 9: ruolo solo `DIPENDENTE` o `REFERENTE`;
- riga 15: nome categoria univoco;
- riga 21: titolo non vuoto;
- riga 23: chiave esterna corso → categoria;
- riga 24: `durata_ore > 0`;
- righe 31–32: chiavi esterne assegnazione → corso e → utente (la 31 impedisce di eliminare un corso usato);
- riga 36: stato nell'insieme ammesso;
- riga 38: scadenza ≥ assegnazione;
- riga 39: completamento ≥ assegnazione, se presente.
</details>

**7.2 Perché le categorie sono una tabella e non un testo nel corso?**
<details><summary>Risposta</summary>

Con il testo libero "Sicurezza", "sicurezza" e "Sicureza" sarebbero tre categorie diverse e filtri e statistiche verrebbero sbagliati. Con la tabella `categorie` (righe 13–16) e la chiave esterna ogni categoria esiste una volta sola.
</details>

**7.3 Cosa contiene il seed e perché?**
<details><summary>Risposta</summary>

`db/seed.sql`: un referente e tre dipendenti (righe 19–23, password `Password123!` salvata come hash); 5 categorie; 6 corsi, uno non attivo e uno senza assegnazioni; 22 assegnazioni da luglio a dicembre in tutti gli stati, con più dipendenti nello stesso mese e categoria (percentuali intermedie nelle statistiche). Serve a provare ogni regola: corso non attivo, eliminazione con 409, scaduti, filtri, statistiche per mese, dipendente che vede solo le sue.
</details>

---

## 8. Frontend

**8.1 Come fa il frontend a sapere chi è loggato e a proteggere le pagine?**
<details><summary>Risposta</summary>

Dopo il login `web/js/index.js` righe 30–31 salva `token` e `utente` in `localStorage`. Ogni pagina riservata chiama `proteggiPagina()` (`web/js/auth.js` riga 29): senza token → login; ruolo sbagliato → dashboard; altrimenti disegna il menu del ruolo.
</details>

**8.2 Cosa succede quando il token scade mentre uso l'app?**
<details><summary>Risposta</summary>

Il backend risponde 401. `web/js/api.js` righe 25–30: se la risposta è 401 **e** c'era un token, cancella `localStorage` e torna al login. Al login il token non c'è, quindi lì il 401 resta il messaggio "Email o password non corretti".
</details>

**8.3 Perché usi `textContent` invece di `innerHTML` per i dati?**
<details><summary>Risposta</summary>

Con `textContent` un testo che contiene codice HTML o JavaScript (es. un titolo di corso o un nome scritto da un utente) viene mostrato come testo e non eseguito. È la protezione dagli attacchi **XSS**.
</details>

**8.4 Perché `evento.preventDefault()` nei form?**
<details><summary>Risposta</summary>

Un form normalmente ricarica la pagina inviando i dati. Noi invece mandiamo i dati con `fetch` e restiamo sulla pagina: è il rendering lato client (CSR) chiesto dalla traccia.
</details>

**8.5 Come gestisci caricamento, errore e conferma?**
<details><summary>Risposta</summary>

Caricamento: bottone disabilitato con testo "Salvataggio..." o riga "Caricamento..." in tabella. Errore: `mostraMessaggio(errore.message, "errore")` in rosso con il messaggio del backend (`web/js/auth.js` riga 68). Se il server è spento: "Server non raggiungibile" (`web/js/api.js` righe 19–22). Conferma: messaggio verde; `confirm()` prima di eliminare, annullare o completare.
</details>

**8.6 Dove sono le funzioni condivise del frontend?**
<details><summary>Risposta</summary>

- `web/js/api.js`: `api()`, che aggiunge il token e trasforma gli errori in messaggi;
- `web/js/auth.js`: `esci`, `proteggiPagina`, `disegnaMenu`, `mostraMessaggio`, `formattaData`, `etichettaStato`, `creaBottone`.

Ogni pagina ha poi il suo script (`corsi.js`, `assegnazioni.js`, ...).
</details>

---

## 9. Domande "trabocchetto"

**9.1 Un dipendente può diventare referente modificando `localStorage`?**
<details><summary>Risposta</summary>

Vedrebbe il menu del referente, ma ogni API risponde **403**: il backend legge il ruolo dal token firmato (`auth.js` riga 20), non da `localStorage`. Per cambiare il ruolo nel token servirebbe `JWT_SECRET`, che sta solo sul server.
</details>

**9.2 Cosa succede se il referente disattiva un corso che ha già assegnazioni in corso?**
<details><summary>Risposta</summary>

Le assegnazioni esistenti restano e il dipendente può ancora completarle: la regola vieta solo **nuove** assegnazioni. In modifica il referente può lasciare quel corso, ma non sceglierne un altro non attivo (`assegnazioni.js` riga 123: `!corso.attivo && corso_id !== corsoAttuale`).
</details>

**9.3 Un'assegnazione scaduta si può ancora completare? E annullare?**
<details><summary>Risposta</summary>

Sì, entrambe: nel DB lo stato resta `Assegnato` (lo "Scaduto" è solo calcolato dalla view), e completamento e annullamento lavorano su `stato = 'Assegnato'`.
</details>

**9.4 Perché il completamento di un'assegnazione altrui dà 404 e non 403?**
<details><summary>Risposta</summary>

Per non rivelare che quell'assegnazione esiste. La traccia ammette 403 o 404. Lo decide `nonModificabile()` con il parametro `dipendenteId` (`assegnazioni.js` righe 165–171); lo stesso vale per il dettaglio (riga 98).
</details>

**9.5 Perché le statistiche escludono le assegnazioni annullate?**
<details><summary>Risposta</summary>

Un'assegnazione annullata non si può più completare: contarla abbasserebbe la percentuale di completamento senza che il dipendente possa farci niente. Riga 18 di `statistiche.js`.
</details>

**9.6 Dove testeresti tutte queste regole senza usare il frontend?**
<details><summary>Risposta</summary>

In Swagger, http://localhost:3000/api-docs (`api/openapi.json`, montato in `app.js` riga 12): login, **Authorize** con il token, poi le chiamate. Con un dipendente si vedono i 403 sulle API del referente.
</details>
