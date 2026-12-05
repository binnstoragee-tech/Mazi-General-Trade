/* MAZI cookie consent. Necessary cookies always on. Other categories only load after the shopper agrees.
   Scripts that need consent are written as:  <script type="text/plain" data-consent="marketing" src="..."></script>
   API: window.MaziConsent.allows('marketing'), window.MaziConsent.open(), window.MaziConsent.details() (opens straight on "View all details"), window.MaziConsent.reset() */
(function () {
  var KEY = 'mazi_cookie_consent', VERSION = 1;
  var CATS = [
    { id: 'preferences', name: 'Preferences', desc: 'Remembers your choices such as theme, currency and delivery preference.' },
    { id: 'statistics', name: 'Statistics', desc: 'Helps us understand how the store is used so we can improve it.' },
    { id: 'marketing', name: 'Marketing', desc: 'Lets us show relevant ads and measure them (Meta Pixel).' }
  ];

  /* Everything the store saves in your browser, shown in "View all details".
     type: Cookie | Local storage | Session storage.  Keep this list in sync with what the code really writes. */
  var DETAILS = {
    necessary: [
      { name: 'mazi_session', type: 'Local storage', by: 'MAZI', desc: 'Keeps you logged in on this device.', life: 'Until you log out' },
      { name: 'sb-*-auth-token', type: 'Local storage', by: 'Supabase', desc: 'Secure login token from our sign-in provider.', life: 'Until you log out' },
      { name: 'mazi_accounts', type: 'Local storage', by: 'MAZI', desc: 'Remembers the accounts you signed in with so you can switch between them.', life: 'Until you remove them' },
      { name: 'mazi_active_shop', type: 'Local storage', by: 'MAZI', desc: 'Remembers which shop account you are ordering for at checkout.', life: 'Until cleared' },
      { name: 'mazi_cart_*', type: 'Local storage', by: 'MAZI', desc: 'Your shopping cart, kept per account (or as guest).', life: 'Until cleared' },
      { name: 'mazi_orders_*', type: 'Local storage', by: 'MAZI', desc: 'Your orders shown on this device.', life: 'Until cleared' },
      { name: 'mazi_return_to_checkout', type: 'Session storage', by: 'MAZI', desc: 'Brings you back to checkout after you log in.', life: 'Until you close the tab' },
      { name: 'mazi_auth_cooldown_until, mazi_reset_cooldown_until', type: 'Local storage', by: 'MAZI', desc: 'Short wait timer that stops spam on sign-in and password reset emails.', life: 'Until the timer ends' },
      { name: 'mazi_cookie_consent', type: 'Local storage', by: 'MAZI', desc: 'Remembers your cookie choices.', life: 'Until you change it' }
    ],
    preferences: [
      { name: 'mazi_theme', type: 'Local storage', by: 'MAZI', desc: 'Remembers light or dark mode.', life: 'Until cleared' },
      { name: 'mazi_currency', type: 'Local storage', by: 'MAZI', desc: 'Remembers your currency (MVR or USD).', life: 'Until cleared' },
      { name: 'mazi_notif_pref', type: 'Local storage', by: 'MAZI', desc: 'Remembers your notification choice.', life: 'Until cleared' },
      { name: 'mazi_recent_searches*', type: 'Local storage', by: 'MAZI', desc: 'Your recent searches in the store search bar.', life: 'Until you clear them' },
      { name: 'mazi_install_banner_dismissed_until', type: 'Local storage', by: 'MAZI', desc: 'Hides the "install app" banner after you dismiss it.', life: '7 days' },
      { name: 'mazi_splash_shown', type: 'Session storage', by: 'MAZI', desc: 'Shows the loading screen only once per visit.', life: 'Until you close the tab' }
    ],
    statistics: [],
    marketing: [
      { name: '_fbp', type: 'Cookie', by: 'Meta Pixel', desc: 'Identifies your browser so Meta can measure how our ads perform.', life: 'Up to 3 months' },
      { name: '_fbc', type: 'Cookie', by: 'Meta Pixel', desc: 'Remembers the ad click that brought you to the store.', life: 'Up to 3 months' },
      { name: 'fr', type: 'Cookie', by: 'Meta (facebook.com)', desc: 'Used by Meta to deliver and measure relevant ads.', life: 'Up to 3 months' }
    ]
  };
  var NECESSARY_DESC = 'Needed for login, cart and checkout. Always on.';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function itemsHtml(list, emptyText) {
    if (!list.length) return '<p class="cc-empty">' + emptyText + '</p>';
    return '<ul class="cc-items">' + list.map(function (i) {
      return '<li class="cc-item"><div class="cc-item-top"><code>' + esc(i.name) + '</code><span class="cc-tag">' + esc(i.type) + '</span></div>' +
        '<p>' + esc(i.desc) + '</p><div class="cc-meta"><span>' + esc(i.by) + '</span><span>' + esc(i.life) + '</span></div></li>';
    }).join('') + '</ul>';
  }
  function groupHtml(id, name, desc, toggle, list, emptyText) {
    var count = list.length ? list.length + (list.length === 1 ? ' item' : ' items') : 'None in use';
    return '<section class="cc-group">' +
      '<div class="cc-group-head"><span>' + name + '<small>' + desc + '</small></span>' + toggle + '</div>' +
      '<details class="cc-more"><summary>' + count + '</summary>' + itemsHtml(list, emptyText) + '</details>' +
      '</section>';
  }
  function switchHtml(cat) {
    return '<span class="cc-switch"><input type="checkbox" data-cat="' + cat + '" aria-label="' + cat + '"><span></span></span>';
  }

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      return v && v.version === VERSION ? v : null;
    } catch (e) { return null; }
  }
  function write(choices) {
    var v = { version: VERSION, at: Date.now(), choices: choices };
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
    return v;
  }
  function allows(cat) {
    if (cat === 'necessary') return true;
    var v = read();
    return !!(v && v.choices && v.choices[cat]);
  }

  /* Turn blocked <script type="text/plain" data-consent="..."> into real scripts for allowed categories. */
  function activate() {
    var blocked = document.querySelectorAll('script[type="text/plain"][data-consent]');
    Array.prototype.forEach.call(blocked, function (old) {
      if (!allows(old.getAttribute('data-consent'))) return;
      var s = document.createElement('script');
      Array.prototype.forEach.call(old.attributes, function (a) {
        if (a.name !== 'type' && a.name !== 'data-consent') s.setAttribute(a.name, a.value);
      });
      s.text = old.text;
      old.parentNode.replaceChild(s, old);
    });
  }

  var banner = null;
  function build() {
    if (banner) return banner;
    var css = document.querySelector('link[href$="cookie-consent.css"]');
    if (!css) { css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'cookie-consent.css'; document.head.appendChild(css); }
    banner = document.createElement('div');
    banner.className = 'cc-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Cookie consent');
    var rows = CATS.map(function (c) {
      return '<label class="cc-row"><span>' + c.name + '<small>' + c.desc + '</small></span>' +
        '<span class="cc-switch"><input type="checkbox" data-cat="' + c.id + '"><span></span></span></label>';
    }).join('');
    var groups = groupHtml('necessary', 'Necessary', NECESSARY_DESC,
        '<span class="cc-switch"><input type="checkbox" checked disabled aria-label="Necessary, always on"><span></span></span>',
        DETAILS.necessary, '') +
      CATS.map(function (c) {
        return groupHtml(c.id, c.name, c.desc, switchHtml(c.id), DETAILS[c.id],
          'Nothing in this category is in use right now. If we add something, it will only run after you allow it.');
      }).join('');
    banner.innerHTML =
      '<div class="cc-view cc-view-main">' +
        '<h2>We use cookies</h2>' +
        '<p>We use cookies to keep the store working and, with your permission, to remember your settings and measure ads. ' +
        'You can change this anytime from the cookie link in the footer.</p>' +
        '<button type="button" class="cc-link" data-act="details">View all details</button>' +
        '<div class="cc-row"><span>Necessary<small>' + NECESSARY_DESC + '</small></span>' +
        '<span class="cc-switch"><input type="checkbox" checked disabled><span></span></span></div>' +
        '<div class="cc-detail">' + rows + '</div>' +
      '</div>' +
      '<div class="cc-view cc-view-full">' +
        '<button type="button" class="cc-back" data-act="back"><span aria-hidden="true">&larr;</span> Back</button>' +
        '<h2>Cookie details</h2>' +
        '<p>This is everything the store saves in your browser, grouped by purpose. Tap a group to see each item. ' +
        'Read more in our <a href="privacy.html">Privacy Policy</a>.</p>' +
        groups +
      '</div>' +
      '<div class="cc-actions">' +
        '<button type="button" class="cc-btn" data-act="deny">Deny</button>' +
        '<button type="button" class="cc-btn" data-act="selection">Allow selection</button>' +
        '<button type="button" class="cc-btn cc-primary" data-act="all">Allow all</button>' +
      '</div>';
    document.body.appendChild(banner);
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'details') { setDetails(true); return; }
      if (act === 'back') { setDetails(false); return; }
      var inDetails = banner.classList.contains('cc-details');
      if (act === 'selection' && !inDetails && !banner.classList.contains('cc-open')) { banner.classList.add('cc-open'); b.textContent = 'Save choices'; return; }
      var choices = {};
      CATS.forEach(function (c) {
        var box = banner.querySelector('input[data-cat="' + c.id + '"]');
        choices[c.id] = act === 'all' ? true : act === 'deny' ? false : !!(box && box.checked);
      });
      done(choices);
    });
    /* The two toggle sets (short view and full details) stay in sync */
    banner.addEventListener('change', function (e) {
      var cat = e.target && e.target.getAttribute && e.target.getAttribute('data-cat');
      if (!cat) return;
      Array.prototype.forEach.call(banner.querySelectorAll('input[data-cat="' + cat + '"]'), function (x) { x.checked = e.target.checked; });
    });
    banner.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && banner.classList.contains('cc-details')) setDetails(false);
    });
    return banner;
  }
  function setDetails(on) {
    if (!banner) return;
    banner.classList.toggle('cc-details', !!on);
    var sel = banner.querySelector('[data-act="selection"]');
    if (sel) sel.textContent = on ? 'Save choices' : (banner.classList.contains('cc-open') ? 'Save choices' : 'Allow selection');
    banner.scrollTop = 0;
    var f = banner.querySelector(on ? '[data-act="back"]' : '[data-act="details"]');
    if (f) f.focus();
  }
  function show() {
    build();
    banner.classList.remove('cc-open');
    banner.classList.remove('cc-details');
    var v = read();
    CATS.forEach(function (c) {
      Array.prototype.forEach.call(banner.querySelectorAll('input[data-cat="' + c.id + '"]'), function (box) {
        box.checked = !!(v && v.choices && v.choices[c.id]);
      });
    });
    Array.prototype.forEach.call(banner.querySelectorAll('details.cc-more'), function (d) { d.open = false; });
    var sel = banner.querySelector('[data-act="selection"]');
    if (sel) sel.textContent = 'Allow selection';
    banner.style.display = '';
    requestAnimationFrame(function () { banner.classList.add('cc-show'); });
  }
  function done(choices) {
    write(choices);
    /* If the Meta Pixel is already running on this page and marketing is now refused, stop it sending data */
    if (!choices.marketing && window.fbq) { try { window.fbq('consent', 'revoke'); } catch (e) {} }
    if (banner) { banner.classList.remove('cc-show'); setTimeout(function () { banner.style.display = 'none'; }, 350); }
    activate();
    window.dispatchEvent(new CustomEvent('mazi:consent', { detail: choices }));
  }

  window.MaziConsent = {
    allows: allows,
    open: show,
    details: function () { show(); setDetails(true); },
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} show(); }
  };

  activate();
  if (!read()) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
    else show();
  }
})();
