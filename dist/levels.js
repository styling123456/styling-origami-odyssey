// Each row is an island on the playable route. Gaps are measured from the previous bank.
function island(gap, width, y, features = {}) {
  return { gap, width, y, ...features };
}

const courses = [
  {
    time: 155,
    route: [
      island(0, 520, 400, { box: 'shield', stars: 'trail' }),
      island(67, 235, 388, { stars: 'gap' }),
      island(83, 295, 409, { enemy: true, stars: 'arc' }),
      island(70, 245, 383, { spring: true, stars: 'lift' }),
      island(129, 215, 329, { item: 'key', stars: 'gap' }),
      island(76, 375, 400, { check: true, box: 'magnet' }),
      island(99, 177, 380, { balloon: true, stars: 'lift' }),
      island(142, 202, 349, { type: 'moving', travelX: 24, stars: 'gap' }),
      island(85, 365, 409, { enemy: true, item: 'fire' }),
      island(91, 205, 375, { type: 'fragile', stars: 'trail' }),
      island(105, 350, 399, { check: true, stars: 'arc' }),
      island(70, 345, 387, { raid: true, box: 'rainbow', stars: 'gap' }),
      island(117, 245, 360, { wind: true, stars: 'lift' }),
      island(174, 235, 352, { enemy: true, stars: 'gap' }),
      island(90, 410, 396, { stars: 'trail' })
    ]
  },
  {
    time: 166,
    route: [
      island(0, 450, 403, { box: 'magnet' }),
      island(87, 210, 382, { stars: 'gap' }),
      island(101, 222, 349, { spring: true, stars: 'lift' }),
      island(152, 240, 295, { item: 'shield', stars: 'gap' }),
      island(96, 294, 378, { enemy: true, balloon: true }),
      island(145, 172, 338, { type: 'moving', travelY: 27, stars: 'gap' }),
      island(92, 314, 372, { check: true, box: 'fire' }),
      island(96, 193, 327, { type: 'fragile', stars: 'arc' }),
      island(118, 286, 383, { wind: true, stars: 'lift', raid: true }),
      island(191, 168, 311, { item: 'key', stars: 'gap' }),
      island(106, 272, 349, { enemy: true, stars: 'arc' }),
      island(118, 199, 336, { type: 'moving', travelX: 34, stars: 'gap' }),
      island(114, 336, 385, { check: true, box: 'rainbow' }),
      island(88, 265, 386, { enemy: true, raid: true }),
      island(127, 186, 353, { wind: true, stars: 'lift' }),
      island(217, 215, 317, { balloon: true, stars: 'gap' }),
      island(127, 396, 373, { stars: 'trail' })
    ]
  },
  {
    time: 175,
    route: [
      island(0, 454, 408, { box: 'shield' }),
      island(109, 173, 389, { type: 'moving', travelX: 32, stars: 'gap' }),
      island(127, 250, 407, { spring: true, stars: 'lift' }),
      island(182, 222, 343, { balloon: true, stars: 'gap' }),
      island(155, 173, 365, { type: 'fragile', stars: 'trail' }),
      island(141, 308, 403, { check: true, box: 'fire' }),
      island(102, 240, 384, { enemy: true, raid: true, stars: 'arc' }),
      island(144, 159, 365, { type: 'moving', travelY: 24, stars: 'gap' }),
      island(153, 280, 401, { wind: true, stars: 'lift' }),
      island(232, 160, 349, { item: 'key', stars: 'gap' }),
      island(108, 225, 376, { type: 'fragile', stars: 'arc' }),
      island(163, 351, 393, { check: true, box: 'magnet' }),
      island(107, 268, 386, { raid: true, enemy: true, stars: 'arc' }),
      island(144, 155, 360, { type: 'moving', travelX: 38, stars: 'gap' }),
      island(149, 211, 373, { spring: true, stars: 'lift' }),
      island(221, 242, 324, { item: 'rainbow', stars: 'gap' }),
      island(133, 176, 363, { type: 'fragile', stars: 'trail' }),
      island(147, 383, 400, { stars: 'gap' })
    ]
  },
  {
    time: 188,
    route: [
      island(0, 420, 399, { box: 'fire' }),
      island(113, 220, 366, { enemy: true, stars: 'gap' }),
      island(128, 196, 344, { type: 'fragile', stars: 'arc' }),
      island(138, 281, 391, { spring: true, raid: true, stars: 'lift' }),
      island(194, 198, 320, { item: 'shield', stars: 'gap' }),
      island(132, 169, 344, { type: 'moving', travelX: 36, stars: 'arc' }),
      island(135, 344, 387, { check: true, box: 'magnet' }),
      island(99, 232, 364, { balloon: true, enemy: true, stars: 'lift' }),
      island(186, 166, 312, { type: 'fragile', stars: 'gap' }),
      island(141, 294, 386, { raid: true, item: 'fire' }),
      island(134, 188, 359, { wind: true, stars: 'lift' }),
      island(245, 198, 303, { item: 'key', stars: 'gap' }),
      island(134, 207, 345, { type: 'moving', travelY: 31, stars: 'arc' }),
      island(145, 347, 395, { check: true, box: 'rainbow' }),
      island(113, 246, 373, { enemy: true, raid: true, stars: 'arc' }),
      island(142, 164, 352, { type: 'fragile', stars: 'gap' }),
      island(156, 239, 372, { spring: true, stars: 'lift' }),
      island(217, 198, 301, { type: 'moving', travelX: 31, stars: 'gap' }),
      island(136, 269, 353, { raid: true, enemy: true, stars: 'arc' }),
      island(146, 424, 383, { stars: 'gap' })
    ]
  }
];

export function makeLevel(chapter) {
  const {route, time} = courses[chapter];
  const platforms = [], stars = [], boxes = [], items = [], enemies = [];
  const balloons = [], winds = [], raids = [], checks = [];
  let edge = 0;
  function star(x, y) {
    stars.push({id: stars.length, x, y, homeX: x, homeY: y, taken: false});
  }
  for (const [index, section] of route.entries()) {
    const {width: w, y, gap, type = 'solid'} = section;
    const x = edge + gap, middle = x + w / 2;
    const platform = {id: index, x, y, w, homeX: x, homeY: y, type, active: true, life: 1,
      travelX: section.travelX || 0, travelY: section.travelY || 0, pace: 0.91 + (index % 4) * 0.12};
    platforms.push(platform);
    if (section.spring) {
      platforms.push({id: 'spring-' + index, type: 'spring', x: x + w * 0.69, y: y - 6,
        w: 52, active: true, life: 1});
    }
    if (index === 0 || section.check) {
      checks.push({id: checks.length, x: x + (index === 0 ? 80 : 40), y, active: index === 0});
    }
    if (section.box) {
      boxes.push({id: index, type: 'box', x: x + w * (index === 0 ? 0.65 : 0.60), y: y - 108,
        content: section.box, used: false});
    }
    if (section.item) items.push({id: 'item-' + index, x: x + w * 0.65, y: y - 46, type: section.item, taken: false});
    if (section.enemy) {
      enemies.push({id: index, x: middle, y, alive: true, from: x + 34, to: x + w - 34,
        speed: 38 + chapter * 7, face: index % 2 ? 1 : -1});
    }
    if (section.balloon) balloons.push({id: index, x: middle + 9, y: y - 124, used: false});
    if (section.wind) winds.push({x: x + w * 0.47, y: y - 211, w: w * 0.56 + 79, h: 225});
    if (section.raid) {
      const targetX = x + w * 0.60;
      raids.push({id: index, x: targetX, y, trigger: targetX - 267, used: false});
    }
    switch (section.stars) {
      case 'gap': {
        const lastY = route[index - 1].y;
        for (let j = 1; j <= 3; j++) {
          const t = j / 4;
          star(edge + (gap + 35) * t, lastY + (y - lastY) * t - 44 - Math.sin(Math.PI * t) * 44);
        }
        star(x + w * 0.65, y - (section.item ? 86 : 40));
        break;
      }
      case 'arc':
        for (let j = 0; j < 4; j++) star(x + w * (0.18 + j * 0.21), y - 43 - Math.sin(j * Math.PI / 3) * 42);
        break;
      case 'lift':
        for (let j = 0; j < 4; j++) star(x + w * (0.52 + j * 0.16), y - 47 - j * 24);
        break;
      default:
        for (let j = 0; j < 3; j++) {
          const offset = index === 0 ? 135 + j * 49 : w * (0.18 + j * 0.25);
          star(x + offset, y - 34 - (j === 1 ? 4 : 0));
        }
    }
    edge = x + w;
  }
  return {level: {width: edge, finishX: edge - 88, finishY: route.at(-1).y, time},
    platforms, stars, boxes, items, enemies, balloons, winds, raids, checks};
}
