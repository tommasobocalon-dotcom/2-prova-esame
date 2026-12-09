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