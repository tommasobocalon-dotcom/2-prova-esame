const express = require("express");

const router = express.Router();
const pool = require("../db");
const { autenticazione, richiediRuolo } = require("../auth");

// Statistiche delle assegnazioni, montato in app.js su /api/statistiche. Solo referente.
router.use(autenticazione, richiediRuolo("REFERENTE"));

// true se il valore è un mese nel formato AAAA-MM (es. "2026-09")
const isMese = (valore) => typeof valore === "string" && /^\d{4}-\d{2}$/.test(valore);

// Per ogni mese (di assegnazione) e categoria: assegnati, completati e percentuale di completamento.
// Filtri facoltativi: ?da=2026-07&a=2026-12&categoria_id=1&dipendente_id=2
router.get("/", async (req, res) => {
  const { da, a, categoria_id, dipendente_id } = req.query;
  // le assegnazioni annullate non contano: non si possono più completare
  const condizioni = ["a.stato <> 'Annullato'"];
  const valori = [];

  const aggiungi = (condizione, valore) => {
    valori.push(valore);
    condizioni.push(`${condizione} $${valori.length}`);
  };

  if (da) {
    if (!isMese(da)) return res.status(400).json({ errore: "Mese iniziale non valido (formato AAAA-MM)" });
    aggiungi("to_char(a.data_assegnazione, 'YYYY-MM') >=", da);
  }
  if (a) {
    if (!isMese(a)) return res.status(400).json({ errore: "Mese finale non valido (formato AAAA-MM)" });
    aggiungi("to_char(a.data_assegnazione, 'YYYY-MM') <=", a);
  }
  if (categoria_id) {
    if (!Number.isInteger(Number(categoria_id))) return res.status(400).json({ errore: "Filtro categoria non valido" });
    aggiungi("c.categoria_id =", Number(categoria_id));
  }
  if (dipendente_id) {
    if (!Number.isInteger(Number(dipendente_id))) return res.status(400).json({ errore: "Filtro dipendente non valido" });
    aggiungi("a.dipendente_id =", Number(dipendente_id));
  }

  // COUNT(*) FILTER (WHERE ...) conta solo le righe che rispettano la condizione
  const { rows } = await pool.query(
    `SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
            cat.nome AS categoria,
            COUNT(*)::int AS assegnati,
            COUNT(*) FILTER (WHERE a.stato = 'Completato')::int AS completati,
            ROUND(100.0 * COUNT(*) FILTER (WHERE a.stato = 'Completato') / COUNT(*))::int AS percentuale
     FROM assegnazioni a
     JOIN corsi c ON c.id = a.corso_id
     JOIN categorie cat ON cat.id = c.categoria_id
     WHERE ${condizioni.join(" AND ")}
     GROUP BY mese, cat.nome
     ORDER BY mese, cat.nome`,
    valori,
  );
  res.json(rows);
});

module.exports = router;
