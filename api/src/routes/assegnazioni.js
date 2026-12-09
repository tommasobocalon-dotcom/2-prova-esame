const express = require("express");

const router = express.Router();
const pool = require("../db");
const { autenticazione, richiediRuolo } = require("../auth");

// Endpoint delle assegnazioni, montato in app.js su /api/assegnazioni.
// Tutte le route richiedono il login; quelle di gestione anche il ruolo REFERENTE.
router.use(autenticazione);

const STATI = ["Assegnato", "Completato", "Scaduto", "Annullato"];

// true se il valore è una data nel formato AAAA-MM-GG (es. "2026-12-31")
const isData = (valore) => typeof valore === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valore);

// Controlla l'id nell'indirizzo (es. /api/assegnazioni/abc) prima di ogni route che usa :id
router.param("id", (req, res, next, id) => {
  if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
    return res.status(400).json({ errore: "Id dell'assegnazione non valido" });
  }
  next();
});

// Elenco con filtri facoltativi: ?stato=&categoria_id=&corso_id=&dipendente_id=&scadenza_entro=
// Il referente vede tutte le assegnazioni, il dipendente SOLO le proprie.
router.get("/", async (req, res) => {
  const { stato, categoria_id, corso_id, dipendente_id, scadenza_entro } = req.query;
  const condizioni = [];
  const valori = [];

  // aggiunge una condizione al WHERE con il suo segnaposto ($1, $2, ...)
  const aggiungi = (condizione, valore) => {
    valori.push(valore);
    condizioni.push(`${condizione} $${valori.length}`);
  };

  // Controllo di proprietà: per il dipendente il filtro sul proprio id è sempre presente
  // e il parametro dipendente_id viene ignorato. L'id arriva dal token, non dalla richiesta.
  if (req.utente.ruolo === "DIPENDENTE") {
    aggiungi("a.dipendente_id =", req.utente.id);
  } else if (dipendente_id) {
    if (!Number.isInteger(Number(dipendente_id))) {
      return res.status(400).json({ errore: "Filtro dipendente non valido" });
    }
    aggiungi("a.dipendente_id =", Number(dipendente_id));
  }

  if (stato) {
    if (!STATI.includes(stato)) {
      return res.status(400).json({ errore: `Stato non valido: usa ${STATI.join(", ")}` });
    }
    aggiungi("a.stato_effettivo =", stato);
  }
  if (categoria_id) {
    if (!Number.isInteger(Number(categoria_id))) {
      return res.status(400).json({ errore: "Filtro categoria non valido" });
    }
    aggiungi("c.categoria_id =", Number(categoria_id));
  }
  if (corso_id) {
    if (!Number.isInteger(Number(corso_id))) {
      return res.status(400).json({ errore: "Filtro corso non valido" });
    }
    aggiungi("a.corso_id =", Number(corso_id));
  }
  if (scadenza_entro) {
    if (!isData(scadenza_entro)) {
      return res.status(400).json({ errore: "Filtro scadenza non valido (formato AAAA-MM-GG)" });
    }
    aggiungi("a.data_scadenza <=", scadenza_entro);
  }

  const where = condizioni.length ? `WHERE ${condizioni.join(" AND ")}` : "";

  // v_assegnazioni (view, DB5) calcola stato_effettivo: "Scaduto" se la scadenza è passata e non è completato
  const { rows } = await pool.query(
    `SELECT a.id, a.corso_id, c.titolo, c.descrizione, cat.nome AS categoria, c.durata_ore,
            a.dipendente_id, u.nome || ' ' || u.cognome AS dipendente,
            a.data_assegnazione, a.data_scadenza, a.stato_effettivo AS stato, a.data_completamento
     FROM v_assegnazioni a
     JOIN corsi c ON c.id = a.corso_id
     JOIN categorie cat ON cat.id = c.categoria_id
     JOIN utenti u ON u.id = a.dipendente_id
     ${where}
     ORDER BY a.data_assegnazione DESC, a.id DESC`,
    valori,
  );
  res.json(rows);
});

// Nuova assegnazione di un corso a un dipendente (solo referente)
router.post("/", richiediRuolo("REFERENTE"), async (req, res) => {
  const { corso_id, dipendente_id, data_scadenza } = req.body ?? {};
  // se non indicata, la data di assegnazione è oggi
  const data_assegnazione = req.body?.data_assegnazione || new Date().toISOString().slice(0, 10);

  if (!Number.isInteger(corso_id) || !Number.isInteger(dipendente_id)) {
    return res.status(400).json({ errore: "Corso e dipendente sono obbligatori" });
  }
  if (!isData(data_assegnazione) || !isData(data_scadenza)) {
    return res.status(400).json({ errore: "Data di assegnazione e data di scadenza obbligatorie (formato AAAA-MM-GG)" });
  }
  // con il formato AAAA-MM-GG il confronto tra testi funziona come quello tra date
  if (data_scadenza < data_assegnazione) {
    return res.status(400).json({ errore: "La scadenza non può essere prima della data di assegnazione" });
  }

  // Regola della traccia: un corso non attivo non si può usare per nuove assegnazioni
  const corso = (await pool.query("SELECT attivo FROM corsi WHERE id = $1", [corso_id])).rows[0];
  if (!corso) {
    return res.status(400).json({ errore: "Corso inesistente" });
  }
  if (!corso.attivo) {
    return res.status(400).json({ errore: "Il corso non è attivo: non si può assegnare" });
  }

  const dipendente = (await pool.query("SELECT ruolo FROM utenti WHERE id = $1", [dipendente_id])).rows[0];
  if (!dipendente || dipendente.ruolo !== "DIPENDENTE") {
    return res.status(400).json({ errore: "Dipendente inesistente" });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO assegnazioni (corso_id, dipendente_id, data_assegnazione, data_scadenza, stato)
       VALUES ($1, $2, $3, $4, 'Assegnato')
       RETURNING *`,
      [corso_id, dipendente_id, data_assegnazione, data_scadenza],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    // 22008 = data inesistente (es. 2026-02-30)
    if (err.code === "22008") {
      return res.status(400).json({ errore: "Data non valida" });
    }
    throw err;
  }
});

// Risposta quando un UPDATE non ha trovato un'assegnazione modificabile:
// 404 se l'assegnazione non esiste (o, per il dipendente, è di un altro), 409 se è già completata o annullata
async function nonModificabile(id, res, dipendenteId = null) {
  const { rows } = await pool.query("SELECT stato, dipendente_id FROM assegnazioni WHERE id = $1", [id]);
  if (!rows[0] || (dipendenteId && rows[0].dipendente_id !== dipendenteId)) {
    return res.status(404).json({ errore: "Assegnazione non trovata" });
  }
  return res.status(409).json({ errore: `Operazione non consentita: l'assegnazione è in stato "${rows[0].stato}"` });
}

// Cambia la scadenza (solo referente, solo assegnazioni non completate e non annullate)
router.patch("/:id/scadenza", richiediRuolo("REFERENTE"), async (req, res) => {
  const { data_scadenza } = req.body ?? {};
  if (!isData(data_scadenza)) {
    return res.status(400).json({ errore: "Data di scadenza obbligatoria (formato AAAA-MM-GG)" });
  }

  try {
    // stato = 'Assegnato' comprende anche gli scaduti: nel DB restano "Assegnato" (lo Scaduto lo calcola la view)
    const { rows } = await pool.query(
      `UPDATE assegnazioni SET data_scadenza = $1
       WHERE id = $2 AND stato = 'Assegnato'
       RETURNING *`,
      [data_scadenza, req.params.id],
    );
    if (!rows[0]) {
      return nonModificabile(req.params.id, res);
    }
    res.json(rows[0]);
  } catch (err) {
    // 23514 = vincolo CHECK del DB: scadenza prima della data di assegnazione
    if (err.code === "23514") {
      return res.status(400).json({ errore: "La scadenza non può essere prima della data di assegnazione" });
    }
    if (err.code === "22008") {
      return res.status(400).json({ errore: "Data non valida" });
    }
    throw err;
  }
});

// Annulla un'assegnazione (solo referente, solo se non è già completata o annullata)
router.patch("/:id/annulla", richiediRuolo("REFERENTE"), async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE assegnazioni SET stato = 'Annullato'
     WHERE id = $1 AND stato = 'Assegnato'
     RETURNING *`,
    [req.params.id],
  );
  if (!rows[0]) {
    return nonModificabile(req.params.id, res);
  }
  res.json(rows[0]);
});

// Il dipendente segna come completata una PROPRIA assegnazione (anche se scaduta)
router.patch("/:id/completa", richiediRuolo("DIPENDENTE"), async (req, res) => {
  const oggi = new Date().toISOString().slice(0, 10);

  try {
    // dipendente_id = id dal token: si può completare solo un'assegnazione propria
    const { rows } = await pool.query(
      `UPDATE assegnazioni SET stato = 'Completato', data_completamento = $1
       WHERE id = $2 AND dipendente_id = $3 AND stato = 'Assegnato'
       RETURNING *`,
      [oggi, req.params.id, req.utente.id],
    );
    if (!rows[0]) {
      return nonModificabile(req.params.id, res, req.utente.id);
    }
    res.json(rows[0]);
  } catch (err) {
    // 23514 = vincolo CHECK: data di completamento prima della data di assegnazione
    if (err.code === "23514") {
      return res.status(400).json({ errore: "Non puoi completare un corso prima della data di assegnazione" });
    }
    throw err;
  }
});

module.exports = router;
