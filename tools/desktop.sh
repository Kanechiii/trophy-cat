#!/bin/bash
# Runs a command on a pretended Linux desktop with a screen, a window manager and a sound card, for the checks on computers that have none.
# Everything that reaches the loudspeakers is kept in the file named by SOUND.
set -euo pipefail
if [ -z "${DISPLAY:-}" ]; then exec xvfb-run -a -s '-screen 0 1280x800x24' "$0" "$@"; fi
trap 'kill $(jobs -p) 2> /dev/null || true' EXIT
openbox > /dev/null 2>&1 &
pulseaudio --check 2> /dev/null || pulseaudio --start --exit-idle-time=-1
pactl load-module module-null-sink sink_name=booth > /dev/null
pactl set-default-sink booth
if [ -n "${SOUND:-}" ]; then parec -d booth.monitor --file-format=wav "$SOUND" & fi
sleep 1
"$@"
