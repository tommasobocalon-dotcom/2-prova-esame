// Pagina di registrazione: crea un nuovo utente con il ruolo scelto.

const form = document.getElementById("form-registrazione");
const bottone = document.getElementById("bottone-registrazione");
const messaggio = document.getElementById("messaggio");

form.addEventListener("submit", async (evento) => {
  evento.preventDefault(); // niente ricaricamento: inviamo noi i dati con fetch

  // stato di caricamento
  bottone.disabled = true;
  bottone.textContent = "Registrazione in corso...";
  messaggio.hidden = true;

  try {
    await api("/utenti/register", {
      method: "POST",
      body: JSON.stringify({
        nome: form.nome.value.trim(),
        cognome: form.cognome.value.trim(),
        email: form.email.value.trim(),
        password: form.password.value,
        ruolo: form.ruolo.value,
      }),
    });

    form.reset(); // svuota il form
    messaggio.innerHTML = 'Registrazione completata. <a href="/">Vai al login</a>';
    messaggio.className = "messaggio successo";
  } catch (errore) {
    // es. "Email già registrata" (409) o campi mancanti (400)
    messaggio.textContent = errore.message;
    messaggio.className = "messaggio errore";
  } finally {
    messaggio.hidden = false; // mostra il messaggio sia di successo che di errore
    bottone.disabled = false;
    bottone.textContent = "Registrati";
  }
});
