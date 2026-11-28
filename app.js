{
const $=id=>document.getElementById(id);
const CATS=[
 {k:'1',n:'Einser',s:'up'},{k:'2',n:'Zweier',s:'up'},{k:'3',n:'Dreier',s:'up'},
 {k:'4',n:'Vierer',s:'up'},{k:'5',n:'Fünfer',s:'up'},{k:'6',n:'Sechser',s:'up'},
 {k:'p3',n:'Dreierpasch',s:'low'},{k:'p4',n:'Viererpasch',s:'low'},{k:'fh',n:'Full House',s:'low'},
 {k:'ks',n:'Kleine Straße',s:'low'},{k:'gs',n:'Große Straße',s:'low'},{k:'p5',n:'Würfelpoker',s:'low'},{k:'ch',n:'Chance',s:'low'}];
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const ORIENT={1:[0,0],6:[0,180],3:[0,-90],4:[0,90],2:[-90,0],5:[90,0]};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

let st,undoSnap=null;
const spins=[0,0,0,0,0],tilt=[0,0,0,0,0];
function fresh(){return{dice:[1,2,3,4,5].map(()=>1+Math.floor(Math.random()*6)),held:[0,0,0,0,0],left:3,sc:{}}}
st=store.get('wp-game')||fresh();
const prefs=Object.assign({snd:true,hap:true},store.get('wp-prefs')||{});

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

/* ---------- Wertung ---------- */
function score(k,d){
 const c=[0,0,0,0,0,0,0];d.forEach(v=>c[v]++);const sum=d.reduce((a,b)=>a+b,0);
 const has=s=>s.every(v=>c[v]>0);
 if('123456'.includes(k))return c[+k]*+k;
 switch(k){
  case'p3':return c.some(n=>n>=3)?sum:0;
  case'p4':return c.some(n=>n>=4)?sum:0;
  case'fh':return c.includes(3)&&c.includes(2)?25:0;
  case'ks':return has([1,2,3,4])||has([2,3,4,5])||has([3,4,5,6])?30:0;
  case'gs':return has([1,2,3,4,5])||has([2,3,4,5,6])?40:0;
  case'p5':return c.includes(5)?50:0;
  case'ch':return sum;
 }
}
const upSum=()=>CATS.filter(c=>c.s==='up').reduce((a,c)=>a+(st.sc[c.k]||0),0);
const lowSum=()=>CATS.filter(c=>c.s==='low').reduce((a,c)=>a+(st.sc[c.k]||0),0);
const bonus=()=>upSum()>=63?35:0;
const total=()=>upSum()+bonus()+lowSum();

/* ---------- Block bauen ---------- */
const rowHTML=c=>`<button class="row" id="r-${c.k}" data-k="${c.k}"><span>${c.n}</span><span class="v"></span></button>`;
$('up').innerHTML=CATS.filter(c=>c.s==='up').map(rowHTML).join('');
$('low').innerHTML=CATS.filter(c=>c.s==='low').map(rowHTML).join('');

function render(){
 const rolled=st.left<3;
 CATS.forEach(c=>{
  const r=$('r-'+c.k),v=r.querySelector('.v'),done=c.k in st.sc;
  r.className='row';
  if(done){r.classList.add('done');v.textContent=st.sc[c.k]}
  else if(rolled){const p=score(c.k,st.dice);r.classList.add('open');if(!p)r.classList.add('zero');v.textContent=p||'–'}
  else{r.classList.add('idle');v.textContent='·'}
 });
 const u=upSum();
 $('bonus').textContent=u>=63?'+35':`${u} / 63`;
 $('bonusbar').style.width=Math.min(100,u/63*100)+'%';
 $('total').textContent=total();
 const best=store.get('wp-best');$('best').textContent=best?`Bestwert: ${best}`:'';
 dieEls.forEach((el,i)=>{el.classList.toggle('held',!!st.held[i]);el.classList.toggle('fresh',!rolled);el.setAttribute('aria-pressed',!!st.held[i]);el.setAttribute('aria-label',`Würfel ${i+1}: ${st.dice[i]}${st.held[i]?', gehalten':''}`)});
 const rb=$('roll');
 rb.disabled=st.left===0;
 rb.innerHTML=st.left===0?'Feld wählen<small>keine Würfe mehr</small>':`Würfeln<small>${st.left===3?'3 Würfe übrig':st.left===1?'letzter Wurf':'noch 2 Würfe'}</small>`;
 $('undo').disabled=!undoSnap;
 $('hint').textContent=!rolled?(Object.keys(st.sc).length?'Neue Runde – würfeln!':'Tippe auf „Würfeln“, um zu starten'):st.left?'Würfel antippen zum Festhalten':'Wähle ein Feld im Block';
 store.set('wp-game',st);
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
let tt;function toast(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('show'),1600)}

/* ---------- Aktionen ---------- */
function roll(){
 if(st.left===0)return;
 audio();
 undoSnap=null;
 st.dice=st.dice.map((v,i)=>st.held[i]?v:1+Math.floor(Math.random()*6));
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
 setTimeout(()=>{
  const c=[0,0,0,0,0,0,0];st.dice.forEach(v=>c[v]++);
  if(c.includes(5)&&!('p5' in st.sc)){toast('Würfelpoker!');confetti(180);chime();buzzPattern([0,90,180])}
  else if(score('gs',st.dice)&&!('gs' in st.sc))toast('Große Straße!');
  else if(score('fh',st.dice)&&!('fh' in st.sc))toast('Full House!');
 },950);
}
function hold(i){
 if(st.left===3)return;
 st.held[i]=st.held[i]?0:1;buzz(10);clack(0,.25,2600);render();
}
function pick(k){
 if(st.left===3||k in st.sc)return;
 undoSnap=JSON.parse(JSON.stringify(st));
 const v=score(k,st.dice),upBefore=upSum();
 st.sc[k]=v;st.left=3;st.held=[0,0,0,0,0];
 const r=$('r-'+k);r.classList.remove('flash');r.offsetWidth;
 render();r.classList.add('flash');
 if(v){buzzPattern([0,80]);chime()}else buzz(20);
 if(upBefore<63&&upSum()>=63){toast('Bonus +35!');confetti(90)}
 if(Object.keys(st.sc).length===CATS.length)setTimeout(finish,700);
}
function undo(){if(!undoSnap)return;st=undoSnap;undoSnap=null;buzz(10);render()}
function finish(){
 const t=total(),best=store.get('wp-best')||0;
 $('final').textContent=t;
 $('finalmsg').textContent=t>best?(best?`Neuer Bestwert! Vorher: ${best}`:'Dein erster Bestwert!'):`Bestwert: ${best}`;
 if(t>best){store.set('wp-best',t);confetti(200);chime()}
 undoSnap=null;$('over').classList.add('show');
}
function newGame(){st=fresh();undoSnap=null;$('over').classList.remove('show');st.dice.forEach((_,i)=>orient(i,false));render()}

$('roll').addEventListener('click',roll);
$('undo').addEventListener('click',undo);
$('again').addEventListener('click',()=>{buzz(10);newGame()});
diceEl.addEventListener('click',e=>{const d=e.target.closest('.die');if(d)hold(+d.dataset.i)});
document.querySelector('.sheet').addEventListener('click',e=>{const r=e.target.closest('.row');if(r)pick(r.dataset.k)});
function setPref(k,btn){prefs[k]=!prefs[k];btn.setAttribute('aria-pressed',prefs[k]);store.set('wp-prefs',prefs);if(k==='hap'&&prefs.hap)buzz(12)}
$('snd').addEventListener('click',e=>setPref('snd',e.currentTarget));
$('hap').addEventListener('click',e=>setPref('hap',e.currentTarget));
$('snd').setAttribute('aria-pressed',prefs.snd);$('hap').setAttribute('aria-pressed',prefs.hap);

/* ---------- Schütteln zum Würfeln ---------- */
const shk=$('shk');let shakeOn=false,lastShake=0,lastMag=null;
function onMotion(e){
 const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;
 const mag=Math.hypot(a.x,a.y,a.z);
 if(lastMag!==null&&Math.abs(mag-lastMag)>14&&Date.now()-lastShake>1200&&!$('over').classList.contains('show')){lastShake=Date.now();roll()}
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

/* ---------- Offline (Service Worker) ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:'){
 addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});
}

st.dice.forEach((_,i)=>orient(i,false));
render();
if(Object.keys(st.sc).length===CATS.length)finish();
}
