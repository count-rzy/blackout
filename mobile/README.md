# DEAD SIGNAL for Android · Chapters I and II

The dual-chapter debug build uses `com.count.rzy.deadsignal`, version 1.1 (2). Each CI run creates a temporary debug signing key. Installing over a differently signed build will fail. Keep any previous install with data you need. No release upload is part of the build.

Finish the final transmission in either difficulty to unlock Chapter II on the ending screen and main menu. Completion stays in the app's WebView storage. The browser and the APK have separate progress.

Chapter II has its own touch controls. Walk with the left stick, look by dragging on the right, use ↓ to toggle silent crouch, ↑ to jump, F for light, E for interaction, ☷ for the journal. The Listener follows sounds. Leave a noisy machine quietly after use. The sound meter also works when audio is muted.

This test build bundles the game and Three.js in a Capacitor WebView. It needs no game server after installation. Staging writes to `mobile/www/`. The generated Android project and test hooks stay out of the desktop game and Windows archive.

## Install the debug build

Open the **Android · MOBILE-02 debug APK** Actions run for the desired commit. Download **DEAD-SIGNAL-debug-APK** and extract the Actions archive to get `DEAD-SIGNAL-debug.apk`. The **DEAD-SIGNAL-debug-ZIP** artifact contains a separate portable ZIP of the same APK. These are debug builds signed with a temporary runner key. A previous build signed with another key may prevent an in-place upgrade. Uninstalling an old build clears its local data.

Use a current Android System WebView with WebGL support. Install via the Android package installer or run `adb install DEAD-SIGNAL-debug.apk` on a test device. Android API 24 is the manifest minimum, not a guarantee of GPU or WebView compatibility.

## Touch controls

- Touch anywhere in the left 43% and drag to walk. Push to the rim to sprint. Drag on the right to aim. Settings saves sensitivity (0.5×–4×). At the default 2× a horizontal swipe across 30% of the screen turns 180°.
- Tap the hand to interact with the selected object, including valves, switches and the circuit test. Tap the round red flashlight once for a flash. Holding it does not repeat. Each flash costs one of five charges.
- Scroll long notes vertically. Use ◀ ▶ to select a digit or tune the radio, ▲ ▼ to change a digit, ✓ to confirm or continue and ↩ to close.
- Use **Ⅱ** to pause. Returning from the background requires an explicit resume. Hardcore requires the original audio confirmation on every new run.

## Rebuild from a clean checkout

Use Node 24, JDK 21, Android SDK platform 36 and build tools 36.0.0. Set ANDROID_HOME and JAVA_HOME. The lockfile pins Capacitor CLI, Core and Android to 8.7.1. The CLI template supplies Gradle 8.14.3 and Android Gradle Plugin 8.13.0. The build requires network access.

```sh
cd mobile
npm ci
npm run stage
npm run check
npx cap add android
npx cap sync android
npm run native:setup
cd android
./gradlew assembleDebug
```

On Windows use `gradlew.bat assembleDebug`. Skip the add command when the generated project already exists for the same Capacitor version. The output is `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

## QA boundaries

- For the touch test, install the repository root test dependencies with `npm ci --ignore-scripts` and have Chrome installed. After staging, run `node scripts/touch-test.mjs` from `mobile/`. Headless Chrome uses real touch events, manual frame stepping and fixtures for aiming, death and finale prerequisites. The test code runs only in intercepted responses.
- CI checks the APK signature and compares every staged file with its packaged bytes before uploading both artifacts. The emulator job installs the artifact on a disposable API 35 image with Wi-Fi and mobile data disabled. Its scripts change emulator connectivity and must stay on the disposable runner.
- On hardware, check cutouts, system gestures, landscape immersion, latency, heat, audio cues, interruptions, and full Normal and Hardcore runs. Verify five frontal responses, three rear encounters, the hiding sequence, three fuses and the final transmission. Record Android and WebView versions. No production signing or publication is configured.
