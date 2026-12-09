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
    ('Mario', 'Rossi', 'mario.rossi@gmail.example', '$2b$10$QnMKu92AS.BRK6TuS1vXoejMkpaqjQPmWZbzIp.wi9R.2XATltirS', 'DIPENDENTE'),
    ('Luca', 'Verdi', 'luca.verdi@gmail.example', '$2b$10$QnMKu92AS.BRK6TuS1vXoejMkpaqjQPmWZbzIp.wi9R.2XATltirS', 'DIPENDENTE'),
    ('Sara', 'Neri', 'sara.neri@gmail.example', '$2b$10$QnMKu92AS.BRK6TuS1vXoejMkpaqjQPmWZbzIp.wi9R.2XATltirS', 'DIPENDENTE');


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

-- ---------------------------------------------------------------------
-- Assegnazioni: dipendente_id 2 = Mario Rossi, 3 = Luca Verdi, 4 = Sara Neri
-- corso_id: 1 Antincendio, 2 Primo soccorso (non attivo), 3 GDPR,
--           4 Comunicazione, 5 Excel, 6 ISO 9001
-- - da luglio a dicembre 2026, per le statistiche per mese
-- - le "Assegnato" con scadenza passata la view le mostra come "Scaduto"
-- - "Primo soccorso" ha un'assegnazione fatta prima che il corso fosse disattivato
-- - "Norme ISO 9001" non ha assegnazioni: è l'unico corso eliminabile
-- - tre dipendenti: ognuno deve vedere solo le proprie assegnazioni
-- - più dipendenti nello stesso mese e categoria: le statistiche mostrano percentuali intermedie
-- ---------------------------------------------------------------------

INSERT INTO assegnazioni (corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento) VALUES
    (1, 2, '2026-07-01', '2026-07-31', 'Completato', '2026-07-20'),
    (3, 2, '2026-07-10', '2026-08-10', 'Completato', '2026-08-05'),
    (2, 2, '2026-08-03', '2026-09-03', 'Completato', '2026-08-28'),
    (4, 2, '2026-08-20', '2026-09-30', 'Annullato',  NULL),
    (5, 2, '2026-09-15', '2026-10-31', 'Assegnato',  NULL),          -- scaduto
    (1, 2, '2026-10-05', '2026-11-15', 'Completato', '2026-11-10'),
    (3, 2, '2026-10-20', '2026-11-30', 'Assegnato',  NULL),          -- scaduto
    (4, 2, '2026-11-10', '2027-01-31', 'Assegnato',  NULL),
    (5, 2, '2026-12-01', '2027-02-28', 'Assegnato',  NULL),
    (1, 2, '2026-12-02', '2026-12-31', 'Completato', '2026-12-05'),
    -- Luca Verdi
    (3, 3, '2026-07-05', '2026-08-05', 'Completato', '2026-07-30'),
    (4, 3, '2026-08-10', '2026-09-10', 'Completato', '2026-09-01'),
    (5, 3, '2026-09-01', '2026-09-30', 'Assegnato',  NULL),          -- scaduto
    (1, 3, '2026-10-12', '2026-11-12', 'Annullato',  NULL),
    (4, 3, '2026-11-03', '2027-01-20', 'Assegnato',  NULL),
    (3, 3, '2026-12-01', '2027-01-15', 'Assegnato',  NULL),
    -- Sara Neri
    (3, 4, '2026-07-08', '2026-08-08', 'Assegnato',  NULL),          -- scaduto
    (1, 4, '2026-07-15', '2026-08-15', 'Completato', '2026-08-01'),
    (5, 4, '2026-09-05', '2026-10-05', 'Completato', '2026-09-28'),
    (1, 4, '2026-10-07', '2026-11-07', 'Assegnato',  NULL),          -- scaduto
    (4, 4, '2026-11-12', '2027-01-15', 'Completato', '2026-12-03'),
    (3, 4, '2026-12-03', '2027-01-31', 'Assegnato',  NULL);


COMMIT;
