// Middleware di sicurezza:
// - autenticazione: verifica il token JWT e mette l'utente in req.utente (401 se manca o non valido)
// - richiediRuolo: blocca chi non ha il ruolo richiesto (403)

module.exports = {};
