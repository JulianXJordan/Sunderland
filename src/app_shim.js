// ---------- Android app layer (only included in the app build) ----------
(function () {
  const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const P = C.Plugins || {};
  document.documentElement.classList.add('native-app');
  try { if (P.StatusBar) { P.StatusBar.setOverlaysWebView({ overlay: true }); P.StatusBar.hide(); } } catch (e) {}
  try { if (P.KeepAwake) P.KeepAwake.keepAwake(); } catch (e) {}
  // the Android back button opens or closes the game menu instead of quitting
  try {
    if (P.App) P.App.addListener('backButton', () => {
      try {
        if (G.dialog && typeof closeDialog === 'function') return closeDialog();
        if (G.menuOpen && typeof closeMenu === 'function') return closeMenu();
        if (typeof openMenu === 'function' && G.state && G.state !== 'title') return openMenu();
      } catch (e) {}
    });
    // pause when the app goes to the background
    if (P.App) P.App.addListener('appStateChange', (s) => { try { if (!s.isActive && G.state === 'explore' && typeof openMenu === 'function' && !G.menuOpen) openMenu(); } catch (e) {} });
  } catch (e) {}
})();
