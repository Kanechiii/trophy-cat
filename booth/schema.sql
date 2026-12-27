-- The booth database. One row in `rounds` for every finished round. Times are the booth computer's own.
-- It holds no real names, contact details, addresses or device details, because the game never asks for them.
CREATE TABLE rounds (
  round_id          TEXT PRIMARY KEY,
  day               TEXT NOT NULL CHECK (day GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  started_at        TEXT NOT NULL CHECK (datetime(started_at) IS started_at),
  ended_at          TEXT NOT NULL CHECK (datetime(ended_at) IS ended_at),
  -- What the leaderboard shows: the made-up name, or the nickname the player typed.
  player_name       TEXT NOT NULL CHECK (length(player_name) BETWEEN 1 AND 30),
  made_up_name      TEXT NOT NULL CHECK (length(made_up_name) BETWEEN 1 AND 30),
  nickname_typed    INTEGER NOT NULL DEFAULT 0 CHECK (nickname_typed IN (0, 1)),
  -- Early clicks and distractions can bring it below zero.
  score             INTEGER NOT NULL,
  paws              INTEGER NOT NULL CHECK (paws BETWEEN 0 AND 5),
  trophy            TEXT NOT NULL,
  award             TEXT NOT NULL,
  skill_title       TEXT NOT NULL,
  trophies_saved    INTEGER NOT NULL CHECK (trophies_saved >= 0),
  trophies_dropped  INTEGER NOT NULL CHECK (trophies_dropped >= 0),
  best_combo        INTEGER NOT NULL CHECK (best_combo BETWEEN 0 AND trophies_saved),
  early_clicks      INTEGER NOT NULL CHECK (early_clicks >= 0),
  bluffs_seen       INTEGER NOT NULL CHECK (bluffs_seen >= 0),
  bluffs_spotted    INTEGER NOT NULL CHECK (bluffs_spotted BETWEEN 0 AND bluffs_seen),
  -- Clicks, or presses of the save key, and how many of them caught something.
  tries             INTEGER NOT NULL CHECK (tries >= 0),
  hits              INTEGER NOT NULL CHECK (hits BETWEEN 0 AND tries),
  accuracy_percent  REAL GENERATED ALWAYS AS (round(100.0 * hits / nullif(tries, 0), 1)) VIRTUAL,
  -- From the moment a trophy falls until it is saved. Empty when nothing was saved.
  fastest_ms        INTEGER CHECK (fastest_ms >= 0),
  typical_ms        INTEGER CHECK (typical_ms >= fastest_ms),
  -- Without pauses. `seconds_won` is what the falling clocks added.
  seconds_played    REAL NOT NULL CHECK (seconds_played >= 0),
  seconds_won       REAL NOT NULL CHECK (seconds_won >= 0),
  controls          TEXT NOT NULL CHECK (controls IN ('mouse', 'keys')),
  place             TEXT NOT NULL,
  -- When staff cleared the leaderboard. The round still counts, but its nickname is gone.
  cleared_at        TEXT
) STRICT;

CREATE INDEX rounds_by_day ON rounds (day, score DESC);

-- The same order as the game: equal scores share a place.
CREATE VIEW leaderboard_by_day AS
SELECT day, rank() OVER (PARTITION BY day ORDER BY score DESC) AS place_of_day, player_name, score, paws, award, skill_title,
       trophies_saved, best_combo, typical_ms, accuracy_percent, ended_at
FROM rounds WHERE cleared_at IS NULL
ORDER BY day DESC, place_of_day, ended_at;

CREATE VIEW leaderboard_all_days AS
SELECT rank() OVER (ORDER BY score DESC) AS overall_place, player_name, score, paws, award, skill_title,
       trophies_saved, best_combo, typical_ms, accuracy_percent, day, ended_at
FROM rounds WHERE cleared_at IS NULL
ORDER BY overall_place, ended_at;

-- One line for each day. A round is not a person: somebody who plays twice counts twice.
CREATE VIEW daily_summary AS
SELECT day, count(*) AS rounds, sum(nickname_typed) AS nicknames_typed, max(score) AS best_score, round(avg(score)) AS average_score,
       sum(trophies_saved) AS trophies_saved, sum(trophies_dropped) AS trophies_dropped,
       round(avg(typical_ms)) AS average_reaction_ms, round(100.0 * sum(hits) / nullif(sum(tries), 0), 1) AS accuracy_percent,
       round(sum(seconds_played) / 60, 1) AS minutes_played,
       sum(controls = 'keys') AS rounds_with_keys, sum(cleared_at IS NOT NULL) AS cleared_rounds,
       min(started_at) AS first_round, max(ended_at) AS last_round
FROM rounds GROUP BY day ORDER BY day DESC;

-- When the booth was busy.
CREATE VIEW rounds_by_hour AS
SELECT day, substr(started_at, 12, 2) || ':00' AS hour, count(*) AS rounds, max(score) AS best_score, round(avg(score)) AS average_score
FROM rounds GROUP BY day, hour ORDER BY day DESC, hour;

PRAGMA user_version = 1;
