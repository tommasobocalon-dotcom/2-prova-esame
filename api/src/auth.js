// Middleware di sicurezza:
// - autenticazione: verifica il token JWT e mette l'utente in req.utente (401 se manca o non valido)
// - richiediRuolo: blocca chi non ha il ruolo richiesto (403)

const jwt = require("jsonwebtoken"); // serve a controllare il token e se è valido mette id e ruolo in req.utente altrimenti restituisce errore.

function autenticazione(req, res, next) {
  // Quando un client fa una richiesta autenticata, invia l'intestazione HTTP "Authorization: Bearer <token>"
  const header = req.headers.authorization || "";
  const [tipo, token] = header.split(" ");

  if (tipo !== "Bearer" || !token) {
    // Prima ancora di controllare se il token è autentico, verifica che sia stato inviato nel formato corretto
    return res
      .status(401)
      .json({ errore: "Accesso non autorizzato: effettua il login" });
  }

  try {
    req.utente = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({
      errore: "Sessione non valida o scaduta: effettua di nuovo il login",
    });
  }
}

module.exports = { autenticazione };
