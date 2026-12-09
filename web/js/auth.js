// Codice condiviso dalle pagine riservate: protezione, menu per ruolo, logout.

// voci del menu per ogni ruolo: il dipendente non vede Corsi, assegnazioni, statistiche.

const VOCI_MENU = {
  DIPENDENTE: [
    { testo: "Dashboard", link: "/dashboard.html" },
    { testo: "I miei corsi", link: "/miei-corsi.html" },
  ],
  REFERENTE: [
    { testo: "Dashboard", link: "/dashboard.html" },
    { testo: "Corsi", link: "/corsi.html" },
    { testo: "Assegnazioni", link: "/assegnazioni.html" },
    { testo: "Dipendenti", link: "/dipendenti.html" },
    { testo: "Statistiche", link: "/statistiche.html" },
  ],
};

// questa funzione serve per cancellare il token e i dati dell'utente e tornare al login

function esci() {
  localStorage.clear();
  location.href = "/";
}

// questa funzione è da chiamare all'inizio di ogni pagina riservata, i ruoli sono "DIPENDENTE" "REFERENTE", se non lo passi la pagina è valida per entrambi
// e serve per restituire l'utente loggato, oppure null se la pagina sta per essere cambiata.

function proteggiPagina(ruoloAmmesso) {
  const utente = JSON.parse(localStorage.getItem("utente"));

  if (!localStorage.getItem("token") || !utente) {
    esci(); // quando non è autenticato: al login
    return null;
  }

  if (ruoloAmmesso && utente.ruolo !== ruoloAmmesso) {
    location.href = "/dashboard.html"; // quando il ruolo è sbagliato: alla dashboard
    return null;
  }
  disegnaMenu(utente);
  return utente;
}

// Crea i link del menu in base al ruolo, più nome dell'utente e bottone Esci
function disegnaMenu(utente) {
  const menu = document.getElementById("menu");

  for (const voce of VOCI_MENU[utente.ruolo]) {
    const link = document.createElement("a");
    link.href = voce.link;
    link.textContent = voce.testo;
    if (location.pathname === voce.link) link.className = "attivo"; // evidenzia la pagina corrente
    menu.append(link);
  }

  const nome = document.createElement("span");
  nome.textContent = `${utente.nome} ${utente.cognome}`;

  const bottoneEsci = document.createElement("button");
  bottoneEsci.textContent = "Esci";
  bottoneEsci.addEventListener("click", esci);

  menu.append(nome, bottoneEsci);
}

// Mostra un messaggio verde (successo) o rosso (errore) nel paragrafo con id "messaggio"
function mostraMessaggio(testo, tipo = "successo") {
  const messaggio = document.getElementById("messaggio");
  messaggio.textContent = testo;
  messaggio.className = `messaggio ${tipo}`;
  messaggio.hidden = false;
  messaggio.scrollIntoView({ behavior: "smooth", block: "nearest" }); // lo porta in vista se è fuori schermo
}

// Data dal formato del database "2026-12-31" al formato italiano "31/12/2026"
function formattaData(data) {
  return data ? data.split("-").reverse().join("/") : "—";
}

// Etichetta colorata dello stato di un'assegnazione (colori in style.css)
function etichettaStato(stato) {
  const etichetta = document.createElement("span");
  etichetta.className = `stato stato-${stato}`;
  etichetta.textContent = stato;
  return etichetta;
}

// Crea un bottone (es. colonna Azioni delle tabelle) che esegue azione() al click
function creaBottone(testo, classe, azione) {
  const bottone = document.createElement("button");
  bottone.type = "button";
  bottone.textContent = testo;
  bottone.className = classe;
  bottone.addEventListener("click", azione);
  return bottone;
}
