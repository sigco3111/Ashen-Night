// The names and descriptions of the things in config/, English, at the places where each thing stands in its constant (see worded()),
// and the names worldgen makes up.

export default {
  title: 'Ashen Night',

  enemies: {
    mite: { name: 'Mite' }, leaper: { name: 'Leaper' }, beetle: { name: 'Beetle' }, spitter: { name: 'Spitter' }, bomber: { name: 'Burster' },
    charger: { name: 'Charger' }, cluster: { name: 'Eggback' }, flyer: { name: 'Flyer' }, reaver: { name: 'Reaver' }, mortar: { name: 'Lobber' }, brood: { name: 'Brood' },
    heap: { name: 'Roadblock' },
    nest: { name: 'Nest' }, greatnest: { name: 'Great nest' }, mothernest: { name: 'Mother nest' }, gland: { name: 'Gland' }, thorn: { name: 'Thorn tower' }, furnace: { name: 'Furnace' }, greatfurnace: { name: 'Great furnace' }, mine: { name: 'Ember mine' }, colossus: { name: 'Colossus' }, massif: { name: 'Massif' },
  },
  allies: {
    trooper: { name: 'Light mech' }, launcher: { name: 'Gun mech' }, walker: { name: 'Heavy mech' }, tank: { name: 'Anti-armor tank' },
  },

  abilities: {
    dash: { name: 'Dash', key: 'Shift', desc: 'Takes no damage while dashing, and shoves small enemies aside.' },
    airJump: { name: 'Air boost', key: 'Space in the air', desc: 'Leaps once more in the air.' },
    slam: { name: 'Slam landing', key: 'On landing', desc: 'Shoves nearby enemies back on landing.' },
    seeker: { name: 'Seeker rockets', key: 'Right click', desc: 'Rockets home in on heavy armor by themselves.' },
  },
  weapons: {
    gatling: { name: 'Gatling', desc: 'The standard gun, with a high rate of fire and a long range. It does not pierce heavy armor.' },
    scatter: { name: 'Scattergun', desc: 'Fires blasts of shot in quick succession. Strong up close, and much weaker at a distance.' },
    piercing: { name: 'Piercer', desc: 'Pierces every enemy in a line. It works on large enemies too.' },
    autocannon: { name: 'Autocannon', desc: 'Fires bursts of shells that each go off in a large blast. Strong against groups of medium enemies.' },
  },
  upgrades: {
    armor: { name: 'Armor plating', desc: 'Max armor +15%' },
    cannon: { name: 'New barrel', desc: 'Main gun damage +10%' },
    uplink: { name: 'Orbital link', desc: 'Strike cooldown -6%' },
    rockets: { name: 'Fast rocket loader', desc: (now: string | number, next: string | number) => `Shoulder rockets reload in ${next ? `${now} s → ${next} s` : `${now} s`}` },
  },
  perks: {
    cannon: { name: 'Stronger barrel', desc: 'Main gun damage +10%' },
    feeder: { name: 'Fast feeder', desc: 'Main gun fires and reloads 12% faster' },
    rockets: { name: 'Extra rocket pod', desc: '+2 rockets' },
    uplink: { name: 'Orbital priority', desc: 'Strike cooldown -7%' },
    plating: { name: 'Extra plating', desc: 'Max armor +15%, repairs now' },
    squad: { name: 'More light mechs', desc: '6 join now, mech squad +5' },
    servo: { name: 'Stronger servos', desc: 'Speed +8%, dash cooldown -20%' },
    scope: { name: 'Fine sight', desc: 'Weak spot damage +35%' },
    reserve: { name: 'Spare mech', desc: 'One more spare mech' },
  },

  jobs: {
    sweep: { name: 'Clear out' }, hold: { name: 'Block the way' }, hunt: { name: 'Heavy targets' }, support: { name: 'Support' },
  },
  calledTurrets: { gun: { name: 'Gatling turret' }, rocket: { name: 'Rocket turret' } },
  strikes: {
    strafe: { name: 'Strafing run', desc: 'Fighters fire along the direction of your throw. They do little damage to heavy armor.' },
    cluster: { name: 'Cluster bombs', desc: 'Bursts in the air and scatters small bombs over a wide area. They do not pierce heavy armor.' },
    barrage: { name: 'Barrage', desc: 'Devastates a very wide area. It is less effective against large enemies.' },
    napalm: { name: 'Napalm', desc: 'Burns a wide area for a while. Fast enemies get through the flames.' },
    sentry: { name: 'Turret drop', desc: 'Turrets attack enemies in range until they are out of ammo. They break easily once surrounded.' },
    airstrike: { name: 'Bombers', desc: 'Drops large bombs along the direction of your throw. Strong against large enemies, over a narrow area.' },
    railgun: { name: 'Railgun', desc: 'Aims at the largest enemy by itself and fires several shots.' },
    sunlance: { name: 'Sunlance', desc: 'A powerful beam follows large enemies. It has a long cooldown.' },
    quake: { name: 'Quake', desc: 'Breaks nothing and kills nobody: everything in the circle is thrown down and slow to rise. Your own side is unharmed.' },
    emp: { name: 'EMP', desc: 'Slows the enemies in range and lowers their armor by one level. It does almost no damage.' },
    resupply: { name: 'Supply station', desc: 'Raises a shield and repairs allies. In range, your main gun reloads faster and does more damage.' },
    squad: { name: 'Mech squad', desc: 'Light and heavy mechs join and fight beside you. They stay until destroyed. Up to 3 called squads stay with you at once.' },
    wing: { name: 'Flying escort', desc: 'A flight of drones follows you for a while and shoots nearby enemies in their weak spots, from behind if need be.' },
    armada: { name: 'Fleet barrage', desc: 'The Ark, its planes and the two Lighthouses that came with it strike until nothing moves. Thrown once.' },
    mechdrop: { name: 'Mech drop', desc: 'You can call it as soon as your mech is destroyed. It uses one of your spare mechs.' },
  },
  /** What a level of a strike's upgrade adds, by the trait it changes (STRIKE_GROWTH): (its `step`, the level it goes up from). */
  growth: {
    wait: (step: string) => `Cooldown ${step}`, area: (step: string) => `Area ${step}`, bombers: (_: undefined, level: number) => ['3 abreast', '1 more behind', '2 more behind'][level], life: (step: string) => `Duration ${step}`, pour: (step: string) => `Duration ${step} s`, power: (step: string) => `Power ${step}`, turrets: (guns: readonly ('gun' | 'rocket')[], level: number) => ({ gun: 'One more gatling turret', rocket: 'One more rocket turret' })[guns[level]],
    radius: (step: string) => `Radius ${step}`, stay: ([radius, hull, life]: readonly string[]) => `Radius ${radius}, shield ${hull}, stays ${life} s`, squad: ([light, gun, heavy]: readonly string[]) => `Light mechs ${light}, gun mechs ${gun}, heavy mechs ${heavy}`, craft: ([craft, life]: readonly string[]) => `Drones ${craft}, stay ${life} s`,
  },

  structures: {
    refuge: { name: 'Shelter' }, generator: { name: 'Power complex' }, turbine: { name: 'Generator set' }, transformer: { name: 'Transformers' }, train: { name: 'Train' }, clinic: { name: 'Newfield Station' }, truck: { name: 'Carrier' },
  },
  townGun: { name: 'gun' }, turret: { name: 'wall gun' },
  defence: {
    lines: [
      { name: 'First line', gates: [{ name: 'River floodgate' }, { name: 'Rock floodgate' }] },
      { name: 'Second line', gates: [{ name: 'Narrows floodgate' }] },
      { name: 'Last line', gates: [{ name: 'Last floodgate' }] },
    ],
    core: { name: 'Guide tower' },
    turrets: { gun: { name: 'Line turret' }, rocket: { name: 'Line rocket turret' }, heavy: { name: 'Heavy rocket turret' }, siege: { name: 'Fortress cannon' } },
  },
  breach: {
    lines: [
      { name: 'Outer wall', short: 'Outer', gates: [{ name: 'Left gate' }, { name: 'Center gate' }, { name: 'Right gate' }] },
      { name: 'Middle wall', short: 'Middle', gates: [{ name: 'Left gate' }, { name: 'Right gate' }] },
      { name: 'Inner wall', short: 'Inner', gates: [{ name: 'Last gate' }] },
    ],
    sizes: { small: { label: 'Small nest' }, medium: { label: 'Medium nest' } },
  },
  bases: {
    small: { label: 'Small base' }, medium: { label: 'Medium base' }, large: { label: 'Large base' },
    brood: { label: 'Small nesting' }, plated: { label: 'Large nesting' }, // beside the convoy's road
  },
  /** Where the swarm has shut the convoy's road (CONVOY.blocks). */
  convoyBlocks: [{ name: 'Village edge' }, { name: 'Bridgehead' }, { name: 'Far bank' }, { name: 'Stalled column' }, { name: 'Last rise' }],

  /** A base on the map, by its size and where it lies (0..3: north, south, east, west). */
  baseName(label: string, side: number) { return label.replace(' ', ` ${['north', 'south', 'east', 'west'][side]} `); },

  /** brief: the rules of a mode, by which one picks it. A night of the story has its goals instead (orders.ts). */
  missions: {
    1: { title: 'First night · The wall' },
    2: { title: 'Second night · What to protect' },
    3: { title: 'Fourth night · Nests' },
    4: { title: 'Third night · The dam' },
    5: { title: 'Fifth night · Convoy' },
    6: { title: 'Sixth night · Breakthrough' },
    7: { title: 'Final night · Ashen dawn' },
    epilogue: { title: 'The eighth night · First light', brief: 'The morning after the last night: what is left of the swarm at Reedwater, and a ship to take you off when you are done.' },
    skirmish: { title: 'Free play · Endless night', brief: 'Hold out until you run out of spare mechs.' },
    defence: { title: 'Hold the lines', brief: 'Protect the guide tower until dawn. If a floodgate falls, fall back to the next line.' },
    breach: { title: 'Break the walls', brief: 'Break the shield over a gate, then destroy the two furnaces inside to open it. One gate per wall is enough. Fewer enemies come once the nests in front of it are gone. The large base lies behind the third wall.' },
  },
  difficulty: { story: { label: 'Easy' }, normal: { label: 'Normal' }, hard: { label: 'Hard' } },
  positions: { outpost: { name: 'Outpost' }, quarryWest: { name: 'West quarry' }, quarryEast: { name: 'East quarry' } },
  sides: {
    outpost: { name: 'Power up the outpost', reward: { name: 'Outpost guns online' } },
    quarryWest: { name: 'Start up the west quarry', reward: { name: 'West quarry mechs and guns online' } },
    quarryEast: { name: 'Start up the east quarry', reward: { name: 'East quarry mechs and guns online' } },
    survivors: { name: 'Restart the mechs', reward: { name: '14 mechs join', some: 'Mechs joining: {n}', none: 'Spare mech secured' } },
    beacon: { name: 'Fix the air beacon', reward: { name: 'Free barrage', none: 'Strikes ready sooner' } },
    cache: { name: 'Recover the data', reward: { name: 'Parts +40' } },
  },
  salvage: {
    night: 'Survival bonus', kills: 'Enemies killed', caches: 'Supply caches', sides: 'Side jobs', bases: 'Enemy bases destroyed', giant: 'Massif defeated',
  },

  /** The maps of the nights; those of free play are named by what stands on them. */
  maps: {
    nights: {
      1: { name: 'Fort Reedwater' }, 2: { name: 'Newfield Station' }, 3: { name: 'Red Canyon' }, 5: { name: 'The road to Reedwater' }, 7: { name: 'Fort Reedwater' },
    },
    defence: { name: 'Dam Valley' },
    complex: { name: 'Power complex' }, // the other place of the second night
    breach: { name: 'The old open pit' },
  },
  biomes: {
    ashplain: 'Ash plain', township: 'Township', badlands: 'Badlands', farmland: 'Farmland', industrial: 'Industrial zone', metro: 'Metropolis', frost: 'Snowfield', hive: 'Swarm hive',
  },
  /** The choices of free play: {option: {value: word}}; the ground is one of biomes. */
  skirmish: {
    random: 'Random',
    settlement: { village: 'Village', farmstead: 'Farm', town: 'Town', city: 'City', industrial: 'Factories', outpost: 'Outpost', mining: 'Mine', ruins: 'Ruins' },
    size: { small: 'Small', medium: 'Normal', large: 'Large' },
    weather: { clear: 'Clear', ash: 'Ashfall', rain: 'Rain', snow: 'Snow', fog: 'Fog', storm: 'Storm' },
    time: { dusk: 'Dusk', night: 'Midnight', predawn: 'Before dawn' },
  },
  /**
   * Place names: a root and an ending by kind of place. Every language has as many of each, so that a seed gives the same map in all.
   */
  places: {
    roots: ['Reed', 'Pine', 'Willow', 'Silver', 'Stone', 'Ash', 'Windy', 'Moon', 'Dusk', 'Black', 'Red', 'White', 'New', 'Old', 'Brook', 'Sand', 'Iron', 'Cloud',
      'Mist', 'Star', 'Elm', 'Oak', 'Chestnut', 'Charcoal', 'Frost', 'Marsh', 'Rapid', 'Steel', 'Clay', 'Quiet', 'Magpie', 'Eagle', 'Heron', 'Apricot',
      'Pear', 'Bell', 'Blue', 'Gray', 'Lantern', 'Alder', 'Ashwood', 'Rolling', 'Azalea', 'Silvergrass', 'Birch', 'Tide', 'Ink', 'Bear'],
    /** What land of a biome is called. */
    regions: {
      ashplain: ['Plain', 'Flats', 'Wastes'],
      township: ['Basin', 'Vale', 'Country'],
      badlands: ['Canyon', 'Gorge', 'Badlands'],
      farmland: ['Fields', 'Downs', 'Lowlands'],
      industrial: ['Industrial District', 'Works', 'Mining District'],
      metro: ['City', 'Uptown', 'Center'],
      frost: ['Snowfield', 'Highlands', 'Icefield'],
      hive: ['Hive', 'Warren', 'Pit'],
    },
    join: (root: string, ending: string) => `${root} ${ending}`,
  },
};
