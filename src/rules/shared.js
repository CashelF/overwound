// Rules and names shared by the browser client, the room server and the map tools.

// Goes up whenever the maps or the physics change: everyone in a room has to agree on them.
export const VERSION = 2;
export const MAX_PLAYERS = 16;
export const INTRO_MS = 7000;
export const RESULTS_MS = 11000;
export const TICK_MS = 100;
// How often a browser says where it is. Twenty messages count as one request on Cloudflare.
export const SEND_MS = 80;

// The toys a player can be, drawn and animated in toys.js.
export const TOYS = ["Pip", "Bolt", "Major", "Odette", "Clang", "Jack", "Puddle", "Hopscotch", "Rexley", "Dizzy"];
export const TOY_KINDS = [
  "the mouse", "the tin robot", "the nutcracker", "the ballerina", "the cymbal monkey",
  "the jack-in-the-box", "the duck", "the frog", "the dinosaur", "the spinning top",
];

export const PAINTS = [
  0xd8402f, 0xf08a24, 0xf5c02e, 0x5fa544, 0x1f9e8f, 0x2f7fd0, 0x5b55c9, 0xb04bb0, 0xe8729a, 0xf0e6d2,
];

export const ROBOT_NAMES = ["Marvin", "Trillian", "Zaphod"];

// The rooms of the workshop. `bpm` is the tempo of the room, and so of every machine in it.
export const WINGS = [
  { id: "bench", name: "The Workbench", bpm: 116 },
  { id: "musicbox", name: "The Music Box", bpm: 104 },
  { id: "clocktower", name: "The Clock Tower", bpm: 120 },
  { id: "nursery", name: "The Nursery", bpm: 124 },
  { id: "snowglobe", name: "The Snow Globe", bpm: 108 },
  { id: "carousel", name: "The Carousel", bpm: 112 },
  { id: "tinmoon", name: "The Tin Moon", bpm: 118 },
  { id: "paintshop", name: "The Paint Shop", bpm: 126 },
  { id: "foundry", name: "The Foundry", bpm: 128 },
  { id: "bathtub", name: "The Bathtub", bpm: 110 },
  { id: "railway", name: "The Model Railway", bpm: 122 },
  { id: "theatre", name: "The Toy Theatre", bpm: 114 },
  { id: "sweets", name: "The Sweet Shop", bpm: 128 },
  { id: "arcade", name: "The Arcade", bpm: 132 },
  { id: "breakfast", name: "The Breakfast Table", bpm: 126 },
  { id: "goldfish", name: "The Goldfish Bowl", bpm: 100 },
  { id: "sewing", name: "The Sewing Box", bpm: 112 },
  { id: "games", name: "The Games Cupboard", bpm: 130 },
  { id: "ghosttrain", name: "The Ghost Train", bpm: 116 },
  { id: "popup", name: "The Pop-Up Book", bpm: 106 },
  { id: "greenhouse", name: "The Greenhouse", bpm: 118 },
  { id: "sandpit", name: "The Sandpit", bpm: 120 },
  { id: "kaleido", name: "The Kaleidoscope", bpm: 122 },
  { id: "bottle", name: "The Ship in a Bottle", bpm: 114 },
];

// The overall shape a course takes.
export const FORMS = [
  "road", "tower", "switchback", "descent", "zigzag", "loop", "dash", "hill", "valley", "whirl", "snake", "knot",
];

// How many moods each room has, the plain one included. They are in moods.js.
export const MOODS = 4;

export function hash(n) {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function dice(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.r = (a, b) => a + next() * (b - a);
  next.int = (a, b) => a + Math.floor(next() * (b - a + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  next.sign = () => (next() < 0.5 ? -1 : 1);
  next.shuffle = (list) => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return next;
}

// What can be said about a map from its number alone, without building it.
export function planOf(number) {
  const h = hash(number * 2654435761);
  return { wing: h % WINGS.length, form: (h >>> 8) % FORMS.length, mood: (h >>> 19) % MOODS };
}

// Twenty by fifteen for each room and shape: enough that a name is as good as new.
const FIRST = {
  bench: [
    "Crooked", "Unfinished", "Second-Best", "Varnished", "Sawdust", "Left-Handed", "Overdue",
    "Hand-Turned", "Dovetailed", "Knotty", "Patched-Up", "Half-Glued", "Thrice-Measured",
    "Splintered", "Spare-Parts", "Tea-Break", "Rough-Cut", "Well-Oiled", "Mislaid", "Sanded-Down",
  ],
  musicbox: [
    "Velvet", "Half-Remembered", "Slow", "Mirrored", "Sleepless", "Rosewood", "Whispering",
    "Encore", "Silver-Toothed", "Lullaby", "Tarnished", "Unwinding", "Three-Four", "Locked",
    "Heirloom", "Fainting", "Candlelit", "Long-Lost", "Off-Key", "Jewelled",
  ],
  clocktower: [
    "Late", "Thirteenth", "Moonlit", "Stopped", "Bronze", "Midnight", "Leaning", "Last",
    "Quarter-Past", "Striking", "Eleventh-Hour", "Rusted", "Unwound", "Pigeon-Proof", "Belated",
    "Ticking", "Owl-Haunted", "Daylight-Saving", "Slow-Handed", "Echoing",
  ],
  nursery: [
    "Sticky", "Upside-Down", "Borrowed", "Tuesday", "Nap-Time", "Wobbly", "Best", "Forbidden",
    "Jam-Handed", "Past-Bedtime", "Make-Believe", "Hand-Me-Down", "Giggling", "Rainy-Day",
    "Button-Eyed", "Nearly-Tidy", "Favourite", "Pudding", "Bunk-Bed", "Finders-Keepers",
  ],
  snowglobe: [
    "Shaken", "Frosted", "Quiet", "Upended", "Glazed", "December", "Snowed-In", "Settling",
    "Mittened", "Icicle", "Powdered", "Thawing", "First-Snow", "Cold-Nosed", "Drifting",
    "Glittering", "Frostbitten", "Sugar-Dusted", "Holly", "Midwinter",
  ],
  carousel: [
    "Dizzy", "Gilded", "Runaway", "Striped", "Sixpenny", "Galloping", "Backwards", "After-Dark",
    "Candyfloss", "Brass-Ring", "Last-Ride", "Whirling", "Toffee-Apple", "Painted-Pony", "Merry",
    "Side-Show", "Tuppenny", "Giddy", "Lantern-Lit", "Three-Ring",
  ],
  tinmoon: [
    "Tin", "Far", "Low-Gravity", "Cardboard", "Orbiting", "Lost", "Riveted", "Second", "Weightless",
    "Silver-Foil", "Dark-Side", "Countdown", "Cheese", "Moon-Booted", "Cratered", "Starry",
    "Half-Lit", "Splashdown", "Uncharted", "Re-Entry",
  ],
  paintshop: [
    "Wet", "Two-Coat", "Dripping", "Primer", "Cadmium", "Spilled", "Glossy", "Mismatched",
    "Speckled", "Turpentine", "Smudged", "Tin-Lidded", "Ultramarine", "Half-Painted", "Splattered",
    "Vermilion", "Thumb-Printed", "Crackled", "Rainbow", "Undercoat",
  ],
  foundry: [
    "Red-Hot", "Hissing", "Cast-Iron", "Night-Shift", "Overheated", "Molten", "Smoking",
    "Triple-Riveted", "White-Hot", "Clanging", "Soot-Black", "Steam-Driven", "Pig-Iron",
    "Double-Shift", "Tempered", "Sparking", "Blistering", "Quenched", "Bellows", "Bolted-Down",
  ],
  bathtub: [
    "Soapy", "Lukewarm", "Overflowing", "Slippery", "Bubbling", "Pulled-Plug", "Sunday",
    "Squeaking", "Rubber", "Sudsy", "Splashing", "Loofah", "Wrinkled", "Leaky", "Gurgling",
    "Hot-and-Cold", "Shampooed", "Steamed-Up", "Towel-Dried", "Ankle-Deep",
  ],
  railway: [
    "Express", "Branch-Line", "Delayed", "Tunnelled", "Coal-Black", "Scenic", "Uphill",
    "Unscheduled", "Narrow-Gauge", "Whistling", "First-Class", "Rattling", "Milk-Train",
    "Single-Track", "Cancelled", "Signal-Red", "Sleeper", "Through-Ticket", "Buffered",
    "Slow-Train",
  ],
  theatre: [
    "Opening-Night", "Painted", "Prompt-Side", "Understudy", "Matinee", "Trapdoor", "Third-Act",
    "Moustachioed", "Stage-Left", "Dress-Rehearsal", "Footlit", "Curtain-Call", "Sold-Out",
    "Melodramatic", "Pantomime", "Spotlit", "Break-a-Leg", "Balcony", "Applauded", "Villainous",
  ],
  sweets: [
    "Sticky-Fingered", "Sugared", "Pick-and-Mix", "Half-Sucked", "Gooey", "Toffee", "Wrapped",
    "Sherbet", "Fizzing", "Two-for-a-Penny", "Marshmallow", "Before-Dinner", "Chocolate-Dipped",
    "Gobstopping", "Sprinkled", "Liquorice", "Peppermint", "Tooth-Rotting", "Caramel",
    "Iced",
  ],
  arcade: [
    "Insert-Coin", "Eight-Bit", "High-Score", "Two-Player", "Neon", "Button-Mashing", "Continue",
    "Pixelated", "Extra-Life", "Level-Ninety-Nine", "Joystick", "Blinking", "Out-of-Order",
    "Bonus-Round", "Token", "Glitched", "Final-Boss", "Turbo", "Sticky-Carpet", "Last-Coin",
  ],
  breakfast: [
    "Burnt", "Buttered", "Sunny-Side", "Soft-Boiled", "Marmalade", "Syrupy", "Spilt-Milk", "Crumbly",
    "Second-Helping", "Porridge", "Early-Riser", "Over-Easy", "Stewed", "Napkin", "Jam-Side-Down",
    "Half-Awake", "Piping-Hot", "Soggy", "Bank-Holiday", "Elevenses",
  ],
  goldfish: [
    "Three-Second", "Forgetful", "Bubbling-Up", "Sunken", "Circular", "Fairground", "Deep-End",
    "Glassy", "Coral", "Won-at-the-Fair", "Upstream", "Gulping", "Seaweed", "Plastic-Castle",
    "Overfed", "Wide-Eyed", "Finned", "Shimmering", "Clean-Water", "Sand-Bottomed",
  ],
  sewing: [
    "Tangled", "Hemmed", "Cross-Stitched", "Threadbare", "Darned", "Unpicked", "Pinned-Up", "Tacked",
    "Loose-Button", "Patchwork", "Frayed", "Double-Knotted", "Thimble", "Moth-Eaten", "Tailored",
    "Zipped-Up", "Itchy", "Quilted", "Velcro", "Dropped-Stitch",
  ],
  games: [
    "Snakes-and-Ladders", "Your-Move", "Missing-Piece", "Double-Six", "Shuffled", "Stalemated",
    "Best-of-Three", "Checkmated", "Bluffing", "House-Rules", "Go-Back-Three", "Rainy-Sunday",
    "Trumped", "Bottom-of-the-Box", "Sore-Loser", "Lucky-Seven", "Jokers-Wild", "Miss-a-Turn",
    "Queen's", "Tie-Break",
  ],
  ghosttrain: [
    "Haunted", "Creaking", "Cobwebbed", "Moaning", "Midnight-Special", "Rattling-Bones", "Bat-Infested",
    "Ghoulish", "Shrieking", "No-Way-Out", "Pumpkin-Lit", "Foggy", "Unquiet", "Hair-Raising",
    "Skeleton-Crew", "Boo", "Grave", "Jump-Scare", "Dreadful", "Howling",
  ],
  popup: [
    "Dog-Eared", "Folded", "Once-Upon-a", "Cut-Along-the-Line", "Paper-Thin", "Well-Thumbed",
    "Origami", "Pull-the-Tab", "Page-Turning", "Creased", "Bookmarked", "Papercut", "First-Edition",
    "Scissored", "Glued-In", "Happily-Ever-After", "Overdue-Library", "Read-Again", "Chapter-Nine",
    "Pasted",
  ],
  greenhouse: [
    "Overgrown", "Potted", "Pollinated", "Budding", "Slug-Bitten", "Blooming", "Leafy", "Watered-Twice",
    "Humid", "Sprouting", "Prize-Winning", "Weeded", "Bumblebee", "Compost", "Green-Fingered",
    "Ladybird", "Pane-Glass", "Dew-Drenched", "Climbing", "Out-of-Season",
  ],
  sandpit: [
    "Sandy", "Bucket-and-Spade", "High-Tide", "Sunburnt", "Seagull-Stolen", "Buried", "Sun-Hatted",
    "Barefoot", "Melting", "Gritty", "Beach-Ball", "Paddling", "Windblown", "Ice-Lolly", "Shipshape",
    "Half-Dug", "Low-Tide", "Castaway", "Sandwich", "Flip-Flopped",
  ],
  kaleido: [
    "Shattered", "Symmetrical", "Mirror-Image", "Prismatic", "Dazzling", "Refracted", "Six-Sided",
    "Ever-Changing", "Stained-Glass", "Twisting", "Psychedelic", "Crystal", "Repeating", "Tumbling",
    "Iridescent", "Fractured", "Rose-Tinted", "Many-Coloured", "Sparkling", "Inside-Out",
  ],
  bottle: [
    "Shipwrecked", "Barnacled", "Corked", "Keelhauled", "All-Hands", "Becalmed", "Seasick", "Portside",
    "X-Marks-the", "Plundered", "Salty", "Storm-Tossed", "Treasure-Laden", "Marooned", "Full-Sail",
    "Overboard", "Dead-Man's", "Rum-Soaked", "Creaky-Decked", "Uncorked",
  ],
};

const SECOND = {
  road: [
    "Ramble", "Parade", "Errand", "Caper", "Walkabout", "Promenade", "Procession", "Detour",
    "Outing", "Jaunt", "Shortcut", "Stroll", "Wander", "Expedition", "Excursion",
  ],
  tower: [
    "Spire", "Ladder", "Corkscrew", "Steeple", "Ascent", "Climb", "Beanstalk", "Lighthouse",
    "Pinnacle", "Turret", "Belfry", "Chimney", "Summit", "Flagpole", "Stilts",
  ],
  switchback: [
    "Shelves", "Cabinet", "Staircase", "Drawers", "Stack", "Bookcase", "Dresser", "Pigeonholes",
    "Bunks", "Pantry", "Cupboard", "Attic", "Terraces", "Hairpins", "Wardrobe",
  ],
  descent: [
    "Tumble", "Slope", "Slide", "Drop", "Downfall", "Plunge", "Landslide", "Toboggan", "Waterfall",
    "Cascade", "Descent", "Chute", "Plummet", "Nosedive", "Avalanche",
  ],
  zigzag: [
    "Stitch", "Zigzag", "Lightning", "Dogleg", "Saw", "Wiggle", "Shoelace", "Ricochet", "Crosscut",
    "Herringbone", "Squiggle", "Cross-Stitch", "Concertina", "Pinball", "Weave",
  ],
  loop: [
    "Loop", "Roundabout", "Circuit", "Pirouette", "Lasso", "Merry-Go-Round", "Whirlpool", "Orbit",
    "Boomerang", "Hoop", "Spiral", "Garland", "Horseshoe", "Waltz", "Cartwheel",
  ],
  dash: [
    "Dash", "Mile", "Straight", "Sprint", "Gauntlet", "Furlong", "Scramble", "Stampede", "Runway",
    "Beeline", "Getaway", "Chase", "Hurdles", "Scurry", "Homestretch",
  ],
  hill: [
    "Hump", "Molehill", "Camel", "Rainbow", "Leapfrog", "Up-and-Over", "Mountain", "Haystack", "Archway",
    "Somersault", "Hilltop", "Humpback", "Vault", "Seesaw", "Soufflé",
  ],
  valley: [
    "Valley", "Dip", "Hammock", "Gully", "Ditch", "Cradle", "Rabbit-Hole", "Puddle", "Ravine", "Crater",
    "Hollow", "Bowl", "Cellar", "Gravy-Boat", "Half-Pipe",
  ],
  whirl: [
    "Plughole", "Twister", "Maelstrom", "Helter-Skelter", "Vortex", "Tailspin", "Cyclone", "Eddy", "Swirl",
    "Drain", "Coil", "Tornado", "Teacup", "Unwinding", "Down-the-Stairs",
  ],
  snake: [
    "Serpent", "Meander", "Slither", "Conga", "Ribbon", "Rattlesnake", "Slalom", "River", "Wriggle",
    "Python", "Tango", "Eel", "Noodle", "Caterpillar", "Garden-Hose",
  ],
  knot: [
    "Knot", "Bow", "Figure-of-Eight", "Tangle", "Pretzel", "Cat's-Cradle", "Crossroads", "Butterfly",
    "Reef-Knot", "Crossover", "Do-Si-Do", "Hourglass", "Bow-Tie", "Flyover", "Muddle",
  ],
};

export function nameOf(number) {
  const { wing, form } = planOf(number);
  const h = hash(number + 77);
  const a = FIRST[WINGS[wing].id];
  const b = SECOND[FORMS[form]];
  return `The ${a[h % a.length]} ${b[(h >>> 7) % b.length]}`;
}

export const tidyName = (name) =>
  String(name || "").replace(/[^\p{L}\p{N} _.'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
