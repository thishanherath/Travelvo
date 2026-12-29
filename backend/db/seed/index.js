import { categories, provinces, districts } from './geo.js';
import { destinationsA } from './destinations-a.js';
import { destinationsB } from './destinations-b.js';
import { destinationsC } from './destinations-c.js';
import { destinationsD } from './destinations-d.js';
import { destinationsE } from './destinations-e.js';

export { categories, provinces, districts };

const raw = [...destinationsA, ...destinationsB, ...destinationsC, ...destinationsD, ...destinationsE];

// Planning estimates in LKR per person per day (stay, food and local transport).
// They are deliberately labelled as estimates in the UI and can be edited in admin.
export const destinations = raw.map((d) => ({
  ...d,
  image: `/images/destinations/${d.slug}.webp`,
  gallery: [`/images/destinations/${d.slug}.webp`],
  budget_low: 6500,
  budget_mid: 15000,
  budget_high: 32000,
  entry_fee: null,
  opening_hours: null,
  info_verified: 0
}));

export const articles = [
  {
    slug: 'ten-beautiful-places-to-visit-in-sri-lanka',
    title: '10 Beautiful Places to Visit in Sri Lanka',
    excerpt: 'From a fifth-century rock fortress to quiet surf coves, these are the places that stay with travellers long after they leave.',
    category: 'Guides',
    image: '/images/destinations/sigiriya.webp',
    readTime: 7,
    content: `Sri Lanka packs an extraordinary range of landscapes into a small island. In a single week you can climb a royal rock fortress, ride a train through tea estates, watch elephants on the plains and fall asleep to the sound of the sea.\n\nStart in the Cultural Triangle, where Sigiriya and Polonnaruwa tell the story of ancient kingdoms. Give yourself at least two full days here. The light is best early in the morning, and the crowds are thinner.\n\nThen head for the hills. Ella is the perfect base for the Nine Arch Bridge, Little Adam's Peak and long walks through tea country. Take the train at least one way: the stretch between Kandy and Ella is one of the world's great rail journeys.\n\nOn the south coast, Galle Fort offers history, food and a sunset walk along the ramparts. Mirissa and Hiriketiya add beach time, while Yala and Udawalawe give you a real chance to see leopards and elephants.\n\nOur advice is simple: choose fewer places and stay longer. Sri Lanka rewards slow travel, whether that means sharing a cup of tea with a grower, watching fishermen haul in nets at dawn, or simply waiting for the mist to lift over the hills.`,
    createdAt: '2026-11-04T09:00:00.000Z'
  },
  {
    slug: 'best-waterfalls-to-discover-in-the-hill-country',
    title: 'Best Waterfalls to Discover in the Hill Country',
    excerpt: 'Diyaluma, Ravana and the cascades in between: how to visit the highlands\' waterfalls responsibly.',
    category: 'Nature',
    image: '/images/destinations/diyaluma-falls.webp',
    readTime: 5,
    content: `The hill country turns every stream into a waterfall during the north-east monsoon. Some are roadside stops; others need a proper hike. All of them are best visited with care for the local environment.\n\nDiyaluma Falls, near Koslanda, is the headline act. At around 220 metres it is one of Sri Lanka's tallest cascades, and the walk to the natural pools above it is a half-day adventure. Go with a local guide, start early, and avoid the upper trail in heavy rain.\n\nRavana Falls, between Ella and Wellawaya, is much easier to reach. It drops beside the main road and is a good short stop on a day of exploring. The lower pools are tempting, but stay out of the water when the river is high.\n\nFurther north, the Knuckles Range hides smaller falls such as Duwili Ella along forest trails. These are quieter and wilder, and they reward walkers who hire a licensed guide.\n\nWherever you go, carry your rubbish out, skip the paint and plastic, and keep your distance from the edge. Waterfalls are powerful natural features, not swimming pools.`,
    createdAt: '2026-11-18T09:00:00.000Z'
  },
  {
    slug: 'exploring-the-hill-country-by-train',
    title: 'Exploring the Hill Country by Train',
    excerpt: 'A practical guide to Sri Lanka\'s most scenic rail line, from reserved seats to the best windows.',
    category: 'Journeys',
    image: '/images/destinations/ella.webp',
    readTime: 6,
    content: `The train from Kandy to Ella is not just transport. It is a slow, clattering journey through tea estates, tunnels and cloud forest, and for many travellers it is the highlight of their trip.\n\nThe line climbs through Gampola, Nanu Oya and Haputale before descending to Ella. The most famous stretch passes the Nine Arch Bridge at Demodara. Trains are often busy, so book a reserved seat online as early as you can, or ask your guesthouse to help.\n\nIf you miss out on a reserved seat, second-class tickets are cheap and let you sit by an open window. Arrive at the station early, keep your bag close and do not lean out of the carriage.\n\nBreak the journey if you have time. Nuwara Eliya is a short bus or tuk-tuk ride from Nanu Oya station, and Horton Plains makes a superb day trip from there. Haputale offers tea-country views with far fewer visitors.\n\nThe hill-country line is a working railway. Keep the aisles clear, respect other passengers and enjoy the ride.`,
    createdAt: '2026-12-02T09:00:00.000Z'
  },
  {
    slug: 'a-journey-through-ancient-sri-lanka',
    title: 'A Journey Through Ancient Sri Lanka',
    excerpt: 'Sigiriya, Polonnaruwa and Anuradhapura form a triangle of sacred cities, giant tanks and stone stories.',
    category: 'Culture',
    image: '/images/destinations/polonnaruwa.webp',
    readTime: 8,
    content: `Sri Lanka's ancient cities are not museum pieces. They are living landscapes where pilgrims still come to pray, farmers still use tanks built more than a thousand years ago, and monkeys still patrol the ruins.\n\nBegin at Anuradhapura, the island's first great capital. Its stupas are among the largest brick structures ever built, and the sacred Bodhi tree is one of the oldest documented trees in the world. Allow a full day, and dress modestly for the shrines.\n\nSigiriya is the dramatic centrepiece: a royal citadel on a rock, with water gardens laid out below and frescoes halfway up. Climb early, then visit the museum to understand what you have seen.\n\nPolonnaruwa, the medieval capital, is compact and easy to explore by bicycle. The Gal Vihara rock sculptures are its masterpiece, and the nearby Parakrama Samudra reservoir shows how sophisticated the island's hydraulic engineers were.\n\nA good local guide brings these places to life. So does slowing down, sitting in the shade and watching how ancient spaces are still used today.`,
    createdAt: '2026-12-12T09:00:00.000Z'
  },
  {
    slug: 'hidden-beaches-you-should-explore',
    title: 'Hidden Beaches You Should Explore',
    excerpt: 'Hiriketiya, Nilaveli and quieter coves for travellers who want sand without the crowd.',
    category: 'Beaches',
    image: '/images/destinations/unawatuna.webp',
    readTime: 5,
    content: `Sri Lanka's famous beaches deserve their reputation, but there is another coast for travellers who want space. The trick is to choose the right season and to expect fewer cafés, fewer cards and more stars.\n\nHiriketiya, near Dickwella, is a small horseshoe bay with a big following among surfers. It is still quiet enough to feel like a village. Stay a few nights, take a beginner lesson and walk over the headland at sunset.\n\nOn the east coast, Nilaveli is a long, open beach with calm water from May to September. It is the base for Pigeon Island, a marine national park with coral and reef fish just offshore. Bring cash and a good book.\n\nFurther north, the beaches around Trincomalee offer a mix of Tamil culture, temple visits and quiet stretches of sand. Uppuveli is a good place to base yourself for a few slow days.\n\nRemember that seasons matter: the south and west coast are at their best from November to April, while the east coast shines from May to September. Check conditions locally and swim where others are swimming.`,
    createdAt: '2026-12-20T09:00:00.000Z'
  }
];
