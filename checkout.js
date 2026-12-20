/* ============================================
   MAZI GENERAL TRADE — checkout page logic
   Standalone page. The cart still lives in localStorage
   (shared with script.js), but the ORDER itself is sent to
   Supabase through MaziAPI.createOrder — the payment slip is
   uploaded to the private "payment-slips" bucket and the
   server works out the prices, so nothing can be tampered with.
============================================ */

/* ---------- Product data (kept in sync with script.js) ---------- */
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
const ATOLLS = {
  'Haa Alif (HA)': ['Dhidhdhoo', 'Hoarafushi', 'Kelaa', 'Ihavandhoo'],
  'Haa Dhaalu (HDh)': ['Kulhudhuffushi', 'Nolhivaranfaru', 'Hanimaadhoo'],
  'Shaviyani (Sh)': ['Funadhoo', 'Feydhoo', 'Milandhoo'],
  'Noonu (N)': ['Manadhoo', 'Holhudhoo', 'Velidhoo'],
  'Raa (R)': ['Ungoofaaru', 'Dhuvaafaru', 'Alifushi'],
  'Baa (B)': ['Eydhafushi', 'Thulhaadhoo', 'Dharavandhoo'],
  'Lhaviyani (Lh)': ['Naifaru', 'Hinnavaru'],
  'Kaafu (K)': ["Male'", "Hulhumale'", 'Vilingili', 'Dhiffushi', 'Gaafaru', 'Gulhi', 'Guraidhoo', 'Hinmafushi', 'Huraa', 'Kaashidhoo', 'Maafushi', 'Thulusdhoo'],
  'Alif Alif (AA)': ['Rasdhoo', 'Thoddoo', 'Ukulhas'],
  'Alif Dhaalu (ADh)': ['Mahibadhoo', 'Dhigurah', 'Dhangethi'],
  'Vaavu (V)': ['Felidhoo', 'Keyodhoo'],
  'Meemu (M)': ['Muli', 'Naalaafushi', 'Dhiggaru'],
  'Faafu (F)': ['Nilandhoo', 'Magoodhoo'],
  'Dhaalu (Dh)': ['Kudahuvadhoo', 'Meedhoo'],
  'Thaa (Th)': ['Veymandoo', 'Thimarafushi', 'Guraidhoo'],
  'Laamu (L)': ['Fonadhoo', 'Gan', 'Maabaidhoo'],
  'Gaafu Alif (GA)': ['Villingili', 'Maamendhoo'],
  'Gaafu Dhaalu (GDh)': ['Thinadhoo', 'Madaveli'],
  'Gnaviyani (Gn)': ['Fuvahmulah'],
  'Seenu (Addu) (S)': ['Hithadhoo', 'Maradhoo', 'Feydhoo', 'Hulhudhoo'],
};

let GST_RATE = 0.08;                          // live from Settings
let MALE_ISLANDS = ["Male'", "Hulhumale'"];     // live from Settings

// Maldivian Rufiyaa is pegged to the US Dollar at MVR 15.42 = USD 1 — same
// peg rate used on the main shop page.
let USD_PER_MVR = 1 / 15.42;                  // live from Settings (MVR per 1 USD)
// Currency the shopper picked while browsing (mazi_currency, same key the
// shop page's MVR/USD toggle writes to). Checkout carries that currency
// through payment, summary and the bank details instead of forcing MVR.
function currencyKey(){
  const id = accountId();                       // per account, same key scheme as script.js
  return id === 'guest' ? 'mazi_currency' : 'mazi_currency:' + id;
}
function getCurrency(){
  try { return localStorage.getItem(currencyKey()) === 'USD' ? 'USD' : 'MVR'; }
  catch(e){ return 'MVR'; }
}
// MVR currency icon markup — replaces the plain "MVR" text everywhere a
// price is shown. Returned strings are HTML — call sites must use
// innerHTML, not textContent.
const MVR_ICON = '<img class="cur-icon" src="img/mvr-icon-black.png" alt="MVR">';
function fmtCur(n, cur){
  return (cur === 'USD')
    ? '$' + (n * USD_PER_MVR).toFixed(2)
    : MVR_ICON + n.toFixed(2);
}
const fmt = n => fmtCur(n, getCurrency());
const $ = sel => document.querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

let coMethod = 'pickup';
let coPickupDayIndex = 0;
let coSlipFile = null;
let coSlipPath = null; // path in the storage bucket once the slip is uploaded (lets a retry skip re-uploading)
let coSubmitting = false;

/* Cart and orders are namespaced per account (same scheme as script.js),
   so they're only ever read/written for whoever is currently signed in. */
function getSession(){
  try{ return JSON.parse(localStorage.getItem('mazi_session') || 'null'); }
  catch(e){ return null; }
}
// Old sessions can have the whole name in firstName (e.g. "Monir Ahmed")
// with lastName typed in separately on top of that ("Ahmed") — join them
// naively and it shows "Monir Ahmed Ahmed". Skip lastName if it's already
// one of firstName's words.
function joinName(first, last){
  first = (first || '').trim();
  last = (last || '').trim();
  if (!last) return first;
  if (first.toLowerCase().split(/\s+/).includes(last.toLowerCase())) return first;
  return `${first} ${last}`.trim();
}
function accountId(){
  const session = getSession();
  if (!session) return 'guest';
  // Must match script.js's accountId() exactly — accounts here are
  // identified by mobile number (OTP login), email is optional/blank
  // until filled in from Profile. Keying this off email alone put every
  // mobile-logged-in shopper back in the "guest" bucket here, so
  // checkout.js read an empty cart and bounced the page back to
  // index.html?open=cart even though the shop page's cart wasn't empty.
  const key = (session.mobile || session.email || '').toLowerCase();
  return key || 'guest';
}
function cartKey(){
  return 'mazi_cart_' + accountId();
}
function ordersKey(){
  return 'mazi_orders_' + accountId();
}
function getCart(){
  try{ return JSON.parse(localStorage.getItem(cartKey()) || '{}'); }
  catch(e){ return {}; }
}
function saveCart(cart){
  localStorage.setItem(cartKey(), JSON.stringify(cart));
}
function getOrders(){
  try{ return JSON.parse(localStorage.getItem(ordersKey()) || '[]'); }
  catch(e){ return []; }
}
function saveOrders(orders){
  localStorage.setItem(ordersKey(), JSON.stringify(orders));
}
function productImg(p){
  // Some products ship with a real photo already placed at a custom path —
  // use that if set on the product (matches script.js's logic).
  if (p.img) return p.img;
  return `img/products/${p.id}.png`;
}
// Same Title Case treatment as script.js/admin.js — product names are
// stored ALL CAPS in Supabase; this only affects the display label.
function toDisplayName(name){
  if (!name) return '';
  return String(name).toLowerCase().replace(/(^|[\s\-(\/])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
}

/* ---------- Guard: needs a logged-in user with items in cart ---------- */
let cart = getCart();
const session = getSession();
if (!session){
  window.location.href = 'index.html?open=login';
}
if (Object.keys(cart).length === 0){
  window.location.href = 'index.html?open=cart';
}
// The login mirror in localStorage can outlive the real server session —
// make sure Supabase still knows this shopper before they fill in the form.
if (session && window.MaziAPI){
  MaziAPI.getSession().then(sess=>{
    if (!sess){
      localStorage.removeItem('mazi_session'); if (window.MaziTheme) MaziTheme.apply(false);
      window.location.href = 'index.html?open=login&from=checkout';
    }
  }).catch(()=>{});
}

/* ---------- Contact ---------- */
// +960 is fixed in the UI; the box only holds the 7-digit local number.
function mobileDigits7(m){
  return String(m || '').replace(/\D/g, '').replace(/^960/, '').slice(0, 7);
}
function renderContact(){
  const s = getSession() || {};
  const name = joinName(s.firstName, s.lastName) || s.name || 'there';
  $('#coContactName').textContent = `Signed in as ${name}`;
  $('#coContactMobile').textContent = s.mobile ? `+960${String(s.mobile).replace(/^\+?960/,'')}` : '';
  $('#coName').value = name !== 'there' ? name : '';
  $('#coMobile').value = mobileDigits7(s.mobile);
  renderBusinessInfo();
  startAccountsLive();
}

/* Live: when staff approve / reject a business account (or the login's accounts change in any other
   way) the "Order as" list updates by itself — no reload. Needs supabase/59_realtime_everything.sql;
   the focus / tab-visible refresh below is the fallback if realtime is off. */
let coShopsUnsub = null, coShopsTimer = null;
function refreshAccountsSoon(){
  clearTimeout(coShopsTimer);
  coShopsTimer = setTimeout(()=>{ if (!document.hidden) renderBusinessInfo(); }, 300);
}
function startAccountsLive(){
  if (coShopsUnsub || !window.MaziAPI || !MaziAPI.subscribeShops) return;
  try{ coShopsUnsub = MaziAPI.subscribeShops(refreshAccountsSoon); }catch(e){}
  document.addEventListener('visibilitychange', ()=>{ if (!document.hidden) refreshAccountsSoon(); });
  window.addEventListener('pagehide', ()=>{ try{ if (coShopsUnsub) coShopsUnsub(); }catch(e){} coShopsUnsub = null; });
}

/* Accounts: show every business / extra account of this login in the Contact box
   (name, type, GST TIN, place, approval status). Read-only — managed from Profile → My Accounts.
   Individual logins with no extra accounts see nothing extra. */
function renderBusinessInfo(){
  const box = $('#coContactBusiness');
  if (!box || !window.MaziAPI) return;
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const badge = st => {
    const label = st === 'approved' ? 'Approved' : (st === 'rejected' ? 'Not approved' : 'Pending approval');
    return `<span class="co-biz-badge ${st === 'approved' ? 'is-verified' : 'is-pending'}">${label}</span>`;
  };
  const item = a => `<div class="co-biz-item">
      <div class="co-contact-bname">${esc(a.name)}${badge(a.status)}</div>
      ${a.sub ? `<div class="co-contact-btin">${esc(a.sub)}</div>` : ''}
      ${a.gst ? `<div class="co-contact-btin">${esc(a.gst)}</div>` : ''}
      ${a.place ? `<div class="co-contact-btin">${esc(a.place)}</div>` : ''}
    </div>`;
  const show = list => {
    if (!list.length){ box.hidden = true; box.innerHTML = ''; return; }
    box.innerHTML = list.map(item).join('');
    box.hidden = false;
  };
  const fromProfile = ()=> MaziAPI.getProfile().then(p=>{
    if (!p || p.account_type !== 'business' || !p.business_name) return [];
    return [{ name: p.business_name, status: p.business_verified === false ? 'pending' : 'approved',
              sub: 'Business', gst: p.gst_tin ? `GST TIN: ${p.gst_tin}` : 'GST TIN: not provided', place: [p.city, p.atoll].filter(Boolean).join(', ') }];
  }).catch(()=>[]);

  const shops = MaziAPI.listShops ? MaziAPI.listShops().catch(()=>[]) : Promise.resolve([]);
  shops.then(list=>{
    const bizAll = (list || []).filter(x => x.account_type === 'business');
    const bizApproved = bizAll.filter(x => x.status === 'approved');
    if (bizAll.length){
      // Has a business account -> show the "Order as" picker (Personal / each business account).
      // Only APPROVED business accounts can be picked; with none approved yet, Personal is used.
      renderAccountPicker(box, list, bizApproved);
      return;
    }
    coAccount = null;
    if (list && list.length){
      show(list.map(x=>({
        name: x.name, status: x.status,
        sub: x.account_type === 'business' ? ('Business' + (x.business_type ? ' · ' + x.business_type : '')) : 'Residence',
        gst: x.account_type === 'business' ? (x.gst_exempt ? 'Not GST registered' : (x.gst_tin ? `GST TIN: ${x.gst_tin}` : '')) : '',
        place: [x.city, x.atoll].filter(Boolean).join(', ')
      })));
    } else {
      fromProfile().then(show);
    }
  });
}

/* ---------- "Order as" account picker ----------
   Logins with an APPROVED business account choose, per order, whether it is a Personal order
   or one for a business account (the server prices + tags the order by that choice).
   First time: nothing is preselected and Place Order asks them to pick. After that the last
   choice is remembered (still changeable here). */
let coAccount = null;            // null = not chosen yet | 'personal' | <shop uuid>
const CO_ACCOUNT_KEY = 'mazi_active_shop';
function renderAccountPicker(box, allShops, bizApproved){
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const sess = getSession() || {};
  const personalName = joinName(sess.firstName, sess.lastName) || sess.name || 'My personal account';
  let saved = null;
  try{ saved = localStorage.getItem(CO_ACCOUNT_KEY); }catch(e){}
  const validIds = ['personal'].concat(bizApproved.map(x=>x.id));
  // nothing approved yet -> Personal is the only possible choice (so it is preselected, no prompt)
  coAccount = !bizApproved.length ? 'personal' : ((saved && validIds.indexOf(saved) !== -1) ? saved : null);

  const opt = (id, title, sub, badge, disabled) => `
    <label class="co-acct${disabled ? ' is-disabled' : ''}${coAccount === id ? ' is-selected' : ''}">
      <input type="radio" name="coAccount" value="${esc(id)}" ${coAccount === id ? 'checked' : ''} ${disabled ? 'disabled' : ''}>
      <span class="co-acct-dot" aria-hidden="true"></span>
      <span class="co-acct-body">
        <span class="co-acct-title">${esc(title)}${badge || ''}</span>
        ${sub ? `<span class="co-acct-sub">${esc(sub)}</span>` : ''}
      </span>
    </label>`;
  const bizOpts = (allShops || []).filter(x => x.account_type === 'business').map(x=>{
    const ok = x.status === 'approved';
    const place = [x.city, x.atoll].filter(Boolean).join(', ');
    const gst = x.gst_exempt ? 'Not GST registered' : (x.gst_tin ? `GST TIN: ${x.gst_tin}` : '');
    const sub = ['Business' + (x.business_type ? ' · ' + x.business_type : ''), gst, place].filter(Boolean).join(' · ');
    const badge = ok ? '' : `<span class="co-biz-badge is-pending">${x.status === 'rejected' ? 'Not approved' : 'Pending approval'}</span>`;
    return opt(x.id, x.name, sub, badge, !ok);
  }).join('');

  box.innerHTML = `
    <div class="co-acct-head">Order as <small>Choose which account this order is for</small></div>
    <div class="co-acct-list" id="coAcctList" role="radiogroup" aria-label="Order as">
      ${opt('personal', personalName, 'Personal / Residential', '', false)}
      ${bizOpts}
    </div>
    ${bizApproved.length ? '' : '<div class="co-acct-note">Your business account can be used for orders once it is approved. Until then, this order is placed as Personal.</div>'}
    <div class="co-acct-error" id="coAcctError" hidden>Please choose which account you are ordering with.</div>`;
  box.hidden = false;

  $('#coAcctList').addEventListener('change', e=>{
    const r = e.target.closest('input[name="coAccount"]'); if (!r) return;
    coAccount = r.value;
    try{ localStorage.setItem(CO_ACCOUNT_KEY, coAccount); }catch(err){}
    document.querySelectorAll('#coAcctList .co-acct').forEach(l=> l.classList.toggle('is-selected', l.querySelector('input').checked));
    $('#coAcctError').hidden = true;
  });
}

/* ---------- Review items ---------- */
function lineItems(){
  return Object.keys(cart).map(id=>{
    const p = PRODUCTS.find(p=>p.id===id);
    return p ? { p, qty: cart[id] } : null;
  }).filter(Boolean);
}

function renderItems(){
  const items = lineItems();
  const count = items.reduce((s,it)=> s + it.qty, 0);
  $('#coItemCount').textContent = count ? `(${count} unit${count!==1?'s':''})` : '';
  $('#coTitleSub').textContent = count ? `${count} item${count!==1?'s':''} in your order.` : 'Your cart is empty.';

  if (items.length === 0){
    $('#coItems').innerHTML = `<div class="co-items-empty">Your cart is empty.</div>`;
  } else {
    $('#coItems').innerHTML = items.map(({p,qty})=>`
      <div class="co-item-row" data-id="${p.id}">
        <div class="co-item-media"><img src="${productImg(p)}" alt="${p.name}" onerror="this.classList.add('img-missing')"></div>
        <div class="co-item-info">
          <div class="co-item-name">${toDisplayName(p.name)}</div>
          <div class="co-item-meta">${p.pack}</div>
          <div class="co-item-qty">
            <button type="button" data-minus="${p.id}">&minus;</button>
            <span>${qty}</span>
            <button type="button" data-plus="${p.id}">&plus;</button>
          </div>
        </div>
        <div class="co-item-price">${fmt(p.price * qty)}</div>
      </div>
    `).join('');
  }

  $$('[data-minus]', $('#coItems')).forEach(btn=> btn.addEventListener('click', ()=> changeQty(btn.dataset.minus, -1)));
  $$('[data-plus]', $('#coItems')).forEach(btn=> btn.addEventListener('click', ()=> changeQty(btn.dataset.plus, 1)));
  $$('[data-remove]', $('#coItems')).forEach(btn=> btn.addEventListener('click', ()=> removeItem(btn.dataset.remove)));
}

function changeQty(id, delta){
  const next = (cart[id] || 0) + delta;
  if (next <= 0) delete cart[id];
  else cart[id] = next;
  saveCart(cart);
  refreshCart();
}
function removeItem(id){
  delete cart[id];
  saveCart(cart);
  refreshCart();
}
function refreshCart(){
  if (Object.keys(cart).length === 0){
    window.location.href = 'index.html?open=cart';
    return;
  }
  renderItems();
  renderSummary();
}

/* ---------- Order summary ---------- */
function subtotal(){
  return lineItems().reduce((s,{p,qty})=> s + p.price*qty, 0);
}
function deliveryFee(){
  return coMethod === 'pickup' ? 0 : null; // null = "to be confirmed"
}
function renderSummary(){
  const sub = subtotal();
  const gst = sub - (sub / (1 + GST_RATE));
  const fee = deliveryFee();
  const total = sub + (fee || 0);

  $('#coSubtotal').innerHTML = fmt(sub);
  $('#coGst').innerHTML = fmt(gst);
  const feeEl = $('#coDeliveryFee');
  if (fee === 0){ feeEl.textContent = 'Complimentary'; feeEl.classList.add('co-complimentary'); }
  else { feeEl.textContent = 'To be confirmed'; feeEl.classList.remove('co-complimentary'); }
  $('#coTotal').innerHTML = fmt(total);

  const cur = getCurrency();
  const totalLabelEl = $('#coTotalLabel');
  if (totalLabelEl) totalLabelEl.innerHTML = cur === 'USD' ? `Total (USD)` : `Total (${MVR_ICON})`;
}

/* Highlights whichever bank account matches the shopper's chosen
   currency, so it's obvious which account to pay into. */
function renderBankAccounts(){
  const cur = getCurrency();
  const mvrRow = $('#coBankMVR');
  const usdRow = $('#coBankUSD');
  if (mvrRow) mvrRow.classList.toggle('co-bank-match', cur === 'MVR');
  if (usdRow) usdRow.classList.toggle('co-bank-match', cur === 'USD');
  renderPaymentQr();
}

/* National QR per currency. MVR uses the Bank of Maldives PayMV QR; the USD
   QR is loaded from img/qr_code/payment-qr-usd.png once that file is added. Until
   then the shopper sees a clear note to use the USD bank account instead. */
const PAYMENT_QR = {
  MVR: { src: 'img/qr_code/payment-qr-mvr.png', alt: 'Bank of Maldives PayMV National QR (MVR)',
         caption: 'Scan with your banking app and pay the exact MVR order total.' },
  USD: { src: 'img/qr_code/payment-qr-usd.png', alt: 'National QR (USD)',
         caption: 'Scan with your banking app and pay the exact USD order total.',
         missing: 'USD QR is not available yet. Please transfer to the USD account shown above.' }
};
// Preload both QR images up front so switching MVR/USD is instant.
Object.values(PAYMENT_QR).forEach(c => { const i = new Image(); i.decoding = 'async'; i.src = c.src; });
function renderPaymentQr(){
  const cur = getCurrency() === 'USD' ? 'USD' : 'MVR';
  const cfg = PAYMENT_QR[cur];
  $$('.co-cur-opt').forEach(b => {
    const on = b.dataset.cur === cur;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const img = $('#coQrImg'), fb = $('#coQrFallback'), cap = $('#coQrCaption');
  if (!img) return;
  if (img.dataset.cur !== cur){
    img.dataset.cur = cur;
    img.classList.remove('img-missing');
    img.alt = cfg.alt;
    img.src = cfg.src;
  }
  if (fb) fb.textContent = cfg.missing || 'QR not available. Please use the bank transfer details above.';
  if (cap) cap.textContent = cfg.caption;
  const dl = $('#coQrDownload'), dlTxt = $('#coQrDownloadTxt');
  if (dl){ dl.dataset.cur = cur; }
  if (dlTxt) dlTxt.textContent = 'Download QR (' + cur + ')';
}

/* Download the QR image that is currently shown (MVR or USD). */
document.addEventListener('click', async e => {
  const btn = e.target.closest && e.target.closest('#coQrDownload');
  if (!btn) return;
  const cur = btn.dataset.cur === 'USD' ? 'USD' : 'MVR';
  const cfg = PAYMENT_QR[cur];
  const fileName = 'MAZI-payment-QR-' + cur + '.png';
  try{
    const res = await fetch(cfg.src, { cache: 'force-cache' });
    if (!res.ok) throw new Error('missing');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch(err){
    if (typeof showToast === 'function') showToast(cur + ' QR is not available to download yet.');
    else alert(cur + ' QR is not available to download yet.');
  }
});

/* Switching currency here updates the whole checkout (prices, totals, bank
   account highlight and the QR) and is remembered for the shop page too. */
function setCheckoutCurrency(cur){
  cur = cur === 'USD' ? 'USD' : 'MVR';
  if (getCurrency() === cur) return;
  try { localStorage.setItem(currencyKey(), cur); } catch(e){}
  if (window.MaziPrefs) MaziPrefs.pushCurrency(cur);
  try { renderItems(); } catch(e){}
  try { renderSummary(); } catch(e){}
  try { if (coMethod === 'delivery' && $('#coIsland')) renderDeliveryEstimate(); } catch(e){}
  renderBankAccounts();
}
/* Copy account number (digits only, so it pastes cleanly into banking apps). */
function copyText(t){
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
  return new Promise((res, rej) => {
    const ta = document.createElement('textarea');
    ta.value = t; ta.setAttribute('readonly',''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch(e){}
    ta.remove(); ok ? res() : rej();
  });
}
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('.co-copy');
  if (!c) return;
  const txt = c.querySelector('.co-copy-txt');
  copyText(c.dataset.copy).then(() => {
    c.classList.add('copied'); if (txt) txt.textContent = 'Copied';
    clearTimeout(c._t);
    c._t = setTimeout(() => { c.classList.remove('copied'); if (txt) txt.textContent = 'Copy'; }, 1600);
  }).catch(() => { if (txt) txt.textContent = 'Press Ctrl+C'; });
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.co-cur-opt');
  if (b) setCheckoutCurrency(b.dataset.cur);
});
window.addEventListener('mazi:currency', () => {   // changed on another device (live from the account)
  try { renderItems(); renderSummary(); } catch(err){}
  try { renderBankAccounts(); } catch(err){}
});
window.addEventListener('storage', e => {
  if (e.key && e.key.indexOf('mazi_currency') === 0){
    try { renderItems(); renderSummary(); } catch(err){}
    renderBankAccounts();
  }
});

/* ---------- Delivery preferences ---------- */
function pickupDayOptions(){
  // The Male' showroom is open every day. Fridays have shorter hours
  // (2:00 PM - 10:00 PM), see pickupHoursFor().
  // Labels follow the real calendar (TODAY / TOMORROW only when it is
  // literally today / tomorrow), and we return the next 6 days.
  const out = [];
  for (let i = 0; out.length < 6; i++){
    const d = new Date();
    d.setDate(d.getDate() + i);
    const dateLabel = d.toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short'}).toUpperCase();
    out.push(i === 0 ? `TODAY &middot; ${dateLabel}`
           : i === 1 ? `TOMORROW &middot; ${dateLabel}`
           : dateLabel);
  }
  return out;
}
// Opening hours for the Nth pickup day (0 = today). Friday: 2 PM - 10 PM.
function pickupHoursFor(i){
  const d = new Date();
  d.setDate(d.getDate() + i);
  return d.getDay() === 5 ? '2:00 PM \u2013 10:00 PM' : '8:30 AM \u2013 10:00 PM';
}
function renderPickupDays(){
  const days = pickupDayOptions();
  const slotMain = document.querySelector('#coPickupSlot .co-slot-main');
  if (slotMain) slotMain.textContent = pickupHoursFor(coPickupDayIndex);
  $('#coPickupDays').innerHTML = days.map((label,i)=>
    `<button type="button" class="co-day${i===coPickupDayIndex?' active':''}" data-day="${i}">${label}</button>`
  ).join('');
  $$('[data-day]', $('#coPickupDays')).forEach(btn=> btn.addEventListener('click', ()=>{
    coPickupDayIndex = Number(btn.dataset.day);
    renderPickupDays();
  }));
}

function setMethod(method){
  coMethod = method;
  $$('.co-tab', $('#coDeliveryTabs')).forEach(tab=> tab.classList.toggle('active', tab.dataset.method === method));
  $('#coPanelPickup').hidden = method !== 'pickup';
  $('#coPanelDelivery').hidden = method !== 'delivery';
  $('#coPanelBoat').hidden = method !== 'boat';
  if (method === 'delivery') renderDeliveryEstimate();
  renderSummary();
}

/* ---------- Custom dropdown (replaces the browser's native <select> pop-up) ----------
   The browser decides by itself whether a native <select> list opens up or
   down, and it often flips UPWARD even when there is plenty of room below.
   This keeps the real <select> in the page (so .value, change events and the
   rest of this file work exactly as before) but shows our own list instead:
   it opens DOWN by default and only flips UP when there really isn't enough
   room below and there is more room above. */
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

function populateAtollSelect(selectId){
  const sel = $(selectId);
  sel.innerHTML = Object.keys(ATOLLS).map(atoll => `<option value="${atoll}">${atoll}</option>`).join('');
}
function populateIslandSelect(selectId, atoll){
  const sel = $(selectId);
  const cities = ATOLLS[atoll] || [];
  sel.innerHTML = cities.map(c => `<option>${c}</option>`).join('');
}
function isMaleIsland(island){
  return MALE_ISLANDS.indexOf(String(island || '').trim()) >= 0;
}
function renderDeliveryEstimate(){
  const island = $('#coIsland').value;
  const male = isMaleIsland(island);
  $('#coEstimateTitle').textContent = male ? "Male' Delivery" : `${island || 'Island'} Delivery`;
  $('#coEstimateSub').textContent = 'Cargo boat / speedboat / air freight';
  const feeEl = $('#coEstimateFee');
  const etaEl = $('#coEstimateEta');
  if (male){
    feeEl.textContent = 'Complimentary';
    feeEl.classList.add('co-complimentary');
    feeEl.classList.remove('co-tbc');
    etaEl.textContent = 'Same Day';
  } else {
    feeEl.textContent = 'To be confirmed';
    feeEl.classList.remove('co-complimentary');
    feeEl.classList.add('co-tbc');
    etaEl.textContent = '2–4 Working Days';
  }
}

/* ---------- Payment ---------- */
function renderSlip(){
  const wrap = $('#coUploadWrap');
  const label = $('#coUploadLabel');
  if (coSlipFile){
    wrap.classList.add('has-file');
    label.textContent = `Selected: ${coSlipFile.name}`;
  } else {
    wrap.classList.remove('has-file');
    label.textContent = 'Tap to upload slip (JPG, PNG, PDF - max 5MB)';
  }
}

/* ---------- Order placement ---------- */
// Sends the order to the server. Resolves with the saved order (normalised by
// MaziAPI, so it has the real order number MZ2026xxxx, status, totals...).
function placeOrder(customer){
  if (!window.MaziAPI) return Promise.reject(new Error('The ordering service is not available. Please refresh and try again.'));
  const ids = Object.keys(cart).filter(id => PRODUCTS.find(p => p.id === id));
  if (ids.length === 0) return Promise.reject(new Error('Your cart is empty.'));
  // items without a price can't be ordered (the server refuses them too)
  const noPrice = ids.filter(id => !(Number(PRODUCTS.find(p => p.id === id).price) > 0));
  if (noPrice.length) return Promise.reject(new Error('Some items in your cart have no price yet. Please remove them from your cart and try again.'));
  const items = ids.map(id => ({ product_id: id, qty: cart[id] }));

  // 1) upload the slip once (kept in coSlipPath so a failed order can be retried without re-uploading)
  const slipStep = coSlipPath ? Promise.resolve(coSlipPath)
    : MaziAPI.uploadPaymentSlip(coSlipFile).then(path => { coSlipPath = path; return path; });

  // 2) create the order — the server checks stock + prices and returns the final numbers
  return slipStep.then(path => MaziAPI.createOrder({
    items,
    currency: getCurrency(),
    name: customer.name,
    mobile: MaziAPI.normalizeMobile(customer.mobile),
    method: customer.method,
    location: customer.location,
    slipPath: path,
    termsAccepted: true,
    // 'personal' or a business account id (only set when this login has an approved business account)
    account: coAccount ? (coAccount === 'personal' ? 'personal' : 'business') : undefined,
    shopId: (coAccount && coAccount !== 'personal') ? coAccount : undefined
  })).then(order => {
    // keep a local copy so "My Orders" shows it instantly
    order.notifiedIdx = 0;
    order.badgeUnseen = false;
    const orders = getOrders().filter(o => o.id !== order.id);
    orders.unshift(order);
    saveOrders(orders);

    cart = {};
    saveCart(cart);
    return order;
  });
}

function showSubmitError(msg){
  const el = $('#coSubmitError');
  if (!el) return;
  el.textContent = msg || '';
  el.style.display = msg ? 'block' : 'none';
  if (msg) el.scrollIntoView({behavior:'smooth', block:'center'});
}

function showSuccess(order, contactLabel){
  $('#coContent').style.display = 'none';
  document.title = 'Order Placed - MAZI General Trade';

  const s = getSession() || {};
  const customer = order.customer || {};
  const firstName = (customer.name || '').split(' ')[0] || s.firstName || s.name || 'there';
  const itemCount = order.items.reduce((sum,it)=> sum + it.qty, 0);

  $('#coSuccessSub').textContent = `Hi ${firstName}, your order for ${itemCount} product${itemCount!==1?'s':''} has been received and is now pending confirmation from our team.`;
  $('#coSuccessTotal').innerHTML = fmtCur(order.total, order.currency || 'MVR');
  $('#coSuccessOrderId').textContent = order.id;
  try {
    if (window.mazipx) mazipx('Purchase', {
      value: Number(order.total) || 0, currency: order.currency || 'MVR',
      content_type: 'product',
      content_ids: (order.items || []).map(it => String(it.product_id || it.id || '')).filter(Boolean),
      num_items: itemCount
    });
  } catch(e){}
  const d = new Date(order.placedAt);
  $('#coSuccessDate').textContent = d.toLocaleDateString('en-GB', {day:'2-digit', month:'short', year:'numeric'}) + ', ' + d.toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'});
  $('#coSuccessContact').textContent = contactLabel || '—';

  initNotifPrompt();

  $('#coSuccess').classList.add('show');
  window.scrollTo({top:0, behavior:'smooth'});
}

/* ============ Device (OS-level) order notifications ============ */
// Same mechanism as script.js on the main site — a real browser/OS
// notification, backed by a service worker so it also works on Android
// Chrome (which blocks the plain Notification constructor).
function notifSupported(){
  return typeof window !== 'undefined' && 'Notification' in window;
}
function registerNotifServiceWorker(){
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  return navigator.serviceWorker.register('sw.js').catch(()=> null);
}
function requestDeviceNotifPermission(onDone){
  if (!notifSupported()){ if (onDone) onDone('unsupported'); return; }
  if (Notification.permission !== 'default'){ if (onDone) onDone(Notification.permission); return; }
  registerNotifServiceWorker();
  Notification.requestPermission().then(perm=>{ if (onDone) onDone(perm); });
}

// App-level on/off preference, shared (same localStorage key) with the
// main site's script.js — so toggling it here or in Profile settings
// stays in sync everywhere.
function getNotifPref(){
  return localStorage.getItem('mazi_notif_pref') || 'on';
}
function setNotifPref(val){
  localStorage.setItem('mazi_notif_pref', val);
}

// Shown on the success screen. Stays visible (not hidden) once permission
// is granted — it morphs into a persistent on/off toggle instead, so the
// person can turn order + future offer/sale alerts back on or off right
// there. Only hides fully when unsupported or the browser permission was
// denied outright.
function initNotifPrompt(){
  const el = $('#coNotifPrompt');
  const action = $('#coNotifAction');
  if (!el || !action) return;

  if (!notifSupported() || Notification.permission === 'denied'){
    el.hidden = true;
    return;
  }
  el.hidden = false;

  if (Notification.permission === 'granted'){
    renderNotifToggle(action, 'coNotifToggle');
  } else {
    renderNotifEnableButton(action, 'coNotifBtn', ()=> renderNotifToggle(action, 'coNotifToggle'), el);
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
      setTimeout(()=>{
        btn.classList.remove('loading');
        if (perm === 'granted'){
          setNotifPref('on');
          btn.classList.add('success');
          setTimeout(onEnabled, 900);
        } else if (perm === 'denied'){
          if (promptEl) promptEl.hidden = true;
        }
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
      renderNotifToggle(action, toggleId);
    }, 700);
  });
}

/* ---------- Init ---------- */
// Refreshes the local PRODUCTS copy from the server (admin-edited name,
// price, pack, unit, icon, image) so checkout shows what's currently in
// /admin -> Stock rather than the code's own snapshot. The order total is
// always computed server-side regardless, so this is purely a display fix.
function syncCheckoutProducts(){
  if (!window.MaziAPI || !MaziAPI.listProducts) return Promise.resolve();
  return MaziAPI.listProducts().then(rows=>{
    var changed = false;
    rows.forEach(r=>{
      var p = PRODUCTS.find(x=> x.id === r.id);
      if (p){
        ['name','cat','icon','pack','unit','price','stock'].forEach(function(k){
          if (p[k] !== r[k]){ p[k] = r[k]; changed = true; }
        });
        if (r.img && p.img !== r.img){ p.img = r.img; changed = true; }
      } else {
        PRODUCTS.push({ id:r.id, name:r.name, cat:r.cat, icon:r.icon, pack:r.pack, unit:r.unit, price:r.price, stock:r.stock, img:r.img });
        changed = true;
      }
    });
    if (changed){ renderItems(); renderSummary(); }
  }).catch(()=>{});
}

// Live: when staff change a product in /admin (price, name, photo, stock, hide/show) this page
// refreshes right away instead of only when it was opened. Display only - the order total is
// always computed on the server. Needs products + live_ping in the realtime publication.
let checkoutProductsTimer = null;
function startCheckoutProductsLive(){
  if (!window.MaziAPI || !MaziAPI.subscribeProducts) return;
  try{
    MaziAPI.subscribeProducts(function(){
      clearTimeout(checkoutProductsTimer);
      checkoutProductsTimer = setTimeout(syncCheckoutProducts, 400);
    });
  }catch(e){}
}

/* ---------- CART MAINTENANCE SWITCH (keep same value as script.js) ----------
   true = ordering is paused; anyone landing on checkout is sent back to the shop. */
const CART_MAINTENANCE = false;

/* Settings saved by staff reach this page live via site-config.js - no reload needed. */
function applySiteConfig(cfg){
  let changed = false;
  const g = Number(cfg.gst_rate);
  if (cfg.gst_rate != null && isFinite(g) && g >= 0 && g !== GST_RATE){ GST_RATE = g; changed = true; }
  const r = Number(cfg.mvr_per_usd);
  if (r > 0 && 1 / r !== USD_PER_MVR){ USD_PER_MVR = 1 / r; changed = true; }
  if (Array.isArray(cfg.male_islands)){
    const m = cfg.male_islands.map(String);
    if (m.join('|') !== MALE_ISLANDS.join('|')){ MALE_ISLANDS = m; changed = true; }
  }
  if (!changed) return;
  try { renderItems(); } catch(e){}
  try { renderSummary(); } catch(e){}
  try { if (coMethod === 'delivery' && $('#coIsland')) renderDeliveryEstimate(); } catch(e){}
}

function init(){
  if (CART_MAINTENANCE){ window.location.replace('index.html'); return; }
  if (!session || Object.keys(cart).length === 0) return;

  renderContact();
  renderItems();
  renderSummary();
  renderBankAccounts();
  if (window.MaziSite) MaziSite.on(applySiteConfig);
  syncCheckoutProducts();
  startCheckoutProductsLive();

  coMethod = 'pickup';
  coPickupDayIndex = 0;
  coSlipFile = null;
  coSlipPath = null;
  renderSlip();
  renderPickupDays();

  enhanceSelect($('#coAtoll'));
  enhanceSelect($('#coIsland'));
  populateAtollSelect('#coAtoll');
  $('#coAtoll').value = 'Kaafu (K)';
  populateIslandSelect('#coIsland', $('#coAtoll').value);

  setMethod('pickup');

  const sessionName = joinName(session.firstName, session.lastName) || session.name || '';
  $('#coBoatCustomerName').value = sessionName;
  $('#coBoatCustomerContact').value = session.mobile || '';

  $$('.co-tab', $('#coDeliveryTabs')).forEach(tab=>{
    tab.addEventListener('click', ()=> setMethod(tab.dataset.method));
  });

  $('#coAtoll').addEventListener('change', ()=>{
    populateIslandSelect('#coIsland', $('#coAtoll').value);
    renderDeliveryEstimate();
  });
  $('#coIsland').addEventListener('change', renderDeliveryEstimate);

  $('#coSlip').addEventListener('change', e=>{
    const file = e.target.files[0];
    coSlipFile = file || null;
    coSlipPath = null; // a different file needs uploading again
    renderSlip();
    if (coSlipFile){
      $('#coUploadWrap').classList.remove('error');
      $('#coSlipError').style.display = 'none';
    }
  });

  $('#coName').addEventListener('input', ()=> $('#coNameField').classList.remove('has-error'));
  $('#coMobile').addEventListener('input', (e)=>{
    // digits only, max 7 (handles paste of +960... / 960... too)
    const el = e.target;
    const clean = mobileDigits7(el.value);
    if (el.value !== clean) el.value = clean;
    $('#coMobileField').classList.remove('has-error');
  });
  $('#coHouse').addEventListener('input', ()=> $('#coHouseField').classList.remove('has-error'));
  [
    'coBoatName','coBoatContact','coBoatDeparture','coBoatCustomerName',
    'coBoatCustomerContact','coBoatAddress','coBoatIslandName','coBoatIslandCode'
  ].forEach(id=>{
    $('#'+id).addEventListener('input', ()=> $('#'+id+'Field').classList.remove('has-error'));
  });

  $('#coTerms').addEventListener('change', ()=>{
    if ($('#coTerms').checked){
      $('#coTermsField').classList.remove('has-error');
      $('#coTermsError').style.display = 'none';
    }
  });

  $('#checkoutForm').addEventListener('submit', e=>{
    e.preventDefault();

    const name = $('#coName').value.trim();
    const nameOk = name.length >= 2;
    $('#coNameField').classList.toggle('has-error', !nameOk);
    const mobileDigits = mobileDigits7($('#coMobile').value);
    const mobileOk = /^\d{7}$/.test(mobileDigits);
    const mobile = mobileOk ? `+960${mobileDigits}` : '';
    $('#coMobileField').classList.toggle('has-error', !mobileOk);

    let deliveryDetails = null;
    let methodOk = true;

    if (coMethod === 'delivery'){
      const atoll = $('#coAtoll').value;
      const island = $('#coIsland').value;
      const house = $('#coHouse').value.trim();
      const landmark = $('#coLandmark').value.trim();
      const note = $('#coDeliveryNote').value.trim();
      const houseOk = house.length >= 2;
      $('#coHouseField').classList.toggle('has-error', !houseOk);
      methodOk = houseOk;
      if (methodOk){
        const address = [house, landmark, island, atoll].filter(Boolean).join(', ');
        deliveryDetails = { atoll, island, house, landmark, note, address };
      }
    } else if (coMethod === 'boat'){
      const boatFields = [
        { id:'coBoatName', min:2 },
        { id:'coBoatContact', min:6 },
        { id:'coBoatDeparture', min:1 },
        { id:'coBoatCustomerName', min:2 },
        { id:'coBoatCustomerContact', min:6 },
        { id:'coBoatAddress', min:5 },
        { id:'coBoatIslandName', min:2 },
        { id:'coBoatIslandCode', min:1 },
      ];
      methodOk = true;
      const boatVals = {};
      boatFields.forEach(f=>{
        const val = $('#'+f.id).value.trim();
        const ok = val.length >= f.min;
        $('#'+f.id+'Field').classList.toggle('has-error', !ok);
        boatVals[f.id] = val;
        if (!ok) methodOk = false;
      });
      if (methodOk){
        deliveryDetails = {
          boatName: boatVals.coBoatName,
          boatContact: boatVals.coBoatContact,
          boatDeparture: boatVals.coBoatDeparture,
          customerName: boatVals.coBoatCustomerName,
          customerContact: boatVals.coBoatCustomerContact,
          address: boatVals.coBoatAddress,
          islandName: boatVals.coBoatIslandName,
          islandCode: boatVals.coBoatIslandCode,
          note: $('#coBoatNote').value.trim(),
        };
      }
    } else {
      deliveryDetails = {
        store: "Male' Showroom",
        day: pickupDayOptions()[coPickupDayIndex].replace(/&middot;/g,'·').replace(/<[^>]+>/g,''),
        note: $('#coPickupNote').value.trim(),
      };
    }

    const slipOk = !!coSlipFile;
    $('#coUploadWrap').classList.toggle('error', !slipOk);
    $('#coSlipError').style.display = slipOk ? 'none' : 'block';

    const termsOk = $('#coTerms').checked;
    $('#coTermsField').classList.toggle('has-error', !termsOk);
    $('#coTermsError').style.display = termsOk ? 'none' : 'block';

    const needAcct = !!$('#coAcctList');
    const acctOk = !needAcct || !!coAccount;
    if (needAcct) $('#coAcctError').hidden = acctOk;

    if (!acctOk){
      $('#coContactBusiness').scrollIntoView({behavior:'smooth', block:'center'});
      return;
    }
    if (!nameOk || !mobileOk || !methodOk || !slipOk || !termsOk){
      const firstError = document.querySelector('.co-field.has-error, .co-upload.error, #coTermsField.has-error');
      if (firstError) firstError.scrollIntoView({behavior:'smooth', block:'center'});
      return;
    }

    if (coSubmitting) return;
    coSubmitting = true;
    showSubmitError('');

    const submitBtn = $('#coSubmitBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Placing order…';
    document.getElementById('coPage').classList.add('co-placing');

    const resetBtn = ()=>{
      coSubmitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Place Your Order';
      document.getElementById('coPage').classList.remove('co-placing');
    };

    placeOrder({
      name, mobile,
      method: coMethod,
      location: deliveryDetails
    }).then(order=>{
      coSubmitting = false;
      document.getElementById('coPage').classList.remove('co-placing');
      // The name/mobile typed here only ever got attached to this one order —
      // they were never written back to the account, so a shopper who typed
      // their mobile for the first time at checkout (e.g. signed up via
      // email/Google with no mobile on file) saw it vanish again on their
      // next order. Save it to the session (so the very next checkout picks
      // it up immediately) and to the profile (so it survives a re-login).
      // Best-effort — never blocks the success screen.
      try{
        const normMobile = (window.MaziAPI && MaziAPI.normalizeMobile) ? MaziAPI.normalizeMobile(mobile) : mobile;
        const sessionNow = getSession() || {};
        const nameChanged = name && name !== sessionNow.name;
        const mobileChanged = normMobile && normMobile !== sessionNow.mobile;
        if (nameChanged || mobileChanged){
          const merged = { ...sessionNow };
          if (nameChanged) merged.name = merged.firstName = name;
          if (mobileChanged) merged.mobile = normMobile;
          localStorage.setItem('mazi_session', JSON.stringify(merged)); if (window.MaziTheme) MaziTheme.apply(false);
          if (window.MaziAPI && MaziAPI.updateProfile){
            const patch = {};
            if (nameChanged) patch.name = name;
            if (mobileChanged) patch.mobile = normMobile;
            MaziAPI.updateProfile(patch).catch(()=>{});
          }
        }
      } catch(e){}
      showSuccess(order, mobile ? `+960${mobile.replace(/^\+?960/,'').replace(/^0+/,'')}` : '');
    }).catch(err=>{
      resetBtn();
      if (err && err.code === 'NOT_AUTHENTICATED'){
        localStorage.removeItem('mazi_session'); if (window.MaziTheme) MaziTheme.apply(false);
        showSubmitError('Your login expired. Please log in again - your cart is saved.');
        setTimeout(()=>{ window.location.href = 'index.html?open=login&from=checkout'; }, 1800);
        return;
      }
      let msg = (err && err.message) || 'We could not place your order. Please try again.';
      if (err && (err.code === 'OUT_OF_STOCK' || err.code === 'INSUFFICIENT_STOCK' || err.code === 'PRODUCT_NOT_FOUND') && err.detail){
        const names = String(err.detail).split(',').map(id=>{
          const p = PRODUCTS.find(p=>p.id===id);
          return p ? toDisplayName(p.name) : id;
        });
        msg += ' (' + names.join('; ') + ')';
      }
      showSubmitError(msg);
    });
  });
}

document.addEventListener('DOMContentLoaded', init);


/* ============================================================
   Terms & conditions viewer
   Opens the terms inside the checkout page (full-screen sheet) instead of
   leaving it, so everything already filled in — fields, delivery/payment
   choice, the uploaded payment slip, the ticked box — stays exactly as it
   was. The phone/browser Back button (or the arrow) closes the sheet and
   lands back on checkout. Falls back to the normal link if anything fails.
   ============================================================ */
function initTermsViewer(){
  const link = document.querySelector('#coTermsField a[href="terms.html"]');
  if (!link) return;

  const css = document.createElement('style');
  css.textContent = `
    #coTermsSheet{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;
      background:var(--cream,#fff);visibility:hidden;opacity:0;transform:translateY(14px);
      transition:opacity .22s ease, transform .22s ease, visibility .22s;}
    #coTermsSheet.open{visibility:visible;opacity:1;transform:none;}
    #coTermsSheet .cts-bar{flex:none;display:flex;align-items:center;gap:10px;
      padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 10px;
      border-bottom:1px solid var(--line,#e3e6e4);background:var(--cream,#fff);}
    #coTermsSheet .cts-back{width:40px;height:40px;border:0;border-radius:50%;background:transparent;
      color:var(--ink,#1c2b25);display:grid;place-items:center;cursor:pointer;}
    #coTermsSheet .cts-back:active{transform:scale(.92);}
    #coTermsSheet .cts-back svg{width:20px;height:20px;}
    #coTermsSheet .cts-title{font-weight:700;font-size:15px;color:var(--ink,#1c2b25);}
    #coTermsSheet iframe{flex:1 1 auto;width:100%;border:0;background:var(--cream,#fff);}
    @media (prefers-reduced-motion:reduce){#coTermsSheet{transition:none;}}
  `;
  document.head.appendChild(css);

  let sheet = null, isOpen = false;

  function build(){
    sheet = document.createElement('div');
    sheet.id = 'coTermsSheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'Terms and conditions');
    sheet.innerHTML =
      '<div class="cts-bar">' +
        '<button type="button" class="cts-back" aria-label="Back to checkout">' +
          '<svg viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</button>' +
      '</div>' +
      '<iframe title="Terms and conditions" src="terms.html?embed=1"></iframe>';
    document.body.appendChild(sheet);
    sheet.querySelector('.cts-back').addEventListener('click', close);
  }

  function open(){
    if (isOpen) return;
    if (!sheet) build();
    isOpen = true;
    try{ history.pushState({ coTerms: true }, ''); }catch(e){}
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(()=> sheet.classList.add('open'));
  }

  function hide(){
    if (!isOpen) return;
    isOpen = false;
    sheet.classList.remove('open');
    document.documentElement.style.overflow = '';
  }

  function close(){
    if (!isOpen) return;
    // Go through history so the pushed entry is consumed; popstate hides the sheet.
    if (history.state && history.state.coTerms) history.back();
    else hide();
  }

  window.addEventListener('popstate', ()=>{
    if (isOpen && !(history.state && history.state.coTerms)) hide();
  });
  document.addEventListener('keydown', e=>{ if (e.key === 'Escape') close(); });

  link.addEventListener('click', e=>{
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation(); // keep page-transitions.js from navigating away
    open();
  });
}
document.addEventListener('DOMContentLoaded', initTermsViewer);
