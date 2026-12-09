// Elenco dei dipendenti (solo referente) con il riepilogo delle loro assegnazioni.

const utente = proteggiPagina("REFERENTE");

const righe = document.getElementById("righe");

async function caricaDipendenti() {
  righe.innerHTML = '<tr><td colspan="8">Caricamento...</td></tr>';

  let dipendenti, assegnazioni;
  try {
    [dipendenti, assegnazioni] = await Promise.all([api("/utenti/dipendenti"), api("/assegnazioni")]);
  } catch (errore) {
    righe.innerHTML = "";
    mostraMessaggio(errore.message, "errore");
    return;
  }

  righe.innerHTML = "";
  if (dipendenti.length === 0) {
    righe.innerHTML = '<tr><td colspan="8">Nessun dipendente registrato</td></tr>';
    return;
  }

  for (const d of dipendenti) {
    // assegnazioni di questo dipendente, senza le annullate
    const sue = assegnazioni.filter((a) => a.dipendente_id === d.id && a.stato !== "Annullato");
    const conta = (stato) => sue.filter((a) => a.stato === stato).length;

    const riga = righe.insertRow();
    riga.insertCell().textContent = d.cognome;
    riga.insertCell().textContent = d.nome;
    riga.insertCell().textContent = d.email;
    riga.insertCell().textContent = sue.length;
    riga.insertCell().textContent = conta("Completato");
    riga.insertCell().textContent = conta("Assegnato") + conta("Scaduto");
    riga.insertCell().textContent = conta("Scaduto");
    // porta alla pagina Assegnazioni con il filtro su questo dipendente già impostato
    riga.insertCell().append(
      creaBottone("Vedi assegnazioni", "secondario", () => {
        location.href = `/assegnazioni.html?dipendente_id=${d.id}`;
      }),
    );
  }
}

if (utente) {
  caricaDipendenti();
}
