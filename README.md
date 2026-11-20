# Sunderlands

A first-person procedural dark-fantasy RPG for phones.

- `src/` — the game: `p*.js` files are concatenated by `src/build.sh` into `all.js` → `game.html`.
- `src/test*.js` — headless tests (`npm test`).
- `tools/build_app_web.sh` — builds `www/` for the app (three.js shipped locally, Android app layer from `src/app_shim.js`).
- `android/` — Capacitor Android project. `npm run sync` then open in Android Studio, or let GitHub Actions build it.

Every push to `main` runs the tests and publishes an installable `Sunderlands.apk` under **Releases → latest**.
