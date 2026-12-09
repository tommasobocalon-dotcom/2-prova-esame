// Dashboard: pagina iniziale dopo il login, contenuto diverso per ruolo.

const utente = proteggiPagina(); // nessun ruolo: vale per entrambi

if (utente) {
  document.getElementById("saluto").textContent = `Ciao, ${utente.nome}`;

  document.getElementById("descrizione").textContent =
    utente.ruolo === "REFERENTE"
      ? "Referente Academy: gestisci corsi, assegnazioni e statistiche dal menu."
      : "Dipendente: consulta e completa i tuoi corsi da «I miei corsi».";
}
