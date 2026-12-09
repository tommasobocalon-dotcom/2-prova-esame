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
    riga.insertCell().textContent = Number(a.durata_ore);
    riga.insertCell().textContent = formattaData(a.data_assegnazione);
    riga.insertCell().textContent = formattaData(a.data_scadenza);
    riga.insertCell().append(etichettaStato(a.stato));
    riga.insertCell().textContent = formattaData(a.data_completamento);

    const azioni = riga.insertCell();
    azioni.append(creaBottone("Dettaglio", "secondario", () => mostraDettaglio(a)));
    // si può completare solo un corso non ancora completato e non annullato (anche se scaduto)
    if (a.stato === "Assegnato" || a.stato === "Scaduto") {
      azioni.append(creaBottone("Segna completato", "", () => completa(a)));
    }
  }
}

// Mostra il riquadro con la descrizione e tutti i dati del corso
function mostraDettaglio(a) {
  document.getElementById("dettaglio-titolo").textContent = a.titolo;
  document.getElementById("dettaglio-descrizione").textContent = a.descrizione || "Nessuna descrizione.";
  document.getElementById("dettaglio-info").textContent =
    `Categoria: ${a.categoria} · Durata: ${Number(a.durata_ore)} ore · ` +
    `Assegnato il ${formattaData(a.data_assegnazione)} · Scadenza ${formattaData(a.data_scadenza)} · ` +
    `Stato: ${a.stato}` +
    (a.data_completamento ? ` · Completato il ${formattaData(a.data_completamento)}` : "");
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
