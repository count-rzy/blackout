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
launch
node scripts/webview-test.mjs start
adb shell dumpsys window | grep -Ei 'mCurrentFocus|mRequestedVisibleTypes|mStatusBar|mNavigationBar' | head -40 || true
adb shell input keyevent KEYCODE_HOME
sleep 2
launch
node scripts/webview-test.mjs resume
