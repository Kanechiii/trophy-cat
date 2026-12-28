#!/bin/bash
# Opens an installed Trophy Cat on a real Mac or Linux computer, as people would, saves a round and closes it again. GitHub runs it for every pull request.
# check-app.sh <window or tab> <folder with the scores> <command that opens the app>...
set -euo pipefail
kind=$1 data=$2
shift 2
address=http://localhost:4180
wait_until() { # what, then a command
  local what=$1; shift
  for _ in $(seq 60); do if "$@"; then echo "ok: $what"; return; fi; sleep 1; done
  echo "Not after 60 seconds: $what"; cat "$data/app.log" || true; ps -ax -o pid,command | cut -c1-200 | tail -60; exit 1
}
# Not grep -q: it stops reading early, and then curl fails.
answers() { curl -s --max-time 2 http://127.0.0.1:4180 | grep trophy-cat-booth > /dev/null; }
silent() { ! answers; }
connected() { grep 'the game is on the screen' "$data/app.log" > /dev/null 2>&1; }
game_window() { pgrep -f -- "--app=$address" > /dev/null; }
no_window() { ! game_window; }
close_game() {
  if [ "$kind" = tab ]; then pkill -i firefox || pkill -x Safari
  elif [ "$(uname)" = Darwin ]; then
    # The red button. The browser itself goes on without a window, which is what the app has to handle.
    osascript -e "tell application \"System Events\" to click (first button of window 1 of (first process whose unix id is $(pgrep -f -- "--app=$address" | head -1)) whose subrole is \"AXCloseButton\")"
  else pkill -o -f -- "--app=$address"; fi
}

rm -f "$data/app.log"
"$@"
wait_until 'the game answers' answers
wait_until 'its page is open' connected
if [ "$kind" = window ]; then wait_until 'it has a window of its own' game_window; fi
sleep 10
answers && echo 'ok: it is still there after 10 seconds'
if [ -n "${PICTURE:-}" ]; then if [ "$(uname)" = Darwin ]; then screencapture -x "$PICTURE"; else import -window root "$PICTURE"; fi; fi
if [ "$(uname)" = Darwin ]; then sips -Z 1000 -s format jpeg -s formatOptions 50 "$PICTURE" --out /tmp/p.jpg > /dev/null; else convert "$PICTURE" -resize 1000x -quality 50 /tmp/p.jpg; fi; echo "PIC-$kind"; base64 < /tmp/p.jpg | tr -d '\n' | fold -w 4000 | sed 's/^/PIC:/'; echo PICEND

round='{"kind":"round","round":{"round_id":"check-'$RANDOM$RANDOM'","day":"2026-01-02","started_at":"2026-01-02 10:00:00","ended_at":"2026-01-02 10:02:00","player_name":"Sample Check","made_up_name":"Sample Check","score":100,"paws":1,"trophy":"trophy_star","award":"Check","skill_title":"Check","trophies_saved":1,"trophies_dropped":0,"best_combo":1,"early_clicks":0,"bluffs_seen":0,"bluffs_spotted":0,"tries":1,"hits":1,"fastest_ms":400,"typical_ms":400,"seconds_played":120,"seconds_won":0,"controls":"mouse","place":"room"}}'
[ "$(curl -s -o /dev/null -w '%{http_code}' -H "Origin: $address" -H 'Content-Type: application/json' -d "$round" "$address/records")" = 204 ]
echo 'ok: a round is saved'

close_game
wait_until 'closing the game stops the program' silent
if [ "$kind" = window ]; then wait_until 'its browser is gone as well' no_window; fi
[ -s "$data/trophy-cat.db" ] && echo 'ok: the scores are in the folder of this user'
