/* ============================================
   MAZI GENERAL TRADE — store logic
============================================ */

/* ---------- Supabase ----------
   The one and only Supabase client lives in api.js (window.MaziAPI.client).
   A second client used to be created here too, but nothing used it and it
   made Supabase warn about "Multiple GoTrueClient instances" (two clients
   fighting over the same login session). */

// Collapses bursts of resize events (window drag-resize, mobile keyboard
// open/close, orientation change) down to one call per animation frame
// instead of running the handler dozens of times a second — this is what
// was making layout math (thumb/carousel/nav positioning) feel janky on
// lower-end phones.
function rafDebounce(fn){
  let scheduled = false;
  return function (...args){
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(()=>{
      scheduled = false;
      fn.apply(this, args);
    });
  };
}

/* ---------- Category data ---------- */
const CATEGORIES = [
  { id: 'dairy',        name: 'Dairy' },
  { id: 'tea',          name: 'Tea' },
  { id: 'coffee',       name: 'Coffee & Instants' },
  { id: 'beverages',    name: 'Beverages' },
  { id: 'dried-fruits', name: 'Dates & Dried Fruits' },
  { id: 'grains',       name: 'Grains, Cereals & Spreads' },
  { id: 'confectionary',name: 'Confectionary & Snacks' },
  { id: 'canned',       name: 'Canned Foods' },
  { id: 'cooking',      name: 'Cooking & Baking' },
  { id: 'personal-care',name: 'Personal Care' },
  { id: 'sauces',       name: 'Sauces & Oils' },
  { id: 'household',    name: 'Household & Cleaning' },
];

// ids that ship with the site; any other category was added by staff in /admin and opens automatically
const BASE_CAT_IDS = CATEGORIES.map(c => c.id);

/* ---------- CART MAINTENANCE SWITCH ----------
   true  = Add to Cart, quantity "+", Checkout and placing orders are all paused
           (customers see a "under maintenance" notice).
   false = everything works normally again.
   Keep this the same value in script.js and checkout.js. */
const CART_MAINTENANCE = false;

/* ---------- Product data ---------- */
const PRODUCTS = [
  /* Daiwa, Sanzoft, Carefor, R-Fresh, Pinto, Clearex, Zleep Easy, Zensi. id = backend code, name = backend name.
     Prices = retail selling price (MVR, per carton) from "products for MGT.xlsx" > PACKING LIST >
     "Selling case" column — kept in sync with public.products in Supabase (see supabase/02_seed.sql
     and supabase/35_sync_prices_from_packing_list.sql). This used to be wrongly set to the CIF import
     cost (invoice MD2026-001 unit price x 15.42 MVR/USD) instead of the selling price — fixed.
     This array is only a first-paint placeholder; it's overwritten by the live Supabase data right
     after load (see the sync block further down), so it mainly avoids a price flash on first render.
     Photos: all in img/household&cleaning/ (new ones named <product code>.png, from the supplier packing list).
     KEEP THIS LIST IDENTICAL in script.js and checkout.js. */
  { id:'104DW40405', name:'DAIWA FLOOR CLEANER 3800 ML.-AQUA BLUE , (1 X 4) CTN', cat:'household', icon:'🧹', pack:'Carton', unit:'1 x 4', price:590, stock:'in', img:'img/household&cleaning/104DW40405.webp' },
  { id:'104DW10107', name:'DAIWA FLOOR CLEANER 3800 ML.-FLORAL MIST SCENT , (1 X 4) CTN', cat:'household', icon:'🧹', pack:'Carton', unit:'1 x 4', price:590, stock:'in', img:'img/household&cleaning/104DW10107.webp' },
  { id:'104DW20205', name:'DAIWA FLOOR CLEANER 3800 ML.-LAVENDER SCENT , (1 X 4) CTN', cat:'household', icon:'🧹', pack:'Carton', unit:'1 x 4', price:590, stock:'in', img:'img/household&cleaning/104DW20205.webp' },
  { id:'104DW30305', name:'DAIWA FLOOR CLEANER 3800 ML.-LEMON SCENT , (1 X 4) CTN', cat:'household', icon:'🧹', pack:'Carton', unit:'1 x 4', price:590, stock:'in', img:'img/household&cleaning/104DW30305.webp' },
  { id:'001SZ10108', name:'SANZOFT FABRIC SOFTENER 3800 ML.-LOVELY PINK (1 X 4) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 4', price:500, stock:'in', img:'img/household&cleaning/001SZ10108.webp' },
  { id:'001SZ30307', name:'SANZOFT FABRIC SOFTENER 3800 ML.-SENSE OF VIOLET (1 X 4) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 4', price:500, stock:'in', img:'img/household&cleaning/001SZ30307.webp' },
  { id:'001SZ20208', name:'SANZOFT FABRIC SOFTENER 3800 ML.-SOFTLY TOUCH (1 X 4) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 4', price:500, stock:'in', img:'img/household&cleaning/001SZ20208.webp' },
  { id:'006SZSB020201N', name:'SANZOFT LAUNDRY LIQUID DETERGENT 5000 ML.-MYSTICAL PERFUME (1 X 4) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 4', price:950, stock:'in', img:'img/household&cleaning/006SZSB020201N.webp' },
  { id:'006SZ000204N', name:'SANZOFT LAUNDRY LIQUID DETERGENT 5000 ML.-PINK ROSE SCENT (1 X 4) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 4', price:950, stock:'in', img:'img/household&cleaning/006SZ000204N.webp' },
  { id:'006SZ000305', name:'SANZOFT LAUNDRY LIQUID DETERGENT 5000 ML.-VIOLET SCENT (1 X 4) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 4', price:950, stock:'in', img:'img/household&cleaning/006SZ000305.webp' },
  { id:'606SZ000401', name:'SANZOFT SENSATION SPRAY 270 ML. - BLUE, (1 X 12) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 12', price:1080, stock:'low', img:'img/household&cleaning/606SZ000401.webp' },
  { id:'606SZ000501', name:'SANZOFT SENSATION SPRAY 270 ML. - PINK (1 X 12) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 12', price:1080, stock:'low', img:'img/household&cleaning/606SZ000501.webp' },
  { id:'606SZ000301', name:'SANZOFT SENSATION SPRAY 270 ML. - VIOLET, (1 X 12) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 12', price:1080, stock:'low', img:'img/household&cleaning/606SZ000301.webp' },
  { id:'607CF01001', name:'CAREFOR AIR FRESHENER GEL 180 GRAM.- AGARWOOD, (1 X 24) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 24', price:1180, stock:'in', img:'img/household&cleaning/607CF01001.webp' },
  { id:'607CF02001', name:'CAREFOR AIR FRESHENER GEL 180 GRAM.- COFFEE, (1 X 24) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 24', price:1180, stock:'in', img:'img/household&cleaning/607CF02001.webp' },
  { id:'607CF04001', name:'CAREFOR AIR FRESHENER GEL 180 GRAM.- LEMON GRASS, (1 X 24) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 24', price:1180, stock:'in', img:'img/household&cleaning/607CF04001.webp' },
  { id:'607CF03001', name:'CAREFOR AIR FRESHENER GEL 180 GRAM.- ROSE, (1 X 24) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 24', price:1180, stock:'in', img:'img/household&cleaning/607CF03001.webp' },
  { id:'607RF01001', name:'R-FRESH AIR FRESHENER GEL 180 GRAM.-JASMINE, (1 X 24) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 24', price:1180, stock:'in', img:'img/household&cleaning/607RF01001.webp' },
  { id:'607RF02001', name:'R-FRESH AIR FRESHENER GEL 180 GRAM.-LAVENDER, (1 X 24) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 24', price:1180, stock:'in', img:'img/household&cleaning/607RF02001.webp' },
  { id:'607RF04001', name:'R-FRESH AIR FRESHENER GEL 180 GRAM.-LEMON, (1 X 24) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 24', price:1180, stock:'in', img:'img/household&cleaning/607RF04001.webp' },
  { id:'607RF05001', name:'R-FRESH AIR FRESHENER GEL 180 GRAM.-LILY, (1 X 24) CTN', cat:'household', icon:'🌸', pack:'Carton', unit:'1 x 24', price:1180, stock:'in', img:'img/household&cleaning/607RF05001.webp' },
  { id:'101DW00008', name:'DAIWA DISH WASHING LIQUID 800 ML. - HYGIENE , (1 X 12) CTN', cat:'household', icon:'🧴', pack:'Carton', unit:'1 x 12', price:0, stock:'out', img:'img/household&cleaning/101DW00008.webp' },
  { id:'101DW10304', name:'DAIWA DISH WASHING LIQUID 800 ML. - LEMON , (1 X 12) CTN', cat:'household', icon:'🧴', pack:'Carton', unit:'1 x 12', price:0, stock:'out', img:'img/household&cleaning/101DW10304.webp' },
  { id:'101DW000501', name:'DAIWA DISH WASHING LIQUID 800 ML. - MINT , (1 X 12) CTN', cat:'household', icon:'🧴', pack:'Carton', unit:'1 x 12', price:0, stock:'out', img:'img/household&cleaning/101DW000501.webp' },
  { id:'107DW10102', name:'DAIWA DISINFECTANT DEODORIZER 500 ML. , (1 X 12) CTN', cat:'household', icon:'🧴', pack:'Carton', unit:'1 x 12', price:0, stock:'out', img:'img/household&cleaning/107DW10102.webp' },
  { id:'104DW40402', name:'DAIWA FLOOR CLEANER 900 ML. - AQUA BLUE , (1 X 10) CTN', cat:'household', icon:'🧹', pack:'Carton', unit:'1 x 10', price:450, stock:'in', img:'img/household&cleaning/104DW40402.webp' },
  { id:'104DW10105', name:'DAIWA FLOOR CLEANER 900 ML. - FLORAL MIST , (1 X 10) CTN', cat:'household', icon:'🧹', pack:'Carton', unit:'1 x 10', price:450, stock:'in', img:'img/household&cleaning/104DW10105.webp' },
  { id:'104DW20202', name:'DAIWA FLOOR CLEANER 900 ML. - LAVENDER , (1 X 10) CTN', cat:'household', icon:'🧹', pack:'Carton', unit:'1 x 10', price:450, stock:'in', img:'img/household&cleaning/104DW20202.webp' },
  { id:'104DW30302', name:'DAIWA FLOOR CLEANER 900 ML. - LEMON , (1 X 10) CTN', cat:'household', icon:'🧹', pack:'Carton', unit:'1 x 10', price:450, stock:'in', img:'img/household&cleaning/104DW30302.webp' },
  { id:'102DW10003', name:'DAIWA GLASS CLEANER 600 ML. , (1 X 12) CTN', cat:'household', icon:'🪟', pack:'Carton', unit:'1 x 12', price:380, stock:'in', img:'img/household&cleaning/102DW10003.webp' },
  { id:'103DW10101', name:'DAIWA GLOSS DAILY CLEANER 500 ML. , (1 X 12) CTN', cat:'household', icon:'✨', pack:'Carton', unit:'1 x 12', price:380, stock:'in', img:'img/household&cleaning/103DW10101.webp' },
  { id:'501DW00103', name:'DAIWA LIQUID HAND SOAP 500 ML. - FRAGRANCE RICE , (1 X 12) CTN', cat:'household', icon:'🧼', pack:'Carton', unit:'1 x 12', price:400, stock:'in', img:'img/household&cleaning/501DW00103.webp' },
  { id:'501DW50501', name:'DAIWA LIQUID HAND SOAP 500 ML. - FRUITY , (1 X 12) CTN', cat:'household', icon:'🧼', pack:'Carton', unit:'1 x 12', price:400, stock:'in', img:'img/household&cleaning/501DW50501.webp' },
  { id:'501DW40401', name:'DAIWA LIQUID HAND SOAP 500 ML. - GENTLE SCENT , (1 X 12) CTN', cat:'household', icon:'🧼', pack:'Carton', unit:'1 x 12', price:400, stock:'in', img:'img/household&cleaning/501DW40401.webp' },
  { id:'501DW20201', name:'DAIWA LIQUID HAND SOAP 500 ML. - LAVENDER , (1 X 12) CTN', cat:'household', icon:'🧼', pack:'Carton', unit:'1 x 12', price:400, stock:'in', img:'img/household&cleaning/501DW20201.webp' },
  { id:'501DW30301', name:'DAIWA LIQUID HAND SOAP 500 ML. - MELON , (1 X 12) CTN', cat:'household', icon:'🧼', pack:'Carton', unit:'1 x 12', price:400, stock:'in', img:'img/household&cleaning/501DW30301.webp' },
  { id:'006SZSB080802', name:'SANZOFT LAUNDRY LIQUID DETERGENT 2000 ML.-MYSTICAL PERFUME (1 X 6) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 6', price:650, stock:'in', img:'img/household&cleaning/006SZSB080802.webp' },
  { id:'006SZ000202', name:'SANZOFT LAUNDRY LIQUID DETERGENT 2000 ML.-PINK ROSE SCENT (1 X 6) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 6', price:650, stock:'in', img:'img/household&cleaning/006SZ000202.webp' },
  { id:'006SZ000302', name:'SANZOFT LAUNDRY LIQUID DETERGENT 2000 ML.-VIOLET SCENT (1 X 6) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 6', price:650, stock:'in', img:'img/household&cleaning/006SZ000302.webp' },
  { id:'006SZ080801N', name:'SANZOFT LAUNDRY LIQUID DETERGENT 3500 ML.-MYSTICAL PERFUME (1 X 4) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 4', price:575, stock:'in', img:'img/household&cleaning/006SZ080801N.webp' },
  { id:'006SZ000201N', name:'SANZOFT LAUNDRY LIQUID DETERGENT 3500 ML.-PINK ROSE SCENT (1 X 4) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 4', price:575, stock:'in', img:'img/household&cleaning/006SZ000201N.webp' },
  { id:'006SZ000301N', name:'SANZOFT LAUNDRY LIQUID DETERGENT 3500 ML.-VIOLET SCENT (1 X 4) CTN', cat:'household', icon:'🧺', pack:'Carton', unit:'1 x 4', price:575, stock:'in', img:'img/household&cleaning/006SZ000301N.webp' },

  /* Pinto Click — pack ratio (pcs per carton) not given in the invoice, unit left blank until confirmed. */
  { id:'101PTCL101001', name:'PINTO CLICK DISH WASHING LIQUID 750 ML. - LEMON', cat:'household', icon:'🧴', pack:'Carton', unit:'', price:299, stock:'in', img:'img/household&cleaning/101PTCL101001.webp' },
  { id:'101PTCLK40101', name:'PINTO CLICK DISH WASHING LIQUID 750 ML. - KIWI', cat:'household', icon:'🧴', pack:'Carton', unit:'', price:299, stock:'in', img:'img/household&cleaning/101PTCLK40101.webp' },
  { id:'101PTCLP20101', name:'PINTO CLICK DISH WASHING LIQUID 750 ML. - PURE&CARE', cat:'household', icon:'🧴', pack:'Carton', unit:'', price:299, stock:'in', img:'img/household&cleaning/101PTCLP20101.webp' },
  { id:'101PTCLP30101', name:'PINTO CLICK DISH WASHING LIQUID 750 ML. - POMELO&PASSION FRUIT', cat:'household', icon:'🧴', pack:'Carton', unit:'', price:299, stock:'in', img:'img/household&cleaning/101PTCLP30101.webp' },
  { id:'101PTLE010101', name:'PINTO CLICK DISH WASHING LIQUID 800 ML. - LEMON', cat:'household', icon:'🧴', pack:'Carton', unit:'', price:500, stock:'in', img:'img/household&cleaning/101PTLE010101.webp' },
  { id:'101PTMA050501', name:'PINTO CLICK DISH WASHING LIQUID 800 ML. - MANGO', cat:'household', icon:'🧴', pack:'Carton', unit:'', price:500, stock:'in', img:'img/household&cleaning/101PTMA050501.webp' },
  { id:'101PTBI010101', name:'PINTO CLICK DISH WASHING LIQUID 800 ML. - BIO', cat:'household', icon:'🧴', pack:'Carton', unit:'', price:500, stock:'in', img:'img/household&cleaning/101PTBI010101.webp' },
  { id:'101PTLE010102Y2', name:'PINTO DISH WASHING LIQUID 3600 ML. - LEMON (PUMP 1 X 2)', cat:'household', icon:'🧴', pack:'Carton', unit:'1 x 2', price:275, stock:'in', img:'img/household&cleaning/101PTLE010102Y2.webp' },
  { id:'101PTKL000002', name:'PINTO DISH WASHING LIQUID 3600 ML. - KLEAR (PUMP 1 X 2)', cat:'household', icon:'🧴', pack:'Carton', unit:'1 x 2', price:275, stock:'in', img:'img/household&cleaning/101PTKL000002.webp' },

  /* FOC (free-of-charge) samples from supplier — no cost basis, so no retail price set yet.
     Kept out of the shop (price:0, stock:'out') until staff decides a selling price in Supabase.
     Photos now sourced from the MD2026-001 packing list. */
  { id:'501DW30302', name:'DAIWA LIQUID HAND SOAP 3500 ML. - FRAGRANCE RICE , (1 X 4) CTN', cat:'household', icon:'🧼', pack:'Carton', unit:'1 x 4', price:1250, stock:'low', img:'img/household&cleaning/501DW30302.webp' },
  { id:'501DW00101', name:'DAIWA LIQUID HAND SOAP 3500 ML. - FRUITY , (1 X 4) CTN', cat:'household', icon:'🧼', pack:'Carton', unit:'1 x 4', price:1250, stock:'low', img:'img/household&cleaning/501DW00101.webp' },
  { id:'501DW40402', name:'DAIWA LIQUID HAND SOAP 3500 ML. - GENTLE SCENT , (1 X 4) CTN', cat:'household', icon:'🧼', pack:'Carton', unit:'1 x 4', price:1250, stock:'low', img:'img/household&cleaning/501DW40402.webp' },
  { id:'501DW50502', name:'DAIWA LIQUID HAND SOAP 3500 ML. - LAVENDER , (1 X 4) CTN', cat:'household', icon:'🧼', pack:'Carton', unit:'1 x 4', price:1250, stock:'low', img:'img/household&cleaning/501DW50502.webp' },
  { id:'501DW20202', name:'DAIWA LIQUID HAND SOAP 3500 ML. - MELON , (1 X 4) CTN', cat:'household', icon:'🧼', pack:'Carton', unit:'1 x 4', price:1250, stock:'low', img:'img/household&cleaning/501DW20202.webp' },
  { id:'607CR00101', name:'CLEAREX EUCALYPTUS OIL AIR FRESHENER GEL 180G', cat:'household', icon:'🌸', pack:'Carton', unit:'', price:0, stock:'out', img:'img/household&cleaning/607CR00101.webp' },
  { id:'607BN00201', name:'ZLEEP EASY BY BANNE DEEP SLEEP AIR GEL 180 G', cat:'household', icon:'🌸', pack:'Carton', unit:'', price:0, stock:'out', img:'img/household&cleaning/607BN00201.webp' },
  { id:'503ZS00101', name:'ZENSI NATURAL CLEANSING SHOWER 450 ML.', cat:'personal-care', icon:'🚿', pack:'Carton', unit:'', price:0, stock:'out', img:'img/household&cleaning/503ZS00101.webp' },
  { id:'108DW10103', name:'DAIWA DISINFECTANT DEODORIZER 3500 ML. , (1 X 4) CTN', cat:'household', icon:'🧴', pack:'Carton', unit:'1 x 4', price:1350, stock:'in', img:'img/household&cleaning/108DW10103.webp' },
];

/* ---------- Hero slides ---------- */
/* TODO: paste the Viber community invite link here (e.g. https://invite.viber.com/?g=xxxxxxxx) */
const VIBER_COMMUNITY_LINK = 'https://invite.viber.com/?g2=AQBGtxOKbXnWkVcx7ibZCjKE09D1%2Fx83cTr%2FLGp36CDHemLo2lo6euVx9GSjLWNK';

const HERO_SLIDES = [
  { title:'Daiwa Liquid Hand Soap', imgWeb:'img/home/g-desktop.webp' },
  { title:'Pinto Dishwashing Liquid', imgWeb:'img/home/h-desktop.webp' },
  { title:'Carefor Air Freshener Gel', imgWeb:'img/home/i-desktop.webp' },
  { title:'Daiwa Floor Cleaner', imgWeb:'img/home/j-desktop.webp' },
  { title:'Sanzoft Laundry', imgWeb:'img/home/k-desktop.webp' },
  { title:'Daiwa Turbo Toilet Cleaner', imgWeb:'img/home/l-desktop.webp' },
  /* removed for now (old banner images deleted) — paste back to restore:
  { eyebrow:'This Week', title:'Free delivery on orders over MVR 500', desc:"Order today within Male' and get it delivered by tomorrow.", cta:'Start Shopping', icon:'🚚', imgMobile:'img/home/a-phone.jpeg', imgWeb:'img/home/a-desktop.jpeg' },
  { eyebrow:'New Arrivals', title:'New products landing every week', desc:'Join our Viber community to be the first to know when new stock arrives.', cta:'Viber Community', icon:'🆕', imgMobile:'img/home/b-phone.jpeg', imgWeb:'img/home/b-desktop.jpeg' },
  { eyebrow:'App', title:'How to<br>Install?', desc:'Add MAZI to your home screen for one-tap access and a faster, app-like experience.', cta:'View', icon:'📲', imgMobile:'img/home/c-phone.jpeg', imgWeb:'img/home/c-desktop.jpeg', action:'install-guide' },
  { title:'Banner 4', imgWeb:'img/home/d-desktop.jpeg' },
  { title:'Banner 5', imgWeb:'img/home/e-desktop.jpeg' },
  { title:'Banner 6', imgWeb:'img/home/f-desktop.jpeg' },
  */
];

/* ---------- State ---------- */
/* Cart, orders, and recent searches are namespaced per account, so logging
   out hides them and logging back into the same account brings them back. */
function accountId(){
  try{
    const session = JSON.parse(localStorage.getItem('mazi_session') || 'null');
    if (!session) return 'guest';
    // Accounts here are identified by mobile number (see isNewAccount check
    // in the OTP login flow) — email is optional and blank until the person
    // fills it in from Profile. Keying this off email meant every mobile
    // login stayed on the 'guest' bucket, which made the guest cart key and
    // the "logged in" cart key collide and wiped the cart on login.
    const key = (session.mobile || session.email || '').toLowerCase();
    return key || 'guest';
  } catch(e){ return 'guest'; }
}

(function purgeSharedRecentSearches(){
  try{ localStorage.removeItem('mazi_recent_searches'); localStorage.removeItem('mazi_recent_searches_guest'); }catch(e){}
})();

(function migratePerAccountData(){
  // Older versions of the site stored these globally (shared by every
  // account on the device). Move any leftover data into the "guest" bucket
  // once, so nothing is silently lost.
  const migrations = [
    ['mazi_cart', 'mazi_cart_guest'],
    ['mazi_orders', 'mazi_orders_guest'],
  ];
  migrations.forEach(([oldKey, newKey])=>{
    try{
      const old = localStorage.getItem(oldKey);
      if (old !== null){
        if (localStorage.getItem(newKey) === null){
          localStorage.setItem(newKey, old);
        }
        localStorage.removeItem(oldKey);
      }
    } catch(e){}
  });
})();

function recentSearchesKey(){
  return 'mazi_recent_searches_' + accountId();
}
/* Recent searches are private to each account. Logged-in accounts keep theirs
   under their own key; guests (not logged in) only keep them for the current
   tab session, so the next person on the same device never sees them. */
function recentSearchesStore(){
  return accountId() === 'guest' ? sessionStorage : localStorage;
}
function loadRecentSearches(){
  try{ return JSON.parse(recentSearchesStore().getItem(recentSearchesKey()) || '[]'); }
  catch(e){ return []; }
}

function cartKey(){
  return 'mazi_cart_' + accountId();
}
function loadCart(){
  try{
    const saved = JSON.parse(localStorage.getItem(cartKey()) || '{}');
    // Drop anything that is no longer sold (hidden / removed from PRODUCTS) —
    // otherwise a stale id in a returning customer's saved cart breaks the cart view.
    const known = new Set(PRODUCTS.map(p => p.id));
    const cart = {};
    Object.keys(saved).forEach(id => { if (known.has(id)) cart[id] = saved[id]; });
    return cart;
  }
  catch(e){ return {}; }
}

function ordersKey(){
  return 'mazi_orders_' + accountId();
}

let state = {
  category: 'all',
  sub: '',        // sub-filter inside Household & Cleaning ('' = all)
  subOpen: false, // is the Household & Cleaning dropdown expanded
  query: '',
  cart: loadCart(),
  recentSearches: loadRecentSearches(),
  pendingQty: {},
};

/* ---------- Checkout config ---------- */
let GST_RATE = 0.08; // product prices already include GST — this is just the informational breakout (live from Settings)
let MALE_ISLANDS = ["Male'", "Hulhumale'"]; // "Male' area" islands (live from Settings)
let NEW_ARRIVAL_LABEL = 'New Arrival';   // text of the red badge (Super Admin: Settings -> Storefront badge)
let NEW_ARRIVAL_COLOR = '#D92D20';       // badge colour (Super Admin: Settings -> Storefront badge)

/* A product with no price (0) can be shown but never added to the cart / ordered. */
function hasPrice(p){ return !!p && Number(p.price) > 0; }
function newBadgeHtml(p){
  return (p && p.isNew) ? `<span class="new-badge">${NEW_ARRIVAL_LABEL.replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}</span>` : '';
}
function applyNewArrivalStyle(){
  try{ document.documentElement.style.setProperty('--new-badge-bg', NEW_ARRIVAL_COLOR); }catch(e){}
}
let ckMethod = 'pickup'; // 'pickup' | 'delivery' | 'boat'
let ckSlipFile = null;
let ckPickupDayIndex = 0;

/* ============ Helpers ============ */
// Maldivian Rufiyaa is pegged to the US Dollar by the Maldives Monetary
// Authority at MVR 15.42 = USD 1 — this is the standard peg rate used for
// the shop's MVR -> USD display conversion.
let USD_PER_MVR = 1 / 15.42; // live from Settings (MVR per 1 USD)
/* Currency is saved per ACCOUNT ('mazi_currency:<account>'), so two accounts on one device each keep their own
   MVR / USD choice. Guests (not logged in) use the plain 'mazi_currency' key. */
function currencyKey(){
  const id = accountId();
  return id === 'guest' ? 'mazi_currency' : 'mazi_currency:' + id;
}
function getCurrency(){
  try{ return localStorage.getItem(currencyKey()) === 'USD' ? 'USD' : 'MVR'; }
  catch(e){ return 'MVR'; }
}
function setCurrency(cur){
  if (cur !== 'MVR' && cur !== 'USD') return;
  localStorage.setItem(currencyKey(), cur);
  if (window.MaziPrefs) MaziPrefs.pushCurrency(cur); // save on the account (follows it to other devices)
  const session = getSession();
  if (session) setSession({ ...session, currency: cur });
  syncCurrencyToggleUI();
  refreshVisibleCurrency();
}
/* Currency switch with a short loading state (2s) and a success toast.
   Used by the MVR/USD pill (navbar, profile dropdown, mobile menu, product page).
   setCurrency() itself stays instant for restores/other callers. */
let currencySwitching = false;
const CURRENCY_SWITCH_MS = 2000;
const TOAST_SPINNER = '<svg viewBox="0 0 24 24" fill="none" class="toast-spin"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-opacity=".35" stroke-width="3"/><path d="M20 12a8 8 0 0 0-8-8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
function switchCurrencyWithLoading(cur){
  if (cur !== 'MVR' && cur !== 'USD') return;
  if (currencySwitching || cur === getCurrency()) return;
  currencySwitching = true;
  const btns = $$('[data-currency="' + cur + '"]');
  btns.forEach(b => b.classList.add('cur-loading'));
  $$('.currency-toggle, .pv-currency').forEach(t => t.classList.add('is-switching'));

  showToast('Changing currency…', 'Switching prices to ' + cur, 'info');
  const ic = $('#toast .toast-icon');
  if (ic) ic.innerHTML = TOAST_SPINNER;
  clearTimeout(showToast._timer); // keep the loading toast up until we finish

  setTimeout(()=>{
    setCurrency(cur);
    btns.forEach(b => b.classList.remove('cur-loading'));
    $$('.currency-toggle, .pv-currency').forEach(t => t.classList.remove('is-switching'));
    currencySwitching = false;
    showToast('Currency changed', 'Now showing prices in ' + cur, 'success');
  }, CURRENCY_SWITCH_MS);
}
// MVR currency icon markup — replaces the plain "MVR" text everywhere a
// price is shown.
const MVR_ICON = '<img class="cur-icon" src="img/mvr-icon-black.png" alt="MVR">';
// Shop-browsing price display — follows the MVR/USD toggle in the header.
// Returns HTML (not plain text) since MVR amounts now include the icon —
// call sites must use innerHTML, not textContent.
const fmt = n => getCurrency() === 'USD'
  ? '$' + (n * USD_PER_MVR).toFixed(2)
  : MVR_ICON + n.toFixed(2);
// Order price display — orders now lock in whichever currency (MVR or
// USD) the shopper had selected at checkout, via order.currency, so
// order history/receipts stay in that currency regardless of what the
// shop-browsing toggle is set to afterward. Also returns HTML.
function fmtCur(n, cur){
  return (cur === 'USD')
    ? '$' + (n * USD_PER_MVR).toFixed(2)
    : MVR_ICON + n.toFixed(2);
}
// Legacy alias for any call site that hasn't been passed an explicit
// currency — falls back to the live toggle.
const fmtMvr = n => fmtCur(n, getCurrency());
const $ = sel => document.querySelector(sel);
// Escapes user-entered text before it's dropped into an innerHTML template
// (search terms, delivery address/notes, etc.) so someone can't get a
// <script>/<img onerror> payload to execute by typing it into a form field.
function escapeHtml(str){
  return String(str ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

/* Profile page → "Preferred currency": same dropdown look as the Theme row (icon + value + chevron),
   opening a small MVR / USD menu with an icon on each option and a check on the active one.
   Menu lives on <body> so nothing clips it. */
function initProfileCurrencyDropdown(){
  const trg = document.getElementById('pvCurTrigger');
  if (!trg || trg._curDrop) return;
  const chk = '<svg class="th-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const menu = document.createElement('div');
  menu.className = 'theme-menu cur-menu cur-drop'; menu.setAttribute('role','menu'); menu.setAttribute('aria-label','Preferred currency');
  menu.innerHTML =
    '<button type="button" role="menuitemradio" data-currency="MVR"><span class="cur-opt"><span class="cur-opt-ico"><img class="cur-icon" src="img/mvr-icon-black.png" alt=""></span><span>MVR</span></span>'+chk+'</button>'+
    '<button type="button" role="menuitemradio" data-currency="USD"><span class="cur-opt"><span class="cur-opt-ico"><span class="cur-glyph" aria-hidden="true">$</span></span><span>USD</span></span>'+chk+'</button>';
  document.body.appendChild(menu);
  trg._curDrop = menu;
  const place = ()=>{
    const r = trg.getBoundingClientRect(), gap = 8, vw = innerWidth, vh = innerHeight;
    menu.style.left = '0px'; menu.style.top = '0px';
    const w = menu.offsetWidth, h = menu.offsetHeight;
    let x = r.right - w, y = r.bottom + gap;
    if (y + h > vh - gap) y = r.top - h - gap;
    menu.style.left = Math.max(gap, Math.min(x, vw - w - gap)) + 'px';
    menu.style.top = Math.max(gap, Math.min(y, vh - h - gap)) + 'px';
  };
  const open = ()=>{
    if (window.MaziTheme && MaziTheme.close) MaziTheme.close();
    $$('.cur-menu.open').forEach(m => m.classList.remove('open'));
    syncCurrencyToggleUI(); place();
    menu.classList.add('open'); trg.setAttribute('aria-expanded','true');
    const a = menu.querySelector('.active') || menu.querySelector('button'); if (a) a.focus({ preventScroll:true });
  };
  const close = (refocus)=>{
    if (!menu.classList.contains('open')) { trg.setAttribute('aria-expanded','false'); return; }
    menu.classList.remove('open'); trg.setAttribute('aria-expanded','false');
    if (refocus) trg.focus({ preventScroll:true });
  };
  trg.addEventListener('click', e=>{ e.preventDefault(); menu.classList.contains('open') ? close() : open(); });
  menu.addEventListener('click', e=>{
    const b = e.target.closest('[data-currency]'); if (!b) return;
    close(true); switchCurrencyWithLoading(b.dataset.currency);
  });
  document.addEventListener('click', e=>{ if (!menu.contains(e.target) && !trg.contains(e.target)) close(); });
  document.addEventListener('keydown', e=>{
    if (!menu.classList.contains('open')) return;
    if (e.key === 'Escape'){ e.preventDefault(); close(true); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = Array.from(menu.querySelectorAll('button')); let i = items.indexOf(document.activeElement);
    i = e.key === 'ArrowDown' ? (i + 1) % items.length : (i <= 0 ? items.length - 1 : i - 1);
    items[i].focus();
  });
  addEventListener('resize', ()=> close());
  document.addEventListener('scroll', e=>{ if (!menu.contains(e.target)) close(); }, true);
}

/* Profile dropdown → "Currency" row. Hover (or keyboard focus) pops a small MVR / USD menu beside the row,
   same look as the Theme menu; it disappears when the cursor leaves. Menu lives on <body> because the
   dropdown clips its children (overflow:hidden). */
function initProfileCurrencyMenu(){
  const row = document.getElementById('pdCurRow');
  if (!row || row._curMenu) return;
  const chk = '<svg class="th-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const menu = document.createElement('div');
  menu.className = 'theme-menu cur-menu'; menu.setAttribute('role','menu'); menu.setAttribute('aria-label','Currency');
  menu.innerHTML =
    '<button type="button" role="menuitemradio" data-currency="MVR"><span>MVR</span>'+chk+'</button>'+
    '<button type="button" role="menuitemradio" data-currency="USD"><span>USD</span>'+chk+'</button>';
  document.body.appendChild(menu);
  row._curMenu = menu;
  let timer = null;
  const place = ()=>{
    const r = row.getBoundingClientRect(), gap = 8, vw = innerWidth, vh = innerHeight;
    menu.style.left = '0px'; menu.style.top = '0px';
    const w = menu.offsetWidth, h = menu.offsetHeight;
    let x = r.left - w - gap; if (x < gap) x = r.right + gap;
    let y = r.top - 6; y = Math.max(gap, Math.min(y, vh - h - gap));
    menu.style.left = Math.min(x, vw - w - gap) + 'px'; menu.style.top = y + 'px';
  };
  const open = ()=>{ clearTimeout(timer); if (window.MaziTheme && MaziTheme.close) MaziTheme.close(); syncCurrencyToggleUI(); place(); menu.classList.add('open'); row.setAttribute('aria-expanded','true'); };
  const close = ()=>{ clearTimeout(timer); menu.classList.remove('open'); row.setAttribute('aria-expanded','false'); };
  const later = ()=>{ clearTimeout(timer); timer = setTimeout(close, 160); };
  row.addEventListener('mouseenter', open);
  row.addEventListener('mouseleave', later);
  row.addEventListener('focus', open);
  row.addEventListener('click', open);
  menu.addEventListener('mouseenter', ()=> clearTimeout(timer));
  menu.addEventListener('mouseleave', later);
  menu.addEventListener('click', e=>{
    const b = e.target.closest('[data-currency]'); if (!b) return;
    close(); switchCurrencyWithLoading(b.dataset.currency);
  });
  document.addEventListener('keydown', e=>{ if (e.key === 'Escape') close(); });
  document.addEventListener('click', e=>{ if (!menu.contains(e.target) && !row.contains(e.target)) close(); });
  addEventListener('resize', close);
  const dd = document.getElementById('profileDropdown');
  if (dd) new MutationObserver(()=>{ if (!dd.classList.contains('open')) close(); }).observe(dd, {attributes:true, attributeFilter:['class']});
  syncCurrencyToggleUI();
}

function syncCurrencyToggleUI(){
  const cur = getCurrency();
  $$('[data-currency]').forEach(btn=>{
    btn.classList.toggle('active', btn.dataset.currency === cur);
  });
  $$('[data-currency-current]').forEach(el=>{ el.textContent = cur; });
  positionCurrencyThumbs();
}
// Slides the glass thumb behind whichever currency button is active.
// Re-measures on every call so it stays correct across screen sizes
// (mobile hides the icon, which changes the MVR button's width).
function positionCurrencyThumbs(){
  $$('.currency-toggle').forEach(toggle=>{
    const thumb = toggle.querySelector('.currency-toggle-thumb');
    const activeBtn = toggle.querySelector('.currency-toggle-btn.active');
    if (!thumb || !activeBtn) return;
    thumb.style.left = activeBtn.offsetLeft + 'px';
    thumb.style.width = activeBtn.offsetWidth + 'px';
  });
}
window.addEventListener('resize', rafDebounce(positionCurrencyThumbs));
// Re-renders whatever price displays are currently on screen after the
// currency toggle changes. Past orders/receipts are intentionally left
// untouched here — they stay in whichever currency they were placed in
// (order.currency), not the live toggle.
// Currency changed on another device (live from the account) — redraw prices + toggles.
window.addEventListener('mazi:currency', ()=>{ try{ refreshVisibleCurrency(); }catch(e){} });
function refreshVisibleCurrency(){
  syncCurrencyToggleUI(); // the MVR / USD pills + dropdown label follow whichever account is signed in
  renderProducts();
  renderPopularProducts();
  updateCartUI();
  if ($('#productView') && $('#productView').classList.contains('open') && state.currentProductId != null){
    const p = PRODUCTS.find(p=>p.id===state.currentProductId);
    if (p){
      renderProductDetail(p);
      renderSimilarProducts(p);
      renderOtherProducts(p);
    }
  }
}

function saveCart(){
  localStorage.setItem(cartKey(), JSON.stringify(state.cart));
}

function saveRecentSearches(){
  try{ recentSearchesStore().setItem(recentSearchesKey(), JSON.stringify(state.recentSearches)); }catch(e){}
}

function getRegisteredAccounts(){
  return JSON.parse(localStorage.getItem('mazi_accounts') || '[]');
}
function saveRegisteredAccount(mobile, name){
  const accounts = getRegisteredAccounts();
  accounts.push({ mobile, name: name || '' });
  localStorage.setItem('mazi_accounts', JSON.stringify(accounts));
}
function findRegisteredAccount(mobile){
  return getRegisteredAccounts().find(a => a.mobile === mobile) || null;
}
// Called whenever the person edits their name (profile page) so it's
// remembered for next time they sign in with this number — otherwise every
// sign-in would reset back to the generic "Account" placeholder.
function updateRegisteredAccountName(mobile, name){
  const accounts = getRegisteredAccounts();
  const idx = accounts.findIndex(a => a.mobile === mobile);
  if (idx === -1){
    accounts.push({ mobile, name: name || '' });
  } else {
    accounts[idx] = { ...accounts[idx], name: name || '' };
  }
  localStorage.setItem('mazi_accounts', JSON.stringify(accounts));
}
function clearMobileError(){
  $('#mobileField').classList.remove('has-error');
  $('#mobileError').hidden = true;
}

/* ============ Free email + password authentication ============ */
let authMode = 'signin';
let authRecoveryPending = false; // true while the "set a new password" panel is open

/* ---- Email validation ----
   Two layers: (1) a stricter format check than the old "has @ and a dot"
   regex, so obviously fake addresses like "a@b.c" or "test@test" are
   rejected before they ever reach Supabase; (2) a blocklist of common
   disposable/temp-mail domains that spam signups and throwaway bots use,
   so those never even attempt to create an account. Real Gmail, Yahoo,
   Outlook, iCloud, and any normal company/domain email are unaffected. */
const EMAIL_FORMAT_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com','tempmail.com','temp-mail.org','guerrillamail.com','guerrillamail.info',
  '10minutemail.com','10minutemail.net','throwawaymail.com','yopmail.com','trashmail.com',
  'getnada.com','maildrop.cc','fakeinbox.com','dispostable.com','mailnesia.com',
  'sharklasers.com','spam4.me','mintemail.com','mohmal.com','moakt.com'
]);
function isValidEmailFormat(email){
  if (!EMAIL_FORMAT_RE.test(email)) return false;
  const domain = email.split('@')[1] || '';
  // Require a real-looking TLD (2+ letters) so things like "user@company" fail.
  if (!/\.[a-zA-Z]{2,}$/.test(domain)) return false;
  return true;
}
function isDisposableEmail(email){
  const domain = (email.split('@')[1] || '').toLowerCase();
  return DISPOSABLE_EMAIL_DOMAINS.has(domain);
}

/* ---- 60-second cooldown after a rate-limit ("Too many attempts") ----
   The limit itself is enforced by Supabase on the server; we can't lift it
   early. What we do here is stop the shopper from hammering the button:
   the button turns into a live "Try again in 42s" countdown, and the time
   is stored so it survives closing the modal or refreshing the page. */
const AUTH_COOLDOWN_SECONDS = 60;
const EMAIL_LIMIT_COOLDOWN_SECONDS = 300; // hourly email quota is used up — a minute won't help, so don't let people keep retrying
function isRateLimitError(err){
  return !!err && (err.code === 'RATE_LIMITED' || err.code === 'EMAIL_LIMIT');
}
function rateLimitSeconds(err){
  if (err && err.code === 'EMAIL_LIMIT') return EMAIL_LIMIT_COOLDOWN_SECONDS;
  return err && err.retryAfter ? err.retryAfter + 1 : AUTH_COOLDOWN_SECONDS;
}
function formatWait(seconds){
  if (seconds <= 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
function createCooldown(storageKey, render){
  let timer = null;
  const cd = {
    left(){
      let until = 0;
      try{ until = Number(localStorage.getItem(storageKey)) || 0; }catch(e){}
      return Math.max(0, Math.ceil((until - Date.now()) / 1000));
    },
    start(seconds){
      try{ localStorage.setItem(storageKey, String(Date.now() + seconds * 1000)); }catch(e){}
      cd.resume();
    },
    resume(){
      clearInterval(timer);
      render(cd.left());
      if (cd.left() <= 0) return;
      timer = setInterval(()=>{
        const left = cd.left();
        render(left);
        if (left <= 0) clearInterval(timer);
      }, 1000);
    }
  };
  return cd;
}
let authRateLimitMsgShown = false;
const authCooldown = createCooldown('mazi_auth_cooldown_until', left=>{
  refreshAuthSubmitLabel();
  if (left <= 0 && authRateLimitMsgShown){ authRateLimitMsgShown = false; clearAuthErrors(); }
});
const resetCooldown = createCooldown('mazi_reset_cooldown_until', left=>{
  const btn = $('#authForgotSubmit');
  if (!btn) return;
  btn.disabled = left > 0;
  btn.classList.toggle('is-cooldown', left > 0);
  btn.textContent = left > 0 ? `Try again in ${formatWait(left)}` : 'Send reset link';
});
// Single place that decides what the Sign In / Create Account button says.
function refreshAuthSubmitLabel(){
  const btn = $('#emailAuthSubmit');
  if (!btn) return;
  const left = authCooldown.left();
  btn.disabled = left > 0;
  btn.classList.toggle('is-cooldown', left > 0);
  btn.textContent = left > 0
    ? `Try again in ${formatWait(left)}`
    : (authMode === 'signup' ? 'Create Account' : 'Sign In');
}
function clearAuthErrors(){
  ['emailField', 'passwordField', 'authMobileField'].forEach(id => $(`#${id}`)?.classList.remove('has-error'));
  ['emailError', 'passwordError', 'authMobileError'].forEach(id => { const el = $(`#${id}`); if (el) el.hidden = true; });
}
function setAuthMode(mode){
  authMode = mode === 'signup' ? 'signup' : 'signin';
  const isSignup = authMode === 'signup';
  $('#authTitle').textContent = isSignup ? 'Create Account' : 'Sign In';
  $('#authSubtitle').textContent = isSignup ? 'Free email and password account' : 'Sign in with your email';
  refreshAuthSubmitLabel();
  $('#authForgotRow').hidden = isSignup; // "Forgot password?" only makes sense on Sign In
  $('#authMobileField').hidden = !isSignup;
  $('#authMobileInput').required = isSignup;
  $('#authPasswordInput').autocomplete = isSignup ? 'new-password' : 'current-password';
  $('#authSwitchPrompt').textContent = isSignup ? 'Already have an account?' : 'New here?';
  $('#authModeToggle').textContent = isSignup ? 'Sign in' : 'Create an account';
  // Direct style toggle (not .hidden) — .auth-google-btn / .auth-or-divider
  // both set their own display:flex in CSS, which otherwise overrides the
  // [hidden] attribute and keeps the button visible.
  const googleBtn = $('#authGoogleBtn');
  if (googleBtn) googleBtn.style.display = isSignup ? 'none' : '';
  const googleDivider = $('.auth-or-divider');
  if (googleDivider) googleDivider.style.display = isSignup ? 'none' : '';
  clearAuthErrors();
}
function showMobileStep(){
  hideAuthVerify();
  setAuthMode('signin');
  $('#authEmailInput').value = '';
  $('#authPasswordInput').value = '';
  $('#authPasswordInput').type = 'password';
  $('#authPasswordToggle').classList.remove('showing');
  $('#authPasswordToggle').setAttribute('aria-label', 'Show password');
  $('#authMobileInput').value = '';
}
function showAuthError(message, fieldId){
  const field = fieldId ? $(`#${fieldId}`) : null;
  if (field) field.classList.add('has-error');
  const error = fieldId === 'emailField' ? $('#emailError') : fieldId === 'passwordField' ? $('#passwordError') : $('#authMobileError');
  if (error){ error.textContent = message; error.hidden = false; }
}
function applyAuthenticatedSession(result, opts){
  const wasSignup = authMode === 'signup'; // closeLogin() resets the mode, so grab it first
  const profile = result.profile || {};
  const user = result.user || {};
  const rawName = profile.name || user.user_metadata?.full_name || user.user_metadata?.name || 'Account';
  // profile.name is meant to hold the first name only (onboarding splits
  // "Full Name" before saving). But when profile.name is still empty this
  // falls back to Google's full_name, which IS a combined "First Last"
  // string. If profile.last_name already has a value at the same time
  // (e.g. set separately, or from an earlier onboarding), using rawName
  // as-is for firstName duplicates the last name ("Monir Ahmed" first +
  // "Ahmed" last). Split defensively so firstName never carries more than
  // the first name.
  let firstName = rawName;
  let lastName = profile.last_name || '';
  const trimmedRaw = rawName.trim();
  if (!lastName && trimmedRaw.includes(' ')){
    const split = splitFullName(trimmedRaw);
    firstName = split.first;
    lastName = split.last;
  } else if (lastName && trimmedRaw.includes(' ')){
    const trimmedLast = lastName.trim();
    if (trimmedRaw === trimmedLast){
      firstName = '';
    } else if (trimmedRaw.endsWith(' ' + trimmedLast)){
      firstName = trimmedRaw.slice(0, trimmedRaw.length - trimmedLast.length).trim();
    }
  }
  const name = [firstName, lastName].filter(Boolean).join(' ') || 'Account';
  const mobile = profile.mobile || user.user_metadata?.mobile || '';
  setSession({
    name,
    firstName,
    lastName,
    // user.email is the real Supabase Auth sign-in address; prefer it over
    // profiles.email so the Personal Details page (and admin Staff Access,
    // which reads straight from profiles.email) can never drift from what
    // the shopper actually signs in with.
    email: user.email || profile.email || '',
    mobile,
    atoll: profile.atoll || '',
    city: profile.city || '',
    accountType: profile.account_type || 'residence',
    businessName: profile.business_name || '',
  });
  closeLogin();
  // First-ever sign-in (fresh account, or an older account never onboarded):
  // collect name/mobile/location/account type before letting them in, instead
  // of dropping them straight into the "Welcome" animation.
  if (result.isNewUser && !(opts && opts.deferOnboarding)){
    openOnboarding({ name: profile.name ? name : '', mobile, wasSignup });
    return;
  }
  if (!(opts && opts.skipSuccess)) showLoginSuccess(name, wasSignup);
}

/* ============ Email confirmation panel (lives inside the auth modal) ============
   States: 'sent' (just signed up), 'unconfirmed' (tried to sign in before
   confirming), 'confirmed' (came back from the email link), 'expired'. */
const AUTH_VERIFY_ICONS = {
  mail:  '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>',
  alert: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5"/><path d="M12 16.6v.01"/></svg>'
};
const AUTH_VERIFY_COPY = {
  sent:        { icon:'mail',  title:'Check your inbox',   text:'We sent a confirmation link to {email}. Tap it to activate your account, then come back and sign in.', primary:'Go to Sign In', resend:true,  hint:true },
  unconfirmed: { icon:'mail',  title:'Confirm your email', text:'Your account is almost ready. Open the confirmation link we sent to {email}, or request a new one below.', primary:'Go to Sign In', resend:true,  hint:true },
  confirmed:   { icon:'check', title:'Email confirmed!',   text:'Your MAZI account is verified and you are now signed in. Welcome aboard.', primary:'Continue', resend:false, hint:false },
  resetSent:   { icon:'mail',  title:'Check your inbox',   text:'If there is an account for {email}, we sent a link to reset your password. Open it to choose a new one.', primary:'Back to Sign In', resend:true,  hint:true },
  expired:     { icon:'alert', title:'Link expired',       text:'This email link is invalid or has expired. Go back to sign in - you can request a new confirmation email, or tap "Forgot password?" to get a new reset link.', primary:'Back to Sign In', resend:false, hint:false }
};
let authVerifyState = null;
let authVerifyEmail = '';
let authResendLeft = 0;
let authResendTimer = null;

function setAuthVerifyStatus(msg, isError){
  const el = $('#authVerifyStatus');
  if (!el) return;
  el.textContent = msg || '';
  el.hidden = !msg;
  el.classList.toggle('is-error', !!isError);
}
function updateAuthResendBtn(){
  const btn = $('#authVerifyResend');
  if (!btn) return;
  btn.disabled = authResendLeft > 0;
  btn.textContent = authResendLeft > 0 ? `Resend email in ${formatWait(authResendLeft)}` : 'Resend email';
}
function startAuthResendCooldown(seconds){
  clearInterval(authResendTimer);
  authResendLeft = seconds;
  updateAuthResendBtn();
  if (seconds <= 0) return;
  authResendTimer = setInterval(()=>{
    authResendLeft -= 1;
    updateAuthResendBtn();
    if (authResendLeft <= 0) clearInterval(authResendTimer);
  }, 1000);
}
// Forgot / set-new-password / email-confirmation panels replace the whole
// sign-in form, so the Google button + "or" divider must go too (CSS: .auth-in-panel).
function setAuthPanelMode(on){
  const m = $('#authModal');
  if (m) m.classList.toggle('auth-in-panel', !!on);
}
function hideAuthPanels(){
  ['authForgot', 'authNewPass'].forEach(id=>{ const el = $(`#${id}`); if (el) el.hidden = true; });
}
function hideAuthVerify(){
  authVerifyState = null;
  setAuthPanelMode(false);
  hideAuthPanels();
  const panel = $('#authVerify');
  if (!panel) return;
  clearInterval(authResendTimer);
  authResendLeft = 0;
  panel.hidden = true;
  $('#authModal .auth-head').hidden = false;
  $('#emailAuthForm').hidden = false;
}
function showAuthVerify(state, email){
  const cfg = AUTH_VERIFY_COPY[state];
  const panel = $('#authVerify');
  if (!cfg || !panel) return;
  authVerifyState = state;
  if (email) authVerifyEmail = email;
  hideAuthPanels();

  panel.dataset.state = state;
  $('#authVerifyIcon').innerHTML = AUTH_VERIFY_ICONS[cfg.icon];
  $('#authVerifyTitle').textContent = cfg.title;

  const textEl = $('#authVerifyText');
  const parts = cfg.text.split('{email}');
  textEl.textContent = parts[0];
  if (parts.length > 1){
    const strong = document.createElement('strong');
    strong.textContent = authVerifyEmail;
    textEl.appendChild(strong);
    textEl.appendChild(document.createTextNode(parts[1]));
  }
  $('#authVerifyPrimary').textContent = cfg.primary;
  $('#authVerifyResend').hidden = !cfg.resend;
  $('#authVerifyHint').hidden = !cfg.hint;
  setAuthVerifyStatus('');

  $('#authModal .auth-head').hidden = true;
  $('#emailAuthForm').hidden = true;
  setAuthPanelMode(true);
  panel.hidden = false;
  panel.classList.remove('auth-verify-in');
  void panel.offsetWidth; // restart the entrance animation
  panel.classList.add('auth-verify-in');

  $('#authBackdrop').classList.add('show');
  $('#authModal').classList.add('open');

  // right after signup the email was just sent, so start the resend cooldown
  startAuthResendCooldown(state === 'sent' || state === 'resetSent' ? 60 : 0);
}
/* When the "Email confirmed!" panel's primary button leads into onboarding
   instead of straight to the Welcome animation (set just before that panel
   is shown from handleEmailConfirmationLanding()). */
let pendingConfirmIsNewUser = false;

function bindAuthVerifyEvents(){
  $('#authVerifyPrimary').addEventListener('click', ()=>{
    if (authVerifyState === 'confirmed'){
      closeLogin();
      const sess = getSession();
      if (pendingConfirmIsNewUser){
        openOnboarding({ name: '', mobile: (sess && sess.mobile) || '', wasSignup: true });
      } else {
        showLoginSuccess(sess && sess.name, true);
      }
      return;
    }
    const email = authVerifyEmail;
    hideAuthVerify();
    setAuthMode('signin');
    if (email) $('#authEmailInput').value = email;
    $('#authPasswordInput').focus();
  });
  $('#authVerifyResend').addEventListener('click', ()=>{
    if (!authVerifyEmail || authResendLeft > 0) return;
    const btn = $('#authVerifyResend');
    btn.disabled = true;
    btn.textContent = 'Sending...';
    setAuthVerifyStatus('');
    const resend = authVerifyState === 'resetSent' ? 'sendPasswordReset' : 'resendConfirmation';
    const request = window.MaziAPI && MaziAPI[resend]
      ? MaziAPI[resend](authVerifyEmail)
      : Promise.reject(new Error('The authentication service is not configured yet.'));
    request.then(()=>{
      setAuthVerifyStatus('New email sent. Please check your inbox.');
      startAuthResendCooldown(60);
    }).catch(err=>{
      setAuthVerifyStatus(err.message || 'Could not send the email. Please try again.', true);
      startAuthResendCooldown(isRateLimitError(err) ? rateLimitSeconds(err) : 0);
    });
  });
}

/* ============ Forgot password + set a new password ============ */
function showAuthForgot(){
  const typed = $('#authEmailInput').value.trim();
  hideAuthVerify(); // back to a known state, then swap the form for the forgot panel
  $('#authModal .auth-head').hidden = true;
  $('#emailAuthForm').hidden = true;
  setAuthPanelMode(true);
  $('#authForgotEmail').value = typed;
  $('#authForgotField').classList.remove('has-error');
  $('#authForgotError').hidden = true;
  const panel = $('#authForgot');
  panel.hidden = false;
  panel.classList.remove('auth-verify-in');
  void panel.offsetWidth;
  panel.classList.add('auth-verify-in');
  resetCooldown.resume();
  $('#authForgotEmail').focus();
}
function showAuthNewPassword(){
  hideAuthVerify();
  $('#authModal .auth-head').hidden = true;
  $('#emailAuthForm').hidden = true;
  setAuthPanelMode(true);
  ['authNewPassInput', 'authNewPassConfirm'].forEach(id=>{ $(`#${id}`).value = ''; });
  $('#authNewPassError').hidden = true;
  ['authNewPassField', 'authNewPassConfirmField'].forEach(id=> $(`#${id}`).classList.remove('has-error'));
  const panel = $('#authNewPass');
  panel.hidden = false;
  panel.classList.remove('auth-verify-in');
  void panel.offsetWidth;
  panel.classList.add('auth-verify-in');
  authRecoveryPending = true;
  $('#authBackdrop').classList.add('show');
  $('#authModal').classList.add('open');
  $('#authNewPassInput').focus();
}
function bindForgotPasswordEvents(){
  $('#authForgotBtn').addEventListener('click', showAuthForgot);
  $('#authForgotBack').addEventListener('click', ()=>{
    const typed = $('#authForgotEmail').value.trim();
    hideAuthVerify();
    setAuthMode('signin');
    if (typed) $('#authEmailInput').value = typed;
  });
  $('#authForgotEmail').addEventListener('input', ()=>{
    $('#authForgotField').classList.remove('has-error');
    $('#authForgotError').hidden = true;
  });
  $('#authForgotForm').addEventListener('submit', e=>{
    e.preventDefault();
    if (resetCooldown.left() > 0) return;
    const email = $('#authForgotEmail').value.trim();
    const field = $('#authForgotField');
    const errEl = $('#authForgotError');
    const showErr = msg=>{ errEl.textContent = msg; errEl.hidden = false; field.classList.add('has-error'); };
    field.classList.remove('has-error');
    errEl.hidden = true;
    if (!isValidEmailFormat(email)){
      showErr('Please enter a valid email address.');
      return;
    }
    const btn = $('#authForgotSubmit');
    btn.disabled = true;
    btn.textContent = 'Sending...';
    const request = window.MaziAPI && MaziAPI.sendPasswordReset
      ? MaziAPI.sendPasswordReset(email)
      : Promise.reject(new Error('The authentication service is not configured yet.'));
    request.then(()=>{
      resetCooldown.start(AUTH_COOLDOWN_SECONDS);
      showAuthVerify('resetSent', email);
    }).catch(err=>{
      showErr(err.message || 'Could not send the email. Please try again.');
      if (isRateLimitError(err)) resetCooldown.start(rateLimitSeconds(err));
      else resetCooldown.resume();
    });
  });
  $('#authNewPassForm').addEventListener('submit', e=>{
    e.preventDefault();
    const pw = $('#authNewPassInput').value;
    const pw2 = $('#authNewPassConfirm').value;
    const errEl = $('#authNewPassError');
    const showErr = (msg, ...fieldIds)=>{
      errEl.textContent = msg;
      errEl.hidden = false;
      fieldIds.forEach(id=> $(`#${id}`).classList.add('has-error'));
    };
    errEl.hidden = true;
    ['authNewPassField', 'authNewPassConfirmField'].forEach(id=> $(`#${id}`).classList.remove('has-error'));
    if (pw.length < 6){ showErr('Password must be at least 6 characters.', 'authNewPassField'); return; }
    if (pw !== pw2){ showErr('Passwords do not match.', 'authNewPassConfirmField'); return; }
    const btn = $('#authNewPassSubmit');
    btn.disabled = true;
    btn.textContent = 'Updating...';
    MaziAPI.updatePassword(pw)
      .then(()=> MaziAPI.getSession())
      .then(session=>{
        if (!session || !session.user) throw new Error('No session');
        return MaziAPI.getProfile().then(profile=>({
          user: session.user,
          profile,
          isNewUser: !profile || !profile.onboarded
        }));
      })
      .then(result=>{
        authRecoveryPending = false; // signed in for real now — keep the session on close
        hideAuthVerify();
        applyAuthenticatedSession(result);
      })
      .catch(err=>{
        showErr(err && err.code === 'NOT_AUTHENTICATED'
          ? 'This reset link has expired. Close this window and request a new one.'
          : ((err && err.message) || 'Could not update your password. Please try again.'));
      })
      .finally(()=>{
        btn.disabled = false;
        btn.textContent = 'Update password';
      });
  });
}

/* The confirmation link in the email brings the shopper back here with
   #access_token=...&type=signup (or #error_code=... if it expired). supabase-js
   reads the tokens itself; we just sign the shopper in and show a proper
   "Email confirmed" screen instead of dropping them on a silent homepage. */
function handleEmailConfirmationLanding(){
  const hash = window.location.hash || '';
  if (!/access_token=|error_code=|error_description=/.test(hash)) return;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const cleanUrl = ()=> history.replaceState(null, '', window.location.pathname + window.location.search);

  if (params.get('error') || params.get('error_code') || params.get('error_description')){
    cleanUrl();
    showAuthVerify('expired');
    return;
  }
  if (params.get('type') === 'recovery' && window.MaziAPI){
    // Link from the "Forgot password?" email: supabase-js has already turned
    // the tokens into a temporary session, so ask for the new password.
    MaziAPI.getSession().then(session=>{
      if (!session || !session.user) throw new Error('No session');
      cleanUrl();
      showAuthNewPassword();
    }).catch(()=>{
      cleanUrl();
      showAuthVerify('expired');
    });
    return;
  }
  if (params.get('type') !== 'signup' || !window.MaziAPI) return;

  MaziAPI.getSession().then(session=>{
    if (!session || !session.user) throw new Error('No session');
    return MaziAPI.getProfile().then(profile=>({
      user: session.user,
      profile,
      isNewUser: !profile || !profile.onboarded
    }));
  }).then(result=>{
    cleanUrl();
    pendingConfirmIsNewUser = result.isNewUser;
    applyAuthenticatedSession(result, { skipSuccess: true, deferOnboarding: true });
    showAuthVerify('confirmed', result.user.email);
  }).catch(()=>{
    cleanUrl();
    showAuthVerify('expired');
  });
}

function cartCount(){
  return Object.values(state.cart).reduce((s,q)=>s+q,0);
}

const TOAST_ICONS = {
  success: `<svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  error: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 8v5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="16.3" r="1.15" fill="currentColor"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 10.5v6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="7.4" r="1.15" fill="currentColor"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/></svg>`
};
// type: 'success' (default) | 'error' | 'info' — picks the icon + accent color the toast shows.
function showToast(msg, sub, type){
  const t = $('#toast');
  type = TOAST_ICONS[type] ? type : 'success';
  const iconSvg = TOAST_ICONS[type];

  if (sub){
    t.innerHTML = `<span class="toast-icon">${iconSvg}</span><span class="toast-text"><span class="toast-title"></span><span class="toast-sub"></span></span>`;
    t.querySelector('.toast-title').textContent = msg;
    t.querySelector('.toast-sub').textContent = sub;
  } else {
    t.innerHTML = `<span class="toast-icon">${iconSvg}</span><span class="toast-msg"></span>`;
    t.querySelector('.toast-msg').textContent = msg;
  }
  t.dataset.toastType = type;

  // restart the icon pop each time
  const icon = t.querySelector('.toast-icon');
  icon.classList.remove('pop');
  void icon.offsetWidth;
  icon.classList.add('pop');

  t.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(()=> t.classList.remove('show'), sub ? 2200 : 1800);
}

/* ============ Sidebar / category strip / pills ============ */
// Switching category always clears any active search — otherwise the
// heading/results stay stuck on "Results for ..." (and filtered by the old
// keyword) instead of reflecting the category the person just tapped.
/* The sticky "hero" search pill is just a trigger that opens the full-screen
   mobile search panel — but once a search is active, it should show what's
   currently being searched (not the generic placeholder) and offer an easy
   way to clear it and go back to browsing every item. Called from
   renderProducts() so it always matches state.query. */
function updateHeroSearchBar(){
  syncSearchClear();
  const textEl = $('#heroSearchBarText');
  const clearBtn = $('#heroSearchClear');
  if (!textEl) return;
  if (state.query){
    textEl.textContent = state.query;
    textEl.classList.add('has-query');
    if (clearBtn) clearBtn.hidden = false;
  } else {
    textEl.textContent = 'Search for products, brands, or categories\u2026';
    textEl.classList.remove('has-query');
    if (clearBtn) clearBtn.hidden = true;
  }
}

/* ---------- Household & Cleaning sub-filters (same groups as the MAZI Product Catalogue) ----------
   A product is placed by its name. To force a product into a group, give it  sub:'<id>'
   in the PRODUCTS list. "Toilet Cleaner" is empty for now - any new product whose name
   contains "TOILET" will show there automatically. */
const HOUSEHOLD_SUBS = [
  { id:'laundry',      name:'Laundry Liquid Detergent', re:/LAUNDRY|DETERGENT(?! DEODORIZER)/i },
  { id:'fabric',       name:'Fabric Care',              re:/FABRIC|SENSATION SPRAY/i },
  { id:'dish',         name:'Dish Washing Liquid',      re:/DISH ?WASH/i },
  { id:'floor',        name:'Floor Cleaner',            re:/FLOOR CLEANER/i },
  { id:'glass',        name:'Glass & Surface Cleaner',  re:/GLASS CLEANER|GLOSS DAILY|SURFACE/i },
  { id:'disinfectant', name:'Disinfectant Deodorizer',  re:/DISINFECTANT/i },
  { id:'toilet',       name:'Toilet Cleaner',           re:/TOILET/i },
  { id:'air',          name:'Air Freshener Gel',        re:/AIR (FRESHENER|GEL)/i },
  { id:'handsoap',     name:'Liquid Hand Soap',         re:/HAND SOAP/i },
  { id:'shower',       name:'Shower Cleansing',         re:/SHOWER|CLEANSING/i }
];
function productSub(p){
  if (p.sub) return p.sub;
  const n = p.name || '';
  const hit = HOUSEHOLD_SUBS.find(s => s.re && s.re.test(n));
  return hit ? hit.id : '';
}
function householdSubCount(id){
  return PRODUCTS.filter(p => p.cat === 'household' && productSub(p) === id).length;
}

function setCategory(catId){
  state.category = catId;
  state.sub = '';
  state.subOpen = (catId === 'household');
  applyCatView();
  state.query = '';
  $('#searchInput').value = '';
  $('#mobileSearchInput').value = '';
}

// Updates the dropdown (open/closed + which filter is active) without re-rendering,
// so the arrow can animate.
// Category view: the 'cat-view' body class is still toggled, but the home-page promo blocks
// (hero, quick cards, Viber banner, Popular Products, Special Offers) now stay visible.
function applyCatView(){
  document.body.classList.toggle('cat-view', state.category !== 'all');
}
// After picking a category / filter, land at the top of that page.
function scrollToProductList(){
  setTimeout(()=> window.scrollTo({ top:0, behavior:'smooth' }), 60);
}
// Back to the full home page.
function goHomeView(){
  setCategory('all');
  renderCategoryNav();
  renderProductsLoading();
  window.scrollTo({ top:0, behavior:'smooth' });
}

function syncHouseholdNav(){
  const isHH = state.category === 'household';
  $$('.cat-parent').forEach(li=>{
    li.classList.toggle('open', state.subOpen);
    const t = li.querySelector('.cat-toggle');
    if (t) t.setAttribute('aria-expanded', String(state.subOpen));
    const w = li.querySelector('.sub-wrap');
    if (w){ if (state.subOpen) w.removeAttribute('inert'); else w.setAttribute('inert',''); }
    const main = li.querySelector('.cat-main');
    if (main) main.classList.toggle('active', isHH && !state.sub);
    if (main) main.classList.toggle('parent-active', isHH && !!state.sub);
    li.querySelectorAll('[data-sub]').forEach(b=> b.classList.toggle('active', isHH && state.sub === b.dataset.sub));
  });
  updateCategoryHighlights();
  updateSidebarRail();
  // the list animates open/closed, so re-measure once it settles
  setTimeout(()=>{ updateCategoryHighlights(); updateSidebarRail(); }, 320);
}

function householdNavItem(c){
  const chev = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  const isHH = state.category === c.id;
  const open = state.subOpen;
  const subs = HOUSEHOLD_SUBS.map(s =>
    `<li><button type="button" data-sub="${s.id}" class="sub-btn${isHH && state.sub===s.id?' active':''}">${s.name}</button></li>`
  ).join('');
  return `<li class="cat-parent${open?' open':''}">
    <div class="cat-row">
      <button type="button" data-cat="${c.id}" class="cat-main${isHH && !state.sub?' active':''}${isHH && state.sub?' parent-active':''}">${c.name}</button>
      <button type="button" class="cat-toggle" aria-expanded="${open}" aria-label="Show ${c.name} filters">${chev}</button>
    </div>
    <div class="sub-wrap"${open?'':' inert'}><ul class="sub-list">${subs}</ul></div>
  </li>`;
}

function renderCategoryNav(){
  // Household & Cleaning is pinned first; the rest are listed A–Z by name.
  // Sidebar (desktop) — highlight pill is rebuilt as the first list item each render
  // Only Household & Cleaning is open for now (it sits at the very top); the other
  // categories are greyed out until they get products. To open one later, remove its id
  // from the list below.
  const OPEN_CATS = ['household'];
  const isOpenCat = c => OPEN_CATS.includes(c.id) || !BASE_CAT_IDS.includes(c.id);
  const others = [...CATEGORIES].filter(c => c.id !== 'household')
    .sort((a,b)=> a.name.localeCompare(b.name, 'en', {sensitivity:'base'}));
  const hh = CATEGORIES.find(c => c.id === 'household');
  const sidebarItems = [
    `<li><button type="button" data-cat="all" class="${state.category==='all'?'active':''}">All Categories</button></li>`,
    hh ? householdNavItem(hh) : '',
    ...others.map(c => isOpenCat(c)
      ? `<li><button data-cat="${c.id}" class="${state.category===c.id?'active':''}">${c.name}</button></li>`
      : `<li><button type="button" data-cat="${c.id}" class="is-soon" disabled aria-disabled="true" title="Coming soon">${c.name}</button></li>`)
  ].join('');
  const sidebarHtml = `<div class="sidebar-highlight" id="sidebarHighlight"></div>${sidebarItems}`;
  const mobileHtml = `<div class="sidebar-highlight" id="mobileMenuHighlight"></div>${sidebarItems}`;
  $('#sidebarList').innerHTML = sidebarHtml;
  $('#mobileMenuList').innerHTML = mobileHtml;

  $$('[data-cat]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      // Already on this category (and no filter picked) → do nothing, so it can't re-select / reload / double up.
      if (btn.dataset.cat === state.category && !state.sub){
        if (btn.dataset.cat !== 'household') closeMenu();
        return;
      }
      setCategory(btn.dataset.cat);
      $$('[data-cat]').forEach(b=> b.classList.toggle('active', b.dataset.cat === state.category));
      syncHouseholdNav();
      renderProductsLoading();
      // Household & Cleaning keeps the mobile menu open (so you can pick a filter).
      if (btn.dataset.cat !== 'household') closeMenu();
      // Jump straight to the products of the picked category (Household & Cleaning included).
      setTimeout(scrollToResults, 120);
    });
  });

  // Household & Cleaning: arrow opens / closes the filter list
  $$('.cat-toggle').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      state.subOpen = !state.subOpen;
      syncHouseholdNav();
    });
  });
  // Desktop (mouse): hovering Household & Cleaning opens the filters, moving the
  // cursor away closes them. Touch screens keep the arrow / tap behaviour.
  const canHover = ()=> window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  $$('#sidebarList .cat-parent').forEach(li=>{
    let closeT = null;
    li.addEventListener('mouseenter', ()=>{
      if (!canHover()) return;
      clearTimeout(closeT);
      if (!state.subOpen){ state.subOpen = true; syncHouseholdNav(); }
    });
    li.addEventListener('mouseleave', ()=>{
      if (!canHover()) return;
      clearTimeout(closeT);
      closeT = setTimeout(()=>{
        if (state.subOpen){ state.subOpen = false; syncHouseholdNav(); }
      }, 120);
    });
  });
  // Household & Cleaning: pick a filter
  $$('[data-sub]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      // Same filter already selected → nothing to do.
      if (state.category === 'household' && state.sub === btn.dataset.sub){ closeMenu(); return; }
      state.category = 'household';
      state.sub = btn.dataset.sub;
      applyCatView();
      state.subOpen = true;
      state.query = '';
      $('#searchInput').value = '';
      $('#mobileSearchInput').value = '';
      $$('[data-cat]').forEach(b=> b.classList.toggle('active', b.dataset.cat === state.category && !state.sub));
      syncHouseholdNav();
      renderProductsLoading();
      closeMenu(); // picking a filter closes the mobile menu
      // Sub-filters (Fabric Care, Laundry Liquid Detergent, ...) jump straight to the products.
      setTimeout(scrollToResults, 120);
    });
  });

  // Position all three sliding highlights on the frame after render so
  // layout has settled (needed for accurate getBoundingClientRect reads).
  requestAnimationFrame(updateCategoryHighlights);
  requestAnimationFrame(updateSidebarRail);
}

/* ============ Sidebar custom scrollbar (rail) ============ */
function updateSidebarRail(){
  // The custom scrollbar rail is intentionally never shown (the list still scrolls with the wheel / touch).
  return;
  const wrap = $('#sidebarScrollwrap');
  const rail = $('#sidebarRail');
  const track = $('#sidebarRailTrack');
  const thumb = $('#sidebarRailThumb');
  const upBtn = $('#sidebarRailUp');
  const downBtn = $('#sidebarRailDown');
  if (!wrap || !rail || !track || !thumb) return;

  const scrollable = wrap.scrollHeight > wrap.clientHeight + 1;
  rail.hidden = !scrollable;
  if (!scrollable) return;

  // Pin the rail's height to the list's own rendered height so the track
  // never runs longer than the visible category list.
  rail.style.height = wrap.clientHeight + 'px';

  const trackHeight = track.clientHeight;
  // Thumb is always ~96% of the track (scales with screen height) instead of
  // shrinking with the number of categories, so it never looks tiny.
  const THUMB_RATIO = 0.96;
  const thumbHeight = Math.max(24, trackHeight * THUMB_RATIO);
  const maxScroll = wrap.scrollHeight - wrap.clientHeight;
  const maxThumbTop = trackHeight - thumbHeight;
  const thumbTop = maxScroll > 0 ? (wrap.scrollTop / maxScroll) * maxThumbTop : 0;

  thumb.style.height = thumbHeight + 'px';
  thumb.style.top = thumbTop + 'px';

  if (upBtn) upBtn.disabled = wrap.scrollTop <= 0;
  if (downBtn) downBtn.disabled = wrap.scrollTop >= maxScroll - 1;
}

function initSidebarRail(){
  const wrap = $('#sidebarScrollwrap');
  const upBtn = $('#sidebarRailUp');
  const downBtn = $('#sidebarRailDown');
  if (!wrap) return;

  wrap.addEventListener('scroll', updateSidebarRail, { passive:true });
  window.addEventListener('resize', rafDebounce(updateSidebarRail));

  if (upBtn) upBtn.addEventListener('click', ()=>{
    wrap.scrollBy({ top: -96, behavior: 'smooth' });
  });
  if (downBtn) downBtn.addEventListener('click', ()=>{
    wrap.scrollBy({ top: 96, behavior: 'smooth' });
  });
}

function positionHighlight(container, highlightEl, horizontal){
  if (!container || !highlightEl) return;
  const activeBtn = container.querySelector('button.active');
  if (!activeBtn){ highlightEl.classList.remove('ready'); return; }
  const btnRect = activeBtn.getBoundingClientRect();
  const boxRect = container.getBoundingClientRect();
  if (horizontal){
    highlightEl.style.transform = `translateX(${btnRect.left - boxRect.left}px)`;
    highlightEl.style.width = btnRect.width + 'px';
    highlightEl.style.height = btnRect.height + 'px';
  } else {
    highlightEl.style.transform = `translateY(${btnRect.top - boxRect.top}px)`;
    highlightEl.style.width = btnRect.width + 'px';
    highlightEl.style.height = btnRect.height + 'px';
  }
  highlightEl.classList.add('ready');
}

function updateCategoryHighlights(){
  positionHighlight($('#sidebarList'), $('#sidebarHighlight'), false);
  positionHighlight($('#mobileMenuList'), $('#mobileMenuHighlight'), false);
}

/* ============ Brands ticker: auto-scroll that pauses on drag/hover
   and resumes the loop after the user lets go ============ */
function initBrandsTicker(){
  const viewport = document.querySelector('.brands-ticker-viewport');
  const track = $('#brandsTickerTrack');
  if (!viewport || !track) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = 42; // px per second

  let setWidth = 0;    // width of one (of the 3 duplicated) item sets
  let pos = 0;         // current translateX, always <= 0
  let dragging = false;
  let hovering = false;
  let pausedAfterDrag = false;
  let dragStartX = 0;
  let dragStartPos = 0;
  let resumeTimer = null;
  let lastTime = null;
  let inView = true;   // stop animating while the ticker is scrolled off-screen
  if ('IntersectionObserver' in window){
    new IntersectionObserver(es=>{ inView = es[0].isIntersecting; if (inView) lastTime = null; }).observe(viewport);
  }

  function measure(){
    // The track markup has 4 duplicated sets of logos (A, B, C, D) so the
    // loop never shows a gap on wide screens — must match that here or the
    // wrap point falls mid-set and the loop stutters/jumps.
    setWidth = track.scrollWidth / 4 || 0;
  }
  function applyTransform(){
    track.style.transform = `translate3d(${pos}px,0,0)`;
  }
  function wrap(){
    if (setWidth <= 0) return;
    while (pos <= -setWidth * 2) pos += setWidth;
    while (pos > 0) pos -= setWidth;
  }

  function tick(t){
    if (lastTime === null) lastTime = t;
    const dt = (t - lastTime) / 1000;
    lastTime = t;
    if (!reduceMotion && inView && !dragging && !hovering && !pausedAfterDrag){
      pos -= SPEED * dt;
      wrap();
      applyTransform();
    }
    requestAnimationFrame(tick);
  }

  function pointerX(e){
    return e.touches && e.touches.length ? e.touches[0].clientX : e.clientX;
  }

  function onDown(e){
    dragging = true;
    pausedAfterDrag = false;
    clearTimeout(resumeTimer);
    dragStartX = pointerX(e);
    dragStartPos = pos;
  }
  function onMove(e){
    if (dragging){
      const delta = pointerX(e) - dragStartX;
      pos = dragStartPos + delta;
      wrap();
      applyTransform();
      return;
    }
    // Robust hover check (works even if mouseenter/mouseleave get missed
    // due to overlapping elements) — purely geometric, based on cursor
    // position vs the viewport's box.
    if (typeof e.clientX === 'number'){
      const r = viewport.getBoundingClientRect();
      hovering = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    }
  }
  function onUp(){
    if (!dragging) return;
    dragging = false;
    pausedAfterDrag = true;
    clearTimeout(resumeTimer);
    // brief pause before the auto-scroll loop continues on its own
    resumeTimer = setTimeout(()=>{ pausedAfterDrag = false; lastTime = null; }, 1000);
  }

  track.addEventListener('touchstart', onDown, {passive:true});
  track.addEventListener('touchmove', onMove, {passive:true});
  track.addEventListener('touchend', onUp);
  track.addEventListener('touchcancel', onUp);

  track.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);

  viewport.addEventListener('mouseenter', ()=>{ hovering = true; });
  viewport.addEventListener('mouseleave', ()=>{ hovering = false; });
  document.addEventListener('mouseleave', ()=>{ hovering = false; });

  window.addEventListener('resize', rafDebounce(measure));
  measure();

  // Images load async — re-measure once they've all settled so the loop
  // width is accurate from the very first frame (avoids a jump/stutter
  // partway through once late-loading logos change the track's size).
  const imgs = track.querySelectorAll('img');
  let pending = imgs.length;
  if (pending){
    imgs.forEach(img=>{
      if (img.complete){ pending--; return; }
      img.addEventListener('load', ()=>{ if(--pending<=0) measure(); }, {once:true});
      img.addEventListener('error', ()=>{ if(--pending<=0) measure(); }, {once:true});
    });
    if (pending<=0) measure();
  }

  requestAnimationFrame(tick);
}


/* ============ Banner strip ============
   Whole banners only (4 across on desktop, 2 on tablet, 1 on phone — set in
   CSS via --bn-per). Next/Prev slides one banner at a time and loops forever
   (clones of the first/last banners sit at each end, then it silently jumps
   back). Drag / swipe works too. */
let heroTimer = null;
const bn = { rail:null, i:0, N:0, P:1, loop:false, busy:false, jt:null };

function bannerPer(){
  const v = parseFloat(getComputedStyle($('#hero')).getPropertyValue('--bn-per'));
  return Math.max(1, Math.round(v) || 1);
}
function bannerStep(){
  const it = bn.rail && bn.rail.querySelector('.banner-item');
  if (!it) return 0;
  return it.offsetWidth + (parseFloat(getComputedStyle(bn.rail).columnGap) || 0);
}
function setBannerPos(animate, extra){
  if (!bn.rail) return;
  bn.rail.style.transition = animate ? '' : 'none';
  bn.rail.style.transform = `translate3d(${-bn.i * bannerStep() + (extra || 0)}px,0,0)`;
  if (!animate) void bn.rail.offsetWidth;   // commit the jump before transitions come back
}
function bannerSettle(){
  clearTimeout(bn.jt);
  bn.busy = false;
  if (bn.i >= bn.N + bn.P){ bn.i -= bn.N; setBannerPos(false); }
  else if (bn.i < bn.P){ bn.i += bn.N; setBannerPos(false); }
}
function moveBanner(dir){
  if (!bn.loop || bn.busy) return;
  bn.busy = true;
  bn.i += dir;
  setBannerPos(true);
  clearTimeout(bn.jt);
  bn.jt = setTimeout(bannerSettle, 800);    // fallback if transitionend never fires
}

function bannerItemHtml(s, clone){
  const src = s.imgWeb || s.img || s.imgMobile || '';
  const alt = clone ? '' : (s.title || '').replace(/<[^>]*>/g,' ').replace(/"/g,'&quot;').trim();
  const img = `<img src="${src}" alt="${alt}" draggable="false" decoding="async">`;
  const bg = ` style="--bn-img:url('${src}')"`;
  const cl = 'banner-item' + (clone ? ' banner-clone' : '');
  const aria = clone ? ' aria-hidden="true"' : '';
  return s.link
    ? `<a class="${cl}"${bg} href="${s.link}" target="_blank" rel="noopener"${aria}${clone ? ' tabindex="-1"' : ''}>${img}</a>`
    : `<div class="${cl}"${bg}${aria}${s.action ? ` data-banner-action="${s.action}"` : ''}>${img}</div>`;
}

function buildBanners(){
  const track = $('#heroTrack');
  if (!track) return;
  const N = HERO_SLIDES.length, P = bannerPer();
  const loop = N > P;
  let html = HERO_SLIDES.map(s => bannerItemHtml(s, false)).join('');
  if (loop){
    html = HERO_SLIDES.slice(-P).map(s => bannerItemHtml(s, true)).join('')
         + html
         + HERO_SLIDES.slice(0, P).map(s => bannerItemHtml(s, true)).join('');
  }
  track.innerHTML = `<div class="banner-rail">${html}</div>`;
  bn.rail = track.firstElementChild;
  Object.assign(bn, { N, P, loop, busy:false, i: loop ? P : 0 });
  bn.rail.addEventListener('transitionend', e=>{
    if (e.target === bn.rail && e.propertyName === 'transform') bannerSettle();
  });
  $('#hero').classList.toggle('no-loop', !loop);
  setBannerPos(false);
}

function renderHero(){
  const track = $('#heroTrack'), strip = $('#hero');
  if (!track) return;
  buildBanners();

  $('#bannerPrev').addEventListener('click', ()=>{ moveBanner(-1); startHeroAuto(); });
  $('#bannerNext').addEventListener('click', ()=>{ moveBanner(1);  startHeroAuto(); });
  window.addEventListener('resize', rafDebounce(()=>{
    if (bannerPer() !== bn.P) buildBanners(); else setBannerPos(false);
  }));

  // drag / swipe
  let id = null, sx = 0, sy = 0, dx = 0, dragging = false, justDragged = false;
  track.addEventListener('pointerdown', e=>{
    if (!bn.loop || (e.pointerType === 'mouse' && e.button !== 0)) return;
    id = e.pointerId; sx = e.clientX; sy = e.clientY; dx = 0; dragging = false;
  });
  track.addEventListener('pointermove', e=>{
    if (e.pointerId !== id) return;
    const mx = e.clientX - sx, my = e.clientY - sy;
    if (!dragging){
      if (Math.abs(mx) < 6 && Math.abs(my) < 6) return;
      if (Math.abs(my) > Math.abs(mx)){ id = null; return; }
      if (bn.busy){ id = null; return; }
      dragging = true; clearInterval(heroTimer);
      try{ track.setPointerCapture(id); }catch(_){}
    }
    dx = mx;
    setBannerPos(false, dx);
  });
  const end = e=>{
    if (e.pointerId !== id) return;
    id = null;
    if (!dragging) return;
    dragging = false; justDragged = true; setTimeout(()=>{ justDragged = false; }, 0);
    const far = Math.min(60, bannerStep() * 0.2);
    if (dx < -far) moveBanner(1);
    else if (dx > far) moveBanner(-1);
    else { bn.rail.style.transition = ''; setBannerPos(true); }
    startHeroAuto();
  };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
  track.addEventListener('click', e=>{ if (justDragged){ e.stopPropagation(); e.preventDefault(); } }, true);

  // tap a banner (not the Viber link one) → big view with an X to close
  track.addEventListener('click', e=>{
    const item = e.target.closest && e.target.closest('.banner-item:not(a)');
    if (!item) return;
    const img = item.querySelector('img');
    if (!img || !img.naturalWidth) return;          // picture failed to load — nothing to show
    openBannerLightbox(img.currentSrc || img.src, img.alt);
  });
  initBannerLightbox();

  // pause the auto-slide while the person is pointing at / touching the banners
  ['mouseenter','focusin'].forEach(ev => strip.addEventListener(ev, ()=> clearInterval(heroTimer)));
  ['mouseleave','focusout'].forEach(ev => strip.addEventListener(ev, startHeroAuto));
  startHeroAuto();
}

/* ---- Banner lightbox ---- */
function openBannerLightbox(src, alt){
  const box = $('#bannerLightbox'), img = $('#bannerLightboxImg');
  if (!box || !img) return;
  clearInterval(heroTimer);
  img.src = src; img.alt = alt || '';
  box.hidden = false;
  void box.offsetWidth;                                // let the fade-in run
  box.classList.add('open');
  document.body.classList.add('banner-lb-open');
  $('#bannerLightboxClose').focus({ preventScroll:true });
}
function closeBannerLightbox(){
  const box = $('#bannerLightbox');
  if (!box || box.hidden) return;
  box.classList.remove('open');
  document.body.classList.remove('banner-lb-open');
  setTimeout(()=>{ if (!box.classList.contains('open')){ box.hidden = true; $('#bannerLightboxImg').src = ''; } }, 220);
  startHeroAuto();
}
let bannerLbReady = false;
function initBannerLightbox(){
  if (bannerLbReady) return;
  bannerLbReady = true;
  const box = $('#bannerLightbox');
  if (!box) return;
  $('#bannerLightboxClose').addEventListener('click', closeBannerLightbox);
  box.addEventListener('click', e=>{ if (e.target === box) closeBannerLightbox(); });   // tap outside the picture
  document.addEventListener('keydown', e=>{ if (e.key === 'Escape') closeBannerLightbox(); });
}

function startHeroAuto(){
  clearInterval(heroTimer);
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  heroTimer = setInterval(()=> moveBanner(1), 4000);
}

/* ============ Product grid ============ */
function getFilteredProducts(){
  const filtered = PRODUCTS.filter(p=>{
    const matchCat = state.category==='all' || p.cat===state.category;
    const matchSub = !state.sub || state.category!=='household' || productSub(p)===state.sub;
    const matchQuery = !state.query || p.name.toLowerCase().includes(state.query) || p.id.toLowerCase().includes(state.query);
    return matchCat && matchSub && matchQuery;
  });
  // Products with a real uploaded photo (p.img set) go first; the rest
  // (falling back to the default img/products/ID.png convention, which may
  // still be a placeholder) come after. Sort is stable, so order within
  // each group is unchanged.
  return filtered.slice().sort((a, b) => (a.img ? 0 : 1) - (b.img ? 0 : 1));
}

function stockMeta(p){
  if (p.stock === 'out') return { cls: 'out-stock', label: 'Out of Stock' };
  if (p.stock === 'low') return { cls: 'low-stock', label: 'Low stock' };
  if (p.stock === 'untracked') return { cls: '', label: '' };
  return { cls: 'in-stock', label: 'In stock' };
}

// Renders the stock-status pill, or nothing at all for 'untracked' products —
// we only show a badge for a status staff actually verified.
function stockIndicatorHtml(p){
  const m = stockMeta(p);
  if (!m.label) return '';
  return `<div class="stock-indicator ${m.cls}">
          <span class="stock-dot"></span>
          <span class="stock-text">${m.label}</span>
        </div>`;
}

// Share icon button — only rendered on the product detail page (detailed:true),
// never on grid/carousel cards. Sits beside the primary action button.
function shareButtonHtml(id){
  return `<button class="pd-share-btn" type="button" data-share-id="${id}" aria-label="Share product" title="Share product">
    <svg viewBox="0 0 24 24" fill="none"><circle cx="18" cy="5" r="2.4" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="12" r="2.4" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="19" r="2.4" stroke="currentColor" stroke-width="1.8"/><path d="M8.1 10.6 15.9 6.4M8.1 13.4l7.8 4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
  </button>`;
}

function buyButtonHtml(id, q){
  return `<button class="pd-buy-btn" type="button" data-buy-id="${id}" data-qty="${q}">Buy now</button>`;
}

function cardActionHtml(p, opts){
  opts = opts || {};
  const detailed = !!opts.detailed;
  const qty = state.cart[p.id] || 0;
  const shareBtn = detailed ? shareButtonHtml(p.id) : '';
  const rowOpen = detailed ? '<div class="pd-action-row">' : '';
  const rowClose = detailed ? '</div>' : '';

  if (!hasPrice(p)){
    return `${rowOpen}<button class="card-add card-add-disabled card-add-noprice" type="button" disabled>
      <span class="card-add-label">Price not available</span>
    </button>${shareBtn}${rowClose}`;
  }
  if (qty > 0){
    // On the product page, keep the quantity stepper available after adding —
    // it edits the quantity that's already in the cart (data-incart).
    const cartQtySelector = detailed ? `
    <div class="pd-qty-select">
      <div class="pd-qty-label">Quantity</div>
      <div class="card-qty pd-qty" data-id="${p.id}" data-incart="1">
        <button class="qty-btn" data-dir="-1" ${qty<=1?'disabled':''}>&minus;</button>
        <span class="qty-val">${qty}</span>
        <button class="qty-btn" data-dir="1">&plus;</button>
      </div>
    </div>` : '';
    return `${cartQtySelector}
    ${rowOpen}<button class="card-add card-add-done" data-id="${p.id}">
      <span class="card-add-success">
        <span class="card-add-success-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        Added to cart
      </span>
    </button>${detailed ? buyButtonHtml(p.id, qty) : ''}${shareBtn}${rowClose}`;
  }
  if (p.stock === 'out'){
    return `${rowOpen}<button class="card-add card-add-disabled" disabled>
      <span class="card-add-label">Out of Stock</span>
    </button>${shareBtn}${rowClose}`;
  }
  const pendingQty = detailed ? (state.pendingQty[p.id] || 1) : 1;
  const qtySelector = detailed ? `
    <div class="pd-qty-select">
      <div class="pd-qty-label">Quantity</div>
      <div class="card-qty pd-qty" data-id="${p.id}">
        <button class="qty-btn" data-dir="-1" ${pendingQty<=1?'disabled':''}>&minus;</button>
        <span class="qty-val">${pendingQty}</span>
        <button class="qty-btn" data-dir="1">&plus;</button>
      </div>
    </div>` : '';
  return `${qtySelector}
  ${rowOpen}<button class="card-add" data-id="${p.id}" data-qty="${pendingQty}">
    <svg class="card-add-icon" viewBox="0 0 24 24"><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="21" r="1.4" fill="currentColor"/><circle cx="19" cy="21" r="1.4" fill="currentColor"/></svg>
    <span class="card-add-label">Add to Cart</span>
    <span class="card-add-dots"><span></span><span></span><span></span></span>
    <span class="card-add-success">
      <span class="card-add-success-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      Added to cart
    </span>
  </button>${detailed ? buyButtonHtml(p.id, pendingQty) : ''}${shareBtn}${rowClose}`;
}

// Shareable deep link for one product — opened via handleOpenParam() on load
// (?open=product&id=...), same convention as the existing ?open=cart / ?open=login links.
function productShareUrl(id){
  return `${window.location.origin}${window.location.pathname}?open=product&id=${encodeURIComponent(id)}`;
}

async function shareProduct(id){
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) return;
  const url = productShareUrl(id);

  if (navigator.share){
    try { await navigator.share({ title: toDisplayName(p.name), text: `${toDisplayName(p.name)} - ${fmt(p.price)}`, url }); }
    catch(e){ /* user backed out of the native share sheet — nothing to do */ }
    return;
  }

  try {
    await navigator.clipboard.writeText(url);
    showToast('Link copied', 'Paste it anywhere to share this product', 'success');
  } catch(e){
    // Clipboard API unavailable (old browser / insecure context) — fall back to a hidden textarea.
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Link copied', 'Paste it anywhere to share this product', 'success');
    } catch(e2){
      showToast('Could not copy link', null, 'error');
    }
    document.body.removeChild(ta);
  }
}

function bindCardSlot(slot){
  if (!slot) return;
  const addBtn = slot.classList && slot.classList.contains('card-add') ? slot : slot.querySelector && slot.querySelector('.card-add');
  const id = slot.dataset.id || (addBtn && addBtn.dataset.id);

  if (addBtn && addBtn.classList.contains('card-add-done')){
    addBtn.addEventListener('click', (e)=>{ e.stopPropagation(); removeFromCart(addBtn.dataset.id); });
  } else if (addBtn && addBtn.classList.contains('card-add-disabled')){
    // Out of stock — no action.
  } else if (addBtn){
    addBtn.addEventListener('click', (e)=>{
      e.stopPropagation();
      if (addBtn.classList.contains('loading') || addBtn.classList.contains('success')) return;
      if (CART_MAINTENANCE){ cartMaintenanceNotice(); return; }
      const qty = parseInt(addBtn.dataset.qty || '1', 10);
      const fromRect = addBtn.getBoundingClientRect();
      addBtn.classList.add('loading');
      setTimeout(()=>{
        addBtn.classList.remove('loading');
        addBtn.classList.add('success');
        setTimeout(()=>{ addToCart(addBtn.dataset.id, qty, fromRect); }, 900);
      }, 1500);
    });
  }

  const buyBtn = slot.querySelector && slot.querySelector('.pd-buy-btn');
  if (buyBtn){
    buyBtn.addEventListener('click', (e)=>{ e.stopPropagation(); buyNow(buyBtn.dataset.buyId, parseInt(buyBtn.dataset.qty || '1', 10), buyBtn); });
  }

  const removeLink = slot.classList && slot.classList.contains('card-remove-link') ? slot : slot.querySelector && slot.querySelector('.card-remove-link');
  if (removeLink){
    removeLink.addEventListener('click', (e)=>{ e.stopPropagation(); removeFromCart(removeLink.dataset.id); });
  }

  const shareBtn = slot.classList && slot.classList.contains('pd-share-btn') ? slot : slot.querySelector && slot.querySelector('.pd-share-btn');
  if (shareBtn){
    shareBtn.addEventListener('click', (e)=>{ e.stopPropagation(); shareProduct(shareBtn.dataset.shareId); });
  }

  const pdQty = slot.classList && slot.classList.contains('card-qty') ? slot : slot.querySelector && slot.querySelector('.card-qty');
  if (pdQty){
    const qId = pdQty.dataset.id || id;
    const container = slot.classList && slot.classList.contains('card-action-slot') ? slot : pdQty.closest('.card-action-slot');
    pdQty.querySelectorAll('.qty-btn').forEach(b=>{
      b.addEventListener('click', (e)=>{
        e.stopPropagation();
        const dir = parseInt(b.dataset.dir, 10);
        if (pdQty.dataset.incart){
          // Already in cart: change the real cart quantity (re-renders the slot).
          if (dir < 0 && (state.cart[qId] || 0) <= 1) return;
          changeQty(qId, dir);
          return;
        }
        const next = (state.pendingQty[qId] || 1) + dir;
        state.pendingQty[qId] = Math.max(1, next);
        if (container){
          const p = PRODUCTS.find(p=>p.id===qId);
          container.innerHTML = cardActionHtml(p, { detailed: true }).trim();
          bindCardSlot(container);
        }
      });
    });
  }
}

function refreshCardSlot(id, detailed){
  // Update every instance of this product's action controls on the page —
  // it can appear in the main grid, the product detail view, and the
  // similar-products strip all at once.
  const olds = $$(`.card-action-slot[data-id="${id}"]`);
  if (!olds.length) return;
  const p = PRODUCTS.find(p=>p.id===id);
  olds.forEach(old=>{
    const isDetailed = typeof detailed === 'boolean' ? detailed : old.classList.contains('pd-actions');
    // The "Added to cart" confirmation (.success) and the final "done" state look
    // identical, so swap them silently. Replaying the fade/scale-in here made the
    // button blink and the check mark show up a beat after its circle.
    const wasSuccess = !!old.querySelector('.card-add.success');
    old.innerHTML = cardActionHtml(p, { detailed: isDetailed }).trim();
    if (wasSuccess) old.classList.remove('swap-in');
    else old.classList.add('swap-in');
    bindCardSlot(old);
  });
}

function productCardHtml(p){
  return `
    <div class="product-card" data-id="${p.id}">
      <div class="card-media">
        ${newBadgeHtml(p)}
        <span class="img-skel" aria-hidden="true"></span>
        <img class="card-img" src="${productImg(p)}" alt="${p.name}" loading="lazy" decoding="async" onerror="this.classList.add('img-missing')">
      </div>
      <div class="card-body">
        ${stockIndicatorHtml(p)}
        <div class="card-title">${titleDisplayName(p)}</div>
        <div class="card-code">${p.id}</div>
        <div class="card-meta">
          ${packingMetaHtml(p, 'card-unit')}
          <div class="card-price">${fmt(p.price)}</div>
        </div>
        <div class="card-action-slot" data-id="${p.id}">${cardActionHtml(p)}</div>
      </div>
    </div>
  `;
}

function bindProductCardClicks(container){
  $$('.product-card', container).forEach(card=>{
    card.addEventListener('click', (e)=>{
      if (e.target.closest('.card-add, .card-qty, .card-remove-link')) return;
      openProductView(card.dataset.id);
    });
  });
}

/* ============ Customer-facing "Packing" display ============
   Admin still sees the raw Pack/Unit fields (Carton / 1 x 4) in the
   dashboard — see admin.js. Customers see a simplified line instead:
   a small box icon + "Packing: 4 x 5000ml", derived from the product's
   `unit` field ("1 x 4" -> 4 pcs/carton) and the size embedded in the
   product name ("...5000 ML...").                                    */
const PACKING_ICON_SVG = '<svg class="packing-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8.5 12 4 3 8.5"/><path d="M21 8.5v7L12 20l-9-4.5v-7"/><path d="M12 20v-7.5"/><path d="M21 8.5 12 12.5 3 8.5"/></svg>';

/* ============ Customer-facing product name casing ============
   Product names are stored ALL CAPS in Supabase (supplier convention).
   Displaying them Title Case instead reads calmer and less "shouty" —
   used everywhere the name is shown to a shopper. The raw ALL CAPS
   value is left untouched in state/DB; this only affects the label. */
function toDisplayName(name){
  if (!name) return '';
  return String(name)
    .toLowerCase()
    .replace(/(^|[\s\-\(\/])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
}

function parsePackingInfo(p){
  // Pieces per carton from unit strings like "1 x 4"
  let pcs = null;
  if (p.unit) {
    const m = String(p.unit).match(/(\d+)\s*[x×]\s*(\d+)/i);
    if (m) pcs = parseInt(m[2], 10);
  }
  // Size embedded in the product name, e.g. "5000 ML", "180 GRAM", "3.6 L"
  let size = null;
  if (p.name) {
    const m = String(p.name).match(/(\d+(?:\.\d+)?)\s*(ML|MILLILITERS?|GRAMS?|G|KG|LITERS?|L)\b\.?/i);
    if (m) {
      let unit = m[2].toUpperCase();
      if (unit.startsWith('ML') || unit.startsWith('MILLI')) unit = 'ml';
      else if (unit.startsWith('GRAM') || unit === 'G') unit = 'g';
      else if (unit === 'KG') unit = 'kg';
      else if (unit.startsWith('L')) unit = 'l';
      size = `${m[1]}${unit}`;
    }
  }
  if (pcs && size) return `${pcs} x ${size}`;
  if (size) return size;
  return null;
}

function packingMetaHtml(p, unitClass){
  const packing = parsePackingInfo(p);
  if (packing) {
    return `<div class="${unitClass} packing"><small class="packing-label">${PACKING_ICON_SVG}<span>Packing</span></small><strong>${packing}</strong></div>`;
  }
  // Fallback for the rare product where neither a pack size nor a unit
  // count could be parsed — show the raw fields rather than nothing.
  return `<div class="${unitClass}"><small>${p.pack || ''}</small><strong>${p.unit || ''}</strong></div>`;
}

// Strips the size (e.g. "3800 ML.") and the "(1 X 4) CTN" / "(PUMP 1 X 2)"
// packing annotation out of the raw name — only used for the card/detail
// title, where that same info is already shown right below in the
// Packing badge, so keeping it in the title too is just clutter.
function cleanProductName(name){
  if (!name) return '';
  let s = String(name);
  // Trailing "(1 X 4) CTN" / ", (1 X 24) CTN" / "(PUMP 1 X 2)"
  s = s.replace(/\s*,?\s*\(?\s*(?:pump\s*)?\d+\s*[x×]\s*\d+\s*\)?\s*(?:ctn\b\.?)?\s*$/i, '');
  // Embedded size, e.g. "3800 ML.", "180 GRAM." — plus a trailing dash/comma
  // separator so words on either side don't collide.
  s = s.replace(/\s*\b\d+(?:\.\d+)?\s*(?:ML|MILLILITERS?|GRAMS?|G|KG|LITERS?|L)\b\.?\s*[-,]?\s*/i, ' ');
  return s.replace(/\s{2,}/g, ' ').replace(/^[\s,-]+|[\s,-]+$/g, '').trim();
}

// Title-cased name for spots where the Packing badge is also shown
// (product card, product detail) — everywhere else keeps the full name.
function titleDisplayName(p){
  return toDisplayName(cleanProductName(p.name));
}

function productImg(p){
  // Some products (e.g. specific brand scents/variants) ship with a real
  // photo already placed at a custom path — use that if set on the product.
  if (p.img) return p.img;
  // Default placeholder path convention — drop matching files in
  // img/products/ (e.g. img/products/MZ001.png) and they'll show automatically.
  // Falls back to the emoji if the file isn't there yet.
  return `img/products/${p.id}.png`;
}

/* ============ Offers: strip + popup ============
   HOW TO ADD A NEW OFFER: copy the last object in BUNDLE_OFFERS, give it a new id / dates / image / details and
   add it to the list. The newest offer is shown in full; every older offer stays available as a dropdown
   (name only) that opens to the full details. An ended offer is never removed - it just shows "Offer ended".
   Dates use Maldives time (+05:00). */
const BUNDLE_OFFERS = [
  {
    id: 'bundle-dec-2026',
    name: 'Bundle Price Offer',
    strip: ['Bundle', 'Price'],                    // the two lines shown in the red strip on the home page
    start: '2026-12-05T00:00:00+05:00',
    ends:  '2026-12-30T23:59:59+05:00',
    image: 'img/offers/bundle-sale.webp',
    alt: 'Bundle sale price: MVR 365. Regular price MVR 512. Sale period until December 30, 2026.',
    intro: 'Get your housekeeping essentials at an AMAZING PRICE with MAZI GENERAL TRADE! 🧺✨',
    deal: '🔥 7 essentials for only',
    price: 'MVR 365.66',
    regular: 'MVR 512.00',
    save: '🎉 SAVE MVR 146.34',
    includesTitle: '🛒 Your bundle includes',
    items: [
      ['🧺', 'Sanzoft Laundry Liquid Detergent 2000ml', '1 pc'],
      ['🌸', 'Sanzoft Fabric Softener 3800ml', '1 pc'],
      ['🌹', 'Carefor Air Freshener Gel 180g', '1 pc'],
      ['🧹', 'Daiwa Floor Cleaner 900ml', '1 pc'],
      ['🍋', 'Daiwa Dishwashing Liquid 800ml', '1 pc'],
      ['✨', 'Daiwa Glass Cleaner 600ml', '1 pc'],
      ['🧼', 'Daiwa Liquid Hand Soap 500ml', '1 pc']
    ],
    showroom: '📍 Visit our showroom at Maafannu, Malé',
    phone: '9291600',
    phoneTel: '+9609291600',
    cta: '📩 Message or call us now to secure your bundle!',
    viber: "Hi! I'd like to inquire about the Bundle Sale Price (MVR 365)."
  }
  /*__OFFERS_END__*/
];

const OFFERS = { list: [], primary: null, sig: '', open: new Set(), rerender: null };

function offerStatus(o, now){ return now < o.startMs ? 'upcoming' : (now <= o.endMs ? 'active' : 'ended'); }
// Featured offer = newest running offer; else the next upcoming one; else the most recently ended one.
function pickPrimaryOffer(list, now){
  const act = list.filter(o => offerStatus(o, now) === 'active').sort((a, b) => b.startMs - a.startMs);
  if (act.length) return act[0];
  const up = list.filter(o => offerStatus(o, now) === 'upcoming').sort((a, b) => a.startMs - b.startMs);
  if (up.length) return up[0];
  return list.slice().sort((a, b) => b.endMs - a.endMs)[0] || null;
}
function offerDate(ms){
  try { return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Indian/Maldives' }); }
  catch (e) { return new Date(ms).toDateString(); }
}
function offerHuman(sec){
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (d ? d + 'd ' : '') + h + 'h ' + m + 'm ' + s + 's';
}
function offerViberHref(o){
  const draft = encodeURIComponent(o.viber || '').replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  const num = encodeURIComponent(o.phoneTel || '+9609291600');
  return 'viber://chat?number=' + num + '&draft=' + draft;
}
function offerDetailsHtml(o){
  const e = escapeHtml;
  const li = (o.items || []).map(i => `<li><span>${e(i[0])}</span><span>${e(i[1])}</span><em>${e(i[2] || '')}</em></li>`).join('');
  const contact = [
    o.showroom ? `<div>${e(o.showroom)}</div>` : '',
    o.phone ? `<div>📞 Call/Viber: <a href="tel:${e(o.phoneTel || o.phone)}">${e(o.phone)}</a></div>` : '',
    o.cta ? `<div class="bd-cta">${e(o.cta)}</div>` : ''
  ].join('');
  return `<aside class="bundle-details" aria-label="${e(o.name)} details">
    ${o.intro ? `<p class="bd-intro">${e(o.intro)}</p>` : ''}
    ${o.deal ? `<p class="bd-deal">${e(o.deal)}</p>` : ''}
    <div class="bd-prices"><span class="bd-now">${e(o.price)}</span>${o.regular ? `<span class="bd-was">${e(o.regular)}</span>` : ''}</div>
    ${o.save ? `<div class="bd-save">${e(o.save)}</div>` : ''}
    ${li ? `<h3 class="bd-title">${e(o.includesTitle || 'Includes')}</h3><ul class="bd-list">${li}</ul>` : ''}
    ${contact ? `<div class="bd-contact">${contact}</div>` : ''}
  </aside>`;
}
// One offer = poster + (Viber button | "ended" pill) on the left, details on the right.
function offerCardHtml(o, now){
  const e = escapeHtml, ended = offerStatus(o, now) === 'ended';
  const action = ended
    ? `<div class="bundle-viber is-off" aria-disabled="true"><span>This offer has ended</span></div>`
    : `<a class="bundle-viber" href="${e(offerViberHref(o))}" target="_blank" rel="noopener"><span>Click here to inquire on Viber</span></a>`;
  return `<div class="bundle-main">
      <div class="bundle-poster${ended ? ' is-ended' : ''}">
        <img class="bundle-img" src="${e(o.image)}" alt="${e(o.alt || o.name)}" decoding="async">
        ${ended ? '<span class="bundle-ribbon">Offer ended</span>' : ''}
      </div>
      ${action}
    </div>
    ${offerDetailsHtml(o)}`;
}

function initFlashSale(){
  const box = $('#flashSale');
  OFFERS.list = BUNDLE_OFFERS
    .map(o => Object.assign({}, o, { startMs: Date.parse(o.start || ''), endMs: Date.parse(o.ends || '') }))
    .filter(o => !isNaN(o.endMs))
    .map(o => { if (isNaN(o.startMs)) o.startMs = 0; return o; });
  if (!box || !OFFERS.list.length) { if (box) box.hidden = true; return; }

  const dEl = $('#fsD'), hEl = $('#fsH'), mEl = $('#fsM'), sEl = $('#fsS'), stEl = $('#fsState');
  const lines = box.querySelectorAll('.fs-title > span'), dateEl = box.querySelector('.fs-date');
  const bm = { box: $('#bmTimer'), title: $('#bmTitle'), d: $('#bmD'), h: $('#bmH'), m: $('#bmM'), s: $('#bmS'), st: $('#bmState') };
  const pad = n => String(n).padStart(2, '0');
  let timer = null;

  // Text / state that only changes when an offer starts, ends or a newer offer takes over.
  function paintStatic(p, st){
    if (lines[0]) lines[0].textContent = (p.strip && p.strip[0]) || p.name;
    if (lines[1]) lines[1].textContent = (p.strip && p.strip[1]) || '';
    if (dateEl) dateEl.textContent = (st === 'upcoming' ? 'From ' + offerDate(p.startMs) : 'Until ' + offerDate(p.endMs));
    box.classList.toggle('is-ended', st === 'ended');
    box.setAttribute('aria-label', st === 'ended' ? p.name + ' ended' : p.name + ', until ' + offerDate(p.endMs));
    if (bm.title) bm.title.textContent = p.name;
    if (bm.box) bm.box.classList.toggle('is-ended', st === 'ended');
  }

  function tick(){
    const now = Date.now();
    const p = pickPrimaryOffer(OFFERS.list, now);
    OFFERS.primary = p;
    const st = offerStatus(p, now);
    const sig = OFFERS.list.map(o => o.id + ':' + offerStatus(o, now)).join('|') + '#' + p.id;
    if (sig !== OFFERS.sig) { OFFERS.sig = sig; paintStatic(p, st); if (OFFERS.rerender) OFFERS.rerender(); }

    if (st !== 'ended') {
      const label = st === 'upcoming' ? 'Starts in' : 'Ends in';
      const t = Math.max(0, Math.floor(((st === 'upcoming' ? p.startMs : p.endMs) - now) / 1000));
      const D = pad(Math.floor(t / 86400)), H = pad(Math.floor((t % 86400) / 3600)), M = pad(Math.floor((t % 3600) / 60)), S = pad(t % 60);
      if (stEl) stEl.textContent = label;
      dEl.textContent = D; hEl.textContent = H; mEl.textContent = M; sEl.textContent = S;
      if (bm.box) { bm.st.textContent = label; bm.d.textContent = D; bm.h.textContent = H; bm.m.textContent = M; bm.s.textContent = S; }
    }
    // small text timers inside the dropdown offers
    document.querySelectorAll('[data-cd]').forEach(el => {
      const s = +el.dataset.cdStart, en = +el.dataset.cdEnd;
      el.textContent = now < s ? 'Starts in ' + offerHuman(Math.floor((s - now) / 1000))
        : now <= en ? 'Ends in ' + offerHuman(Math.floor((en - now) / 1000)) : 'Offer ended';
    });
    // nothing left to count down to -> stop the clock (ended offers stay visible)
    if (!OFFERS.list.some(o => offerStatus(o, now) !== 'ended')) { clearInterval(timer); timer = null; }
  }
  tick();
  timer = setInterval(tick, 1000);
}

/* ============ Bundle offers popup ("See Offers" button) ============ */
function initBundlePoster(){
  const btn = $('#fsOpenBundle'), modal = $('#bundleModal');
  if (!btn || !modal) return;
  const host = $('#bundlePrimary'), pastHost = $('#bundlePast');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const e = escapeHtml;
  let closeTimer = null;

  function render(){
    const now = Date.now(), p = OFFERS.primary || pickPrimaryOffer(OFFERS.list, now);
    if (!p) return;
    const others = OFFERS.list.filter(o => o !== p).sort((a, b) => b.startMs - a.startMs);
    modal.classList.toggle('has-past', others.length > 0);
    host.innerHTML = offerCardHtml(p, now);
    if (!others.length) { pastHost.hidden = true; pastHost.innerHTML = ''; return; }
    const allEnded = others.every(o => offerStatus(o, now) === 'ended');
    pastHost.hidden = false;
    pastHost.innerHTML = `<h3 class="bp-title">${allEnded ? (others.length > 1 ? 'Previous offers' : 'Previous offer') : 'Other offers'}</h3>` +
      others.map(o => {
        const st = offerStatus(o, now), open = OFFERS.open.has(o.id);
        const badge = st === 'ended' ? 'Ended ' + offerDate(o.endMs) : st === 'active' ? 'Ends ' + offerDate(o.endMs) : 'Starts ' + offerDate(o.startMs);
        return `<div class="bp-item${open ? ' open' : ''}" data-offer="${e(o.id)}">
          <button type="button" class="bp-head" aria-expanded="${open}" aria-controls="bp-${e(o.id)}">
            <span class="bp-name">${e(o.name)}</span>
            <span class="bp-badge${st === 'ended' ? '' : ' is-live'}">${e(badge)}</span>
            <svg class="bp-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="bp-panel" id="bp-${e(o.id)}" role="region"><div class="bp-inner"><div class="bp-body">${st === 'ended' ? '' : `<div class="bd-mini" data-cd data-cd-start="${o.startMs}" data-cd-end="${o.endMs}"></div>`}<div class="bundle-card">${offerCardHtml(o, now)}</div></div></div></div>
        </div>`;
      }).join('');
  }
  OFFERS.rerender = () => { if (!modal.hidden) render(); };

  const open = () => {
    clearTimeout(closeTimer);
    render();                                     // build the content first so it animates in
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    void modal.offsetWidth;                       // let the start state paint, then animate in
    modal.classList.add('open');
    const c = modal.querySelector('.bundle-close'); if (c) c.focus({ preventScroll:true });
  };
  const close = () => {
    if (modal.hidden || !modal.classList.contains('open')) return;
    modal.classList.remove('open');               // animate out
    document.body.style.overflow = '';
    closeTimer = setTimeout(() => { modal.hidden = true; btn.focus({ preventScroll:true }); }, reduce ? 0 : 260);
  };
  btn.addEventListener('click', open);
  modal.addEventListener('click', ev => {
    const head = ev.target.closest('.bp-head');
    if (head) {                                   // dropdown: tap the name to show / hide the full details
      const item = head.closest('.bp-item'), id = item.dataset.offer;
      const on = !item.classList.contains('open');
      item.classList.toggle('open', on);
      head.setAttribute('aria-expanded', String(on));
      if (on) OFFERS.open.add(id); else OFFERS.open.delete(id);
      if (on) setTimeout(() => item.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }), reduce ? 0 : 320);
      return;
    }
    if (ev.target === modal || ev.target.classList.contains('bundle-scroll') || ev.target.classList.contains('bundle-content') || ev.target.closest('.bundle-close')) close();
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
}

/* ============ Popular products preview (home redesign) ============ */
function renderPopularProducts(){
  const grid = $('#popularProductsGrid');
  if (!grid) return;
  // Prefer in-stock items that already have a real photo, so the preview
  // never leans on the placeholder/emoji path; falls back to any in-stock
  // item if fewer than 4 photographed products exist yet.
  // Pinned first, in this order (shown even when out of stock). Edit this list to change them.
  const FEATURED_IDS = ['606SZ000501', '606SZ000301', '607BN00201'];
  const featured = FEATURED_IDS.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
  const isFeatured = p => FEATURED_IDS.includes(p.id);
  const withPhotos = PRODUCTS.filter(p => p.img && p.stock !== 'out' && !isFeatured(p));
  const rest = PRODUCTS.filter(p => !p.img && p.stock !== 'out' && !isFeatured(p));
  // 12 cards so the row always runs past the edge of even a wide desktop
  // screen instead of ending early with an empty gap on the right.
  const picks = [...featured, ...withPhotos, ...rest].slice(0, 12);
  grid.innerHTML = picks.map(p => productCardHtml(p)).join('');
  $$('.card-action-slot', grid).forEach(bindCardSlot);
  bindProductCardClicks(grid);
  markLoadedImages(grid);
}

function renderSkeletons(count = 8){
  $('#emptyState').hidden = true;
  $('#productGrid').style.display = 'grid';
  $('#productGrid').innerHTML = Array.from({length: count}).map(() => `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton-media"></div>
      <div class="skeleton-body">
        <div class="skeleton-line sm"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
        <div class="skeleton-btn"></div>
      </div>
    </div>
  `).join('');
}

// Product photos: the soft skeleton tile sits on top of each photo until it has really loaded
// (lazy images load as you scroll to them). Handled once for the whole page, so it also
// covers cards that are re-rendered later.
function markImgLoaded(img){
  const box = img && img.parentNode;
  if (box && box.classList && (box.classList.contains('card-media') || box.classList.contains('pd-media'))){
    box.classList.add('is-loaded');
  }
}
document.addEventListener('load',  e => { if (e.target && e.target.tagName === 'IMG') markImgLoaded(e.target); }, true);
document.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') markImgLoaded(e.target); }, true);
// Safety net for images that finished before the listener could see them.
function markLoadedImages(root){
  (root || document).querySelectorAll('.card-media .card-img, .pd-media img').forEach(img => {
    if (img.complete) markImgLoaded(img);
  });
}

// Shows the skeleton grid for a moment, then the real products. Used for the first load / reload
// and when switching category — not for silent refreshes (stock / currency), which update in place.
let catalogLoadTimer = null;
const CATALOG_LOADING_DELAY = 380;
function renderProductsLoading(delay){
  clearTimeout(catalogLoadTimer);
  renderProducts();                       // updates the heading + result count right away
  renderSkeletons(8);                     // …while the grid itself shows the skeleton
  catalogLoadTimer = setTimeout(()=>{
    catalogLoadTimer = null;
    renderProducts();
  }, delay == null ? CATALOG_LOADING_DELAY : delay);
}

function renderProducts(){
  updateHeroSearchBar();
  const list = getFilteredProducts();
  const catName = state.category==='all' ? 'All Products' : CATEGORIES.find(c=>c.id===state.category)?.name || 'All Products';
  const subName = (state.category==='household' && state.sub) ? (HOUSEHOLD_SUBS.find(s=>s.id===state.sub)||{}).name : '';
  $('#sectionTitle').textContent = state.query ? `Results for "${state.query}"` : (subName || catName);
  $('#sectionTitle').classList.toggle('is-search-title', !!state.query);
  $('#resultCount').textContent = `${list.length} item${list.length!==1?'s':''}`;

  $('#emptyState').textContent = (subName && !state.query) ? 'New products coming soon.' : 'No products found.';
  $('#emptyState').hidden = list.length !== 0;
  $('#productGrid').style.display = list.length === 0 ? 'none' : 'grid';

  $('#productGrid').innerHTML = list.map(p => productCardHtml(p)).join('');

  $$('#productGrid .card-action-slot').forEach(bindCardSlot);
  bindProductCardClicks($('#productGrid'));
  markLoadedImages($('#productGrid'));
}

/* ============ Product detail view ============ */
function renderProductDetail(p){
  $('#productDetailCard').innerHTML = `
    <div class="pd-media">
      ${newBadgeHtml(p)}
      <span class="img-skel" aria-hidden="true"></span>
      <img src="${productImg(p)}" alt="${p.name}" onerror="this.classList.add('img-missing')" onclick="openImageQuickView('${productImg(p)}','${p.name.replace(/'/g,"\\'")}')">
    </div>
    <div class="pd-info">
      <div>
        ${stockIndicatorHtml(p)}
        <div class="pd-title">${titleDisplayName(p)}</div>
        <div class="pd-code">${p.id}</div>
      </div>
      <div class="pd-divider"></div>
      <div class="pd-meta">
        ${packingMetaHtml(p, 'pd-unit')}
        <div class="pd-price">${fmt(p.price)}</div>
      </div>
      <div class="pd-divider"></div>
      <div class="pd-actions card-action-slot" data-id="${p.id}">${cardActionHtml(p, { detailed: true })}</div>
    </div>
  `;
  markLoadedImages($('#productDetailCard'));
  bindCardSlot($('#productDetailCard .pd-actions'));
}

// "Similar Products" carousel (max 8).
// 1) products in the SAME sub-category (same grouping as the category page, productSub)
// 2) then the rest of the same main category to fill the carousel
function getSimilarProducts(p){
  const sub = productSub(p);
  const others = PRODUCTS.filter(x => x.cat === p.cat && x.id !== p.id);
  const same = sub ? others.filter(x => productSub(x) === sub) : [];
  const rest = others.filter(x => !same.includes(x));
  return same.concat(rest).slice(0, 8);
}
function renderSimilarProducts(p){
  const similar = getSimilarProducts(p);
  const section = $('#similarProductsSection');
  if (!similar.length){ section.hidden = true; return; }
  section.hidden = false;
  $('#similarProductsGrid').innerHTML = similar.map(x => productCardHtml(x)).join('');
  $$('#similarProductsGrid .card-action-slot').forEach(bindCardSlot);
  bindProductCardClicks($('#similarProductsGrid'));
  $('#similarProductsGrid').scrollLeft = 0;
  updateSimilarCarouselArrows();
}
function updateSimilarCarouselArrows(){
  const track = $('#similarProductsGrid');
  const prevBtn = $('#similarPrevBtn');
  const nextBtn = $('#similarNextBtn');
  if (!track || !prevBtn || !nextBtn) return;
  prevBtn.disabled = track.scrollLeft <= 4;
  nextBtn.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 4;
}
function scrollSimilarCarousel(dir){
  const track = $('#similarProductsGrid');
  if (!track) return;
  const card = track.querySelector('.product-card');
  const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 16;
  const cardW = card ? card.getBoundingClientRect().width : 220;
  const step = cardW + gap;
  // move one "page" of whole cards (how many fit depends on the track width)
  const per = Math.max(1, Math.floor((track.clientWidth + gap) / step));
  track.scrollBy({ left: dir * step * per, behavior: 'smooth' });
}

function renderOtherProducts(p){
  // "Other Products" = everything that is neither the product being viewed nor
  // already shown in Similar Products. (Previously it only used OTHER categories,
  // so it stayed empty while every product lives in a single category.)
  const similarIds = new Set(getSimilarProducts(p).map(x => x.id));
  const pool = shuffleArray(PRODUCTS.filter(x => x.id !== p.id && !similarIds.has(x.id)));
  state.otherProductsPool = pool;
  state.otherProductsShown = [];
  const section = $('#otherProductsSection');
  if (!pool.length){ section.hidden = true; return; }
  section.hidden = false;
  $('#otherProductsGrid').innerHTML = '';
  loadMoreOtherProducts(Infinity);
}
function loadMoreOtherProducts(count = 4){
  const pool = state.otherProductsPool || [];
  const shown = state.otherProductsShown || [];
  const next = pool.filter(x => !shown.includes(x.id)).slice(0, count);
  if (!next.length) return;
  state.otherProductsShown = shown.concat(next.map(x=>x.id));
  $('#otherProductsGrid').insertAdjacentHTML('beforeend', next.map(x => productCardHtml(x)).join(''));
  $$('#otherProductsGrid .card-action-slot').forEach(bindCardSlot);
  bindProductCardClicks($('#otherProductsGrid'));
}
function shuffleArray(arr){
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ===== Product view navigation stack =====
   Tapping a Similar/Other product from inside the product page now goes
   one level deeper. Back (arrow, phone back button, browser back) steps
   back through each product in order, restoring the scroll position, and
   only after the first product does it return to wherever the customer
   came from (home, category, search, etc.). Each level is a history
   entry, so the phone's back gesture behaves the same as the arrow. */
const pvNav = { stack: [], scroll: [], ignorePop: false };

function pvIsOpen(){
  const el = $('#productView');
  return !!(el && el.classList.contains('open'));
}
// Snapshot of the product page as it looks right now, so a product-to-product
// move can slide exactly like the first open/close does.
function pvGhost(el, z){
  const g = el.cloneNode(true);
  g.removeAttribute('id');
  g.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  g.setAttribute('aria-hidden', 'true');
  g.inert = true;
  g.classList.add('open', 'pv-ghost');
  g.style.cssText = 'transition:none;transform:translateX(0);pointer-events:none;z-index:' + z + ';';
  document.body.appendChild(g);
  g.scrollTop = el.scrollTop;
  return g;
}
function pvClearGhosts(){
  document.querySelectorAll('.pv-ghost').forEach(g=>g.remove());
}
// dir: 'forward' (new product slides in from the right) or 'back'
// (current product slides out to the right). Same motion as open/close.
function pvShow(id, scrollTop, dir){
  const p = PRODUCTS.find(p=>String(p.id)===String(id));
  if (!p) return false;
  const el = $('#productView');
  const animate = !!dir && pvIsOpen();
  pvClearGhosts();
  const ghost = animate ? pvGhost(el, dir === 'back' ? 211 : 209) : null;
  state.currentProductId = p.id;
  renderProductDetail(p);
  renderSimilarProducts(p);
  renderOtherProducts(p);
  closeOtherFullScreenViews('productView');
  el.classList.add('open');
  document.body.style.overflow = 'hidden';
  el.scrollTop = scrollTop || 0;
  if (ghost){
    const dur = 400;
    if (dir === 'forward'){
      el.style.transition = 'none';
      el.style.transform = 'translateX(100%)';
      void el.offsetWidth;
      el.style.transition = '';
      el.style.transform = '';
    } else {
      void ghost.offsetWidth;
      ghost.style.transition = 'transform .4s var(--ease-glass)';
      ghost.style.transform = 'translateX(100%)';
    }
    setTimeout(()=>ghost.remove(), dur + 60);
  }
  return true;
}
function openProductView(id){
  const p = PRODUCTS.find(p=>String(p.id)===String(id));
  if (!p) return;
  const el = $('#productView');
  if (pvIsOpen() && pvNav.stack.length){
    // Going deeper: remember where we were scrolled on the current product.
    pvNav.scroll[pvNav.stack.length - 1] = el.scrollTop;
    pvNav.stack.push(p.id);
    pvNav.scroll.push(0);
    history.pushState({ mziPv: pvNav.stack.length }, '');
  } else {
    pvNav.stack = [p.id];
    pvNav.scroll = [0];
    history.pushState({ mziPv: 1 }, '');
  }
  pvShow(p.id, 0, pvNav.stack.length > 1 ? 'forward' : null);
}
// Fully hides the view without touching history (used by popstate/resets).
function pvHideNow(){
  pvClearGhosts();
  const el = $('#productView');
  if (el) el.classList.remove('open');
  document.body.style.overflow = '';
  pvNav.stack = [];
  pvNav.scroll = [];
}
// Back arrow: one step back. History drives the actual change.
function closeProductView(){
  if (history.state && history.state.mziPv){
    history.back();
  } else {
    pvHideNow();
  }
}
window.addEventListener('popstate', (e)=>{
  if (pvNav.ignorePop){ pvNav.ignorePop = false; return; }
  const depth = e.state && e.state.mziPv;
  if (depth && pvNav.stack.length >= depth){
    pvNav.stack.length = depth;
    pvNav.scroll.length = depth;
    pvShow(pvNav.stack[depth - 1], pvNav.scroll[depth - 1] || 0, 'back');
  } else if (pvIsOpen() || pvNav.stack.length){
    pvHideNow();
  }
});

// Full, uncropped image — opened by tapping the product photo, since
// .pd-media/.card-media use object-fit:cover and can crop tall/wide shots.
// Supports pinch-to-zoom, mouse wheel zoom, double-tap/double-click zoom,
// and drag-to-pan once zoomed in.
const ivState = { zoom:1, panX:0, panY:0, pinchStartDist:0, pinchStartZoom:1, pointers:new Map(), dragging:false, dragStartX:0, dragStartY:0, panStartX:0, panStartY:0 };
const IV_MAX_ZOOM = 4, IV_MIN_ZOOM = 1;

function openImageQuickView(src, alt){
  // Opens on top of the product detail page, which already locks body
  // scroll — leave that alone so closing this doesn't unlock it early.
  const img = $('#imageViewImg');
  img.src = src;
  img.alt = alt || '';
  ivResetZoom(false);
  $('#imageView').classList.add('open');
}
function closeImageQuickView(){
  $('#imageView').classList.remove('open');
  ivResetZoom(false);
}
function ivResetZoom(animate){
  const img = $('#imageViewImg');
  ivState.zoom = 1; ivState.panX = 0; ivState.panY = 0;
  img.classList.toggle('iv-animate', animate !== false);
  ivApplyTransform();
}
function ivApplyTransform(){
  const img = $('#imageViewImg');
  img.style.transform = `translate(${ivState.panX}px, ${ivState.panY}px) scale(${ivState.zoom})`;
  $('#imageView').classList.toggle('is-zoomed', ivState.zoom > 1.01);
}
function ivClampZoom(z){ return Math.min(IV_MAX_ZOOM, Math.max(IV_MIN_ZOOM, z)); }
function ivClampPan(){
  // Keep the image from being dragged completely off-screen once zoomed.
  const wrap = $('.image-view-wrap');
  const img = $('#imageViewImg');
  const maxX = Math.max(0, (img.clientWidth * ivState.zoom - wrap.clientWidth) / 2);
  const maxY = Math.max(0, (img.clientHeight * ivState.zoom - wrap.clientHeight) / 2);
  ivState.panX = Math.min(maxX, Math.max(-maxX, ivState.panX));
  ivState.panY = Math.min(maxY, Math.max(-maxY, ivState.panY));
}

function bindImageQuickViewZoom(){
  const wrap = $('.image-view-wrap');
  const img = $('#imageViewImg');
  if (!wrap || !img) return;

  // Tap the dark area around the photo (when not zoomed in) or press Esc → close, like the banner lightbox
  wrap.addEventListener('click', (e)=>{
    if (e.target === wrap && ivState.zoom <= 1.01) closeImageQuickView();
  });
  document.addEventListener('keydown', (e)=>{
    if (e.key === 'Escape' && $('#imageView').classList.contains('open')) closeImageQuickView();
  });

  // Mouse wheel / trackpad zoom (desktop)
  wrap.addEventListener('wheel', (e)=>{
    e.preventDefault();
    img.classList.remove('iv-animate');
    ivState.zoom = ivClampZoom(ivState.zoom + (e.deltaY < 0 ? 0.25 : -0.25));
    if (ivState.zoom <= 1) { ivState.panX = 0; ivState.panY = 0; }
    ivClampPan();
    ivApplyTransform();
  }, { passive:false });

  // Double-click / double-tap to toggle zoom
  let lastTap = 0;
  function toggleZoomAt(){
    img.classList.add('iv-animate');
    if (ivState.zoom > 1) { ivState.zoom = 1; ivState.panX = 0; ivState.panY = 0; }
    else { ivState.zoom = 2.5; }
    ivApplyTransform();
  }
  wrap.addEventListener('dblclick', toggleZoomAt);
  wrap.addEventListener('touchend', ()=>{
    const now = Date.now();
    if (now - lastTap < 300) toggleZoomAt();
    lastTap = now;
  });

  // Pinch-to-zoom + drag-to-pan via Pointer Events (covers touch and mouse)
  wrap.addEventListener('pointerdown', (e)=>{
    ivState.pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if (ivState.pointers.size === 1 && ivState.zoom > 1){
      ivState.dragging = true;
      ivState.dragStartX = e.clientX; ivState.dragStartY = e.clientY;
      ivState.panStartX = ivState.panX; ivState.panStartY = ivState.panY;
      img.classList.remove('iv-animate');
    } else if (ivState.pointers.size === 2){
      ivState.dragging = false;
      const pts = [...ivState.pointers.values()];
      ivState.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      ivState.pinchStartZoom = ivState.zoom;
      img.classList.remove('iv-animate');
    }
  });
  wrap.addEventListener('pointermove', (e)=>{
    if (!ivState.pointers.has(e.pointerId)) return;
    ivState.pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if (ivState.pointers.size === 2){
      const pts = [...ivState.pointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (ivState.pinchStartDist > 0){
        ivState.zoom = ivClampZoom(ivState.pinchStartZoom * (dist / ivState.pinchStartDist));
        ivClampPan();
        ivApplyTransform();
      }
    } else if (ivState.dragging){
      ivState.panX = ivState.panStartX + (e.clientX - ivState.dragStartX);
      ivState.panY = ivState.panStartY + (e.clientY - ivState.dragStartY);
      ivClampPan();
      ivApplyTransform();
    }
  });
  function endPointer(e){
    ivState.pointers.delete(e.pointerId);
    ivState.dragging = false;
    ivState.pinchStartDist = 0;
    if (ivState.zoom <= 1){ ivState.zoom = 1; ivState.panX = 0; ivState.panY = 0; ivApplyTransform(); }
  }
  wrap.addEventListener('pointerup', endPointer);
  wrap.addEventListener('pointercancel', endPointer);
  wrap.addEventListener('pointerleave', endPointer);
}

// "Rise" mode: panels opened from the bottom nav slide UP from the bottom edge and
// slide back DOWN when closed. Every other way of opening them keeps the normal
// slide-from-the-right. The class is flipped with transitions switched off so the
// panel never animates between the two resting positions.
function setRise(el, on){
  if (!el || el.classList.contains('open') || el.classList.contains('rise') === on) return;
  el.style.transition = 'none';
  el.classList.toggle('rise', on);
  void el.offsetWidth;
  el.style.transition = '';
}

// Only one full-screen .profile-view panel (Profile / My Orders / Product
// detail) should be open at a time — they all share the same z-index, and
// #productView sits later in the DOM, so if it's left open it silently
// paints over Profile/Orders when those are opened from within it.
function closeOtherFullScreenViews(exceptId){
  ['profileView','ordersView','productView'].forEach(id=>{
    if (id === exceptId) return;
    const el = $('#' + id);
    if (!el) return;
    if (id === 'productView' && el.classList.contains('open')){
      // Another full-screen view is taking over: drop the product trail
      // and its history entries so Back doesn't land on stale products.
      const d = pvNav.stack.length;
      pvNav.stack = []; pvNav.scroll = [];
      if (d && history.state && history.state.mziPv){
        pvNav.ignorePop = true;
        history.go(-d);
      }
    }
    el.classList.remove('open');
  });
}

/* ============ Cart logic ============ */
function cartMaintenanceNotice(){
  showToast('Cart is under maintenance', 'Adding items and ordering are temporarily unavailable. Please check back soon.', 'info');
}

/* Shows the maintenance banner inside the cart drawer and disables Checkout. */
function applyCartMaintenanceUI(){
  if (!CART_MAINTENANCE) return;
  const body = $('#cartItems');
  if (body && !$('#cartMaintNote')){
    const n = document.createElement('div');
    n.id = 'cartMaintNote';
    n.setAttribute('role', 'status');
    n.className = 'cart-maint-note'; n.style.cssText = 'margin:0 16px 12px;padding:12px 14px;border-radius:12px;background:#fff7e0;border:1px solid #f0d27a;color:#6b4e00;font-size:13px;line-height:1.45;';
    n.innerHTML = '<strong>Cart is under maintenance.</strong><br>Adding items and placing orders is temporarily unavailable. Please check back soon.';
    body.parentNode.insertBefore(n, body);
  }
  const cb = $('#checkoutBtn');
  if (cb){ cb.disabled = true; cb.textContent = 'Under maintenance'; }
}

// "Buy now" (product page): make sure the item is in the cart, then go straight to checkout.
// Same login rule as the cart's Checkout button.
function buyNow(id, qty, btn){
  if (CART_MAINTENANCE){ cartMaintenanceNotice(); return; }
  if (!hasPrice(PRODUCTS.find(p => p.id === id))){ showToast('This item has no price yet.', null, 'info'); return; }
  if (!getSession()){
    showToast('Please log in to place your order', null, 'info');
    openLogin();
    return;
  }
  if (!state.cart[id]){
    state.cart[id] = Math.max(1, qty || 1);
    delete state.pendingQty[id];
    saveCart();
    updateCartUI();
  }
  // Smooth hand-off: button turns into a spinner, then the page fades out before checkout opens.
  if (btn && btn.isConnected && !btn.classList.contains('is-buying')){
    btn.classList.add('is-buying');
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = '<span class="buy-spin" aria-hidden="true"></span><span class="buy-label">Checking out</span>';
  }
  document.body.classList.add('is-checkout-leaving');
  setTimeout(()=> { document.body.classList.add('is-buy-leaving'); }, 380);
  setTimeout(()=> { window.location.href = 'checkout.html'; }, 780);
}

/* ---- Add-to-cart feedback: no drawer, the red badge hops instead ---- */
// Several cart buttons exist (main navbar, product page topbar, profile
// views...). Pick the one the person can actually see right now: on-screen
// and not covered by an overlay such as the product page.
function activeCartBtn(){
  return $$('.js-cart-btn').find(btn => {
    const r = btn.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const cx = r.left + r.width/2, cy = r.top + r.height/2;
    if (cx < 0 || cy < 0 || cx > window.innerWidth || cy > window.innerHeight) return false;
    const top = document.elementFromPoint(cx, cy);
    return !!top && (top === btn || btn.contains(top));
  }) || null;
}
function hopCartBadge(btn){
  const badge = btn && btn.querySelector('.js-cart-count');
  if (!badge || badge.style.display === 'none') return;
  badge.classList.remove('cart-hop');
  void badge.offsetWidth; // restart animation if it's already running
  badge.classList.add('cart-hop');
  badge.addEventListener('animationend', ()=> badge.classList.remove('cart-hop'), { once:true });
}
function flyToCart(fromRect, btn, done){
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fromRect || !btn || reduce || !Element.prototype.animate){ done(); return; }
  // Land on the red badge itself when it's showing, otherwise the cart icon.
  const badge = btn.querySelector('.js-cart-count');
  const aim = (badge && badge.style.display !== 'none') ? badge : btn;
  const t = aim.getBoundingClientRect();
  const size = 14;
  const sx = fromRect.left + fromRect.width/2 - size/2;
  const sy = fromRect.top  + fromRect.height/2 - size/2;
  const dx = (t.left + t.width/2 - size/2) - sx;
  const dy = (t.top  + t.height/2 - size/2) - sy;
  const dot = document.createElement('div');
  dot.className = 'cart-fly-dot';
  dot.style.cssText = `left:${sx}px;top:${sy}px;width:${size}px;height:${size}px;`;
  document.body.appendChild(dot);
  const anim = dot.animate([
    { transform:'translate(0,0) scale(1)', opacity:1, offset:0 },
    { transform:`translate(${dx*0.5}px, ${dy*0.5 - 40}px) scale(1.1)`, opacity:1, offset:0.5 },
    { transform:`translate(${dx}px, ${dy}px) scale(.5)`, opacity:.9, offset:1 }
  ], { duration:620, easing:'cubic-bezier(.4,.1,.3,1)' });
  anim.onfinish = ()=>{ dot.remove(); done(); };
  anim.oncancel = ()=>{ dot.remove(); done(); };
}

function addToCart(id, qty, fromRect){
  if (CART_MAINTENANCE){ cartMaintenanceNotice(); return; }
  if (!hasPrice(PRODUCTS.find(p => p.id === id))){ showToast('This item has no price yet, so it can\'t be added to the cart.', null, 'info'); return; }
  qty = qty || 1;
  state.cart[id] = (state.cart[id] || 0) + qty;
  delete state.pendingQty[id];
  saveCart();
  updateCartUI();
  refreshCardSlot(id);
  // Use whichever cart button is visible. If none is (navbar slid away while
  // scrolling), bring the navbar back first, then animate once it's in place.
  const go = ()=>{
    const btn = activeCartBtn();
    flyToCart(fromRect, btn, ()=> hopCartBadge(btn));
  };
  if (activeCartBtn()){
    go();
  } else {
    const revealed = window.revealNavbar ? window.revealNavbar(2200) : false;
    setTimeout(go, revealed ? 320 : 0);
  }
  try {
    const prod = PRODUCTS.find(p => p.id === id);
    if (window.mazipx) mazipx('AddToCart', {
      content_ids: [String(id)], content_type: 'product',
      content_name: prod ? (prod.name || '') : '', num_items: qty
    });
  } catch(e){}
}

function changeQty(id, delta){
  if (CART_MAINTENANCE && delta > 0){ cartMaintenanceNotice(); return; }
  if (delta > 0 && !hasPrice(PRODUCTS.find(p => p.id === id))) return;
  const next = (state.cart[id] || 0) + delta;
  if (next <= 0) { delete state.cart[id]; }
  else { state.cart[id] = next; }
  saveCart();
  updateCartUI();
  refreshCardSlot(id);
}

function removeFromCart(id){
  delete state.cart[id];
  delete state.pendingQty[id];
  saveCart();
  updateCartUI();
  refreshCardSlot(id);
}

function updateCartUI(){
  applyCartMaintenanceUI();
  const count = cartCount();
  $$('.js-cart-count').forEach(el=>{
    el.textContent = count;
    el.style.display = count>0 ? 'flex' : 'none';
  });
  const cartItemCountEl = $('#cartItemCount');
  if (cartItemCountEl) cartItemCountEl.textContent = count>0 ? `(${count} ${count===1?'item':'items'})` : '';

  const ids = Object.keys(state.cart);
  if (ids.length===0){
    $('#cartItems').innerHTML = `<div class="cart-empty">Your cart is empty.<br>Add some products to get started.</div>`;
    $('#cartSubtotal').innerHTML = fmt(0);
    return;
  }

  let subtotal = 0;
  $('#cartItems').innerHTML = ids.map(id=>{
    const p = PRODUCTS.find(p=>p.id===id);
    const qty = state.cart[id];
    const lineTotal = p.price * qty;
    subtotal += lineTotal;
    return `
      <div class="cart-row">
        <div class="cart-row-media"><img class="cart-row-img" decoding="async" src="${productImg(p)}" alt="${p.name}" onerror="this.classList.add('img-missing')"></div>
        <div class="cart-row-info">
          <div class="cart-row-title">${toDisplayName(p.name)}</div>
          <div class="cart-row-price">${fmt(lineTotal)}</div>
          <div class="cart-row-qty">
            <button data-qty-minus="${id}">&minus;</button>
            <span>${qty}</span>
            <button data-qty-plus="${id}">&plus;</button>
          </div>
        </div>
        <button class="cart-row-delete" data-remove="${id}" aria-label="Remove item" title="Remove item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 6h18"/>
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <line x1="10" y1="11" x2="10" y2="17"/>
            <line x1="14" y1="11" x2="14" y2="17"/>
          </svg>
        </button>
      </div>
    `;
  }).join('');

  $('#cartSubtotal').innerHTML = fmt(subtotal);

  $$('[data-qty-plus]').forEach(b=> b.addEventListener('click', ()=> changeQty(b.dataset.qtyPlus, 1)));
  $$('[data-qty-minus]').forEach(b=> b.addEventListener('click', ()=> changeQty(b.dataset.qtyMinus, -1)));
  $$('[data-remove]').forEach(b=> b.addEventListener('click', ()=> removeFromCart(b.dataset.remove)));
}

/* ============ Drawer / menu toggles ============ */
function openCart(){
  applyCartMaintenanceUI();
  $('#cartDrawer').classList.add('open');
  $('#drawerBackdrop').classList.add('show');
}
function closeCart(){
  $('#cartDrawer').classList.remove('open');
  $('#drawerBackdrop').classList.remove('show');
}
/* Bottom nav: remember which tab was active so the transient "Categories"
   highlight can hand it back once the categories menu closes. */
let bnPrevAction = 'home';
function setBottomNavActive(action){
  $$('.bn-item[data-action]').forEach(b=>{
    b.classList.toggle('active', b.dataset.action === action);
  });
}
function currentBottomNavAction(){
  const a = document.querySelector('.bn-item.active');
  return a ? a.dataset.action : 'home';
}
function openMenu(){
  const cur = currentBottomNavAction();
  if (cur !== 'categories') bnPrevAction = cur;
  setBottomNavActive('categories');
  $('#mobileMenu').classList.add('open');
  $('#menuBackdrop').classList.add('show');
}
function closeMenu(){
  $('#mobileMenu').classList.remove('open');
  $('#menuBackdrop').classList.remove('show');
  if (currentBottomNavAction() === 'categories') setBottomNavActive(bnPrevAction || 'home');
}
function openLogin(){
  $('#authBackdrop').classList.add('show');
  $('#authModal').classList.add('open');
  showMobileStep();
  authCooldown.resume(); // pick the "Try again in Ns" countdown back up if one is still running
}
function closeLogin(){
  $('#authBackdrop').classList.remove('show');
  $('#authModal').classList.remove('open');
  // Closed the "set a new password" panel without finishing: drop the
  // temporary recovery session so nobody is left half signed in.
  if (authRecoveryPending){
    authRecoveryPending = false;
    if (window.MaziAPI && MaziAPI.logout) MaziAPI.logout().catch(()=>{});
  }
}

/* ============ "Complete your profile" onboarding modal ============
   Shown once, right after a shopper's very first successful sign-in
   (Google or email) — before they land in the shop as a full account. */
const MAZI_ATOLLS = [
  "Haa Alif (HA)", "Haa Dhaalu (HDh)", "Shaviyani (Sh)", "Noonu (N)", "Raa (R)",
  "Baa (B)", "Lhaviyani (Lh)", "Kaafu (K)", "Alif Alif (AA)", "Alif Dhaalu (ADh)",
  "Vaavu (V)", "Meemu (M)", "Faafu (F)", "Dhaalu (Dh)", "Thaa (Th)", "Laamu (L)",
  "Gaafu Alif (GA)", "Gaafu Dhaalu (GDh)", "Gnaviyani (Gn)", "Seenu (Addu) (S)"
];
// Matches the allowed business_type values in MAZI_API_SPEC.md
const MAZI_BUSINESS_TYPES = ["Retail Shop", "Wholesale / Trading", "Restaurant / Café", "Guesthouse / Hotel", "Other"];
function populatePvBusinessTypes(){
  const el = $('#pvBusinessType');
  if (!el || el.options.length) return; // only needs to run once
  el.innerHTML = MAZI_BUSINESS_TYPES.map(t => `<option value="${t}">${t}</option>`).join('');
  enhanceSelect(el);
}
let onboardWasSignup = false;
let onboardAccountType = 'residence';
let pvAccountType = 'residence';
function setPvAccountType(type){
  pvAccountType = type === 'business' ? 'business' : 'residence';
  $$('#pvTypeTabs .co-tab').forEach(tab=>{
    tab.classList.toggle('active', tab.dataset.accountType === pvAccountType);
  });
  const bizField = $('#pvBusinessSection');
  if (bizField) bizField.hidden = pvAccountType !== 'business';
}

function populateOnboardAtolls(){
  ['#onboardAtoll', '#pvAtoll'].forEach(sel=>{
    const el = $(sel);
    if (!el || el.options.length) return; // only needs to run once per select
    el.innerHTML = MAZI_ATOLLS.map(a => `<option value="${a}">${a}</option>`).join('');
    enhanceSelect(el);
  });
}

/* Turns a plain <select> into a custom dropdown: a styled trigger button +
   an options panel that opens wherever there's actually room (flips above
   the field instead of below when the field sits near the bottom of the
   screen/modal), with full keyboard support. Same component already used
   for the Atoll picker in checkout.js — ported here so onboardAtoll/pvAtoll
   get the same treatment instead of the browser's plain native dropdown. */
function enhanceSelect(sel){
  if (!sel || sel.dataset.ddReady) return;
  sel.dataset.ddReady = '1';

  const wrap = document.createElement('div');
  wrap.className = 'co-dd';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'co-dd-btn';
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<strong class="co-dd-label"></strong>'
    + '<svg class="co-dd-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const list = document.createElement('div');
  list.className = 'co-dd-list';
  list.setAttribute('role', 'listbox');
  list.hidden = true;

  sel.parentNode.insertBefore(wrap, sel);
  wrap.appendChild(btn);
  wrap.appendChild(sel);
  wrap.appendChild(list);
  sel.classList.add('co-dd-native');
  sel.tabIndex = -1;
  sel.setAttribute('aria-hidden', 'true');

  const labelEl = btn.querySelector('.co-dd-label');
  let active = -1;

  function sync(){
    const o = sel.options[sel.selectedIndex];
    labelEl.textContent = o ? o.text : '';
    Array.from(list.children).forEach((b, i)=>{
      b.setAttribute('aria-selected', i === sel.selectedIndex ? 'true' : 'false');
    });
  }
  function build(){
    list.innerHTML = '';
    Array.from(sel.options).forEach((o, i)=>{
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'co-dd-opt';
      b.setAttribute('role', 'option');
      b.tabIndex = -1;
      b.textContent = o.text;
      b.addEventListener('click', ()=> choose(i));
      list.appendChild(b);
    });
    sync();
  }
  function choose(i){
    const changed = sel.selectedIndex !== i;
    sel.selectedIndex = i;
    sync();
    close(true);
    if (changed) sel.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function setActive(i, center){
    if (active >= 0 && list.children[active]) list.children[active].classList.remove('active');
    active = Math.max(0, Math.min(list.children.length - 1, i));
    const el = list.children[active];
    if (!el) return;
    el.classList.add('active');
    if (center){
      list.scrollTop = el.offsetTop - (list.clientHeight - el.offsetHeight) / 2;
    } else if (el.offsetTop < list.scrollTop){
      list.scrollTop = el.offsetTop;
    } else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight){
      list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight;
    }
  }
  function place(){
    const r = btn.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const below = vh - r.bottom - 8;
    const above = r.top - 8;
    list.style.maxHeight = '';
    const natural = Math.min(list.scrollHeight + 2, 320);
    // Prefer DOWN. Flip up only if the list would be cramped below AND there is more room above.
    const up = below < Math.min(natural, 200) && above > below;
    const room = up ? above : below;
    list.style.maxHeight = Math.max(120, Math.min(320, room)) + 'px';
    wrap.classList.toggle('up', up);
    list.style.left = '0';
    list.style.right = 'auto';
    if (list.getBoundingClientRect().right > vw - 8){
      list.style.left = 'auto';
      list.style.right = '0';
    }
  }
  function isOpen(){ return !list.hidden; }
  function open(){
    if (isOpen()) return;
    document.querySelectorAll('.co-dd.open').forEach(w=>{ if (w.__ddClose) w.__ddClose(); });
    list.hidden = false;
    wrap.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    place();
    active = -1;
    setActive(sel.selectedIndex < 0 ? 0 : sel.selectedIndex, true);
  }
  function close(focusBtn){
    list.hidden = true;
    wrap.classList.remove('open', 'up');
    btn.setAttribute('aria-expanded', 'false');
    if (focusBtn) btn.focus();
  }
  wrap.__ddClose = ()=> close(false);

  btn.addEventListener('click', ()=> isOpen() ? close(false) : open());
  btn.addEventListener('keydown', e=>{
    const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp'){
      e.preventDefault();
      if (!isOpen()) return open();
      setActive(active + (k === 'ArrowDown' ? 1 : -1));
    } else if (k === 'Home' || k === 'End'){
      if (!isOpen()) return;
      e.preventDefault();
      setActive(k === 'Home' ? 0 : list.children.length - 1);
    } else if (k === 'Enter' || k === ' '){
      e.preventDefault();
      if (!isOpen()) open(); else choose(active);
    } else if (k === 'Escape'){
      if (isOpen()){ e.preventDefault(); close(true); }
    } else if (k === 'Tab'){
      if (isOpen()) close(false);
    } else if (k.length === 1 && /\S/.test(k)){
      // type-ahead: jump to the next option that starts with this letter
      const opts = Array.from(sel.options);
      const from = (isOpen() ? active : sel.selectedIndex) + 1;
      const ch = k.toLowerCase();
      for (let n = 0; n < opts.length; n++){
        const i = (from + n) % opts.length;
        if (opts[i].text.toLowerCase().startsWith(ch)){
          if (isOpen()) setActive(i); else choose(i);
          break;
        }
      }
    }
  });
  // Clicking the list's padding/scrollbar must not trigger the surrounding <label>.
  wrap.addEventListener('click', e=>{ if (!e.target.closest('.co-dd-btn')) e.preventDefault(); });
  document.addEventListener('pointerdown', e=>{ if (isOpen() && !wrap.contains(e.target)) close(false); });
  window.addEventListener('resize', ()=>{ if (isOpen()) close(false); });

  // Keep the custom list in sync when the real <select> is changed from code
  // (options re-filled, or .value assigned).
  new MutationObserver(build).observe(sel, { childList: true });
  const valueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  Object.defineProperty(sel, 'value', {
    configurable: true,
    get(){ return valueDesc.get.call(sel); },
    set(v){ valueDesc.set.call(sel, v); sync(); }
  });
  sel.addEventListener('change', sync);
  build();
}
function clearOnboardErrors(){
  ['onboardNameField', 'onboardMobileField', 'onboardCityField', 'onboardBusinessField']
    .forEach(id => $(`#${id}`)?.classList.remove('has-error'));
  ['onboardNameError', 'onboardMobileError', 'onboardCityError', 'onboardBusinessError']
    .forEach(id => { const el = $(`#${id}`); if (el) el.hidden = true; });
}
function showOnboardError(message, fieldId, errorId){
  const field = $(`#${fieldId}`);
  if (field) field.classList.add('has-error');
  const error = $(`#${errorId}`);
  if (error){ error.textContent = message; error.hidden = false; }
}
function setOnboardAccountType(type){
  onboardAccountType = type === 'business' ? 'business' : 'residence';
  $$('#onboardTypeTabs .co-tab').forEach(tab=>{
    tab.classList.toggle('active', tab.dataset.accountType === onboardAccountType);
  });
  const bizField = $('#onboardBusinessField');
  if (bizField){
    bizField.hidden = onboardAccountType !== 'business';
    $('#onboardBusinessName').required = onboardAccountType === 'business';
  }
}
/* ---- Onboarding step 2: optional business account ---- */
let onboardDisplayName = '';
function showOnboardStep(step){
  const f1 = $('#onboardForm'), f2 = $('#onboardBizForm');
  if (!f1 || !f2) return;
  f1.hidden = step !== 1;
  f2.hidden = step !== 2;
  $('#onboardTitle').textContent = step === 1 ? 'Complete your profile' : 'Business account';
  $('#onboardSub').textContent = step === 1
    ? 'Just a few details so we can get your orders to you.'
    : 'Do you have a business account? Add its details below, or skip if you don\'t have one yet.';
}
function obFillSelect(sel, items, placeholder){
  if (!sel) return;
  sel.innerHTML = `<option value="">${placeholder}</option>` +
    items.map(v => `<option value="${String(v).replace(/"/g, '&quot;')}">${v}</option>`).join('');
  sel.value = '';
}
function openOnboardBizStep(){
  const islands = window.MAZI_ATOLL_ISLANDS, types = window.MAZI_BUSINESS_TYPES;
  if (!islands || !types){ finishOnboarding(); return; }   // lists unavailable — just skip the step
  ['#obBizType', '#obAtoll', '#obCity'].forEach(sel => enhanceSelect($(sel)));
  $('#obGstExempt').checked = false;
  $('#obGstField').hidden = false;
  $('#obGst').value = '';
  $('#obName').value = '';
  obFillSelect($('#obBizType'), types, 'Select business type');
  obFillSelect($('#obAtoll'), Object.keys(islands), 'Select atoll');
  obFillSelect($('#obCity'), [], 'Select island');
  $('#obError').hidden = true;
  const sb = $('#obSubmit'); sb.disabled = false; sb.textContent = 'Submit';
  $('#obSkip').disabled = false;
  showOnboardStep(2);
  const sc = document.querySelector('#onboardModal .auth-card-scroll'); if (sc) sc.scrollTop = 0;
}
function finishOnboarding(){
  closeOnboarding();
  showLoginSuccess(onboardDisplayName, onboardWasSignup);
}
function obShowError(t){ const el = $('#obError'); el.textContent = t; el.hidden = false; }
function bindOnboardBizEvents(){
  const form = $('#onboardBizForm');
  if (!form || form.dataset.bound) return;
  form.dataset.bound = '1';
  $('#obGstExempt').addEventListener('change', ()=>{ $('#obGstField').hidden = $('#obGstExempt').checked; });
  $('#obAtoll').addEventListener('change', ()=>{
    const islands = window.MAZI_ATOLL_ISLANDS || {};
    obFillSelect($('#obCity'), islands[$('#obAtoll').value] || [], 'Select island');
  });
  $('#obSkip').addEventListener('click', finishOnboarding);
  form.addEventListener('submit', e=>{
    e.preventDefault();
    const f = {
      accountType: 'business',
      name: $('#obName').value.trim(),
      businessType: $('#obBizType').value,
      gstExempt: $('#obGstExempt').checked,
      gstTin: $('#obGst').value.trim().toUpperCase(),
      atoll: $('#obAtoll').value,
      city: $('#obCity').value
    };
    $('#obError').hidden = true;
    if (!f.gstExempt){
      if (!f.gstTin) return obShowError('Please enter your GST TIN number, or switch on "not GST registered".');
      if (!/^\d{7}GST\d{3}$/.test(f.gstTin)) return obShowError('GST TIN format should look like 1234567GST501.');
    }
    if (!f.name) return obShowError('Please enter the shop / business name.');
    if (!f.businessType) return obShowError('Please select a business type.');
    if (!f.atoll) return obShowError('Please select an atoll.');
    if (!f.city) return obShowError('Please select a city / island.');
    if (!window.MaziAPI || !MaziAPI.addShop) return obShowError('Could not save the account. Please try again.');

    const sb = $('#obSubmit'), sk = $('#obSkip');
    sb.disabled = true; sk.disabled = true; sb.textContent = 'Submitting…';
    MaziAPI.addShop(f).then(()=>{
      document.dispatchEvent(new CustomEvent('mazi-accounts-updated'));
      showToast('Business account added', 'It will be available once our team approves it.', 'success');
      finishOnboarding();
    }).catch(err=>{
      obShowError((err && err.message) || 'Could not save the account. Please try again.');
      sb.disabled = false; sk.disabled = false; sb.textContent = 'Submit';
    });
  });
}
function openOnboarding(prefill){
  populateOnboardAtolls();
  onboardWasSignup = !!(prefill && prefill.wasSignup);
  clearOnboardErrors();
  setOnboardAccountType('residence');
  $('#onboardName').value = (prefill && prefill.name) || '';
  $('#onboardMobile').value = (prefill && prefill.mobile ? prefill.mobile : '').replace(/^\+?960/, '');
  $('#onboardCity').value = '';
  $('#onboardBusinessName').value = '';
  $('#onboardAtoll').value = 'Kaafu (K)';
  const submitBtn = $('#onboardSubmit');
  if (submitBtn){ submitBtn.disabled = false; submitBtn.textContent = 'Next'; }
  showOnboardStep(1);
  $('#authBackdrop').classList.add('show');
  $('#onboardModal').classList.add('open');
}
function closeOnboarding(){
  $('#authBackdrop').classList.remove('show');
  $('#onboardModal').classList.remove('open');
}
function bindOnboardingEvents(){
  $$('#onboardTypeTabs .co-tab').forEach(tab=>{
    tab.addEventListener('click', ()=> setOnboardAccountType(tab.dataset.accountType));
  });
  $$('#pvTypeTabs .co-tab').forEach(tab=>{
    tab.addEventListener('click', ()=> setPvAccountType(tab.dataset.accountType));
  });
  bindOnboardBizEvents();
  const form = $('#onboardForm');
  if (!form) return;
  form.addEventListener('submit', e=>{
    e.preventDefault();
    clearOnboardErrors();
    const name = $('#onboardName').value.trim();
    const mobileDigits = $('#onboardMobile').value.trim().replace(/[^0-9]/g, '');
    const atoll = $('#onboardAtoll').value;
    const city = $('#onboardCity').value.trim();
    const businessName = $('#onboardBusinessName').value.trim();
    if (!name){
      showOnboardError('Please enter your name.', 'onboardNameField', 'onboardNameError');
      return;
    }
    if (!/^\d{7}$/.test(mobileDigits)){
      showOnboardError('Enter a valid 7-digit Maldives number.', 'onboardMobileField', 'onboardMobileError');
      return;
    }
    if (!city){
      showOnboardError('Please enter your island or city.', 'onboardCityField', 'onboardCityError');
      return;
    }
    if (onboardAccountType === 'business' && !businessName){
      showOnboardError('Please enter your business name.', 'onboardBusinessField', 'onboardBusinessError');
      return;
    }
    if (!window.MaziAPI || !MaziAPI.updateProfile){
      showToast('Could not save your profile. Please try again.', null, 'error');
      return;
    }
    const mobile = `+960${mobileDigits}`;
    // Onboarding only has one "Your name" box, but Profile Details has
    // separate First Name / Last Name fields — split here so both are
    // filled in and saved right away, instead of the whole name landing in
    // First Name with Last Name blank until the shopper fixes it manually.
    const { first: firstName, last: lastName } = splitFullName(name);
    const submitBtn = $('#onboardSubmit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';
    MaziAPI.updateProfile({
      name: firstName,
      last_name: lastName,
      mobile,
      atoll,
      city,
      account_type: onboardAccountType,
      business_type: onboardAccountType === 'business' ? 'Wholesale / Trading' : null,
      business_name: onboardAccountType === 'business' ? businessName : null,
      onboarded: true
    }).then(()=>{
      const sess = getSession() || {};
      setSession({ ...sess, name: firstName, firstName, lastName, mobile, atoll, city, accountType: onboardAccountType, businessName: onboardAccountType === 'business' ? businessName : '' });
      // Profile is saved — next comes the optional business-account step
      // (its Submit / Skip finishes onboarding and plays the welcome animation).
      onboardDisplayName = name;
      openOnboardBizStep();
    }).catch(err=>{
      showToast(friendlyProfileError(err), null, 'error');
    }).finally(()=>{
      submitBtn.disabled = false;
      submitBtn.textContent = 'Next';
    });
  });
}

/* ============ Session (login state) ============ */
function getSession(){
  try{ return JSON.parse(localStorage.getItem('mazi_session') || 'null'); }
  catch{ return null; }
}
// Whatever a shopper added to the cart before logging in lives under the
// "guest" bucket. On login/register we fold those items into the account's
// own cart — for any product that's in both, the guest quantity wins and
// overwrites whatever qty was already saved on the account (not added on
// top of it), so nothing picked before signing in gets left behind, but
// old account quantities don't silently inflate.
function mergeGuestCartIntoAccount(){
  const GUEST_KEY = 'mazi_cart_guest';
  const targetKey = cartKey();
  if (targetKey === GUEST_KEY) return; // still on the guest bucket — nothing to merge, and merging into itself would wipe it
  try{
    const guestCart = JSON.parse(localStorage.getItem(GUEST_KEY) || '{}');
    const guestIds = Object.keys(guestCart);
    if (guestIds.length === 0) return;
    const accountCart = JSON.parse(localStorage.getItem(targetKey) || '{}');
    guestIds.forEach(id=>{
      accountCart[id] = guestCart[id]; // overwrite — guest qty wins over whatever qty was already in the account cart for this item
    });
    localStorage.setItem(targetKey, JSON.stringify(accountCart));
    localStorage.removeItem(GUEST_KEY);
  } catch(e){}
}
function setSession(data){
  localStorage.setItem('mazi_session', JSON.stringify(data));
  if (window.MaziTheme) MaziTheme.apply(false); // logged in → apply the user's saved theme
  if (window.MaziPrefs) MaziPrefs.sync();      // pull this account's theme + currency and listen for live changes
  mergeGuestCartIntoAccount();
  state.recentSearches = loadRecentSearches();
  state.cart = loadCart();
  refreshVisibleCurrency(); // re-renders product grid + open product detail so Add to Cart / Added-to-cart state matches the new account's cart
  updateOrdersNotifBadge();
  syncOrders();      // pull this account's real orders from the server
  startOrdersLive(); // and listen for status changes made by staff
  initOrdersNotifPrompt(); // re-check auth state so the prompt reflects being logged in right away
  refreshOpenSearchPanel();
  renderAuthButton();
}
function clearSession(){
  stopOrdersLive();
  localStorage.removeItem('mazi_session');
  try{ sessionStorage.removeItem('mazi_recent_searches_guest'); }catch(e){} // next person on this device starts clean
  if (window.MaziTheme) MaziTheme.apply(false); // logged out → back to light
  if (window.MaziPrefs) MaziPrefs.stop();
  state.recentSearches = loadRecentSearches();
  state.cart = loadCart();
  refreshVisibleCurrency(); // re-renders product grid + open product detail so Add to Cart / Added-to-cart state resets back to the guest cart
  updateOrdersNotifBadge();
  initOrdersNotifPrompt(); // re-check auth state so the "Get notified" prompt/toggle doesn't stay stuck visible after logout
  refreshOpenSearchPanel();
  renderAuthButton();
}
function refreshOpenSearchPanel(){
  const panel = $('#mobileSearchPanel');
  if (panel && panel.classList.contains('open')){
    renderMobileSearchBody($('#mobileSearchInput').value);
  }
}
function renderAuthButton(){
  const session = getSession();
  document.body.classList.toggle('is-authenticated', !!session);
  $$('.js-login-btn').forEach(btn=>{ btn.hidden = !!session; });
  $$('.js-profile-wrap').forEach(wrap=>{ wrap.hidden = !session; });
  // Logged-in desktop shoppers change currency from the profile dropdown,
  // so there is no separate MVR/USD pill in the navbar anymore.
  const mobileCurrencyWrap = $('#navbarCurrencyWrap');
  // The mobile change-currency icon is useful as a visual affordance even
  // for guests; the dropdown itself is gated by CSS until login.
  if (mobileCurrencyWrap) mobileCurrencyWrap.hidden = false;
  if (!session) closeProfileDropdown();
}
function toggleProfileDropdown(dropdown){
  $$('.profile-dropdown').forEach(d=>{
    if (d !== dropdown) d.classList.remove('open');
  });
  dropdown.classList.toggle('open');
  // Re-measure the currency pill inside the dropdown now that it's visible —
  // it may have been rendered while profile-wrap was still [hidden] (logged
  // out), so its thumb position/width wasn't correct until now.
  if (dropdown.classList.contains('open')) positionCurrencyThumbs();
}
function closeProfileDropdown(){
  $$('.profile-dropdown').forEach(d=> d.classList.remove('open'));
}
// Header currency button (mobile + guest desktop): a currency icon that opens the same small
// MVR / USD menu as the profile page — an icon and name on each option, a check on the active one.
// Menu lives on <body> so the header can never clip it.
let navCurMenu = null;
function buildNavCurMenu(){
  if (navCurMenu) return navCurMenu;
  const chk = '<svg class="th-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const menu = document.createElement('div');
  menu.className = 'theme-menu cur-menu cur-drop'; menu.setAttribute('role','menu'); menu.setAttribute('aria-label','Currency');
  menu.innerHTML =
    '<button type="button" role="menuitemradio" data-currency="MVR"><span class="cur-opt"><span class="cur-opt-ico"><img class="cur-icon" src="img/mvr-icon-black.png" alt=""></span><span>MVR</span></span>'+chk+'</button>'+
    '<button type="button" role="menuitemradio" data-currency="USD"><span class="cur-opt"><span class="cur-opt-ico"><span class="cur-glyph" aria-hidden="true">$</span></span><span>USD</span></span>'+chk+'</button>';
  document.body.appendChild(menu);
  menu.addEventListener('click', e=>{
    const b = e.target.closest('[data-currency]'); if (!b) return;
    closeCurrencyDropdown(true); switchCurrencyWithLoading(b.dataset.currency);
  });
  document.addEventListener('keydown', e=>{
    if (!menu.classList.contains('open')) return;
    if (e.key === 'Escape'){ e.preventDefault(); closeCurrencyDropdown(true); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = Array.from(menu.querySelectorAll('button')); let k = items.indexOf(document.activeElement);
    k = e.key === 'ArrowDown' ? (k + 1) % items.length : (k <= 0 ? items.length - 1 : k - 1);
    items[k].focus();
  });
  addEventListener('resize', ()=> closeCurrencyDropdown());
  navCurMenu = menu;
  return menu;
}
function toggleCurrencyDropdown(){
  const wrap = $('#navbarCurrencyWrap'), btn = $('#navHamburgerBtn');
  if (!wrap || !btn) return;
  const menu = buildNavCurMenu();
  if (wrap.classList.contains('open')){ closeCurrencyDropdown(); return; }
  if (window.MaziTheme && MaziTheme.close) MaziTheme.close();
  $$('.cur-menu.open').forEach(m => m.classList.remove('open'));
  syncCurrencyToggleUI();
  // place under the button; stay inside the screen; flip above if there is no room below
  const r = btn.getBoundingClientRect(), gap = 8, vw = innerWidth, vh = innerHeight;
  menu.style.left = '0px'; menu.style.top = '0px';
  const w = menu.offsetWidth, h = menu.offsetHeight;
  let x = r.left, y = r.bottom + gap;
  if (y + h > vh - gap) y = r.top - h - gap;
  menu.style.left = Math.max(gap, Math.min(x, vw - w - gap)) + 'px';
  menu.style.top = Math.max(gap, Math.min(y, vh - h - gap)) + 'px';
  menu.classList.add('open');
  wrap.classList.add('open');
  btn.setAttribute('aria-expanded', 'true');
}
function closeCurrencyDropdown(refocus){
  const wrap = $('#navbarCurrencyWrap'), btn = $('#navHamburgerBtn');
  if (navCurMenu) navCurMenu.classList.remove('open');
  if (wrap) wrap.classList.remove('open');
  if (btn){ btn.setAttribute('aria-expanded', 'false'); if (refocus === true) btn.focus({ preventScroll:true }); }
}
// When Profile / My Orders is opened from the mobile account menu, Back should go
// back to that menu (where the person came from) instead of dropping to the store.
let pendingMenuReturn = null;   // set by the menu row right before it opens a view
let menuReturn = null;          // which view ('profile' | 'orders') was opened from the menu
function claimMenuReturn(viewName){
  menuReturn = (pendingMenuReturn === viewName) ? viewName : null;
  pendingMenuReturn = null;
}
function backToMenuIfNeeded(viewName){
  if (menuReturn !== viewName) return false;
  menuReturn = null;
  openProfileMenu(true);   // true = coming back, so the menu slides in from the left
  return true;
}
// Going forward from the menu: the menu slides out to the LEFT while the next page
// slides in from the right (a "push"). Back reverses it exactly.
function parkProfileMenuLeft(){
  $('#profileMenu').classList.add('park-left');
  closeProfileMenu();
}
// Avatar / name / email block at the top of the mobile account menu.
function updatePmHero(){
  const session = getSession() || {};
  const first = (session.firstName || session.name || '').trim();
  const last = (session.lastName || '').trim();
  const full = (first.includes(' ') && !last) ? first : `${first} ${last}`.trim();
  const initials = (first.charAt(0) + (last ? last.charAt(0) : (first.includes(' ') ? first.split(/\s+/).pop().charAt(0) : ''))).toUpperCase() || (session.email || '?').charAt(0).toUpperCase();
  const av = $('#pmAvatar'), nm = $('#pmHeroName'), em = $('#pmHeroEmail');
  if (av) av.textContent = initials;
  if (nm) nm.textContent = full || 'My Account';
  if (em) em.textContent = session.email || '';
}
function openProfileMenu(fromBack, fromBottom){
  const menu = $('#profileMenu');
  if (fromBack !== true) setRise(menu, fromBottom === true);
  if (fromBack){
    menu.classList.remove('park-left');          // was parked off-screen left -> slides in from the left
  } else if (menu.classList.contains('park-left')){
    // opened fresh (not via Back): clear any stale left-parking without animating
    menu.style.transition = 'none';
    menu.classList.remove('park-left');
    void menu.offsetWidth;
    menu.style.transition = '';
  }
  updatePmHero();
  $('#profileMenuBackdrop').classList.add('show');
  $('#profileMenu').classList.add('open');
}
function closeProfileMenu(){
  $('#profileMenuBackdrop').classList.remove('show');
  $('#profileMenu').classList.remove('open');
}

/* ============ Auth loading (3-dot) ============ */
function showAuthLoading(){
  $('#authLoading').classList.add('show');
}
function hideAuthLoading(){
  $('#authLoading').classList.remove('show');
}
function withAuthLoading(action, delay = 900){
  showAuthLoading();
  setTimeout(()=>{
    hideAuthLoading();
    action();
  }, delay);
}

/* ============ Generic confirm modal ============ */
let _confirmAction = null;
function openConfirmModal({ title, sub, note, confirmLabel = 'Confirm', onConfirm }){
  $('#logoutConfirmModal').querySelector('.confirm-title').textContent = title;
  $('#logoutConfirmModal').querySelector('.confirm-sub').textContent = sub;
  const noteEl = $('#confirmNote');
  if (note){
    noteEl.textContent = note;
    noteEl.hidden = false;
  } else {
    noteEl.textContent = '';
    noteEl.hidden = true;
  }
  $('#logoutConfirmBtn').textContent = confirmLabel;
  _confirmAction = onConfirm;
  $('#logoutConfirmBackdrop').classList.add('show');
  $('#logoutConfirmModal').classList.add('open');
}
function openLogoutConfirm(){
  openConfirmModal({
    title: 'Are you sure you want to log out?',
    sub: "You'll need to log in again to access your account.",
    confirmLabel: 'Log out',
    onConfirm: performLogout,
  });
}
function openDeleteAccountConfirm(){
  openConfirmModal({
    title: 'Are you sure you want to delete your account?',
    sub: 'This will permanently remove your account and cannot be undone.',
    confirmLabel: 'Delete account',
    onConfirm: ()=>{
      withAuthLoading(()=>{
        clearSession();
        showToast('Account deleted');
      }, 800);
    },
  });
}
function closeLogoutConfirm(){
  $('#logoutConfirmBackdrop').classList.remove('show');
  $('#logoutConfirmModal').classList.remove('open');
}
function performLogout(){
  showAuthLoading();
  Promise.resolve(window.MaziAPI && MaziAPI.logout ? MaziAPI.logout() : null)
    .catch(err => showToast(err.message || 'Could not log out from the server', null, 'error'))
    .finally(()=>{
      hideAuthLoading();
      clearSession();
      showToast('Logged out');
    });
}

/* ============ Orders ============ */
const ORDER_STEPS = [
  { key:'placed',     label:'Order Placed' },
  { key:'processing', label:'Processing' },
  { key:'delivery',   label:'Out for Delivery' },
  { key:'delivered',  label:'Delivered' },
];

// Order status is REAL now: it lives in the database (Supabase) and staff change
// it from admin.html. This device only mirrors it. localStorage is just a
// per-account cache so the Orders view opens instantly / works briefly offline.
function getOrders(){
  try{ return JSON.parse(localStorage.getItem(ordersKey()) || '[]'); }
  catch(e){ return []; }
}
function saveOrders(orders){
  localStorage.setItem(ordersKey(), JSON.stringify(orders));
}

function orderStatusIndex(order){
  const i = ORDER_STEPS.findIndex(step => step.key === order.status);
  return i < 0 ? 0 : i;
}

// Old versions saved "orders" only in the customer's own browser (nothing
// ever reached the shop). Those have no server status, so drop them.
function purgeLegacyLocalOrders(){
  try{
    const orders = getOrders();
    const kept = orders.filter(o => o && o.status);
    if (kept.length !== orders.length) saveOrders(kept);
  } catch(e){}
}

// Merge the server's list into the cache, keeping the local-only flags that
// drive popups/badges (notifiedIdx, badgeUnseen).
function mergeServerOrders(serverOrders){
  const prevById = {};
  getOrders().forEach(o => { prevById[o.id] = o; });
  const merged = serverOrders.map(o=>{
    const prev = prevById[o.id];
    const idx = orderStatusIndex(o);
    // First time this device sees an order: don't pop a notification for a
    // status it already had — only for changes from now on.
    o.notifiedIdx = prev && prev.notifiedIdx !== undefined ? prev.notifiedIdx : idx;
    o.badgeUnseen = !!(prev && prev.badgeUnseen);
    if (prev && !prev.cancelled && o.cancelled){
      // Cancelled by staff (a self-cancel is already cached as cancelled)
      o.badgeUnseen = true;
      showToast('Order #' + o.id + ' was cancelled', o.refundStatus === 'pending' ? 'Your refund is being processed.' : '');
    }
    return o;
  });
  saveOrders(merged);
}

let ordersSyncPromise = null;
function syncOrders(){
  if (!getSession() || !window.MaziAPI || !MaziAPI.listOrders) return Promise.resolve();
  if (ordersSyncPromise) return ordersSyncPromise;
  ordersSyncPromise = MaziAPI.listOrders().then(rows=>{
    mergeServerOrders(rows);
    updateOrdersNotifBadge();
    checkOrderUpdates();
    const view = $('#ordersView');
    if (view && view.classList.contains('open')) renderOrdersView();
  }).catch(err=>{
    if (err && err.code === 'NOT_AUTHENTICATED'){
      // Only log the shopper out if the server really has no session for them.
      MaziAPI.getSession().then(sess=>{
        if (!sess){ clearSession(); showToast('Your session expired. Please log in again.', null, 'error'); }
      }).catch(()=>{});
    }
  }).finally(()=>{ ordersSyncPromise = null; });
  return ordersSyncPromise;
}

// Live updates: the moment staff change a status, the shopper's device hears
// about it. (Falls back to the 30-second poll in init() if realtime is off.)
let ordersUnsub = null;
function startOrdersLive(){
  stopOrdersLive();
  if (!getSession() || !window.MaziAPI || !MaziAPI.subscribeOrders) return;
  try{ ordersUnsub = MaziAPI.subscribeOrders(()=> syncOrders()); } catch(e){}
}
function stopOrdersLive(){
  if (ordersUnsub){ try{ ordersUnsub(); } catch(e){} ordersUnsub = null; }
}

// Live product updates: the moment staff change stock/price/name/image/
// visibility in admin -> Stock, every shopper's device hears about it and
// refreshes. No login required. (Falls back to the 60-second poll in
// init() if realtime is off.)
let productsUnsub = null;
function startProductsLive(){
  stopProductsLive();
  if (!window.MaziAPI || !MaziAPI.subscribeProducts) return;
  try{ productsUnsub = MaziAPI.subscribeProducts(()=> syncProductsFromServer()); } catch(e){}
  try{ if (MaziAPI.subscribeCategories) MaziAPI.subscribeCategories(()=> syncCategoriesFromServer()); } catch(e){}
  try{ if (MaziAPI.subscribeSubCategories) MaziAPI.subscribeSubCategories(()=> syncSubCategoriesFromServer()); } catch(e){}
}
function stopProductsLive(){
  if (productsUnsub){ try{ productsUnsub(); } catch(e){} productsUnsub = null; }
}

function orderStepDotContent(done){
  return done
    ? `<svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    : '';
}

// "Mar 8, 12:04pm"
function formatStepTime(ts){
  const d = new Date(ts);
  const date = d.toLocaleDateString('en-US', { month:'short', day:'numeric' });
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ap = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${date}, ${h}:${m}${ap}`;
}

// When did this order reach step i? Uses the status history when the shop's
// database has it, otherwise the order's own timestamps. null = unknown/not yet.
function orderStepTime(order, i){
  const idx = orderStatusIndex(order);
  if (i > idx) return null;
  const key = ORDER_STEPS[i].key;
  const h = (order.history || []).find(x => x.status === key);
  if (h) return h.at;
  if (i === 0) return order.placedAt;
  if (key === 'delivery' && order.shippedAt) return order.shippedAt;
  if (key === 'delivered' && order.deliveredAt) return order.deliveredAt;
  if (i === idx && order.statusUpdatedAt) return order.statusUpdatedAt;
  return null;
}
function orderCancelledTime(order){
  const h = (order.history || []).filter(x => x.status === 'cancelled').pop();
  return h ? h.at : (order.statusUpdatedAt || null);
}

function renderOrderStatus(order){
  const idx = orderStatusIndex(order);
  const last = ORDER_STEPS.length - 1;
  return ORDER_STEPS.map((step, i)=>{
    const done = i < idx || (i === idx && idx === last);
    const active = i === idx && !done;
    const cls = done ? 'done' : (active ? 'active' : '');
    const t = orderStepTime(order, i);
    const sub = (done || active) ? (t ? formatStepTime(t) : (active ? 'In progress' : '')) : 'Waiting...';
    return `
      <div class="ot-step ${cls}">
        <div class="ot-rail">
          <span class="ot-line l ${i <= idx ? 'on' : ''}"></span>
          <span class="ot-dot">${done ? orderStepDotContent(true) : ''}</span>
          <span class="ot-line r ${i < idx ? 'on' : ''}"></span>
        </div>
        <div class="ot-label">${step.label}</div>
        <div class="ot-time">${sub}</div>
      </div>
    `;
  }).join('');
}

function orderStatusBadge(order){
  if (order.cancelled) return `<span class="order-status-badge cancelled">Cancelled</span>`;
  const idx = orderStatusIndex(order);
  const step = ORDER_STEPS[idx];
  const cls = idx===0?'placed':idx===1?'processing':idx===2?'delivery':'delivered';
  return `<span class="order-status-badge ${cls}">${step.label}</span>`;
}

function canCancelOrder(order){
  return !order.cancelled && orderStatusIndex(order) === 0;
}
function showCancelButton(order){
  return !order.cancelled && orderStatusIndex(order) < ORDER_STEPS.length - 1;
}

/* ============ Order notifications (glass popups + Orders badge) ============ */
function isDelivered(order){
  return !order.cancelled && orderStatusIndex(order) === ORDER_STEPS.length - 1;
}
// An order lights up the Orders badge once it's confirmed as "successful"
// (moved past Placed into Processing) and again when it's Delivered.
function getUnseenNotifCount(){
  return getOrders().filter(o => !o.cancelled && o.badgeUnseen).length;
}
function markOrdersSeen(){
  const orders = getOrders();
  let changed = false;
  orders.forEach(o=>{
    if (o.badgeUnseen){ o.badgeUnseen = false; changed = true; }
  });
  if (changed) saveOrders(orders);
  return changed;
}
function updateOrdersNotifBadge(){
  const count = getSession() ? getUnseenNotifCount() : 0;
  const badge = $('#bnOrdersCount');
  if (badge){
    badge.textContent = count;
    badge.hidden = count === 0;
  }
  $$('.js-profile-orders-btn, #pmOrdersBtn').forEach(el=>{
    el.classList.toggle('has-notif', count > 0);
  });
}

const ORDER_NOTIF_ICONS = {
  processing: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3.5 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  delivery: `<svg viewBox="0 0 24 24" fill="none"><path d="M3 7h11v8H3z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14 11h4l3 3v1h-7z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7.5" cy="18" r="1.6" fill="currentColor"/><circle cx="17.5" cy="18" r="1.6" fill="currentColor"/></svg>`,
  delivered: `<svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
const ORDER_NOTIF_SUBS = {
  processing: "We're getting your order ready.",
  delivery: 'Your rider is on the way.',
  delivered: 'Your order has arrived. Enjoy!',
};
function orderNotifClass(idx){
  return idx===1?'processing':idx===2?'delivery':'delivered';
}

// Shows one glass notification card for an order's new status. Cards stack
// in #orderNotifStack, auto-dismiss after 5s, and tapping one opens Orders.
function showOrderNotif(order, idx){
  const stack = $('#orderNotifStack');
  if (!stack) return;
  const step = ORDER_STEPS[idx];
  const cls = orderNotifClass(idx);

  const el = document.createElement('div');
  el.className = 'order-notif';
  el.innerHTML = `
    <span class="order-notif-icon ${cls}">${ORDER_NOTIF_ICONS[cls]}</span>
    <span class="order-notif-body">
      <span class="order-notif-top">
        <span class="order-notif-title">${step.label}</span>
        <button type="button" class="order-notif-close" aria-label="Dismiss">
          <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
      </span>
      <span class="order-notif-sub">${ORDER_NOTIF_SUBS[cls]}</span>
      <span class="order-notif-id">Order #${order.id}</span>
    </span>
  `;

  let timer;
  const remove = ()=>{
    clearTimeout(timer);
    el.classList.remove('show');
    el.classList.add('hide');
    setTimeout(()=>{ if (el.parentNode) el.parentNode.removeChild(el); }, 320);
  };
  el.addEventListener('click', (e)=>{
    if (e.target.closest('.order-notif-close')){ e.stopPropagation(); remove(); return; }
    remove();
    openOrdersView();
  });

  stack.appendChild(el);
  requestAnimationFrame(()=> requestAnimationFrame(()=> el.classList.add('show')));
  timer = setTimeout(remove, 5000);
}

// Polls each order's time-based status against what's already been notified.
// Fires a glass popup the moment an order reaches Processing, Out for
// Delivery, or Delivered — and lights up the Orders badge for the
// "successful" (Processing) and Delivered milestones.
function checkOrderUpdates(){
  if (!getSession()) return;
  const orders = getOrders();
  let changed = false;
  let badgeChanged = false;

  orders.forEach(o=>{
    if (o.cancelled) return;
    if (o.notifiedIdx === undefined) o.notifiedIdx = 0;
    const idx = orderStatusIndex(o);
    if (idx > o.notifiedIdx){
      showOrderNotif(o, idx);
      fireDeviceNotification(o, idx);
      if (idx === 1 || idx === ORDER_STEPS.length - 1){
        o.badgeUnseen = true;
        badgeChanged = true;
      }
      o.notifiedIdx = idx;
      changed = true;
    }
  });

  if (changed) saveOrders(orders);
  if (badgeChanged) updateOrdersNotifBadge();
}

/* ============ Device (OS-level) order notifications ============ */
// These are real notifications from the browser/OS — they can show on a
// phone's lock screen or a desktop's notification tray, even if this tab
// isn't focused, as long as the browser is running.
const NOTIF_ICON = 'img/icon-192.png';   // app icon (large picture in the notification)
const NOTIF_BADGE = 'img/badge-96.png'; // white one-colour icon for the Android status bar

function notifSupported(){
  return typeof window !== 'undefined' && 'Notification' in window;
}

// App-level on/off switch, separate from the browser's own permission.
// Browser permission can only ever be granted once (the "Enable" prompt);
// after that, the user turns notifications on/off for the app itself from
// their Profile page instead of being asked again.
function getNotifPref(){
  return localStorage.getItem('mazi_notif_pref') || 'on';
}
function setNotifPref(val){
  localStorage.setItem('mazi_notif_pref', val);
}

function registerNotifServiceWorker(){
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  return navigator.serviceWorker.register('sw.js').catch(()=> null);
}

// Must be called from inside a real click/tap so mobile browsers allow the
// permission prompt. Calls back with the resulting permission string
// ('granted' | 'denied' | 'default' | 'unsupported').
function requestDeviceNotifPermission(onDone){
  if (!notifSupported()){ if (onDone) onDone('unsupported'); return; }
  if (Notification.permission !== 'default'){ if (onDone) onDone(Notification.permission); return; }
  registerNotifServiceWorker();
  Notification.requestPermission().then(perm=>{ if (onDone) onDone(perm); });
}

// Fires a real device notification for an order status change. Prefers the
// service worker path (required on Android Chrome — the plain Notification
// constructor is blocked there) and falls back to the constructor directly
// on desktop browsers that support it without a worker.
function fireDeviceNotification(order, idx){
  if (!notifSupported() || Notification.permission !== 'granted') return;
  if (getNotifPref() === 'off') return;
  const step = ORDER_STEPS[idx];
  const cls = orderNotifClass(idx);
  const title = `${step.label} - Order #${order.id}`;
  const options = {
    body: ORDER_NOTIF_SUBS[cls],
    icon: NOTIF_ICON,
    badge: NOTIF_BADGE,
    tag: `mazi-order-${order.id}`,
    renotify: true,
    data: { url: 'index.html?open=orders' },
  };
  if ('serviceWorker' in navigator){
    navigator.serviceWorker.ready.then(reg=> reg.showNotification(title, options))
      .catch(()=>{ try{ new Notification(title, options); } catch(err){} });
  } else {
    try{ new Notification(title, options); } catch(err){}
  }
}

// Inline banner (shown in the Orders view) offering to turn device
// notifications on. Unlike before, it no longer disappears once granted —
// instead it morphs into a persistent on/off toggle right there, so the
// person can turn order + future offer/sale alerts back on or off anytime
// without digging into Profile settings. Only fully hides itself when
// notifications are unsupported or the browser permission was denied.
function initOrdersNotifPrompt(){
  const el = $('#ordersNotifPrompt');
  const action = $('#ordersNotifAction');
  if (!el || !action) return;

  if (!notifSupported() || !getSession() || Notification.permission === 'denied'){
    el.hidden = true;
    return;
  }
  el.hidden = false;

  if (Notification.permission === 'granted'){
    renderNotifToggle(action, 'ordersNotifToggle');
  } else {
    renderNotifEnableButton(action, 'ordersNotifBtn', ()=> renderNotifToggle(action, 'ordersNotifToggle'), el);
  }
}

// Renders the "Enable" button with the add-to-cart-style loading → success
// animation. On success, calls onEnabled() to swap in the toggle.
function renderNotifEnableButton(action, btnId, onEnabled, promptEl){
  action.innerHTML = `
    <button type="button" class="notif-prompt-btn" id="${btnId}">
      <span class="notif-btn-label">Enable</span>
      <span class="notif-btn-dots"><span></span><span></span><span></span></span>
      <span class="notif-btn-success">
        <span class="notif-btn-success-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        Enabled
      </span>
    </button>`;
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.addEventListener('click', ()=>{
    if (btn.classList.contains('loading') || btn.classList.contains('success')) return;
    btn.classList.add('loading');
    requestDeviceNotifPermission((perm)=>{
      // Keep the loading state on screen briefly (same rhythm as Add to
      // Cart) so the animation reads as real work happening, not a flicker.
      setTimeout(()=>{
        btn.classList.remove('loading');
        if (perm === 'granted'){
          setNotifPref('on');
          btn.classList.add('success');
          setTimeout(onEnabled, 900);
        } else if (perm === 'denied'){
          if (promptEl) promptEl.hidden = true;
        }
        // perm === 'default' (dismissed) — button just resets, user can retry
      }, 900);
    });
  });
}

// Renders the persistent on/off toggle shown once permission is granted.
// Toggling plays the same shrink-to-circle loading animation as Add to Cart:
// tap -> collapses into a small pulsing-dot circle -> expands back showing
// the new On/Off state.
function renderNotifToggle(action, toggleId){
  const on = getNotifPref() !== 'off';
  action.innerHTML = `
    <div class="notif-inline-toggle-wrap" id="${toggleId}Wrap">
      <span class="notif-toggle-caption" id="${toggleId}Caption">${on ? 'On' : 'Off'}</span>
      <label class="pv-toggle-switch" aria-label="Order &amp; offer notifications">
        <input type="checkbox" id="${toggleId}" ${on ? 'checked' : ''}>
        <span class="pv-toggle-slider"></span>
      </label>
    </div>`;
  const wrap = document.getElementById(`${toggleId}Wrap`);
  const toggle = document.getElementById(toggleId);
  if (!toggle) return;
  toggle.addEventListener('change', ()=>{
    const isOn = toggle.checked;
    if (wrap) wrap.innerHTML = `<span class="notif-toggle-dots"><span></span><span></span><span></span></span>`;
    setTimeout(()=>{
      setNotifPref(isOn ? 'on' : 'off');
      showToast(isOn ? "Notifications on - you'll also hear about offers & sales" : 'Notifications turned off');
      renderNotifToggle(action, toggleId);
    }, 700);
  });
}

// Order-notifications toggle shown on the Profile page. Only appears once
// the browser permission has actually been granted (there's nothing to
// toggle before that) — this is where the user turns notifications back
// off if they no longer want them, without needing browser-level settings.
function initProfileNotifToggle(){
  const card = $('#pvNotifCard');
  const toggle = $('#pvNotifToggle');
  if (!card || !toggle) return;

  if (!notifSupported() || Notification.permission !== 'granted'){
    card.hidden = true;
    return;
  }
  card.hidden = false;
  toggle.checked = getNotifPref() !== 'off';

  if (!toggle._wired){
    toggle._wired = true;
    toggle.addEventListener('change', ()=>{
      setNotifPref(toggle.checked ? 'on' : 'off');
      showToast(toggle.checked ? 'Notifications enabled' : 'Notifications turned off');
    });
  }
}

/* ============ Install App (PWA) ============ */
// Intentionally no custom install button/modal here — the manifest.json +
// service worker below already make the site installable, and browsers
// that support it (Chrome/Edge desktop & Android) show their own native
// "Install" icon in the address bar / menu automatically. Building a
// custom prompt on top of that used to call preventDefault() on
// beforeinstallprompt, which suppressed that native icon — removed so the
// browser's own install UI is what people see and use.

function cancelOrder(orderId){
  showAuthLoading();
  return MaziAPI.cancelOrder(orderId).then(updated=>{
    const orders = getOrders();
    const i = orders.findIndex(o=> o.id === orderId);
    updated.notifiedIdx = i >= 0 ? (orders[i].notifiedIdx || 0) : 0;
    updated.badgeUnseen = false;
    if (i >= 0 && !updated.history) updated.history = orders[i].history || [];
    if (i >= 0) orders[i] = updated; else orders.unshift(updated);
    saveOrders(orders);
    renderOrdersView();
    showToast('Order cancelled');
  }).catch(err=>{
    showToast((err && err.message) || 'Could not cancel this order.', null, 'error');
    return syncOrders(); // staff may already have moved it on
  }).finally(hideAuthLoading);
}

function openCancelOrderConfirm(orderId){
  openConfirmModal({
    title: 'Cancel this order?',
    sub: "This order hasn't been approved yet. Once cancelled, this can't be undone.",
    note: "If you've already sent payment via bank transfer or QR code, it won't be refunded instantly - refunds are processed manually by our team and may take a few business days.",
    confirmLabel: 'Cancel Order',
    onConfirm: ()=> cancelOrder(orderId),
  });
}

function formatOrderDate(ts){
  return new Date(ts).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

let ordersVisibleCount = 10;
const ORDERS_PAGE_SIZE = 10;

function renderOrdersView(){
  markOrdersSeen();
  updateOrdersNotifBadge();
  initOrdersNotifPrompt();

  if (!getSession()){
    $('#ordersCount').textContent = '';
    $('#ordersCardBody').innerHTML = `
      <div class="orders-empty">
        <div class="orders-empty-icon">
          <svg viewBox="0 0 24 24" fill="none"><path d="M12 12a4.5 4.5 0 100-9 4.5 4.5 0 000 9zM4.5 20.25a7.5 7.5 0 0115 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <p>Log in to view your orders</p>
        <a href="#" class="orders-empty-cta" id="ordersEmptyCta">Login / Register</a>
      </div>
    `;
    $('#ordersEmptyCta').addEventListener('click', e=>{
      e.preventDefault();
      closeOrdersView();
      openLogin();
    });
    return;
  }

  const allOrders = getOrders();
  $('#ordersCount').textContent = allOrders.length ? `${allOrders.length} order${allOrders.length!==1?'s':''}` : '';

  if (allOrders.length === 0){
    $('#ordersCardBody').innerHTML = `
      <div class="orders-empty">
        <div class="orders-empty-icon">
          <svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16l-1.5 12h-13z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 7a4 4 0 018 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </div>
        <p>You didn't order anything yet</p>
        <a href="#" class="orders-empty-cta" id="ordersEmptyCta">Start Shopping</a>
      </div>
    `;
    $('#ordersEmptyCta').addEventListener('click', e=>{
      e.preventDefault();
      closeOrdersView();
    });
    return;
  }

  const ORDER_VISIBLE_ITEMS = 3;
  const orderRenderItemRow = (it, order) => `
    <div class="order-item-row">
      <div class="order-item-media"><img src="${productImg(PRODUCTS.find(p=>p.id===it.id) || it)}" alt="${it.name}" onerror="this.classList.add('img-missing')"></div>
      <div class="order-item-info">
        <div class="order-item-name">${toDisplayName(it.name)}</div>
        <div class="order-item-meta">${it.pack} · Qty ${it.qty}</div>
      </div>
      <div class="order-item-price">${fmtCur(it.price*it.qty, order.currency || 'MVR')}</div>
    </div>
  `;

  const orders = allOrders.slice(0, ordersVisibleCount);
  const remaining = allOrders.length - orders.length;

  $('#ordersCardBody').innerHTML = `
    <div class="orders-list">
      ${orders.map(order => {
        const visibleItems = order.items.slice(0, ORDER_VISIBLE_ITEMS);
        const hiddenItems = order.items.slice(ORDER_VISIBLE_ITEMS);
        return `
        <div class="order-card">
          <div class="order-card-head">
            <div>
              <div class="order-card-id">Order #${order.id}</div>
              <div class="order-card-date">${formatOrderDate(order.placedAt)}</div>
            </div>
            ${orderStatusBadge(order)}
          </div>
          <div class="order-items">
            ${visibleItems.map(it => orderRenderItemRow(it, order)).join('')}
            ${hiddenItems.length ? `
              <div class="order-items-hidden" id="orderItemsHidden-${order.id}">
                ${hiddenItems.map(it => orderRenderItemRow(it, order)).join('')}
              </div>
              <button type="button" class="order-see-more-btn" id="orderSeeMoreBtn-${order.id}" data-order-toggle="${order.id}">
                <span id="orderSeeMoreLabel-${order.id}">See ${hiddenItems.length} more item${hiddenItems.length!==1?'s':''}</span>
                <svg viewBox="0 0 24 24" class="order-see-more-icon"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
            ` : ''}
          </div>
          <div class="order-total-row">
            <span class="label">Order Total</span>
            <span class="value">${fmtCur(order.total, order.currency || 'MVR')}</span>
          </div>
          ${order.cancelled ? `
            <div class="order-cancelled-note">${(()=>{ const ct = orderCancelledTime(order); return `<strong>Order cancelled</strong>${ct ? ' · ' + formatStepTime(ct) : ''}`; })()}<br>${order.refundStatus === 'pending' ? 'Your refund is being processed by our team.' : (order.refundStatus === 'refunded' ? 'Your refund has been sent.' : 'This order was cancelled.')}</div>
          ` : `
            <div class="order-track">
              ${renderOrderStatus(order)}
            </div>
          `}
          <div class="order-actions">
            <button type="button" class="oa-btn" data-order-details="${order.id}">View details</button>
            ${showCancelButton(order) ? `
              <button type="button" class="oa-btn danger" data-cancel-order="${order.id}" ${canCancelOrder(order) ? '' : 'disabled'}>Cancel Order</button>
            ` : ''}
            ${order.status === 'delivered' ? `
              <button type="button" class="oa-btn" data-receipt-order="${order.id}">View Receipt</button>
            ` : ''}
            ${(order.status === 'delivered' || order.cancelled) ? `
              <button type="button" class="oa-btn primary" data-reorder="${order.id}">Buy Again</button>
            ` : ''}
          </div>
        </div>
      `;
      }).join('')}
    </div>
    ${remaining > 0 ? `
      <button type="button" class="orders-load-more-btn" id="ordersLoadMoreBtn">
        Load ${Math.min(remaining, ORDERS_PAGE_SIZE)} more order${Math.min(remaining, ORDERS_PAGE_SIZE)!==1?'s':''}
      </button>
    ` : ''}
  `;
  $('#ordersLoadMoreBtn')?.addEventListener('click', ()=>{
    ordersVisibleCount += ORDERS_PAGE_SIZE;
    renderOrdersView();
  });
  $$('[data-order-toggle]').forEach(btn=>{
    btn.addEventListener('click', ()=> toggleOrderItems(btn.dataset.orderToggle));
  });
  $$('[data-cancel-order]').forEach(btn=>{
    btn.addEventListener('click', ()=> openCancelOrderConfirm(btn.dataset.cancelOrder));
  });
  $$('[data-receipt-order]').forEach(btn=>{
    btn.addEventListener('click', ()=> openReceiptModal(btn.dataset.receiptOrder));
  });
  $$('[data-order-details]').forEach(btn=>{
    btn.addEventListener('click', ()=> openOrderDetails(btn.dataset.orderDetails));
  });
  $$('[data-reorder]').forEach(btn=>{
    btn.addEventListener('click', ()=> reorderFromOrder(btn.dataset.reorder));
  });
  // keep an open details popup in step with live status changes
  if (_odOrderId && $('#odModal') && $('#odModal').classList.contains('open')) renderOrderDetails(_odOrderId);
}

/* ============ Order details popup ============ */
let _odOrderId = null;
const OD_METHOD_LABEL = { pickup:'Store pickup', delivery:'Delivery', boat:'Boat delivery' };
const OD_PAY_LABEL = { transfer:'Bank transfer / QR', cash:'Cash', credit:'Credit' };
const OD_PAYSTATUS_LABEL = { unpaid:'Unpaid', pending:'Awaiting verification', paid:'Paid', rejected:'Payment rejected', refunded:'Refunded' };

function odRows(rows){
  return rows.filter(r => r[1] !== undefined && r[1] !== null && String(r[1]).trim() !== '')
    .map(r => `<div class="od-row"><span>${r[0]}</span><span>${escapeHtml(String(r[1]))}</span></div>`).join('');
}

function renderOrderDetails(orderId){
  const order = getOrders().find(o => o.id === orderId);
  if (!order) return;
  _odOrderId = orderId;
  const cur = order.currency || 'MVR';
  const c = order.customer || {};
  const loc = c.location || {};
  const method = c.method || 'pickup';

  $('#odSub').innerHTML = `#${escapeHtml(order.id)} &middot; ${formatOrderDate(order.placedAt)}`;

  // vertical timeline
  const idx = orderStatusIndex(order);
  const last = ORDER_STEPS.length - 1;
  const noteFor = key => ((order.history || []).filter(h => h.status === key).pop() || {}).note || '';
  let tl;
  if (order.cancelled){
    const ct = orderCancelledTime(order);
    tl = `
      <div class="od-tl-item done"><span class="od-tl-dot"></span><div><b>Order Placed</b><small>${formatStepTime(order.placedAt)}</small></div></div>
      <div class="od-tl-item cancelled"><span class="od-tl-dot"></span><div><b>Cancelled</b><small>${ct ? formatStepTime(ct) : ''}</small></div></div>`;
  } else {
    tl = ORDER_STEPS.map((s, i)=>{
      const done = i < idx || (i === idx && idx === last);
      const active = i === idx && !done;
      const t = orderStepTime(order, i);
      const note = noteFor(s.key);
      return `<div class="od-tl-item ${done ? 'done' : (active ? 'active' : '')}"><span class="od-tl-dot"></span><div><b>${s.label}</b><small>${(done || active) ? (t ? formatStepTime(t) : 'In progress') : 'Waiting...'}</small>${note && (done || active) ? `<em>${escapeHtml(note)}</em>` : ''}</div></div>`;
    }).join('');
  }

  // where it goes
  let where = '';
  if (method === 'pickup'){
    where = odRows([['Store', loc.store], ['Pickup day', loc.day], ['Note', loc.note]]);
  } else if (method === 'boat'){
    where = odRows([['Boat', loc.boatName], ['Boat contact', loc.boatContact], ['Departure', loc.boatDeparture],
      ['Receiver', loc.customerName], ['Receiver contact', loc.customerContact], ['Island', [loc.islandName, loc.islandCode].filter(Boolean).join(' · ')],
      ['Address', loc.address], ['Note', loc.note]]);
  } else {
    where = odRows([['Address', loc.address], ['Note', loc.note]]);
  }

  const feeText = method === 'pickup' ? 'Free' : (order.deliveryFee == null ? 'To be confirmed' : (order.deliveryFee === 0 ? 'Free' : fmtCur(order.deliveryFee, cur)));
  const items = order.items.map(it => `
    <div class="order-item-row">
      <div class="order-item-media"><img src="${productImg(PRODUCTS.find(p=>p.id===it.id) || it)}" alt="" onerror="this.classList.add('img-missing')"></div>
      <div class="order-item-info">
        <div class="order-item-name">${toDisplayName(it.name)}</div>
        <div class="order-item-meta">${escapeHtml(it.pack || '')} · Qty ${it.qty}</div>
      </div>
      <div class="order-item-price">${fmtCur(it.price*it.qty, cur)}</div>
    </div>`).join('');

  const refund = order.refundStatus === 'pending' ? 'Refund in progress' : (order.refundStatus === 'refunded' ? 'Refunded' : '');

  $('#odBody').innerHTML = `
    <div class="od-sec">
      <div class="od-sec-head"><h4>Order status</h4>${orderStatusBadge(order)}</div>
      <div class="od-tl">${tl}</div>
      ${(order.trackingNo || order.courier) ? `<div class="od-rows">${odRows([['Courier', order.courier], ['Tracking no.', order.trackingNo]])}</div>` : ''}
    </div>
    <div class="od-sec">
      <div class="od-sec-head"><h4>Items (${order.items.reduce((s,it)=>s+it.qty,0)})</h4></div>
      <div class="od-items">${items}</div>
    </div>
    <div class="od-sec">
      <div class="od-sec-head"><h4>${method === 'pickup' ? 'Pickup' : 'Delivery'}</h4><span class="od-tag">${OD_METHOD_LABEL[method] || escapeHtml(method)}</span></div>
      <div class="od-rows">${odRows([['Name', c.name], ['Mobile', c.mobile]])}${where}</div>
    </div>
    <div class="od-sec">
      <div class="od-sec-head"><h4>Payment</h4></div>
      <div class="od-rows">${odRows([['Method', OD_PAY_LABEL[order.paymentMethod] || order.paymentMethod], ['Status', OD_PAYSTATUS_LABEL[order.paymentStatus] || ''], ['Refund', refund]])}</div>
      <div class="od-summary">
        <div class="od-row"><span>Subtotal</span><span>${fmtCur(order.subtotal, cur)}</span></div>
        <div class="od-row"><span>Delivery fee</span><span>${feeText}</span></div>
        ${order.gst ? `<div class="od-row"><span>GST</span><span>${fmtCur(order.gst, cur)}</span></div>` : ''}
        <div class="od-row total"><span>Total</span><span>${fmtCur(order.total, cur)}</span></div>
      </div>
    </div>`;

  $('#odFoot').innerHTML = `
    <button type="button" class="oa-btn" data-od-copy>Copy order no.</button>
    ${order.status === 'delivered' ? `<button type="button" class="oa-btn" data-od-receipt>View Receipt</button>` : ''}
    ${showCancelButton(order) ? `<button type="button" class="oa-btn danger" data-od-cancel ${canCancelOrder(order) ? '' : 'disabled'}>Cancel Order</button>` : ''}
    ${(order.status === 'delivered' || order.cancelled) ? `<button type="button" class="oa-btn primary" data-od-reorder>Buy Again</button>` : ''}`;
}

function openOrderDetails(orderId){
  renderOrderDetails(orderId);
  if (_odOrderId !== orderId) return;
  $('#odBody').scrollTop = 0;
  $('#odBackdrop').classList.add('show');
  $('#odModal').classList.add('open');
}
function closeOrderDetails(){
  $('#odBackdrop').classList.remove('show');
  $('#odModal').classList.remove('open');
}

function reorderFromOrder(orderId){
  const order = getOrders().find(o => o.id === orderId);
  if (!order) return;
  let added = 0;
  order.items.forEach(it => {
    if (PRODUCTS.find(p => p.id === it.id)){ addToCart(it.id, it.qty); added++; }
  });
  if (!added){ showToast('These items are no longer available', null, 'error'); return; }
  closeOrderDetails();
  showToast('Items added to your cart');
  closeOrdersView();
  openCart();
}

function wireOrderDetails(){
  $('#odCloseBtn').addEventListener('click', closeOrderDetails);
  $('#odBackdrop').addEventListener('click', closeOrderDetails);
  $('#odFoot').addEventListener('click', e=>{
    const b = e.target.closest('button');
    if (!b || b.disabled || !_odOrderId) return;
    if (b.hasAttribute('data-od-copy')){
      const done = ()=> showToast('Order number copied');
      if (navigator.clipboard) navigator.clipboard.writeText(_odOrderId).then(done, done); else done();
    } else if (b.hasAttribute('data-od-receipt')){
      closeOrderDetails(); openReceiptModal(_odOrderId);
    } else if (b.hasAttribute('data-od-cancel')){
      closeOrderDetails(); openCancelOrderConfirm(_odOrderId);
    } else if (b.hasAttribute('data-od-reorder')){
      reorderFromOrder(_odOrderId);
    }
  });
  document.addEventListener('keydown', e=>{
    if (e.key === 'Escape' && $('#odModal').classList.contains('open')) closeOrderDetails();
  });
}

function toggleOrderItems(orderId){
  const hidden = document.getElementById('orderItemsHidden-'+orderId);
  const btn = document.getElementById('orderSeeMoreBtn-'+orderId);
  const label = document.getElementById('orderSeeMoreLabel-'+orderId);
  if (!hidden || !btn || !label) return;
  const expanded = hidden.classList.toggle('show');
  btn.classList.toggle('expanded', expanded);
  const hiddenCount = hidden.querySelectorAll('.order-item-row').length;
  label.textContent = expanded ? 'See less' : `See ${hiddenCount} more item${hiddenCount!==1?'s':''}`;
}

function openOrdersView(fromBottom){
  claimMenuReturn('orders');
  setRise($('#ordersView'), fromBottom === true);
  ordersVisibleCount = ORDERS_PAGE_SIZE;
  renderOrdersView();
  syncOrders();
  closeOtherFullScreenViews('ordersView');
  $('#ordersView').classList.add('open');
  document.body.style.overflow = 'hidden';
  clearInterval(openOrdersView._timer);
  openOrdersView._timer = setInterval(renderOrdersView, 15000);
}
function closeOrdersView(){
  $('#ordersView').classList.remove('open');
  document.body.style.overflow = '';
  clearInterval(openOrdersView._timer);
  if (backToMenuIfNeeded('orders')) return;
  returnToCheckoutIfNeeded();
}

/* ============ Order Confirmation (shown right after checkout, before admin processes) ============ */
function openOrderConfirmModal(order){
  const session = getSession() || {};
  const customer = order.customer || {};
  const firstName = (customer.name || '').split(' ')[0] || session.firstName || session.name || 'there';
  const itemCount = order.items.reduce((s,it)=> s + it.qty, 0);

  $('#ocSub').textContent = `Hi ${firstName}, your order for ${itemCount} product${itemCount!==1?'s':''} has been received and is now pending confirmation from our team.`;

  const OC_VISIBLE_ITEMS = 4;
  const ocRenderItemRow = (it, idx) => `
    ${idx>0 ? '<div class="oc-item-divider"></div>' : ''}
    <div class="oc-item-row">
      <div class="oc-item-media"><img src="${productImg(PRODUCTS.find(p=>p.id===it.id) || it)}" alt="${it.name}" onerror="this.classList.add('img-missing')"></div>
      <div class="oc-item-info">
        <div class="oc-item-name">${toDisplayName(it.name)}</div>
        <div class="oc-item-meta">${it.pack} &middot; Qty ${it.qty}</div>
      </div>
      <div class="oc-item-price">${fmtCur(it.price * it.qty, order.currency || 'MVR')}</div>
    </div>
  `;
  const ocVisibleItems = order.items.slice(0, OC_VISIBLE_ITEMS);
  const ocHiddenItems = order.items.slice(OC_VISIBLE_ITEMS);

  $('#ocItems').innerHTML = `
    ${ocVisibleItems.map((it,i)=> ocRenderItemRow(it,i)).join('')}
    ${ocHiddenItems.length ? `
      <div class="oc-items-hidden" id="ocItemsHidden">
        ${ocHiddenItems.map((it,i)=> ocRenderItemRow(it, i + OC_VISIBLE_ITEMS)).join('')}
      </div>
      <button type="button" class="oc-see-more-btn" id="ocSeeMoreBtn" onclick="toggleOcItems()">
        <span id="ocSeeMoreLabel">See ${ocHiddenItems.length} more item${ocHiddenItems.length!==1?'s':''}</span>
        <svg viewBox="0 0 24 24" class="oc-see-more-icon"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    ` : ''}
  `;

  const orderCur = order.currency || 'MVR';
  const subtotal = typeof order.subtotal === 'number' ? order.subtotal : order.total;
  const feeLabel = order.deliveryFee === 0 ? 'Complimentary' : (order.deliveryFee == null ? 'To be confirmed' : fmtCur(order.deliveryFee, orderCur));
  $('#ocTotals').innerHTML = `
    <div class="oc-total-row"><span>Subtotal</span><span>${fmtCur(subtotal, orderCur)}</span></div>
    <div class="oc-total-row"><span>Delivery Fee</span><span>${feeLabel}</span></div>
    <div class="oc-total-row oc-grand"><span>Order Total</span><span>${fmtCur(order.total, orderCur)}</span></div>
  `;

  const contact = customer.mobile || session.mobile || session.email || '—';
  const methodLabels = { pickup:"Showroom Pickup - Male'", delivery:'Home Delivery', boat:'Boat / Dhoni Delivery' };
  const loc = customer.location;
  let locationHtml = '—';
  if (customer.method === 'delivery' && loc && loc.address){
    locationHtml = escapeHtml(loc.address) + (loc.note ? `<br>${escapeHtml(loc.note)}` : '');
  } else if (customer.method === 'boat' && loc && loc.boatDetails){
    locationHtml = `${escapeHtml(loc.boatName)} &middot; ${escapeHtml(loc.boatContact)}${loc.boatDeparture ? `<br>Departs ${new Date(loc.boatDeparture).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}` : ''}<br>${escapeHtml(loc.address)}, ${escapeHtml(loc.islandName)} (${escapeHtml(loc.islandCode)})${loc.note ? `<br>${escapeHtml(loc.note)}` : ''}`;
  } else if (customer.method === 'pickup' && loc){
    locationHtml = `${escapeHtml(loc.store)}${loc.day ? ` &middot; ${escapeHtml(loc.day)}` : ''}${loc.note ? `<br>${escapeHtml(loc.note)}` : ''}`;
  }

  $('#ocDetails').innerHTML = `
    <div><div class="oc-detail-key">Order ID</div><div class="oc-detail-val">${order.id}</div></div>
    <div><div class="oc-detail-key">Order Date</div><div class="oc-detail-val">${formatOrderDate(order.placedAt)}</div></div>
    <div><div class="oc-detail-key">Status</div><div class="oc-detail-val">Pending Confirmation</div></div>
    <div><div class="oc-detail-key">Contact</div><div class="oc-detail-val">${escapeHtml(contact)}</div></div>
    <div><div class="oc-detail-key">${customer.method === 'pickup' ? 'Pickup' : 'Delivery'} Method</div><div class="oc-detail-val">${methodLabels[customer.method] || '—'}</div></div>
    <div><div class="oc-detail-key">${customer.method === 'pickup' ? 'Pickup Details' : 'Delivery To'}</div><div class="oc-detail-val">${locationHtml}</div></div>
  `;

  $('#ocBackdrop').classList.add('show');
  $('#ocModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeOrderConfirmModal(){
  $('#ocBackdrop').classList.remove('show');
  $('#ocModal').classList.remove('open');
  document.body.style.overflow = '';
}
function toggleOcItems(){
  const hidden = $('#ocItemsHidden');
  const btn = $('#ocSeeMoreBtn');
  const label = $('#ocSeeMoreLabel');
  if (!hidden || !btn || !label) return;
  const expanded = hidden.classList.toggle('show');
  btn.classList.toggle('expanded', expanded);
  const hiddenCount = hidden.querySelectorAll('.oc-item-row').length;
  label.textContent = expanded ? 'See less' : `See ${hiddenCount} more item${hiddenCount!==1?'s':''}`;
}

/* ============ Receipt (view / print / save as PDF) ============ */
/* Same layout as the receipt the staff print from the admin panel: A5 page,
   store logo + details, Bill To, items table, Subtotal / GST / Total, terms
   and signature lines. All sizes are in em so the on-screen preview is
   readable on a phone while print / download keep the true A5 sizes. */
const RECEIPT_PAGE_CSS = '@page{ size:A5 portrait; margin:7mm 8mm; }';
const RECEIPT_LOGO = 'img/icon-192.png';
let _receiptOrderId = null;

const RECEIPT_DOC_CSS = `
.rc-doc{font-family:Arial,Helvetica,sans-serif;color:#111;font-size:9px;line-height:1.4;text-align:left;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
.rc-doc *{box-sizing:border-box;}
.rc-doc table{border-collapse:collapse;}
.rc-top{width:100%;} .rc-top td{vertical-align:top;padding:0;}
.rc-logo{width:13mm;height:13mm;min-width:40px;min-height:40px;object-fit:contain;display:block;border-radius:0;}
.rc-bn{font-size:1.4em;font-weight:700;margin-bottom:1px;} .rc-bi{font-size:.95em;line-height:1.38;}
.rc-dm{text-align:right;line-height:1.45;white-space:nowrap;} .rc-dt{font-size:1.75em;font-weight:700;letter-spacing:.02em;margin-bottom:3px;line-height:1.1;}
.rc-rule{border-top:1px solid #111;margin:8px 0 9px;}
.rc-lbl{font-size:.95em;} .rc-cn{font-weight:600;font-size:1.15em;}
.rc-items{width:100%;margin-top:9px;}
.rc-items tr{page-break-inside:avoid;}
.rc-items th,.rc-items td{border:.5px solid #111;padding:4px 4px;vertical-align:top;}
.rc-items{font-size:.95em;}
.rc-items th{font-weight:600;text-align:left;} .rc-items td{font-weight:400;}
.rc-items .r{text-align:right;white-space:nowrap;} .rc-items .c{text-align:center;width:2.4em;}
.rc-sku{font-size:.88em;color:#444;margin-top:1px;}
.rc-doc .cur-icon{height:.82em;width:auto;vertical-align:-.04em;margin-right:1px;}
.rc-end{page-break-inside:avoid;break-inside:avoid;}
.rc-tot{margin:8px 0 0 auto;min-width:62%;} .rc-tot td{padding:2px 0 2px 14px;font-size:1.06em;white-space:nowrap;} .rc-tot .r{text-align:right;}
.rc-tot .grand td{font-size:1.25em;font-weight:700;padding-top:4px;}
.rc-terms{margin-top:10px;border-top:1px solid #111;padding-top:5px;font-size:.95em;} .rc-terms b{display:block;font-size:1em;font-weight:600;margin-bottom:2px;}
.rc-sigs{width:100%;margin-top:13mm;} .rc-sigs td{width:46%;border-top:.5px solid #111;text-align:center;padding-top:3px;} .rc-sigs td.gap{width:8%;border-top:0;}
@media print{ .rc-doc{font-size:8.5px;} }
`;

function ensureReceiptStyles(){
  if (document.getElementById('receiptDocStyle')) return;
  const s = document.createElement('style');
  s.id = 'receiptDocStyle';
  // The receipt is always a white paper document, even in dark mode.
  s.textContent = RECEIPT_DOC_CSS +
    '#receiptPaper.receipt-paper{width:100%;max-width:560px;font-family:Arial,Helvetica,sans-serif;background:#fff;color:#111;padding:18px 14px;}' +
    '@media print{ #receiptPaper.receipt-paper{max-width:none;padding:0;} }';
  document.head.appendChild(s);
}

function receiptStoreInfo(){
  const c = (window.MaziSite && MaziSite.cfg) || {};   // live from the staff Settings page
  const t = v => (typeof v === 'string' && v.trim()) ? v.trim() : '';
  return {
    name: t(c.store_name) || 'MAZI General Trade',
    addr: t(c.store_addr) || "Male', Republic of Maldives",
    email: t(c.store_email) || 'mazigeneraltrade@gmail.com',
    phone: t(c.store_phone) || '+960 929 1600',
    tin: t(c.store_gst_tin),
  };
}

function receiptDocDate(ts){ const d = new Date(ts); return (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear(); }

function renderReceiptContent(order, logoSrc){
  const store = receiptStoreInfo();
  const cur = order.currency || 'MVR';
  const rate = (typeof GST_RATE === 'number' && GST_RATE >= 0) ? GST_RATE : 0.08;
  const fee = Number(order.deliveryFee) || 0;
  const gst = Number(order.gst) || 0;
  const total = Number(order.total) || 0;
  const net = Math.round((total - gst - fee) * 100) / 100;
  const status = order.cancelled ? 'Cancelled' : ORDER_STEPS[orderStatusIndex(order)].label;
  const payment = (typeof OD_PAY_LABEL !== 'undefined' && OD_PAY_LABEL[order.paymentMethod]) || '';
  const c = order.customer || {};
  const logo = logoSrc || RECEIPT_LOGO;

  const meta = [
    ['Order #:', order.id],
    ['Date:', receiptDocDate(order.placedAt)],
    payment ? ['Payment:', payment] : null,
    ['Status:', status],
  ].filter(Boolean).map(r => `<div>${escapeHtml(r[0])} ${escapeHtml(r[1])}</div>`).join('');

  const rows = order.items.map((it, i) => {
    const qty = Number(it.qty) || 0;
    const inc = Number(it.price) || 0;                 // GST-included unit price, as stored
    const disc = Number(it.discount) || 0;
    let pack = it.pack ? String(it.pack) : '';
    const name = toDisplayName(it.name);
    if (pack && name.toLowerCase().replace(/[^a-z0-9]/g, '').indexOf(pack.toLowerCase().replace(/[^a-z0-9]/g, '')) >= 0) pack = '';
    const sub = [it.id ? 'SKU: ' + it.id : '', pack].filter(Boolean).join(' · ');
    const unit = it.unit ? ' ' + String(it.unit).toLowerCase() : '';
    return `<tr><td class="c">${i + 1}</td>
      <td>${escapeHtml(name)}${sub ? `<div class="rc-sku">${escapeHtml(sub)}</div>` : ''}</td>
      <td class="r">${escapeHtml(qty + unit)}</td>
      <td class="r">${fmtCur(inc / (1 + rate), cur)}</td>
      <td class="r">${disc.toFixed(2)}</td>
      <td class="r">${fmtCur(inc * qty - disc, cur)}</td></tr>`;
  }).join('');

  const totals = [
    ['Subtotal', net],
    ['Tax (GST ' + Math.round(rate * 100) + '%)', gst],
    fee > 0 ? ['Delivery Fee', fee] : null,
    ['Total', total, true],
  ].filter(Boolean).map(r => `<tr class="${r[2] ? 'grand' : ''}"><td>${escapeHtml(r[0])}</td><td class="r">${fmtCur(r[1], cur)}</td></tr>`).join('');

  return `<div class="rc-doc">
    <table class="rc-top"><tr>
      <td style="width:15mm;min-width:48px"><img class="rc-logo" src="${escapeHtml(logo)}" alt="" onerror="this.style.display='none'"></td>
      <td><div class="rc-bn">${escapeHtml(store.name)}</div>
        <div class="rc-bi">${escapeHtml(store.addr)}${store.phone ? `<br>Tel: ${escapeHtml(store.phone)}` : ''}<br>Email: ${escapeHtml(store.email)}${store.tin ? `<br><b>GST TIN: ${escapeHtml(store.tin)}</b>` : ''}</div></td>
      <td class="rc-dm" style="width:44%;padding-left:6px"><div class="rc-dt">RECEIPT</div>${meta}</td>
    </tr></table>
    <div class="rc-rule"></div>
    <div class="rc-lbl">Bill To</div>
    <div class="rc-cn">${escapeHtml(c.name || 'Walk-In Customer')}</div>
    ${c.mobile ? `<div class="rc-lbl">${escapeHtml(c.mobile)}</div>` : ''}
    <table class="rc-items"><thead><tr><th class="c">#</th><th>Item Description</th><th class="r">Qty</th><th class="r">Unit Price</th><th class="r">Disc</th><th class="r">Total</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="rc-end">
      <table class="rc-tot">${totals}</table>
      <div class="rc-terms"><b>TERMS &amp; CONDITIONS</b>
        <div>Please check and accept the goods. If the goods are not in good condition, do not accept them and call us${store.phone ? ' on ' + escapeHtml(store.phone) : ''}.</div>
        <div>Thank you for shopping with ${escapeHtml(store.name)}.</div></div>
      <table class="rc-sigs"><tr><td>Authorized Signature</td><td class="gap"></td><td>Received By</td></tr></table>
    </div>
  </div>`;
}

// The receipt now lays out like a normal A5 page, so there is nothing to
// scale — just make sure no leftover transform / fixed height remains.
function fitReceiptPaper(){
  const wrap = $('#receiptPaperWrap');
  const paper = $('#receiptPaper');
  if (!paper) return;
  paper.style.transform = 'none';
  if (wrap) wrap.style.height = 'auto';
}

function openReceiptModal(orderId){
  const orders = getOrders();
  const order = orders.find(o=> o.id === orderId);
  if (!order) return;
  _receiptOrderId = orderId;
  ensureReceiptStyles();
  $('#receiptContent').innerHTML = renderReceiptContent(order);
  requestAnimationFrame(fitReceiptPaper);
  $('#receiptBackdrop').classList.add('show');
  $('#receiptModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeReceiptModal(){
  $('#receiptBackdrop').classList.remove('show');
  $('#receiptModal').classList.remove('open');
  document.body.style.overflow = '';
}

function printReceipt(){
  let styleTag = document.getElementById('receiptPrintStyle');
  if (!styleTag){
    styleTag = document.createElement('style');
    styleTag.id = 'receiptPrintStyle';
    document.head.appendChild(styleTag);
  }
  styleTag.textContent = RECEIPT_PAGE_CSS;
  window.print();
}

function buildReceiptStandaloneHtml(order){
  const logo = new URL(RECEIPT_LOGO, location.href).href;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Receipt - Order #${escapeHtml(order.id)}</title>
<style>
  ${RECEIPT_PAGE_CSS}
  *{box-sizing:border-box;}
  body{margin:0;background:#F8F7F2;display:flex;justify-content:center;padding:24px 12px;}
  .receipt-paper{background:#fff;width:100%;max-width:560px;box-shadow:0 2px 10px rgba(15,58,46,.14);padding:18px 14px;}
  ${RECEIPT_DOC_CSS}
  @media print{ body{background:#fff;padding:0;} .receipt-paper{box-shadow:none;max-width:none;padding:0;} }
</style>
</head>
<body>
  <div class="receipt-paper">${renderReceiptContent(order, logo).replace(/src="img\//g, 'src="' + new URL('img/', location.href).href)}</div>
</body>
</html>`;
}

function downloadReceipt(){
  const orders = getOrders();
  const order = orders.find(o=> o.id === _receiptOrderId);
  if (!order) return;
  const html = buildReceiptStandaloneHtml(order);
  const blob = new Blob([html], { type:'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `receipt-${order.id}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Receipt downloaded');
}

// Supabase surfaces raw Postgres errors (e.g. "duplicate key value violates
// unique constraint \"profiles_mobile_key\"") straight through, which reads
// as gibberish to a shopper. Translate the ones we know how to explain.
function friendlyProfileError(err){
  const raw = (err && err.message) || '';
  if (/profiles_mobile_key/i.test(raw) || (/duplicate key/i.test(raw) && /mobile/i.test(raw))){
    return 'That mobile number is already linked to another account. Please use a different number.';
  }
  return raw || 'Could not save your profile. Please try again.';
}

// Splits one typed "Full Name" into { first, last } — last word becomes
// the last name, everything before it stays the first name. Used wherever
// we only ever collected a single combined name field (onboarding, old
// Google sign-ins) so First Name / Last Name end up filled in properly
// instead of the whole name sitting in First Name with Last Name empty.
function splitFullName(full){
  const parts = String(full || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first: parts[0] || '', last: '' };
  return { first: parts.slice(0, -1).join(' '), last: parts[parts.length - 1] };
}

/* ============ Profile page ============ */
// Fills the avatar / name / email block at the top of the Profile page.
function updatePvHero(){
  const session = getSession() || {};
  const first = ($('#pvFirstName')?.value || session.firstName || session.name || '').trim();
  const last = ($('#pvLastName')?.value || session.lastName || '').trim();
  const full = `${first} ${last}`.trim();
  const initials = (first.charAt(0) + last.charAt(0)).toUpperCase() || (session.email || '?').charAt(0).toUpperCase();
  const av = $('#pvAvatar'), nm = $('#pvHeroName'), em = $('#pvHeroEmail');
  if (av) av.textContent = initials;
  if (nm) nm.textContent = full || 'My Profile';
  if (em) em.textContent = session.email || 'Manage your details and account settings';
}
function openProfileView(){
  claimMenuReturn('profile');
  const session = getSession() || {};
  populateOnboardAtolls();
  populatePvBusinessTypes();
  // Onboarding only ever asked for one combined "Full Name" field, so old
  // sessions have the whole name (e.g. "Monir Ahmed") sitting in firstName
  // with lastName empty. Split it here so the two fields show correctly —
  // otherwise a shopper sees an empty Last Name box, fills it in themselves,
  // and ends up with the last name doubled everywhere ("Monir Ahmed Ahmed").
  let pvFirst = session.firstName || session.name || '';
  let pvLast = session.lastName || '';
  const pvFirstTrimmed = pvFirst.trim();
  if (!pvLast && pvFirstTrimmed.includes(' ')){
    const split = splitFullName(pvFirstTrimmed);
    pvFirst = split.first;
    pvLast = split.last;
  } else if (pvLast && pvFirstTrimmed.includes(' ')){
    // First Name already contains the full "First Last" string while Last
    // Name is separately populated (stale data from before this was fixed) —
    // strip the last name back out instead of showing it twice.
    const pvLastTrimmed = pvLast.trim();
    if (pvFirstTrimmed === pvLastTrimmed){
      pvFirst = '';
    } else if (pvFirstTrimmed.endsWith(' ' + pvLastTrimmed)){
      pvFirst = pvFirstTrimmed.slice(0, pvFirstTrimmed.length - pvLastTrimmed.length).trim();
    }
  }
  $('#pvFirstName').value = pvFirst;
  $('#pvLastName').value = pvLast;
  $('#pvEmail').value = session.email || '';
  $('#pvMobile').value = (session.mobile || '').replace('+960', '');
  $('#pvDob').value = session.dob || '';
  $('#pvAtoll').value = session.atoll || 'Kaafu (K)';
  $('#pvCity').value = session.city || '';
  setPvAccountType(session.accountType || 'residence');
  $('#pvBusinessName').value = session.businessName || '';
  $('#pvBusinessType').value = session.businessType || 'Wholesale / Trading';
  $('#pvGstTin').value = session.gstTin || '';
  syncCurrencyToggleUI();
  initProfileNotifToggle();
  updatePvHero();
  closeOtherFullScreenViews('profileView');
  $('#profileView').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeProfileView(){
  $('#profileView').classList.remove('open');
  document.body.style.overflow = '';
  if (backToMenuIfNeeded('profile')) return;
  returnToCheckoutIfNeeded();
}
function saveProfileView(){
  const session = getSession() || {};
  const firstName = $('#pvFirstName').value.trim() || session.firstName || 'Account';
  const mobileDigits = $('#pvMobile').value.trim().replace(/[^0-9]/g, '');
  // profiles.mobile is UNIQUE, and Postgres only lets that skip duplicate
  // checks on NULL — not on ''. Sending '' here for "no number" means the
  // second account that ever saves with an empty Contact Number collides
  // with the first ("duplicate key value violates unique constraint
  // \"profiles_mobile_key\""). null is what the signup trigger already uses
  // for this same reason (see supabase/01_schema.sql) — match it here.
  const mobile = mobileDigits ? `+960${mobileDigits}` : (session.mobile || null);
  const lastName = $('#pvLastName').value.trim();
  // Email is read-only on this page (it's the sign-in address) — keep it
  // exactly as-is instead of resaving whatever sits in the disabled input.
  const email = session.email || '';
  const dob = $('#pvDob').value;
  const atoll = $('#pvAtoll').value;
  const city = $('#pvCity').value.trim();
  const businessName = pvAccountType === 'business' ? $('#pvBusinessName').value.trim() : '';
  const businessType = pvAccountType === 'business' ? $('#pvBusinessType').value : '';
  const gstTin = pvAccountType === 'business' ? $('#pvGstTin').value.trim() : '';

  const gstField = $('#pvGstTinField');
  const gstError = $('#pvGstTinError');
  gstField?.classList.remove('has-error');
  if (gstError) gstError.hidden = true;
  if (gstTin && !/^\d{7}GST\d{3}$/i.test(gstTin)){
    gstField?.classList.add('has-error');
    if (gstError) gstError.hidden = false;
    return;
  }

  if (mobile) updateRegisteredAccountName(mobile, firstName);

  const applyLocally = ()=> setSession({
    ...session,
    name: firstName,
    firstName,
    lastName,
    email,
    mobile,
    dob,
    atoll,
    city,
    accountType: pvAccountType,
    businessName,
    businessType,
    gstTin,
    currency: getCurrency(),
  });

  if (!window.MaziAPI || !MaziAPI.updateProfile){
    applyLocally();
    showToast('Profile updated');
    return;
  }
  const saveBtn = $('#pvSaveBtn');
  if (saveBtn){ saveBtn.disabled = true; saveBtn.textContent = 'Saving...'; }
  MaziAPI.updateProfile({
    name: firstName,
    last_name: lastName,
    email,
    mobile,
    atoll,
    city,
    account_type: pvAccountType,
    business_type: pvAccountType === 'business' ? (businessType || 'Wholesale / Trading') : null,
    business_name: pvAccountType === 'business' ? (businessName || null) : null,
    gst_tin: pvAccountType === 'business' ? (gstTin || null) : null,
  }).then(()=>{
    applyLocally();
    updatePvHero();
    showToast('Profile updated');
  }).catch(err=>{
    showToast(friendlyProfileError(err), null, 'error');
  }).finally(()=>{
    if (saveBtn){ saveBtn.disabled = false; saveBtn.textContent = 'Save Profile'; }
  });
}

/* ============ Atoll / island data ============ */
const ATOLLS = {
  'HA (Haa Alif)': ['Dhidhdhoo', 'Hoarafushi', 'Kelaa', 'Ihavandhoo'],
  'HDh (Haa Dhaalu)': ['Kulhudhuffushi', 'Nolhivaranfaru', 'Hanimaadhoo'],
  'Sh (Shaviyani)': ['Funadhoo', 'Feydhoo', 'Milandhoo'],
  'N (Noonu)': ['Manadhoo', 'Holhudhoo', 'Velidhoo'],
  'R (Raa)': ['Ungoofaaru', 'Dhuvaafaru', 'Alifushi'],
  'B (Baa)': ['Eydhafushi', 'Thulhaadhoo', 'Dharavandhoo'],
  'Lh (Lhaviyani)': ['Naifaru', 'Hinnavaru'],
  'K (Kaafu)': ["Male'", "Hulhumale'", 'Thulusdhoo', 'Guraidhoo', 'Maafushi'],
  'AA (Alifu Alifu)': ['Rasdhoo', 'Thoddoo', 'Ukulhas'],
  'ADh (Alifu Dhaalu)': ['Mahibadhoo', 'Dhigurah', 'Dhangethi'],
  'V (Vaavu)': ['Felidhoo', 'Keyodhoo'],
  'M (Meemu)': ['Muli', 'Naalaafushi', 'Dhiggaru'],
  'F (Faafu)': ['Nilandhoo', 'Magoodhoo'],
  'Dh (Dhaalu)': ['Kudahuvadhoo', 'Meedhoo'],
  'Th (Thaa)': ['Veymandoo', 'Thimarafushi', 'Guraidhoo'],
  'L (Laamu)': ['Fonadhoo', 'Gan', 'Maabaidhoo'],
  'GA (Gaafu Alifu)': ['Villingili', 'Maamendhoo'],
  'GDh (Gaafu Dhaalu)': ['Thinadhoo', 'Madaveli'],
  'Gn (Gnaviyani)': ['Fuvahmulah'],
  'S (Addu)': ['Hithadhoo', 'Maradhoo', 'Feydhoo', 'Hulhudhoo'],
};

function populateAtollSelect(selectId){
  const sel = $(selectId);
  sel.innerHTML = Object.keys(ATOLLS).map(atoll => `<option value="${atoll}">${atoll}</option>`).join('');
}
function populateIslandSelect(selectId, atoll){
  const sel = $(selectId);
  const cities = ATOLLS[atoll] || [];
  sel.innerHTML = cities.map(c => `<option>${c}</option>`).join('');
}
function ckIsMaleIsland(island){
  return MALE_ISLANDS.indexOf(String(island || '').trim()) >= 0;
}
function renderDeliveryEstimate(){
  const island = $('#cdIsland').value;
  const male = ckIsMaleIsland(island);
  $('#cdEstimateTitle').textContent = male ? "Male' Delivery" : `${island || 'Island'} Delivery`;
  $('#cdEstimateSub').textContent = 'Cargo boat / speedboat / air freight';
  const feeEl = $('#cdEstimateFee');
  const etaEl = $('#cdEstimateEta');
  if (male){
    feeEl.textContent = 'Complimentary';
    feeEl.classList.add('ck-complimentary');
    feeEl.classList.remove('ck-tbc');
    etaEl.textContent = 'Same Day';
  } else {
    feeEl.textContent = 'To be confirmed';
    feeEl.classList.remove('ck-complimentary');
    feeEl.classList.add('ck-tbc');
    etaEl.textContent = '2–4 Working Days';
  }
}

/* ============ Login success animation ============
   Shown right after a successful sign in / sign up (replaces the old
   "Welcome! set up your account" onboarding form). */
let loginSuccessTimer = null;
let loginSuccessLeaveTimer = null;
function buildLoginSuccessParticles(){
  const wrap = $('#lsParticles');
  if (!wrap) return;
  wrap.innerHTML = '';
  const colors = ['#164B3B', '#2E8C6C', '#3FA57F', '#E9C46A', '#F1D88F'];
  const count = 16;
  for (let i = 0; i < count; i++){
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    const dist = 56 + Math.random() * 26;
    const p = document.createElement('span');
    p.className = 'ls-particle' + (i % 3 === 0 ? ' is-bar' : '');
    p.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
    p.style.setProperty('--dy', (Math.sin(angle) * dist).toFixed(1) + 'px');
    p.style.setProperty('--rot', Math.round(Math.random() * 360) + 'deg');
    p.style.setProperty('--size', (5 + Math.random() * 5).toFixed(1) + 'px');
    p.style.setProperty('--delay', (1.55 + Math.random() * 0.12).toFixed(2) + 's');
    p.style.background = colors[i % colors.length];
    wrap.appendChild(p);
  }
}
function showLoginSuccess(name, isNew){
  const root = $('#loginSuccess');
  if (!root) return;
  clearTimeout(loginSuccessTimer);
  clearTimeout(loginSuccessLeaveTimer);

  const first = String(name || '').trim().split(/\s+/)[0];
  const hasName = first && first !== 'Account' && !first.includes('@');
  $('#lsSub').textContent = isNew
    ? (hasName ? `Welcome to MAZI, ${first}!` : 'Welcome to MAZI!')
    : (hasName ? `Welcome back, ${first}!` : 'Welcome back!');

  buildLoginSuccessParticles();
  root.classList.remove('show', 'leaving');
  void root.offsetWidth; // restart every animation from the top
  root.classList.add('show');
  root.setAttribute('aria-hidden', 'false');

  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  loginSuccessTimer = setTimeout(hideLoginSuccess, reduce ? 1400 : 3800);
}
function hideLoginSuccess(){
  const root = $('#loginSuccess');
  if (!root || !root.classList.contains('show') || root.classList.contains('leaving')) return;
  clearTimeout(loginSuccessTimer);
  root.classList.add('leaving');
  loginSuccessLeaveTimer = setTimeout(()=>{
    root.classList.remove('show', 'leaving');
    root.setAttribute('aria-hidden', 'true');
  }, 450);
}

// Smooth height morph used when the auth card switches between the mobile-
// number step and the OTP step (they're different heights) so it resizes
// instead of jumping.
function animateAuthCardHeight(scrollEl, startHeight){
  scrollEl.style.transition = 'none';
  scrollEl.style.overflow = 'hidden';
  scrollEl.style.height = startHeight + 'px';
  // eslint-disable-next-line no-unused-expressions
  void scrollEl.offsetHeight; // force reflow so the browser registers the start height
  const endHeight = scrollEl.scrollHeight;
  scrollEl.style.transition = 'height .38s var(--ease-glass)';
  scrollEl.style.height = endHeight + 'px';

  const cleanup = () => {
    scrollEl.style.height = '';
    scrollEl.style.overflow = '';
    scrollEl.style.transition = '';
    scrollEl.removeEventListener('transitionend', cleanup);
  };
  scrollEl.addEventListener('transitionend', cleanup);
  // Safety fallback in case transitionend doesn't fire (e.g. height didn't change)
  setTimeout(cleanup, 450);
}

/* ============ Search ============ */
let searchDebounceTimer = null;
const SEARCH_LOADING_DELAY = 450; // ms — how long the skeleton shows before results render

/* ============ Search helpers: remove (x) + jump to results ============ */
// Shows the little (x) inside the web and mobile search boxes only while there is text.
function syncSearchClear(){
  const has = !!(($('#searchInput')?.value || '') || ($('#mobileSearchInput')?.value || ''));
  const a = $('#searchClear'), b = $('#mobileSearchClear');
  if (a) a.hidden = !has;
  if (b) b.hidden = !has;
}

// Removes the search everywhere (both inputs, the filter, the "Results for" heading).
function clearSearch(){
  $('#searchInput').value = '';
  $('#mobileSearchInput').value = '';
  handleSearch('');                       // clears the debounce timer + shows every item again
  syncSearchClear();
  if ($('#mobileSearchPanel').classList.contains('open')){
    renderMobileSearchBody('');
    $('#mobileSearchInput').focus();
  } else if (!window.matchMedia('(max-width: 720px)').matches){
    $('#searchInput').focus();            // on mobile this would re-open the panel, so skip it
  }
}

// On mobile the results sit below the banner / categories, so after a search bring the
// "Results for ..." heading to the top (under the sticky search pill) instead of leaving
// the person at the top of the page.
function scrollToResults(){
  // NB: the first .section-head on the page is "Popular Products" — the results heading is the one holding #sectionTitle.
  const head = $('#sectionTitle')?.closest('.section-head') || document.querySelector('.section-head:not(.popular-head)');
  if (!head) return;
  let offset = 8;
  const sticky = $('#heroSearchSticky');
  if (sticky && sticky.offsetParent !== null){
    offset += sticky.offsetHeight;                    // mobile: pill stays stuck at the top
  } else {
    const nav = $('.navbar');                         // desktop: the navbar stays up while the search box is focused
    if (nav && !nav.classList.contains('nav-hidden')) offset += nav.offsetHeight;
  }
  const top = head.getBoundingClientRect().top + window.pageYOffset - offset;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}

// Set when a search was submitted (Enter / suggestion tap / closing the panel) so the page
// jumps to the results once they have actually rendered (not while the skeleton is showing,
// which has a different height and made the scroll land in the wrong place).
let scrollAfterSearchRender = false;
let searchRenderPending = false;

function handleSearch(value){
  const query = value.trim().toLowerCase();
  clearTimeout(searchDebounceTimer);
  searchRenderPending = false;

  // Empty query (e.g. clearing the search box) — no need to fake a loading state.
  if (!query){
    scrollAfterSearchRender = false;
    state.query = query;
    renderProducts();
    return;
  }

  renderSkeletons();
  searchRenderPending = true;
  searchDebounceTimer = setTimeout(()=>{
    searchRenderPending = false;
    state.query = query;
    renderProducts();
    const typingOnDesktop = !window.matchMedia('(max-width: 720px)').matches && document.activeElement === $('#searchInput');
    if (scrollAfterSearchRender || typingOnDesktop){
      scrollAfterSearchRender = false;
      requestAnimationFrame(scrollToResults);
    }
  }, SEARCH_LOADING_DELAY);
}

// Jump to the results: right away if they are already rendered, otherwise as soon as they are.
function showSearchResults(){
  if (searchRenderPending) scrollAfterSearchRender = true;
  else setTimeout(scrollToResults, 80);   // after the panel closes and page scrolling is unlocked
}

const MAX_RECENT_SEARCHES = 8;

function addRecentSearch(term){
  term = term.trim();
  if (!term) return;
  state.recentSearches = [term, ...state.recentSearches.filter(t => t.toLowerCase() !== term.toLowerCase())].slice(0, MAX_RECENT_SEARCHES);
  saveRecentSearches();
}

function removeRecentSearch(term){
  state.recentSearches = state.recentSearches.filter(t => t !== term);
  saveRecentSearches();
  renderMobileSearchBody($('#mobileSearchInput').value);
}

function clearAllRecentSearches(){
  state.recentSearches = [];
  saveRecentSearches();
  renderMobileSearchBody($('#mobileSearchInput').value);
}

function commitMobileSearch(term){
  term = term.trim();
  if (!term) return;
  addRecentSearch(term);
  $('#searchInput').value = term;
  handleSearch(term);
  closeMobileSearch();
  syncSearchClear();
  showSearchResults();
}

function renderMobileSearchBody(rawValue){
  const value = (rawValue || '').trim().toLowerCase();
  const body = $('#mobileSearchBody');

  if (value){
    const matches = PRODUCTS.filter(p => p.name.toLowerCase().includes(value)).slice(0, 8);
    if (matches.length === 0){
      body.innerHTML = `<p class="ms-empty">No suggestions for "${escapeHtml(rawValue)}"</p>`;
      return;
    }
    body.innerHTML = `
      <div class="ms-section-head"><span>Suggestions</span></div>
      ${matches.map(p => `
        <button class="ms-suggest-row" data-suggest="${toDisplayName(p.name).replace(/"/g,'&quot;')}">
          <span class="ms-row-icon"><img src="${productImg(p)}" alt="" onerror="this.classList.add('img-missing')"></span>
          <span class="ms-row-text">${toDisplayName(p.name)}</span>
        </button>
      `).join('')}
    `;
    $$('[data-suggest]').forEach(btn=>{
      btn.addEventListener('click', ()=> commitMobileSearch(btn.dataset.suggest));
    });
    return;
  }

  if (state.recentSearches.length === 0){
    body.innerHTML = `<p class="ms-empty">No recent searches yet.</p>`;
    return;
  }

  body.innerHTML = `
    <div class="ms-section-head">
      <span>Recent Searches</span>
      <button class="ms-clear-all" id="msClearAll">Clear all</button>
    </div>
    <div class="ms-recent-tags">
      ${state.recentSearches.map(term => `
        <button class="ms-recent-tag" data-recent="${escapeHtml(term)}" title="${escapeHtml(term)}">
          <span class="ms-recent-tag-label">${escapeHtml(term)}</span>
          <span class="ms-recent-tag-remove" data-remove-recent="${escapeHtml(term)}" aria-label="Remove">&times;</span>
        </button>
      `).join('')}
    </div>
  `;

  $('#msClearAll')?.addEventListener('click', clearAllRecentSearches);
  $$('[data-recent]').forEach(btn=>{
    btn.addEventListener('click', (e)=>{
      if (e.target.closest('[data-remove-recent]')) return;
      commitMobileSearch(btn.dataset.recent);
    });
  });
  $$('[data-remove-recent]').forEach(el=>{
    el.addEventListener('click', (e)=>{ e.stopPropagation(); removeRecentSearch(el.dataset.removeRecent); });
  });
}

function openMobileSearch(){
  // The panel lives inside the navbar. If the navbar is currently slid away
  // (scrolled down), the panel would slide off-screen with it and only its
  // body would peek out — so bring the navbar back before opening.
  $('.navbar')?.classList.remove('nav-hidden');
  $('#mobileSearchPanel').classList.add('open');
  $('#mobileSearchBackdrop').classList.add('show');
  document.body.style.overflow = 'hidden';
  const current = $('#searchInput').value || '';
  $('#mobileSearchInput').value = current;
  renderMobileSearchBody(current);
  syncSearchClear();
  setTimeout(()=> $('#mobileSearchInput').focus(), 100);
}

function closeMobileSearch(){
  $('#mobileSearchPanel').classList.remove('open');
  $('#mobileSearchBackdrop').classList.remove('show');
  document.body.style.overflow = '';
}

/* ============ Navbar hide on scroll + sidebar pin ============ */
// The sidebar card uses `position: sticky; top: var(--nav-offset)` in CSS,
// so the browser handles pinning/unpinning natively (including stopping at
// the bottom of the tall sidebar column) — no manual fixed/bottom class
// juggling needed. We only need to keep --nav-offset in sync with whether
// the navbar is currently shown or hidden, and CSS transitions the `top`
// value smoothly in step with the navbar's own reveal animation so no gap
// ever flashes open above the card.
function initNavScroll(){
  const nav = $('.navbar');
  const root = document.documentElement;
  const gap = 8; // breathing room below the navbar when it's visible
  let lastFullH = 0;

  function setOffset(){
    const hidden = nav.classList.contains('nav-hidden');
    const rawH = hidden ? 0 : nav.offsetHeight;
    const h = hidden ? 20 : rawH + gap;
    root.style.setProperty('--nav-offset', h + 'px');
    root.style.setProperty('--nav-flush', rawH + 'px');
    // Stable "navbar fully shown" height — the sidebar category list sizes
    // itself from this so it only scrolls when it truly can't fit the screen
    // (and doesn't resize every time the navbar hides while scrolling).
    if (!hidden && rawH !== lastFullH){
      lastFullH = rawH;
      root.style.setProperty('--nav-full', rawH + 'px');
      if (typeof updateSidebarRail === 'function') requestAnimationFrame(updateSidebarRail);
    }
    return h;
  }

  let lastY = window.scrollY;
  let ticking = false;
  let navHoldUntil = 0;

  // Called after add-to-cart: slide the navbar back down (if it was tucked
  // away) and keep it there briefly so the cart animation is visible.
  window.revealNavbar = function(holdMs){
    navHoldUntil = Date.now() + (holdMs || 1800);
    if (nav.classList.contains('nav-hidden')){
      nav.classList.remove('nav-hidden');
      setOffset();
      return true;
    }
    return false;
  };

  function tick(){
    const currentY = window.scrollY;

    const wasHidden = nav.classList.contains('nav-hidden');
    // Never hide the navbar while the search panel is open (it's a child of it).
    const searchOpen = $('#mobileSearchPanel')?.classList.contains('open');
    const typingSearch = document.activeElement && document.activeElement.id === 'searchInput';
    const shouldHide = !searchOpen && !typingSearch && Date.now() > navHoldUntil && currentY > lastY && currentY > 4;
    if (shouldHide !== wasHidden){
      nav.classList.toggle('nav-hidden', shouldHide);
      // Hiding/showing the navbar only moves it (transform), it doesn't
      // change its own box size, so ResizeObserver never fires for this —
      // update the offset by hand or the sticky categories sidebar is left
      // pinned to where the navbar used to be, leaving a blank gap above it.
      setOffset();
    }

    // Hysteresis on the compact toggle: enter compact only past 60px,
    // exit only once scrolled back under 12px. A single shared threshold
    // caused rapid on/off flapping (and a visible jitter/"explosion")
    // whenever scroll position hovered near it, which happens constantly
    // on touch scroll.
    const wasCompact = nav.classList.contains('nav-compact');
    let isCompact = wasCompact;
    if (!wasCompact && currentY > 60) isCompact = true;
    else if (wasCompact && currentY < 12) isCompact = false;
    if (isCompact !== wasCompact){
      nav.classList.toggle('nav-compact', isCompact);
    }

    lastY = currentY;
    ticking = false;
  }

  setOffset();

  // Keep --nav-offset/--nav-flush glued to the navbar's real, current
  // height at all times, including mid-transition. A ResizeObserver fires
  // on every actual layout change the navbar goes through (each frame of
  // the compact-mode shrink/grow), so the sticky categories bar below it
  // never reads a stale height — no more guessing how long the CSS
  // transition takes.
  if ('ResizeObserver' in window){
    new ResizeObserver(setOffset).observe(nav);
  }

  window.addEventListener('scroll', ()=>{
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(tick);
  }, { passive:true });

  window.addEventListener('resize', rafDebounce(()=>{
    setOffset();
    updateCategoryHighlights();
  }));
}

/* ============ Init / event wiring ============ */
// The shop is admin-controlled: everything staff add/edit/hide in
// /admin -> Stock (name, price, pack, unit, icon, image, new products,
// hidden products) is pulled from the server here and applied on top of
// the PRODUCTS list, which only exists for an instant first paint before
// this runs. Stock-only changes get a cheap price/label refresh; anything
// structural (add/remove/rename/etc.) triggers a full re-render.
// Categories staff add / rename in /admin show up here live (no reload).
// Sub-categories of Household & Cleaning (add / rename / delete in /admin -> Categories) — live too.
const BUILTIN_SUB_RE = {};
HOUSEHOLD_SUBS.forEach(s=>{ BUILTIN_SUB_RE[s.id] = s.re; });
function syncSubCategoriesFromServer(){
  if (!window.MaziAPI || !MaziAPI.listSubCategories) return;
  MaziAPI.listSubCategories().then(rows=>{
    rows = (rows || []).filter(r=> r.category_id === 'household');
    if (!rows.length) return;   // table missing / empty: keep the built-in list
    const next = rows.map(r=> ({ id:r.id, name:r.name, re: BUILTIN_SUB_RE[r.id] || null }));
    const same = next.length === HOUSEHOLD_SUBS.length && next.every((s,i)=> s.id === HOUSEHOLD_SUBS[i].id && s.name === HOUSEHOLD_SUBS[i].name);
    if (same) return;
    HOUSEHOLD_SUBS.length = 0;
    next.forEach(s=> HOUSEHOLD_SUBS.push(s));
    if (state.sub && !HOUSEHOLD_SUBS.some(s=> s.id === state.sub)) state.sub = '';
    renderCategoryNav();
    try{ if (typeof renderProducts === 'function') renderProducts(); }catch(e){}
  }).catch(()=>{});
}
function syncCategoriesFromServer(){
  syncSubCategoriesFromServer();
  if (!window.MaziAPI || !MaziAPI.listCategories) return;
  MaziAPI.listCategories().then(rows=>{
    let changed = false;
    (rows || []).forEach(r=>{
      const c = CATEGORIES.find(x=> x.id === r.id);
      if (c){ if (r.name && c.name !== r.name){ c.name = r.name; changed = true; } }
      else { CATEGORIES.push({ id:r.id, name:r.name }); changed = true; }
    });
    // categories deleted in /admin disappear from the shop too (never the built-in Household one)
    if (rows && rows.length){
      for (let i = CATEGORIES.length - 1; i >= 0; i--){
        const id = CATEGORIES[i].id;
        if (id !== 'household' && !rows.some(r=> r.id === id)){
          CATEGORIES.splice(i, 1); changed = true;
          if (state.category === id){ state.category = 'all'; state.sub = ''; }
        }
      }
    }
    if (changed){ renderCategoryNav(); try{ if (typeof renderProducts === 'function') renderProducts(); }catch(e){} }
  }).catch(()=>{});
}
function syncProductsFromServer(){
  syncCategoriesFromServer();
  if (!window.MaziAPI || !MaziAPI.listProducts) return;
  MaziAPI.listProducts().then(rows=>{
    var seen = {}, changedStockOnly = false, structural = false;
    rows.forEach(r=>{
      seen[r.id] = true;
      var p = PRODUCTS.find(x=> x.id === r.id);
      if (p){
        if (p.stock !== r.stock){ p.stock = r.stock; changedStockOnly = true; }
        ['name','cat','icon','pack','unit','price'].forEach(function(k){
          if (p[k] !== r[k]){ p[k] = r[k]; structural = true; }
        });
        if (r.img && p.img !== r.img){ p.img = r.img; structural = true; }
        if (!!p.isNew !== !!r.isNew){ p.isNew = !!r.isNew; structural = true; }
        if ((p.sub || '') !== (r.sub || '')){ p.sub = r.sub || ''; structural = true; }
      } else {
        PRODUCTS.push({ id:r.id, name:r.name, cat:r.cat, icon:r.icon, pack:r.pack, unit:r.unit, price:r.price, stock:r.stock, img:r.img, isNew:!!r.isNew, sub:r.sub || '' });
        structural = true;
      }
    });
    // hidden/deactivated/deleted in admin -> drop from the shop
    for (var i = PRODUCTS.length - 1; i >= 0; i--){
      if (!seen[PRODUCTS[i].id]){ PRODUCTS.splice(i, 1); structural = true; }
    }
    // a product whose price was set back to 0 can't stay in the cart
    var droppedNoPrice = false;
    Object.keys(state.cart).forEach(function(id){
      var cp = PRODUCTS.find(x=> x.id === id);
      if (!cp || !hasPrice(cp)){ delete state.cart[id]; droppedNoPrice = true; }   // gone (hidden / code changed) or no price
    });
    if (droppedNoPrice){ saveCart(); updateCartUI(); }
    if (structural){
      renderCategoryNav();
      renderProducts();
      renderPopularProducts();
    } else if (changedStockOnly){
      refreshVisibleCurrency();
    }
  }).catch(()=>{});
}

/* Settings saved by staff (GST, MVR/USD rate, Male' islands, free-delivery rule, store details)
   reach this page live via site-config.js - no reload needed. */
function applySiteConfig(cfg){
  let money = false, islands = false;
  const g = Number(cfg.gst_rate);
  if (cfg.gst_rate != null && isFinite(g) && g >= 0 && g !== GST_RATE){ GST_RATE = g; money = true; }
  const r = Number(cfg.mvr_per_usd);
  if (r > 0 && 1 / r !== USD_PER_MVR){ USD_PER_MVR = 1 / r; money = true; }
  if (Array.isArray(cfg.male_islands)){
    const m = cfg.male_islands.map(String);
    if (m.join('|') !== MALE_ISLANDS.join('|')){ MALE_ISLANDS = m; islands = true; }
  }
  let badge = false;
  if (typeof cfg.new_arrival_label === 'string' && cfg.new_arrival_label.trim() && cfg.new_arrival_label.trim() !== NEW_ARRIVAL_LABEL){
    NEW_ARRIVAL_LABEL = cfg.new_arrival_label.trim().slice(0, 30); badge = true;
  }
  if (typeof cfg.new_arrival_color === 'string' && /^#[0-9a-f]{6}$/i.test(cfg.new_arrival_color.trim()) && cfg.new_arrival_color.trim() !== NEW_ARRIVAL_COLOR){
    NEW_ARRIVAL_COLOR = cfg.new_arrival_color.trim(); applyNewArrivalStyle();
  }
  if (badge){ renderProducts(); renderPopularProducts(); }
  const f = Number(cfg.free_delivery_over_mvr);
  const freeSlide = HERO_SLIDES.find(s => s.eyebrow === 'This Week');
  if (freeSlide && cfg.free_delivery_over_mvr != null && isFinite(f)) freeSlide.title = 'Free delivery on orders over MVR ' + f;
  if (money) refreshVisibleCurrency();
  if (islands && $('#cdIsland')) renderDeliveryEstimate();
}

function init(){
  purgeLegacyLocalOrders(); // orders saved only in the browser (old demo flow) were never received by the shop

  renderCategoryNav();
  renderHero();
  renderProductsLoading(520);
  renderPopularProducts();
  initFlashSale();
  initBundlePoster();
  applyNewArrivalStyle();
  if (window.MaziSite) MaziSite.on(applySiteConfig);
  syncCurrencyToggleUI();
  updateCartUI();
  initNavScroll();
  initSidebarRail();
  initBrandsTicker();

  updateOrdersNotifBadge();
  setInterval(updateOrdersNotifBadge, 20000);

  // Live order-status glass notifications: check immediately, then poll,
  // then re-check whenever the tab/app regains focus.
  checkOrderUpdates();
  setInterval(checkOrderUpdates, 5000);
  syncProductsFromServer();
  setInterval(syncProductsFromServer, 60000);
  startProductsLive();
  syncOrders();
  startOrdersLive();
  setInterval(syncOrders, 30000); // safety net if realtime is not enabled
  document.addEventListener('visibilitychange', ()=>{
    if (!document.hidden){ syncOrders(); checkOrderUpdates(); syncProductsFromServer(); }
  });

  // Register the notifications service worker up front (permission is
  // requested separately, via the "Enable" prompt) and listen for taps on
  // a device notification so we can open the Orders view in-app.
  registerNotifServiceWorker();
  if ('serviceWorker' in navigator){
    navigator.serviceWorker.addEventListener('message', (e)=>{
      if (e.data && e.data.type === 'mazi-open-orders') openOrdersView();
    });
  }


  $('#closeCart').addEventListener('click', closeCart);
  $('#drawerBackdrop').addEventListener('click', closeCart);
  $('#checkoutBtn').addEventListener('click', ()=>{
    if (CART_MAINTENANCE){ cartMaintenanceNotice(); return; }
    if (cartCount()===0){ showToast('Your cart is empty', null, 'info'); return; }
    if (!getSession()){
      closeCart();
      showToast('Please log in to place your order', null, 'info');
      openLogin();
      return;
    }
    document.body.classList.add('is-checkout-leaving');
    $('#checkoutBtn').disabled = true;
    setTimeout(()=> { window.location.href = 'checkout.html'; }, 360);
  });

  $('#closeMenu').addEventListener('click', closeMenu);
  $('#menuBackdrop').addEventListener('click', closeMenu);

  $('#loginBtn').addEventListener('click', openLogin);
  renderAuthButton();

  // Cart, login, offers, search, and profile buttons — bound generically so
  // the same actions work from the main navbar and from the profile/orders/
  // product view topbars.
  $$('.js-cart-btn').forEach(btn=> btn.addEventListener('click', openCart));
  $$('.js-login-btn').forEach(btn=> btn.addEventListener('click', openLogin));
  $$('.js-offers-btn').forEach(btn=> btn.addEventListener('click', ()=> showToast('No offers saved yet', null, 'info')));
  $$('.js-search-btn').forEach(btn=> btn.addEventListener('click', openMobileSearch));
  $$('.js-profile-toggle').forEach(btn=>{
    btn.addEventListener('click', e=>{
      e.stopPropagation();
      const dropdown = btn.parentElement.querySelector('.profile-dropdown');
      toggleProfileDropdown(dropdown);
    });
  });
  document.addEventListener('click', e=>{
    $$('.js-profile-wrap').forEach(wrap=>{
      if (!wrap.contains(e.target)) wrap.querySelector('.profile-dropdown').classList.remove('open');
    });
  });
  $$('.js-profile-orders-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      closeProfileDropdown();
      openOrdersView();
    });
  });
  $$('.js-profile-profile-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      closeProfileDropdown();
      openProfileView();
    });
  });
  $$('.js-profile-logout-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      closeProfileDropdown();
      openLogoutConfirm();
    });
  });

  $('#closeProfileMenu').addEventListener('click', closeProfileMenu);
  $('#profileMenuBackdrop').addEventListener('click', closeProfileMenu);
  $('#pmProfileBtn').addEventListener('click', ()=>{
    parkProfileMenuLeft();
    pendingMenuReturn = 'profile';
    openProfileView();
  });
  $('#pmOrdersBtn').addEventListener('click', ()=>{
    parkProfileMenuLeft();
    pendingMenuReturn = 'orders';
    openOrdersView();
  });
  $('#pmLogoutBtn').addEventListener('click', ()=>{
    closeProfileMenu();
    openLogoutConfirm();
  });
  $('#wishlistBtn').addEventListener('click', ()=> showToast('No offers saved yet', null, 'info'));

  // Footer links
  $$('[data-footer-cat]').forEach(link=>{
    link.addEventListener('click', (e)=>{
      e.preventDefault();
      setCategory(link.dataset.footerCat);
      renderCategoryNav();
      renderProductsLoading();
      window.scrollTo({top:0, behavior:'smooth'});
    });
  });
  const footerLoginLink = $('#footerLoginLink');
  if (footerLoginLink) footerLoginLink.addEventListener('click', (e)=>{ e.preventDefault(); openLogin(); });
  const footerOrdersLink = $('#footerOrdersLink');
  if (footerOrdersLink) footerOrdersLink.addEventListener('click', (e)=>{ e.preventDefault(); openOrdersView(); });
  const footerCartLink = $('#footerCartLink');
  if (footerCartLink) footerCartLink.addEventListener('click', (e)=>{ e.preventDefault(); openCart(); });

  $('#logoutCancelBtn').addEventListener('click', closeLogoutConfirm);
  $('#logoutConfirmBackdrop').addEventListener('click', closeLogoutConfirm);

  wireOrderDetails();
  $('#receiptCloseBtn').addEventListener('click', closeReceiptModal);
  $('#receiptBackdrop').addEventListener('click', closeReceiptModal);
  $('#receiptDownloadBtn').addEventListener('click', downloadReceipt);
  $('#receiptPrintBtn').addEventListener('click', printReceipt);

  $('#ocCloseBtn').addEventListener('click', closeOrderConfirmModal);
  $('#ocBackdrop').addEventListener('click', closeOrderConfirmModal);
  $('#ocOrdersBtn').addEventListener('click', ()=>{
    closeOrderConfirmModal();
    openOrdersView();
  });
  window.addEventListener('resize', rafDebounce(()=>{
    if ($('#receiptModal').classList.contains('open')) fitReceiptPaper();
  }));
  $('#logoutConfirmBtn').addEventListener('click', ()=>{
    closeLogoutConfirm();
    if (_confirmAction) _confirmAction();
  });

  $('#profileViewClose').addEventListener('click', closeProfileView);
  $('#productViewClose').addEventListener('click', closeProductView);
  $('#imageViewClose').addEventListener('click', closeImageQuickView);
  bindImageQuickViewZoom();
  $('#similarPrevBtn').addEventListener('click', ()=> scrollSimilarCarousel(-1));
  $('#similarNextBtn').addEventListener('click', ()=> scrollSimilarCarousel(1));
  $('#similarProductsGrid').addEventListener('scroll', ()=> updateSimilarCarouselArrows(), { passive:true });
  $('#pvSaveBtn').addEventListener('click', saveProfileView);
  $('#ordersViewClose').addEventListener('click', closeOrdersView);
  $('#pvDeleteAccountLink').addEventListener('click', e=>{
    e.preventDefault();
    closeProfileView();
    openDeleteAccountConfirm();
  });
  $('#pvLogoutBtn').addEventListener('click', ()=>{
    closeProfileView();
    openLogoutConfirm();
  });
  $('#catToggleBtn').addEventListener('click', openMenu);

  // ---- Home redesign: hamburger, hero search pill, quick category
  // cards, promo banner, popular products "View All", Viber CTA banner ----
  const hamburgerBtn = $('#navHamburgerBtn');
  if (hamburgerBtn) hamburgerBtn.addEventListener('click', e=>{
    e.stopPropagation();
    toggleCurrencyDropdown();
  });
  document.addEventListener('click', e=>{
    const currencyWrap = $('#navbarCurrencyWrap');
    if (currencyWrap && !currencyWrap.contains(e.target)) closeCurrencyDropdown();
  });
  // Scrolling / sliding the page up or down closes the profile dropdown and
  // the currency pop-up. Scroll events don't bubble, so listen in the capture
  // phase to also catch scrolling inside the Orders / Profile / Product views.
  document.addEventListener('scroll', e=>{
    const t = e.target;
    if (t && t.nodeType === 1 && t.closest && t.closest('.profile-dropdown, .cur-drop')) return;
    if (document.querySelector('.profile-dropdown.open, #navbarCurrencyWrap.open')){
      closeProfileDropdown();
      closeCurrencyDropdown();
    }
  }, { passive:true, capture:true });
  // Picking MVR/USD in the header currency menu switches the currency and closes the menu;
  // tapping the currency icon again or tapping outside (handled above) also closes it.

  const heroSearchBar = $('#heroSearchBar');
  if (heroSearchBar) heroSearchBar.addEventListener('click', openMobileSearch);
  $('#heroSearchClear')?.addEventListener('click', e=>{
    // Don't let the click bubble up to heroSearchBar's own listener, or
    // clearing the search would immediately reopen the search panel.
    e.stopPropagation();
    state.query = '';
    $('#searchInput').value = '';
    $('#mobileSearchInput').value = '';
    renderProducts();
  });

  function scrollToCatalog(){
    const target = $('#sectionTitle');
    if (target) target.scrollIntoView({ behavior:'smooth', block:'start' });
  }

  $$('.quick-cat-card').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      // Already on this category (and no filter picked) → do nothing, so it can't re-select / reload / double up.
      if (btn.dataset.cat === state.category && !state.sub){
        if (btn.dataset.cat !== 'household') closeMenu();
        return;
      }
      setCategory(btn.dataset.cat);
      renderCategoryNav();
      renderProductsLoading();
      scrollToCatalog();
    });
  });

  // Popular Products: back / next arrows scroll the row by whole cards
  const popularGrid = $('#popularProductsGrid');
  const popularPrev = $('#popularPrevBtn');
  const popularNext = $('#popularNextBtn');
  if (popularGrid && popularPrev && popularNext){
    const updatePopularArrows = ()=>{
      popularPrev.disabled = popularGrid.scrollLeft <= 4;
      popularNext.disabled = popularGrid.scrollLeft >= popularGrid.scrollWidth - popularGrid.clientWidth - 4;
    };
    const scrollPopular = (dir)=>{
      const card = popularGrid.querySelector('.product-card');
      if (!card) return;
      const gap = parseFloat(getComputedStyle(popularGrid).columnGap || getComputedStyle(popularGrid).gap) || 16;
      const step = card.getBoundingClientRect().width + gap;
      const per = Math.max(1, Math.floor((popularGrid.clientWidth + gap) / step));
      popularGrid.scrollBy({ left: dir * step * per, behavior: 'smooth' });
    };
    popularPrev.addEventListener('click', ()=> scrollPopular(-1));
    popularNext.addEventListener('click', ()=> scrollPopular(1));
    popularGrid.addEventListener('scroll', updatePopularArrows, { passive:true });
    window.addEventListener('resize', updatePopularArrows);
    new MutationObserver(updatePopularArrows).observe(popularGrid, { childList:true });
    updatePopularArrows();
  }

  // homeViberCtaBtn is now a direct <a href="viber://..."> link (no popup) —
  // update the href in index.html once you have the real Viber Community link.

  $('#authClose').addEventListener('click', closeLogin);
  $('#authBackdrop').addEventListener('click', closeLogin);
  const authGoogleBtn = $('#authGoogleBtn');
  if (authGoogleBtn) authGoogleBtn.addEventListener('click', ()=>{
    if (!window.MaziAPI || !MaziAPI.signInWithGoogle){
      showToast('Google sign-in is not configured yet.', null, 'error');
      return;
    }
    authGoogleBtn.disabled = true;
    MaziAPI.signInWithGoogle().catch(err=>{
      authGoogleBtn.disabled = false;
      showToast((err && err.message) || 'Could not start Google sign-in. Please try again.', null, 'error');
    });
    // No .then() needed on success — signInWithOAuth redirects the whole
    // page to Google, so this code stops running until the shopper is
    // back on the site already signed in.
  });
  $('#emailAuthForm').addEventListener('submit', e=>{
    e.preventDefault();
    if (authCooldown.left() > 0) return; // still cooling down after a rate-limit
    clearAuthErrors();
    // Honeypot: a hidden field real users never see or fill; bots that
    // auto-fill every input trip it. Fail silently (no error shown) so
    // bots don't learn anything, but stop the request going through.
    const honeypot = $('#authWebsiteHoneypot');
    if (honeypot && honeypot.value.trim() !== '') return;
    const email = $('#authEmailInput').value.trim();
    const password = $('#authPasswordInput').value;
    const mobileDigits = $('#authMobileInput').value.trim().replace(/[^0-9]/g, '');
    if (!isValidEmailFormat(email)){
      showAuthError('Please enter a valid email address.', 'emailField');
      return;
    }
    if (isDisposableEmail(email)){
      showAuthError('Temporary/disposable email addresses are not allowed. Please use your real Gmail or other email.', 'emailField');
      return;
    }
    if (password.length < 6){
      showAuthError('Password must be at least 6 characters.', 'passwordField');
      return;
    }
    if (authMode === 'signup' && !/^\d{7}$/.test(mobileDigits)){
      showAuthError('Enter a valid 7-digit Maldives number.', 'authMobileField');
      return;
    }
    const submitBtn = $('#emailAuthSubmit');
    submitBtn.disabled = true;
    submitBtn.textContent = authMode === 'signup' ? 'Creating...' : 'Signing in...';
    showAuthLoading();
    const mobile = mobileDigits ? `+960${mobileDigits}` : '';
    const request = !window.MaziAPI
      ? Promise.reject(new Error('The authentication service is not configured yet.'))
      : authMode === 'signup'
        ? MaziAPI.signUpWithPassword(email, password, mobile)
        : MaziAPI.signInWithPassword(email, password);
    request.then(result=>{
      if (result.needsEmailConfirmation){
        showAuthVerify('sent', email);
        return;
      }
      applyAuthenticatedSession(result);
    }).catch(err=>{
      if (err && err.code === 'EMAIL_NOT_CONFIRMED'){
        showAuthVerify('unconfirmed', email);
        return;
      }
      if (isRateLimitError(err)){
        authRateLimitMsgShown = true;
        showAuthError(err.message, 'emailField');
        authCooldown.start(rateLimitSeconds(err));
        return;
      }
      showAuthError(err.message || 'We could not complete your login. Please try again.', 'emailField');
    }).finally(()=>{
      hideAuthLoading();
      refreshAuthSubmitLabel(); // back to "Sign In" / "Create Account", or the cooldown countdown
    });
  });
  $('#authModeToggle').addEventListener('click', ()=> setAuthMode(authMode === 'signin' ? 'signup' : 'signin'));
  bindAuthVerifyEvents();
  bindForgotPasswordEvents();
  bindOnboardingEvents();
  $('#authPasswordToggle').addEventListener('click', ()=>{
    const input = $('#authPasswordInput');
    const showing = input.type === 'password';
    input.type = showing ? 'text' : 'password';
    $('#authPasswordToggle').classList.toggle('showing', showing);
    $('#authPasswordToggle').setAttribute('aria-label', showing ? 'Hide password' : 'Show password');
  });
  $('#authEmailInput').addEventListener('input', clearAuthErrors);
  $('#authPasswordInput').addEventListener('input', clearAuthErrors);
  $('#authMobileInput').addEventListener('input', clearAuthErrors);
  $$('.pv-currency-btn').forEach(btn=>{
    btn.addEventListener('click', ()=> switchCurrencyWithLoading(btn.dataset.currency));
  });
  $$('.currency-toggle-btn').forEach(btn=>{
    btn.addEventListener('click', ()=> switchCurrencyWithLoading(btn.dataset.currency));
  });
  initProfileCurrencyMenu();
  initProfileCurrencyDropdown();
  $('#loginSuccess').addEventListener('click', hideLoginSuccess);

  $$('[data-eye-toggle]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const input = btn.closest('.auth-password-wrap').querySelector('input');
      const willShow = input.type === 'password';
      input.type = willShow ? 'text' : 'password';
      btn.classList.toggle('showing', willShow);
      btn.setAttribute('aria-label', willShow ? 'Hide password' : 'Show password');
    });
  });

  $('#searchInput').addEventListener('input', e=>{ handleSearch(e.target.value); syncSearchClear(); });
  $('#searchInput').addEventListener('keydown', e=>{ if (e.key === 'Enter' && e.target.value.trim()){ addRecentSearch(e.target.value); showSearchResults(); } });
  $('#searchClear')?.addEventListener('click', clearSearch);
  $('#mobileSearchClear')?.addEventListener('click', clearSearch);
  $('#searchInput').addEventListener('focus', e=>{
    // On mobile the inline pill is just a trigger — actual typing and live
    // results happen in the full-screen mobile search panel.
    if (window.matchMedia('(max-width: 720px)').matches){
      e.target.blur();
      openMobileSearch();
    }
  });

  $('#mobileSearchBtn').addEventListener('click', openMobileSearch);
  // Closing the panel with a search typed in (x or tapping outside) also jumps to the results.
  const closeAndShowResults = ()=>{
    const hasText = !!($('#mobileSearchInput').value || '').trim();
    closeMobileSearch();
    if (hasText) showSearchResults();
  };
  $('#mobileSearchClose').addEventListener('click', closeAndShowResults);
  $('#mobileSearchBackdrop').addEventListener('click', closeAndShowResults);
  $('#mobileSearchInput').addEventListener('input', e=>{
    const value = e.target.value;
    renderMobileSearchBody(value);
    // Mirror the desktop search bar: filter the product grid live (with the
    // same loading-skeleton debounce) as the person types, instead of only
    // updating once they hit Enter or tap a suggestion.
    $('#searchInput').value = value;
    handleSearch(value);
    syncSearchClear();
  });
  $('#mobileSearchInput').addEventListener('keydown', e=>{
    if (e.key === 'Enter') commitMobileSearch(e.target.value);
  });

  if (document.fonts && document.fonts.ready){
    document.fonts.ready.then(()=>{ updateCategoryHighlights(); updateSidebarRail(); });
  }

  // Tapping the logo returns to the full home page.
  $$('.brand').forEach(el=>{
    el.addEventListener('click', (e)=>{
      e.preventDefault();
      if (state.category !== 'all') goHomeView(); else window.scrollTo({top:0, behavior:'smooth'});
    });
  });

  $$('.bn-item[data-action]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const action = btn.dataset.action;
      if (action==='categories'){ openMenu(); return; }  // openMenu() highlights the tab itself
      // If the categories menu is open and another tab is tapped, close it first.
      if ($('#mobileMenu').classList.contains('open')) closeMenu();
      setBottomNavActive(action);
      if (action==='profile'){
        if (getSession()) openProfileMenu(false, true);
        else openLogin();
      }
      else if (action==='home'){ if (state.category !== 'all') goHomeView(); else window.scrollTo({top:0, behavior:'smooth'}); }
      else if (action==='orders') openOrdersView(true);
    });
  });

  handleOpenParam();
  handleEmailConfirmationLanding();
  bindGoogleAuthLanding();
}

/* Google's "Continue with Google" redirects the whole page away and back;
   supabase-js parses the returned URL and fires SIGNED_IN on its own (see
   MaziAPI.onAuthChange), so that's the hook used to finish the sign-in on
   this end — the click handler in bindOnboardingEvents() above only starts
   the redirect and never runs again once the shopper is back on the site.
   Guarded so it never re-fires the email/password flow's own success UI:
   that path already calls applyAuthenticatedSession() itself and sets the
   local session before this listener's SIGNED_IN event even arrives.

   Also handles INITIAL_SESSION: the SIGNED_IN event fires once, as soon as
   supabase-js finishes parsing the redirect URL, which can happen before
   this listener has even subscribed (it depends on how long the rest of
   page init takes). When that race is lost, SIGNED_IN is missed forever —
   the session is still saved to storage, but this code never hears about
   it, so the UI is stuck showing the shopper as logged out even though
   they aren't. INITIAL_SESSION is emitted to every subscriber exactly
   once, right after the client finishes initializing, no matter when it
   subscribed — so it's a reliable fallback that always fires. */
let googleLandingBusy = false;
function bindGoogleAuthLanding(){
  if (!window.MaziAPI || !MaziAPI.onAuthChange) return;
  MaziAPI.onAuthChange((event, session)=>{
    if ((event !== 'SIGNED_IN' && event !== 'INITIAL_SESSION') || !session || !session.user) return;
    if (getSession()) return; // already signed in locally — the email/password flow handled it
    // NOTE: app_metadata.provider is the provider the account was FIRST created
    // with. An account created by email and later signed in with Google still
    // says 'email' there, so also check providers/identities and, above all,
    // whether this page load really is a return from the Google redirect.
    const am = session.user.app_metadata || {};
    const hasGoogle = am.provider === 'google'
      || (Array.isArray(am.providers) && am.providers.includes('google'))
      || (Array.isArray(session.user.identities) && session.user.identities.some(i=>i && i.provider === 'google'));
    const oauthReturn = !!window.__maziOauthReturn;
    if (event === 'SIGNED_IN' && !oauthReturn) return;            // email/password sign-in handles its own UI
    if (event === 'INITIAL_SESSION' && !hasGoogle && !oauthReturn) return;
    if (googleLandingBusy) return;                                // SIGNED_IN + INITIAL_SESSION both fire on return
    googleLandingBusy = true;
    console.info('[MAZI] finishing Google sign-in for', session.user.email, '(provider:', am.provider, ')');
    // A failed profile read (RLS / permission / network) must NOT block the
    // login — the Supabase session is already valid. Log in with what Google
    // gave us and show the real error instead of silently staying logged out.
    MaziAPI.getProfile().then(profile=>({
      profile,
      isNewUser: !profile || !profile.onboarded
    })).catch(err=>{
      console.error('Google sign-in: could not load profile', err);
      showToast('Logged in, but your profile could not be loaded', (err && err.message) || '', 'error');
      return { profile: null, isNewUser: false };
    }).then(r=>{
      applyAuthenticatedSession({ user: session.user, profile: r.profile, isNewUser: r.isNewUser });
      googleLandingBusy = false;
    }).catch(err=>{
      googleLandingBusy = false;
      console.error('Google sign-in: could not finish login', err);
      showToast('Could not finish signing in', (err && err.message) || '', 'error');
    });
  });
}

/* ============ Deep-link actions (from legal pages, etc.) ============ */
function handleOpenParam(){
  const params = new URLSearchParams(window.location.search);
  const open = params.get('open');
  const cat = params.get('cat');
  const from = params.get('from');

  if (from === 'checkout'){
    sessionStorage.setItem('mazi_return_to_checkout', '1');
  }

  if (cat){
    setCategory(cat);
    renderCategoryNav();
    renderProductsLoading();
    window.scrollTo({top:0, behavior:'smooth'});
  }

  if (!open){
    if (cat) history.replaceState(null, '', window.location.pathname + window.location.hash);
    return;
  }

  const isMobile = window.matchMedia('(max-width: 980px)').matches;

  if (open === 'cart'){
    openCart();
  } else if (open === 'login'){
    openLogin();
  } else if (open === 'search'){
    const q = params.get('q') || '';
    if (q){
      if (isMobile){
        openMobileSearch();
        $('#mobileSearchInput').value = q;
        commitMobileSearch(q);
      } else {
        $('#searchInput').value = q;
        handleSearch(q);
        $('#searchInput').focus();
        $('#productGrid')?.scrollIntoView({behavior:'smooth', block:'start'});
      }
    } else if (isMobile){
      openMobileSearch();
    } else {
      $('#searchInput').focus();
    }
  } else if (open === 'offers'){
    showToast('No offers saved yet', null, 'info');
  } else if (open === 'profile'){
    if (getSession()){
      if (from === 'checkout'){
        openProfileView();
      } else if (isMobile){
        openProfileMenu();
      } else {
        toggleProfileDropdown($('#profileDropdown'));
      }
    } else {
      openLogin();
    }
  } else if (open === 'orders'){
    openOrdersView();
  } else if (open === 'product'){
    const pid = params.get('id');
    if (pid) openProductView(pid);
  }

  history.replaceState(null, '', window.location.pathname + window.location.hash);
}

/* If the account/profile flow was entered from the checkout page (via the
   checkout header's profile icon), closing it should return the person to
   checkout instead of stranding them on the homepage. */
function returnToCheckoutIfNeeded(){
  if (sessionStorage.getItem('mazi_return_to_checkout')){
    sessionStorage.removeItem('mazi_return_to_checkout');
    window.location.href = 'checkout.html';
    return true;
  }
  return false;
}

document.addEventListener('DOMContentLoaded', init);
