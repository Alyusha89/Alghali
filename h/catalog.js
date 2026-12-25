'use strict';
const GROUPS = [
  ['protein', 'سمك ولحم ودياي وبيض', 'Fish, meat, chicken & eggs'],
  ['veg', 'خضرة', 'Vegetables'],
  ['fruit', 'فواكه', 'Fruit'],
  ['dairy', 'حليب وخبز', 'Milk & bread'],
  ['pantry', 'صماط ومواد يومية', 'Pantry'],
  ['clean', 'مواد تنظيف', 'Cleaning'],
  ['home', 'أغراض البيت', 'Household'],
  ['frozen', 'مجمدات', 'Frozen'],
  ['drinks', 'مشروبات وقهوة', 'Drinks & coffee'],
  ['care', 'عناية شخصية', 'Personal care'],
  ['other', 'ثاني', 'Other'],
];
function kitchenSeed() {
  const W = [
    ['protein', 'سمك', 'Fish', 'kg'], ['protein', 'لحم', 'Meat', 'kg'], ['protein', 'دياي', 'Chicken', 'pcs'], ['protein', 'بيض', 'Eggs', 'tray'],
    ['veg', 'طماط', 'Tomato', 'kg'], ['veg', 'خيار', 'Cucumber', 'kg'], ['veg', 'بصل', 'Onion', 'kg'], ['veg', 'بطاط', 'Potato', 'kg'], ['veg', 'جزر', 'Carrot', 'kg'],
    ['veg', 'خس', 'Lettuce', 'pcs'], ['veg', 'ليمون', 'Lemon', 'kg'], ['veg', 'ثوم', 'Garlic', 'pack'], ['veg', 'كزبرة', 'Coriander', 'bunch'], ['veg', 'بقدونس', 'Parsley', 'bunch'],
    ['fruit', 'موز', 'Banana', 'kg'], ['fruit', 'تفاح', 'Apple', 'kg'], ['fruit', 'برتقال', 'Orange', 'kg'],
    ['dairy', 'حليب', 'Milk', 'pcs'], ['dairy', 'لبن', 'Laban', 'pcs'], ['dairy', 'خبز', 'Bread', 'pack'],
  ];
  const M = [
    ['pantry', 'عيش', 'Rice', 'bag'], ['pantry', 'زيت طبخ', 'Cooking oil', 'pcs'], ['pantry', 'شكر', 'Sugar', 'kg'], ['pantry', 'طحين', 'Flour', 'kg'], ['pantry', 'شاي', 'Tea', 'pack'],
    ['clean', 'صابون مواعين', 'Dishwashing liquid', 'pcs'], ['clean', 'صابون غسيل', 'Laundry detergent', 'pcs'], ['clean', 'منظف أرضيات', 'Floor cleaner', 'pcs'], ['clean', 'كلوركس', 'Clorox', 'pcs'],
    ['home', 'كلينكس', 'Tissues', 'box'], ['home', 'ورق حمام', 'Toilet paper', 'pack'], ['home', 'أكياس زبالة', 'Garbage bags', 'roll'],
  ];
  let n = 0; const mk = (list) => ([g, ar, en, unit]) => ({ id: 'c' + (++n), ar, en, unit, group: g, list, where: '' });
  return { catalog: W.map(mk('weekly')).concat(M.map(mk('monthly'))), weekly: { state: 'open', req: {}, comment: '' }, monthly: { state: 'open', req: {}, comment: '' } };
}

// Recurring monthly items from the Lulu orders (Jan-Nov 2026). [id, group, ar, en, unit, last price, qty that price was for]
// Existing generic ids (c21 rice, c22 oil, c23 sugar, c25 tea, c26 dish soap, c27 laundry) get the brand + price.
const LULU = [
  ['c21', 'pantry', 'عيش بسمتي ٢٠ كيلو', 'Basmati rice 20 kg', 'bag', 12.49, 1],
  ['c22', 'pantry', 'زيت ذرة عافية (٢×١٫٥ لتر)', 'Afia corn oil 2x1.5 L', 'pcs', 3.99, 1],
  ['c23', 'pantry', 'شكر الأسرة ٥ كيلو', 'Al Osra sugar 5 kg', 'bag', 2.3, 1],
  ['c25', 'drinks', 'شاي ليبتون', 'Lipton tea', 'pack', 1.39, 1],
  ['c26', 'clean', 'صابون مواعين هوم ميت ٤ لتر', 'Home Mate dishwashing liquid 4 L', 'pcs', 2.36, 1],
  ['c27', 'clean', 'تايد أوتوماتيك ٧ كيلو', 'Tide automatic powder 7 kg', 'pcs', 5.39, 1],
  ['L1', 'pantry', 'زيت زيتون رحمة', 'Rahma olive oil 500 ml', 'pcs', 2.69, 1],
  ['L2', 'pantry', 'تونة العلالي', 'Al Alali tuna 170 g', 'pcs', 1.165, 1],
  ['L3', 'pantry', 'ماجي مكعبات دياي', 'Maggi chicken stock 24 cubes', 'box', 2.935, 1],
  ['L4', 'pantry', 'كاتشب هاينز (٢ حبة)', 'Heinz ketchup 2x460 g', 'pack', 2.49, 1],
  ['L5', 'pantry', 'إندومي', 'Indomie noodles 10 pack', 'pack', 1.535, 1],
  ['L6', 'pantry', 'ملح نيزو', 'Nezo salt 1 kg', 'pcs', 0.425, 1],
  ['L7', 'pantry', 'خل وصويا داتو بوتي', 'Datu Puti vinegar + soy sauce', 'pack', 2.215, 1],
  ['L8', 'pantry', 'خليط بان كيك', 'Betty Crocker pancake mix', 'pcs', 2.135, 1],
  ['L9', 'pantry', 'كوكو بوبس ٤٨٠ غ', 'Coco Pops 480 g', 'box', 3.32, 1],
  ['L10', 'pantry', 'نوتيلا ٧٥٠ غ', 'Nutella 750 g', 'pcs', 3.44, 1],
  ['L11', 'dairy', 'زبدة المراعي', 'Almarai butter 400 g', 'pcs', 2.525, 1],
  ['L12', 'dairy', 'جبن شيدر شرائح المراعي', 'Almarai cheddar slices', 'pack', 2.565, 1],
  ['L13', 'dairy', 'جبن موزاريلا مبشور', 'Shredded mozzarella', 'pack', 1.26, 1],
  ['L14', 'dairy', 'حليب نيدو ٧٥٠ غ', 'Nido milk powder 750 g', 'pack', 3.005, 1],
  ['L15', 'dairy', 'حليب مبخر لونا', 'Luna evaporated milk', 'pcs', 0.26, 1],
  ['L16', 'drinks', 'نسكافيه ١٩٠ غ', 'Nescafe Classic 190 g', 'pcs', 2.975, 1],
  ['L17', 'drinks', 'كوفي ميت', 'Coffee-mate 400 g', 'pcs', 2.05, 1],
  ['L18', 'drinks', 'عصير كوكتيل KDD', 'KDD cocktail juice 6 pack', 'pack', 0.85, 1],
  ['L19', 'drinks', 'عصير الربيع', 'Al Rabie juice 6 pack', 'pack', 0.89, 1],
  ['L20', 'frozen', 'نقانق ساديا بالجبن', 'Sadia chicken franks with cheese', 'pack', 1.635, 1],
  ['L21', 'frozen', 'دياي كرسبي فريشلي', 'Freshly crispy chicken 350 g', 'pack', 1.135, 1],
  ['L22', 'clean', 'داوني ٣ لتر', 'Downy fabric softener 3 L', 'pcs', 2.06, 1],
  ['L23', 'clean', 'ويندكس', 'Windex glass cleaner', 'pcs', 1.79, 1],
  ['L24', 'clean', 'بليدج', 'Pledge furniture polish', 'pcs', 1.79, 1],
  ['L25', 'care', 'شامبو دوف (٢ حبة)', 'Dove shampoo 2x400 ml', 'pack', 1.99, 1],
  ['L26', 'care', 'معجون كولجيت', 'Colgate toothpaste', 'pcs', 0.69, 1],
  ['L27', 'care', 'معجون أكوافريش للأطفال', 'Aquafresh kids toothpaste', 'pcs', 1.225, 1],
  ['L28', 'care', 'فوط فام', 'Fam pads', 'pack', 1.64, 1],
];
function migrateKitchen(k) {
  if (k.v_lulu) return;
  for (const [id, g, ar, en, unit] of LULU) {
    const x = k.catalog.find(c => c.id === id), rec = { id, ar, en, unit, group: g, list: 'monthly', where: (x && x.where) || '' };
    if (x) Object.assign(x, rec); else k.catalog.push(rec);
  }
  k.v_lulu = 1;
}
function migrateShared(d) {
  if (d.food.v_lulu) return;
  for (const [id, , , , unit, price, qty] of LULU) if (!d.food.prices[id]) d.food.prices[id] = { price, qty, unit, shop: 'لولو', date: '2026-11-28' };
  d.food.v_lulu = 1;
}

// Four sections the staff order from. list = which kitchen list the section belongs to.
const SECTIONS = [
  ['veg', 'خضرة وفواكه', 'Fruits & Vegetables', 'weekly'],
  ['meat', 'لحم ودياي وسمك', 'Meat, Chicken & Fish', 'weekly'],
  ['monthly', 'الشهري', 'Monthly Supplies', 'monthly'],
  ['other', 'أغراض ثانية', 'Other Items', 'weekly'],
];
const SECS = SECTIONS.map(s => [s[0], s[1], s[2]]);
const secOf = c => c.list === 'monthly' ? 'monthly' : c.group === 'protein' ? 'meat' : 'veg';
function migrateKitchen2(k) {
  if (k.v_sec) return;
  if (!k.catalog.find(c => c.id === 'P1')) k.catalog.push({ id: 'P1', ar: 'فيليه دياي', en: 'Chicken fillet', unit: 'kg', group: 'protein', list: 'weekly', where: '' });
  if (!k.catalog.find(c => c.id === 'P2')) k.catalog.push({ id: 'P2', ar: 'لحم مفروم', en: 'Minced meat', unit: 'kg', group: 'protein', list: 'weekly', where: '' });
  k.v_sec = 1;
}
// Quick English → Arabic for things the staff type. Claude fills the rest (r.ar) on its checks.
const EN_AR = { tomato: 'طماط', tomatoes: 'طماط', cucumber: 'خيار', onion: 'بصل', onions: 'بصل', potato: 'بطاط', potatoes: 'بطاط', carrot: 'جزر', carrots: 'جزر', lettuce: 'خس', lemon: 'ليمون', lemons: 'ليمون', lime: 'لومي', garlic: 'ثوم', ginger: 'زنجبيل', coriander: 'كزبرة', parsley: 'بقدونس', mint: 'نعناع', dill: 'شبت', spinach: 'سبانخ', cabbage: 'ملفوف', cauliflower: 'زهرة', broccoli: 'بروكلي', eggplant: 'باذنجان', brinjal: 'باذنجان', okra: 'بامية', zucchini: 'كوسة', capsicum: 'فلفل حلو', 'bell pepper': 'فلفل حلو', chili: 'فلفل حار', chilli: 'فلفل حار', 'green chili': 'فلفل أخضر حار', pumpkin: 'قرع', beans: 'فاصوليا', 'green beans': 'فاصوليا خضرة', peas: 'بازلاء', corn: 'ذرة', mushroom: 'فطر', mushrooms: 'فطر', radish: 'رويد', beetroot: 'شمندر', leeks: 'كراث', 'spring onion': 'بصل أخضر', celery: 'كرفس', 'sweet potato': 'بطاط حلو', avocado: 'أفوكادو', 'vine leaves': 'ورق عنب', 'grape leaves': 'ورق عنب', banana: 'موز', bananas: 'موز', apple: 'تفاح', apples: 'تفاح', orange: 'برتقال', oranges: 'برتقال', mango: 'همبا', mangoes: 'همبا', grapes: 'عنب', watermelon: 'رقي', melon: 'شمام', pineapple: 'أناناس', strawberry: 'فراولة', strawberries: 'فراولة', pomegranate: 'رمان', pear: 'كمثرى', peach: 'خوخ', kiwi: 'كيوي', papaya: 'بابايا', dates: 'تمر', fish: 'سمك', hamour: 'هامور', safi: 'صافي', shrimp: 'ربيان', prawns: 'ربيان', meat: 'لحم', beef: 'لحم بقر', mutton: 'لحم غنم', lamb: 'لحم غنم', chicken: 'دياي', 'chicken breast': 'صدر دياي', 'chicken wings': 'جوانح دياي', 'chicken fillet': 'فيليه دياي', 'minced meat': 'لحم مفروم', eggs: 'بيض', egg: 'بيض', milk: 'حليب', laban: 'لبن', yogurt: 'روب', bread: 'خبز', cheese: 'جبن', butter: 'زبدة', rice: 'عيش', sugar: 'شكر', salt: 'ملح', flour: 'طحين', oil: 'زيت', tea: 'شاي', coffee: 'قهوة', water: 'ماي', tissue: 'كلينكس', tissues: 'كلينكس', 'toilet paper': 'ورق حمام', 'garbage bags': 'أكياس زبالة', soap: 'صابون', shampoo: 'شامبو', detergent: 'صابون غسيل', bleach: 'كلوركس', sponge: 'سفنجة', foil: 'ورق قصدير', 'cling film': 'نايلون تغليف' };
function trEN(name) {
  const n = String(name || '').toLowerCase().trim().replace(/\s+/g, ' ');
  if (EN_AR[n]) return EN_AR[n];
  const s = n.replace(/s$/, ''); if (EN_AR[s]) return EN_AR[s];
  return '';
}
// v3: each section has its own list: k.lists[sec] = {state:'open'|'sent'|'done', req, comment, at, doneAt}
// req[id] = {qty, unit, st?:'bought'|'no', bq?, price?}  (+ name, ar, photo for things they typed)
function migrateKitchen3(k) {
  if (k.lists) return;
  k.lists = {}; for (const [s] of SECTIONS) k.lists[s] = { state: 'open', req: {}, comment: '' };
  for (const L of ['weekly', 'monthly']) {
    const o = k[L]; if (!o) continue;
    for (const [id, r] of Object.entries(o.req || {})) {
      const c = k.catalog.find(x => x.id === id); const s = c ? secOf(c) : (r.sec || (L === 'monthly' ? 'monthly' : 'veg'));
      k.lists[s].req[id] = r; if (o.state === 'sent') { k.lists[s].state = 'sent'; k.lists[s].at = o.at; }
    }
    if (o.comment) k.lists[L === 'monthly' ? 'monthly' : 'veg'].comment = o.comment;
  }
}
const migrateAll = k => { migrateKitchen(k); migrateKitchen2(k); migrateKitchen3(k); };
const needMig = k => !k.v_lulu || !k.v_sec || !k.lists;
// v4: bought / not-bought items leave the request and go to k.hist (no prices in the kitchen doc).
// hist entry: {t, sec, id, en, ar, qty, unit, st:'bought'|'no', pid?}
function migrateKitchen4(k) {
  if (k.hist) return;
  k.hist = [];
  for (const [sec, x] of Object.entries(k.lists || {})) for (const [id, r] of Object.entries(x.req)) {
    if (!r.st) continue; const c = k.catalog.find(y => y.id === id);
    k.hist.push({ t: x.doneAt || x.at || Date.now(), sec, id, en: c ? c.en : r.name, ar: c ? c.ar : (r.ar || r.name), qty: r.st === 'bought' ? (r.bq || r.qty) : r.qty, unit: r.unit || (c && c.unit) || '', st: r.st });
    delete x.req[id];
  }
}
const migrateAll4 = k => { migrateAll(k); migrateKitchen4(k); };
const needMig4 = k => needMig(k) || !k.hist;
function histNote(k, sec, id, r, st, qty, pid) {
  const c = k.catalog.find(y => y.id === id);
  k.hist.unshift({ t: Date.now(), sec, id, en: c ? c.en : r.name, ar: c ? c.ar : (r.ar || trEN(r.name) || r.name), qty, unit: r.unit || (c && c.unit) || '', st, pid });
  if (k.hist.length > 3000) k.hist.length = 3000;
}
// live search over history rows: rows carry data-s (search text), data-q (qty), data-p (price, family only)
function wireSearch(inp, sumEl, fmt) {
  inp.addEventListener('input', () => {
    const q = inp.value.trim().toLowerCase(); let n = 0, qty = 0, p = 0, units = new Set();
    for (const r of document.querySelectorAll('[data-hrow]')) { const ok = !q || r.dataset.s.includes(q); r.style.display = ok ? '' : 'none'; if (ok && q && r.dataset.st === 'bought') { n++; qty += +r.dataset.q || 0; p += +r.dataset.p || 0; units.add(r.dataset.u); } }
    if (sumEl) sumEl.innerHTML = q ? fmt(n, qty, p, [...units]) : '';
  });
}
