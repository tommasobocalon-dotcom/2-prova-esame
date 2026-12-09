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
    ('Alvise', 'Marchi', 'alvise.marchi@gmail.example', '$2b$10$QnMKu92AS.BRK6TuS1vXoejMkpaqjQPmWZbzIp.wi9R.2XATltirS', 'REFERENTE'),
    ('Mario', 'Rossi', 'mario.rossi@gmail.example', '$2b$10$QnMKu92AS.BRK6TuS1vXoejMkpaqjQPmWZbzIp.wi9R.2XATltirS', 'DIPENDENTE');


-- ---------------------------------------------------------------------
-- Categorie
-- ---------------------------------------------------------------------

INSERT INTO categorie (nome) VALUES
('Sicurezza'),
('Privacy e GDPR'),
('Soft skill'),
('Informatica'),
('Qualità');

-- ---------------------------------------------------------------------
-- Corsi
-- categoria_id: 1 Sicurezza, 2 Privacy e GDPR, 3 Soft skill, 4 Informatica, 5 Qualità
-- "Primo soccorso aziendale" è non attivo: non deve comparire nelle nuove assegnazioni
-- ---------------------------------------------------------------------

INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo) VALUES
    ('Formazione antincendio', 'Uso degli estintori e piano di evacuazione', 1, 4, TRUE, TRUE),
    ('Primo soccorso aziendale', 'Gestione delle emergenze sanitarie in ufficio', 1, 8, TRUE, FALSE),
    ('GDPR per i dipendenti', 'Trattamento dei dati personali e obblighi di riservatezza', 2, 2, TRUE, TRUE),
    ('Comunicazione efficace', 'Tecniche di ascolto e comunicazione nel lavoro di gruppo', 3, 6, FALSE, TRUE),
    ('Excel avanzato', 'Tabelle pivot, funzioni di ricerca e grafici', 4, 1.5, FALSE, TRUE),
    ('Norme ISO 9001', 'Introduzione al sistema di gestione della qualità', 5, 3, FALSE, TRUE);


COMMIT;
