// species-data.js — every fish, spot, phase and quest in Emberfin Cove.
// A species is data, not code: body plan, colours, pattern, size, worth,
// where and when it feeds, what lure it loves, and how hard it fights.
// fish-art.js turns these rows into a fish that looks like its species.

export const PHASES = [
  { id: 'dawn',    name: 'Dawn',    clock: '05:40' },
  { id: 'morning', name: 'Morning', clock: '08:20' },
  { id: 'midday',  name: 'Midday',  clock: '12:10' },
  { id: 'golden',  name: 'Golden',  clock: '16:40' },
  { id: 'dusk',    name: 'Dusk',    clock: '19:10' },
];

// Spots matter: depth sets how far a cast must travel, cover sets which
// fish hold there, and the palette props are drawn by scene-art.js.
export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', key: '1', depth: 'Shallow · lily pads',
    blurb: 'Warm shallows. Small fish, fast bites, safe line.',
    water: ['#2e7f86', '#175263'], accent: '#9fe8c9' },
  { id: 'arch',  name: 'Sunken Arch',   key: '2', depth: 'Mid-depth · old stones',
    blurb: 'The drowned arch. Hunters patrol the shadow line.',
    water: ['#256b8f', '#123f5c'], accent: '#ffd98a' },
  { id: 'moon',  name: 'Moonpool Deep', key: '3', depth: 'Deep · lantern water',
    blurb: 'Cold and deep. Slow bites, giants, snapping risk.',
    water: ['#1d4e7a', '#0d2c4d'], accent: '#c9b8ff' },
];

// body: perch | pike | koi | eel | trout | catfish | bream | salmon |
//       grouper | minnow | sturgeon | ray
// pattern: stripes | spots | patches | scales | plain | glow
export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', body: 'minnow', pattern: 'plain',
    colors: ['#dfe9ec', '#8fb4bd', '#f4fbfc'], fin: '#b9d6da',
    len: [9, 16], kg: [0.04, 0.18], perKg: 60, rarity: 1, fight: 0.25,
    spots: { reeds: 10, arch: 4, moon: 1 }, phases: { dawn: 6, morning: 8, midday: 8, golden: 6, dusk: 3 },
    lure: 'worm', note: 'A flash of tin in the reeds. Every day starts here.' },
  { id: 'perch', name: 'Amber Perch', body: 'perch', pattern: 'stripes',
    colors: ['#e8a13c', '#b96a1e', '#ffe3ae'], fin: '#d97b2f',
    len: [18, 34], kg: [0.2, 0.9], perKg: 55, rarity: 1, fight: 0.45,
    spots: { reeds: 9, arch: 6, moon: 2 }, phases: { dawn: 7, morning: 9, midday: 6, golden: 8, dusk: 4 },
    lure: 'worm', note: 'Amber flanks, bold bars, spiny sail of a dorsal fin.' },
  { id: 'bream', name: 'Sailfin Bream', body: 'bream', pattern: 'scales',
    colors: ['#c9a86a', '#8f713d', '#f2e2b8'], fin: '#a8843f',
    len: [24, 44], kg: [0.5, 1.8], perKg: 48, rarity: 2, fight: 0.55,
    spots: { reeds: 7, arch: 7, moon: 3 }, phases: { dawn: 5, morning: 7, midday: 9, golden: 7, dusk: 4 },
    lure: 'corn', note: 'Deep-bodied and golden, it turns broadside to fight.' },
  { id: 'trout', name: 'Coral Trout', body: 'trout', pattern: 'spots',
    colors: ['#e2694e', '#9c3d2c', '#ffd9b0'], fin: '#c2513a',
    len: [28, 52], kg: [0.6, 2.6], perKg: 85, rarity: 2, fight: 0.8,
    spots: { reeds: 3, arch: 9, moon: 5 }, phases: { dawn: 9, morning: 6, midday: 3, golden: 9, dusk: 6 },
    lure: 'spinner', note: 'Coral-red and speckled; leaps the moment it feels steel.' },
  { id: 'pike', name: 'Ribbon Pike', body: 'pike', pattern: 'spots',
    colors: ['#5d8a4a', '#33512a', '#dce8b8'], fin: '#476b36',
    len: [45, 92], kg: [1.2, 6.5], perKg: 70, rarity: 3, fight: 1.05,
    spots: { reeds: 5, arch: 10, moon: 4 }, phases: { dawn: 8, morning: 5, midday: 4, golden: 8, dusk: 7 },
    lure: 'spinner', note: 'A green ribbon with teeth. It strikes, then sulks deep.' },
  { id: 'koi', name: 'Moon Koi', body: 'koi', pattern: 'patches',
    colors: ['#f6efe2', '#d8542e', '#ffffff'], fin: '#e8b48a',
    len: [32, 64], kg: [0.9, 4.2], perKg: 130, rarity: 3, fight: 0.7,
    spots: { reeds: 6, arch: 4, moon: 6 }, phases: { dawn: 6, morning: 5, midday: 5, golden: 7, dusk: 9 },
    lure: 'corn', note: 'White silk painted with ember patches. A cove treasure.' },
  { id: 'catfish', name: 'Lantern Catfish', body: 'catfish', pattern: 'glow',
    colors: ['#4a5d8a', '#2b3a5e', '#aebfe0'], fin: '#3a4c73',
    len: [40, 88], kg: [1.5, 8.0], perKg: 65, rarity: 3, fight: 1.1,
    spots: { reeds: 2, arch: 6, moon: 10 }, phases: { dawn: 4, morning: 2, midday: 1, golden: 6, dusk: 10 },
    lure: 'worm', note: 'Whiskers tipped with lantern-light. It owns the dusk.' },
  { id: 'eel', name: 'Glass Eel', body: 'eel', pattern: 'glow',
    colors: ['#9fd8d2', '#4f9a94', '#e6fffa'], fin: '#7cc4bc',
    len: [38, 78], kg: [0.4, 1.9], perKg: 120, rarity: 3, fight: 0.85,
    spots: { reeds: 4, arch: 5, moon: 8 }, phases: { dawn: 5, morning: 2, midday: 1, golden: 5, dusk: 10 },
    lure: 'worm', note: 'Nearly transparent, ribbed with light. Slips every grip.' },
  { id: 'grouper', name: 'Spotted Grouper', body: 'grouper', pattern: 'spots',
    colors: ['#7a6a4f', '#4d4130', '#d8c9a3'], fin: '#5f5138',
    len: [38, 76], kg: [2.0, 11.0], perKg: 75, rarity: 4, fight: 1.35,
    spots: { reeds: 1, arch: 9, moon: 7 }, phases: { dawn: 5, morning: 6, midday: 7, golden: 6, dusk: 5 },
    lure: 'spinner', note: 'A boulder with a mouth. Hooks it, then hold on.' },
  { id: 'salmon', name: 'Ember Salmon', body: 'salmon', pattern: 'spots',
    colors: ['#e8734a', '#a03d24', '#ffc9a3'], fin: '#c25434',
    len: [48, 96], kg: [2.2, 9.5], perKg: 110, rarity: 4, fight: 1.5,
    spots: { reeds: 1, arch: 7, moon: 9 }, phases: { dawn: 10, morning: 5, midday: 2, golden: 10, dusk: 6 },
    lure: 'spinner', note: 'The cove namesake: ember flank, hooked jaw, endless run.' },
  { id: 'sturgeon', name: 'Royal Sturgeon', body: 'sturgeon', pattern: 'scales',
    colors: ['#8a94a3', '#525d6b', '#d5dde6'], fin: '#6b7684',
    len: [80, 160], kg: [6.0, 28.0], perKg: 95, rarity: 5, fight: 1.9,
    spots: { reeds: 0, arch: 2, moon: 6 }, phases: { dawn: 5, morning: 2, midday: 1, golden: 5, dusk: 6 },
    lure: 'corn', note: 'Armoured in bone plates, older than the dock itself.' },
  { id: 'ray', name: 'Phantom Ray', body: 'ray', pattern: 'glow',
    colors: ['#6a7fc9', '#3c4c8f', '#cdd8ff'], fin: '#5468b0',
    len: [55, 120], kg: [3.0, 16.0], perKg: 140, rarity: 5, fight: 1.7,
    spots: { reeds: 0, arch: 1, moon: 5 }, phases: { dawn: 2, morning: 1, midday: 1, golden: 3, dusk: 6 },
    lure: 'spinner', note: 'Wings of dusk-blue silk. Seen by three fishers, ever.' },
];

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['', '#b9c9c4', '#8fe3a8', '#6ec6ff', '#c99aff', '#ffd166'];

// Gear changes the cast itself: rod = reach + line strength,
// reel = retrieve speed + drag smoothness, lure = who bites and how fast,
// charm = rare-fish luck. Prices are in cove coins, earned by selling catch.
export const GEAR = [
  { id: 'rod1', kind: 'rod', tier: 1, name: 'Willow Rod', price: 0,
    blurb: 'Bends like a reed. Short cast, tender line.', reach: 0.62, strength: 1.0 },
  { id: 'rod2', kind: 'rod', tier: 2, name: 'Ashwood Rod', price: 180,
    blurb: 'Longer cast into the deep seam. Stronger line.', reach: 0.82, strength: 1.35 },
  { id: 'rod3', kind: 'rod', tier: 3, name: 'Emberglass Rod', price: 520,
    blurb: 'Full-lagoon reach. Built for sturgeon runs.', reach: 1.0, strength: 1.8 },
  { id: 'reel1', kind: 'reel', tier: 1, name: 'Tin Reel', price: 0,
    blurb: 'Rattles. Slow retrieve, jerky drag.', speed: 1.0, drag: 1.0 },
  { id: 'reel2', kind: 'reel', tier: 2, name: 'Brass Reel', price: 160,
    blurb: 'Smooth drag: tension climbs half as fast.', speed: 1.35, drag: 0.62 },
  { id: 'reel3', kind: 'reel', tier: 3, name: 'Moonpool Reel', price: 480,
    blurb: 'Silk drag, fast crank. Giants feel possible.', speed: 1.7, drag: 0.45 },
  { id: 'worm', kind: 'lure', tier: 1, name: 'Garden Worm', price: 0,
    blurb: 'Honest bait. Perch, catfish and eels approve.', bite: 1.0 },
  { id: 'corn', kind: 'lure', tier: 1, name: 'Honey Corn', price: 90,
    blurb: 'Sweet kernels. Bream, koi and sturgeon rise.', bite: 1.15 },
  { id: 'spinner', kind: 'lure', tier: 2, name: 'Ember Spinner', price: 240,
    blurb: 'Flashing blade. Hunters cannot leave it alone.', bite: 1.3 },
  { id: 'charm1', kind: 'charm', tier: 1, name: 'Shell Charm', price: 0,
    blurb: 'A lucky shell on the creel strap.', luck: 1.0 },
  { id: 'charm2', kind: 'charm', tier: 2, name: 'Lantern Charm', price: 300,
    blurb: 'Rare fish find your light. Luck +80%.', luck: 1.8 },
];

export const QUESTS = [
  { id: 'q5', text: 'Land 5 fish', goal: 5, metric: 'catch', reward: 60 },
  { id: 'qrare', text: 'Land a Rare or better', goal: 1, metric: 'rare', reward: 120 },
  { id: 'qworth', text: 'Day worth reaches 600', goal: 600, metric: 'worth', reward: 150 },
  { id: 'qspecies', text: 'Log 5 different species', goal: 5, metric: 'species', reward: 140 },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function gearById(id) { return GEAR.find((g) => g.id === id); }
export function phaseForProgress(p) {
  const i = Math.min(PHASES.length - 1, Math.floor(p * PHASES.length));
  return PHASES[i];
}
