const express = require("express");

const router = express.Router();
const bcrypt = require("bcryptjs"); // per confrontare la password con l'hash
const jwt = require("jsonwebtoken"); // per creare il token
const pool = require("../db"); // connessione al database i due punti significano sali di una cartella per prendere db.js
const { autenticazione, richiediRuolo } = require("../auth");

// Endpoint degli utenti: login, me, elenco, registrazione.
// Montato in app.js su /api/utenti, quindi '/login' qui diventa '/api/utenti/login'.
router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {}; // ?? {}: in Express 5 req.body è undefined se la richiesta non ha un corpo JSON

  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return res.status(400).json({
      errore: "Inserisci sia email che password perché sono obbligatorie",
    });
  }

  const { rows } = await pool.query("SELECT * FROM utenti WHERE email = $1", [
    email,
  ]); // questo serve per interrogare il db infatti cerca nella tabella utenti tutte le colonne della riga in cui la colonna email corrisponde al valore.
  const utente = rows[0]; // il $1 sta a significare email solo che funziona come da protezione per le sql injection

  if (!utente || !(await bcrypt.compare(password, utente.password))) {
    return res.status(401).json({ errore: "Email o password non corretti" });
  }

  const token = jwt.sign(
    // serve a creare il token con id e ruolo, firmato con la chiave segreta del .env ed è valido per 8 ore
    { id: utente.id, ruolo: utente.ruolo },
    process.env.JWT_SECRET,
    { expiresIn: "8h" },
  );

  res.json({
    // questo serve a restituire al front-end tutti i dati utili ma mai la password e nemmeno la password hashata.
    token,
    utente: {
      id: utente.id,
      nome: utente.nome,
      cognome: utente.cognome,
      email: utente.email,
      ruolo: utente.ruolo,
    },
  });
});
router.get("/me", autenticazione, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, nome, cognome, email, ruolo FROM utenti WHERE id = $1",
    [req.utente.id], // questo è l id del middleware preso dal token
  );

  if (!rows[0]) {
    // questo avviene in un caso raro, quando il token è valido ma nel frattempo l'utente è stato cancellato
    return res.status(404).json({ errore: "Utente non trovato" });
  }

  res.json(rows[0]);
});
// true se il valore manca, non è testo o contiene solo spazi
const vuoto = (valore) => typeof valore !== "string" || valore.trim() === "";

// Registrazione pubblica: per semplificare il test la traccia ammette la scelta del ruolo
router.post("/register", async (req, res) => {
  const { nome, cognome, email, password, ruolo } = req.body ?? {};

  if (vuoto(nome) || vuoto(cognome) || vuoto(email) || vuoto(password)) {
    return res
      .status(400)
      .json({ errore: "Nome, cognome, email e password sono obbligatori" });
  }

  if (!["DIPENDENTE", "REFERENTE"].includes(ruolo)) {
    return res
      .status(400)
      .json({ errore: "Ruolo non valido: scegli Dipendente o Referente" });
  }

  const hash = await bcrypt.hash(password, 10); // mai salvare la password in chiaro

  try {
    const { rows } = await pool.query(
      `INSERT INTO utenti (nome, cognome, email, password, ruolo)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nome, cognome, email, ruolo`,
      [nome.trim(), cognome.trim(), email.trim(), hash, ruolo],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    // 23505 = codice PostgreSQL di violazione UNIQUE: email già usata
    if (err.code === "23505") {
      return res.status(409).json({ errore: "Email già registrata" });
    }
    throw err; // altri errori: li gestisce app.js con un 500
  }
});

// Elenco dei dipendenti (senza password): serve al referente per assegnare i corsi e filtrare
router.get("/dipendenti", autenticazione, richiediRuolo("REFERENTE"), async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, nome, cognome, email FROM utenti WHERE ruolo = 'DIPENDENTE' ORDER BY cognome, nome",
  );
  res.json(rows);
});

module.exports = router;
