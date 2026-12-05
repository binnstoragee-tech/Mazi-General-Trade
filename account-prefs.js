/* MAZI store — account preferences (Theme + Currency) that follow the ACCOUNT, live.
   - Saved on the shopper's profile row (profiles.theme / profiles.currency, see supabase/64_profiles_theme_currency.sql)
   - Pulled when they sign in / open the site, and kept live through Supabase realtime, so changing it on the
     phone changes the laptop right away (and the other way round).
   - Guests (not signed in) are never synced. Loaded after api.js. */
(function () {
  'use strict';
  var unsub = null, subFor = '';

  function sess() { try { return JSON.parse(localStorage.getItem('mazi_session') || 'null'); } catch (e) { return null; } }
  function loggedIn() { var s = sess(); return !!(s && (s.user || s.email || s.id || Object.keys(s).length)); }
  function acct() {   /* same scheme as script.js accountId() */
    var s = sess(); if (!s) return 'guest';
    return String(s.mobile || s.email || '').toLowerCase() || 'guest';
  }
  function curKey() { var a = acct(); return a === 'guest' ? 'mazi_currency' : 'mazi_currency:' + a; }
  function localCur() { try { return localStorage.getItem(curKey()) === 'USD' ? 'USD' : 'MVR'; } catch (e) { return 'MVR'; } }
  function localTheme() { return window.MaziTheme ? MaziTheme.mode() : 'light'; }
  function api() { return window.MaziAPI && MaziAPI.getProfile && MaziAPI.updateProfile ? window.MaziAPI : null; }
  function noop() {}

  function push(patch) {
    if (!loggedIn() || !api()) return;
    try { MaziAPI.updateProfile(patch).catch(noop); } catch (e) {}
  }

  /* Take what the account says (profile row) — or, if the account has nothing saved yet, save what this device has. */
  function apply(p) {
    if (!p || !loggedIn()) return;
    var up = {};
    if (p.theme === 'light' || p.theme === 'dark' || p.theme === 'system') {
      if (p.theme !== localTheme() && window.MaziTheme && MaziTheme.adopt) MaziTheme.adopt(p.theme);
    } else if (p.theme === null || p.theme === undefined) { if ('theme' in p) up.theme = localTheme(); }
    if (p.currency === 'MVR' || p.currency === 'USD') {
      if (p.currency !== localCur()) {
        try { localStorage.setItem(curKey(), p.currency); } catch (e) {}
        window.dispatchEvent(new Event('mazi:currency'));
      }
    } else if (p.currency === null || p.currency === undefined) { if ('currency' in p) up.currency = localCur(); }
    if (up.theme || up.currency) push(up);
  }

  function listen() {
    var a = acct();
    if (unsub && subFor === a) return;
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    if (!api() || !MaziAPI.subscribeMyProfile) return;
    subFor = a;
    unsub = MaziAPI.subscribeMyProfile(function (payload) { apply(payload && payload.new); });
  }

  function sync() {
    if (!loggedIn() || !api()) return;
    MaziAPI.getProfile().then(apply).catch(noop);
    listen();
  }
  function stop() { if (unsub) { try { unsub(); } catch (e) {} } unsub = null; subFor = ''; }

  window.MaziPrefs = {
    sync: sync, stop: stop,
    pushTheme: function (m) { if (m === 'light' || m === 'dark' || m === 'system') push({ theme: m }); },
    pushCurrency: function (c) { if (c === 'MVR' || c === 'USD') push({ currency: c }); }
  };

  sync();
  /* Safety net: if the live connection slept (phone locked, tab in background), catch up when the tab is visible again. */
  document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
  window.addEventListener('online', sync);
})();
