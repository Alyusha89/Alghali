'use strict';
const GROUPS = [
  ['protein', 'سمك ولحم ودياي وبيض', 'Fish, meat, chicken & eggs'],
  ['veg', 'خضرة', 'Vegetables'],
  ['fruit', 'فواكه', 'Fruit'],
  ['dairy', 'حليب وخبز', 'Milk & bread'],
  ['pantry', 'صماط ومواد يومية', 'Pantry'],
  ['clean', 'مواد تنظيف', 'Cleaning'],
  ['home', 'أغراض البيت', 'Household'],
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
