export const DEFAULT_PASS_HASH = 'dd7b45c4aaa0a92a68968ac4ea806d9547d1524b1e01f77122ea77f03881f8a6';

export const GIFT_AMOUNTS = [50, 100, 150, 250];

export const GIFT_DESC = 'A gift card in a burgundy envelope sealed with gold. She chooses her robe and her perfect fit. Fifty percent of a gift card is non-refundable.';

export const DEFAULT_PRODUCTS = [
  { id: 'burgundy-short', name: 'Burgundy Short', cat: 'short', tag: 'Burgundy · Short', desc: 'A short burgundy satin robe with dramatic feather-trimmed sleeves and hem.', price: 95, silk: 70, stock: 12, img: 'burgundyShortStudio', media: ['burgundyShortStudio', 'burgundyShortDetail', 'burgundyShortVideo'], color: 'Burgundy', lengthStyle: 'Short', baseLength: 90, visible: true },
  { id: 'blush-short', name: 'Blush Short', cat: 'short', tag: 'Blush pink · Short', desc: 'A romantic short blush-pink robe finished with soft feather cuffs and hem.', price: 95, silk: 70, stock: 9, img: 'blushShortStudio', media: ['blushShortStudio', 'blushShortDetail', 'blushShortSleeve', 'blushShortVideo'], color: 'Blush Pink', lengthStyle: 'Short', baseLength: 90, visible: true },
  { id: 'ivory-short', name: 'Ivory Short', cat: 'short', tag: 'Ivory · Short', desc: 'A luminous ivory short robe with a flowing silhouette and cloud-soft feather trim.', price: 95, silk: 70, stock: 8, img: 'ivoryCollection', media: ['ivoryCollection', 'ivoryLongEditorial', 'ivoryShortVideo'], color: 'Ivory', lengthStyle: 'Short', baseLength: 90, visible: true },
  { id: 'noir-short', name: 'Noir Short', cat: 'short', tag: 'Noir · Short', desc: 'A short black satin robe with sculptural sleeves and rich feather detailing.', price: 105, silk: 70, stock: 7, img: 'noirShortStudio', media: ['noirShortStudio', 'noirShortDetail'], color: 'Noir', lengthStyle: 'Short', baseLength: 90, visible: true },
  { id: 'burgundy-long', name: 'Burgundy Long', cat: 'long', tag: 'Burgundy · Long', desc: 'A floor-length burgundy robe with a tiered silhouette and sweeping feather trim.', price: 165, silk: 90, stock: 5, img: 'burgundyLongEditorial', media: ['burgundyLongEditorial', 'burgundyShortStudio'], color: 'Burgundy', lengthStyle: 'Long', baseLength: 135, visible: true },
  { id: 'blush-long', name: 'Blush Long', cat: 'long', tag: 'Blush pink · Long', desc: 'A floor-length blush-pink robe with elegant bell sleeves and feather-edged movement.', price: 165, silk: 90, stock: 5, img: 'blushLongStudio', media: ['blushLongStudio', 'blushLongEditorial', 'blushLongDetail'], color: 'Blush Pink', lengthStyle: 'Long', baseLength: 135, visible: true },
  { id: 'ivory-long', name: 'Ivory Long', cat: 'long', tag: 'Ivory · Long', desc: 'A graceful floor-length ivory robe with softly gathered tiers and feather trim.', price: 165, silk: 90, stock: 4, img: 'ivoryLongEditorial', media: ['ivoryLongEditorial', 'ivoryCollection'], color: 'Ivory', lengthStyle: 'Long', baseLength: 135, visible: true },
  { id: 'noir-long', name: 'Noir Long', cat: 'long', tag: 'Noir · Long', desc: 'A dramatic floor-length black robe with tiered satin and sweeping feather accents.', price: 175, silk: 90, stock: 4, img: 'noirLongEditorial', media: ['noirLongEditorial', 'noirShortDetail'], color: 'Noir', lengthStyle: 'Long', baseLength: 135, visible: true },
  { id: 'gift', name: 'The Felina Gift Card', cat: 'gift', tag: 'For her, or for you', desc: GIFT_DESC, price: 100, silk: 0, stock: 50, img: 'gift', media: [], gift: true, visible: true }
];

export const DEFAULT_SETTINGS = {
  store: 'FELINA',
  whatsapp: '+961 71 159 296',
  delivery: 5,
  freeOver: 150,
  currency: '$',
  open: true,
  cities: 'Beirut, Mount Lebanon, North, South, Bekaa',
  satinName: 'Classic Satin',
  satinNote: 'The Felina Classic. Effortless elegance, a soft flowing feel, and timeless comfort for everyday luxury.',
  silkName: 'Premium Charmeuse Satin',
  silkNote: 'The Felina Signature. Indulge in exceptional softness, a silky smooth touch, and an irresistibly fluid, luxurious drape.'
};

export const lengthExtra = (cm) => (cm < 100 ? 0 : cm < 125 ? 15 : 30);
