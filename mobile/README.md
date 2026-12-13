# DEAD SIGNAL — Android MOBILE-01 (experimental)

This is a **separate Android-only distribution** of DEAD SIGNAL. **The live website, desktop JavaScript, and Windows ZIP are not modified.** Only files beneath `mobile/` and the Android CI workflow are added in this branch.

## What is implemented

- Offline Capacitor Android WebView shell, copying the desktop release to `mobile/www` at build time.
- Android activity locked to **landscape**, immersive system bars, no address bar.
- Left virtual joystick (sprint at outer radius), right drag for camera, FLASH / E / JUMP / pause buttons.
- A / D / W / S, E, Q touch controls while the notes, archive lock or radio tuner are open.
- Touch input adapters patched **only into the generated mobile copy**. The web source stays byte-for-byte unchanged.

## Build a debug APK

Requires Node.js 24, a compatible Android SDK / Android Studio, and JDK 21. From the repo root:

```sh
cd mobile
npm install
npm run stage
npm run check
npx cap add android
npx cap sync android
npm run native:setup
cd android
./gradlew assembleDebug
```

On Windows, use `gradlew.bat assembleDebug`. The APK is generated at `mobile/android/app/build/outputs/apk/debug/app-debug.apk`. **Debug APKs are test builds**, not signed release distributions.

Alternatively, open GitHub Actions **Android · MOBILE-01 debug APK** on this branch, trigger it or inspect the push run, then download its APK build artifact.

The Android native project and `www/` are intentionally generated and ignored by Git. The build requires network access to install Capacitor and Android Gradle dependencies, **but the resulting app runs offline**.

## Device test checklist

1. Launch in landscape, confirm immersive fullscreen and safe areas.
2. On the menu, select Normal or Hardcore; verify sound warning in Hardcore.
3. Use left thumb to walk/sprint and right thumb to look around simultaneously.
4. Use separate E / FLASH / JUMP buttons while moving, without accidental double flashes.
5. Complete each of the three puzzles on the touch keypad and collect all fuses.
6. Survive five frontal flashes, three rear attacks, and the radio-room hiding encounter.
7. Tune all three radio frequencies and finish the ending. Test pause/background/resume and restart.
8. Test FPS and touch latency on a **real Android device**. The desktop browser test suite is not proof of mobile playability.

## Important limitations

- This branch is an initial playable input/build implementation, **not a verified release APK**. It still needs physical-device QA.
- Touch-look sensitivity and joystick radius are initial values.
- Current Hardcore timings were designed for mouse/keyboard and may need **mobile-only difficulty tuning** after playtests. Do not make the web game easier.
- Do not publish a signed APK to Releases until the installation, playthrough, license, signing and device checks pass.
