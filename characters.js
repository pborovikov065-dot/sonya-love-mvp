// Shared articulated figures for the page and the letter-delivery scene.
(() => {
  const skin = '#efbb9f';
  function figure(sonya) {
    const hair = sonya ? '#48342e' : '#745746';
    const coat = sonya ? '#ded8e0' : '#343e50';
    const seam = sonya ? '#ada4b1' : '#202b3a';
    const arm = (side, path) => '<g class="limb arm ' + side + '"><path d="' + path + '" fill="none" stroke="'+coat+'" stroke-width="9"/><circle cx="'+(side==='left'?12:39)+'" cy="49" r="3" fill="'+skin+'"/></g>';
    return `<svg viewBox="0 0 52 78" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="26" cy="74" rx="13" ry="2" fill="#66556e" opacity=".17"/>
      <g class="body">
      <g class="limb leg left"><path d="M21 49 20 70" stroke="#686776" stroke-width="8"/><path d="M20 71 16 71" stroke="#352f3d" stroke-width="5"/></g>
      <g class="limb leg right"><path d="M31 49 32 70" stroke="#555563" stroke-width="8"/><path d="M32 71 36 71" stroke="#352f3d" stroke-width="5"/></g>
      ${sonya?'<path d="M12 19Q11 4 26 4Q43 3 41 31L44 43Q32 48 11 40Z" fill="'+hair+'"/>':''}
      ${arm('left','M18 35Q14 39 12 47')}
      <path d="M20 29Q26 26 32 29Q38 31 38 51Q26 55 14 51Q14 32 20 29Z" fill="${coat}" stroke="${seam}"/>
      <path d="M26 31V51 M16 39Q25 42 36 39 M15 46Q26 49 37 45" stroke="${seam}" opacity=".7"/>
      ${arm('right','M34 35Q38 39 39 47')}
      <g class="head"><path d="M14 15Q14 6 26 6Q39 7 39 18Q38 30 27 32Q16 30 14 19Z" fill="${skin}"/>
      ${sonya?'<path d="M13 28Q7 14 16 7Q22 2 29 5Q42 5 40 24Q33 20 29 10Q25 17 18 19L16 33Z" fill="'+hair+'"/><path d="M14 24Q12 12 23 8" stroke="#745248"/>':'<path d="M14 21L11 15L13 14L11 11L16 11L15 7L20 8L22 3L26 6L32 3L33 6L38 5L37 9Q43 11 39 20L36 14L33 17L33 12L26 17L27 12L20 16L21 12L16 18Z" fill="'+hair+'"/><path d="M38 23Q41 25 38 27" stroke="#beb9b9" stroke-width="1.6"/>'}
      <path d="M19 19l4-1m6 0 4 1" stroke="${hair}" stroke-width="1.25"/>
      <g fill="${sonya?'#544333':'#526a71'}"><ellipse cx="21.6" cy="21" rx="1.25" ry="1.55"/><ellipse cx="31" cy="21" rx="1.25" ry="1.55"/></g>
      <path d="M24 26q2 2 5 0" stroke="#a36361"/><ellipse cx="18" cy="24" rx="2" ry="1" fill="#e8a499"/>
      </g><g class="phone"><rect x="30" y="31" width="7" height="12" rx="1.6" fill="#28283c" transform="rotate(9 33 36)"/><circle cx="32" cy="33" r="1" fill="#d0d5da"/></g>
      <g class="laptop"><path d="M24 36h18l-3 12H21Z" fill="#8c96b0" stroke="#465068"/><circle cx="32" cy="42" r="1.5" fill="#eaeaf4"/><path d="M21 48h21" stroke="#465068" stroke-width="2"/></g>
      </g></svg>`;
  }

  window.makeLoveCouple = () => {
    const stage = document.createElement('div');
    stage.className = 'love-couple';
    stage.innerHTML = '<span class="person sonya">'+figure(true)+'</span><span class="person petya">'+figure(false)+'</span><span class="reaction" aria-hidden="true"></span>';
    return stage;
  };

  const duo = window.makeLoveCouple();
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'couple-play';
  play.setAttribute('aria-label','Поиграть с Соней и Петей');
  play.append(duo);
  document.querySelector('#app').append(play);
  const moods = ['walk','hug','petya-laptop','walk','bicker','sonya-phone','wave','sonya-laptop','petya-phone'];
  const reactions = {hug:'♡',bicker:'?!',wave:'✧'};
  let index = 0;
  function scene(mood) {
    duo.dataset.scene = mood;
    duo.querySelector('.reaction').textContent = reactions[mood] || '';
  }
  scene('walk');
  setInterval(() => {
    if (!document.hidden && !document.querySelector('dialog[open]')) scene(moods[++index % moods.length]);
  }, 5400);
  play.addEventListener('click', () => scene(duo.dataset.scene === 'wave' ? 'hug' : 'wave'));
})();
