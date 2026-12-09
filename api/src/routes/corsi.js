const express = require("express");

const router = express.Router();
const pool = require("../db");
const { autenticazione, richiediRuolo } = require("../auth");

// Endpoint del catalogo corsi, montato in app.js su /api/corsi.
// Tutte le operazioni sono riservate al referente: il controllo vale per ogni route di questo file.
router.use(autenticazione, richiediRuolo("REFERENTE"));

// Controlla l'id nell'indirizzo (es. /api/corsi/abc) prima di ogni route che usa :id
router.param("id", (req, res, next, id) => {
  if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
    return res.status(400).json({ errore: "Id del corso non valido" });
  }
  next();
});

// Restituisce il messaggio di errore, oppure null se i dati del corso sono validi
function validaCorso(corso) {
  const { titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo } = corso;

  if (typeof titolo !== "string" || titolo.trim() === "") {
    return "Il titolo è obbligatorio";
  }
  if (titolo.trim().length > 100) {
    return "Il titolo può avere al massimo 100 caratteri";
  }
  if (descrizione !== null && typeof descrizione !== "string") {
    return "Descrizione non valida";
  }
  if (!Number.isInteger(categoria_id)) {
    return "La categoria è obbligatoria";
  }
  if (typeof durata_ore !== "number" || durata_ore <= 0 || durata_ore > 999) {
    return "La durata in ore deve essere maggiore di zero (massimo 999)";
  }
  if (typeof obbligatorio !== "boolean" || typeof attivo !== "boolean") {
    return "Obbligatorio e attivo devono essere vero o falso";
  }
  return null;
}

// Dati del corso dal corpo della richiesta, con i valori predefiniti per i campi facoltativi
function leggiCorso(body) {
  const corso = { descrizione: null, obbligatorio: false, attivo: true, ...body };
  if (typeof corso.descrizione === "string") {
    corso.descrizione = corso.descrizione.trim() || null; // descrizione vuota = nessuna descrizione
  }
  return corso;
}

// Elenco con filtri facoltativi: ?categoria_id=2&attivo=true
router.get("/", async (req, res) => {
  const { categoria_id, attivo } = req.query;
  const condizioni = [];
  const valori = [];

  if (categoria_id) {
    if (!Number.isInteger(Number(categoria_id))) {
      return res.status(400).json({ errore: "Filtro categoria non valido" });
    }
    valori.push(Number(categoria_id));
    condizioni.push(`c.categoria_id = $${valori.length}`);
  }
  if (attivo === "true" || attivo === "false") {
    valori.push(attivo === "true");
    condizioni.push(`c.attivo = $${valori.length}`);
  }

  const where = condizioni.length ? `WHERE ${condizioni.join(" AND ")}` : "";

  const { rows } = await pool.query(
    `SELECT c.id, c.titolo, c.descrizione, c.categoria_id, cat.nome AS categoria,
            c.durata_ore, c.obbligatorio, c.attivo
     FROM corsi c
     JOIN categorie cat ON cat.id = c.categoria_id
     ${where}
     ORDER BY c.titolo`,
    valori,
  );
  res.json(rows);
});

// Crea un corso
router.post("/", async (req, res) => {
  const corso = leggiCorso(req.body);
  const errore = validaCorso(corso);
  if (errore) {
    return res.status(400).json({ errore });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [corso.titolo.trim(), corso.descrizione, corso.categoria_id, corso.durata_ore, corso.obbligatorio, corso.attivo],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    // 23503 = chiave esterna non rispettata: la categoria non esiste
    if (err.code === "23503") {
      return res.status(400).json({ errore: "Categoria inesistente" });
    }
    throw err;
  }
});

// Modifica un corso (tutti i campi)
router.put("/:id", async (req, res) => {
  const corso = leggiCorso(req.body);
  const errore = validaCorso(corso);
  if (errore) {
    return res.status(400).json({ errore });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE corsi
       SET titolo = $1, descrizione = $2, categoria_id = $3, durata_ore = $4, obbligatorio = $5, attivo = $6
       WHERE id = $7
       RETURNING *`,
      [corso.titolo.trim(), corso.descrizione, corso.categoria_id, corso.durata_ore, corso.obbligatorio, corso.attivo, req.params.id],
    );
    if (!rows[0]) {
      return res.status(404).json({ errore: "Corso non trovato" });
    }
    res.json(rows[0]);
  } catch (err) {
    if (err.code === "23503") {
      return res.status(400).json({ errore: "Categoria inesistente" });
    }
    throw err;
  }
});

// Disattiva un corso: resta nel catalogo ma non si potrà più usare per nuove assegnazioni
router.patch("/:id/disattiva", async (req, res) => {
  const { rows } = await pool.query(
    "UPDATE corsi SET attivo = FALSE WHERE id = $1 RETURNING *",
    [req.params.id],
  );
  if (!rows[0]) {
    return res.status(404).json({ errore: "Corso non trovato" });
  }
  res.json(rows[0]);
});

// Elimina un corso, solo se non ha assegnazioni collegate
router.delete("/:id", async (req, res) => {
  try {
    const { rowCount } = await pool.query("DELETE FROM corsi WHERE id = $1", [req.params.id]);
    if (rowCount === 0) {
      return res.status(404).json({ errore: "Corso non trovato" });
    }
    res.status(204).end(); // 204 = eliminato, nessun contenuto da restituire
  } catch (err) {
    // 23503 = il corso è usato da assegnazioni (chiave esterna assegnazioni.corso_id)
    if (err.code === "23503") {
      return res.status(409).json({
        errore: "Il corso ha assegnazioni collegate: non si può eliminare, puoi solo disattivarlo",
      });
    }
    throw err;
  }
});

// Dettaglio di un corso
router.get("/:id", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT c.id, c.titolo, c.descrizione, c.categoria_id, cat.nome AS categoria,
            c.durata_ore, c.obbligatorio, c.attivo
     FROM corsi c
     JOIN categorie cat ON cat.id = c.categoria_id
     WHERE c.id = $1`,
    [req.params.id],
  );
  if (!rows[0]) {
    return res.status(404).json({ errore: "Corso non trovato" });
  }
  res.json(rows[0]);
});

module.exports = router;
