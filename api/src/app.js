const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const openapi = require('../openapi.json');
const pool = require('./db');

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));

app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ stato: 'ok', database: 'connesso' });
});

app.use('/api/utenti', require('./routes/utenti'));
app.use('/api/categorie', require('./routes/categorie'));
app.use('/api/corsi', require('./routes/corsi'));
app.use('/api/assegnazioni', require('./routes/assegnazioni'));
app.use('/api/statistiche', require('./routes/statistiche'));

app.use('/api', (req, res) => {
  res.status(404).json({ errore: 'Risorsa non trovata' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ errore: 'Errore interno del server' });
});

module.exports = app;
