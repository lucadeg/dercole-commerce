export type CategoryId = 'quadri' | 'mobili' | 'statue' | 'oggetti';

export interface Swatch {
  name: string;
  hex: string;
}

export interface ProductItem {
  id: string;
  sku: string;
  cat: CategoryId;
  title: string;
  epoch: string;
  priceEur: number;
  compareAtEur?: number;
  stock: number;
  available: boolean;
  badges: string[];
  img: string;
  altImg: string;
  swatches: Swatch[];
  sizes: string[];
  short: string;
  story: string;
  materials: string;
  careInfo: string;
  shipping: string;
  specs: Record<string, string>;
  bulkPricing: { qty: number; discountPct: number }[];
  timeline: [string, string][];
  videoScript: string;
  crossSell: string[];
}

export const CATALOG: ProductItem[] = [
  {
    id: 'q1', sku: 'DE-Q-1690', cat: 'quadri',
    title: 'Natura Morta Barocca con Rame e Fichi',
    epoch: 'Fine XVII sec. · Scuola Napoletana',
    priceEur: 4800, compareAtEur: 5600, stock: 0, available: false,
    badges: ['Pezzo Unico', 'Restaurato'],
    img: '/assets/quadri-1.jpg', altImg: '/assets/rooms/room-quadri.jpg',
    swatches: [{ name: 'Oro Zecchino', hex: '#d4a64f' }, { name: 'Noce Scuro', hex: '#4a2e1a' }],
    sizes: ['94 × 76 cm (con cornice)', 'Solo tela 78 × 60 cm'],
    short: 'Olio su tela con luce caravaggesca e cornice barocca dorata a foglia d’oro.',
    story: 'Proveniente da una dimora privata dell’entroterra salentino, conserva intatte le velature originali del rame e dei fichi.',
    materials: 'Olio su tela lino antico, cornice in legno di tiglio, bolo armeno e foglia oro 24k.',
    careInfo: 'Evitare luce solare diretta. Spolverare con pennello morbido asciutto.',
    shipping: 'Cassa museale imbottita su misura · Consegna assicurata in 5–7 gg in UE.',
    specs: { Epoca: 'Fine XVII sec.', Dimensioni: '94 × 76 cm', Provenienza: 'Lecce, coll. privata', Certificato: 'Incluso' },
    bulkPricing: [{ qty: 2, discountPct: 5 }, { qty: 3, discountPct: 10 }],
    timeline: [
      ['Pulitura del recto', 'Rimozione graduale delle vernici ingiallite.'],
      ['Ritelatura conservativa', 'Consolidamento senza alterare la crettatura.'],
      ['Integrazione pittorica', 'Ritocco reversibile a selezione.'],
      ['Restauro cornice', 'Ripresa a bolo e cera d’api naturale.']
    ],
    videoScript: '«Con la lente controllo prima i bordi originali ripiegati sul telaio e la crettatura a ragnatela naturale. Qui il riflesso sul rame è intatto dopo trecento anni.»',
    crossSell: ['m1', 'o2', 'q2']
  },
  {
    id: 'q2', sku: 'DE-Q-1855', cat: 'quadri',
    title: 'Tramonto sulla Costa del Salento',
    epoch: 'Metà XIX sec. · Olio su tavola',
    priceEur: 2950, stock: 0, available: false,
    badges: ['Esclusiva'],
    img: '/assets/quadri-2.jpg', altImg: '/assets/rooms/room-quadri.jpg',
    swatches: [{ name: 'Noce Antico', hex: '#5c3a21' }, { name: 'Oro Satinato', hex: '#c7a25a' }],
    sizes: ['68 × 52 cm'],
    short: 'Paesaggio romantico di ulivi secolari e rovine calcaree in cornice coeva.',
    story: 'Dipinto en plein air lungo la costa adriatica salentina nell’ora dorata.',
    materials: 'Olio su tavola di pioppo stagionato, cornice coeva in noce e oro.',
    careInfo: 'Mantenere umidità ambientale tra 45% e 55%.',
    shipping: 'Imballo d’arte assicurato · Spedizione in tutto il mondo.',
    specs: { Epoca: 'Metà XIX sec.', Dimensioni: '68 × 52 cm', Provenienza: 'Terra d’Otranto', Stato: 'Ottimo' },
    bulkPricing: [{ qty: 2, discountPct: 5 }],
    timeline: [
      ['Verifica tavola', 'Controllo planarità e stabilità lignea.'],
      ['Pulitura a secco', 'Rimozione depositi superficiali.'],
      ['Cornice coeva', 'Nutrizione del noce con olio di lino.'],
      ['Protezione UV', 'Verniciatura finale satinata.']
    ],
    videoScript: '«Lavorare su tavola di pioppo richiede rispetto per il legno vivo. Abbiamo nutrito la cornice affinché l’oro vibri insieme al mare salentino.»',
    crossSell: ['s1', 'o1', 'q1']
  },
  {
    id: 'm1', sku: 'DE-M-1750', cat: 'mobili',
    title: 'Comò Barocco Salentino Intarsiato',
    epoch: 'Metà XVIII sec. · Noce e Ulivo',
    priceEur: 6400, compareAtEur: 7200, stock: 0, available: false,
    badges: ['Capolavoro', 'Gommalacca'],
    img: '/assets/mobili-1.jpg', altImg: '/assets/rooms/room-tribuna.jpg',
    swatches: [{ name: 'Noce Nazionale', hex: '#543118' }, { name: 'Radica d’Ulivo', hex: '#8b5e34' }],
    sizes: ['126 × 60 × 94 cm'],
    short: 'Fronte mosso a balestra con intarsi floreali in acero e ulivo, maniglie in bronzo.',
    story: 'Capolavoro di ebanisteria meridionale proveniente da un palazzo storico del centro di Lecce.',
    materials: 'Noce massello, lastronatura in radica d’ulivo, acero, ferramenta originale in bronzo.',
    careInfo: 'Pulire con panno in cotone asciutto; rinnovare cera d’api una volta l’anno.',
    shipping: 'Trasporto specializzato su pedana con consegna al piano.',
    specs: { Epoca: 'XVIII sec.', Dimensioni: '126 × 60 × 94 cm', Origine: 'Lecce', Finitura: '18 mani gommalacca' },
    bulkPricing: [{ qty: 2, discountPct: 8 }],
    timeline: [
      ['Diagnostica', 'Camera anossica e verifica code di rondine.'],
      ['Consolidamento', 'Colla animale a caldo su impiallacciature.'],
      ['Patina interna', 'Conservazione totale dei fondi originali.'],
      ['Gommalacca', '18 passaggi manuali a tampone.']
    ],
    videoScript: '«Per riconoscere un vero comò del Settecento guarda le code di rondine dei cassetti e la patina ossidata sul retro. Qui è tutto autentico.»',
    crossSell: ['q1', 'm2', 'o2']
  },
  {
    id: 'm2', sku: 'DE-M-1820', cat: 'mobili',
    title: 'Consolle Dorata con Piano in Carrara',
    epoch: 'Inizio XIX sec. · Legno scolpito e marmo',
    priceEur: 3850, stock: 0, available: false,
    badges: ['Ultimi 2'],
    img: '/assets/mobili-2.jpg', altImg: '/assets/rooms/room-tribuna.jpg',
    swatches: [{ name: 'Oro Antico', hex: '#c8a04d' }, { name: 'Marmo Carrara', hex: '#e8e4dc' }],
    sizes: ['118 × 46 × 88 cm'],
    short: 'Gambe cabriolé intagliate, doratura a foglia d’oro anticata e lastra originale.',
    story: 'Unisce la leggerezza dell’intaglio neoclassico alla presenza solenne del marmo statuario.',
    materials: 'Legno di tiglio intagliato e dorato, lastra in marmo di Carrara venato.',
    careInfo: 'Evitare sostanze acide sul piano in marmo.',
    shipping: 'Spedizione in doppia cassa separata (base + lastra marmo).',
    specs: { Epoca: 'XIX sec.', Dimensioni: '118 × 46 × 88 cm', Materiale: 'Tiglio & Carrara', Stato: 'Eccellente' },
    bulkPricing: [{ qty: 2, discountPct: 6 }],
    timeline: [
      ['Intaglio', 'Ricomposizione ricciolo in tiglio stagionato.'],
      ['Preparazione', 'Gesso di Bologna e bolo armeno.'],
      ['Doratura', 'Foglia oro armonizzata alla patina.'],
      ['Marmo', 'Ceratura neutra protettiva.']
    ],
    videoScript: '«La doratura d’epoca non deve mai brillare come nuova: armonizziamo l’oro integrato fino a renderlo invisibile.»',
    crossSell: ['s2', 'o1', 'm1']
  },
  {
    id: 's1', sku: 'DE-S-1670', cat: 'statue',
    title: 'Busto Barocco in Pietra Leccese',
    epoch: 'XVII sec. · Maestranze Salentine',
    priceEur: 3200, stock: 0, available: false,
    badges: ['Pietra Leccese'],
    img: '/assets/statue-1.jpg', altImg: '/assets/rooms/room-statue.jpg',
    swatches: [{ name: 'Miele Naturale', hex: '#d7be92' }, { name: 'Basalto Base', hex: '#2e2b29' }],
    sizes: ['42 × 28 × 64 cm'],
    short: 'Scultura architettonica in pietra calcarea color miele su plinto in basalto.',
    story: 'Reca ancora le tracce di scalpello dei maestri lapicidi che resero immortali le facciate di Lecce.',
    materials: 'Pietra leccese miocenica naturale, base reversibile in basalto antracite.',
    careInfo: 'Idonea per interni o logge coperte; non sigillare con resine sintetiche.',
    shipping: 'Cassa lignea anti-urto con spedizione assicurata.',
    specs: { Epoca: 'XVII sec.', Dimensioni: '42 × 28 × 64 cm', Peso: '38 kg', Origine: 'Salento' },
    bulkPricing: [{ qty: 2, discountPct: 5 }],
    timeline: [
      ['Spazzolatura', 'Rimozione depositi secchi.'],
      ['Impacco', 'Estrazione salina delicata.'],
      ['Consolidamento', 'Trattamento minerale traspirante.'],
      ['Supporto', 'Montaggio reversibile su basalto.']
    ],
    videoScript: '«La pietra leccese respira: la sua porosità trattiene la luce calda del Sud. Non va mai soffocata con vernici plastiche.»',
    crossSell: ['s2', 'q2', 'o2']
  },
  {
    id: 's2', sku: 'DE-S-1790', cat: 'statue',
    title: 'Busto Neoclassico in Marmo di Carrara',
    epoch: 'Fine XVIII sec. · Scultura Italiana',
    priceEur: 5100, stock: 0, available: false,
    badges: ['Archivio · In arrivo'],
    img: '/assets/statue-2.jpg', altImg: '/assets/rooms/room-statue.jpg',
    swatches: [{ name: 'Marmo Avorio', hex: '#e9e3d5' }],
    sizes: ['36 × 24 × 58 cm'],
    short: 'Ritratto classicheggiante scolpito a tutto tondo in marmo avorio vellutato.',
    story: 'Ispirato alla statuaria romana antonina, unisce rigore proporzionale e dolcezza dello sguardo.',
    materials: 'Marmo statuario di Carrara scolpito a mano.',
    careInfo: 'Pulire con panno in microfibra asciutto.',
    shipping: 'Prenotabile tramite avviso di disponibilità.',
    specs: { Epoca: 'Fine XVIII sec.', Dimensioni: '36 × 24 × 58 cm', Stato: 'Integro', Disponibilità: 'Esaurito (alert attivo)' },
    bulkPricing: [],
    timeline: [
      ['Mappatura', 'Controllo venature naturali.'],
      ['Lavaggio', 'Rimozione cere antiche ossidate.'],
      ['Lucidatura', 'Finitura setosa a mano.'],
      ['Base', 'Plinto museale in pietra scura.']
    ],
    videoScript: '«Nessuna rigidità: il marmo sembra tessuto. Attiva l’avviso per essere contattato appena torna disponibile un esemplare simile.»',
    crossSell: ['s1', 'm2', 'q1']
  },
  {
    id: 'o1', sku: 'DE-O-1965', cat: 'oggetti',
    title: 'Lampada da Tavolo Murano Anni ’60',
    epoch: 'Circa 1965 · Vetro soffiato & Ottone',
    priceEur: 1250, stock: 0, available: false,
    badges: ['Vintage Design', 'CE'],
    img: '/assets/oggetti-1.jpg', altImg: '/assets/rooms/room-oggetti.jpg',
    swatches: [{ name: 'Ambra Murano', hex: '#c87e30' }, { name: 'Ottone Brunito', hex: '#8c6d3f' }],
    sizes: ['Ø 28 × H 44 cm'],
    short: 'Vetro ambra costolato soffiato a mano con montatura originale in ottone.',
    story: 'Impianto elettrico revisionato a norma CE con cavo in seta bruna coevo.',
    materials: 'Vetro artistico di Murano soffiato, ottone brunito, cavo tessile.',
    careInfo: 'Lampada LED calda consigliata max 2200K–2700K.',
    shipping: 'Doppia scatola sospesa anti-rottura · Consegna express 48/72h.',
    specs: { Epoca: '1965 circa', Dimensioni: 'Ø 28 × H 44 cm', Origine: 'Venezia', Impianto: 'Nuovo a norma CE' },
    bulkPricing: [{ qty: 2, discountPct: 8 }, { qty: 4, discountPct: 14 }],
    timeline: [
      ['Smontaggio', 'Pulizia separata vetro e ghiere.'],
      ['Patina', 'Cera protettiva sull’ottone.'],
      ['Ricablaggio', 'Cavo in seta e portalampada CE.'],
      ['Collaudo', 'Test con LED calda 2200K.']
    ],
    videoScript: '«Il segreto per far dialogare design anni ’60 e Settecento è la materia: vetro ambrato e ottone scaldano subito il noce antico.»',
    crossSell: ['o2', 'm1', 'q2']
  },
  {
    id: 'o2', sku: 'DE-O-1780', cat: 'oggetti',
    title: 'Candelabri Barocchi & Pendola in Bronzo',
    epoch: 'XVIII – XIX sec. · Legno dorato & Bronzo',
    priceEur: 2150, stock: 0, available: false,
    badges: ['Set Completo'],
    img: '/assets/oggetti-2.jpg', altImg: '/assets/rooms/room-oggetti.jpg',
    swatches: [{ name: 'Bronzo Patinato', hex: '#4a3d2f' }, { name: 'Oro Antico', hex: '#d1aa58' }],
    sizes: ['H 48 cm · Pendola 32 cm'],
    short: 'Coppia di candelieri d’altare intagliati e orologio da camino francese revisionato.',
    story: 'Ensemble da collezionista perfetto per animare camini e consolle.',
    materials: 'Legno intagliato dorato a foglia, bronzo patinato, movimento meccanico.',
    careInfo: 'Carica settimanale dolce; tenere lontano da correnti d’aria.',
    shipping: 'Cassa imbottita con fermo del pendolo di sicurezza.',
    specs: { Epoca: 'XVIII–XIX sec.', Set: '3 pezzi', Meccanica: 'Revisionata', Garanzia: '24 mesi' },
    bulkPricing: [{ qty: 2, discountPct: 7 }],
    timeline: [
      ['Orologeria', 'Pulizia e lubrificazione movimento.'],
      ['Bronzo', 'Cera microcristallina sulla patina.'],
      ['Candelieri', 'Consolidamento base e piattelli.'],
      ['Armonia', 'Bilanciamento riflessi dorati.']
    ],
    videoScript: '«Ascolta il battito regolare della pendola appena revisionata: un pezzo vivo che scalda subito il salotto.»',
    crossSell: ['m1', 'o1', 'q1']
  }
];

export const BLOG_POSTS = [
  {
    id: 'b1', tag: 'Restauro', date: 'Dicembre 2026', img: '/assets/mobili-1.jpg',
    title: 'Diciotto mani di gommalacca a tampone: il segreto di famiglia',
    excerpt: 'Perché nessun lucidante sintetico potrà mai replicare la profondità calda che mio padre mi insegnò da bambino.'
  },
  {
    id: 'b2', tag: 'Territorio', date: 'Novembre 2026', img: '/assets/statue-1.jpg',
    title: 'La pietra leccese: luce viva del Barocco salentino',
    excerpt: 'Come riconoscere e proteggere la porosità naturale dei manufatti calcarei seicenteschi.'
  },
  {
    id: 'b3', tag: 'Collezionismo', date: 'Ottobre 2026', img: '/assets/oggetti-1.jpg',
    title: 'Abbinare Murano anni ’60 e mobili del Settecento',
    excerpt: 'Guida pratica di interior design per creare ambienti caldi, senza effetto museo polveroso.'
  }
];

export const FAQ_ITEMS = [
  ['Come funzionano le spedizioni assicurate internazionali?', 'Costruiamo casse lignee su misura imbottite e collaboriamo con corrieri d’arte specializzati con assicurazione all-risk in tutta Europa e nel mondo.'],
  ['Ogni opera include il certificato di autenticità?', 'Sì. Ogni acquisto è accompagnato da scheda tecnica, provenienza documentata e timeline dettagliata del restauro eseguito in bottega a Lecce.'],
  ['Posso ritirare in negozio a Via di Leuca, 57?', 'Certamente: al checkout seleziona “Ritiro in bottega” e concorderemo un incontro privato con Jonathan D’Ercole.'],
  ['Effettuate valutazioni gratuite di mobili e dipinti?', 'Sì, invia fotografie tramite il modulo di contatto: rispondiamo in giornata con una prima stima riservata.'],
  ['Come funziona la garanzia sul restauro?', 'Tutti i restauri a gommalacca, le dorature e le revisioni meccaniche delle pendole godono di garanzia di 24 mesi.']
];

export const PRESS_LOGOS = ['AD ITALIA', 'ELLE DECOR', 'ART & ANTIQUES', 'SALENTO STORICO', 'CASA VOGUE'];
