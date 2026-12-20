export const DEFAULT_PASS_HASH = 'dd7b45c4aaa0a92a68968ac4ea806d9547d1524b1e01f77122ea77f03881f8a6';

export const GIFT_AMOUNTS = [50, 100, 150, 250];

export const GIFT_DESC = 'A gift card in a burgundy envelope sealed with gold. She chooses her robe and her perfect fit. Fifty percent of a gift card is non-refundable.';

export const DEFAULT_PRODUCTS = [
  { id: 'red', name: 'The Red Robe', cat: 'robes', tag: 'Burgundy elegance', desc: 'Our signature satin robe in Raspberry Burgundy, with flared sleeves and a full feather hem that moves with you.', price: 95, silk: 70, stock: 12, img: 'red', color: 'Burgundy', visible: true },
  { id: 'pink', name: 'The Pink Rose', cat: 'robes', tag: 'Delicate rose', desc: 'Soft rose satin finished with blush feathers at the cuffs and hem. Romantic, light, and very you.', price: 95, silk: 70, stock: 9, img: 'pink', color: 'Rose', visible: true },
  { id: 'noir', name: 'The Noir', cat: 'robes', tag: 'Midnight drama', desc: 'Black satin with bell sleeves and a cloud of feathers. For evenings when you are your own occasion.', price: 105, silk: 70, stock: 4, img: 'black1', color: 'Noir', visible: true },
  { id: 'diva', name: 'The Diva', cat: 'exclusive', tag: 'Floor-length statement', desc: 'A floor-length peignoir in burgundy with feather-trimmed sleeves and train. Made to order in limited numbers.', price: 180, silk: 90, stock: 3, img: 'woman', color: 'Burgundy', visible: true },
  { id: 'nuit', name: 'Nuit Longue', cat: 'exclusive', tag: 'Long & ruffled', desc: 'Long black robe with a tiered ruffle hem and feather trim running from collar to floor.', price: 165, silk: 90, stock: 5, img: 'black2', color: 'Noir', visible: true },
  { id: 'gift', name: 'The Felina Gift Card', cat: 'exclusive', tag: 'For her, or for you', desc: GIFT_DESC, price: 100, silk: 0, stock: 50, img: 'gift', gift: true, visible: true }
];

export const DEFAULT_SETTINGS = {
  store: 'FELINA',
  whatsapp: '+961 70 000 000',
  delivery: 5,
  freeOver: 150,
  currency: '$',
  open: true,
  cities: 'Beirut, Mount Lebanon, North, South, Bekaa'
};

export const lengthExtra = (cm) => (cm < 100 ? 0 : cm < 125 ? 15 : 30);
