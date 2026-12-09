const express = require("express");

const router = express.Router();
const pool = require("../db");
const { autenticazione } = require("../auth");

// Elenco delle categorie, montato in app.js su /api/categorie.
// Serve ai menu a tendina e ai filtri di entrambi i ruoli, quindi basta essere autenticati.
router.get("/", autenticazione, async (req, res) => {
  const { rows } = await pool.query("SELECT id, nome FROM categorie ORDER BY nome");
  res.json(rows);
});

module.exports = router;
