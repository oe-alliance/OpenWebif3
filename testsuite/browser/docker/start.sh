#!/bin/bash
# Installs the mounted plugin and starts enigma2 with demo data and a shifted clock.
set -e

: "${FAKE_OFFSET:?Start the containers with \"npm run up\"}"

EXTENSIONS=/usr/lib/enigma2/python/Plugins/Extensions
rm -rf "$EXTENSIONS"/{OpenWebif,DemoData,AutoTimer,EPGRefresh}
cp -r /plugin "$EXTENSIONS/OpenWebif"  # Copied, so the mounted repository is never changed.
cp -r /demodata "$EXTENSIONS/DemoData"
cp -r /autotimer "$EXTENSIONS/AutoTimer"
cp -r /epgrefresh "$EXTENSIONS/EPGRefresh"
cp /config/*.xml /etc/enigma2/

# Timers and recordings are based on the current time. Rounded, so they are the same after every start.
WRITERS="$EXTENSIONS/DemoData/writers.py"
sed -i 's|now = int(time())$|now = int(time()) // 600 * 600|' "$WRITERS"
grep -q '// 600 \* 600' "$WRITERS" || { echo "DemoData has changed, cannot round its times"; exit 1; }

# OpenWebif looks for the picons before DemoData creates them, so create them first.
(cd "$EXTENSIONS" && python3 -c "from DemoData.writers import writePicons; writePicons()")

# enigma2 would load this file after the demo EPG was imported and drop the demo EPG.
rm -f /etc/enigma2/epg.dat

# The settings file of the image has no newline at its end.
# AutoTimer must not search on its own, it would add timers during the tests.
printf '\nconfig.OpenWebif.vpn_access=true\nconfig.plugins.autotimer.autopoll=false\n' >> /etc/enigma2/settings
mkdir -p /dev/input

export DISPLAY=:0
rm -f /tmp/.X0-lock
Xvfb :0 -ac -screen 0 1280x720x24 &
sleep 2

# The clock is shifted by FAKE_OFFSET seconds and keeps running. The monotonic clock stays real, timers depend on it.
FAKELIB=$(find /usr/lib -name libfaketimeMT.so.1 | head -n 1)
export ENIGMA_DEMO_DATA=1 ENIGMA_DEBUG_LVL=4
exec env PYTHONPATH=/usr/lib/enigma2/python:/usr/local/lib/fakesleep LD_PRELOAD="$FAKELIB" FAKETIME="$FAKE_OFFSET" DONT_FAKE_MONOTONIC=1 enigma2
