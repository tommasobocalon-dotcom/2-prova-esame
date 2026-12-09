// Catalogo corsi (solo referente): elenco con filtri, creazione, modifica, disattivazione, eliminazione.

const utente = proteggiPagina("REFERENTE");

const form = document.getElementById("form-corso");
const titoloForm = document.getElementById("titolo-form");
const bottoneSalva = document.getElementById("bottone-salva");
const righe = document.getElementById("righe");
const filtroCategoria = document.getElementById("filtro-categoria");
const filtroAttivo = document.getElementById("filtro-attivo");

let idInModifica = null; // null = sto creando un corso nuovo, altrimenti id del corso che sto modificando

// Riempie i due menu a tendina delle categorie (filtro e form)
async function caricaCategorie() {
  const categorie = await api("/categorie");
  for (const categoria of categorie) {
    filtroCategoria.add(new Option(categoria.nome, categoria.id));
    form.categoria.add(new Option(categoria.nome, categoria.id));
  }
}

// Scarica i corsi con i filtri scelti e li mostra in tabella
async function caricaCorsi() {
  righe.innerHTML = '<tr><td colspan="6">Caricamento...</td></tr>';

  const parametri = new URLSearchParams();
  if (filtroCategoria.value) parametri.set("categoria_id", filtroCategoria.value);
  if (filtroAttivo.value) parametri.set("attivo", filtroAttivo.value);

  let corsi;
  try {
    corsi = await api(`/corsi?${parametri}`);
  } catch (errore) {
    righe.innerHTML = "";
    mostraMessaggio(errore.message, "errore");
    return;
  }

  righe.innerHTML = "";
  if (corsi.length === 0) {
    righe.innerHTML = '<tr><td colspan="6">Nessun corso trovato</td></tr>';
    return;
  }

  for (const corso of corsi) {
    const riga = righe.insertRow();
    // textContent: i testi scritti dagli utenti vengono mostrati come testo, mai eseguiti
    riga.insertCell().textContent = corso.titolo;
    riga.insertCell().textContent = corso.categoria;
    riga.insertCell().textContent = Number(corso.durata_ore);
    riga.insertCell().textContent = corso.obbligatorio ? "Sì" : "No";
    riga.insertCell().textContent = corso.attivo ? "Attivo" : "Non attivo";

    const azioni = riga.insertCell();
    azioni.append(creaBottone("Modifica", "", () => modifica(corso)));
    if (corso.attivo) {
      azioni.append(creaBottone("Disattiva", "secondario", () => disattiva(corso)));
    }
    azioni.append(creaBottone("Elimina", "pericolo", () => elimina(corso)));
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

// Porta i dati del corso nel form per modificarlo
function modifica(corso) {
  idInModifica = corso.id;
  titoloForm.textContent = `Modifica: ${corso.titolo}`;
  form.titolo.value = corso.titolo;
  form.descrizione.value = corso.descrizione ?? "";
  form.categoria.value = corso.categoria_id;
  form.durata.value = Number(corso.durata_ore);
  form.obbligatorio.checked = corso.obbligatorio;
  form.attivo.checked = corso.attivo;
  form.scrollIntoView({ behavior: "smooth" });
}

// Svuota il form e torna in modalità "nuovo corso"
function nuovoCorso() {
  idInModifica = null;
  titoloForm.textContent = "Nuovo corso";
  form.reset();
}

async function disattiva(corso) {
  try {
    await api(`/corsi/${corso.id}/disattiva`, { method: "PATCH" });
    mostraMessaggio(`Corso "${corso.titolo}" disattivato`);
    caricaCorsi();
  } catch (errore) {
    mostraMessaggio(errore.message, "errore");
  }
}

async function elimina(corso) {
  if (!confirm(`Eliminare il corso "${corso.titolo}"?`)) return; // conferma prima di eliminare

  try {
    await api(`/corsi/${corso.id}`, { method: "DELETE" });
    mostraMessaggio(`Corso "${corso.titolo}" eliminato`);
    if (idInModifica === corso.id) nuovoCorso();
    caricaCorsi();
  } catch (errore) {
    // es. 409: il corso ha assegnazioni collegate
    mostraMessaggio(errore.message, "errore");
  }
}

// Salvataggio: POST se è un corso nuovo, PUT se è una modifica
form.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  bottoneSalva.disabled = true;
  bottoneSalva.textContent = "Salvataggio...";

  const corso = {
    titolo: form.titolo.value.trim(),
    descrizione: form.descrizione.value.trim() || null,
    categoria_id: Number(form.categoria.value),
    durata_ore: Number(form.durata.value),
    obbligatorio: form.obbligatorio.checked,
    attivo: form.attivo.checked,
  };

  try {
    if (idInModifica) {
      await api(`/corsi/${idInModifica}`, { method: "PUT", body: JSON.stringify(corso) });
      mostraMessaggio("Corso modificato");
    } else {
      await api("/corsi", { method: "POST", body: JSON.stringify(corso) });
      mostraMessaggio("Corso creato");
    }
    nuovoCorso();
    caricaCorsi();
  } catch (errore) {
    mostraMessaggio(errore.message, "errore");
  } finally {
    bottoneSalva.disabled = false;
    bottoneSalva.textContent = "Salva";
  }
});

if (utente) {
  filtroCategoria.addEventListener("change", caricaCorsi);
  filtroAttivo.addEventListener("change", caricaCorsi);
  document.getElementById("bottone-annulla").addEventListener("click", nuovoCorso);

  caricaCategorie()
    .then(caricaCorsi)
    .catch((errore) => mostraMessaggio(errore.message, "errore"));
}
