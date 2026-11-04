const sushi=[
{emoji:'🍣',name:'Nigiri Salmon',points:100},
{emoji:'🍙',name:'Onigiri',points:90},
{emoji:'🍤',name:'Ebi Tempura',points:120},
{emoji:'🥢',name:'Sushi Roll',points:110},
{emoji:'🍱',name:'Bento Sushi',points:130},
{emoji:'🦐',name:'Prawn Special',points:140},
{emoji:'🐟',name:'Tuna Nigiri',points:115},
{emoji:'🥑',name:'Avocado Roll',points:105},
{emoji:'🌶️',name:'Spicy Salmon',points:125}
];

let score=0,level=1,combo=0,time=60,playing=false,paused=false,target=null,found=JSON.parse(localStorage.getItem('eatstimeFound')||'[]'),best=Number(localStorage.getItem('eatstimeBest')||0),timerInt=null,soundOn=true,correctCount=0,maxCombo=0,difficulty='normal',powerUp=null,scoreHistory=JSON.parse(localStorage.getItem('eatstimeHistory')||'[]');
const $=s=>document.querySelector(s);

// Simple sound using Web Audio
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type){
  if(!soundOn) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.connect(g); g.connect(audioCtx.destination);
  if(type==='correct'){ o.frequency.value=600; g.gain.setValueAtTime(0.1, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime+0.15); }
  else if(type==='wrong'){ o.frequency.value=200; g.gain.setValueAtTime(0.1, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime+0.2); }
  else if(type==='level'){ o.frequency.value=800; g.gain.setValueAtTime(0.12, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime+0.3); }
  o.start(); o.stop(audioCtx.currentTime + 0.3);
}

function renderCollection(){
  $('#sushiGrid').innerHTML=sushi.map(s=>`<div class="sushi-card ${found.includes(s.name)?'':'locked'}"><div class="emoji">${s.emoji}</div><b>${found.includes(s.name)?s.name:'???'}</b><small>${found.includes(s.name)?'Ditemukan':'Belum ditemukan'}</small></div>`).join('');
  $('#collectionCount').textContent=`${found.length} / ${sushi.length} ditemukan`;
}
function randomTarget(){target=sushi[Math.floor(Math.random()*sushi.length)];$('#targetEmoji').textContent=target.emoji;$('#orderName').textContent=target.name;$('#orderHint').textContent=`Tangkap ${target.name} sebelum waktunya habis.`;renderBoard()}
function renderBoard(){
  let options=[target];
  while(options.length<6){let s=sushi[Math.floor(Math.random()*sushi.length)];if(!options.includes(s))options.push(s)}
  options.sort(()=>Math.random()-.5);
  $('#conveyor').innerHTML=options.map(s=>`<button class="sushi-button" data-name="${s.name}"><span>${s.emoji}</span><small>${s.name}</small></button>`).join('');
}
function update(){
 $('#score').textContent=score;$('#level').textContent=level;$('#combo').textContent='x'+combo;$('#timer').textContent=Math.max(0,time);
 $('#timerFill').style.width=(time/60*100)+'%';
 $('#missionFill').style.width=Math.min(100,correctCount*10)+'%';
 $('#missionText').textContent=`${Math.min(correctCount,10)} / 10 sushi berhasil`;
 $('#missionTitle').textContent=correctCount>=10?'Misi selesai! 🎉':'Tangkap 10 sushi';
 renderAchievements();
}
function startGame(){
 score=0;level=1;combo=0;maxCombo=0;time=60;correctCount=0;playing=true;paused=false;powerUp=null;
 difficulty = $('#difficulty').value;
 $('#startBtn').textContent='Ulangi Game ↻';$('#pauseBtn').disabled=false;$('#pauseBtn').textContent='⏸ Jeda';
 randomTarget();update();clearInterval(timerInt);
 timerInt=setInterval(()=>{if(!playing||paused)return;time--;if(time<=0)endGame();update()},1000);
 toast('Game dimulai! Cari sushi yang diminta 🍣');
}
function endGame(){
 playing=false;clearInterval(timerInt);$('#pauseBtn').disabled=true;
 if(score>best){best=score;localStorage.setItem('eatstimeBest',best);$('#bestScore').textContent=best}
 scoreHistory.unshift({score,combo:maxCombo,date:new Date().toLocaleDateString('id-ID')});
 scoreHistory = scoreHistory.slice(0,5);
 localStorage.setItem('eatstimeHistory', JSON.stringify(scoreHistory));
 $('#finalScore').textContent=score;
 let title=score>=1500?'Sushi Sensei! 🏆':score>=700?'Cepat juga! 🔥':'Nice try, Sushi Rookie!';
 $('#resultTitle').textContent=title;
 $('#resultText').textContent=`Kamu berhasil menangkap ${correctCount} sushi. Kombo tertinggi: x${maxCombo}`;
 $('#resultIcon').textContent=score>=1500?'🏆':score>=700?'🍣':'🥢';
 $('#resultModal').classList.add('show');
 checkAchievements();
 renderHistory();
}
function clickSushi(name){
 if(!playing||paused)return;
 if(name===target.name){
   combo++; if(combo>maxCombo) maxCombo=combo;
   correctCount++;
   let gain=target.points+combo*10;
   if(difficulty==='hard') gain = Math.floor(gain*1.2);
   if(powerUp==='double') gain *= 2;
   score+=gain;
   time=Math.min(60,time+(difficulty==='easy'?3:2));
   playSound('correct');
   // Chance for power-up
   if(combo>=5 && Math.random()<0.3 && !powerUp){
     powerUp = Math.random()<0.5 ? 'double' : 'time';
     toast(powerUp==='double' ? '🔥 DOUBLE POINTS!' : '⏱️ +5 detik!');
     if(powerUp==='time') time = Math.min(60, time+5);
     setTimeout(()=>{powerUp=null}, 5000);
   }
   if(combo%5===0){level++;time=Math.min(60,time+3);playSound('level');toast(`LEVEL ${level}! Kombo panas 🔥`)} else toast(`Benar! +${gain} poin`);
   if(!found.includes(name)){found.push(name);localStorage.setItem('eatstimeFound',JSON.stringify(found));renderCollection()}
   randomTarget();
 }else{
   combo=0;
   let penalty = difficulty==='hard'?6:4;
   time=Math.max(0,time-penalty);
   playSound('wrong');
   toast('Ups! Itu bukan pesanan 😅');
   if(time<=0)endGame(); else renderBoard();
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
    {id:'score500', name:'500 Poin', unlocked: best>=500},
    {id:'collector', name:'Sushi Collector', unlocked: found.length>=6},
    {id:'sensei', name:'Sushi Sensei', unlocked: best>=1500}
  ];
  list.innerHTML = ach.map(a=>`<div>${a.unlocked?'✅':'⬜'} ${a.name}</div>`).join('');
}
function checkAchievements(){
  // already handled in render
}

$('#conveyor').addEventListener('click',e=>{let b=e.target.closest('[data-name]');if(b)clickSushi(b.dataset.name)});
$('#startBtn').onclick=startGame;
$('#playAgain').onclick=()=>{$('#resultModal').classList.remove('show');startGame()};
$('#shareBtn').onclick=()=>{
  const text = `Aku baru main Sushi Rush di eatstime!\nSkor: ${score}\nKombo tertinggi: x${maxCombo}\nCoba juga: https://sushirush.madebynisa.my.id/`;
  if(navigator.share){
    navigator.share({title:'Sushi Rush Score', text}).catch(()=>{});
  } else {
    navigator.clipboard.writeText(text).then(()=>toast('Skor disalin!')).catch(()=>alert(text));
  }
};
$('#pauseBtn').onclick=()=>{if(!playing)return;paused=!paused;$('#pauseBtn').textContent=paused?'▶ Lanjut':'⏸ Jeda';toast(paused?'Game dijeda':'Game dilanjutkan')};
$('#howBtn').onclick=()=>$('#howModal').classList.add('show');
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$('#'+b.dataset.close).classList.remove('show'));
document.querySelector('.modal-start').onclick=()=>{$('#howModal').classList.remove('show');startGame()};
$('#soundBtn').onclick=()=>{soundOn=!soundOn;$('#soundBtn').textContent=soundOn?'🔊':'🔇';toast(soundOn?'Suara aktif':'Suara nonaktif')};
function toast(m){let t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(window.tt);window.tt=setTimeout(()=>t.classList.remove('show'),1700)}
// Keyboard support (1-6 for sushi positions)
document.addEventListener('keydown', e => {
  if(!playing || paused) return;
  const num = parseInt(e.key);
  if(num >= 1 && num <= 6){
    const buttons = document.querySelectorAll('.sushi-button');
    if(buttons[num-1]) buttons[num-1].click();
  }
  if(e.key === ' ') { e.preventDefault(); $('#pauseBtn').click(); }
});