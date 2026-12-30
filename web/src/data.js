// 새벽 등불지기: 놀이 자료(등불지기·무기·장신구·진화·적·판·부탁·영구 강화). 길이는 점, 시간은 초.
export const MAX_WEAPONS = 6, MAX_PASSIVES = 6, WEAPON_MAX_LEVEL = 6, PASSIVE_MAX_LEVEL = 5;

// 장신구: 레벨마다 효과가 쌓인다
export const PASSIVES = {
  wick: { name: '긴 심지', desc: '무기를 7% 더 자주 쓴다', stat: 'cooldown', per: -0.07 },
  brass: { name: '놋쇠 테', desc: '공격 범위 +10%', stat: 'area', per: 0.10 },
  bellows: { name: '풀무', desc: '피해 +10%', stat: 'might', per: 0.10 },
  thread: { name: '실타래', desc: '지속 시간 +12%', stat: 'duration', per: 0.12 },
  honey: { name: '꿀단지', desc: '별가루를 25% 멀리서 끌어온다', stat: 'magnet', per: 0.25 },
  bangle: { name: '무쇠 팔찌', desc: '받는 피해 -1', stat: 'armor', per: 1 },
  sandals: { name: '짚신', desc: '걸음 +7%, 내달리기 쉬는 시간 -8%', stat: 'speed', per: 0.07 },
  brush: { name: '먹붓', desc: '한 번에 나가는 수 +1 (두 단계까지)', stat: 'amount', per: 1, max: 2 },
  ricecake: { name: '쑥떡', desc: '최대 체력 +15%, 1초에 0.3 회복', stat: 'maxHp', per: 0.15 },
  pouch: { name: '바람주머니', desc: '날아가는 빠르기 +12%', stat: 'projSpeed', per: 0.12 },
};

// 갈래: 같은 갈래 무기를 둘, 셋 모으면 힘이 붙는다
export const KINDS = {
  fire: { name: '불', color: '#ff9a4a', two: '맞은 적이 3초 동안 탄다', three: '타던 적이 쓰러지면 터진다' },
  wind: { name: '바람', color: '#8fe3a0', two: '맞은 적이 잠깐 느려진다', three: '내달리기를 이어서 두 번 쓴다' },
  light: { name: '빛', color: '#9fc4ff', two: '맞은 적은 다음에 20% 더 다친다', three: '재주가 40% 빨리 모인다' },
};

// 무기. fire 는 쓰는 방식(logic.js 의 FIRE), base 는 1단계 값, up 은 단계마다 더하는 값
export const WEAPONS = {
  lamp: { name: '등불 구슬', tag: 'fire', fire: 'bolt', shot: 'orb', desc: '가장 가까운 적에게 빛 구슬을 쏜다', base: { dmg: 12, cd: 0.75, amount: 1, speed: 165, pierce: 1, size: 4, life: 1.1 }, up: [{ amount: 1 }, { dmg: 5 }, { cd: -0.1 }, { amount: 1 }, { pierce: 1, dmg: 5 }], evo: { passive: 'wick', into: 'halo' } },
  halo: { name: '해무리 구슬', tag: 'fire', evolved: true, fire: 'bolt', shot: 'sun', desc: '꿰뚫는 햇무리 구슬을 쉴 새 없이 쏜다', base: { dmg: 24, cd: 0.26, amount: 2, speed: 205, pierce: 5, size: 5, life: 1.2 }, up: [] },
  pine: { name: '솔잎 부채', tag: 'wind', fire: 'fan', shot: 'needle', desc: '가까운 적 쪽으로 솔잎을 부채꼴로 뿌린다', base: { dmg: 8, cd: 1.25, amount: 3, speed: 170, pierce: 1, size: 3.5, life: 0.55, spread: 0.55 }, up: [{ amount: 1 }, { dmg: 4 }, { amount: 1, spread: 0.12 }, { cd: -0.15 }, { pierce: 1, dmg: 4 }], evo: { passive: 'pouch', into: 'gale' } },
  gale: { name: '솔바람 폭풍', tag: 'wind', evolved: true, fire: 'fan', shot: 'gust', desc: '사방으로 솔바람을 몰아친다', base: { dmg: 19, cd: 0.65, amount: 12, speed: 180, pierce: 4, size: 4, life: 0.65, spread: 6.28 }, up: [] },
  bell: { name: '새벽 종', tag: 'light', fire: 'pulse', desc: '종소리로 둘레의 적을 밀친다', base: { dmg: 12, cd: 2.1, radius: 40, knock: 90 }, up: [{ radius: 6 }, { dmg: 6 }, { cd: -0.25 }, { radius: 7 }, { dmg: 9, knock: 30 }], evo: { passive: 'brass', into: 'greatbell' } },
  greatbell: { name: '큰 새벽종', tag: 'light', evolved: true, fire: 'pulse', desc: '넓게 울려 맞은 적을 잠깐 멈춘다', base: { dmg: 32, cd: 1.15, radius: 78, knock: 130, stun: 0.6 }, up: [] },
  kite: { name: '종이연', tag: 'wind', fire: 'orbit', shot: 'kite', desc: '종이연이 둘레를 돌며 적을 친다', base: { dmg: 16, cd: 2.8, amount: 3, radius: 34, size: 8, spin: 3.1, dur: 3.0 }, up: [{ amount: 1 }, { dmg: 4 }, { dur: 0.7, radius: 4 }, { amount: 1 }, { dmg: 5, spin: 0.6 }], evo: { passive: 'thread', into: 'dragonkite' } },
  dragonkite: { name: '용꼬리 연', tag: 'wind', evolved: true, fire: 'orbit', shot: 'dragon', desc: '내려앉지 않는 용꼬리 연 다섯', base: { dmg: 21, cd: 0.1, amount: 5, radius: 46, size: 10, spin: 3.8, dur: 99 }, up: [] },
  ember: { name: '숯불 단지', tag: 'fire', fire: 'lob', desc: '단지를 던져 바닥에 불을 남긴다. 갈대에 불이 붙는다', base: { dmg: 7, cd: 2.8, amount: 1, radius: 19, dur: 2.6, tick: 0.35 }, up: [{ amount: 1 }, { radius: 4 }, { dmg: 3 }, { dur: 0.8 }, { amount: 1, dmg: 3 }], evo: { passive: 'bellows', into: 'goblinfire' } },
  goblinfire: { name: '도깨비 화로', tag: 'fire', evolved: true, fire: 'lob', desc: '푸른 불자리가 커지며 나를 따라온다', base: { dmg: 14, cd: 2.0, amount: 3, radius: 30, dur: 4, tick: 0.25, follow: 1 }, up: [] },
  firefly: { name: '반딧불', tag: 'light', fire: 'seek', shot: 'fly', desc: '반딧불이 적을 쫓아가 부딪친다', base: { dmg: 11, cd: 1.6, amount: 2, speed: 105, pierce: 1, size: 3.5, life: 2.6, turn: 6 }, up: [{ amount: 1 }, { dmg: 5 }, { cd: -0.2 }, { amount: 1 }, { dmg: 6, pierce: 1 }], evo: { passive: 'honey', into: 'galaxy' } },
  galaxy: { name: '반딧불 은하', tag: 'light', evolved: true, fire: 'seek', shot: 'fly', desc: '반딧불 떼가 끝없이 적을 쫓는다', base: { dmg: 20, cd: 0.5, amount: 4, speed: 130, pierce: 3, size: 4, life: 3, turn: 9 }, up: [] },
  poker: { name: '부지깽이', tag: 'fire', fire: 'sweep', desc: '가까운 적을 크게 후려친다', base: { dmg: 17, cd: 1.3, amount: 1, length: 34, arc: 1.5 }, up: [{ amount: 1 }, { dmg: 8 }, { length: 6 }, { cd: -0.15 }, { dmg: 10, arc: 0.4 }], evo: { passive: 'bangle', into: 'fireporker' } },
  fireporker: { name: '불부지깽이', tag: 'fire', evolved: true, fire: 'sweep', desc: '휘두를 때마다 체력을 조금 되찾는다', base: { dmg: 40, cd: 0.8, amount: 2, length: 52, arc: 2.3, lifesteal: 1 }, up: [] },
  charm: { name: '번개 부적', tag: 'light', fire: 'strike', desc: '눈앞의 적에게 벼락을 떨어뜨린다', base: { dmg: 19, cd: 2.3, amount: 2, radius: 13 }, up: [{ amount: 1 }, { dmg: 8 }, { radius: 5 }, { amount: 1 }, { cd: -0.3, dmg: 8 }], evo: { passive: 'brush', into: 'thunder' } },
  thunder: { name: '천둥 부적', tag: 'light', evolved: true, fire: 'strike', desc: '벼락이 연달아 떨어져 넓게 퍼진다', base: { dmg: 42, cd: 0.95, amount: 5, radius: 26 }, up: [] },
  salt: { name: '소금 바람', tag: 'wind', fire: 'ring', shot: 'salt', desc: '여덟 갈래로 소금을 흩뿌린다', base: { dmg: 7, cd: 1.7, amount: 8, speed: 120, pierce: 2, size: 3.5, life: 0.7 }, up: [{ amount: 2 }, { dmg: 3 }, { amount: 2 }, { cd: -0.25 }, { dmg: 4, pierce: 1 }], evo: { passive: 'sandals', into: 'saltstorm' } },
  saltstorm: { name: '소금 회오리', tag: 'wind', evolved: true, fire: 'trail', shot: 'salt', desc: '걸어간 자리에 소금이 남아 적을 녹인다', base: { dmg: 11, cd: 0.16, amount: 1, radius: 13, dur: 2.6, tick: 0.3 }, up: [] },
};
export const BASE_WEAPON_IDS = Object.keys(WEAPONS).filter((id) => !WEAPONS[id].evolved);

// 등불지기. art 는 그림 번호, skill 은 물리친 만큼 차오르는 재주
export const CHARACTERS = [
  { id: 'sodam', name: '소담', title: '등잔지기 아이', art: 0, weapon: 'lamp', color: '#f6c453', bonus: { maxHp: 0.2 }, bonusText: '최대 체력 +20%', cost: 0, skill: { id: 'flash', name: '큰 불빛', desc: '둘레를 환하게 태우고 가까운 석등을 켠다', need: 34 } },
  { id: 'haesol', name: '해솔', title: '솔숲 목수', art: 1, weapon: 'pine', color: '#7fc97f', bonus: { speed: 0.12 }, bonusText: '걸음 +12%', cost: 0, skill: { id: 'twister', name: '솔바람 회오리', desc: '회오리 셋이 적을 휩쓸고 다닌다', need: 34 } },
  { id: 'mir', name: '미르', title: '종탑 종지기', art: 2, weapon: 'bell', color: '#8fb3ff', bonus: { area: 0.15 }, bonusText: '공격 범위 +15%', cost: 0, skill: { id: 'toll', name: '큰 종소리', desc: '눈앞의 적을 모두 멈추고 탄을 지운다', need: 38 } },
  { id: 'darae', name: '다래', title: '연 날리는 소녀', art: 3, weapon: 'kite', color: '#ff8fb1', bonus: { magnet: 0.5, duration: 0.2, maxHp: 0.2 }, bonusText: '끌어당김 +50%, 지속·체력 +20%', cost: 120, skill: { id: 'ride', name: '연 타기', desc: '연을 타고 물과 숲을 넘고, 내릴 때 돌풍이 분다', need: 34 } },
  { id: 'dol', name: '돌쇠', title: '숯가마 일꾼', art: 4, weapon: 'poker', color: '#d08a5a', bonus: { armor: 1, might: 0.1 }, bonusText: '받는 피해 -1, 피해 +10%', cost: 250, skill: { id: 'kiln', name: '숯가마', desc: '가마를 놓아 불길이 여섯 번 터진다', need: 38 } },
];

// 적. go: 다니는 법(walk 걷기, swim 물도 건넘, fly 모두 넘음). tip 은 처음 만났을 때 알려 주는 말
export const FOES = {
  soot: { name: '그을음 방울', r: 5, hp: 6, sp: 27, dmg: 7, xp: 1, tip: '느리지만 끝없이 온다. 무리를 끌고 돌며 물리친다' },
  mouse: { name: '검댕 들쥐', r: 4, hp: 4, sp: 58, dmg: 5, xp: 1, tip: '떼로 빠르게 달린다. 옆으로 비키거나 다리에서 맞는다' },
  leafbat: { name: '박쥐잎', r: 5, hp: 5, sp: 46, dmg: 6, xp: 1, go: 'fly', tip: '물과 숲을 넘어온다' },
  bigmoss: { name: '이끼 방울', r: 9, hp: 34, sp: 21, dmg: 10, xp: 3, tip: '물리치면 셋으로 갈라진다. 자리를 두고 친다' },
  moss: { name: '작은 이끼', r: 5, hp: 8, sp: 38, dmg: 6, xp: 1 },
  scare: { name: '허수 그림자', r: 6, hp: 30, sp: 22, dmg: 14, xp: 4, tip: '서 있다가 덮친다. 웅크리면 옆으로 내달린다' },
  coal: { name: '성난 숯불', r: 5, hp: 16, sp: 45, dmg: 20, xp: 3, tip: '곁에 오면 부풀어 터진다. 터지는 불은 다른 적도 태운다' },
  mistgob: { name: '안개 도깨비', r: 5.5, hp: 18, sp: 30, dmg: 9, xp: 2, tip: '사라졌다가 가까운 곳에 나타난다. 둥근 안개가 그 자리다' },
  frog: { name: '개굴 그림자', r: 5.5, hp: 14, sp: 100, dmg: 8, xp: 2, go: 'swim', tip: '뛰어서 물을 건넌다. 앉아 있을 때 친다' },
  snake: { name: '물뱀', r: 5, hp: 16, sp: 32, dmg: 9, xp: 3, go: 'swim', tip: '물에서 빠르다. 뱉은 웅덩이를 밟으면 느려진다' },
  snuff: { name: '꺼진 초롱', r: 5.5, hp: 26, sp: 33, dmg: 8, xp: 4, tip: '켜 둔 석등을 끄러 간다. 물리치면 석등이 다시 밝아진다' },
  eyebud: { name: '초롱눈', r: 5.5, hp: 20, sp: 26, dmg: 9, xp: 3, tip: '멀리서 세 갈래로 쏜다. 나무와 바위 뒤에 숨으면 막힌다' },
  moth: { name: '재나방', r: 5, hp: 14, sp: 52, dmg: 9, xp: 3, go: 'fly', tip: '맴돌다 곧게 내리꽂는다. 붉은 줄에서 비켜선다' },
  haetae: { name: '돌 해태 그림자', r: 7, hp: 62, sp: 19, dmg: 18, xp: 7, tip: '앞은 돌이라 잘 안 다친다. 나무나 바위에 들이받게 하면 쓰러져 두 배로 다친다' },
  shaman: { name: '먹 무당', r: 6, hp: 40, sp: 24, dmg: 8, xp: 7, tip: '둘레의 적을 고치고 새로 부른다. 먼저 물리친다' },
  roller: { name: '가시 굴림이', r: 5.5, hp: 30, sp: 88, dmg: 13, xp: 4, tip: '곧게 굴러 벽에 튕긴다. 멈춰 설 때 친다' },
  elite: { name: '큰 그을음', r: 12, hp: 330, sp: 24, dmg: 16, xp: 14, big: 1, tip: '뛰어올라 땅을 울린다. 물리치면 복주머니를 떨어뜨린다' },
  elite1: { name: '붉은 큰 그을음', r: 12, hp: 330, sp: 27, dmg: 17, xp: 14, big: 1, tip: '세 번 이어서 들이받는다' },
  elite2: { name: '푸른 큰 그을음', r: 12, hp: 330, sp: 22, dmg: 15, xp: 14, big: 1, tip: '사방으로 쏘고 웅덩이를 뱉는다' },
  crow: { name: '밤까마귀 대장', r: 15, hp: 9500, sp: 40, dmg: 18, xp: 60, boss: 1, go: 'fly', tip: '내리꽂은 뒤 땅에 박히면 두 배로 다친다' },
  serpent: { name: '늪 이무기', r: 12, hp: 20000, sp: 62, dmg: 20, xp: 80, boss: 1, go: 'fly', tip: '몸통은 단단하다. 입을 벌렸을 때 머리를 친다' },
  gloom: { name: '그믐 주인', r: 16, hp: 32000, sp: 26, dmg: 22, xp: 100, boss: 1, go: 'fly', tip: '장막을 두르면 석등을 켜서 걷는다' },
};

// 판. waves: [시작초, {적: 무게}, 1초에 나오는 수]. rush: [초, 모양, 적, 수]. rage: 적의 피해가 두 배가 되는 데 걸리는 초
export const STAGES = [
  { id: 'reeds', name: '갈대 들판', desc: '마을 앞 갈대밭. 갈대에 불을 붙일 수 있다', duration: 300, hpMul: 1, rage: 330, boss: 'crow', bossAt: 228,
    waves: [[0, { soot: 1 }, 1.1], [22, { soot: 4, mouse: 1 }, 1.7], [50, { soot: 3, mouse: 1, leafbat: 1 }, 2.2], [85, { soot: 3, leafbat: 2, scare: 1 }, 2.6], [125, { soot: 3, mouse: 2, bigmoss: 1, scare: 1 }, 2.9], [170, { soot: 2, leafbat: 2, bigmoss: 1, coal: 2 }, 3.3], [230, { soot: 3, mouse: 1, leafbat: 1 }, 1.9]],
    rush: [[34, 'pack', 'mouse', 8], [70, 'big', 'elite', 1], [105, 'ring', 'soot', 26], [140, 'big', 'elite1', 1], [160, 'pack', 'mouse', 14], [195, 'big', 'elite', 1], [210, 'line', 'leafbat', 18]] },
  { id: 'marsh', name: '안개 저수지', desc: '다리에서 적을 막고 두꺼비 석상으로 물결을 부른다', duration: 360, hpMul: 1.3, rage: 600, boss: 'serpent', bossAt: 282, requires: 'reeds',
    waves: [[0, { soot: 3, frog: 1 }, 1.6], [30, { soot: 2, frog: 2, mistgob: 1 }, 2.2], [75, { frog: 2, mistgob: 2, snuff: 1 }, 2.5], [120, { frog: 2, snake: 1, eyebud: 1, soot: 2 }, 2.8], [175, { mistgob: 2, snuff: 1, roller: 1, snake: 1, soot: 2 }, 3.1], [230, { eyebud: 1, roller: 2, frog: 2, mistgob: 2, coal: 1 }, 3.4], [284, { frog: 2, soot: 2 }, 1.7]],
    rush: [[45, 'pack', 'frog', 8], [90, 'big', 'elite2', 1], [112, 'ring', 'soot', 30], [150, 'big', 'elite', 1], [168, 'line', 'frog', 16], [205, 'big', 'elite1', 1], [222, 'pack', 'roller', 6], [255, 'big', 'elite2', 1], [268, 'ring', 'mistgob', 16]] },
  { id: 'belfry', name: '잠든 종탑', desc: '종을 울리면 모두 멈춘다. 그믐 주인이 석등을 끈다', duration: 420, hpMul: 1.65, rage: 700, boss: 'gloom', bossAt: 336, requires: 'marsh',
    waves: [[0, { soot: 2, moth: 1 }, 1.9], [35, { soot: 2, moth: 2, coal: 1 }, 2.4], [80, { mistgob: 2, moth: 1, haetae: 1, soot: 1 }, 2.6], [130, { haetae: 1, eyebud: 1, coal: 2, soot: 2 }, 2.9], [185, { shaman: 1, moth: 2, snuff: 1, mouse: 3 }, 3.2], [240, { haetae: 1, shaman: 1, roller: 2, eyebud: 1, soot: 2 }, 3.4], [290, { coal: 2, haetae: 1, mistgob: 2, moth: 2, scare: 1 }, 3.7], [338, { soot: 2, moth: 1, coal: 1 }, 1.8]],
    rush: [[50, 'pack', 'mouse', 14], [95, 'big', 'elite', 1], [118, 'line', 'moth', 14], [150, 'big', 'elite1', 1], [172, 'ring', 'soot', 34], [210, 'big', 'elite2', 1], [232, 'pack', 'roller', 8], [265, 'big', 'elite1', 1], [280, 'ring', 'coal', 14], [312, 'big', 'elite', 2]] },
];

// 깊은 밤: 판을 깬 뒤 한 단계씩 연다. 앞 단계의 규칙이 모두 겹친다
export const DEPTHS = [
  { name: '보통 밤', desc: '' }, { name: '깊은 밤 1', desc: '적 체력이 30% 는다' }, { name: '깊은 밤 2', desc: '큰 그을음이 둘씩 온다' }, { name: '깊은 밤 3', desc: '적이 15% 빠르고 탄도 빠르다' }, { name: '깊은 밤 4', desc: '석등이 두 배 빨리 꺼진다' }, { name: '깊은 밤 5', desc: '적이 많아지고 우두머리가 쉬지 않는다' },
];
// 오늘의 밤에만 붙는 규칙
export const TWISTS = { thin: { name: '바람 부는 밤', desc: '바람 갈래 무기의 피해 +40%' }, dry: { name: '메마른 밤', desc: '불 갈래 무기의 피해 +40%' }, clear: { name: '별 맑은 밤', desc: '빛 갈래 무기의 피해 +40%' }, swarm: { name: '떼가 몰리는 밤', desc: '적이 40% 늘고 별가루도 는다' }, giant: { name: '큰 그을음의 밤', desc: '큰 그을음이 두 배로 온다' } };

// 부탁: 판 중간에 하나씩 온다. 이루면 별가루와 엽전을 받는다
export const QUESTS = {
  kill: { text: (n) => `적 ${n}마리 물리치기`, n: (t) => 25 + Math.round(t / 6), time: 32 },
  lamp: { text: (n) => `석등 ${n}개 켜기`, n: () => 1, time: 34 },
  gems: { text: (n) => `별가루 ${n}개 줍기`, n: (t) => 22 + Math.round(t / 9), time: 28 },
  dash: { text: (n) => `내달려 적 ${n}마리 지나가기`, n: () => 8, time: 34 },
  safe: { text: (n) => `${n}초 동안 다치지 않기`, n: () => 22, time: 40 },
  skill: { text: () => '재주 쓰기', n: () => 1, time: 40 },
};

// 영구 강화(엽전으로 산다). 레벨마다 per 를 더한다
export const META_UPGRADES = [
  { id: 'might', name: '단단한 손', desc: '피해 +5%', per: 0.05, max: 5, cost: 30, icon: 'bellows' },
  { id: 'maxHp', name: '든든한 밥', desc: '최대 체력 +10%', per: 0.10, max: 5, cost: 30, icon: 'rice' },
  { id: 'armor', name: '누빈 옷', desc: '받는 피해 -1', per: 1, max: 3, cost: 60, icon: 'bangle' },
  { id: 'speed', name: '가벼운 발', desc: '걸음 +5%', per: 0.05, max: 3, cost: 40, icon: 'sandals' },
  { id: 'magnet', name: '자석 돌', desc: '끌어당김 +15%', per: 0.15, max: 3, cost: 30, icon: 'honey' },
  { id: 'growth', name: '배움', desc: '경험치 +8%', per: 0.08, max: 5, cost: 45, icon: 'brush' },
  { id: 'greed', name: '알뜰', desc: '엽전 +10%', per: 0.10, max: 5, cost: 35, icon: 'coins' },
  { id: 'cooldown', name: '손놀림', desc: '무기를 3% 더 자주 쓴다', per: -0.03, max: 3, cost: 60, icon: 'wick' },
  { id: 'revive', name: '수호 부적', desc: '쓰러지면 한 번 다시 일어난다', per: 1, max: 1, cost: 200, icon: 'charm' },
  { id: 'reroll', name: '새로 뽑기', desc: '판마다 카드 다시 뽑기 +1', per: 1, max: 3, cost: 50, icon: 'cracker' },
];
export const metaCost = (up, level) => Math.round(up.cost * (1 + level * 0.8));

// 레벨 n → n+1 에 필요한 경험치
export function xpForLevel(level) { const n = level - 1; return Math.round(6 + n * 7 + n * n * 0.35); }
