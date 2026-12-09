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
