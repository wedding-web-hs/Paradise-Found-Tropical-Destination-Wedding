export interface WeddingEvent {
  id: string;
  day: string;
  date: string;
  time: string;
  title: string;
  subtitle: string;
  location: string;
  attire: string;
  shuttle: string;
  description: string;
  highlights: string[];
  accentColor: 'turquoise' | 'coral' | 'sunset';
}

export interface StoryMilestone {
  id: string;
  year: string;
  location: string;
  title: string;
  narrative: string;
  quote: string;
}

export interface GalleryPhoto {
  id: string;
  src: string;
  alt: string;
  title: string;
  caption: string;
  category: 'Couple' | 'Sanctuary' | 'Celebration';
  aspect: 'portrait' | 'landscape' | 'square';
}

export interface MapLandmark {
  id: string;
  name: string;
  category: 'Ceremony' | 'Reception' | 'Welcome' | 'Stay' | 'Arrival';
  shortLabel: string;
  coordinates: string;
  travelTime: string;
  description: string;
  highlights: string;
  position: [number, number, number];
  color: string;
  mapLink: string;
}

export interface TravelOption {
  id: string;
  name: string;
  tag: string;
  distance: string;
  rateNote: string;
  code: string;
  description: string;
  amenities: string[];
}

export const WEDDING_CONFIG = {
  coupleNames: 'Camila & Julian',
  partnerOne: 'Camila Reyes',
  partnerTwo: 'Julian Mercer',
  monogram: 'C & J',
  themeTitle: 'Paradise Found',
  themeSubtitle: 'Our Forever Begins Here',
  dateDisplay: 'June 12, 2027',
  weekendDisplay: 'June 11 – 13, 2027',
  ceremonyIso: '2027-06-12T17:15:00-06:00',
  destinationShort: 'Playa Conchal, Costa Rica',
  destinationFull: 'Casa del Mar Sanctuary · Playa Conchal, Guanacaste, Costa Rica',
  rsvpDeadline: 'April 15, 2027',
  conciergeEmail: 'concierge@camilayjulian.wedding',
  dressCodeTitle: 'Tropical Black Tie & Coastal Elegance',
  dressCodeSummary:
    'Breezy silk, fine linen, tailored resort silhouettes in warm neutrals, coral, turquoise, or sunlit botanical prints. Wedges or dressy sandals recommended for sand.',
};

export const LOVE_STORY: StoryMilestone[] = [
  {
    id: 'lisbon',
    year: 'Autumn 2021',
    location: 'Lisbon, Portugal',
    title: 'A Rainy Bookshop & Two Espressos',
    narrative:
      'What began as sharing the last dry awning outside a tiny hillside bookshop in Chiado turned into a four-hour conversation over pastel de nata, architecture sketches, and our shared longing for coastal summers.',
    quote: '“Some crossings feel accidental until every road after leads to the same harbor.”',
  },
  {
    id: 'copenhagen',
    year: 'Summer 2023',
    location: 'First Home Together',
    title: 'Building Light Into Everyday Mornings',
    narrative:
      'Two apartments merged into one sunlit studio filled with terracotta ceramics, sea-salt candles, vinyl bossa nova records, and Sunday dinners where friends never quite knew when to go home.',
    quote: '“Home turned out not to be a latitude, but a table full of laughter.”',
  },
  {
    id: 'big-sur',
    year: 'October 2025',
    location: 'Big Sur Coastline',
    title: 'When the Pacific Turned Gold',
    narrative:
      'On an empty bluff overlooking turquoise swells as the sun melted into amber fog, Julian knelt with a hand-carved ring tucked inside a folded watercolor note—before Camila could even finish reading, she said yes.',
    quote: '“The ocean held its breath, and then the whole horizon glowed coral.”',
  },
  {
    id: 'guanacaste',
    year: 'June 2027',
    location: 'Playa Conchal, Costa Rica',
    title: 'Where Our Forever Begins',
    narrative:
      'We fell in love with Playa Conchal on our first journey to Guanacaste: crushed white-shell sand, emerald palms leaning over glass-clear turquoise water, and Pacific sunsets that remind us why we gather the people we love most.',
    quote: '“Paradise was never a place on a map—until we invited everyone we love to meet us there.”',
  },
];

export const WEDDING_EVENTS: WeddingEvent[] = [
  {
    id: 'welcome-cocktails',
    day: 'Friday',
    date: 'June 11, 2027',
    time: '5:30 PM – 8:30 PM',
    title: 'Sunset Welcome Toast',
    subtitle: 'Coral Cove Cliffside Terrace',
    location: 'Coral Cove Terrace, Casa del Mar Sanctuary',
    attire: 'Coastal Cocktail · Linen, Silk & Warm Neutrals',
    shuttle: 'Continuous private vans from partner villas starting at 5:00 PM',
    description:
      'Begin the wedding weekend barefoot-adjacent above the Pacific. Enjoy chilled passionfruit mezcalitas, fresh ceviche stations, and acoustic guitar under the first sunset of our celebration.',
    highlights: [
      'Signature Coral Hibiscus Spritz & tropical botanical mocktails',
      'Live coastal acoustic trio & candlelit lantern terrace',
      'Casual open-air welcome gathering for all arriving guests',
    ],
    accentColor: 'coral',
  },
  {
    id: 'ceremony-reception',
    day: 'Saturday',
    date: 'June 12, 2027',
    time: '5:15 PM – Midnight',
    title: 'Wedding Ceremony & Beachfront Reception',
    subtitle: 'Playa Conchal Cove & Palapa del Mar',
    location: 'Playa Conchal North Cove & Palapa del Mar Pavilion',
    attire: 'Tropical Black Tie · Breathable Formalwear, Block Heels or Sandals',
    shuttle: 'Dedicated bridal-party & guest coaches departing at 4:25 PM sharp',
    description:
      'As the afternoon light turns golden over the turquoise bay, we exchange vows framed by palms and ocean swells, followed immediately by sunset oysters on the terrace and candlelight dining beneath woven lanterns.',
    highlights: [
      '5:15 PM — Processional along the palm-lined white-shell shore',
      '6:00 PM — Sunset Oceanfront Cocktail Hour with marimba & brass',
      '7:30 PM — Open-Air Reception Dinner at Palapa del Mar',
      '9:30 PM — Starlight Dancing & Midnight Churros on the Beach',
    ],
    accentColor: 'turquoise',
  },
  {
    id: 'farewell-sail',
    day: 'Sunday',
    date: 'June 13, 2027',
    time: '11:00 AM – 3:00 PM',
    title: 'Lagoon Brunch & Catamaran Sail',
    subtitle: 'Bahía Brasilito Calm Waters',
    location: 'Casa del Mar Beach Club & Private Catamaran Pier',
    attire: 'Resort Swim & Breezy Cover-Ups',
    shuttle: 'Golf cart escorts from villas beginning at 10:30 AM',
    description:
      'Recover slowly beside the water with Costa Rican shade-grown coffee, tropical fruit platters, huevos rancheros, and an optional afternoon catamaran glide along the turquoise coves before farewell hugs.',
    highlights: [
      'Cold-pressed pineapple, coconut water & espresso bar',
      '12:30 PM — Private catamaran anchorage & snorkeling',
      'Complimentary reef-safe sunscreen & linen sun hats provided',
    ],
    accentColor: 'sunset',
  },
];

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: 'shoreline-walk',
    src: '/images/engagement-shoreline.svg',
    alt: 'Camila and Julian walking hand in hand along the turquoise shoreline at sunset',
    title: 'Golden Tide',
    caption: 'Barefoot along the shoreline as Pacific coral light touches the water.',
    category: 'Couple',
    aspect: 'portrait',
  },
  {
    id: 'ceremony-arch',
    src: '/images/ceremony-arch.svg',
    alt: 'Tropical wedding ceremony arch with coral florals overlooking turquoise ocean waves',
    title: 'Where We Say I Do',
    caption: 'Our floral sanctuary sculpted from hibiscus, palms, and ocean breeze.',
    category: 'Sanctuary',
    aspect: 'landscape',
  },
  {
    id: 'sunset-toast',
    src: '/images/sunset-toast.svg',
    alt: 'Camila and Julian raising champagne coupes at sunset overlooking a tropical bay',
    title: 'To Forever',
    caption: 'Raising a glass on the cliff terrace overlooking Guanacaste Bay.',
    category: 'Couple',
    aspect: 'portrait',
  },
  {
    id: 'reception-palapa',
    src: '/images/reception-palapa.svg',
    alt: 'Candlelit beachfront wedding reception table under swaying palms and glowing lanterns',
    title: 'Under the Palapa',
    caption: 'Long sandy-linen tables lit by beeswax tapers and woven sea lanterns.',
    category: 'Celebration',
    aspect: 'landscape',
  },
  {
    id: 'aerial-lagoon',
    src: '/images/aerial-lagoon.svg',
    alt: 'Aerial twilight view of Playa Conchal crescent bay with turquoise water and palm jungle',
    title: 'Playa Conchal Cove',
    caption: 'Crescent white-shell sand sheltered between emerald palms and glowing sea.',
    category: 'Sanctuary',
    aspect: 'landscape',
  },
  {
    id: 'botanical-detail',
    src: '/images/botanical-detail.svg',
    alt: 'Luxury wedding flat lay with coral plumeria blossoms, wax seal, and handmade beige stationery',
    title: 'Tactile Keepsakes',
    caption: 'Handmade deckle-edge cotton paper, brass wax seals, and fresh plumeria.',
    category: 'Celebration',
    aspect: 'square',
  },
];

export const MAP_LANDMARKS: MapLandmark[] = [
  {
    id: 'ceremony-cove',
    name: 'Playa Conchal Ceremony Cove',
    category: 'Ceremony',
    shortLabel: 'Ceremony Shore',
    coordinates: '10.3988° N, 85.8136° W',
    travelTime: 'On-site beachfront · 3 min walk from Sanctuary Plaza',
    description:
      'Sheltered northern arc of Playa Conchal famous for shimmering turquoise water and crushed seashell sand. Shaded bamboo fans and chilled coconut water welcome guests prior to the 5:15 PM vows.',
    highlights: 'Sunset azimuth directly over the Pacific horizon at 5:54 PM.',
    position: [-1.15, 0.24, 0.85],
    color: '#EF8E79',
    mapLink: 'https://maps.google.com/?q=Playa+Conchal+Guanacaste+Costa+Rica',
  },
  {
    id: 'reception-palapa',
    name: 'Palapa del Mar Pavilion',
    category: 'Reception',
    shortLabel: 'Reception Pavilion',
    coordinates: '10.3979° N, 85.8124° W',
    travelTime: '2 min lantern-lit palm boardwalk from Ceremony Cove',
    description:
      'Open-air timber pavilion set steps from the high-tide line, framed by swaying coconut palms, woven rattan chandeliers, and ocean-breeze dining tables.',
    highlights: 'Tasting menu featuring local Pacific sea bass, wood-fired plantains, and cacao.',
    position: [0.35, 0.36, 0.25],
    color: '#1F9D9B',
    mapLink: 'https://maps.google.com/?q=Reserva+Conchal+Costa+Rica',
  },
  {
    id: 'coral-terrace',
    name: 'Coral Cove Cliff Terrace',
    category: 'Welcome',
    shortLabel: 'Welcome Terrace',
    coordinates: '10.4002° N, 85.8152° W',
    travelTime: '5 min complimentary electric buggy from villas',
    description:
      'Elevated volcanic-stone overlook on the headland where Friday’s Sunset Welcome Toast unfolds with panoramic views down the entire Guanacaste coastline.',
    highlights: 'Best vantage point for Friday twilight photography and acoustic welcome set.',
    position: [-2.15, 0.72, -0.55],
    color: '#E8A36D',
    mapLink: 'https://maps.google.com/?q=Playa+Flamingo+Guanacaste+Costa+Rica',
  },
  {
    id: 'guest-villas',
    name: 'Reserva Palm Villas & Shuttle Hub',
    category: 'Stay',
    shortLabel: 'Guest Villas',
    coordinates: '10.3948° N, 85.8091° W',
    travelTime: '4 min wedding shuttle to all wedding events',
    description:
      'Private garden suites and ocean-view villas reserved exclusively for our wedding guests under group courtesy code CAMILAJULIAN27, connected by private wedding shuttles all weekend.',
    highlights: 'Dedicated hospitality desk staffed Friday–Sunday for wedding guests.',
    position: [1.55, 0.45, -0.45],
    color: '#315C48',
    mapLink: 'https://maps.google.com/?q=Brasilito+Guanacaste+Costa+Rica',
  },
  {
    id: 'liberia-airport',
    name: 'Liberia Int’l Airport (LIR) Transfer Route',
    category: 'Arrival',
    shortLabel: 'LIR Airport Route',
    coordinates: '10.5933° N, 85.5444° W',
    travelTime: '55 min scenic private wedding transfer',
    description:
      'Guests flying into Daniel Oduber Quirós International Airport (LIR) are met outside customs by our bilingual wedding hospitality team with cold towels and chilled sparkling water.',
    highlights: 'Share your flight number in your RSVP for complimentary group transfers.',
    position: [2.65, 0.62, -1.65],
    color: '#EBD7B5',
    mapLink: 'https://maps.google.com/?q=Liberia+International+Airport+Costa+Rica',
  },
];

export const TRAVEL_ACCOMMODATIONS: TravelOption[] = [
  {
    id: 'casa-sanctuary',
    name: 'Reserva Palm Sanctuary Suites',
    tag: 'Primary Wedding Block · Steps from Venue',
    distance: 'On-site · 2–4 min buggy to Ceremony Cove',
    rateNote: 'Special Wedding Guest Courtesy Rate Reserved Through April 15, 2027',
    code: 'CAMILAJULIAN27',
    description:
      'Our primary wedding celebration hub surrounded by lush tropical gardens and private plunge terraces. Our bridal party, families, and welcome concierge desk are hosted here.',
    amenities: [
      'Direct private shuttle loop to all three wedding weekend events',
      'Welcome tropical fruit basket & wedding weekend printed itinerary upon check-in',
      'Flexible 3-night wedding block with optional extended stay rates',
    ],
  },
  {
    id: 'conchal-casitas',
    name: 'Coral Shore Casitas & Ocean Villas',
    tag: 'Ideal for Families & Friends Sharing',
    distance: '5 min complimentary wedding shuttle',
    rateNote: '2- and 3-Bedroom Private Villas Reserved for Wedding Guests',
    code: 'CJ27VILLAS',
    description:
      'Sunlit coastal residences nestled along the southern hillside above Playa Conchal, featuring shared infinity terraces, full kitchens, and dedicated golf-cart transfers.',
    amenities: [
      'Multi-bedroom layouts for friend groups and extended families',
      'On-demand wedding evening shuttle until 1:00 AM Saturday night',
      'Complimentary morning tropical breakfast pastry delivery on Saturday',
    ],
  },
];

export const TRAVEL_TIPS = [
  {
    title: 'Getting Here · Liberia Airport (LIR)',
    detail:
      'Fly into Daniel Oduber Quirós International Airport (LIR), just 55 minutes from Playa Conchal. Direct flights connect daily from Miami, Houston, Atlanta, Dallas, Los Angeles, New York, and Toronto. Include your arrival flight in the RSVP form so our hospitality hosts can reserve your complimentary transfer.',
  },
  {
    title: 'Entry & Passport Notes',
    detail:
      'Passports must be valid for at least six months beyond June 2027. US, Canadian, UK, and EU citizens do not require a tourist visa for stays under 90 days.',
  },
  {
    title: 'Weather & Packing Guide',
    detail:
      'Mid-June in Guanacaste brings lush emerald hillsides, warm 82°F (28°C) evenings, turquoise ocean swells, and occasional refreshing afternoon tropical breezes. Pack breathable natural fabrics, sunglasses, and comfortable sandals for the sandy ceremony.',
  },
  {
    title: 'Wedding Gift Note',
    detail:
      'Travelling across oceans to celebrate with us beneath the palms is truly the greatest gift we could ask for. No physical gifts are needed—your presence in Costa Rica makes our weekend complete.',
  },
];
