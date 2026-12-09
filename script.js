const sushi = [
  {emoji:'🍣', name:'Nigiri Salmon', points:100, img:'images/salmon-nigiri.jpg', rare:false},
  {emoji:'🍙', name:'Onigiri', points:90, img:'images/onigiri.jpg', rare:false},
  {emoji:'🍤', name:'Ebi Tempura', points:120, img:'images/shrimp.jpg', rare:false},
  {emoji:'🥢', name:'Sushi Roll', points:110, img:'images/rolls.jpg', rare:false},
  {emoji:'🍱', name:'Bento Sushi', points:130, img:'images/bento.jpg', rare:false},
  {emoji:'🦐', name:'Prawn Special', points:140, img:'images/shrimp.jpg', rare:false},
  {emoji:'🐟', name:'Tuna Nigiri', points:115, img:'images/tuna-nigiri.jpg', rare:false},
  {emoji:'🥑', name:'Avocado Roll', points:105, img:'images/avocado-roll.jpg', rare:false},
  {emoji:'✨', name:'Golden Wasabi Special', points:220, img:'images/golden.jpg', rare:true},
  {emoji:'🌟', name:'Starry Night Roll', points:200, img:'images/rolls.jpg', rare:true}
];

let score=0, level=1, combo=0, time=60, playing=false, paused=false, target=null;
let found = JSON.parse(localStorage.getItem('eatstimeFound')||'[]');
let best = Number(localStorage.getItem('eatstimeBest')||0);
let timerInt=null, soundOn=true, correctCount=0, maxCombo=0, difficulty='normal';
let powerUp=null, powerTimer=0, scoreHistory=JSON.parse(localStorage.getItem('eatstimeHistory')||'[]');
let doubleActive=0;

const $ = s => document.querySelector(s);

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type){
  if(!soundOn) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.connect(g); g.connect(audioCtx.destination);
  if(type==='correct'){ o.frequency.value=660; g.gain.setValueAtTime(0.12, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime+0.18); }
  else if(type==='wrong'){ o.frequency.value=180; g.gain.setValueAtTime(0.1, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime+0.25); }
  else if(type==='level'){ o.frequency.value=880; g.gain.setValueAtTime(0.14, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime+0.35); }
  else if(type==='power'){ o.frequency.value=520; g.gain.setValueAtTime(0.15, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime+0.4); }
  o.start(); o.stop(audioCtx.currentTime + 0.4);
}

function getImg(s){
  return `<img src="${s.img}" alt="${s.name}" class="sushi-img" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"> <span class="emoji-fallback" style="display:none">${s.emoji}</span>`;
}

function renderCollection(){
  $('#sushiGrid').innerHTML = sushi.map(s => `
    <div class="sushi-card ${found.includes(s.name)?'':'locked'} ${s.rare?'rare':''}">
      <div class="emoji">${found.includes(s.name) ? getImg(s) : '???'}</div>
      <b>${found.includes(s.name)?s.name:'???'}</b>
      <small>${found.includes(s.name)?'Ditemukan':'Belum ditemukan'}</small>
    </div>`).join('');
  $('#collectionCount').textContent = `${found.length} / ${sushi.length} ditemukan`;
}

function randomTarget(){
  // Higher chance for rare on high combo
  let pool = sushi;
  if(combo >= 8 && Math.random() < 0.35){
    pool = sushi.filter(s => s.rare);
    if(pool.length === 0) pool = sushi;
  }
  target = pool[Math.floor(Math.random()*pool.length)];
  $('#targetEmoji').innerHTML = getImg(target);
  $('#orderName').textContent = target.name + (target.rare ? ' ✨ RARE' : '');
  $('#orderHint').textContent = target.rare ? 'Sushi langka! Poin besar!' : `Tangkap ${target.name} sebelum waktunya habis.`;
  renderBoard();
}

function renderBoard(){
  let options = [target];
  while(options.length < 6){
    let s = sushi[Math.floor(Math.random()*sushi.length)];
    if(!options.includes(s)) options.push(s);
  }
  options.sort(()=>Math.random()-0.5);
  $('#conveyor').innerHTML = options.map(s => `
    <button class="sushi-button" data-name="${s.name}">
      ${getImg(s)}
      <small>${s.name}</small>
    </button>`).join('');
}

function update(){
  $('#score').textContent = score;
  $('#level').textContent = level;
  $('#combo').textContent = 'x'+combo;
  $('#timer').textContent = Math.max(0, Math.floor(time));
  $('#timerFill').style.width = (time/60*100)+'%';
  $('#missionFill').style.width = Math.min(100, correctCount*10)+'%';
  $('#missionText').textContent = `${Math.min(correctCount,10)} / 10 sushi berhasil`;
  $('#missionTitle').textContent = correctCount>=10 ? 'Misi selesai! 🎉' : 'Tangkap 10 sushi';
  if(powerUp){
    $('#powerStatus').textContent = powerUp === 'freeze' ? `⏳ Freeze: ${powerTimer}s` : `⚡ x2: ${doubleActive}x`;
    $('#powerStatus').style.display = 'block';
  } else {
    $('#powerStatus').style.display = 'none';
  }
  renderAchievements();
}

function startGame(){
  score=0; level=1; combo=0; maxCombo=0; time=60; correctCount=0;
  playing=true; paused=false; powerUp=null; doubleActive=0; powerTimer=0;
  difficulty = $('#difficulty') ? $('#difficulty').value : 'normal';
  $('#startBtn').textContent = 'Ulangi Game ↻';
  $('#pauseBtn').disabled = false;
  $('#pauseBtn').textContent = '⏸ Jeda';
  randomTarget(); update();
  clearInterval(timerInt);
  timerInt = setInterval(()=>{
    if(!playing || paused) return;
    if(powerUp === 'freeze' && powerTimer > 0){
      powerTimer--;
      if(powerTimer <= 0) powerUp = null;
    } else {
      time -= (difficulty === 'hard' ? 1.15 : 1);
    }
    if(time <= 0) endGame();
    update();
  }, 1000);
  toast('Game dimulai! Cari sushi yang diminta 🍣');
}

function endGame(){
  playing = false;
  clearInterval(timerInt);
  $('#pauseBtn').disabled = true;
  if(score > best){
    best = score;
    localStorage.setItem('eatstimeBest', best);
    $('#bestScore').textContent = best;
  }
  scoreHistory.unshift({score, combo:maxCombo, date:new Date().toLocaleDateString('id-ID')});
  scoreHistory = scoreHistory.slice(0,5);
  localStorage.setItem('eatstimeHistory', JSON.stringify(scoreHistory));
  $('#finalScore').textContent = score;
  let title = score>=2000 ? 'Sushi Sensei! 🏆' : score>=1000 ? 'Cepat juga! 🔥' : 'Nice try, Sushi Rookie!';
  $('#resultTitle').textContent = title;
  $('#resultText').textContent = `Kamu berhasil menangkap ${correctCount} sushi. Kombo tertinggi: x${maxCombo}`;
  $('#resultIcon').textContent = score>=2000 ? '🏆' : score>=1000 ? '🍣' : '🥢';
  $('#resultModal').classList.add('show');
  renderHistory();
  renderAchievements();
}

function activatePower(){
  const types = ['freeze', 'double'];
  powerUp = types[Math.floor(Math.random()*types.length)];
  if(powerUp === 'freeze'){
    powerTimer = 5;
    toast('⏳ Time Freeze aktif 5 detik!');
  } else {
    doubleActive = 3;
    toast('⚡ Score x2 untuk 3 sushi berikutnya!');
  }
  playSound('power');
}

function clickSushi(name){
  if(!playing || paused) return;
  if(name === target.name){
    combo++;
    if(combo > maxCombo) maxCombo = combo;
    correctCount++;
    let gain = target.points + combo * 12;
    if(difficulty === 'hard') gain = Math.floor(gain * 1.25);
    if(difficulty === 'easy') gain = Math.floor(gain * 0.9);
    if(target.rare) gain = Math.floor(gain * 1.6);
    if(doubleActive > 0){
      gain *= 2;
      doubleActive--;
      if(doubleActive <= 0) powerUp = null;
    }
    score += gain;
    time = Math.min(60, time + (difficulty === 'easy' ? 4 : 2.5));
    playSound('correct');

    if(!found.includes(target.name)){
      found.push(target.name);
      localStorage.setItem('eatstimeFound', JSON.stringify(found));
      renderCollection();
    }

    if(combo % 5 === 0){
      level++;
      time = Math.min(60, time + 4);
      playSound('level');
      toast(`LEVEL ${level}! Kombo panas 🔥`);
    } else {
      toast(`Benar! +${gain} poin`);
    }

    // Power-up chance
    if(combo >= 4 && Math.random() < 0.28 && !powerUp){
      activatePower();
    }

    randomTarget();
  } else {
    combo = 0;
    doubleActive = 0;
    powerUp = null;
    let penalty = difficulty === 'hard' ? 7 : 4.5;
    time = Math.max(0, time - penalty);
    playSound('wrong');
    toast('Salah! Kombo putus');
    if(time <= 0) endGame();
  }
  update();
}

function renderHistory(){
  const el = $('#scoreHistory');
  if(!el) return;
  if(!scoreHistory.length){ el.innerHTML = '<small>Belum ada riwayat</small>'; return; }
  el.innerHTML = scoreHistory.map((h,i)=>`<div style="display:flex;justify-content:space-between;font-size:13px;padding:4px 0"><span>${i+1}. ${h.score} pts</span><small>x${h.combo}</small></div>`).join('');
}

function renderAchievements(){
  const list = $('#achievementList');
  if(!list) return;
  const ach = [
    {id:'first', name:'First Catch', unlocked: correctCount>=1 || found.length>0},
    {id:'combo5', name:'Combo x5', unlocked: maxCombo>=5},
    {id:'combo10', name:'Combo Master x10', unlocked: maxCombo>=10},
    {id:'score1000', name:'1000 Poin', unlocked: best>=1000},
    {id:'collector', name:'Sushi Collector', unlocked: found.length>=8},
    {id:'rare', name:'Rare Hunter', unlocked: found.some(n => sushi.find(s=>s.name===n)?.rare)},
    {id:'sensei', name:'Sushi Sensei', unlocked: best>=2000}
  ];
  list.innerHTML = ach.map(a=>`<div>${a.unlocked?'✅':'⬜'} ${a.name}</div>`).join('');
}

// Events
$('#conveyor').addEventListener('click', e => {
  let b = e.target.closest('[data-name]');
  if(b) clickSushi(b.dataset.name);
});
$('#startBtn').onclick = startGame;
$('#playAgain').onclick = () => { $('#resultModal').classList.remove('show'); startGame(); };
$('#shareBtn').onclick = () => {
  const text = `Aku baru main Sushi Rush di eatstime!\nSkor: ${score}\nKombo tertinggi: x${maxCombo}\nCoba juga: https://sushirush.madebynisa.my.id/`;
  if(navigator.share){
    navigator.share({title:'Sushi Rush Score', text}).catch(()=>{});
  } else {
    navigator.clipboard.writeText(text).then(()=>toast('Skor disalin!')).catch(()=>alert(text));
  }
};
$('#pauseBtn').onclick = () => {
  if(!playing) return;
  paused = !paused;
  $('#pauseBtn').textContent = paused ? '▶ Lanjut' : '⏸ Jeda';
  toast(paused ? 'Game dijeda' : 'Game dilanjutkan');
};
$('#howBtn').onclick = () => $('#howModal').classList.add('show');
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $('#'+b.dataset.close).classList.remove('show'));
document.querySelector('.modal-start').onclick = () => { $('#howModal').classList.remove('show'); startGame(); };
$('#soundBtn').onclick = () => {
  soundOn = !soundOn;
  $('#soundBtn').textContent = soundOn ? '🔊' : '🔇';
  toast(soundOn ? 'Suara aktif' : 'Suara nonaktif');
};

function toast(m){
  let t = $('#toast');
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(window.tt);
  window.tt = setTimeout(()=>t.classList.remove('show'), 1800);
}

document.addEventListener('keydown', e => {
  if(!playing || paused) return;
  const num = parseInt(e.key);
  if(num >= 1 && num <= 6){
    const buttons = document.querySelectorAll('.sushi-button');
    if(buttons[num-1]) buttons[num-1].click();
  }
  if(e.key === ' ') { e.preventDefault(); $('#pauseBtn').click(); }
});

// Init
$('#bestScore').textContent = best;
renderCollection();
renderHistory();
renderAchievements();
