#!/data/data/com.termux/files/usr/bin/bash
set -e
cd ~/nafsi_app
mkdir -p ~/nafsi_backups
STAMP=$(date +%Y%m%d_%H%M%S)
tar -czf "$HOME/nafsi_backups/nafsi_app_$STAMP.tar.gz" --exclude="node_modules" --exclude=".expo" .
echo "Backup saved: $HOME/nafsi_backups/nafsi_app_$STAMP.tar.gz"
./node_modules/.bin/tsc --noEmit
echo "Type check passed with 0 errors."
