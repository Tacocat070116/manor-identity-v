'use strict';
const ThornMiniScores = (() => {
  const {W,H}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // Local coordinates measure distance along a bearing and across it.
  function offset(x, y, bearing, along, across = 0) {
    const c = Math.cos(bearing), s = Math.sin(bearing);
    return [x + c * along - s * across, y + s * along + c * across];
  }
  function inside(point, margin = 12) {
    return [clamp(point[0], 20 + margin, W - 20 - margin), clamp(point[1], 27 + margin, H - 23 - margin)];
  }
  function line(a, p, q, width, at, live = .22, glide) {
    a.stroke(p[0], p[1], q[0], q[1], width, at, live, glide);
  }
  function nearestAnchor(a, margin) {
    return inside([a.px, a.py], margin);
  }
  function ray(a, angle, distance, width, at) {
    line(a, [a.x, a.y], offset(a.x, a.y, angle, distance), width, at);
  }
  function towards(p, q) {
    return Math.atan2(q[1] - p[1], q[0] - p[0]);
  }

  return [
    {
      name: '해시계 거북',
      moves: [
        ['움직이는 해시계침', a => {
          for (let i = 0; i < 4; i++) {
            ray(a, a.aim + a.turn * (i - 1.5) * .39, 170, 8, .78 + i * .27);
          }
        }],
        ['비어 있는 시각', a => {
          // The missing quarter of each dial points to the next safe opening.
          a.arc(a.x, a.y, 38, a.aim + .48 * a.turn, 1.43 * Math.PI, 10, .76);
          a.arc(a.x, a.y, 69, a.aim + 1.04 * a.turn, 1.43 * Math.PI, 10, 1.20);
          a.arc(a.x, a.y, 100, a.aim + 1.6 * a.turn, 1.43 * Math.PI, 10, 1.66);
        }],
        ['한낮의 그림자', a => {
          const shadow = inside([a.px, a.py], 15);
          a.disc(...shadow, 14, .82);
          line(a, shadow, offset(...shadow, a.aim, -67), 10, 1.31, .45);
          line(a, shadow, offset(...shadow, a.aim, -130), 7, 1.80, .33);
        }]
      ]
    },
    {
      name: '솔기나방',
      moves: [
        ['시침질', a => {
          const pin = nearestAnchor(a, 45);
          for (let i = -2; i <= 2; i++) {
            const hole = offset(...pin, a.aim, i * 20, (i % 2 === 0 ? 8 : -8) * a.turn);
            a.disc(...hole, 9, .76 + (i + 2) * .18, .36);
          }
        }],
        ['접힌 옷단', a => {
          const middle = nearestAnchor(a, 62);
          for (const [side, at] of [[-1, .80], [1, 1.34]]) {
            const hem = offset(...middle, a.aim, 0, side * 22);
            const end = offset(...hem, a.aim, side * 54);
            line(a, offset(...hem, a.aim, -side * 48), end, 8, at, .44);
            a.disc(...end, 12, at + .39);
          }
        }],
        ['되돌아오는 북', a => {
          const pin = nearestAnchor(a, 44);
          const out = inside(offset(...pin, a.aim, 22, 36 * a.turn));
          a.glide(...out, .80, .48);
          const eye = inside(offset(...pin, a.aim, -24, -28 * a.turn));
          const returning = a.glide(...eye, 1.55, .42);
          line(a, out, eye, 9, 1.55, .22, returning);
        }]
      ]
    },
    {
      name: '금 간 종달팽이',
      moves: [
        ['종 속으로', a => {
          for (const [radius, at] of [[94, .82], [65, 1.17], [36, 1.50]]) {
            a.ring(a.x, a.y, radius, 8, at);
          }
        }],
        ['금 사이로 새는 울림', a => {
          const lip = inside(offset(a.x, a.y, a.aim, 34, a.turn * 14));
          for (let i = 0; i < 3; i++) {
            a.arc(...lip, 29 + 32 * i, a.aim + (i % 2 ? -.68 : .68) * a.turn, 1.54, 10, .76 + i * .34);
          }
        }],
        ['엇박 쇳소리', a => {
          // The clapper hits alternate rims, each releasing one curved shard.
          for (const [side, at] of [[-1, .79], [1, 1.08], [-1, 1.79]]) {
            const rim = inside(offset(a.x, a.y, a.aim, 9, side * 19));
            a.disc(...rim, 12, at);
            a.shot(...rim, a.aim - side * .38, 96, at + .10, {curve: side * .52, life: 1.65});
          }
        }]
      ]
    },
    {
      name: '태엽집게',
      moves: [
        ['닫히는 집게턱', a => {
          const p = nearestAnchor(a, 54);
          for (const [gap, at] of [[39, .78], [21, 1.20]]) {
            for (const side of [-1, 1]) {
              line(a, offset(...p, a.aim, -36, gap * side), offset(...p, a.aim, 36, gap * side), 10, at, .27);
            }
          }
        }],
        ['눈금 재기', a => {
          const start = [a.x, a.y], stop = inside(offset(a.px, a.py, a.aim, 29));
          a.disc(...stop, 15, .84);
          const rush = a.glide(...stop, 1.28, .40);
          line(a, start, stop, 8, 1.28, .22, rush);
        }],
        ['걸쇠 세 칸', a => {
          const p = nearestAnchor(a, 50);
          for (let i = 0; i < 3; i++) {
            const angle = a.aim + a.turn * i * TAU / 3;
            a.arc(...p, 37, angle, 1.12, 10, .80 + i * .22, .41);
          }
          a.disc(...p, 13, 1.66);
        }]
      ]
    },
    {
      name: '밀랍지기',
      moves: [
        ['열린 벌집', a => {
          const cell = nearestAnchor(a, 42), edges = [];
          for (let i = 0; i < 6; i++) edges.push(offset(...cell, a.aim + i * TAU / 6, 37));
          // The same missing side stays open throughout the pour.
          for (let i = 0; i < 5; i++) line(a, edges[i], edges[i + 1], 7, .80 + i * .12, .88 - i * .12);
        }],
        ['촛농 고임', a => {
          const p = nearestAnchor(a, 40);
          for (const [dx, dy, at, r] of [[-30,-15,.82,10],[0,0,1.06,14],[27,15,1.32,18]]) {
            a.disc(p[0] + a.turn * dx, p[1] + dy, r, at, .66);
          }
        }],
        ['벌방을 떠나는 침', a => {
          const cells = [-1, 1].map(side => inside(offset(a.x, a.y, a.aim, 25, side * 24)));
          for (let i = 0; i < cells.length; i++) {
            const p = cells[i], aim = towards(p, [a.px, a.py]);
            a.ring(...p, 12, 5, .74 + i * .20);
            a.shot(...p, aim - .24, 104, 1.05 + i * .30, {life: 2});
            a.shot(...p, aim + .24, 104, 1.05 + i * .30, {life: 2});
          }
        }]
      ]
    },
    {
      name: '우산해파리',
      moves: [
        ['우산살 빗방울', a => {
          const x = clamp(a.px, 70, W-70), y = clamp(a.py - 68, 40, H-105);
          a.arc(x, y + 23, 35, -Math.PI / 2, Math.PI, 7, .77);
          for (const side of [-1, 0, 1]) {
            a.shot(x + side * 30, y + 23, Math.PI / 2 + side * .09, 114, 1.02 + Math.abs(side) * .20, {life: 1.5});
          }
        }],
        ['뒤집힌 우산', a => {
          a.arc(a.x, a.y, 53, a.aim, Math.PI, 10, .80, .42);
          a.arc(a.x, a.y, 37, a.aim + Math.PI, Math.PI, 9, 1.33, .36);
          const away = inside(offset(a.x, a.y, a.aim, -69));
          a.glide(...away, 1.42, .55);
        }],
        ['비 사이의 통로', a => {
          const x = clamp(a.px, 84, W-84);
          const drift = 24 * a.turn;
          for (const side of [-1, 1]) {
            line(a, [x + side * 43, 32], [x + side * 43 + drift, H - 32], 9, .95, .38);
          }
          const drip = inside([x + drift, a.py]);
          a.disc(...drip, 13, 1.76);
        }]
      ]
    },
    {
      name: '가위토끼',
      moves: [
        ['가위 날 모으기', a => {
          const hinge = inside(offset(a.px, a.py, a.aim, -43), 28);
          for (const side of [-1, 1]) line(a, hinge, offset(...hinge, a.aim + side * .61, 86), 9, .79, .32);
          line(a, hinge, offset(...hinge, a.aim, 91), 13, 1.26);
        }],
        ['세 걸음 토끼뜀', a => {
          const middle = nearestAnchor(a, 54);
          for (const [forward, side, at] of [[-34,-30,.80],[2,28,1.32],[38,-18,1.87]]) {
            const landing = inside(offset(...middle, a.aim, forward, side * a.turn));
            const hop = a.glide(...landing, at, .32);
            a.disc(...landing, 15, at + .32, .22, hop);
          }
        }],
        ['십자 재단', a => {
          const p = nearestAnchor(a, 53);
          for (const [side, at] of [[-1, .82], [1, 1.30]]) {
            const along = a.aim + side * .75;
            line(a, offset(...p, along, -58), offset(...p, along, 58), 9, at, .28);
          }
          a.shot(...p, a.aim, 125, 1.79, {life: 1.2});
        }]
      ]
    },
    {
      name: '구슬쥐',
      moves: [
        ['벽치기 구슬', a => {
          // Bounce off the nearest side wall before returning toward the aisle.
          const wall = a.x < W / 2 ? 20 : W - 20;
          const reflected = [2 * wall - a.px, a.py];
          const angle = towards([a.x, a.y], reflected);
          a.shot(a.x, a.y, angle, 145, .80, {bounce: 1, life: 4.5, radius: 4});
          a.shot(a.x, a.y, angle + a.turn * .21, 126, 1.17, {bounce: 1, life: 4.5, radius: 4});
        }],
        ['구슬 구멍', a => {
          const p = nearestAnchor(a, 53);
          const pockets = [-1, 1].map(side => offset(...p, a.aim, 2, 41 * side));
          a.ring(...pockets[0], 14, 7, .76, .45);
          a.ring(...pockets[1], 14, 7, .99, .45);
          const angle = towards(pockets[0], pockets[1]);
          a.shot(...pockets[0], angle, 115, 1.20, {radius: 5, life: .71});
          a.shot(...pockets[1], angle + Math.PI, 115, 1.88, {radius: 5, life: .71});
        }],
        ['흩어지는 구슬치기', a => {
          const cluster = inside(offset(a.x, a.y, a.aim, 55));
          const distance = Math.hypot(cluster[0] - a.x, cluster[1] - a.y);
          const arrival = .76 + distance / 116;
          if (distance > 5) a.shot(a.x, a.y, towards([a.x, a.y], cluster), 116, .76, {radius: 5, life: distance / 116});
          a.disc(...cluster, 12, arrival);
          for (const spread of [-.84, -.25, .48]) {
            a.shot(...cluster, a.aim + a.turn * spread, 103, arrival + .08, {radius: 3, life: 1.6});
          }
        }]
      ]
    },
    {
      name: '굴뚝두꺼비',
      moves: [
        ['굴뚝 세 개', a => {
          const p = nearestAnchor(a, 57);
          for (const [side, at] of [[-1,.81],[1,1.09],[0,1.55]]) {
            const x = p[0] + side * 40 * a.turn;
            line(a, [x, p[1] + 31], [x, p[1] - (side ? 33 : 56)], side ? 13 : 18, at, .40);
          }
        }],
        ['꺼진 숯의 속불', a => {
          const bed = nearestAnchor(a, 49);
          for (const [forward, side, delay] of [[-24,16,0],[20,-20,.26]]) {
            const coal = offset(...bed, a.aim, forward, side * a.turn);
            a.disc(...coal, 10, .77 + delay, .32);
            a.ring(...coal, 26, 9, 1.47 + delay, .30);
          }
        }],
        ['검댕 역분사', a => {
          for (const spread of [-.47, 0, .47]) {
            a.shot(a.x, a.y, a.aim + spread, 77, .83, {curve: -.24 * a.turn, life: 1.45, radius: 5});
          }
          const back = inside(offset(a.x, a.y, a.aim, -65, 28 * a.turn));
          const recoil = a.glide(...back, .88, .46);
          a.disc(...back, 17, 1.45, .36, recoil);
        }]
      ]
    },
    {
      name: '종이연 까마귀',
      moves: [
        ['팽팽한 연줄', a => {
          const middle = nearestAnchor(a, 56);
          const peg = inside(offset(...middle, a.aim, -39, -30 * a.turn));
          const kite = inside(offset(...middle, a.aim, 39, 30 * a.turn));
          a.disc(...peg, 11, .72);
          a.glide(...kite, .82, .48);
          line(a, peg, kite, 8, 1.48, .54);
        }],
        ['마름모 접기', a => {
          const p = nearestAnchor(a, 55);
          const tail = offset(...p, a.aim, -43), nose = offset(...p, a.aim, 45);
          for (const [side, at] of [[a.turn, .80], [-a.turn, 1.37]]) {
            const wing = offset(...p, a.aim, 8, side * 31);
            line(a, tail, wing, 7, at, .28);
            line(a, wing, nose, 7, at + .12, .28);
          }
        }],
        ['바람을 탄 꼬리', a => {
          for (const [spread, curve, at] of [[-.62,.83,.78],[.58,-.68,1.07],[-.37,.51,1.46]]) {
            a.shot(a.x, a.y, a.aim + a.turn * spread, 96, at, {curve: curve * a.turn, life: 1.9, radius: 4});
          }
          const flank = inside(offset(a.x, a.y, a.aim, 10, 54 * a.turn));
          a.glide(...flank, 1.76, .46);
        }]
      ]
    }
  ];
})();
if (typeof module !== 'undefined') module.exports = ThornMiniScores;
