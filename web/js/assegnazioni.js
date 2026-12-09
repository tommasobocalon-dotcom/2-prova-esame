// Gestione assegnazioni (solo referente): elenco con filtri, nuova assegnazione, modifica, annullamento.

const utente = proteggiPagina("REFERENTE");

const form = document.getElementById("form-assegnazione");
const titoloForm = document.getElementById("titolo-form");
const bottoneAssegna = document.getElementById("bottone-assegna");
const bottoneAnnullaModifica = document.getElementById("bottone-annulla-modifica");
const righe = document.getElementById("righe");
const filtri = {
  stato: document.getElementById("filtro-stato"),
  categoria_id: document.getElementById("filtro-categoria"),
  corso_id: document.getElementById("filtro-corso"),
  dipendente_id: document.getElementById("filtro-dipendente"),
};

let idInModifica = null; // null = nuova assegnazione, altrimenti id dell'assegnazione che sto modificando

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

  // arrivando dalla pagina Dipendenti (assegnazioni.html?dipendente_id=3) il filtro è già impostato
  const dipendenteDaIndirizzo = new URLSearchParams(location.search).get("dipendente_id");
  if (dipendenteDaIndirizzo) filtri.dipendente_id.value = dipendenteDaIndirizzo;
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
    // si possono modificare o annullare solo le assegnazioni non completate e non annullate
    if (a.stato === "Assegnato" || a.stato === "Scaduto") {
      azioni.append(creaBottone("Modifica", "", () => modifica(a)));
      azioni.append(creaBottone("Annulla", "pericolo", () => annulla(a)));
    }
  }
}

// Porta i dati dell'assegnazione nel form per modificarla
function modifica(a) {
  idInModifica = a.id;
  titoloForm.textContent = `Modifica assegnazione: ${a.titolo} a ${a.dipendente}`;
  // se nel frattempo il corso è stato disattivato non è nel menu: lo aggiungo solo per questa modifica
  if (![...form.corso.options].some((opzione) => opzione.value === String(a.corso_id))) {
    form.corso.add(new Option(`${a.titolo} (non attivo)`, a.corso_id));
  }
  form.dipendente.value = a.dipendente_id;
  form.corso.value = a.corso_id;
  form.dataAssegnazione.value = a.data_assegnazione;
  form.dataScadenza.value = a.data_scadenza;
  bottoneAssegna.textContent = "Salva modifiche";
  bottoneAnnullaModifica.hidden = false;
  form.scrollIntoView({ behavior: "smooth" });
}

// Svuota il form e torna in modalità "nuova assegnazione"
function nuovaAssegnazione() {
  idInModifica = null;
  titoloForm.textContent = "Nuova assegnazione";
  form.reset();
  form.dataAssegnazione.value = oggi();
  bottoneAssegna.textContent = "Assegna";
  bottoneAnnullaModifica.hidden = true;
}

async function annulla(a) {
  if (!confirm(`Annullare l'assegnazione di "${a.titolo}" a ${a.dipendente}?`)) return;

  try {
    await api(`/assegnazioni/${a.id}/annulla`, { method: "PATCH" });
    mostraMessaggio("Assegnazione annullata");
    if (idInModifica === a.id) nuovaAssegnazione();
    caricaAssegnazioni();
  } catch (errore) {
    mostraMessaggio(errore.message, "errore");
  }
}

// Salvataggio: POST se è una nuova assegnazione, PUT se è una modifica
form.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const testoBottone = bottoneAssegna.textContent;
  bottoneAssegna.disabled = true;
  bottoneAssegna.textContent = "Salvataggio...";

  const dati = JSON.stringify({
    dipendente_id: Number(form.dipendente.value),
    corso_id: Number(form.corso.value),
    data_assegnazione: form.dataAssegnazione.value,
    data_scadenza: form.dataScadenza.value,
  });

  try {
    if (idInModifica) {
      await api(`/assegnazioni/${idInModifica}`, { method: "PUT", body: dati });
      mostraMessaggio("Assegnazione modificata");
    } else {
      await api("/assegnazioni", { method: "POST", body: dati });
      mostraMessaggio("Corso assegnato");
    }
    nuovaAssegnazione();
    caricaAssegnazioni();
  } catch (errore) {
    mostraMessaggio(errore.message, "errore");
    bottoneAssegna.textContent = testoBottone;
  } finally {
    bottoneAssegna.disabled = false;
  }
});

if (utente) {
  form.dataAssegnazione.value = oggi();
  for (const select of Object.values(filtri)) {
    select.addEventListener("change", caricaAssegnazioni);
  }
  bottoneAnnullaModifica.addEventListener("click", nuovaAssegnazione);

  caricaMenu()
    .then(caricaAssegnazioni)
    .catch((errore) => mostraMessaggio(errore.message, "errore"));
}
