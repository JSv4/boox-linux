#!/bin/sh
# Copies boox and its theme into your home folder. Run it again to update.
set -e
cd "$(dirname "$0")"
install -D -m 755 boox "$HOME/.local/bin/boox"
mkdir -p "$HOME/boox-eink"
cp -r boox-eink/. "$HOME/boox-eink/"

rule=/etc/udev/rules.d/70-boox-mira.rules
if ! cmp -s system/70-boox-mira.rules "$rule"; then
    echo "Letting your user talk to the monitor over USB needs your password."
    sudo install -m 644 system/70-boox-mira.rules "$rule"
    sudo udevadm control --reload
    echo "Now unplug the monitor's USB cable and plug it back in."
fi
echo "Installed. Try: boox status"
command -v boox >/dev/null || echo "Log out and back in first, so your shell finds ~/.local/bin."
