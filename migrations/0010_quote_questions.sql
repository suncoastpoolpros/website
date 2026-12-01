-- Questions a customer sends from their quote page ("Have a question?").
--
-- NOT YET APPLIED. Run in the Cloudflare D1 console, or:
--   wrangler d1 execute suncoast --remote --file migrations/0010_quote_questions.sql
-- Both statements are IF NOT EXISTS, so running it twice is harmless.
--
-- Until it is applied the feature still works: every question is emailed to
-- the owner the moment it is sent. The table adds the record (shown on the
-- quote in Sent Quotes) and a per-quote limit on how many can be sent.
--
-- ITS OWN TABLE, not columns on quotes: a customer can ask more than one
-- question, and proposal_json is a snapshot of what we quoted that must not be
-- rewritten after the fact.

CREATE TABLE IF NOT EXISTS quote_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_id TEXT NOT NULL,
  asked_at TEXT NOT NULL,
  question TEXT NOT NULL,
  -- Where they asked to be answered: a phone number or an email address.
  reply_to TEXT,
  ip TEXT
);

CREATE INDEX IF NOT EXISTS quote_questions_by_quote ON quote_questions (quote_id, asked_at);
