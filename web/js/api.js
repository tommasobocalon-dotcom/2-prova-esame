// Indirizzo del backend: da cambiare in caso di deployment
const API_URL = 'http://localhost:3000/api';

// Chiama le API aggiungendo il token JWT; lancia un Error con il messaggio del server
async function api(percorso, opzioni = {}) {
  const token = localStorage.getItem('token');
  let risposta;
  try {
    risposta = await fetch(API_URL + percorso, {
      ...opzioni,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...opzioni.headers,
      },
    });
  } catch {
    // fetch fallisce solo se il server non risponde (spento o rete assente)
    throw new Error('Server non raggiungibile: riprova tra poco');
  }

  const dati = risposta.status === 204 ? null : await risposta.json().catch(() => null);
  if (risposta.status === 401 && token) {
    // token scaduto o non valido: si torna al login.
    // Al login non c'è ancora un token, quindi lì il 401 resta "credenziali errate".
    localStorage.clear();
    location.href = '/';
  }
  if (!risposta.ok) {
    throw new Error(dati?.errore || `Errore ${risposta.status}`);
  }
  return dati;
}
