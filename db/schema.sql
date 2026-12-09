-- Utenti dell'applicazione: dipendenti e referenti Academy
CREATE TABLE utenti (
    id        SERIAL PRIMARY KEY,                -- id generato automaticamente (1, 2, 3...)
    nome      VARCHAR(100) NOT NULL,
    cognome   VARCHAR(100) NOT NULL,
    email     VARCHAR(255) NOT NULL UNIQUE,      -- obbligatoria e univoca
    password  VARCHAR(255) NOT NULL,             -- hash bcrypt (60 caratteri), 255 come margine
    ruolo     VARCHAR(20)  NOT NULL DEFAULT 'DIPENDENTE'
              CHECK (ruolo IN ('DIPENDENTE', 'REFERENTE'))
);

-- Categorie dei corsi: ogni categoria esiste una sola volta
CREATE TABLE categorie (
    id    SERIAL PRIMARY KEY,
    nome  VARCHAR(100) NOT NULL UNIQUE
);

-- Catalogo dei corsi Academy
CREATE TABLE corsi (
    id            SERIAL PRIMARY KEY,
    titolo        VARCHAR(100) NOT NULL CHECK (trim(titolo) <> ''),  -- niente titoli vuoti o di soli spazi
    descrizione   TEXT,                                               -- facoltativa
    categoria_id  INT NOT NULL REFERENCES categorie(id),              -- chiave esterna verso categorie
    durata_ore    NUMERIC(5,2) NOT NULL CHECK (durata_ore > 0),
    obbligatorio  BOOLEAN NOT NULL DEFAULT FALSE,
    attivo        BOOLEAN NOT NULL DEFAULT TRUE
);
-- Assegnazioni: collegano un corso a un dipendente
CREATE TABLE assegnazioni (
    id                  SERIAL PRIMARY KEY,
    corso_id            INT  NOT NULL REFERENCES corsi(id),    -- impedisce di eliminare un corso con assegnazioni
    dipendente_id       INT  NOT NULL REFERENCES utenti(id),
    data_assegnazione   DATE NOT NULL DEFAULT CURRENT_DATE,
    data_scadenza       DATE NOT NULL,
    stato               VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                        CHECK (stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')),
    data_completamento  DATE,                                  -- valorizzata solo quando il corso è completato
    CHECK (data_scadenza >= data_assegnazione),
    CHECK (data_completamento IS NULL OR data_completamento >= data_assegnazione)
);

-- Vista delle assegnazioni con lo stato calcolato in base alla data di oggi:
-- un'assegnazione ancora "Assegnato" con scadenza passata viene mostrata come "Scaduto"
CREATE VIEW v_assegnazioni AS
SELECT a.*,
       CASE
           WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
           ELSE a.stato
       END AS stato_effettivo
FROM assegnazioni a;