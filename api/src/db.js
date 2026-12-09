const { Pool, types } = require('pg');

// Le colonne DATE arrivano come testo "2026-07-31" invece che come data JavaScript con ora e fuso orario
types.setTypeParser(1082, (valore) => valore); // 1082 = codice PostgreSQL del tipo DATE

module.exports = new Pool({ connectionString: process.env.DATABASE_URL });
