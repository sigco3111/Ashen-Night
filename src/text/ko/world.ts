// The names and descriptions of the things in config/, Korean, at the places where each thing stands in its constant (see worded()),
// and the names worldgen makes up.

export default {
  title: '잿빛 밤',

  enemies: {
    mite: { name: '진드기' }, leaper: { name: '도약충' }, beetle: { name: '갑충' }, spitter: { name: '포격충' }, bomber: { name: '자폭충' },
    charger: { name: '돌격충' }, cluster: { name: '알집충' }, flyer: { name: '날벌레' }, reaver: { name: '약탈충' }, mortar: { name: '포낭' }, brood: { name: '모체' },
    heap: { name: '길막이 더미' },
    nest: { name: '둥지' }, greatnest: { name: '큰 둥지' }, mothernest: { name: '어미 둥지' }, gland: { name: '분비샘' }, thorn: { name: '가시탑' }, furnace: { name: '화로' }, greatfurnace: { name: '큰 화로' }, mine: { name: '불씨 지뢰' }, colossus: { name: '거상' }, massif: { name: '산괴' },
  },
  allies: {
    trooper: { name: '경기갑' }, launcher: { name: '포격 기갑' }, walker: { name: '중기갑' }, tank: { name: '대장갑 전차' },
  },

  abilities: {
    dash: { name: '돌진', key: 'Shift', desc: '돌진하는 동안 피해를 입지 않으며, 소형 적을 밀쳐 냅니다.' },
    airJump: { name: '공중 분사', key: '공중에서 Space', desc: '공중에서 한 번 더 뛰어오릅니다.' },
    slam: { name: '충격 착지', key: '착지할 때', desc: '착지 시 주변 적을 밀쳐 냅니다.' },
    seeker: { name: '유도 로켓', key: '우클릭', desc: '로켓이 중장갑 적을 자동으로 추적합니다.' },
  },
  weapons: {
    gatling: { name: '개틀링', desc: '연사가 빠르고 사거리가 긴 기본 무기입니다. 중장갑은 관통하지 못합니다.' },
    scatter: { name: '산탄포', desc: '산탄을 연달아 발사합니다. 가까울수록 강하고, 거리가 멀면 피해가 크게 줄어듭니다.' },
    piercing: { name: '관통탄', desc: '일렬로 선 적을 모두 관통합니다. 대형 적에게도 효과적입니다.' },
    autocannon: { name: '기관포', desc: '한 발마다 크게 폭발하는 포탄을 연달아 발사합니다. 모여 있는 중형 적에게 강합니다.' },
  },
  upgrades: {
    armor: { name: '장갑 보강', desc: '최대 장갑 +15%' },
    cannon: { name: '포신 교체', desc: '주무기 피해 +10%' },
    uplink: { name: '궤도 통신 강화', desc: '폭격 대기시간 -6%' },
    rockets: { name: '로켓 급속 장전', desc: (now: string | number, next: string | number) => `어깨 로켓 재장전 ${next ? `${now}초 → ${next}초` : `${now}초`}` },
  },
  perks: {
    cannon: { name: '강화 포신', desc: '주무기 피해 +10%' },
    feeder: { name: '고속 급탄기', desc: '주무기 연사와 장전 속도 +12%' },
    rockets: { name: '로켓 포드 증설', desc: '로켓 +2발' },
    uplink: { name: '궤도 우선권', desc: '폭격 대기시간 -7%' },
    plating: { name: '추가 장갑판', desc: '최대 장갑 +15%, 즉시 수리' },
    squad: { name: '경기갑 증편', desc: '경기갑 6대 합류, 기갑 분대 +5대' },
    servo: { name: '구동계 강화', desc: '이동 속도 +8%, 돌진 대기시간 -20%' },
    scope: { name: '정밀 조준기', desc: '약점 피해 +35%' },
    reserve: { name: '예비 기갑', desc: '예비 기갑 +1' },
  },

  jobs: {
    sweep: { name: '소탕' }, hold: { name: '길목 차단' }, hunt: { name: '대형 격파' }, support: { name: '지원' },
  },
  calledTurrets: { gun: { name: '개틀링 포탑' }, rocket: { name: '로켓 포탑' } },
  strikes: {
    strafe: { name: '기총 소사', desc: '전투기가 던진 방향으로 사격합니다. 중장갑에는 피해가 적습니다.' },
    cluster: { name: '집속탄', desc: '공중에서 터져 작은 폭탄을 넓게 뿌립니다. 중장갑은 관통하지 못합니다.' },
    barrage: { name: '포화', desc: '매우 넓은 범위를 초토화합니다. 대형 적에게는 덜 효과적입니다.' },
    napalm: { name: '네이팜', desc: '넓은 범위를 한동안 불태웁니다. 빠른 적은 불길을 뚫고 지나갑니다.' },
    sentry: { name: '포탑 소환', desc: '탄약이 떨어질 때까지 사거리 안의 적을 공격합니다. 포위되면 쉽게 부서집니다.' },
    airstrike: { name: '폭격기', desc: '던진 방향으로 대형 폭탄을 떨어뜨립니다. 대형 적에게 강하고 범위가 좁습니다.' },
    railgun: { name: '레일포', desc: '가장 큰 적을 자동으로 조준해 연달아 발사합니다.' },
    sunlance: { name: '태양창', desc: '강력한 광선이 대형 적을 따라갑니다. 대기시간이 깁니다.' },
    quake: { name: '지진 강타', desc: '아무것도 부수지 않지만 범위 안의 적을 모두 넘어뜨려 한동안 일어나지 못하게 합니다. 아군과 기체는 다치지 않습니다.' },
    emp: { name: '전자기탄', desc: '범위 안의 적을 느리게 하고 장갑을 한 단계 낮춥니다. 피해는 거의 없습니다.' },
    resupply: { name: '보급 기지', desc: '방어막을 펼치고 아군을 수리합니다. 범위 안에서는 주무기의 재장전 속도와 피해가 증가합니다.' },
    squad: { name: '기갑 분대', desc: '경기갑과 중기갑이 합류해 함께 싸웁니다. 파괴될 때까지 남습니다. 소환한 분대는 최대 3분대까지 유지됩니다.' },
    wing: { name: '비행 엄호', desc: '무인기 편대가 잠시 따라다니며 주변 적의 약점을 공격합니다. 약점이 등에 있으면 뒤로 돌아가 쏩니다.' },
    armada: { name: '함대 포격', desc: '방주와 새로 온 등대함 두 척, 비행 편대가 적을 전부 쓸어버릴 때까지 공격합니다. 한 번만 던질 수 있습니다.' },
    mechdrop: { name: '기갑 낙하', desc: '기갑이 파괴되면 바로 호출할 수 있습니다. 예비 기갑을 한 대 사용합니다.' },
  },
  /** What a level of a strike's upgrade adds, by the trait it changes (STRIKE_GROWTH): (its `step`, the level it goes up from). */
  growth: {
    wait: (step: string) => `대기 ${step}`, area: (step: string) => `범위 ${step}`, bombers: (_: undefined, level: number) => ['나란히 3대', '뒤따르는 1대', '뒤따르는 2대'][level], life: (step: string) => `지속 ${step}`, pour: (step: string) => `지속 ${step}초`, power: (step: string) => `화력 ${step}`, turrets: (guns: readonly ('gun' | 'rocket')[], level: number) => ({ gun: '개틀링 포탑 1기 추가', rocket: '로켓 포탑 1기 추가' })[guns[level]],
    radius: (step: string) => `반경 ${step}`, stay: ([radius, hull, life]: readonly string[]) => `반경 ${radius}, 방어막 ${hull}, 지속 ${life}초`, squad: ([light, gun, heavy]: readonly string[]) => `경기갑 ${light}, 포격 기갑 ${gun}, 중기갑 ${heavy}`, craft: ([craft, life]: readonly string[]) => `무인기 ${craft}대, 지속 ${life}초`,
  },

  structures: {
    refuge: { name: '대피소' }, generator: { name: '발전 단지' }, turbine: { name: '발전기' }, transformer: { name: '변압기' }, train: { name: '열차' }, clinic: { name: '새터역' }, truck: { name: '장갑차' },
  },
  townGun: { name: '방어포' }, turret: { name: '성벽포' },
  defence: {
    lines: [
      { name: '1차 방어선', gates: [{ name: '강 수문' }, { name: '바위 수문' }] },
      { name: '2차 방어선', gates: [{ name: '여울목 수문' }] },
      { name: '최후 방어선', gates: [{ name: '마지막 수문' }] },
    ],
    core: { name: '유도탑' },
    turrets: { gun: { name: '방어선 포탑' }, rocket: { name: '방어선 로켓 포탑' }, heavy: { name: '중로켓 포탑' }, siege: { name: '요새포' } },
  },
  breach: {
    lines: [
      { name: '바깥쪽 방어벽', short: '바깥쪽', gates: [{ name: '왼쪽 관문' }, { name: '가운데 관문' }, { name: '오른쪽 관문' }] },
      { name: '중간 방어벽', short: '중간', gates: [{ name: '왼쪽 관문' }, { name: '오른쪽 관문' }] },
      { name: '안쪽 방어벽', short: '안쪽', gates: [{ name: '마지막 관문' }] },
    ],
    sizes: { small: { label: '소규모 둥지' }, medium: { label: '중규모 둥지' } },
  },
  bases: {
    small: { label: '소규모 기지' }, medium: { label: '중규모 기지' }, large: { label: '대규모 기지' },
    brood: { label: '작은 둥지터' }, plated: { label: '큰 둥지터' }, // beside the convoy's road
  },
  /** Where the swarm has shut the convoy's road (CONVOY.blocks). */
  convoyBlocks: [{ name: '마을 어귀' }, { name: '다리 앞' }, { name: '강 건너' }, { name: '멈춘 행렬' }, { name: '마지막 고개' }],

  /** A base on the map, by its size and where it lies (0..3: north, south, east, west). */
  baseName(label: string, side: number) { return `${['북쪽', '남쪽', '동쪽', '서쪽'][side]} ${label}`; },

  /** brief: the rules of a mode, by which one picks it. A night of the story has its goals instead (orders.ts). */
  missions: {
    1: { title: '첫째 밤 · 갈대목 방벽' },
    2: { title: '둘째 밤 · 지켜야 할 것' },
    3: { title: '넷째 밤 · 둥지' },
    4: { title: '셋째 밤 · 댐 방어' },
    5: { title: '다섯째 밤 · 호송' },
    6: { title: '여섯째 밤 · 돌파' },
    7: { title: '마지막 밤 · 잿빛 새벽' },
    epilogue: { title: '여덟째 밤 · 여명', brief: '마지막 밤이 지나고 해가 뜨기 전, 갈대목에 남은 무리를 정리합니다. 철수선이 오면 타고 나가면 됩니다.' },
    skirmish: { title: '자유 전투 · 끝없는 밤', brief: '예비 기갑이 바닥날 때까지 버팁니다.' },
    defence: { title: '방어선 사수', brief: '동이 틀 때까지 유도탑을 지킵니다. 수문이 뚫리면 다음 방어선으로 물러납니다.' },
    breach: { title: '방어벽 돌파', brief: '관문의 보호막을 깨고 안쪽 화로 두 개를 부수면 그 관문이 열립니다. 벽마다 관문 하나만 열면 지나갈 수 있습니다. 앞에 있는 둥지를 부수면 몰려오는 적이 줄어듭니다. 세 겹 너머가 대규모 기지입니다.' },
  },
  difficulty: { story: { label: '쉬움' }, normal: { label: '보통' }, hard: { label: '어려움' } },
  positions: { outpost: { name: '방어 기지' }, quarryWest: { name: '서쪽 채굴장' }, quarryEast: { name: '동쪽 채굴장' } },
  sides: {
    outpost: { name: '방어 기지 전원 켜기', reward: { name: '방어 기지 포탑 가동' } },
    quarryWest: { name: '서쪽 채굴장 기동', reward: { name: '서쪽 채굴장 기갑과 포탑 가동' } },
    quarryEast: { name: '동쪽 채굴장 기동', reward: { name: '동쪽 채굴장 기갑과 포탑 가동' } },
    survivors: { name: '멈춘 경기갑 재가동', reward: { name: '기갑 14대 합류', some: '기갑 {n}대 합류', none: '예비 기갑 확보' } },
    beacon: { name: '방공 표지등 복구', reward: { name: '무료 포화 지원', none: '폭격 대기시간 단축' } },
    cache: { name: '자료 회수', reward: { name: '부품 +40' } },
  },
  salvage: {
    night: '생존 보상', kills: '처치한 적', caches: '보급 상자', sides: '보조 목표', bases: '파괴한 적 기지', giant: '산괴 격파',
  },

  /** The maps of the nights; those of free play are named by what stands on them. */
  maps: {
    nights: {
      1: { name: '갈대목 요새' }, 2: { name: '새터역' }, 3: { name: '붉은 협곡' }, 5: { name: '갈대목 가는 길' }, 7: { name: '갈대목 요새' },
    },
    defence: { name: '물막이 골짜기' },
    complex: { name: '발전 단지' }, // the other place of the second night
    breach: { name: '옛 노천광산' },
  },
  biomes: {
    ashplain: '잿빛 평원', township: '소도시', badlands: '황무지 협곡', farmland: '들녘', industrial: '공업 지대', metro: '대도시', frost: '설원', hive: '벌레 소굴',
  },
  /** The choices of free play: {option: {value: word}}; the ground is one of biomes. */
  skirmish: {
    random: '무작위',
    settlement: { village: '마을', farmstead: '농장', town: '소도시', city: '도시', industrial: '공단', outpost: '전초기지', mining: '광산', ruins: '폐허' },
    size: { small: '좁게', medium: '보통', large: '넓게' },
    weather: { clear: '맑음', ash: '잿비', rain: '비', snow: '눈', fog: '안개', storm: '폭풍' },
    time: { dusk: '해 질 녘', night: '한밤', predawn: '새벽녘' },
  },
  /**
   * Place names: a root and an ending by kind of place. Every language has as many of each, so that a seed gives the same map in all.
   */
  places: {
    roots: ['갈대', '솔', '버들', '은빛', '돌', '잿', '바람', '달', '노을', '검은', '붉은', '흰', '새', '옛', '물', '모래', '쇠', '구름',
      '안개', '별', '느티', '참나무', '밤', '숯', '서리', '늪', '여울', '무쇠', '황토', '고요', '까치', '수리', '두루', '살구',
      '배나무', '방울', '푸른', '잿빛', '등불', '가람', '들메', '너울', '진달래', '억새', '자작', '갯', '먹', '곰'],
    /** What land of a biome is called. */
    regions: {
      ashplain: ['평원', '벌판', '잿벌'],
      township: ['분지', '고을', '벌'],
      badlands: ['협곡', '골짜기', '황무지'],
      farmland: ['들녘', '들판', '평야'],
      industrial: ['공업 지대', '공단', '광산 지대'],
      metro: ['시가지', '신시가지', '도심'],
      frost: ['설원', '고원', '얼음벌'],
      hive: ['소굴', '둥지터', '구덩이'],
    },
    /** One word where the root or the ending is a single syllable, else two. */
    join: (root: string, ending: string) => (ending.includes(' ') || (root.length > 1 && ending.length > 1) ? `${root} ${ending}` : root + ending),
  },
};
