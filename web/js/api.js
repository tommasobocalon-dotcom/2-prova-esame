// Indirizzo del backend: da cambiare in caso di deployment
const API_URL = 'http://localhost:3000/api';

// Chiama le API aggiungendo il token JWT; lancia un Error con il messaggio del server
async function api(percorso, opzioni = {}) {
  const token = localStorage.getItem('token');
  const risposta = await fetch(API_URL + percorso, {
    ...opzioni,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...opzioni.headers,
    },
  });

  const dati = risposta.status === 204 ? null : await risposta.json().catch(() => null);
  if (!risposta.ok) {
    throw new Error(dati?.errore || `Errore ${risposta.status}`);
  }
  return dati;
}
