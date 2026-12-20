#!/bin/bash
# Opens THE agents' Chrome: ONE window, ONE profile (workspace/browser-profile, signed in once by the owner),
# remote-debugging port 9334. Every agent works in it (each in its own tabs); the logins (Amazon, Helium 10, Shopify, Facebook, Instagram, TikTok, Canva...) stay in the profile.
# The office runs this script before every agent run, so normally you never run it yourself.
# Fixed 2026-12-15 (owner): never open extra windows.
#  - a lock: several agents starting at once launch Chrome only once;
#  - if the agents' profile is open WITHOUT the debugging port (e.g. a window opened by hand for logging in), that Chrome is closed first,
#    because otherwise every launch only adds a new empty window to it and the port never comes up;
#  - old windows and tabs are not restored (Sessions cleared before a launch), so Chrome starts with one window.
cd "$(dirname "$0")/.." || exit 1
PROFILE="$PWD/workspace/browser-profile"
up() { curl -s --max-time 2 http://localhost:9334/json/version >/dev/null 2>&1; }
LOCK=/tmp/sheltree-agents-chrome.lock
for i in $(seq 1 40); do mkdir "$LOCK" 2>/dev/null && break; up && exit 0; sleep 1; done
trap 'rmdir "$LOCK" 2>/dev/null' EXIT
if up; then echo "The agents' Chrome is already running (port 9334)."; exit 0; fi
# the agents' profile is open in the wrong mode (no port): close it
if pgrep -f "user-data-dir=$PROFILE" >/dev/null 2>&1; then
  pkill -TERM -f "user-data-dir=$PROFILE"
  for i in $(seq 1 15); do pgrep -f "user-data-dir=$PROFILE" >/dev/null 2>&1 || break; sleep 1; done
  pkill -KILL -f "user-data-dir=$PROFILE" 2>/dev/null; sleep 1
fi
rm -f "$PROFILE/SingletonLock" "$PROFILE/SingletonSocket" "$PROFILE/SingletonCookie" 2>/dev/null
rm -rf "$PROFILE/Default/Sessions" 2>/dev/null   # do not restore old windows/tabs (logins are kept: they live in Cookies)
mkdir -p "$PROFILE"
if [ "$(uname -s)" = Darwin ]; then open -na "Google Chrome" --args --user-data-dir="$PROFILE" --remote-debugging-port=9334 --no-first-run --no-default-browser-check
else (google-chrome --user-data-dir="$PROFILE" --remote-debugging-port=9334 --no-first-run --no-default-browser-check >/dev/null 2>&1 &) ; fi
for i in $(seq 1 25); do up && { echo "The agents' Chrome is running (port 9334), one window."; exit 0; }; sleep 1; done
echo "WARNING: Chrome started but port 9334 does not answer yet."; exit 1
