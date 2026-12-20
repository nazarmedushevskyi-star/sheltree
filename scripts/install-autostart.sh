#!/bin/bash
# One-time install: the office (and with it the Telegram bot and all agents) starts by itself when you log in to the Mac,
# restarts after a crash, and the Mac does not fall asleep while it runs (caffeinate). No terminal needed afterwards.
# Remove it with: scripts/uninstall-autostart.sh
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LABEL=com.sheltree.office
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
NODE="$(command -v node || true)"
[ -z "$NODE" ] && for c in /opt/homebrew/bin/node /usr/local/bin/node; do [ -x "$c" ] && NODE="$c" && break; done
[ -z "$NODE" ] && { echo "node was not found. Install Node.js first."; exit 1; }
mkdir -p "$ROOT/workspace/logs" "$HOME/Library/LaunchAgents"
CLAUDE_DIR="$(dirname "$(command -v claude 2>/dev/null || echo /usr/local/bin/claude)")"
cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array>
    <string>/usr/bin/caffeinate</string><string>-dims</string><string>$NODE</string><string>$ROOT/office/server.js</string>
  </array>
  <key>WorkingDirectory</key><string>$ROOT</string>
  <key>EnvironmentVariables</key><dict>
    <key>PATH</key><string>$(dirname "$NODE"):$CLAUDE_DIR:$HOME/.local/bin:$HOME/.npm-global/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>HOME</key><string>$HOME</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$ROOT/workspace/logs/office.log</string>
  <key>StandardErrorPath</key><string>$ROOT/workspace/logs/office.log</string>
</dict></plist>
PL
# free the port if the office is running in a terminal right now
lsof -ti tcp:4848 2>/dev/null | xargs kill 2>/dev/null || true
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl unload "$PLIST" 2>/dev/null || true
OK=0
for i in 1 2 3 4 5; do
  sleep 2
  if launchctl bootstrap "gui/$(id -u)" "$PLIST" 2>/dev/null; then OK=1; break; fi
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
done
if [ "$OK" != 1 ]; then launchctl load -w "$PLIST" 2>/dev/null && OK=1; fi
[ "$OK" = 1 ] || { echo "Could not register the job. Restart the Mac or ask Claude."; exit 1; }
launchctl kickstart -k "gui/$(id -u)/$LABEL" 2>/dev/null || true
echo "Done. The office now starts by itself at login and restarts after a crash."
echo "Log: $ROOT/workspace/logs/office.log   Office: http://localhost:4848"
echo "Open the office once and unlock the vault (needed once after each restart of the Mac)."
