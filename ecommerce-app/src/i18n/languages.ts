export interface LangMeta {
  code: string;
  label: string;
  native: string;
  dir: 'ltr' | 'rtl';
  currency: 'EUR' | 'USD' | 'GBP' | 'JPY' | 'CHF';
  rate: number;
}

/** 40 supported languages (EU priority + global markets + RTL support) */
export const LANGUAGES: LangMeta[] = [
  { code: 'it', label: 'Italian',    native: 'Italiano',     dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'en', label: 'English',    native: 'English',      dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'fr', label: 'French',     native: 'Français',     dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'de', label: 'German',     native: 'Deutsch',      dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'es', label: 'Spanish',    native: 'Español',      dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'pt', label: 'Portuguese', native: 'Português',    dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'nl', label: 'Dutch',      native: 'Nederlands',   dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'pl', label: 'Polish',     native: 'Polski',       dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'ro', label: 'Romanian',   native: 'Română',       dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'el', label: 'Greek',      native: 'Ελληνικά',     dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'sv', label: 'Swedish',    native: 'Svenska',      dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'da', label: 'Danish',     native: 'Dansk',        dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'fi', label: 'Finnish',    native: 'Suomi',        dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'no', label: 'Norwegian',  native: 'Norsk',        dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'cs', label: 'Czech',      native: 'Čeština',      dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'sk', label: 'Slovak',     native: 'Slovenčina',   dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'hu', label: 'Hungarian',  native: 'Magyar',       dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'bg', label: 'Bulgarian',  native: 'Български',    dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'hr', label: 'Croatian',   native: 'Hrvatski',     dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'sl', label: 'Slovenian',  native: 'Slovenščina',  dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'et', label: 'Estonian',   native: 'Eesti',        dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'lv', label: 'Latvian',    native: 'Latviešu',     dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'lt', label: 'Lithuanian', native: 'Lietuvių',     dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'mt', label: 'Maltese',    native: 'Malti',        dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'ga', label: 'Irish',      native: 'Gaeilge',      dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'tr', label: 'Turkish',    native: 'Türkçe',       dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'ru', label: 'Russian',    native: 'Русский',      dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'uk', label: 'Ukrainian',  native: 'Українська',   dir: 'ltr', currency: 'EUR', rate: 1 },
  { code: 'zh', label: 'Chinese',    native: '中文',          dir: 'ltr', currency: 'USD', rate: 1.09 },
  { code: 'ja', label: 'Japanese',   native: '日本語',        dir: 'ltr', currency: 'JPY', rate: 162 },
  { code: 'ko', label: 'Korean',     native: '한국어',        dir: 'ltr', currency: 'USD', rate: 1.09 },
  { code: 'ar', label: 'Arabic',     native: 'العربية',      dir: 'rtl', currency: 'USD', rate: 1.09 },
  { code: 'he', label: 'Hebrew',     native: 'עברית',        dir: 'rtl', currency: 'USD', rate: 1.09 },
  { code: 'fa', label: 'Persian',    native: 'فارسی',        dir: 'rtl', currency: 'USD', rate: 1.09 },
  { code: 'ur', label: 'Urdu',       native: 'اردو',         dir: 'rtl', currency: 'USD', rate: 1.09 },
  { code: 'hi', label: 'Hindi',      native: 'हिन्दी',        dir: 'ltr', currency: 'USD', rate: 1.09 },
  { code: 'bn', label: 'Bengali',    native: 'বাংলা',         dir: 'ltr', currency: 'USD', rate: 1.09 },
  { code: 'th', label: 'Thai',       native: 'ไทย',          dir: 'ltr', currency: 'USD', rate: 1.09 },
  { code: 'vi', label: 'Vietnamese', native: 'Tiếng Việt',   dir: 'ltr', currency: 'USD', rate: 1.09 },
  { code: 'id', label: 'Indonesian', native: 'Bahasa',       dir: 'ltr', currency: 'USD', rate: 1.09 }
];

type Dict = Record<string, string>;

const IT: Dict = {
  promo: 'Spedizione assicurata in tutta Europa · Consulenza privata con Jonathan D’Ercole',
  countdownLabel: 'Asta privata stagionale chiude tra:',
  navDoor: 'La Soglia',
  navCatalog: 'Collezione',
  navLookbook: 'Lookbook',
  navRestoration: 'Restauro',
  navQuickOrder: 'Ordini Rapidi',
  navBlog: 'Storie & FAQ',
  navContact: 'Contatti',
  account: 'Account',
  cart: 'Carrello',
  searchPlaceholder: 'Cerca mobili, quadri, epoca o materiale...',
  enterBtn: 'Apri la porta ed entra',
  heroTag: 'Antichità & Vintage • Tre Generazioni nel Salento',
  addToCart: 'Aggiungi al Carrello',
  quickBuy: 'Acquisto Rapido',
  quickView: 'Vista Rapida',
  shopPay: 'Accedi con Shop',
  pickupStore: 'Ritiro in bottega (Via di Leuca, 57 • Lecce)',
  cartNotes: 'Note per il restauro o la consegna',
  checkout: 'Procedi al Checkout',
  notifyRestock: 'Avvisami quando disponibile',
  allCategories: 'Tutte le Sale',
  sortFeatured: 'In evidenza',
  sortPriceAsc: 'Prezzo crescente',
  sortPriceDesc: 'Prezzo decrescente',
  recentlyViewed: 'Visualizzati di recente',
  recommended: 'Consigliati dal Maestro',
  backToTop: 'Torna all’inizio',
  before: 'Prima del Restauro',
  after: 'Dopo Gommalacca',
  ageGateTitle: 'Verifica d’accesso alla collezione riservata',
  ageGateBtn: 'Confermo di avere +18 anni'
};

const EU_DICTS: Record<string, Partial<Dict>> = {
  en: {
    promo: 'Insured shipping across Europe · Private consultation with Jonathan D’Ercole',
    countdownLabel: 'Seasonal private auction closes in:',
    navDoor: 'The Threshold', navCatalog: 'Collection', navLookbook: 'Lookbook', navRestoration: 'Restoration',
    navQuickOrder: 'Quick Order', navBlog: 'Stories & FAQ', navContact: 'Contact',
    account: 'Account', cart: 'Cart', searchPlaceholder: 'Search antiques, paintings, era or material...',
    enterBtn: 'Open the door & enter', heroTag: 'Antiques & Vintage • Three Generations in Salento',
    addToCart: 'Add to Cart', quickBuy: 'Quick Buy', quickView: 'Quick View', shopPay: 'Sign in with Shop',
    pickupStore: 'In-store pickup (Via di Leuca, 57 • Lecce)', cartNotes: 'Notes for restoration or delivery',
    checkout: 'Proceed to Checkout', notifyRestock: 'Notify me when available', allCategories: 'All Galleries',
    sortFeatured: 'Featured', sortPriceAsc: 'Price: Low to High', sortPriceDesc: 'Price: High to Low',
    recentlyViewed: 'Recently Viewed', recommended: 'Recommended by the Master', backToTop: 'Back to top',
    before: 'Before Restoration', after: 'After Shellac Finish', ageGateBtn: 'I confirm I am 18+'
  },
  fr: {
    promo: 'Livraison assurée en Europe · Conseil privé avec Jonathan D’Ercole',
    countdownLabel: 'Clôture de la vente privée dans :',
    navDoor: 'Le Seuil', navCatalog: 'Collection', navLookbook: 'Lookbook', navRestoration: 'Restauration',
    navQuickOrder: 'Commande Rapide', navBlog: 'Histoires & FAQ', navContact: 'Contact',
    account: 'Compte', cart: 'Panier', searchPlaceholder: 'Rechercher un meuble, tableau, époque...',
    enterBtn: 'Ouvrir la porte et entrer', heroTag: 'Antiquités & Vintage • Trois Générations dans le Salento',
    addToCart: 'Ajouter au panier', quickBuy: 'Achat rapide', quickView: 'Aperçu rapide', shopPay: 'Connexion avec Shop',
    pickupStore: 'Retrait en boutique (Lecce)', cartNotes: 'Notes de restauration ou livraison',
    checkout: 'Passer la commande', notifyRestock: 'M’avertir du retour', allCategories: 'Toutes les galeries',
    recentlyViewed: 'Vus récemment', recommended: 'Recommandés par le Maître', backToTop: 'Haut de page'
  },
  de: {
    promo: 'Versicherter Versand in Europa · Persönliche Beratung durch Jonathan D’Ercole',
    countdownLabel: 'Saisonale Privatauktion endet in:',
    navDoor: 'Die Schwelle', navCatalog: 'Kollektion', navLookbook: 'Lookbook', navRestoration: 'Restaurierung',
    navQuickOrder: 'Schnellbestellung', navBlog: 'Journal & FAQ', navContact: 'Kontakt',
    account: 'Konto', cart: 'Warenkorb', searchPlaceholder: 'Suche nach Möbeln, Gemälden, Epoche...',
    enterBtn: 'Tür öffnen & eintreten', heroTag: 'Antiquitäten & Vintage • Drei Generationen im Salento',
    addToCart: 'In den Warenkorb', quickBuy: 'Sofortkauf', quickView: 'Schnellansicht', shopPay: 'Mit Shop anmelden',
    pickupStore: 'Abholung im Atelier (Lecce)', cartNotes: 'Hinweise zu Restaurierung / Lieferung',
    checkout: 'Zur Kasse', notifyRestock: 'Benachrichtigen wenn verfügbar', allCategories: 'Alle Säle',
    recentlyViewed: 'Zuletzt angesehen', recommended: 'Vom Meister empfohlen', backToTop: 'Nach oben'
  },
  es: {
    promo: 'Envío asegurado en Europa · Asesoría privada con Jonathan D’Ercole',
    countdownLabel: 'La subasta privada cierra en:',
    navDoor: 'El Umbral', navCatalog: 'Colección', navLookbook: 'Lookbook', navRestoration: 'Restauración',
    navQuickOrder: 'Pedido Rápido', navBlog: 'Historias y FAQ', navContact: 'Contacto',
    account: 'Cuenta', cart: 'Carrito', searchPlaceholder: 'Buscar muebles, cuadros, época o material...',
    enterBtn: 'Abrir la puerta y entrar', heroTag: 'Antigüedades & Vintage • Tres Generaciones en Salento',
    addToCart: 'Añadir al carrito', quickBuy: 'Compra rápida', quickView: 'Vista rápida', shopPay: 'Acceder con Shop',
    pickupStore: 'Recogida en taller (Lecce)', cartNotes: 'Notas de restauración o entrega',
    checkout: 'Finalizar compra', notifyRestock: 'Avisar cuando esté disponible', allCategories: 'Todas las salas',
    recentlyViewed: 'Vistos recientemente', recommended: 'Recomendados por el Maestro', backToTop: 'Volver arriba'
  },
  ar: {
    navDoor: 'المدخل', navCatalog: 'المجموعة', navRestoration: 'الترميم', navContact: 'اتصل بنا',
    account: 'الحساب', cart: 'السلة', enterBtn: 'افتح الباب وادخل', addToCart: 'أضف إلى السلة',
    quickBuy: 'شراء سريع', checkout: 'إتمام الطلب', backToTop: 'العودة إلى الأعلى'
  },
  he: {
    navDoor: 'הכניסה', navCatalog: 'אוסף', navContact: 'צור קשר',
    account: 'חשבון', cart: 'עגלה', enterBtn: 'פתח את הדלת והיכנס', addToCart: 'הוסף לעגלה'
  }
};

export function translate(langCode: string, key: keyof typeof IT): string {
  if (langCode === 'it') return IT[key];
  const exact = EU_DICTS[langCode]?.[key];
  if (exact) return exact;
  return EU_DICTS.en?.[key] ?? IT[key];
}

export function formatPrice(eurAmount: number, lang: LangMeta): string {
  const val = Math.round(eurAmount * lang.rate);
  return new Intl.NumberFormat(lang.code === 'it' ? 'it-IT' : 'en-US', {
    style: 'currency',
    currency: lang.currency,
    maximumFractionDigits: 0
  }).format(val);
}
