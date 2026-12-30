// What one has to do, for the screens before a mission (ui/orders.ts): two or three short lines each, in the order they are done. A list, or a function of
// {place, trucks, walls, leaveFrom}: numbers come from there, never from here. Only what the story has told by then: no surprise of the night, no way it may go wrong, no weapon.
const WALLS = ({ walls }: { walls: number }) => [`방어벽 ${walls}겹 돌파`, '맨 안쪽 대규모 기지 파괴'];
const ROOF = [['두꺼운 지붕', '무너지기 전에는 폭격이 막힙니다.']];
const closed = (where: string) => [['폭격 금지', where]];
const GATES = ['수문에서 잿떼 저지', '동이 틀 때까지 유도탑 사수'];

export default {
  head: '목표',
  goals: {
    epilogue: ['여명이 밝을 때까지 무리 정리', '철수선이 오면 타고 나가기'],
    1: ['방벽에서 잿떼 저지', '동이 틀 때까지 갈대목 사수'],
    2: ({ place }: { place: string }) => (place === 'generator'
      ? ['발전 단지로 오는 잿떼 저지', '동이 틀 때까지 발전 설비 사수']
      : ['새터역으로 오는 잿떼 저지', '동이 틀 때까지 피난 열차 보호']),
    3: ['모든 둥지 파괴', '구조 신호 조사'],
    4: GATES,
    5: ({ trucks }: { trucks: number }) => ['막힌 길목 돌파', `장갑차 ${trucks}대를 관문까지 호위`],
    6: WALLS,
    7: ['갈대목으로 오는 잔당 저지', '아침에 방주가 올 때까지 버티기'],
    skirmish: ({ leaveFrom }: { leaveFrom: number }) => ['몰려오는 웨이브 저지', `${leaveFrom}번째 웨이브부터 철수 가능`],
    defence: GATES,
    breach: WALLS,
  },
  limitsHead: '제약 조건',
  /** Of a strike that cannot be called there; parts: what went into it and has come back, if anything. */
  closed: (parts: number) => (parts ? `사용 불가 (부품 ${parts} 반환)` : '사용 불가'),
  /** Over what the nights before have brought (T.screens.mods). */
  rewardsHead: '지원',
  /** How the nights before went, to pick for a night from the menu (story/results.ts): what each row is about and its options by name; one without a word here is a number (count). */
  results: {
    head: '이야기 결과', record: '내 기록', restore: '내 기록으로', nothing: '지원 없음', locked: '잠긴 선택은 스토리에서 직접 고르면 열립니다.', count: (count: number | string) => `${count}대`,
    rows: {
      place: ['목적지', { generator: '발전 단지', clinic: '새터역' }] as const,
      station: ['새터역', { held: '지킴', lost: '못 지킴' }] as const,
      gates: ['맨 앞 수문', { held: '지킴', lost: '못 지킴' }] as const,
      trucks: ['호위한 장갑차', {}] as const,
      survivors: ['총공세 생존 아군', { none: '없음', usual: '보통', many: '많음', own: '내 기록' }] as const,
      power: ['발전 단지', { held: '지킴', lost: '못 지킴' }] as const,
    },
  },
  /** What binds the player besides, as [what, its rule], only where a mission has such a rule: by its id, a list or a function as above. They have to stay as true as the simulation is (test/orders.test.mjs). */
  limits: {
    1: closed('마을, 대피소'),
    2: ({ place }: { place: string }) => closed(place === 'generator' ? '발전 설비, 작업장' : '역 안'),
    3: [['짙은 재', '시야가 제한됩니다.']],
    5: closed('호송 장갑차'),
    6: ROOF,
    breach: ROOF,
  },
};
