{
const $=id=>document.getElementById(id);
const CATS=[
 {k:'1',n:'Einser',s:'up'},{k:'2',n:'Zweier',s:'up'},{k:'3',n:'Dreier',s:'up'},
 {k:'4',n:'Vierer',s:'up'},{k:'5',n:'Fünfer',s:'up'},{k:'6',n:'Sechser',s:'up'},
 {k:'p3',n:'Dreierpasch',s:'low'},{k:'p4',n:'Viererpasch',s:'low'},{k:'fh',n:'Full House',s:'low'},
 {k:'ks',n:'Kleine Straße',s:'low'},{k:'gs',n:'Große Straße',s:'low'},{k:'p5',n:'Würfelpoker',s:'low'},{k:'ch',n:'Chance',s:'low'}];
const NAME=Object.fromEntries(CATS.map(c=>[c.k,c.n]));
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const ORIENT={1:[0,0],6:[0,180],3:[0,-90],4:[0,90],2:[-90,0],5:[90,0]};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const rnd=()=>1+Math.floor(Math.random()*6);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const fmt=n=>(Math.round(n*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
const score=WPSolver.score;

const prefs=Object.assign({snd:true,hap:true,plus:false,tip:false,tab:'game',me:'Ich'},store.get('wp-prefs')||{});
const savePrefs=()=>store.set('wp-prefs',prefs);

/* ---------- Spielstand ----------
   Klassisch ('wp-game') und Extras ('wp-game-plus') sind getrennte Spiele.
   Ein Spiel hat immer eine Spielerliste; klassisch ist es genau einer. */
function fresh(names){return{id:uid(),dice:[1,2,3,4,5].map(rnd),held:[0,0,0,0,0],left:3,cur:0,players:names.map(n=>({name:n,sc:{}}))}}
const gameKey=()=>prefs.plus?'wp-game-plus':'wp-game';
function loadGame(){
 let g=store.get(gameKey());
 if(g&&!g.players)g={id:uid(),dice:g.dice,held:g.held,left:g.left,cur:0,players:[{name:prefs.me,sc:g.sc||{}}]};
 return g||fresh([prefs.me]);
}
let st=loadGame(),undoSnap=null,lastReview=null,undoReview=null;
const spins=[0,0,0,0,0],tilt=[0,0,0,0,0];
const sc=()=>st.players[st.cur].sc;
const full=s=>Object.keys(s).length===CATS.length;
const upSum=s=>CATS.filter(c=>c.s==='up').reduce((a,c)=>a+(s[c.k]||0),0);
const lowSum=s=>CATS.filter(c=>c.s==='low').reduce((a,c)=>a+(s[c.k]||0),0);
const bonus=s=>upSum(s)>=63?35:0;
const total=s=>upSum(s)+bonus(s)+lowSum(s);
const multi=()=>prefs.plus&&st.players.length>1;

/* ---------- Würfel bauen ---------- */
const diceEl=$('dice');
diceEl.innerHTML=[0,1,2,3,4].map(i=>`<button class="die" data-i="${i}" aria-label="Würfel ${i+1}"><span class="shadow"></span><span class="lift"><span class="cube">${
 [1,2,3,4,5,6].map(v=>`<span class="f f${v}${v===1?' red':''}">${Array.from({length:9},(_,p)=>`<i class="${PIPS[v].includes(p)?'on':''}"></i>`).join('')}</span>`).join('')
}</span></span><span class="tag">gehalten</span></button>`).join('');
const dieEls=[...diceEl.children];

function orient(i,animate){
 const [x,y]=ORIENT[st.dice[i]],k=spins[i]*360;
 const cube=dieEls[i].querySelector('.cube');
 if(!animate)cube.style.transition='none';
 cube.style.transform=`rotateZ(${tilt[i]}deg) rotateX(${x+k}deg) rotateY(${y+k*(i%2?1:-1)}deg)`;
 if(!animate){cube.offsetWidth;cube.style.transition=''}
}

/* ---------- Block bauen ---------- */
const rowHTML=c=>`<button class="row" id="r-${c.k}" data-k="${c.k}"><span>${c.n}</span><span class="v"></span></button>`;
$('up').innerHTML=CATS.filter(c=>c.s==='up').map(rowHTML).join('');
$('low').innerHTML=CATS.filter(c=>c.s==='low').map(rowHTML).join('');

function render(){
 const rolled=st.left<3,s=sc();
 CATS.forEach(c=>{
  const r=$('r-'+c.k),v=r.querySelector('.v'),done=c.k in s;
  r.className='row';
  if(done){r.classList.add('done');v.textContent=s[c.k]}
  else if(rolled){const p=score(c.k,st.dice);r.classList.add('open');if(!p)r.classList.add('zero');v.textContent=p||'–'}
  else{r.classList.add('idle');v.textContent='·'}
 });
 const u=upSum(s);
 $('bonus').textContent=u>=63?'+35':`${u} / 63`;
 $('bonusbar').style.width=Math.min(100,u/63*100)+'%';
 $('total').textContent=total(s);
 const best=store.get('wp-best');$('best').textContent=!prefs.plus&&best?`Bestwert: ${best}`:'';
 dieEls.forEach((el,i)=>{el.classList.toggle('held',!!st.held[i]);el.classList.toggle('fresh',!rolled);el.setAttribute('aria-pressed',!!st.held[i]);el.setAttribute('aria-label',`Würfel ${i+1}: ${st.dice[i]}${st.held[i]?', gehalten':''}`)});
 const rb=$('roll');
 rb.disabled=st.left===0;
 rb.innerHTML=st.left===0?'Feld wählen<small>keine Würfe mehr</small>':`Würfeln<small>${st.left===3?'3 Würfe übrig':st.left===1?'letzter Wurf':'noch 2 Würfe'}</small>`;
 $('undo').disabled=!undoSnap;
 const who=multi()?`${st.players[st.cur].name}: `:'';
 $('hint').textContent=st.players.every(p=>full(p.sc))?'Spiel vorbei':who+(!rolled?(Object.keys(s).length||multi()?(multi()?'du bist dran – würfeln!':'Neue Runde – würfeln!'):'Tippe auf „Würfeln“, um zu starten'):st.left?'Würfel antippen zum Festhalten':'Wähle ein Feld im Block');
 renderPlayers();renderAdvice();renderReview();
 if(prefs.plus&&!TAB&&!tabErr)loadTable().then(render,()=>{});
 store.set(gameKey(),st);
}

/* ---------- Haptik ---------- */
const hl=document.createElement('label'),hi=document.createElement('input');
hi.type='checkbox';hi.setAttribute('switch','');hl.appendChild(hi);hl.style.display='none';hl.setAttribute('aria-hidden','true');document.body.appendChild(hl);
function buzz(ms){
 if(!prefs.hap)return;
 try{if(typeof navigator.vibrate==='function'&&navigator.vibrate(ms))return}catch(e){}
 try{hl.click()}catch(e){}
}
function buzzPattern(times){times.forEach(t=>t?setTimeout(()=>buzz(14),t):buzz(14))}

/* ---------- Ton ---------- */
let ac=null;
function audio(){if(!prefs.snd)return null;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){ac=null}return ac}
function clack(at,vol=.5,freq=1800){
 const a=audio();if(!a)return;
 const t=a.currentTime+at,len=.05,buf=a.createBuffer(1,a.sampleRate*len,a.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,4);
 const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
 s.buffer=buf;f.type='bandpass';f.frequency.value=freq*(0.8+Math.random()*.4);f.Q.value=3;g.gain.value=vol;
 s.connect(f).connect(g).connect(a.destination);s.start(t);
}
function chime(){const a=audio();if(!a)return;[523,659,784,1047].forEach((fr,i)=>{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.09;o.type='triangle';o.frequency.value=fr;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.18,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.55)})}

/* ---------- Konfetti ---------- */
const cv=$('fx'),cx=cv.getContext('2d');let parts=[],raf=0;
function confetti(n=140){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const dpr=devicePixelRatio||1;cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
 const cols=['#e0ac45','#f2c766','#fbf6ec','#c8324c','#8a2438'];
 for(let i=0;i<n;i++)parts.push({x:innerWidth/2,y:innerHeight*.3,vx:(Math.random()-.5)*14,vy:-Math.random()*13-4,r:Math.random()*6+4,a:Math.random()*6,va:(Math.random()-.5)*.4,c:cols[i%cols.length],life:0});
 if(!raf)raf=requestAnimationFrame(tickFx);
}
function tickFx(){
 cx.clearRect(0,0,innerWidth,innerHeight);
 parts.forEach(p=>{p.vy+=.35;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;p.life++;cx.save();cx.translate(p.x,p.y);cx.rotate(p.a);cx.fillStyle=p.c;cx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);cx.restore()});
 parts=parts.filter(p=>p.y<innerHeight+40&&p.life<240);
 raf=parts.length?requestAnimationFrame(tickFx):0;
 if(!raf)cx.clearRect(0,0,innerWidth,innerHeight);
}
let tt;function toast(t,ms=1600){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('show'),ms)}

/* ---------- Aktionen ---------- */
function roll(){
 if(st.left===0)return;
 audio();
 if(st.left<3)rateNow({keep:st.dice.filter((_,i)=>st.held[i])});
 undoSnap=null;
 st.dice=st.dice.map((v,i)=>st.held[i]?v:rnd());
 st.left--;
 st.dice.forEach((v,i)=>{
  if(st.held[i])return;
  spins[i]+=2+Math.floor(Math.random()*2);tilt[i]=Math.round((Math.random()-.5)*16);
  const el=dieEls[i];el.classList.remove('hop');el.offsetWidth;el.classList.add('hop');
  orient(i,true);
 });
 buzzPattern([0,180,420,640]);
 [0,.12,.2,.35,.42,.62,.75].forEach((t,j)=>clack(t,j<3?.55:.35,j<3?1600:2200));
 render();
 const s=sc();
 setTimeout(()=>{
  const c=[0,0,0,0,0,0,0];st.dice.forEach(v=>c[v]++);
  if(c.includes(5)&&!('p5' in s)){toast('Würfelpoker!');confetti(180);chime();buzzPattern([0,90,180])}
  else if(score('gs',st.dice)&&!('gs' in s))toast('Große Straße!');
  else if(score('fh',st.dice)&&!('fh' in s))toast('Full House!');
 },950);
}
function hold(i){
 if(st.left===3)return;
 st.held[i]=st.held[i]?0:1;buzz(10);clack(0,.25,2600);render();
}
function pick(k){
 const s=sc();
 if(st.left===3||k in s)return;
 undoSnap=clone(st);undoReview=lastReview;
 rateNow({pick:k});
 const v=score(k,st.dice),upBefore=upSum(s),name=st.players[st.cur].name;
 s[k]=v;st.left=3;st.held=[0,0,0,0,0];
 const switched=multi();
 if(switched)st.cur=(st.cur+1)%st.players.length;
 const r=$('r-'+k);r.classList.remove('flash');r.offsetWidth;
 render();if(!switched)r.classList.add('flash');
 if(v){buzzPattern([0,80]);chime()}else buzz(20);
 const gotBonus=upBefore<63&&upSum(s)>=63;
 if(gotBonus){toast(switched?`${name}: Bonus +35!`:'Bonus +35!');confetti(90)}
 if(st.players.every(p=>full(p.sc)))setTimeout(finish,700);
 else if(switched){const g=st.id,c=st.cur;setTimeout(()=>{if(st.id===g&&st.cur===c&&st.left===3&&!$('v-game').hidden)toast(`${st.players[c].name} ist dran`)},gotBonus?1700:250)}
}
function undo(){if(!undoSnap)return;st=undoSnap;undoSnap=null;lastReview=undoReview;buzz(10);render()}

/* ---------- Historie ---------- */
const hist=()=>store.get('wp-hist')||[],MAXHIST=3000;
function record(players,src,id,note){
 const h=hist();if(h.some(e=>e.id===id))return;
 h.unshift({id,t:Date.now(),src,p:players.map(p=>Object.assign({n:p.name,sc:p.sc,tot:total(p.sc)},p.ev&&p.ev.n?{ev:p.ev}:{})),note:note||''});
 store.set('wp-hist',h.slice(0,MAXHIST));
 if(typeof renderBackup==='function')renderBackup();
}
// Notiz (Ort, Besonderheiten) zu einem gespeicherten Spiel
const noteOf=id=>(hist().find(e=>e.id===id)||{}).note||'';
function setNote(id,text){const h=hist(),g=h.find(e=>e.id===id);if(!g)return;g.note=text.slice(0,500);store.set('wp-hist',h)}
const noteLine=n=>n.trim().split('\n')[0];
function leaderboard(){
 const all=[];hist().forEach(g=>g.p.forEach(p=>all.push({n:p.n,tot:p.tot,t:g.t,src:g.src})));
 return all.sort((a,b)=>b.tot-a.tot||a.t-b.t);
}

function finish(){
 const isNew=!st.recorded;
 record(st.players,prefs.plus?'plus':'classic',st.id);st.recorded=true;store.set(gameKey(),st);
 undoSnap=null;
 const rank=$('rank');
 if(!prefs.plus){
  const t=total(sc()),best=store.get('wp-best')||0;
  $('final').textContent=t;
  $('finalmsg').textContent=t>best?(best?`Neuer Bestwert! Vorher: ${best}`:'Dein erster Bestwert!'):`Bestwert: ${best}`;
  if(t>best){store.set('wp-best',t);confetti(200);chime()}
  rank.hidden=true;
 }else{
  const ps=st.players.map(p=>({n:p.name,t:total(p.sc),ev:p.ev})).sort((a,b)=>b.t-a.t);
  $('final').textContent=ps[0].t;
  if(ps.length>1){
   const winners=ps.filter(p=>p.t===ps[0].t);
   $('finalmsg').textContent=winners.length>1?`Unentschieden: ${winners.map(p=>p.n).join(' & ')}`:`${ps[0].n} gewinnt!`;
   rank.innerHTML=ps.map(p=>`<li><span>${esc(p.n)}${p.ev&&p.ev.n?`<small>${esc(evShort(p.ev))}</small>`:''}</span><b>${p.t}</b></li>`).join('');rank.hidden=false;
  }else{
   const lb=leaderboard(),pos=lb.findIndex(e=>e.tot===ps[0].t)+1;
   $('finalmsg').textContent=(pos===1?'Platz 1 der Bestenliste!':`Platz ${pos} der Bestenliste`)+(ps[0].ev&&ps[0].ev.n?` · ${evShort(ps[0].ev)}`:'');
   rank.hidden=true;
  }
  if(isNew){confetti(200);chime()}
 }
 $('overnote').hidden=!prefs.plus;$('overnote').value=noteOf(st.id);
 $('over').classList.add('show');
}
function newGame(names){st=fresh(names||st.players.map(p=>p.name));undoSnap=null;lastReview=null;$('over').classList.remove('show');st.dice.forEach((_,i)=>orient(i,false));render()}

$('roll').addEventListener('click',roll);
$('undo').addEventListener('click',undo);
$('again').addEventListener('click',()=>{buzz(10);newGame()});
$('overnote').addEventListener('input',e=>setNote(st.id,e.target.value));
diceEl.addEventListener('click',e=>{const d=e.target.closest('.die');if(d)hold(+d.dataset.i)});
document.querySelector('.sheet').addEventListener('click',e=>{const r=e.target.closest('.row');if(r)pick(r.dataset.k)});
function setPref(k,btn){prefs[k]=!prefs[k];btn.setAttribute('aria-pressed',prefs[k]);savePrefs();if(k==='hap'&&prefs.hap)buzz(12)}
$('snd').addEventListener('click',e=>setPref('snd',e.currentTarget));
$('hap').addEventListener('click',e=>setPref('hap',e.currentTarget));
$('snd').setAttribute('aria-pressed',prefs.snd);$('hap').setAttribute('aria-pressed',prefs.hap);

/* ---------- Extras: Modus und Tabs ---------- */
function applyMode(){
 $('mode').setAttribute('aria-pressed',prefs.plus);
 $('tabs').hidden=!prefs.plus;$('players').hidden=!prefs.plus;$('tip').hidden=!prefs.plus;
 $('tip').setAttribute('aria-pressed',prefs.tip);
 showTab(prefs.plus?prefs.tab:'game');
}
function setMode(on){
 store.set(gameKey(),st);
 prefs.plus=on;savePrefs();
 st=loadGame();undoSnap=null;lastReview=null;$('over').classList.remove('show');
 st.dice.forEach((_,i)=>orient(i,false));
 applyMode();render();buzz(10);
 if(st.players.every(p=>full(p.sc)))finish();
}
$('mode').addEventListener('click',()=>setMode(!prefs.plus));
function showTab(t){
 ['game','pad','hist','top'].forEach(v=>{$('v-'+v).hidden=v!==t});
 document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));
 if(t==='pad')renderPad();if(t==='hist')renderHist();if(t==='top')renderTop();
 renderBackup();
}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;prefs.tab=b.dataset.tab;savePrefs();buzz(8);showTab(prefs.tab)});

/* ---------- Extras: Spieler ---------- */
function renderPlayers(){
 if(!prefs.plus)return;
 $('players').innerHTML=st.players.map((p,i)=>`<span class="chip${i===st.cur&&st.players.length>1?' on':''}">${esc(p.name)} <b>${total(p.sc)}</b></span>`).join('')
  +`<button class="chip add" id="newgame">Neues Spiel</button>`;
}
$('players').addEventListener('click',e=>{
 if(!e.target.closest('#newgame'))return;
 const running=st.players.some(p=>Object.keys(p.sc).length)&&!st.players.every(p=>full(p.sc));
 if(running&&!confirm('Laufendes Spiel abbrechen? Es wird nicht in der Historie gespeichert.'))return;
 openSetup('Neues Spiel',st.players.map(p=>p.name),names=>newGame(names));
});

let setupCb=null;
function openSetup(title,names,cb){
 $('setupt').textContent=title;setupCb=cb;
 $('names').innerHTML='';(names.length?names:[prefs.me]).forEach(addName);
 $('setup').classList.add('show');
}
function addName(v){
 const box=$('names');if(box.children.length>=6)return;
 const d=document.createElement('div');d.className='nm';
 d.innerHTML=`<input maxlength="16" autocomplete="off" aria-label="Name"><button class="btn" aria-label="Spieler entfernen">✕</button>`;
 d.querySelector('input').value=v||`Spieler ${box.children.length+1}`;
 box.appendChild(d);$('addp').disabled=box.children.length>=6;
}
$('names').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&$('names').children.length>1){b.parentElement.remove();$('addp').disabled=false}});
$('addp').addEventListener('click',()=>{addName('');const ins=$('names').querySelectorAll('input');ins[ins.length-1].select()});
$('setupx').addEventListener('click',()=>$('setup').classList.remove('show'));
$('go').addEventListener('click',()=>{
 const names=[...$('names').querySelectorAll('input')].map((i,n)=>i.value.trim()||`Spieler ${n+1}`);
 prefs.me=names[0];savePrefs();
 $('setup').classList.remove('show');buzz(10);
 if(setupCb)setupCb(names);
});

/* ---------- Extras: Tipp (optimale Strategie) ---------- */
let TAB=null,tabP=null,tabErr=false;
function loadTable(){
 if(!tabP)tabP=fetch('strategy.bin').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()})
  .then(b=>{TAB=new Uint16Array(b);tabErr=false}).catch(e=>{tabP=null;tabErr=true;throw e});
 return tabP;
}
const E=i=>TAB[i]/WPSolver.SCALE;
const faces=a=>a.slice().sort((x,y)=>y-x).join(' · ');
// Ergebnis: {main, sub, keep (Würfelwerte oder null), pickK}
function adviceFor(s,dice,left){
 const base=total(s);
 if(left===3){
  const ev=WPSolver.expected(s,E);
  return{main:'Würfeln',sub:`Erwarteter Endstand bei bestem Spiel: Ø ${fmt(base+ev)}`};
 }
 const a=WPSolver.advise(s,dice,left,E);
 const opt=[];
 if(a.keeps)a.keeps.forEach(k=>opt.push(k.keep.length===5?{pick:a.picks[0],v:k.v}:{keep:k.keep,v:k.v}));
 else a.picks.forEach(p=>opt.push({pick:p,v:p.v}));
 // „alle behalten“ und „jetzt eintragen“ sind dasselbe – Dubletten raus
 const seen=new Set(),list=opt.filter(o=>{const id=o.pick?'p':o.keep.join('');if(seen.has(id))return false;seen.add(id);return true});
 const say=o=>o.pick?`${NAME[o.pick.k]} eintragen (${o.pick.pts})`:o.keep.length?`${faces(o.keep)} behalten`:'alle neu würfeln';
 const b=list[0],alt=list[1];
 return{
  main:'Tipp: '+(b.pick?say(b):b.keep.length?`${faces(b.keep)} behalten, Rest neu würfeln`:'alle neu würfeln'),
  sub:`Ø Endstand ${fmt(base+b.v)}`+(alt?` · danach: ${say(alt)} (−${fmt(b.v-alt.v)})`:''),
  keep:b.keep||null,pickK:b.pick?b.pick.k:null,pickPts:b.pick?b.pick.pts:null};
}
// Welche Würfel (Positionen) entsprechen den Werten? Gehaltene zuerst.
function keepPositions(dice,keep,held){
 const pos=[],used=new Set();
 keep.forEach(v=>{
  let i=dice.findIndex((d,j)=>d===v&&!used.has(j)&&held&&held[j]);
  if(i<0)i=dice.findIndex((d,j)=>d===v&&!used.has(j));
  used.add(i);pos.push(i);
 });
 return pos;
}
/* ---------- Extras: Zugbewertung ---------- */
// Vergleicht einen Zug mit dem besten Zug. choice: {keep:[Würfelwerte]} oder {pick:'fh'}
function rateMove(s,dice,left,choice){
 if(!TAB||full(s)||left>2)return null;
 const a=WPSolver.advise(s,dice,left,E),best=a.keeps?a.keeps[0]:a.picks[0];
 let v;
 if(choice.pick){const p=a.picks.find(x=>x.k===choice.pick);if(!p)return null;v=p.v}
 else{const key=choice.keep.slice().sort((x,y)=>x-y).join(''),k=a.keeps.find(x=>x.keep.join('')===key);if(!k)return null;v=k.v}
 const loss=Math.max(0,best.v-v);
 const bestTxt=a.keeps&&best.keep.length<5?(best.keep.length?`${faces(best.keep)} behalten`:'alle neu würfeln'):`${NAME[a.picks[0].k]} eintragen (${a.picks[0].pts})`;
 const mine=choice.pick?`${NAME[choice.pick]} eingetragen (${score(choice.pick,dice)})`:choice.keep.length?`${faces(choice.keep)} behalten`:'alle neu gewürfelt';
 return{loss,ok:loss<0.05,best:bestTxt,mine};
}
// Bewertung beim Spieler sammeln: Züge, davon beste, verlorene Punkte, die 3 größten Fehler
function addEval(pl,r){
 if(!r)return;
 const ev=pl.ev||(pl.ev={n:0,opt:0,lost:0,worst:[]});
 ev.n++;if(r.ok)ev.opt++;else{ev.lost=Math.round((ev.lost+r.loss)*100)/100;
  ev.worst.push({l:Math.round(r.loss*10)/10,m:r.mine,b:r.best});ev.worst.sort((a,b)=>b.l-a.l);ev.worst=ev.worst.slice(0,3)}
}
function rateNow(choice){
 if(!prefs.plus||!TAB)return;
 const r=rateMove(sc(),st.dice,st.left,choice);if(!r)return;
 addEval(st.players[st.cur],r);lastReview={name:st.players[st.cur].name,r};
}
const evShort=ev=>`${Math.round(ev.opt/ev.n*100)} % beste Züge · ${fmt(ev.lost)} Punkte liegen gelassen`;
function renderReview(){
 const el=$('review'),lr=lastReview;
 el.hidden=!prefs.plus||!lr;
 if(el.hidden)return;
 const who=multi()?`${lr.name}: `:'';
 el.className='review'+(lr.r.ok?' ok':'');
 el.innerHTML=lr.r.ok?`${esc(who)}✓ Bester Zug`:`${esc(who)}−${fmt(lr.r.loss)} Punkte <small>${esc(lr.r.mine)} · besser: ${esc(lr.r.best)}</small>`;
}

let advKeep=null;
function renderAdvice(){
 const box=$('advice'),on=prefs.plus&&prefs.tip;
 dieEls.forEach(el=>{el.classList.remove('adv');el.querySelector('.tag').textContent='gehalten'});
 document.querySelectorAll('.row.adv').forEach(r=>r.classList.remove('adv'));
 advKeep=null;box.hidden=!on;
 if(!on)return;
 if(st.players.every(p=>full(p.sc))){box.hidden=true;return}
 if(!TAB){
  box.innerHTML=tabErr?'Tipp gerade nicht verfügbar<small>Die Strategietabelle konnte nicht geladen werden. Antippen für neuen Versuch.</small>':'Tipp wird berechnet …';
  if(!tabErr)loadTable().then(render,render);
  return;
 }
 const a=adviceFor(sc(),st.dice,st.left);
 box.innerHTML=`${esc(a.main)}<small class="dv">${esc(a.sub)}</small>`;
 if(a.keep&&st.left>0&&st.left<3){
  const pos=keepPositions(st.dice,a.keep,st.held);
  advKeep=[0,1,2,3,4].map(i=>pos.includes(i)?1:0);
  dieEls.forEach((el,i)=>{if(advKeep[i]){el.classList.add('adv');if(!st.held[i])el.querySelector('.tag').textContent='Tipp'}else if(st.held[i])el.querySelector('.tag').textContent='lösen?'});
  if(advKeep.some((h,i)=>h!==st.held[i]))box.querySelector('small').textContent+=' · Antippen übernimmt die Auswahl';
 }
 if(a.pickK)$('r-'+a.pickK).classList.add('adv');
}
$('tip').addEventListener('click',e=>{prefs.tip=!prefs.tip;savePrefs();e.currentTarget.setAttribute('aria-pressed',prefs.tip);buzz(8);render()});
$('advice').addEventListener('click',()=>{
 if(tabErr){tabErr=false;render();return}
 if(advKeep&&advKeep.some((h,i)=>h!==st.held[i])){st.held=advKeep.slice();buzz(10);clack(0,.25,2600);render()}
});

/* ---------- Extras: Notizblock ---------- */
let pad=store.get('wp-pad'),pickCtx=null;
const savePad=()=>store.set('wp-pad',pad);
function padValues(k){
 if('123456'.includes(k))return[0,1,2,3,4,5].map(n=>n*k);
 const range=[];for(let v=5;v<=30;v++)range.push(v);
 return{p3:[0,...range],p4:[0,...range],fh:[0,25],ks:[0,30],gs:[0,40],p5:[0,50],ch:range}[k];
}
function renderPad(){
 const body=$('padbody');
 $('padtip').hidden=!pad;$('tpopen').hidden=!pad;
 if(!pad){body.innerHTML='<p class="empty">Für ein Spiel mit echten Würfeln: Punkte hier eintragen, die App rechnet zusammen.</p><button class="roll" id="padstart">Block anlegen</button>';return}
 const P=pad.players,on=i=>P.length>1&&i===tp.p?' on':'';
 const cell=(p,i,k)=>`<td class="${on(i)}"><button class="${k in p.sc?'set':''}" data-p="${i}" data-k="${k}" aria-label="${esc(p.name)}, ${NAME[k]}">${k in p.sc?p.sc[k]:''}</button></td>`;
 const rows=sec=>CATS.filter(c=>c.s===sec).map(c=>`<tr><th>${c.n}</th>${P.map((p,i)=>cell(p,i,c.k)).join('')}</tr>`).join('');
 const sum=(label,f,cls='sum')=>`<tr class="${cls}"><th>${label}</th>${P.map((p,i)=>`<td class="${on(i)}">${f(p.sc)}</td>`).join('')}</tr>`;
 body.innerHTML=`<div class="padwrap"><table class="pad"><thead><tr><th></th>${P.map((p,i)=>`<th class="${on(i)}"><button class="pname" data-pp="${i}" aria-label="${esc(p.name)} ist dran">${esc(p.name)}</button></th>`).join('')}</tr></thead><tbody>
  ${rows('up')}${sum('Summe oben',upSum)}${sum('Bonus',s=>upSum(s)>=63?'+35':`noch ${63-upSum(s)}`)}
  ${rows('low')}${sum('Summe unten',lowSum)}${sum('Gesamt',total,'tot')}</tbody></table></div>
  <textarea class="note" id="padnote" rows="2" maxlength="500" placeholder="Notiz zum Spiel, z. B. Ort oder Besonderheiten (optional)"></textarea>
  <div class="controls"><button class="roll" id="padfin" ${P.every(p=>full(p.sc))?'':'disabled'}>Spiel abschließen<small>${P.every(p=>full(p.sc))?'in der Historie speichern':'noch nicht alle Felder voll'}</small></button></div>`;
 $('padnote').value=pad.note||'';
 renderPadTip();
}
$('padbody').addEventListener('input',e=>{if(e.target.id==='padnote'){pad.note=e.target.value;savePad()}});
$('padbody').addEventListener('click',e=>{
 const pn=e.target.closest('[data-pp]');if(pn){tp=newTp(+pn.dataset.pp);buzz(6);renderPad();return}
 if(e.target.closest('#padstart')){openSetup('Neuer Block',[prefs.me],names=>{pad={id:uid(),players:names.map(n=>({name:n,sc:{}}))};tp=newTp();savePad();renderPad()});return}
 if(e.target.closest('#padfin')){record(pad.players,'pad',pad.id,pad.note);pad=null;savePad();buzzPattern([0,80]);chime();toast('In der Historie gespeichert');renderPad();return}
 const b=e.target.closest('button[data-k]');if(!b)return;
 const p=pad.players[+b.dataset.p],k=b.dataset.k;
 pickCtx={p:+b.dataset.p,k};
 $('pickt').textContent=NAME[k];
 // Sind für diesen Spieler Würfel im Tipp-Rechner eingegeben, den passenden Wert markieren
 const dv=tp.p===+b.dataset.p&&!tp.dice.includes(0)?score(k,tp.dice):null;
 $('picks').textContent=(pad.players.length>1?p.name:'Punkte wählen')+(dv!==null?` · aus deinen Würfeln: ${dv}`:'');
 $('vals').innerHTML=padValues(k).map(v=>`<button data-v="${v}" class="${p.sc[k]===v?'cur':''}${v===dv?' fromdice':''}">${v}</button>`).join('');
 $('pickclr').hidden=!(k in p.sc);
 $('picker').classList.add('show');
});
function closePicker(){$('picker').classList.remove('show');pickCtx=null}
$('vals').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!pickCtx)return;
 const snap=padSnap(),pi=pickCtx.p,p=pad.players[pi],k=pickCtx.k,v=+b.dataset.v;
 // Aus den eingegebenen Würfeln übernommen? Dann wie im Spiel bewerten und nächste Runde vorbereiten
 if(b.classList.contains('fromdice')){
  const r=TAB?rateMove(p.sc,tp.dice,3-tp.roll,{pick:k}):null;
  if(r)addEval(p,r);
  tp=newTp((pi+1)%pad.players.length);tpReview=r?Object.assign({name:p.name},r):null;
 }
 p.sc[k]=v;
 savePad();buzz(10);closePicker();renderPad();
 snack(`${pad.players.length>1?p.name+': ':''}${NAME[k]} ${v}`,snap);
});
$('pickclr').addEventListener('click',()=>{if(!pickCtx)return;const snap=padSnap(),p=pad.players[pickCtx.p],k=pickCtx.k;delete p.sc[k];savePad();closePicker();renderPad();snack(`${NAME[k]} gelöscht`,snap)});
$('pickx').addEventListener('click',closePicker);
$('padnew').addEventListener('click',()=>{
 if(pad&&pad.players.some(p=>Object.keys(p.sc).length)&&!confirm('Aktuellen Block verwerfen? Er wird nicht gespeichert.'))return;
 openSetup('Neuer Block',pad?pad.players.map(p=>p.name):[prefs.me],names=>{pad={id:uid(),players:names.map(n=>({name:n,sc:{}}))};tp=newTp();savePad();renderPad()});
});

// Tipp-Rechner für echte Würfel
// Augenzahl unten antippen füllt den nächsten freien Würfel; Würfel oben antippen leert ihn.
const newTp=(p=0)=>({p,dice:[0,0,0,0,0],kept:[0,0,0,0,0],roll:1});
let tp=newTp(),tpAdv=null,tpPick=null,tpReview=null;
const pips=v=>Array.from({length:9},(_,p)=>`<i class="${PIPS[v].includes(p)?'on':''}"></i>`).join('');
const miniHTML=(v,cls)=>v?`<button class="mini${v===1?' red':''}${cls}" aria-label="Würfel: ${v}, antippen zum Entfernen">${pips(v)}</button>`:`<button class="mini empty" aria-label="Würfel: leer" tabindex="-1"></button>`;
$('tpfaces').innerHTML=[1,2,3,4,5,6].map(v=>`<button class="mini${v===1?' red':''}" data-v="${v}" aria-label="${v} eingeben">${pips(v)}</button>`).join('');
function renderPadTip(){
 if(!pad)return;
 if(tp.p>=pad.players.length)tp.p=0;
 $('tpplayer').hidden=pad.players.length<2;
 $('tpplayer').innerHTML=pad.players.map((p,i)=>`<button data-p="${i}" aria-pressed="${i===tp.p}">${esc(p.name)}</button>`).join('');
 $('tproll').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.r===tp.roll));
 const s=pad.players[tp.p].sc,out=$('tpout'),n=tp.dice.filter(v=>v).length;
 let adv=null,pickNow=false;tpPick=null;
 if(full(s))out.innerHTML='Alle Felder sind voll.';
 else if(n===0&&tpReview){const w=pad.players.length>1?esc(tpReview.name)+': ':'';out.innerHTML=tpReview.ok?`${w}✓ Das war der beste Zug<small>Jetzt die nächsten Würfel eingeben.</small>`:`${w}−${fmt(tpReview.loss)} Punkte gegenüber dem besten Zug<small>besser: ${esc(tpReview.best)}</small>`}
 else if(n<5)out.innerHTML=`Noch ${5-n} Würfel eingeben<small>${tp.kept.some(k=>k)?'Die behaltenen Würfel sind schon gesetzt.':'Augenzahlen unten antippen.'}</small>`;
 else if(!TAB){out.textContent=tabErr?'Tipp gerade nicht verfügbar.':'Tipp wird berechnet …';if(!tabErr)loadTable().then(renderPadTip,renderPadTip)}
 else{
  const a=adviceFor(s,tp.dice,3-tp.roll);
  if(a.keep&&tp.roll<3)adv=keepPositions(tp.dice,a.keep,tp.kept);else{pickNow=true;if(a.pickK)tpPick={k:a.pickK,pts:a.pickPts}}
  out.innerHTML=`${esc(a.main)}<small>${esc(a.sub)}</small>`;
 }
 tpAdv=adv;
 $('tpdice').innerHTML=tp.dice.map((v,i)=>miniHTML(v,(adv&&adv.includes(i)?' adv':'')+(tp.kept[i]?' kept':''))).join('');
 const nb=$('tpnext');
 nb.textContent=adv?'Nächster Wurf':tpPick?'Ins Feld eintragen':'Neue Runde';
 nb.setAttribute('aria-label',tpPick?`${NAME[tpPick.k]} mit ${tpPick.pts} Punkten eintragen`:nb.textContent);
 nb.disabled=!adv&&!pickNow;
 $('tpclear').disabled=n===0;
}
$('tpfaces').addEventListener('click',e=>{
 const b=e.target.closest('[data-v]');if(!b)return;tpReview=null;
 let i=tp.dice.indexOf(0);
 if(i<0){tp.dice=[0,0,0,0,0];tp.kept=[0,0,0,0,0];i=0}
 tp.dice[i]=+b.dataset.v;buzz(6);clack(0,.2,2600);renderPadTip();
});
$('tpdice').addEventListener('click',e=>{const b=e.target.closest('.mini');if(!b||b.classList.contains('empty'))return;const i=[...$('tpdice').children].indexOf(b);tp.dice[i]=0;tp.kept[i]=0;buzz(6);renderPadTip()});
$('tpclear').addEventListener('click',()=>{tp.dice=[0,0,0,0,0];tp.kept=[0,0,0,0,0];buzz(6);renderPadTip()});
$('tpnext').addEventListener('click',()=>{
 if(tpAdv){const k=tpAdv;tp.dice=tp.dice.map((v,i)=>k.includes(i)?v:0);tp.kept=tp.dice.map(v=>v?1:0);tp.roll++;buzz(8);renderPadTip();return}
 if(tpPick&&pad){
  // Empfohlenen Wert in den Block übernehmen, dann nächste Runde für den nächsten Spieler
  const snap=padSnap(),i=tp.p,{k,pts}=tpPick,pl=pad.players[i];
  addEval(pl,{loss:0,ok:true});tpReview={name:pl.name,ok:true,loss:0};
  pl.sc[k]=pts;savePad();
  tp=newTp((i+1)%pad.players.length);
  renderPad();
  const cell=document.querySelector(`#padbody button[data-p="${i}"][data-k="${k}"]`);
  if(cell)cell.classList.add('flash');
  buzzPattern([0,80]);if(pts)chime();
  snack(`${pad.players.length>1?pl.name+': ':''}${NAME[k]} ${pts}`,snap);
  return;
 }
 tp=newTp(pad?(tp.p+1)%pad.players.length:0);
 buzz(8);renderPad();
});
$('tproll').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;tp.roll=+b.dataset.r;renderPadTip()});
$('tpplayer').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;tp=newTp(+b.dataset.p);renderPad()});

// Rückgängig für Einträge im Notizblock
const padSnap=()=>({pad:clone(pad),tp:clone(tp)});
let snackT=null,snackUndo=null;
function snack(text,snap){
 $('snacktxt').textContent=text;snackUndo=snap;$('snack').classList.add('show');
 clearTimeout(snackT);snackT=setTimeout(()=>{$('snack').classList.remove('show');snackUndo=null},5000);
}
$('snackundo').addEventListener('click',()=>{
 if(!snackUndo)return;pad=snackUndo.pad;tp=snackUndo.tp;snackUndo=null;tpReview=null;
 savePad();$('snack').classList.remove('show');buzz(10);renderPad();toast('Rückgängig gemacht');
});

// Tipp-Rechner als Fenster über dem Block
const tpHome=$('padtip').parentNode,tpNext=$('padtip').nextSibling;
function tipSheet(open){
 const sec=$('padtip');
 if(open){$('tpsheetbody').appendChild(sec);$('tpsheet').classList.add('show')}
 else{tpHome.insertBefore(sec,tpNext);$('tpsheet').classList.remove('show')}
 $('tpclose').hidden=!open;
}
$('tpopen').addEventListener('click',()=>{tipSheet(true);buzz(6)});
$('tpclose').addEventListener('click',()=>tipSheet(false));
$('tpsheet').addEventListener('click',e=>{if(e.target.id==='tpsheet')tipSheet(false)});

/* ---------- Extras: Historie und Bestenliste ---------- */
const SRC={classic:'Klassisch',plus:'Extras',pad:'Notizblock'};
const when=t=>new Date(t).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
function detailTable(g){
 const P=g.p,row=(label,f,cls='')=>`<tr class="${cls}"><th>${label}</th>${P.map(p=>`<td>${f(p)}</td>`).join('')}</tr>`;
 return`<div class="padwrap"><table class="pad"><thead><tr><th></th>${P.map(p=>`<th>${esc(p.n)}</th>`).join('')}</tr></thead><tbody>
  ${CATS.map(c=>row(c.n,p=>c.k in p.sc?p.sc[c.k]:'–')).join('')}${row('Bonus',p=>bonus(p.sc)?'+35':'–','sum')}${row('Gesamt',p=>p.tot,'tot')}</tbody></table></div>`
  +P.filter(p=>p.ev&&p.ev.n).map(p=>`<div class="evbox"><b>${esc(p.n)}</b>: ${Math.round(p.ev.opt/p.ev.n*100)} % beste Züge (${p.ev.opt} von ${p.ev.n}), ${fmt(p.ev.lost)} Punkte liegen gelassen${
   p.ev.worst.length?`<ul>${p.ev.worst.map(w=>`<li>−${fmt(w.l)}: ${esc(w.m)} · besser: ${esc(w.b)}</li>`).join('')}</ul>`:''}</div>`).join('');
}
let openHist=null,histSel=null,histQ='';
const day=t=>new Date(t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
const matches=(g,q)=>!q||[...g.p.map(p=>p.n),g.note||'',day(g.t),SRC[g.src]||''].join(' ').toLowerCase().includes(q);
const visibleHist=()=>{const q=histQ.trim().toLowerCase();return hist().filter(g=>matches(g,q))};
function renderHist(){
 const all=hist(),h=visibleHist(),sel=histSel;
 $('histsel').hidden=!all.length||!!sel;$('histq').hidden=!all.length;$('selbar').hidden=!sel;
 if(sel){
  const allOn=h.length&&h.every(g=>sel.has(g.id));
  $('selall').textContent=allOn?'Keine':'Alle';
  $('selcount').textContent=`${sel.size} ausgewählt`;
  ['selshare','selexport','seldel'].forEach(id=>$(id).disabled=!sel.size);
 }
 $('hist').innerHTML=h.length?h.map(g=>{
  const best=Math.max(...g.p.map(p=>p.tot)),names=g.p.map(p=>p.tot===best&&g.p.length>1?`<strong>${esc(p.n)} ${p.tot}</strong>`:`${esc(p.n)} ${p.tot}`).join(' · ');
  const ck=sel?`<span class="ck${sel.has(g.id)?' on':''}" aria-hidden="true">${sel.has(g.id)?'✓':''}</span>`:'';
  return`<li><button class="h" data-id="${esc(g.id)}" ${sel?`aria-pressed="${sel.has(g.id)}"`:`aria-expanded="${openHist===g.id}"`}>${ck}<span>${names}<small>${when(g.t)} · ${SRC[g.src]||''}</small>${g.note&&g.note.trim()?`<small class="nt">${esc(noteLine(g.note))}</small>`:''}</span><b>${best}</b></button>${!sel&&openHist===g.id?`<div class="d"><textarea class="note" data-id="${esc(g.id)}" rows="2" maxlength="500" placeholder="Notiz, z. B. Ort oder Besonderheiten">${esc(g.note||'')}</textarea>${detailTable(g)}</div>`:''}</li>`;
 }).join(''):`<li><p class="empty">${all.length?'Keine Treffer.':'Noch keine Spiele beendet. Fertige Spiele aus allen Modi landen hier. Spiele anderer kannst du über „Importieren“ übernehmen.'}</p></li>`;
}
$('hist').addEventListener('click',e=>{
 const b=e.target.closest('.h');if(!b)return;const id=b.dataset.id;
 if(histSel){histSel.has(id)?histSel.delete(id):histSel.add(id);buzz(6)}
 else openHist=openHist===id?null:id;
 renderHist();
});
$('histq').addEventListener('input',e=>{histQ=e.target.value;renderHist()});
$('histsel').addEventListener('click',()=>{histSel=new Set();openHist=null;buzz(8);renderHist()});
$('seldone').addEventListener('click',()=>{histSel=null;renderHist()});
$('selall').addEventListener('click',()=>{const h=visibleHist(),allOn=h.length&&h.every(g=>histSel.has(g.id));h.forEach(g=>allOn?histSel.delete(g.id):histSel.add(g.id));renderHist()});
const selected=()=>hist().filter(g=>histSel&&histSel.has(g.id));
$('selshare').addEventListener('click',()=>{
 const gs=selected();if(!gs.length)return;
 shareOrCopy(`🎲 Würfelpoker – ${gs.length} ${gs.length===1?'Spiel':'Spiele'}\n\n`+gs.slice().sort((a,b)=>a.t-b.t).map(g=>{
  const ps=g.p.slice().sort((a,b)=>b.tot-a.tot).map(p=>`${p.n} ${p.tot}`).join(' · ');
  return`${day(g.t)}${g.note&&g.note.trim()?' – '+noteLine(g.note):''}\n${ps}`}).join('\n\n'),'Würfelpoker-Spiele');
});
$('selexport').addEventListener('click',()=>{const gs=selected();if(gs.length)exportGames(gs)});
$('seldel').addEventListener('click',()=>{
 const n=histSel.size;if(!n||!confirm(`${n} ${n===1?'Spiel':'Spiele'} löschen? Das lässt sich nicht rückgängig machen.`))return;
 store.set('wp-hist',hist().filter(g=>!histSel.has(g.id)));histSel=new Set();buzz(10);renderHist();
});
$('histimp').addEventListener('click',()=>$('importfile').click());
$('hist').addEventListener('input',e=>{const t=e.target.closest('textarea.note');if(!t)return;setNote(t.dataset.id,t.value);
 const li=t.closest('li'),line=noteLine(t.value);let sm=li.querySelector('.h .nt');
 if(!line){if(sm)sm.remove();return}
 if(!sm){sm=document.createElement('small');sm.className='nt';li.querySelector('.h span').appendChild(sm)}sm.textContent=line});
function renderTop(){
 const lb=leaderboard(),h=hist();
 const avg=lb.length?lb.reduce((a,e)=>a+e.tot,0)/lb.length:0;
 $('stats').innerHTML=`<div>Spiele<b>${h.length}</b></div><div>Ø Punkte<b>${lb.length?Math.round(avg):'–'}</b></div><div>Rekord<b>${lb.length?lb[0].tot:'–'}</b></div>`;
 $('top').innerHTML=lb.length?lb.slice(0,20).map((e,i)=>`<li class="${i<3?'medal':''}"><span>${esc(e.n)}<small>${when(e.t)} · ${SRC[e.src]||''}</small></span><b>${e.tot}</b></li>`).join(''):'<p class="empty">Noch keine Einträge.</p>';
}

/* ---------- Extras: Teilen, Export, Import ---------- */
async function shareOrCopy(text,title='Würfelpoker – Bestenliste'){
 try{if(navigator.share){await navigator.share({title,text});return}}
 catch(e){if(e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text);toast('In die Zwischenablage kopiert')}catch(e){toast('Teilen geht hier nicht')}
}
$('topshare').addEventListener('click',()=>{
 const lb=leaderboard().slice(0,20);
 if(!lb.length){toast('Noch keine Einträge');return}
 shareOrCopy('🎲 Würfelpoker – Bestenliste\n\n'+lb.map((e,i)=>`${i+1}. ${e.n} – ${e.tot} (${day(e.t)})`).join('\n'));
});
$('topexport').addEventListener('click',()=>{const h=hist();if(!h.length){toast('Noch keine Spiele');return}exportGames(h)});
// Sicherung: wann zuletzt alles exportiert wurde; Erinnerung ab 5 neuen Spielen
const backup=()=>Object.assign({t:0,snooze:5},store.get('wp-backup')||{});
const unsaved=()=>{const t=backup().t;return hist().filter(g=>g.t>t).length};
const needBackup=()=>unsaved()>=backup().snooze;
function renderBackup(){
 const n=unsaved(),show=needBackup();
 document.querySelectorAll('.backup').forEach(el=>{el.hidden=!show;if(show)el.querySelector('.bt').textContent=`${n} ${n===1?'Spiel ist':'Spiele sind'} noch nicht gesichert.`});
 const tab=document.querySelector('#tabs [data-tab=hist]');if(tab)tab.classList.toggle('dot',show);
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('.backup button');if(!b)return;
 if(b.dataset.a==='later'){store.set('wp-backup',Object.assign(backup(),{snooze:unsaved()+5}));renderBackup();return}
 const h=hist();if(h.length)await exportGames(h);
});
async function exportGames(games){
 const data=JSON.stringify({app:'wuerfelpoker',v:1,exported:Date.now(),games});
 const name=`wuerfelpoker-${games.length===1?'spiel':games.length+'-spiele'}-${new Date().toISOString().slice(0,10)}.json`;
 const file=new File([data],name,{type:'application/json'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Würfelpoker-Spiele'});backedUp(games);return}}
 catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
 backedUp(games);
}
// Nur ein Export aller Spiele zählt als Sicherung
function backedUp(games){
 if(games.length<hist().length)return;
 store.set('wp-backup',{t:Date.now(),snooze:5});renderBackup();toast('Gesichert');
}
$('topimport').addEventListener('click',()=>$('importfile').click());
// Fremde Daten streng prüfen; Gesamtpunkte immer selbst nachrechnen
const num=(v,max)=>typeof v==='number'&&isFinite(v)&&v>=0&&v<=max;
function cleanEv(ev){
 if(!ev||typeof ev!=='object'||!num(ev.n,500)||!num(ev.opt,500)||ev.opt>ev.n||!ev.n||!num(ev.lost,2000)||!Array.isArray(ev.worst))return null;
 const worst=ev.worst.slice(0,3).filter(w=>w&&num(w.l,300)&&typeof w.m==='string'&&typeof w.b==='string').map(w=>({l:w.l,m:w.m.slice(0,60),b:w.b.slice(0,60)}));
 return{n:Math.round(ev.n),opt:Math.round(ev.opt),lost:ev.lost,worst};
}
function cleanGame(g){
 if(!g||typeof g!=='object'||typeof g.id!=='string'||!g.id||g.id.length>40)return null;
 if(typeof g.t!=='number'||!isFinite(g.t)||!Array.isArray(g.p)||!g.p.length||g.p.length>6)return null;
 const p=[];
 for(const pl of g.p){
  if(!pl||typeof pl.n!=='string'||!pl.sc||typeof pl.sc!=='object')return null;
  const sc={};
  for(const c of CATS){if(c.k in pl.sc){const v=pl.sc[c.k];if(!padValues(c.k).includes(v))return null;sc[c.k]=v}}
  if(Object.keys(sc).length!==CATS.length)return null;
  const q={n:pl.n.trim().slice(0,16)||'?',sc,tot:total(sc)},ev=cleanEv(pl.ev);if(ev)q.ev=ev;
  p.push(q);
 }
 return{id:g.id,t:g.t,src:g.src in SRC?g.src:'plus',p,note:typeof g.note==='string'?g.note.slice(0,500):''};
}
$('importfile').addEventListener('change',async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 let data;
 try{if(f.size>5e6)throw 0;data=JSON.parse(await f.text())}catch(err){toast('Datei nicht lesbar');return}
 if(!data||data.app!=='wuerfelpoker'||!Array.isArray(data.games)){toast('Keine Würfelpoker-Datei');return}
 const h=hist(),byId=new Map(h.map(g=>[g.id,g]));
 let added=0,notes=0,bad=0;
 for(const raw of data.games){
  const g=cleanGame(raw);if(!g){bad++;continue}
  const own=byId.get(g.id);
  if(own){if(!(own.note||'').trim()&&g.note.trim()){own.note=g.note;notes++}continue}
  byId.set(g.id,g);h.push(g);added++;
 }
 h.sort((a,b)=>b.t-a.t);store.set('wp-hist',h.slice(0,MAXHIST));
 buzz(10);if(!$('v-hist').hidden)renderHist();else renderTop();
 toast(added?`${added} ${added===1?'Spiel':'Spiele'} übernommen`:notes?`${notes} Notizen ergänzt`:'Nichts Neues dabei',2200);
 if(bad)setTimeout(()=>toast(`${bad} ungültige Einträge übersprungen`,2200),2300);
});

/* ---------- Schütteln zum Würfeln ---------- */
const shk=$('shk');let shakeOn=false,lastShake=0,lastMag=null;
const blocked=()=>document.querySelector('.over.show')||$('v-game').hidden;
function onMotion(e){
 const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;
 const mag=Math.hypot(a.x,a.y,a.z);
 if(lastMag!==null&&Math.abs(mag-lastMag)>14&&Date.now()-lastShake>1200&&!blocked()){lastShake=Date.now();roll()}
 lastMag=mag;
}
async function toggleShake(){
 if(!shakeOn){
  try{
   if(typeof DeviceMotionEvent.requestPermission==='function'){
    const r=await DeviceMotionEvent.requestPermission();
    if(r!=='granted'){toast('Bewegung nicht erlaubt');return}
   }
  }catch(e){toast('Schütteln geht hier nicht');return}
  addEventListener('devicemotion',onMotion);shakeOn=true;buzz(12);toast('Schütteln an');
 }else{removeEventListener('devicemotion',onMotion);shakeOn=false;lastMag=null}
 shk.setAttribute('aria-pressed',shakeOn);
}
if('DeviceMotionEvent' in window&&matchMedia('(pointer:coarse)').matches){shk.hidden=false;shk.addEventListener('click',toggleShake)}

/* ---------- Daten dauerhaft speichern lassen ---------- */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>p||navigator.storage.persist()).catch(()=>{})}catch(e){}

/* ---------- Offline (Service Worker) ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:'){
 addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});
}

st.dice.forEach((_,i)=>orient(i,false));
applyMode();
render();
if(st.players.every(p=>full(p.sc)))finish();
}
