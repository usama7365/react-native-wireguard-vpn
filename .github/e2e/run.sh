#!/bin/bash
# Installs the test app and checks what it logs.
set -eu
page=$(adb shell getconf PAGE_SIZE | tr -d '\r')
echo "page size: $page"
[ "$page" = 16384 ]
adb install "$1"
app=$(adb shell pm list packages | tr -d '\r' | sed 's/^package://' | grep -ix 'com.demo')
adb shell appops set "$app" ACTIVATE_VPN allow
adb logcat -c
adb shell monkey -p "$app" -c android.intent.category.LAUNCHER 1 >/dev/null
for _ in $(seq 60); do
  adb logcat -d > logcat.txt
  grep -q 'WGTEST done' logcat.txt && break
  sleep 2
done
grep -E 'WGTEST|AndroidRuntime|dlopen|UnsatisfiedLink|WireGuard' logcat.txt | grep -v 'rivate key' || true
grep -q 'WGTEST before .*INACTIVE' logcat.txt
grep -q 'WGTEST connected .*"tunnelState":"ACTIVE"' logcat.txt
grep -q 'WGTEST disconnected .*INACTIVE' logcat.txt
