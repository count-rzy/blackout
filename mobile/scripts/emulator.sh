#!/usr/bin/env bash
# Only run on the disposable Actions emulator.
set -euo pipefail
app=com.count.rzy.deadsignal
adb shell svc wifi disable
adb shell svc data disable
adb install DEAD-SIGNAL-debug.apk
launch() {
  adb shell am start -W -n "$app/.MainActivity"
  for attempt in {1..60}; do
    pid=$(adb shell pidof "$app" || true)
    if [[ -n "$pid" ]] && adb shell cat /proc/net/unix | grep "webview_devtools_remote_$pid"; then
      adb forward tcp:9222 "localabstract:webview_devtools_remote_$pid"
      return
    fi
    sleep 1
  done
  adb logcat -d -t 80
  exit 1
}
check_immersive() {
  # Android may show a first-use tutorial over the game. Acknowledge its
  # specific confirmation button only on this disposable English system image.
  for attempt in {1..20}; do
    window=$(adb shell dumpsys window displays)
    if grep -q 'mCurrentFocus=.*ImmersiveModeConfirmation' <<< "$window"; then
      adb shell uiautomator dump /sdcard/tutorial.xml >/dev/null || continue
      adb exec-out cat /sdcard/tutorial.xml | python3 -c '
import re, subprocess, sys, xml.etree.ElementTree as ET
for node in ET.parse(sys.stdin).iter("node"):
    if node.get("resource-id", "").endswith("/ok") or node.get("text", "").lower() in ("got it", "ok"):
        x, y, right, bottom = map(int, re.findall(r"\d+", node.get("bounds")))
        subprocess.run(["adb", "shell", "input", "tap", str((x+right)//2), str((y+bottom)//2)], check=True)
        break'
    elif grep -q "mCurrentFocus=.*$app" <<< "$window"; then
      bars=$(grep -Ei '(statusBars|navigationBars).*visible=' <<< "$window" || true)
      if grep -Eiq 'statusBars.*visible=false' <<< "$bars" && grep -Eiq 'navigationBars.*visible=false' <<< "$bars"; then
        echo "$bars"
        echo "PASS immersive status and navigation bars hidden"
        return
      fi
    fi
    sleep 1
  done
  grep -Ei 'mCurrentFocus|InsetsSource|statusBars|navigationBars' <<< "$window" | head -60 || true
  exit 1
}
launch
sleep 4
check_immersive
node scripts/webview-test.mjs start
adb shell input keyevent KEYCODE_HOME
sleep 2
launch
check_immersive
node scripts/webview-test.mjs resume
