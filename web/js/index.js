// Pagina di login: invia email e password al backend, salva il token e va alla dashboard.

// Se l'utente ha già fatto il login, non deve rivedere il form
if (localStorage.getItem("token")) {
  location.href = "/dashboard.html";
}

const form = document.getElementById("form-login");
const bottone = document.getElementById("bottone-login");
const messaggio = document.getElementById("messaggio");

form.addEventListener("submit", async (evento) => {
  evento.preventDefault(); // blocca il ricaricamento della pagina, il login lo gestiamo noi con fetch

  // stato di caricamento: bottone disabilitato per evitare doppi invii
  bottone.disabled = true;
  bottone.textContent = "Accesso in corso...";
  messaggio.hidden = true;

  try {
    const dati = await api("/utenti/login", {
      method: "POST",
      body: JSON.stringify({
        email: form.email.value.trim(),
        password: form.password.value,
      }),
    });

    // salva token e dati utente: li useranno tutte le altre pagine
    localStorage.setItem("token", dati.token);
    localStorage.setItem("utente", JSON.stringify(dati.utente));

    location.href = "/dashboard.html";
  } catch (errore) {
    // es. "Email o password non corretti" (401) arriva dal backend tramite api.js
    messaggio.textContent = errore.message;
    messaggio.className = "messaggio errore";
    messaggio.hidden = false;
  } finally {
    // viene eseguito sempre, sia in caso di successo che di errore
    bottone.disabled = false;
    bottone.textContent = "Accedi";
  }
});
