-- Ready-made questions for the booth database. In DataGrip, put the cursor in one and press Ctrl+Enter.

-- Today's ten best
SELECT * FROM leaderboard_by_day WHERE day = date('now', 'localtime') AND place_of_day <= 10;

-- The ten best of all days
SELECT * FROM leaderboard_all_days WHERE overall_place <= 10;

-- Every day in one line
SELECT * FROM daily_summary;

-- The busiest hours
SELECT * FROM rounds_by_hour ORDER BY rounds DESC;

-- How many rounds earned one paw, two paws and so on
SELECT paws, count(*) AS rounds, round(avg(score)) AS average_score FROM rounds GROUP BY paws ORDER BY paws;

-- The awards, the most common first
SELECT award, count(*) AS rounds FROM rounds GROUP BY award ORDER BY rounds DESC;

-- Mouse or arrow keys
SELECT controls, count(*) AS rounds, round(avg(score)) AS average_score, round(avg(typical_ms)) AS average_reaction_ms FROM rounds GROUP BY controls;

-- AFTER THE EVENT: replaces every typed nickname with that player's made-up name. The scores stay. This cannot be undone.
-- Close the game first and run all four lines. The other three overwrite the old copies inside the file.
-- PRAGMA secure_delete = ON;
-- UPDATE rounds SET player_name = made_up_name, nickname_typed = 0;
-- VACUUM;
-- PRAGMA wal_checkpoint(TRUNCATE);
