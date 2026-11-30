const heart = 'M26 43c-8-4-4-10 0-6 4-4 8 2 0 6Z';
const star = 'M26 33l1.5 4.6h4.8l-3.9 2.8 1.5 4.6-3.9-2.8-3.9 2.8 1.5-4.6-3.9-2.8h4.8Z';
const sparkle = '<path d="M18 38v4m-2-2h4m14-4v4m-2-2h4m-6 6v4m-2-2h4" stroke="#fff3bd" stroke-width=".9"/>';
export const coatPath = 'M20 29Q26 26 32 29Q38 31 38 51Q26 55 14 51Q14 32 20 29Z';
export const pufferSeams = '<path d="M26 31V51 M16 39Q25 42 36 39 M15 46Q26 49 37 45" stroke="var(--seam)" opacity=".7"/>';

const tops = {
  'cloud-hoodie': ['#e7a9ce','#a96090','<path d="M20 31q6 7 12 0m-10 7h-2a2 2 0 1 1 1-4 3 3 0 0 1 5-1 2.5 2.5 0 1 1 2 5Z" fill="#fff2fc" stroke="#c77aa7"/><path d="M21 44q5 2 10 0l2 5H19Z" fill="#f1c2e0"/>'],
  'berry-sweater': ['#be4d78','#97345d','<path d="M20 30q6 6 12 0M16 48q10 3 20 0" stroke="#f3a9c4" stroke-width="2"/><path d="' + heart + '" fill="#fbd1e0"/>'],
  'night-cardigan': ['#7760b5','#513c89','<path d="M20 28l6 14 6-14m-6 14v10" stroke="#d7c9ff" stroke-width="1.7"/><path d="M25 45h2m-2 4h2m-9-7v4h4m8 0h4v-4" stroke="#eddcbb"/>'],
  dinosaur: ['#74b997','#397b63','<path d="M23 31q7 2 8 11l1 9q-6 2-12 0l1-12Z" fill="#e1ed9b"/><path d="M21 30l-5 1-1 4-5 1 2 4-4 4 6 2-1 4" fill="#427c68"/>'],
  pajamas: ['#a290db','#6c58a3',sparkle + '<path d="M26 34v17m-5-15-3-5m13 5 3-5" stroke="#e3d9ff"/>'],
  gala: ['#bc5789','#873564','<path d="M20 29l6 9 6-9-3 15 13 17q-16 7-32 0l13-17Z" fill="#e881ad" stroke="#963762"/><path d="M23 44h6m-8 6-5 9m10-9v11m5-11 5 9" stroke="#ffc9df"/>'],
  moon: ['#62549f','#443774',sparkle + '<path d="M29 34a5 5 0 1 0 4 8 5 5 0 0 1-4-8Z" fill="#fff0ae"/>'],
  star: ['#ac7bc3','#75468e',sparkle + '<path d="' + star + '" fill="#fff0ae"/>'],
  latte: ['#bf8c6b','#805843','<path d="M15 41q11-3 22 0l2 9q-13 4-26 0Z" fill="#f7d9b4"/><path d="' + heart + '" fill="#ffede0"/>'],
  cocoa: ['#8e594f','#633c4c','<path d="M15 41q11-3 22 0l2 9q-13 4-26 0Z" fill="#d39d8e"/><path d="' + heart + '" fill="#ffe2d4"/>'],
  pepperoni: ['#d27659','#9a5038','<path d="M10 32q16-8 32 0L26 61Z" fill="#ffdf88" stroke="#bd7247" stroke-width="1.6"/><path d="M10 32q16-8 32 0" stroke="#c87d4e" stroke-width="3"/><g fill="#c94950"><circle cx="20" cy="37" r="3"/><circle cx="31" cy="39" r="3"/><circle cx="26" cy="48" r="3"/></g>'],
  basil: ['#d6a355','#925b42','<path d="M10 32q16-8 32 0L26 61Z" fill="#ffe59d" stroke="#bd7247" stroke-width="1.6"/><path d="M10 32q16-8 32 0" stroke="#c87d4e" stroke-width="3"/><path d="M18 35q7-2 7 5-7 2-7-5m14 0q2 7-5 9-2-7 5-9m-11 12q6-2 6 4-5 2-6-4" fill="#6d9a63"/>'],
};

const bottoms = {
  'blue-jeans': ['#8dabd5','#6d90bf', {
    leftLegDetail:'<path d="M18 55l4 2" stroke="#d6e4f6"/>',
    rightLegDetail:'<path d="M34 55l-4 2" stroke="#d6e4f6"/>',
  }],
  'plum-skirt': ['#b88abc','#a074ab', {
    bottomDetail:'<path d="M17 50h18l5 12q-14 4-28 0Z" fill="#95619f" stroke="#754481"/><path d="M22 51l-3 11m7-11v12m4-12 3 11" stroke="#d6a5d8"/>',
  }],
  'mint-joggers': ['#8fcbb9','#69a891', {
    leftLegDetail:'<path d="M18.5 55l-.5 11" stroke="#ccf1e2"/>',
    rightLegDetail:'<path d="M33.5 55l.5 11" stroke="#ccf1e2"/>',
  }],
  dinosaur: ['#78b992','#629d83'],
  pajamas: ['#b0a0e1','#9581c9'],
  gala: ['#c06c99','#a95782'],
  moon: ['#7768ac','#594b96'],
  star: ['#b88acb','#9a6db3'],
  latte: ['#d6ab8c','#b98b73'],
  cocoa: ['#a56c65','#89534e'],
  pepperoni: ['#c4825c','#ad694b'],
  basil: ['#d4a062','#b17f45'],
};

const shoes = {
  'pink-kicks': ['#bf527e', '#ffe5f1'],
  'moon-boots': ['#594591', '#d8caff'],
  'lavender-flats': ['#9a69b5', '#f5d4bd'],
  dinosaur: ['#3e8a6e','#d6e8ad'],
  pajamas: ['#725da5','#d2bff1'],
  gala: ['#943765','#fbcfe6'],
  moon: ['#4f3b85','#f8e4a7'],
  star: ['#7f458e','#f8e4a7'],
  latte: ['#81543f','#ffd8b0'],
  cocoa: ['#663e3f','#e3a594'],
  pepperoni: ['#9b4f38','#f7d18d'],
  basil: ['#876039','#efcc84'],
};

const hats = {
  'berry-beret': '<path d="M12 12Q11 3 26 3q14 0 16 7l-4 4q-12-2-25 2Z" fill="#c15b83" stroke="#913b63"/><path d="m26 4 2-3M15 12q10-3 20-1" stroke="#873255"/>',
  'snow-beanie': '<circle cx="27" cy="1" r="3" fill="#e9f5ff" stroke="#86a5cd"/><path d="M12 14q-1-12 14-12 13 0 15 12Z" fill="#aac7ed" stroke="#6385b4"/><path d="M20 12 23 5m5 0 3 7M14 13h25v4H14Z" fill="#cee3f9" stroke="#6385b4"/>',
  'cat-ears': '<path d="M12 14 11 1l13 8h4L41 1l-1 13Q24 6 12 14Z" fill="#604b75"/><path d="m14 5 6 5-5 1Zm24 0-6 5 5 1Z" fill="#f0abc9"/>',
  'tiny-crown': '<path d="m14 7 8 3 4-7 5 7 8-3-4 10H17Z" fill="#f5c970" stroke="#a87131"/><path d="M18 15h16" stroke="#fff0b6" stroke-width="1.5"/><circle cx="26" cy="12" r="1.4" fill="#c96086"/>',
  dinosaur: '<path d="m13 11 2-10 6 4 6-7 5 5 7-3 1 9" fill="#deec9e" stroke="#678d62"/><path d="M10 13q-1-9 16-10 16 0 17 10l-4 6q-2-7-14-7-10 0-12 6Z" fill="#70b995" stroke="#397b63"/><circle cx="26" cy="7" r="1" fill="#345f55"/>',
  pajamas: '<path d="M13 14Q16 4 34 3l8 13-6 2-5-8q-7 0-18 7Z" fill="#a895d4" stroke="#725ba1"/><circle cx="39" cy="18" r="2.7" fill="#efe0ff"/>',
  gala: '<path d="M30 9q-3-8-9-5l2 5q-5 3 1 6l6-4 6 3q5-4 0-6 2-6-3-5Z" fill="#e47faa" stroke="#a94476"/><circle cx="30" cy="9" r="2" fill="#fcd4e7"/>',
  moon: '<path d="M13 13Q25 3 39 12" stroke="#7a64b4" stroke-width="2"/><path d="M36 1a5 5 0 1 0 5 8 5 5 0 0 1-5-8Z" fill="#ffe6a1" stroke="#ac7c4a"/>',
  star: '<path d="M13 13Q25 3 39 12" stroke="#ac7bc3" stroke-width="2"/><path d="m37 0 2 3.5 4 .5-3 2.7.8 3.8L37 9l-3.8 1.5.8-3.8L31 4l4-.5Z" fill="#ffe6a1" stroke="#ac7c4a"/>',
  latte: '<path d="M12 13q-1-11 14-11t16 9l-6 4q-12-4-24 1Z" fill="#e9bb94" stroke="#91654e"/><path d="M16 11q10-4 19-1" stroke="#faf0d4"/>',
  cocoa: '<path d="M12 13q-1-11 14-11t16 9l-6 4q-12-4-24 1Z" fill="#b58075" stroke="#764943"/><path d="M16 11q10-4 19-1" stroke="#e8bbab"/>',
};

const accessories = {
  'heart-glasses': {
    face:'<g fill="#f6b3cf" fill-opacity=".68" stroke="#a1376b" stroke-width="1.1"><path d="M21 25q-8-5-4-7 2-1 4 1 3-3 5 0 1 2-5 6Zm11 0q-8-5-4-7 2-1 4 1 3-3 5 0 1 2-5 6Z"/><path d="M25 20h3"/></g>',
  },
  'lilac-scarf': {
    chest:'<path d="M19 29q6 3 13 0l2 4-5 1 3 13-5 2-3-13-6-2Z" fill="#ae83da" stroke="#73509d"/><path d="m27 47 1 3m2-4 1 3m-11-17 3 1m5 0 4-2" stroke="#ebd9fc"/>',
  },
  'bow-tie': {
    chest:'<path d="m25 33-7-3 1 7 7-2 7 2 1-7-7 3Z" fill="#b85473" stroke="#7c364d"/><circle cx="26" cy="33.8" r="1.8" fill="#eb9bb9"/>',
  },
  'pocket-frog': {
    chest:'<path d="M28 39q1-5 5-2 4-3 5 2 0 5-5 5t-5-5Z" fill="#a8d292" stroke="#568256"/><path d="M31 39h.1m4 0h.1m-4 2q2 2 4 0" stroke="#385a46"/><path d="M28 42h10l-2 6h-6Z" fill="#b9a4d8" stroke="#7c5f9b"/>',
  },
};

const costumes = {
  'little-dino': 'dinosaur',
  'star-pajamas': 'pajamas',
  'gala-rose': 'gala',
  stargazers: {petya:'moon', sonya:'star'},
  'coffee-date': {petya:'cocoa', sonya:'latte'},
  'pizza-party': {petya:'pepperoni', sonya:'basil'},
};

export function wearArt(character, look) {
  const variant = costumes[look.costume];
  const costume = typeof variant === 'string' ? variant : variant?.[character];
  const [coat, seam, topDetail = pufferSeams] = tops[costume || look.top] ||
    (character === 'sonya' ? ['#ded8e0','#ada4b1'] : ['#343e50','#202b3a']);
  const [leftLeg, rightLeg, bottomDetails] = bottoms[costume || look.bottom] || ['#686776','#555563'];
  const [shoe, sole] = shoes[costume || look.shoes] || ['#352f3d',''];
  return {
    coat, seam, topDetail, leftLeg, rightLeg, shoe, sole,
    hat: hats[look.hat || costume] || '',
    ...bottomDetails,
    ...accessories[look.accessory],
  };
}

export function garmentArt(item, character) {
  const {category, id} = item;
  const art = wearArt(character, {[category]:id});
  const svg = (box, content) => `<svg viewBox="${box}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round" style="--seam:${art.seam}">${content}</svg>`;
  switch (category) {
    case 'top':
      return svg('5 23 42 36', `<path d="M18 36 10 47m24-11 8 11" stroke="${art.coat}" stroke-width="8"/><path d="${coatPath}" fill="${art.coat}" stroke="${art.seam}"/>${art.topDetail}`);
    case 'bottom':
      return svg('6 44 40 33', `<path d="M21 53 20 69" stroke="${art.leftLeg}" stroke-width="9"/><path d="M31 53l1 16" stroke="${art.rightLeg}" stroke-width="9"/><path d="M18 51h15" stroke="${art.rightLeg}" stroke-width="7"/>${art.leftLegDetail || ''}${art.rightLegDetail || ''}${art.bottomDetail || ''}`);
    case 'shoes':
      return svg('5 57 42 24', `<path d="M17 64v3l-7 3v3h13v-9Zm18 0v3l7 3v3H29v-9Z" fill="${art.shoe}"/><path d="M10 73h13m6 0h13" stroke="${art.sole || art.shoe}" stroke-width="1.8"/>`);
    case 'hat':
      return svg('7 -4 39 28', art.hat);
    case 'accessory':
      return svg(art.face ? '12 12 29 19' : '13 24 30 30', art.face || art.chest);
  }
}
