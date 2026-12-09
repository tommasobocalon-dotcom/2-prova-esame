// I miei corsi (solo dipendente): elenco delle proprie assegnazioni con filtri, dettaglio, completamento.

const utente = proteggiPagina("DIPENDENTE");

const righe = document.getElementById("righe");
const dettaglio = document.getElementById("dettaglio");
const filtri = {
  stato: document.getElementById("filtro-stato"),
  categoria_id: document.getElementById("filtro-categoria"),
  scadenza_entro: document.getElementById("filtro-scadenza"),
};

async function caricaCategorie() {
  const categorie = await api("/categorie");
  for (const categoria of categorie) {
    filtri.categoria_id.add(new Option(categoria.nome, categoria.id));
  }
}

// Scarica le PROPRIE assegnazioni (il backend filtra per l'id del token) e le mostra in tabella
async function caricaMieiCorsi() {
  righe.innerHTML = '<tr><td colspan="8">Caricamento...</td></tr>';

  const parametri = new URLSearchParams();
  for (const [nome, campo] of Object.entries(filtri)) {
    if (campo.value) parametri.set(nome, campo.value);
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
    righe.innerHTML = '<tr><td colspan="8">Nessun corso trovato</td></tr>';
    return;
  }

  for (const a of assegnazioni) {
    const riga = righe.insertRow();
    riga.insertCell().textContent = a.titolo;
    riga.insertCell().textContent = a.categoria;
    riga.insertCell().textContent = Number(a.durata_ore).toLocaleString("it-IT");
    riga.insertCell().textContent = formattaData(a.data_assegnazione);
    riga.insertCell().textContent = formattaData(a.data_scadenza);
    riga.insertCell().append(etichettaStato(a.stato));
    riga.insertCell().textContent = formattaData(a.data_completamento);

    const azioni = riga.insertCell();
    azioni.append(creaBottone("Dettaglio", "secondario", () => mostraDettaglio(a.id)));
    // si può completare solo un corso non ancora completato e non annullato (anche se scaduto)
    if (a.stato === "Assegnato" || a.stato === "Scaduto") {
      azioni.append(creaBottone("Completa", "", () => completa(a)));
    }
  }
}

// Mostra il riquadro con la descrizione e tutti i dati, letti dall'API di dettaglio
// (il backend risponde 404 se l'assegnazione non è del dipendente loggato)
async function mostraDettaglio(id) {
  let a;
  try {
    a = await api(`/assegnazioni/${id}`);
  } catch (errore) {
    mostraMessaggio(errore.message, "errore");
    return;
  }

  document.getElementById("dettaglio-titolo").textContent = a.titolo;
  document.getElementById("dettaglio-descrizione").textContent = a.descrizione || "Nessuna descrizione.";

  const dati = document.getElementById("dettaglio-dati");
  dati.innerHTML = "";
  const voci = [
    ["Categoria", a.categoria],
    ["Durata", `${Number(a.durata_ore).toLocaleString("it-IT")} ore`],
    ["Assegnato il", formattaData(a.data_assegnazione)],
    ["Scadenza", formattaData(a.data_scadenza)],
    ["Stato", etichettaStato(a.stato)],
    ["Completato il", formattaData(a.data_completamento)],
  ];
  for (const [nome, valore] of voci) {
    const termine = document.createElement("dt");
    termine.textContent = nome;
    const descrizione = document.createElement("dd");
    descrizione.append(valore); // append accetta sia testo sia elementi (l'etichetta dello stato)
    dati.append(termine, descrizione);
  }

  dettaglio.hidden = false;
  dettaglio.scrollIntoView({ behavior: "smooth" });
}

async function completa(a) {
  if (!confirm(`Confermi di aver completato "${a.titolo}"?`)) return;

  try {
    await api(`/assegnazioni/${a.id}/completa`, { method: "PATCH" });
    mostraMessaggio(`Corso "${a.titolo}" completato`);
    dettaglio.hidden = true;
    caricaMieiCorsi();
  } catch (errore) {
    mostraMessaggio(errore.message, "errore");
  }
}

if (utente) {
  for (const campo of Object.values(filtri)) {
    campo.addEventListener("change", caricaMieiCorsi);
  }
  document.getElementById("bottone-chiudi").addEventListener("click", () => {
    dettaglio.hidden = true;
  });

  caricaCategorie()
    .then(caricaMieiCorsi)
    .catch((errore) => mostraMessaggio(errore.message, "errore"));
}
