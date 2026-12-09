// Gestione assegnazioni (solo referente): elenco con filtri, nuova assegnazione, cambio scadenza, annullamento.

const utente = proteggiPagina("REFERENTE");

const form = document.getElementById("form-assegnazione");
const bottoneAssegna = document.getElementById("bottone-assegna");
const righe = document.getElementById("righe");
const filtri = {
  stato: document.getElementById("filtro-stato"),
  categoria_id: document.getElementById("filtro-categoria"),
  corso_id: document.getElementById("filtro-corso"),
  dipendente_id: document.getElementById("filtro-dipendente"),
};

const oggi = () => new Date().toISOString().slice(0, 10); // data di oggi nel formato AAAA-MM-GG

// Riempie i menu a tendina di filtri e form
async function caricaMenu() {
  const [categorie, corsi, dipendenti] = await Promise.all([
    api("/categorie"),
    api("/corsi"),
    api("/utenti/dipendenti"),
  ]);

  for (const categoria of categorie) {
    filtri.categoria_id.add(new Option(categoria.nome, categoria.id));
  }
  for (const corso of corsi) {
    filtri.corso_id.add(new Option(corso.titolo, corso.id));
    // nel form solo i corsi attivi: un corso non attivo non si può assegnare
    if (corso.attivo) form.corso.add(new Option(corso.titolo, corso.id));
  }
  for (const dipendente of dipendenti) {
    const nome = `${dipendente.cognome} ${dipendente.nome}`;
    filtri.dipendente_id.add(new Option(nome, dipendente.id));
    form.dipendente.add(new Option(nome, dipendente.id));
  }
}

// Scarica le assegnazioni con i filtri scelti e le mostra in tabella
async function caricaAssegnazioni() {
  righe.innerHTML = '<tr><td colspan="8">Caricamento...</td></tr>';

  const parametri = new URLSearchParams();
  for (const [nome, select] of Object.entries(filtri)) {
    if (select.value) parametri.set(nome, select.value);
  }

  let assegnazioni;
  try {
    assegnazioni = await api(`/assegnazioni?${parametri}`);
  } catch (errore) {
    righe.innerHTML = "";
    mostraMessaggio(errore.message, "errore");
    return;
  }

  righe.innerHTML = "";
  if (assegnazioni.length === 0) {
    righe.innerHTML = '<tr><td colspan="8">Nessuna assegnazione trovata</td></tr>';
    return;
  }

  for (const a of assegnazioni) {
    const riga = righe.insertRow();
    riga.insertCell().textContent = a.dipendente;
    riga.insertCell().textContent = a.titolo;
    riga.insertCell().textContent = a.categoria;
    riga.insertCell().textContent = formattaData(a.data_assegnazione);
    riga.insertCell().textContent = formattaData(a.data_scadenza);
    riga.insertCell().append(etichettaStato(a.stato));
    riga.insertCell().textContent = formattaData(a.data_completamento);

    const azioni = riga.insertCell();
    // si possono modificare solo le assegnazioni non completate e non annullate
    if (a.stato === "Assegnato" || a.stato === "Scaduto") {
      azioni.append(creaBottone("Scadenza", "", () => cambiaScadenza(a)));
      azioni.append(creaBottone("Annulla", "pericolo", () => annulla(a)));
    }
  }
}

// Crea un bottone della colonna Azioni
function creaBottone(testo, classe, azione) {
  const bottone = document.createElement("button");
  bottone.type = "button";
  bottone.textContent = testo;
  bottone.className = classe;
  bottone.addEventListener("click", azione);
  return bottone;
}

async function cambiaScadenza(a) {
  const nuova = prompt(`Nuova scadenza per "${a.titolo}" (formato AAAA-MM-GG)`, a.data_scadenza);
  if (!nuova) return; // annullato dall'utente

  try {
    await api(`/assegnazioni/${a.id}/scadenza`, {
      method: "PATCH",
      body: JSON.stringify({ data_scadenza: nuova.trim() }),
    });
    mostraMessaggio("Scadenza aggiornata");
    caricaAssegnazioni();
  } catch (errore) {
    mostraMessaggio(errore.message, "errore");
  }
}

async function annulla(a) {
  if (!confirm(`Annullare l'assegnazione di "${a.titolo}" a ${a.dipendente}?`)) return;

  try {
    await api(`/assegnazioni/${a.id}/annulla`, { method: "PATCH" });
    mostraMessaggio("Assegnazione annullata");
    caricaAssegnazioni();
  } catch (errore) {
    mostraMessaggio(errore.message, "errore");
  }
}

form.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  bottoneAssegna.disabled = true;
  bottoneAssegna.textContent = "Salvataggio...";

  try {
    await api("/assegnazioni", {
      method: "POST",
      body: JSON.stringify({
        dipendente_id: Number(form.dipendente.value),
        corso_id: Number(form.corso.value),
        data_assegnazione: form.dataAssegnazione.value,
        data_scadenza: form.dataScadenza.value,
      }),
    });
    mostraMessaggio("Corso assegnato");
    form.reset();
    form.dataAssegnazione.value = oggi();
    caricaAssegnazioni();
  } catch (errore) {
    mostraMessaggio(errore.message, "errore");
  } finally {
    bottoneAssegna.disabled = false;
    bottoneAssegna.textContent = "Assegna";
  }
});

if (utente) {
  form.dataAssegnazione.value = oggi();
  for (const select of Object.values(filtri)) {
    select.addEventListener("change", caricaAssegnazioni);
  }

  caricaMenu()
    .then(caricaAssegnazioni)
    .catch((errore) => mostraMessaggio(errore.message, "errore"));
}
