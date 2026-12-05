/*
 * Similar Products:
 *  1) products in the SAME sub-category as the clicked product come first
 *  2) then the other products fill the rest of the list
 * Each group keeps the order the category page shows them.
 *
 * Sub-category comes from the product's sub_category field. If that is empty,
 * it is worked out from the product name using the same rules as the admin.
 *
 * Usage:
 *   var list = getSimilarProducts(clickedProduct, allProducts, 12);
 *   renderCards(list);   // your existing card renderer
 */
(function (global) {
  var HOUSEHOLD_SUBS = [
    { id: 'laundry',      re: /LAUNDRY|DETERGENT(?! DEODORIZER)/i },
    { id: 'fabric',       re: /FABRIC|SENSATION SPRAY/i },
    { id: 'dish',         re: /DISH ?WASH/i },
    { id: 'floor',        re: /FLOOR CLEANER/i },
    { id: 'glass',        re: /GLASS CLEANER|GLOSS DAILY|SURFACE/i },
    { id: 'disinfectant', re: /DISINFECTANT/i },
    { id: 'toilet',       re: /TOILET/i },
    { id: 'air',          re: /AIR (FRESHENER|GEL)/i },
    { id: 'handsoap',     re: /HAND SOAP/i },
    { id: 'shower',       re: /SHOWER|CLEANSING/i }
  ];

  function subOf(p) {
    if (p.sub_category) return p.sub_category;
    var name = String(p.name || '');
    for (var i = 0; i < HOUSEHOLD_SUBS.length; i++) {
      if (HOUSEHOLD_SUBS[i].re.test(name)) return HOUSEHOLD_SUBS[i].id;
    }
    return null;
  }

  global.getSimilarProducts = function (current, allProducts, count) {
    count = count || 12;
    var sub = subOf(current);
    var pool = (allProducts || []).filter(function (p) {
      return p && p.id !== current.id && p.active !== false && !p.deleted_at;
    });
    var same = [], others = [];
    pool.forEach(function (p) {
      if (sub && subOf(p) === sub) same.push(p);
      else others.push(p);
    });
    return same.concat(others).slice(0, count);
  };
})(window);
