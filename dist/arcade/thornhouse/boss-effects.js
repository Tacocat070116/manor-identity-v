'use strict';
const ThornBossEffects = (() => {
  const tau = Math.PI * 2;
  // Flourishes sit inside the damaging shape. A common amber warning rim remains
  // legible against every floor, independent of the boss's own colors.
  const palettes = {
    brass:['#bc783d','#ffdd84'], silk:['#ae638e','#ffd4e5'], glass:['#658ba9','#e0faff'],
    water:['#4c8c9b','#bdf2ed'], fire:['#bf543f','#ffd387'], root:['#69865c','#e1ef9b'],
    iron:['#866f88','#e4cfe6'], night:['#7372b0','#e0deff'], rose:['#b55572','#ffd4ce'],
    paper:['#ae8767','#fff0c2'], electric:['#7778ac','#eaf4a8']
  };
  // Each seal is drawn at a nominal 12 × 12 world-pixel size. Open lines
  // inside it distinguish e.g. the loom from a spool and the clock from sand.
  const themes = {
    '해시계 거북':['brass','M-5 3L-2 -3L3 -4L6 1L4 4ZM0 2L2 -6M-3 2L0 2L4 0'],
    '솔기나방':['silk','M0 2Q-7 2 -5 -5L0 -1L5 -5Q7 2 0 2L0 5M-4 -2L-2 0M2 0L4 -2'],
    '금 간 종달팽이':['brass','M-5 3L-3 0Q-3 -5 0 -5Q4 -5 4 0L6 3ZM-1 4Q0 7 2 4M1 -4L-1 -1L1 0L0 2'],
    '태엽집게':['iron','M-5 -5L-1 -2L-3 1L-1 3L0 5L-5 2ZM5 -5L1 -2L3 1L1 3L0 5L5 2Z'],
    '밀랍지기':['brass','M-5 -2L0 -5L5 -2V2L0 5L-5 2ZM-3 -1L0 -3L3 -1L3 1L0 3L-3 1Z'],
    '우산해파리':['water','M-6 0Q-3 -8 2 -5Q5 -4 6 0Q3 -2 1 0Q-2 -2 -6 0ZM-3 1Q-5 4 -3 5M1 1Q3 3 1 6M4 1L5 4'],
    '가위토끼':['rose','M-4 5Q-7 2 -3 1Q0 1 -2 4ZM3 5Q0 3 2 1Q7 0 5 4ZM-3 1L5 -6L0 0L-5 -5L2 1'],
    '구슬쥐':['glass','M5 0A5 5 0 1 1 -5 0A5 5 0 1 1 5 0ZM-3 -1Q0 -5 3 -2M-3 1Q0 4 3 1'],
    '굴뚝두꺼비':['fire','M-4 5V-1H4V5ZM-5 -3H5M-1 -3Q-4 -5 -1 -6M2 -3L4 -6'],
    '종이연 까마귀':['paper','M0 -6L5 -2L1 3L-5 -2ZM0 -6L1 3M-5 -2H5M1 3Q-3 5 1 6L4 5'],
    '거울뿔 사슴':['glass','M0 4L-2 0L0 -3L2 0ZM-2 0L-5 -2L-5 -5M-5 -2L-2 -5M2 0L5 -2V-5M5 -2L2 -5'],
    '베틀거미':['silk','M-5 -4H5V4H-5ZM-2 -4V4M2 -4V4M-5 0H5M-6 2L2 -2L6 -1L-2 3Z'],
    '파이프오르간 올빼미':['brass','M-5 4V-2H-3V4ZM-1 4V-6H1V4ZM3 4V-3H5V4ZM-6 5H6'],
    '물레방아 거인':['water','M5 0A5 5 0 1 1 -5 0A5 5 0 1 1 5 0ZM0 -5V5M-5 0H5M-4 -4L4 4M-4 4L4 -4'],
    '제본사 왜가리':['paper','M-6 -4Q-3 -5 0 -2Q3 -5 6 -4V3Q3 2 0 5Q-3 2 -6 3ZM0 -2V5M2 -1L5 -2'],
    '유리 무희':['glass','M0 -6L5 -1L2 4L0 6L-3 2L-5 -1ZM0 -6L-1 0L0 6M-5 -1L-1 0L5 -1'],
    '광차 멧돼지':['iron','M-6 -2H5L3 2H-4ZM-3 4L-2 5L-1 4M2 4L3 5L4 4M-3 -2L-1 -5L2 -2'],
    '등불아귀':['brass','M-3 -2Q-5 -6 0 -6Q3 -6 2 -3M-2 -2H4L5 2L1 5L-3 2ZM1 -1V3'],
    '주판지네':['brass','M-6 -4H6V4H-6ZM-4 -2L-2 -3L0 -2L-2 0ZM1 1L3 -1L5 1L3 3ZM-5 1H0'],
    '접부채 사마귀':['root','M-1 5L-6 -2Q-2 -8 5 -4L6 -1ZM-1 4L-4 -3M-1 4L0 -5M-1 4L4 -3'],
    '천구고래':['night','M0 -6L1 -2L5 0L1 1L0 5L-1 1L-5 0L-1 -2ZM-6 4Q-3 6 6 -3'],
    '가시 대성당의 여왕':['rose','M0 0Q-7 -2 -3 -5Q0 -6 0 0Q2 -7 5 -3Q6 0 0 0Q7 3 3 5Q0 6 0 0Q-2 7 -5 3Q-6 0 0 0Z'],
    '모래시계 해룡':['brass','M-5 -5H5L1 0L5 5H-5L-1 0ZM-3 -3H3M-2 3L0 1L2 3Z'],
    '실타래 극단장':['silk','M-5 -4L4 -5L5 -3L-4 -2ZM-3 -2L-2 3M1 -3L1 2M4 -3L3 4M-3 4L1 2L4 5'],
    '검은 성채의 왕':['iron','M-5 5L-4 1V-2L-5 -3V-5H-3V-3H-1V-5H1V-3H3V-5H5V-3L4 -2V1L5 5ZM-3 2H3'],
    '가마의 불도롱뇽':['fire','M0 6Q-7 3 -4 -2L-2 0Q0 -3 -1 -6Q4 -4 4 0L5 -2Q7 4 0 6ZM0 4Q-2 2 1 0L2 3Z'],
    '씨앗 방주의 거상':['root','M0 5Q-6 2 -5 -4Q0 -4 1 0Q2 -5 6 -5Q6 0 1 2L0 6M-4 -3L1 2'],
    '월식의 옥토끼':['night','M3 -5A5.5 5.5 0 1 0 5 3Q-2 5 -2 0Q-2 -3 3 -5ZM4 -2L6 0L4 1L3 0Z'],
    '밤기차 기관룡':['iron','M-4 5V-5M4 5V-5M-5 -4H5M-5 0H5M-5 4H5M-3 3L3 -3'],
    '폭풍유리 지휘자':['electric','M1 -6L-5 1H-1L-3 6L5 -2H1ZM3 2L6 5'],
    '온실의 갑각왕':['brass','M-6 1L-4 -3L0 -5L4 -3L6 1L2 5H-2ZM0 -5L-1 -1L2 0L0 4'],
    '사슬집게 대장':['iron','M-5 2Q-6 0 -4 -2L-2 -4Q1 -5 1 -2L-2 1ZM-1 3L2 0Q5 -2 5 1L2 4Q0 6 -1 3Z'],
    '뿌리뿔 군주':['root','M0 6L0 -3M0 1L-5 -2L-5 -5M0 0L5 -3V-6M-3 -1L-2 -4M3 -2L2 -4'],
    '전정의 사마귀':['root','M-5 4Q-6 -3 0 -6L-2 0L0 2ZM1 3Q5 0 5 -4Q8 2 4 5Z'],
    '수차뱀장어':['electric','M-6 -2Q-3 -6 0 -2Q4 3 6 -1M-6 2Q-3 -2 0 2L-1 5L3 2L2 1'],
    '잿불 향로지기':['fire','M-5 0H5L3 4H-3ZM-4 5H4M-2 -1Q-4 -3 -1 -5M2 -1Q4 -3 2 -5'],
    '접목지기':['root','M-5 5L4 -5M-1 0L-5 -1L-5 -4L-2 -3ZM0 1L4 1L5 -2L2 -1Z'],
    '수로의 파수꽃':['water','M-6 1Q-4 -3 -1 0Q2 3 5 -1M-6 4Q-3 1 0 4Q2 6 6 2M0 -2Q-2 -4 1 -6Q4 -3 0 -2Z'],
    '온실의 심장':['rose','M0 5Q-7 0 -5 -4Q-2 -6 0 -3Q3 -6 5 -3Q7 0 0 5ZM-5 0H-2L-1 -2L1 2L2 0H5']
  };
  // Three ink layers of the physical object thrown, drawn or broken by each boss.
  // The long axis points in the direction of travel. The heraldic seals above
  // remain for entrances and the codex, never as a substitute for an attack.
  const implementsByName = {
    '해시계 거북':['dial','M-9 0L-4 -4L-2 -2L9 -1L12 0L8 2L-2 2L-4 4Z','M-3 -2L9 -1L0 1L-4 1Z','M-6 0L-4 -2L-2 0L-4 2Z'],
    '솔기나방':['thread','M-11 1Q-7 -5 -4 -2L-1 -2L11 -1L3 2L-4 2Q-8 6 -11 1Z','M-4 -1L8 -1L1 1L-4 1Z','M-9 2Q-7 -1 -5 0'],
    '금 간 종달팽이':['chime','M-7 -3Q-4 -7 0 -4Q2 -2 7 -3L9 3L4 4Q0 1 -3 3L-7 3Z','M-5 -3Q-2 -5 1 -2L6 -2L7 0L2 0Z','M0 -2L-1 0L2 1L1 3'],
    '태엽집게':['gear','M-9 -2L-5 -5L-1 -4L2 -1L10 -3L7 1L2 3L-2 2L-6 4L-9 2Z','M-4 -4L0 -2L2 0L8 -2L4 1L0 1Z','M-7 -1L-4 -2L-2 0L-5 2Z'],
    '밀랍지기':['wax','M-8 -2L-3 -5L4 -4L9 -1L7 3L2 5L-4 3L-8 2Z','M-7 -2L-2 -4L4 -3L7 -1L2 1L-3 0Z','M-3 0L2 1L6 -1M2 1L2 4'],
    '우산해파리':['tide','M-8 -4Q6 -8 10 -1Q3 5 -5 4Q-8 6 -11 4Q-3 1 -8 -4Z','M-5 -4Q4 -6 8 -1Q3 -2 -2 0Z','M-3 1Q1 4 4 2'],
    '가위토끼':['blade','M-9 -4Q-12 1 -7 3L-4 2L0 0L10 -5L5 -1L0 2L8 4L10 6L-2 3L-6 5L-10 4L-12 1Z','M-2 1L9 -4L3 1L-2 2ZM0 2L7 4L8 5Z','M-9 0L-7 -1L-6 1L-8 2Z'],
    '구슬쥐':['shard','M-7 -2L-3 -6L3 -6L8 -2L8 2L3 6L-4 5L-8 1Z','M-5 -2L-2 -4L2 -4L5 -2L1 0L-3 0Z','M-4 2L1 4L5 2'],
    '굴뚝두꺼비':['cinder','M-8 -2L-4 -5L0 -4L3 -6L7 -2L9 2L4 5L-1 4L-4 5L-8 2Z','M-5 -2L-2 -3L1 -2L4 -3L6 0L2 2L-2 1Z','M-4 0L0 1L-1 3M1 -2L3 0L5 0'],
    '종이연 까마귀':['paper','M-11 4L-5 0L-7 -4L4 -5L11 -2L7 3L-3 3L-4 1Z','M-6 -3L4 -4L10 -2L1 0Z','M1 0L7 2M1 0L4 -4'],
    '거울뿔 사슴':['shard','M-10 3L-5 -1L-5 -6L-2 -3L-2 -1L2 -3L5 -7L5 -3L11 -5L7 0L1 1L-5 5Z','M-8 3L-2 0L5 -3L3 -1L-4 3Z','M-4 -4L-3 -1M5 -2L8 -3'],
    '베틀거미':['thread','M-11 0L-6 -3L2 -4L9 -2L12 0L6 3L-3 4L-9 2Z','M-6 -2L2 -3L7 -2L1 1L-5 1Z','M-2 -2L-1 2M1 -2L2 1M4 -2L5 0'],
    '파이프오르간 올빼미':['chime','M-9 3L-9 0L-5 0L-5 -3L-2 -3L-2 -6L2 -6L2 -2L6 -2L6 1L9 1L9 4Z','M-7 1H-5V3H-7ZM-1 -4H1V2H-1ZM3 -1H5V3H3Z','M-2 -5H2M-6 -2H-3'],
    '물레방아 거인':['tide','M-8 -2L-5 -5L-1 -3L3 -5L6 -4L5 -1L9 1L7 4L2 3L-1 5L-6 3Z','M-6 -2L-3 -3L0 -1L4 -3L4 0L1 2Z','M-2 0L1 -1L2 1L0 2Z'],
    '제본사 왜가리':['paper','M-10 -1L-5 -5L0 -3L8 -4L10 2L1 5L-5 3L-10 3Z','M-7 -2L-5 -4L0 -2L1 3L-4 1ZM1 -2L7 -3L8 0L2 2Z','M-5 2L1 4L7 2'],
    '유리 무희':['shard','M-9 4L-5 0L-2 -5L4 -6L3 -2L11 -3L7 1L0 3L-5 5Z','M-6 3L-2 -3L2 -5L0 0ZM2 0L9 -2L5 0Z','M-3 2L1 1'],
    '광차 멧돼지':['rail','M-10 -3L-4 -4L0 -6L3 -4L9 -4L7 2L5 3L4 5L1 5L0 3L-5 3L-6 5L-9 4Z','M-8 -2L6 -3L5 0L-6 1Z','M-7 3L-6 4M2 3L3 4'],
    '등불아귀':['lantern','M-9 0Q-8 -4 -3 -3L0 -5L5 -4L8 -1L7 3L2 5L-2 3L-4 0Z','M-2 -2L1 -4L4 -3L6 -1L5 2L1 3L-2 1Z','M0 -1L1 -2L4 -1L3 1L1 2Z'],
    '주판지네':['gear','M-11 0L-7 -1L-6 -4L-3 -4L-1 -1L1 -1L2 -5L6 -4L7 -1L11 0L7 1L6 4L2 4L1 1L-2 1L-4 4L-7 3L-7 1Z','M-5 -3L-3 -3L-3 0L-5 1ZM3 -3L5 -3L5 0L3 1Z','M-1 0L1 0M8 0L10 0'],
    '접부채 사마귀':['blade','M-7 5L-10 -1L-6 -5L-1 -6L4 -6L9 -3L11 0L-4 5Z','M-6 4L-6 -4L-1 -5ZM-5 4L2 -5L6 -4Z','M-5 4L8 -2'],
    '천구고래':['orbit','M-11 2L-3 -1L0 -5L3 -2L11 -3L7 1L3 2L1 6L-2 3Z','M-7 1L0 -1L1 -3L2 0L7 -1L2 2Z','M-2 2L0 1L1 3'],
    '가시 대성당의 여왕':['petal','M-10 3L-5 0L-5 -4L0 -3L3 -6L5 -3L9 -3L7 1L3 4L-1 3L-5 5Z','M-4 -2L0 -2L3 -4L4 -1L2 2L-1 1Z','M0 0L2 -1L3 0L1 2'],
    '모래시계 해룡':['sand','M-9 -4L-7 -6L-2 -2L0 0L4 -2L9 -4L10 -2L6 5L4 5L0 2L-4 3L-8 4Z','M-6 -3L-1 0L-4 2L-6 2ZM2 1L7 -1L5 3Z','M-2 0L1 1'],
    '실타래 극단장':['thread','M-9 -5L-6 -5L-5 -3L5 1L7 -1L10 0L6 6L4 6L3 3L-6 0L-8 1L-11 0Z','M-5 -2L5 1L3 3L-6 0Z','M-3 -2L-4 0M0 -1L-1 1M3 0L1 2'],
    '검은 성채의 왕':['stone','M-8 4L-6 1L-6 -2L-8 -3L-8 -6L-5 -6L-5 -4L-2 -4L-2 -6L1 -6L1 -4L4 -4L4 -6L7 -6L7 -3L5 -2L5 1L8 4L7 5L-8 5Z','M-4 -2H3L2 1H-4ZM-5 3H5V4H-5Z','M-1 -2V0M-6 2H2'],
    '가마의 불도롱뇽':['lava','M-10 3L-5 -1L-4 -5L0 -2L5 -6L5 -2L10 -1L6 3L0 4L-5 3Z','M-6 2L-3 0L-2 -2L0 0L4 -3L3 0L6 0L2 2Z','M-3 2L0 1L3 2'],
    '씨앗 방주의 거상':['wood','M-10 -1L-6 -6L-1 -4L4 -5L9 -2L10 1L5 4L-2 5L-8 2Z','M-7 -3L-5 -4L0 -2L5 -3L7 -1L2 1L-3 1Z','M-5 -1L0 2L6 0'],
    '월식의 옥토끼':['orbit','M-9 -2Q-2 -7 7 -5Q1 -3 0 1Q3 4 10 0Q6 7 -2 5Q-7 4 -9 -2Z','M-7 -2Q-3 -5 2 -4Q-2 -1 -2 2L-5 1Z','M-1 3Q4 5 7 2'],
    '밤기차 기관룡':['rail','M-11 -2H-7V-5H-2V-3H3V-5H6V-2L10 1V3H6L5 5H1L0 3H-5L-6 5L-9 4V2H-11Z','M-6 -4H-3V-1H-6ZM0 -1H6L8 1H0Z','M-8 2H6'],
    '폭풍유리 지휘자':['spark','M-11 4L-4 0L-5 -2L1 -2L7 -6L6 -2L11 -3L4 2L0 2L1 4L-4 3Z','M-7 3L-2 0L-2 -1L2 -1L6 -3L3 0L-1 1Z','M1 2L4 1'],
    '온실의 갑각왕':['stone','M-10 1L-7 -3L-3 -3L0 -6L5 -4L9 -1L7 3L2 5L-4 3Z','M-7 0L-5 -2L-2 -2L0 -4L4 -3L6 -1L0 1Z','M-2 -2L1 0L0 3'],
    '사슬집게 대장':['chain','M-10 -1L-7 -4H-3L0 -2L4 -4L8 -3L10 -1L8 2L5 3L0 1L-4 3L-8 2Z','M-8 -1L-6 -2H-3L-1 0L-5 1ZM2 -1L5 -3L8 -1L6 1Z','M-5 0L3 -1'],
    '뿌리뿔 군주':['wood','M-10 3L-6 0L-7 -5L-4 -2L-3 0L1 -2L2 -6L4 -4L4 -2L10 -4L7 0L1 1L-4 4Z','M-7 2L-2 0L4 -2L2 0L-3 2Z','M1 -1L3 -3'],
    '전정의 사마귀':['blade','M-10 3L-7 -2L-4 -4L-4 0Q4 2 10 -5Q8 2 1 4L-5 4L-7 5Z','M-5 1Q2 3 8 -2Q4 3 -2 3Z','M-8 2L-6 1'],
    '수차뱀장어':['spark','M-11 1Q-7 -5 -2 -3L1 -1L4 -4L4 -1L10 -2L7 2L2 3L-2 0Q-5 -2 -8 2Z','M-8 0Q-5 -3 -2 -2L1 0L5 -2L4 1L1 2L-3 -1Z','M5 1L8 0'],
    '잿불 향로지기':['cinder','M-10 -3L-5 -4L-2 -2L6 -3L9 -1L6 3L1 5L-4 3L-5 0L-10 -1Z','M-4 -1L6 -2L5 0L-2 1Z','M0 2L4 1M-8 -2L-6 -2'],
    '접목지기':['wood','M-10 4L-3 -1L-4 -5L0 -3L1 -1L7 -6L10 -5L5 0L2 2L-3 2L-7 5Z','M-6 3L1 0L7 -4L4 0L0 1Z','M-1 0L-2 -3'],
    '수로의 파수꽃':['tide','M-10 1Q-7 -5 -2 -2Q1 -6 5 -4L4 -1Q8 -3 10 0Q7 4 1 4Q-5 6 -10 1Z','M-6 0Q-3 -3 0 -1Q2 -4 4 -3L2 0L-1 2Z','M-3 2Q2 3 6 1'],
    '온실의 심장':['petal','M-10 3L-6 0Q-7 -5 -3 -4L0 -2Q4 -7 7 -3Q10 0 5 3L0 5L-4 3Z','M-4 -2Q-3 -4 0 0Q3 -4 5 -2L3 1L0 3Z','M-3 1L-1 1L0 -1L1 2L4 0']
  };
  const styles = new Map();
  function style(identity) {
    if (!styles.has(identity.name)) {
      const [palette, drawing] = themes[identity.name];
      const [ink, light] = palettes[palette];
      const [motion,body,face,edge]=implementsByName[identity.name];
      styles.set(identity.name, {palette,ink,light,motion,seal:new Path2D(drawing),
        body:new Path2D(body),face:new Path2D(face),edge:new Path2D(edge)});
    }
    return styles.get(identity.name);
  }
  function stamp(c, s, x, y, size, angle=0) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(size/12,size/12);
    c.lineJoin='round'; c.lineCap='round';
    c.fillStyle=s.ink; c.fill(s.seal);
    c.lineWidth=2.6; c.strokeStyle='#392130'; c.stroke(s.seal);
    c.lineWidth=1.15; c.strokeStyle=s.light; c.stroke(s.seal); c.restore();
  }
  const outlines = new WeakMap();
  function footprint(h) {
    if (outlines.has(h)) return outlines.get(h);
    const p=new Path2D();
    if (h.shape==='lane') p.rect(h.x,h.y,h.w,h.h);
    else if (h.shape==='stroke') {
      const a=Math.atan2(h.y2-h.y,h.x2-h.x), half=h.width/2;
      p.arc(h.x2,h.y2,half,a-Math.PI/2,a+Math.PI/2);
      p.arc(h.x,h.y,half,a+Math.PI/2,a+Math.PI*1.5);
    } else if (h.shape==='ring'||h.shape==='arc') {
      const half=h.width/2, outer=h.orbit+half, inner=Math.max(.01,h.orbit-half);
      if (h.shape==='ring'||h.span>=tau) {
        p.arc(h.x,h.y,outer,0,tau); p.closePath();
        p.moveTo(h.x+inner,h.y); p.arc(h.x,h.y,inner,0,-tau,true);
      } else {
        const start=h.angle-h.span/2,end=h.angle+h.span/2;
        p.arc(h.x,h.y,outer,start,end);
        p.arc(h.x+h.orbit*Math.cos(end),h.y+h.orbit*Math.sin(end),half,end,end+Math.PI);
        p.arc(h.x,h.y,inner,end,start,true);
        p.arc(h.x+h.orbit*Math.cos(start),h.y+h.orbit*Math.sin(start),half,start+Math.PI,start+tau);
      }
    } else p.arc(h.x,h.y,h.r,0,tau);
    p.closePath(); outlines.set(h,p); return p;
  }
  function paintObject(c,s,x,y,size,heading){
    c.save();c.translate(Math.round(x),Math.round(y));c.rotate(heading);c.scale(size/20,size/20);
    c.lineJoin='bevel';c.lineCap='round';c.lineWidth=2.5;c.strokeStyle='#271f2b';
    c.stroke(s.body);c.fillStyle=s.ink;c.fill(s.body);c.fillStyle=s.light;c.fill(s.face);
    c.lineWidth=.95;c.strokeStyle='#fff4d8';c.stroke(s.edge);c.restore();
  }
  function polygon(c,vertices,color){
    c.fillStyle=color;c.beginPath();c.moveTo(vertices[0],vertices[1]);
    for(let i=2;i<vertices.length;i+=2)c.lineTo(vertices[i],vertices[i+1]);
    c.closePath();c.fill();
  }
  function seam(c,vertices,color,width){
    c.beginPath();c.moveTo(vertices[0],vertices[1]);
    for(let i=2;i<vertices.length;i+=2)c.lineTo(vertices[i],vertices[i+1]);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function ellipse(c,x,y,rx,ry,color){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill();
  }
  // Material travels out from the actual point of impact, in its own plane.
  // Stone settles under its weight, glass shears out, and embers rise against gravity.
  function impact(c,s,x,y,r,t,heading){
    c.save();c.translate(x,y);c.rotate(heading);c.scale(r,r);
    const spread=.23+.64*t,crest=Math.sin(Math.PI*t),light=s.light,ink=s.ink;
    switch(s.motion){
      case 'cinder':case 'lava':{
        const lava=s.motion==='lava';
        ellipse(c,0,.18,.72,.21,'#33232b');
        for(let i=0;i<5;i++){
          const k=(i*3)%5,px=(k-2)*.24,base=.22+.06*(k%2);
          const f=(1-Math.abs(k-2)*.19)*(.31+.64*crest);
          const bend=px*.44+(lava?.20:-.12)*t;
          polygon(c,[px-.2,base,px-.15,base-f*.43,px+bend-.1,base-f*.7,px+bend,base-f,
            px+bend+.09,base-f*.52,px+.18,base-f*.33,px+.20,base-.05,px+.06,base+.05],lava?'#a64537':'#b74935');
          polygon(c,[px-.12,base-.04,px-.09,base-f*.42,px+bend,base-f*.71,px+.04,base-f*.29,px+.13,base-.08,px,base],k%2?'#ffaf58':'#f9d382');
          if(k%2===0){const ax=px*1.35+bend*t,ay=base-f-.10-.12*t;c.fillStyle='#ffda91';c.fillRect(ax,ay,.045,.09)}
        }
        if(lava)seam(c,[-.9,.34,-.57,.23,-.22,.40,.15,.28,.43,.4,.92,.32],'#ffd595',.05);
        else for(let i=0;i<3;i++)ellipse(c,(i-1)*.31-.12*t,-.21-(i%2)*.27-.55*t,.07+t*.09,.055+t*.065,'#5d5357ac');
        break;
      }
      case 'tide':{
        for(let i=0;i<3;i++){
          const bx=(i-1)*.42,by=.20+(i%2)*.12,top=by-(.33+.45*crest)*(1-i*.13);
          c.beginPath();c.moveTo(bx-.40,by);c.quadraticCurveTo(bx-.06,by+.04,bx+.01,top+.23);
          c.quadraticCurveTo(bx+.06,top-.14,bx+.36,top);c.quadraticCurveTo(bx+.17,top+.06,bx+.22,top+.33);
          c.quadraticCurveTo(bx+.32,by,bx+.42,by+.08);c.closePath();c.fillStyle=ink;c.fill();
          c.beginPath();c.moveTo(bx-.34,by);c.quadraticCurveTo(bx-.02,by-.03,bx+.05,top+.2);c.quadraticCurveTo(bx+.13,top-.08,bx+.34,top);c.lineWidth=.06;c.strokeStyle=light;c.stroke();
        }break;
      }
      case 'wood':case 'petal':{
        for(let i=0;i<6;i++){
          const a=i*tau/6+.24,len=spread*(i%2?.78:1);
          c.save();c.rotate(a);const y=.19*crest;
          polygon(c,[.04,0,.38,-.105,len-.09,-y-.11,len,-y,len-.23,-y+.12,.33,.07],ink);
          seam(c,[.14,-.015,.45,-.04,len-.04,-y],light,.038);
          if(s.motion==='wood')polygon(c,[len*.55,-.06,len*.57,-.29,len*.73,-.1],light);
          else{c.beginPath();c.moveTo(.22,0);c.quadraticCurveTo(len*.62,-.45,len,-.10);c.quadraticCurveTo(len*.66,.17,.22,0);c.fillStyle=i%2?ink:light;c.fill();}
          c.restore();
        }break;
      }
      case 'shard':case 'paper':case 'blade':{
        const paper=s.motion==='paper',blade=s.motion==='blade';
        for(let i=0;i<(blade?3:6);i++){
          c.save();c.rotate(i*(blade?.32:tau/6)+(blade?-.38:0));const len=spread*(i%2?.82:1),b=paper?.21:blade?.085:.14;
          polygon(c,[.10,.02,len*.52,-b,len,-b*.75,len*.72,.04,len*.44,b],ink);
          polygon(c,[len*.52,-b,len,-b*.75,len*.62,-.012,.18,.02],light);
          if(paper)seam(c,[len*.54,-b,len*.62,.01,len*.44,b],'#5c4849',.027);
          if(blade)seam(c,[-.68,.18,-.16,.08,len,-b*.75],light,.035);
          c.restore();
        }break;
      }
      case 'spark':case 'thread':case 'chain':{
        const spark=s.motion==='spark',chain=s.motion==='chain';
        for(let j=-1;j<=1;j++){
          let v=[];for(let i=0;i<=8;i++){
            const xx=(i/4-1)*spread,yy=j*.29+(spark?Math.sin(i*3.9+j*2)*.22:Math.sin(i*.7+j+t*3)*.14);
            v.push(xx,yy);
            if(chain&&i%2===0){c.beginPath();c.ellipse(xx,yy,.12,.056,j*.4,0,tau);c.strokeStyle=light;c.lineWidth=.04;c.stroke()}
          }
          seam(c,v,ink,spark?.105:.07);seam(c,v,light,spark?.036:.025);
        }break;
      }
      case 'orbit':case 'chime':case 'dial':{
        for(let i=0;i<3;i++){
          const rr=Math.max(.12,spread-i*.16),a=t*.85+i*2.1;
          c.beginPath();c.ellipse(0,0,rr,s.motion==='chime'?rr*.77:rr*.49,-.44,a,a+Math.PI*1.68);
          c.strokeStyle=i%2?ink:light;c.lineWidth=i===0?.055:.028;c.stroke();
        }
        if(s.motion==='dial')seam(c,[0,0,Math.cos(t*2-1)*spread,Math.sin(t*2-1)*spread],light,.09);
        break;
      }
      case 'rail':case 'gear':case 'stone':{
        for(let i=0;i<6;i++){
          const a=i*tau/6+.24,bx=Math.cos(a)*spread*.75,by=Math.sin(a)*spread*.58;
          const h=(.13+.29*crest)*(i%2?.65:1);
          ellipse(c,bx,by+.12,.19,.06,'#29212a99');
          polygon(c,[bx-.18,by-h,bx+.03,by-h-.10,bx+.20,by-h,bx+.16,by+.08,bx-.08,by+.13,bx-.18,by+.05],ink);
          polygon(c,[bx-.18,by-h,bx+.03,by-h-.1,bx+.20,by-h,bx-.04,by-h+.08],light);
        }break;
      }
      case 'wax':case 'lantern':case 'sand':{
        for(let i=0;i<10;i++){
          const a=i*2.4,b=(.37+(i%4)*.17)*spread,px=Math.cos(a)*b,py=Math.sin(a)*b*.67;
          if(s.motion==='wax'){ellipse(c,px,py,.17+.07*crest,.09,ink);ellipse(c,px-.03,py-.03,.09,.032,light)}
          else{const lift=s.motion==='lantern'?.18*crest:.5*crest*(1-b);
            polygon(c,[px-.07,py-lift,px,py-lift-.12,px+.09,py-lift,px,py-lift+.08],i%3?light:ink)}
        }break;
      }
    }
    c.restore();
  }
  function track(h){
    if(h.shape==='ring'||h.shape==='arc'){
      const span=h.shape==='ring'?tau:h.span,start=h.shape==='ring'?-Math.PI/2:h.angle-span/2;
      return {length:span*h.orbit,width:h.width,at(f){
        const a=start+f*span;
        return [h.x+h.orbit*Math.cos(a),h.y+h.orbit*Math.sin(a),a+Math.PI/2];
      }};
    }
    let x=h.x,y=h.y,dx=h.x2-x,dy=h.y2-y,w=h.width;
    if(h.shape==='lane'){
      const vertical=h.h>h.w;w=Math.min(h.w,h.h);
      x+=vertical?h.w/2:0;y+=vertical?0:h.h/2;dx=vertical?0:h.w;dy=vertical?h.h:0;
    }
    const angle=Math.atan2(dy,dx);
    return {length:Math.hypot(dx,dy),width:w,at:f=>[x+dx*f,y+dy*f,angle]};
  }
  function paintTrack(c,h,s,active,t,still){
    const rail=track(h),n=Math.max(3,Math.min(48,Math.ceil(rail.length/6)));
    const travel=still?.55:t;
    const strands=['thread','rail','chain'].includes(s.motion)?2:1;
    for(let j=0;j<strands;j++){
      const points=[];
      for(let i=0;i<=n;i++){
        const [x,y,a]=rail.at(i/n),wave=Math.sin(i*.89-travel*5+j);
        const variation=s.motion==='spark'?Math.sin(i*3.8+travel*4)*.32:
          ['tide','wood','lava','cinder','petal'].includes(s.motion)?wave*.21:wave*.06;
        const lateral=rail.width*(variation+(strands===2?(j-.5)*.48:0));
        points.push(x-Math.sin(a)*lateral,y+Math.cos(a)*lateral);
      }
      seam(c,points,active?s.ink:'#43333bb0',active?Math.max(2,Math.min(6,rail.width*.37)):1.5);
      if(active)seam(c,points,s.light,1);
    }
    const [x,y,a]=rail.at(active?.12+.76*travel:.10);
    if(active){
      const pieces=Math.max(1,Math.min(4,Math.ceil(rail.length/77)));
      for(let i=0;i<pieces;i++){
        const [bx,by,angle]=rail.at((i+.22+.52*travel)/pieces);
        impact(c,s,bx,by,Math.min(15,rail.width*.85),travel,angle);
      }
    }
    paintObject(c,s,x,y,Math.min(active?23:12,rail.width*(active?1.55:1.1)),a);
  }
  function area(c,h,id,still){
    if(h.delay>0||h.live<=0)return;
    const s=style(id),path=footprint(h),active=h.wait<=0;
    const t=active?(still?.56:Math.min(1,-h.wait/(h.duration||.28))):Math.max(0,1-h.wait/(h.lead||.85));
    const disc=h.shape!=='lane'&&h.shape!=='stroke'&&h.shape!=='arc'&&h.shape!=='ring';
    c.save();c.lineJoin='bevel';c.fillStyle=active?s.ink+'43':'#d6966130';c.fill(path);
    c.save();c.clip(path);
    if(disc){
      const r=h.r;
      if(active){
        impact(c,s,h.x,h.y,r*.96,t,0);
      }else{
        const close=still?.66:t,spread=r*(.24+.66*close);
        // Four broken arcs approach the stationary edge. The player can always see their feet.
        c.beginPath();for(let i=0;i<4;i++){
          const a=i*Math.PI/2+.15;c.moveTo(h.x+spread*Math.cos(a),h.y+spread*Math.sin(a));c.arc(h.x,h.y,spread,a,a+.44);
        }
        c.strokeStyle='#ffe5b1b0';c.lineWidth=1.15;c.stroke();
        if(s.motion==='cinder'||s.motion==='lava'){
          for(let i=0;i<3;i++){
            const x=h.x+(i-1)*r*.26,y=h.y+r*.14-(i%2)*3;
            seam(c,[x-3,y+2,x,y-1,x+2,y-4],s.light,1.25);
          }
        }else paintObject(c,s,h.x,h.y,Math.min(13,r*.8),-.28);
      }
    }else paintTrack(c,h,s,active,t,still);
    c.restore();
    c.strokeStyle='#30242c';c.lineWidth=active?2.8:2.4;c.stroke(path);
    c.lineWidth=active?1.55:1.25;c.strokeStyle=active?s.light:'#ffd59a';
    if(!active)c.setLineDash([5,3]);c.stroke(path);c.restore();
  }
  // Directional tells use a dark outline and an arrowhead even in reduced motion.
  function arrow(c,x,y,tx,ty,s,dashed=true) {
    const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy);
    if(len<2)return;
    const ux=dx/len,uy=dy/len,head=Math.min(6,len/3);
    c.save();c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);
    c.strokeStyle='#492638';c.lineWidth=3;c.stroke();
    c.strokeStyle=dashed?'#ffd090':s.light;c.lineWidth=1.3;
    if(dashed)c.setLineDash([4,3]);c.stroke();c.setLineDash([]);
    c.beginPath();c.moveTo(tx-head*ux+3*uy,ty-head*uy-3*ux);c.lineTo(tx,ty);
    c.lineTo(tx-head*ux-3*uy,ty-head*uy+3*ux);c.stroke();c.restore();
  }
  function cast(c,e,still){
    const s=style(e.court),cast=e.cast;
    // Read the next beat at its source. A fan shares one muzzle, while each
    // trajectory retains its own arrow and never extends beyond its true heading.
    let lastX,lastY;
    for(const v of cast.events){
      const left=v.when-cast.time;
      if(left>.68)break;
      if(v.kind==='glide'){
        arrow(c,e.x,e.y,v.x,v.y,s);
        paintObject(c,s,e.x,e.y-e.r*.65,15,Math.atan2(v.y-e.y,v.x-e.x));continue;
      }
      const len=Math.min(50,v.speed*.34);
      arrow(c,v.x,v.y,v.x+len*Math.cos(v.angle),v.y+len*Math.sin(v.angle),s);
      if(v.x!==lastX||v.y!==lastY){
        const wind=still?.55:1-Math.max(0,left)/.68;
        paintObject(c,s,v.x,v.y,8+6*wind,v.angle);
        lastX=v.x;lastY=v.y;
      }
    }
  }
  function burst(c,flash,clock,still){
    const age=(clock-flash.at)/.2;
    if(age<0||age>=1)return;
    const s=style(flash.design),hit=flash.kind==='impact',t=still?.55:age;
    c.save();c.globalAlpha=(1-age)*.9;
    impact(c,s,flash.x,flash.y,(hit?8:6)+(hit?6:3)*t,t,0);c.restore();
  }
  function missile(c,b,id){
    const s=style(id),r=b.radius??3.5,a=Math.atan2(b.vy,b.vx);
    c.save();c.translate(Math.round(b.x),Math.round(b.y));c.rotate(a);
    const len=b.rail?20:Math.min(14,Math.hypot(b.vx,b.vy)*.072),curl=(b.curve||0)*len*.25;
    if(s.motion==='cinder'||s.motion==='lava'){
      for(let i=0;i<3;i++){c.fillStyle=i%2?s.light:'#d97243';c.fillRect(-len*(i+1)/3,curl*i/3+(i%2?1:-1),i?1:2,1)}
    }else{
      polygon(c,[-len,curl,-3,-r*.64,1,0,-3,r*.64],s.ink+'bb');
      if(b.rail||b.bounces>0)seam(c,[-len,2,-len*.55,1,-2,2],s.light,1);
    }
    paintObject(c,s,0,0,Math.max(7,r*2.15),0);c.restore();
  }
  function wake(c,e,time,still){
    const w=e.courtWake;if(!w||time-w.at>.15)return;
    const s=style(e.court),a=Math.atan2(e.y-w.y,e.x-w.x);
    c.save();c.globalAlpha=still?.58:Math.max(.10,1-(time-w.at)/.15);
    seam(c,[w.x,w.y,e.x,e.y],s.ink,3);paintObject(c,s,w.x,w.y,10,a);c.restore();
  }
  return {style,footprint,area,cast,missile,burst,wake,arrow,stamp,paintObject};
})();
