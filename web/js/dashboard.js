// Dashboard: pagina iniziale dopo il login, contenuto diverso per ruolo.

const utente = proteggiPagina(); // nessun ruolo: vale per entrambi

// Riepilogo: conta le assegnazioni per stato e mostra le prossime scadenze.
// Il dipendente riceve dal backend solo le proprie, il referente tutte: lo stesso codice vale per entrambi.
async function caricaRiepilogo() {
  const assegnazioni = await api("/assegnazioni");
  const conta = (stato) => assegnazioni.filter((a) => a.stato === stato).length;

  const riquadri = [
    ["Completati", conta("Completato"), "Completato"],
    ["Da completare", conta("Assegnato") + conta("Scaduto"), "Assegnato"],
    ["Di cui scaduti", conta("Scaduto"), "Scaduto"],
  ];
  const riepilogo = document.getElementById("riepilogo");
  for (const [testo, numero, stato] of riquadri) {
    const riquadro = document.createElement("div");
    riquadro.className = `riquadro stato-${stato}`;
    riquadro.innerHTML = `<strong>${numero}</strong><span>${testo}</span>`; // solo numeri e testi scritti da noi
    riepilogo.append(riquadro);
  }

  // prossime scadenze: corsi da completare, dalla scadenza più vicina
  const prossime = assegnazioni
    .filter((a) => a.stato === "Assegnato")
    .sort((x, y) => x.data_scadenza.localeCompare(y.data_scadenza))
    .slice(0, 5);

  const lista = document.getElementById("scadenze");
  if (prossime.length === 0) {
    lista.innerHTML = "<li>Nessun corso in scadenza</li>";
  }
  for (const a of prossime) {
    const voce = document.createElement("li");
    const chi = utente.ruolo === "REFERENTE" ? ` (${a.dipendente})` : "";
    voce.textContent = `${formattaData(a.data_scadenza)} — ${a.titolo}${chi}`;
    lista.append(voce);
  }
}

if (utente) {
  document.getElementById("saluto").textContent = `Ciao, ${utente.nome}`;

  document.getElementById("descrizione").textContent =
    utente.ruolo === "REFERENTE"
      ? "Referente Academy: situazione di tutte le assegnazioni. Gestisci corsi, assegnazioni e statistiche dal menu."
      : "Dipendente: il riepilogo dei tuoi corsi. Consultali e completali da «I miei corsi».";

  caricaRiepilogo().catch((errore) => mostraMessaggio(errore.message, "errore"));
}
