/*
 * Product grid loader: shows skeleton cards, preloads ALL product images,
 * then renders the real cards in one go (so nothing pops in while scrolling).
 *
 * Usage:
 *   loadProductGrid({
 *     container: document.getElementById('productGrid'),
 *     products: [...],                 // array from Supabase
 *     renderCard: (p) => '<div>...</div>', // returns the card HTML string
 *     skeletonCount: 12                // optional
 *   });
 */
(function (global) {
  var IMG_TIMEOUT_MS = 8000; // don't wait forever for a slow/broken image

  function skeletonHtml(n) {
    var html = '';
    for (var i = 0; i < n; i++) {
      html += '<div class="pg-skeleton"><div class="pg-sk-img"></div>' +
              '<div class="pg-sk-line"></div><div class="pg-sk-line short"></div></div>';
    }
    return html;
  }

  function preloadImage(url) {
    return new Promise(function (resolve) {
      if (!url) return resolve();
      var img = new Image();
      var done = false;
      var finish = function () { if (!done) { done = true; resolve(); } };
      img.onload = img.onerror = finish;
      setTimeout(finish, IMG_TIMEOUT_MS);
      img.src = url;
      if (img.complete) finish();
    });
  }

  function preloadAll(urls) {
    return Promise.all(urls.map(preloadImage));
  }

  global.loadProductGrid = function (opts) {
    var box = opts.container;
    var products = opts.products || [];
    var renderCard = opts.renderCard;
    var token = (box._loadToken = (box._loadToken || 0) + 1); // ignore stale runs

    box.classList.add('is-loading');
    box.innerHTML = skeletonHtml(opts.skeletonCount || 12);

    var urls = products.map(function (p) { return p.image_url; }).filter(Boolean);

    return preloadAll(urls).then(function () {
      if (token !== box._loadToken) return; // a newer load started
      box.innerHTML = products.map(renderCard).join('');
      box.classList.remove('is-loading');
      box.classList.add('is-ready');
    });
  };
})(window);
