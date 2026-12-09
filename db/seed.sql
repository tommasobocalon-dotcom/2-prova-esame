-- =====================================================================
-- Academy aziendale: dati di test
-- Eseguito automaticamente da Docker dopo schema.sql, al primo avvio
-- (volume vuoto). Per ricaricarlo: docker compose down -v && docker compose up -d
--
-- Tutti gli utenti hanno la stessa password: Password123!
-- (hash bcrypt con costo 10, generato con bcryptjs)
-- =====================================================================

BEGIN;

-- Svuota le tabelle e riparte con gli id da 1, così lo script si può rieseguire.
TRUNCATE assegnazioni, corsi, categorie, utenti RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------
-- Utenti
-- ---------------------------------------------------------------------

INSERT INTO utenti (nome, cognome, email, password, ruolo) VALUES
    ('Alvise', 'Marchi', 'alvise.marchi@gmail.example', '$2b$10$QnMKu92AS.BRK6TuS1vXoejMkpaqjQPmWZbzIp.wi9R.2XATltirS', 'REFERENTE');


-- ---------------------------------------------------------------------
-- Categorie
-- ---------------------------------------------------------------------

INSERT INTO categorie (nome) VALUES
('Sicurezza'),
('Privacy e GDPR'),
('Soft skill'),
('Informatica'),
('Qualità');


COMMIT;
