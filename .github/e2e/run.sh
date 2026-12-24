#!/bin/bash
# usage: run.sh APK PAGE_SIZE. Runs App.tsx on the emulator and checks the device log.
set -u
failed=0
check() { if "${@:2}"; then echo "ok    $1"; else echo "FAIL  $1"; failed=1; fi; }
logged() { grep -qE "$1" logcat.txt; }
absent() { ! grep -qF -- "$1" logcat.txt; }

check "page size is $2" [ "$(adb shell getconf PAGE_SIZE | tr -d '\r')" = "$2" ]
adb install "$1" || exit 1
adb shell appops set com.demo ACTIVATE_VPN allow; echo "appops set: $?"
echo "appops get: $(adb shell appops get com.demo ACTIVATE_VPN)"
sleep 5; echo "appops after 5s: $(adb shell appops get com.demo ACTIVATE_VPN)"
adb logcat -G 8M
adb logcat -c
adb shell monkey -p com.demo -c android.intent.category.LAUNCHER 1 >/dev/null
for _ in $(seq 60); do
  adb logcat -d > logcat.txt
  grep -q 'WGTEST done' logcat.txt && break
  sleep 2
done
echo "appops at end: $(adb shell appops get com.demo ACTIVATE_VPN)"
grep -aiE 'vpn|appop' logcat.txt | grep -v WGTEST | tail -25
# The keys are throwaway test values, so the log can be shown.
grep -aE 'WGTEST|FATAL|AndroidRuntime|dlopen|UnsatisfiedLink|WireGuard' logcat.txt | tail -60

check "starts disconnected" logged 'WGTEST before .*"tunnelState":"INACTIVE"'
check "connects" logged 'WGTEST connected .*"tunnelState":"ACTIVE"'
check "disconnects" logged 'WGTEST disconnected .*"tunnelState":"INACTIVE"'
check "rejects a bad key" logged 'WGTEST badkey .*'
for key in $(sed -nE "s/.*(privateKey|presharedKey): '([^']+)'.*/\2/p" .github/e2e/App.tsx); do
  check "key ${key:0:4}... is not in the log" absent "$key"
done
exit $failed
