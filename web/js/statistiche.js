// Statistiche (solo referente): assegnati, completati e % di completamento per mese e categoria, con filtri.

const utente = proteggiPagina("REFERENTE");

const righe = document.getElementById("righe");
const totale = document.getElementById("totale");
const filtri = {
  da: document.getElementById("filtro-da"),
  a: document.getElementById("filtro-a"),
  categoria_id: document.getElementById("filtro-categoria"),
  dipendente_id: document.getElementById("filtro-dipendente"),
};

// "2026-09" → "settembre 2026"
function nomeMese(mese) {
  const [anno, numero] = mese.split("-");
  return new Date(anno, numero - 1).toLocaleDateString("it-IT", { month: "long", year: "numeric" });
}

// Cella con la percentuale e una barra lunga quanto la percentuale
function cellaPercentuale(riga, percentuale) {
  const cella = riga.insertCell();
  const barra = document.createElement("div");
  barra.className = "barra";
  const riempimento = document.createElement("span");
  riempimento.style.width = `${percentuale}%`;
  barra.append(riempimento);
  cella.append(`${percentuale}% `, barra);
}

async function caricaMenu() {
  const [categorie, dipendenti] = await Promise.all([api("/categorie"), api("/utenti/dipendenti")]);
  for (const categoria of categorie) {
    filtri.categoria_id.add(new Option(categoria.nome, categoria.id));
  }
  for (const dipendente of dipendenti) {
    filtri.dipendente_id.add(new Option(`${dipendente.cognome} ${dipendente.nome}`, dipendente.id));
  }
}

async function caricaStatistiche() {
  righe.innerHTML = '<tr><td colspan="5">Caricamento...</td></tr>';
  totale.innerHTML = "";

  const parametri = new URLSearchParams();
  for (const [nome, campo] of Object.entries(filtri)) {
    if (campo.value) parametri.set(nome, campo.value);
  }

  let statistiche;
  try {
    statistiche = await api(`/statistiche?${parametri}`);
  } catch (errore) {
    righe.innerHTML = "";
    mostraMessaggio(errore.message, "errore");
    return;
  }

  righe.innerHTML = "";
  if (statistiche.length === 0) {
    righe.innerHTML = '<tr><td colspan="5">Nessun dato per i filtri scelti</td></tr>';
    return;
  }

  for (const s of statistiche) {
    const riga = righe.insertRow();
    riga.insertCell().textContent = nomeMese(s.mese);
    riga.insertCell().textContent = s.categoria;
    riga.insertCell().textContent = s.assegnati;
    riga.insertCell().textContent = s.completati;
    cellaPercentuale(riga, s.percentuale);
  }

  // riga del totale: somme di tutte le righe e percentuale complessiva
  const assegnati = statistiche.reduce((somma, s) => somma + s.assegnati, 0);
  const completati = statistiche.reduce((somma, s) => somma + s.completati, 0);
  const riga = totale.insertRow();
  riga.insertCell().textContent = "Totale";
  riga.insertCell();
  riga.insertCell().textContent = assegnati;
  riga.insertCell().textContent = completati;
  cellaPercentuale(riga, Math.round((100 * completati) / assegnati));
}

if (utente) {
  for (const campo of Object.values(filtri)) {
    campo.addEventListener("change", caricaStatistiche);
  }

  caricaMenu()
    .then(caricaStatistiche)
    .catch((errore) => mostraMessaggio(errore.message, "errore"));
}
