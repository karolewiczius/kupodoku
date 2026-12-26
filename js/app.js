// Powłoka: menu, przebieg gry, zapis, rekordy i profil.
{
const $=i=>document.getElementById(i),calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
$('defs').innerHTML=drawDefs();
const FACES=[...R(16).map(x=>x+1),'zloto','glista'],face=f=>typeof f==='number'?pic(f):art(ART[f]?f:'zloto');
const clock=s=>s<3600?`${s/60|0}:${String(s%60).padStart(2,'0')}`:`${s/3600|0}:${String((s/60|0)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
const long=s=>s<60?`${s} s`:s<3600?`${s/60|0} min`:`${s/3600|0} h ${(s/60|0)%60} min`;
const num=x=>Number(x).toLocaleString('pl-PL');
const plural=(n,a,b,c)=>n===1?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c;
let C=null,busy=false,turn=0,job=null,timers=[],recordTab='sudoku';

// ---------- Plansza dnia: ta sama dla wszystkich, inna gra każdego dnia ----------
const DAILY=GAME_IDS.filter(id=>GAMES[id].daily);
function dayGame(d=new Date()){const n=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5),id=DAILY[n%DAILY.length],[size,lv]=GAMES[id].daily;return{id,size,lv,seed:d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate(),day:Store.today(d)}}

// ---------- Losowanie planszy w tle ----------
function ask(msg,done){ // jeden wątek naraz: nowe pytanie przerywa poprzednie
  const me=++turn,end=r=>{if(me!==turn)return;job?.terminate();job=null;done(r)};
  const here=()=>setTimeout(()=>{if(me===turn)end(msg[0]==='solve'?GEN.sokoSolve(...msg.slice(1)):GEN.deal(...msg))},30);
  job?.terminate();job=null;
  try{job=new Worker('js/gen.js');job.onmessage=e=>end(e.data);job.onerror=e=>{e.preventDefault();here()};job.postMessage(msg)}catch{here()}
}
function deal(id,size,lv,seed,daily){
  bank();const g=GAMES[id];if(!g.sizes.some(a=>a[0]===size))size=g.def[0];lv=Math.max(1,Math.min(lv,levelsOf(id,size).length));
  seed=seed||1+Math.floor(Math.random()*999999);
  stop();busy=true;$('board').classList.add('busy');$('stat').textContent='Napełniam spłuczkę…';$('win').hidden=true;options(id,size,lv);
  ask([id,size,lv,seed],p=>{busy=false;begin(id,size,lv,seed,p,daily)});
}
const ui=(g,p)=>({sel:Math.max(0,g.sel?g.sel(p):0),tool:'',pop:-1,hint:-1});
function begin(id,size,lv,seed,p,daily,keep){
  const g=GAMES[id];C={replay:known(g,id,size,lv,seed,daily),g:id,size,lv:p.lv||lv,want:lv,seed,daily:daily||null,p,s:g.init(p),sec:0,hints:0,undo:[],over:false,moved:false};
  Object.assign(C,keep);C.u=ui(g,p);show();
}
// Plansza już raz rozwiązana daje się powtórzyć, ale bez punktów i rekordów.
function known(g,id,size,lv,seed,daily){const p=Store.me();return!g.arcade&&(!!(daily&&p.daily[daily])||(Store.data.tops[id]||[]).some(r=>r.p===p.id&&r.seed===seed&&r.size===size&&r.lv===lv))}
const stop=()=>{timers.forEach(clearTimeout);timers=[]};
const later=(ms,f)=>{const me=C;timers.push(setTimeout(()=>{if(C===me&&!C.over){f();draw();save();check()}},ms))};
const api={later};
// Plansza dnia ma osobny zapis, więc nie rusza zwykłej gry w toku.
const slot=c=>c.daily?'kupo:dzis':'kupo:g:'+c.g;
function resume(key){
  const c=read(key);if(!c||!c.p||!c.s||c.over||!GAMES[c.g])return false;
  C=c;const g=GAMES[C.g];C.u=ui(g,C.p);g.wake?.(C.p,C.s);busy=false;show();return true;
}
function save(){if(C){const{u,...c}=C;write(slot(C),{...c,undo:C.undo.slice(-30)})}}
function show(){stop();$('win').hidden=true;say('');draw();save();check()}

// ---------- Rysowanie ----------
function options(id,size,lv){
  const g=GAMES[id],groups=[...new Set(g.sizes.map(a=>a[2]||''))],opt=a=>`<option value="${a[0]}">${a[1]}</option>`;
  $('size').innerHTML=groups.map(k=>{const o=g.sizes.filter(a=>(a[2]||'')===k).map(opt).join('');return k?`<optgroup label="${k}">${o}</optgroup>`:o}).join('');
  $('mode').innerHTML=levelsOf(id,size).map((_,x)=>`<option value="${x+1}">${LEVELS[x][0]} (${LEVELS[x][1]})</option>`).join('');
  $('size').value=size;$('mode').value=lv;
}
function say(t){$('say').textContent=t||'';$('say').hidden=!t}
function stat(){
  if(!C||busy)return;const g=GAMES[C.g];$('stat').textContent=[`Czas ${clock(C.sec)}`,g.info(C.p,C.s,C.u)].filter(Boolean).join(', ');
}
function draw(){
  const g=GAMES[C.g],{p,s,u}=C,b=$('board'),had=b.contains(document.activeElement),big=!!(g.big&&g.big(p));
  $('v-play').className=big?'big':'';document.body.classList.toggle('wide',big);
  b.className=cls('g-'+C.g,busy&&'busy',C.flush&&'flush',(g.paint||g.dpad||g.swipe)&&'grab');
  g.draw(p,s,b,u);u.pop=-1;
  if(had)b.querySelector(`[data-i="${u.sel}"]`)?.focus({preventScroll:true});
  const pad=g.pad&&g.pad(p,s,u);$('pad').hidden=!pad;
  if(pad){$('pad').className=pad.many?'many':'';$('pad').style.setProperty('--wide',pad.wide);$('pad').style.setProperty('--slim',pad.slim);$('pad').innerHTML=pad.html}
  $('dpad').hidden=!g.dpad;
  $('tools').innerHTML=[...(g.tools||[]).map(([k,l])=>`<button data-t="${k}" aria-pressed="${u.tool===k}">${l}</button>`),g.erase&&'<button data-a="erase">Wytrzyj</button>',!g.noUndo&&`<button data-a="undo" ${C.undo.length?'':'disabled'}>Cofnij</button>`,(g.hint||g.ask)&&'<button data-a="hint">Podpowiedź</button>',g.arcade&&'<button data-a="end">Zakończ i zapisz</button>','<button data-a="redo">Od początku</button>'].filter(Boolean).join('');
  const l=LEVELS[C.lv-1][0];
  $('why').textContent=C.replay?'Powtórka znanej planszy, więc bez punktów i rekordów.':C.old?'Ta gra pochodzi z poprzedniej wersji, więc jej poziom jest przybliżony.':`${C.want!==C.lv?`Tym razem wyszedł inny poziom niż ${LEVELS[C.want-1][0]}. `:''}${l}: ${g.lv[C.lv-1]}`;
  $('rule').textContent=g.rule(p);
  if(document.activeElement!==$('seed'))$('seed').value=C.seed||'';
  options(C.g,C.size,C.lv);stat();
}

// ---------- Ruchy ----------
const strip=s=>JSON.stringify(s);
function act(f){
  if(!C||busy||C.over)return;
  const g=GAMES[C.g],was=strip(C.s);say('');const r=f(g,C.p,C.s,C.u);
  if(strip(C.s)!==was){C.moved=true;if(!g.noUndo){C.undo.push(was);if(C.undo.length>200)C.undo.shift()}}
  draw();save();if(typeof r==='string')say(r);check();
}
function check(){
  if(!C||C.over)return;const g=GAMES[C.g];
  if(g.lost&&g.lost(C.p,C.s))return finish(false);
  if(g.done&&g.done(C.p,C.s))return finish(true);
  if(g.arcade&&g.over(C.p,C.s))return finish(g.good(C.p,C.s));
  if(g.tick&&C.s.run&&!timers.length)beat();
}
function beat(){const g=GAMES[C.g],me=C,ms=g.tick(C.p,C.s);timers=[];draw();if(g.over(C.p,C.s)){check();return}if(ms)timers.push(setTimeout(()=>{timers=[];if(C===me&&C.s.run)beat()},ms))}
const halt=()=>{if(C&&!C.over&&GAMES[C.g].pause&&C.s.run){GAMES[C.g].pause(C.s);stop();draw();save()}};
// Punkty: im większa i trudniejsza plansza, tym więcej. Do tego premia za tempo albo oszczędność ruchów.
function points(){
  const g=GAMES[C.g];if(g.arcade)return g.score(C.p,C.s);
  const par=g.par(C.p),skill=g.skill?g.skill(C.p,C.s):Math.min(1.5,par/Math.max(C.sec,5));
  return Math.max(1,Math.round(par*(1+skill)*.85**C.hints*(C.daily?2:1)));
}
function settle(won){
  const g=GAMES[C.g],pts=C.replay?0:won||g.arcade?points():0;
  if(C.replay)return[0,{xp:0,badges:[]}];
  return[pts,Store.finish({g:C.g,size:C.size,lv:C.lv,won,pts,sec:C.sec,hints:C.hints,seed:C.seed,daily:won?C.daily:null,arcade:!!g.arcade,peak:g.peak?g.peak(C.s):0,top:C.lv===levelsOf(C.g,C.size).length,xp:g.arcade?g.xp(pts):Math.max(5,Math.round(pts/12))})];
}
// Porzucona gra na punkty też liczy się do rekordów.
function bank(){if(C&&!C.over&&C.moved&&GAMES[C.g].arcade&&points()>0){C.over=true;settle(GAMES[C.g].good(C.p,C.s));save()}}
function finish(won){
  stop();C.over=true;const g=GAMES[C.g],me=C,[pts,r]=settle(won);
  if(won&&!g.arcade)C.flush=true;draw();save();
  const open=()=>{if(C!==me||busy||$('v-play').hidden)return;
    const good=won||g.arcade,prize=(i,a,b)=>`<div class="prize">${i}<span>${a}<small>${b}</small></span></div>`;
    $('win').className=good?'':'lost';$('wp').innerHTML=won?(g.arcade?art('zloto'):pic(1)):g.arcade?face(Store.me().face):pic(2);
    $('wt').textContent=won?(g.arcade?'Cel osiągnięty!':'Spłukane!'):g.arcade?'Koniec gry':g.lostText;
    $('wm').textContent=[`${g.name}, ${sizeName(C.g,C.size)}, ${LEVELS[C.lv-1][0]}`,C.replay?'powtórka bez punktów':good&&`${num(pts)} pkt`,`czas ${clock(C.sec)}`,C.hints&&`podpowiedzi: ${C.hints}`].filter(Boolean).join(' · ');
    $('wx').innerHTML=[r.place===1&&prize(art('puchar'),'Nowy rekord gry','Najwyższy wynik w tabeli'),r.place>1&&prize(art('puchar'),`${r.place}. miejsce`,'w tabeli rekordów'),r.fast&&prize(art('kropla'),'Najlepszy czas','na tym rozmiarze i poziomie'),r.xp>0&&prize(art('ogien'),`+${num(r.xp)} doświadczenia`,Store.rank(Store.sum(Store.me()).xp).name),r.up&&prize(art('zloto'),`Poziom ${r.up.l}`,r.up.name),...r.badges.map(id=>{const b=Store.BADGES.find(x=>x[0]===id);return prize(face(b[1]),`Odznaka: ${b[2]}`,b[3])})].filter(Boolean).join('');
    $('win').hidden=false;$('again').focus()};
  calm()||(!won&&!g.arcade)?setTimeout(open,calm()?0:900):setTimeout(open,g.arcade?700:1400);
}
// Po końcu gry to powtórka znanej planszy, a w trakcie czas i podpowiedzi liczą się dalej.
const again=()=>C&&begin(C.g,C.size,C.want,C.seed,C.p,C.daily,GAMES[C.g].arcade?{}:C.over?{replay:true}:{sec:C.sec,hints:C.hints,replay:C.replay});
function undo(){if(!C||busy||C.over||!C.undo.length)return;C.s=JSON.parse(C.undo.pop());say('');draw();save()}
function hint(){
  if(!C||busy||C.over)return;const g=GAMES[C.g];
  if(g.ask){const me=C;say('Myślę…');ask(['solve',...g.ask(C.p,C.s)],r=>{if(C!==me||C.over)return;C.hints++;say(g.answer(C.p,C.s,C.u,r));draw();save()});return}
  C.hints++;act((g,p,s,u)=>g.hint(p,s,u,api));
}

// ---------- Mysz, dotyk i klawiatura ----------
const B=$('board'),spot=e=>{const b=e.target.closest?.('[data-i]');return b?+b.dataset.i:-1};
let drag=null,hold=0,skip=false;
const tap=(i,alt)=>{if(!C||busy||C.over)return;C.u.sel=i;const g=GAMES[C.g];act((g,p,s,u)=>g.tap?g.tap(p,s,u,i,alt,api):0);if(!C.over){const c=B.querySelector(`[data-i="${C.u.sel}"]`);if(c){c.focus({preventScroll:true});if(g.big&&g.big(C.p))c.scrollIntoView({block:'nearest',inline:'nearest'})}}};
B.addEventListener('click',e=>{const i=spot(e);if(skip){skip=false;return}if(i<0||!C)return;if(GAMES[C.g].paint&&e.detail>0)return;tap(i,false)});
B.addEventListener('contextmenu',e=>{if(!C||!GAMES[C.g].alt)return;e.preventDefault();const i=spot(e);if(i>=0&&!GAMES[C.g].paint&&!hold)tap(i,true)});
B.addEventListener('pointerdown',e=>{
  if(!C||busy||C.over)return;const g=GAMES[C.g],i=spot(e);skip=false;clearTimeout(hold);hold=0;
  if(g.paint&&i>=0){e.preventDefault();const k=g.stroke(C.p,C.s,C.u,i,e.button===2);drag={k,was:strip(C.s),x:e.clientX,y:e.clientY};paint([i]);return}
  if(g.move){drag={x:e.clientX,y:e.clientY,id:e.pointerId};if(g.dpad||g.swipe)return}
  if(g.alt&&e.pointerType==='touch'&&i>=0)hold=setTimeout(()=>{skip=true;tap(i,true);hold=1},430);
});
function paint(a){for(const i of a)GAMES[C.g].brush(C.s,i,drag.k);C.u.sel=a[a.length-1];draw()}
addEventListener('pointermove',e=>{
  if(!drag||!C)return;
  if(drag.k){ // szybki ruch przeskakuje pola, więc sprawdza całą drogę od poprzedniego punktu
    const x=e.clientX-drag.x,y=e.clientY-drag.y,n=Math.max(1,Math.ceil(Math.hypot(x,y)/6)),hit=[];
    for(let k=1;k<=n;k++){const b=document.elementFromPoint(drag.x+x*k/n,drag.y+y*k/n)?.closest?.('#board [data-i]'),i=b?+b.dataset.i:-1;if(i>=0&&hit[hit.length-1]!==i)hit.push(i)}
    drag.x=e.clientX;drag.y=e.clientY;if(hit.length&&(hit.length>1||hit[0]!==C.u.sel))paint(hit);return}
  const g=GAMES[C.g];if(g.tick){const x=e.clientX-drag.x,y=e.clientY-drag.y;if(Math.max(Math.abs(x),Math.abs(y))>22){go(Math.abs(x)>Math.abs(y)?x>0?1:3:y>0?2:0);drag.x=e.clientX;drag.y=e.clientY}}
});
addEventListener('pointerup',e=>{
  if(hold!==1)clearTimeout(hold);setTimeout(()=>hold=0,0);const d=drag;drag=null;if(!d||!C)return;
  if(d.k){if(strip(C.s)!==d.was){C.moved=true;C.undo.push(d.was);draw();save();check()}return}
  if(GAMES[C.g].tick)return;const x=e.clientX-d.x,y=e.clientY-d.y;
  if(Math.max(Math.abs(x),Math.abs(y))>26){skip=true;setTimeout(()=>skip=false,60);go(Math.abs(x)>Math.abs(y)?x>0?1:3:y>0?2:0)}
});
addEventListener('pointercancel',()=>{clearTimeout(hold);hold=0;if(drag?.k&&C){C.undo.push(drag.was);save()}drag=null});
B.addEventListener('pointerover',e=>{if(!C||C.over||e.pointerType!=='mouse'||!GAMES[C.g].hover)return;const i=spot(e);if(i<0)return;const g=new Set(GAMES[C.g].hover(C.p,C.s,i));for(const b of B.children)b.classList.toggle('grp',g.has(+b.dataset.i))});
const go=d=>act((g,p,s,u)=>g.move(p,s,u,d));
$('dpad').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-d]');if(b){e.preventDefault();go(+b.dataset.d)}});
$('dpad').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(b&&e.detail===0)go(+b.dataset.d)});
$('pad').onclick=e=>{const b=e.target.closest('[data-v]');if(b)act((g,p,s,u)=>g.put(p,s,u,+b.dataset.v))};
const tool=k=>{C.u.tool=C.u.tool===k?'':k;draw()};
$('tools').onclick=e=>{
  const b=e.target.closest('button');if(!b||!C||busy)return;const a=b.dataset.a,k=b.dataset.t;
  if(k){tool(k);$('tools').querySelector(`[data-t="${k}"]`)?.focus()}
  if(a==='erase')act((g,p,s,u)=>g.put(p,s,u,0));if(a==='undo')undo();if(a==='hint')hint();if(a==='redo'){bank();again()}
  if(a==='end'&&!C.over){if(C.moved)finish(GAMES[C.g].good(C.p,C.s));else say('Najpierw zrób jakiś ruch.')}
};
const waiting=()=>{const c=C&&C.daily&&read('kupo:g:'+C.g);return!!(c&&!c.over&&c.moved)};
const redeal=()=>{if(C)deal(C.g,$('size').value,+$('mode').value)};
$('size').onchange=$('mode').onchange=redeal;
// Z planszy dnia wraca się do zwykłej gry w toku, jeśli taka czeka.
$('new').onclick=()=>{if(waiting())location.hash=C.g;else redeal()};
$('again').onclick=()=>{if(waiting())location.hash=C.g;else deal(C.g,C.size,C.want)};
$('retry').onclick=again;$('leave').onclick=()=>{location.hash='start'};
$('nr').onsubmit=e=>{e.preventDefault();const n=parseInt($('seed').value.replace(/\D/g,''),10);$('seed').blur();if(n>0)deal(C.g,$('size').value,+$('mode').value,n);else say('Wpisz numer od 1 w górę.')};
addEventListener('keydown',e=>{
  if(!C||busy||$('v-play').hidden||!$('win').hidden||/SELECT|INPUT/.test(e.target.tagName))return;
  const g=GAMES[C.g],arrow=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key),k=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();if(!g.noUndo)undo();return}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const d=arrow>=0?arrow:g.dpad?'wdsa'.indexOf(k):-1;
  if(d>=0&&k){
    e.preventDefault();if(g.move)return go(d);
    const[h,w]=g.grid(C.p),i=C.u.sel,r=i/w|0,c=i%w;const j=[r?i-w:i,c<w-1?i+1:i,r<h-1?i+w:i,c?i-1:i][d];
    C.u.sel=j;draw();const b=B.querySelector(`[data-i="${j}"]`);b?.focus({preventScroll:true});if(g.big&&g.big(C.p))b?.scrollIntoView({block:'nearest',inline:'nearest'});return;
  }
  if(g.pause&&k===' '){e.preventDefault();if(C.s.run)halt();else act((g,p,s,u)=>g.move(p,s,u,s.dir));return}
  if(g.erase&&['Backspace','Delete','0'].includes(e.key))return act((g,p,s,u)=>g.put(p,s,u,0));
  const t=(g.tools||[]).find(a=>a[2]===k);if(t)return tool(t[0]);
  if(g.key&&k.length===1)act((g,p,s,u)=>{g.key(p,s,u,k)});
});
setInterval(()=>{if(C&&!C.over&&!busy&&!document.hidden&&!$('v-play').hidden&&(!GAMES[C.g].tick||C.s.run)){C.sec++;stat();if(C.sec%5===0)save()}},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()});addEventListener('blur',halt);

// ---------- Menu, rekordy, gracz ----------
function chip(){const p=Store.me(),r=Store.rank(Store.sum(p).xp);$('chip').innerHTML=`${face(p.face)}<span>${esc(p.name)}, poziom ${r.l}</span>`}
function home(){
  const t=dayGame(),g=GAMES[t.id],p=Store.me(),got=p.daily[t.day],k=Store.streak(p),c=read('kupo:dzis'),run=c&&c.daily===t.day&&!c.over&&c.moved;
  $('daily').innerHTML=`${g.art()}<h2>Plansza dnia: ${g.name}</h2><p>${sizeName(t.id,t.size)}, ${LEVELS[t.lv-1][0]}. ${got?`Ukończona, ${num(got)} pkt.`:'Podwójne punkty.'}${k?` Seria: ${k} ${plural(k,'dzień','dni','dni')}.`:''}</p><a class="btn" href="#dzis">${got?'Zagraj ponownie':run?'Graj dalej':'Zagraj'}</a>`;
  $('cards').innerHTML=GAME_IDS.map(id=>{const g=GAMES[id],c=read('kupo:g:'+id),top=(Store.data.tops[id]||[])[0];
    return`<a class="card" href="#${id}" style="--c:${g.color}">${g.art()}<h3>${g.name}</h3><p>${g.desc}</p><small>${c&&!c.over&&c.moved?`W toku, ${clock(c.sec)}`:top?`Rekord ${num(top.pts)} pkt`:'Jeszcze bez rekordu'}</small></a>`}).join('');
}
const who=(id,name)=>esc(Store.name(id)||name||'Gracz');
function records(){
  const id=recordTab,g=GAMES[id],me=Store.me().id,top=Store.data.tops[id]||[];
  const best=Object.entries(Store.data.best).filter(([k])=>k.startsWith(id+'/')).flatMap(([k,m])=>{const[,size,lv]=k.split('/');const[[pid,r]]=Object.entries(m).sort((a,b)=>a[1].sec-b[1].sec);return[{size,lv:+lv,pid,...r}]}).sort((a,b)=>g.sizes.findIndex(s=>s[0]===a.size)-g.sizes.findIndex(s=>s[0]===b.size)||a.lv-b.lv);
  $('v-rekordy').innerHTML=`<div class="chips" role="group" aria-label="Gra">${GAME_IDS.map(k=>`<button data-g="${k}" aria-pressed="${k===id}">${GAMES[k].name}</button>`).join('')}</div>
<div class="two"><section class="panel"><h2>Najwięcej punktów</h2>${top.length?`<table><thead><tr><th>Gracz</th><th>Plansza</th><th class="n">Czas</th><th class="n">Punkty</th></tr></thead><tbody>${top.map((r,x)=>`<tr class="${r.p===me?'me':''}"><td>${x+1}. ${who(r.p,r.name)}</td><td>${esc(sizeName(id,r.size))}, ${LEVELS[r.lv-1]?.[0]||''}</td><td class="n">${clock(+r.sec||0)}</td><td class="n">${num(r.pts)}</td></tr>`).join('')}</tbody></table>`:`<p>Nikt jeszcze nie ma tu wyniku. Pierwszy ukończony ${g.arcade?'przejazd':'obrazek lub plansza'} trafi na szczyt.</p>`}<div><a class="btn" href="#${id}">Zagraj w ${g.name}</a></div></section>
${g.arcade?'':`<section class="panel"><h2>Najlepsze czasy</h2>${best.length?`<table><thead><tr><th>Plansza</th><th>Gracz</th><th class="n">Czas</th></tr></thead><tbody>${best.map(r=>`<tr class="${r.pid===me?'me':''}"><td>${esc(sizeName(id,r.size))}, ${LEVELS[r.lv-1]?.[0]||''}</td><td>${who(r.pid,r.name)}</td><td class="n">${clock(+r.sec||0)}</td></tr>`).join('')}</tbody></table>`:'<p>Liczą się tylko plansze ukończone bez podpowiedzi.</p>'}</section>`}</div>`;
}
let dropping=null;
function player(){
  const p=Store.me(),s=Store.sum(p),r=Store.rank(s.xp),typing=document.activeElement===$('nick');
  if(typing)return;
  $('v-gracz').innerHTML=`<section class="panel hero">${face(p.face)}<div style="display:grid;gap:10px"><label for="nick">Imię gracza</label><input id="nick" maxlength="20" autocomplete="off"><p><b>Poziom ${r.l}: ${r.name}</b></p><div class="bar" role="img" aria-label="Postęp do następnego poziomu"><i style="width:${Math.round(100*(s.xp-r.from)/(r.to-r.from))}%"></i></div><p>${num(s.xp)} z ${num(r.to)} doświadczenia do poziomu ${r.l+1}</p></div></section>
<section class="panel stats"><div><b>${num(s.wins)}</b>${plural(s.wins,'wygrana','wygrane','wygranych')}</div><div><b>${num(s.plays)}</b>${plural(s.plays,'gra','gry','gier')}</div><div><b>${long(s.sec)}</b>na tronie</div><div><b>${Store.streak(p)}</b>${plural(Store.streak(p),'dzień','dni','dni')} z rzędu</div><div><b>${Object.keys(p.daily).length}</b>${plural(Object.keys(p.daily).length,'plansza dnia','plansze dnia','plansz dnia')}</div></section>
<section class="panel"><h2>Wygląd</h2><div class="faces" role="group" aria-label="Awatar">${FACES.map(f=>`<button data-f="${f}" aria-pressed="${f===p.face}" aria-label="${typeof f==='number'?A[f-1][0]:f==='zloto'?'Złota kupa':'Glista'}">${face(f)}</button>`).join('')}</div></section>
<section class="panel"><h2>Odznaki: ${Object.keys(p.badges).length} z ${Store.BADGES.length}</h2><div class="badges">${Store.BADGES.map(([id,i,n,d])=>`<div class="${p.badges[id]?'':'no'}">${face(i)}<span><b>${n}</b><small>${d}</small></span></div>`).join('')}</div></section>
${s.plays?`<section class="panel"><h2>Gry</h2><table><thead><tr><th>Gra</th><th class="n">Wygrane</th><th class="n">Czas</th><th class="n">Rekord</th></tr></thead><tbody>${GAME_IDS.filter(k=>s.g[k]).map(k=>`<tr><td>${GAMES[k].name}</td><td class="n">${s.g[k].wins} z ${s.g[k].plays}</td><td class="n">${long(s.g[k].sec)}</td><td class="n">${num(s.g[k].top)}</td></tr>`).join('')}</tbody></table></section>`:''}
<section class="panel"><h2>Gracze</h2><div class="who">${Store.alive().map(q=>`<button class="btn" data-p="${q.id}" aria-pressed="${q.id===p.id}">${face(q.face)}${esc(q.name)}</button>`).join('')}<button data-x="add">Dodaj gracza</button></div>${dropping===p.id?`<p>Usunąć gracza ${esc(p.name)} razem z odznakami i statystykami? Tego nie da się cofnąć.</p><div class="row"><button data-x="yes">Usuń gracza</button><button data-x="no">Zostaw</button></div>`:Store.alive().length>1?'<div><button data-x="drop">Usuń tego gracza</button></div>':''}<p>Zapis: ${Store.state}.</p></section>`;
  $('nick').value=p.name;
}
$('v-rekordy').onclick=e=>{const b=e.target.closest('[data-g]');if(b){recordTab=b.dataset.g;records();$('v-rekordy').querySelector(`[data-g="${recordTab}"]`).focus()}};
$('v-gracz').addEventListener('input',e=>{if(e.target.id==='nick'){const v=e.target.value.trim().slice(0,20);if(v)Store.edit(p=>p.name=v)}});
$('v-gracz').addEventListener('focusout',e=>{if(e.target.id==='nick')setTimeout(player,0)});
$('v-gracz').addEventListener('keydown',e=>{if(e.target.id==='nick'&&e.key==='Enter')e.target.blur()});
$('v-gracz').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const{f,p,x}=b.dataset;
  if(f)Store.edit(q=>q.face=/^\d+$/.test(f)?+f:f);
  if(p){dropping=null;Store.pick(p)}
  if(x==='add'){dropping=null;Store.add(`Gracz ${Store.alive().length+1}`,1+Math.floor(Math.random()*16));$('nick').focus();$('nick').select()}
  if(x==='drop')dropping=Store.me().id;if(x==='no')dropping=null;if(x==='yes'){const id=dropping;dropping=null;Store.drop(id)}
  player();
};
Store.on(()=>{chip();if(!$('v-start').hidden)home();if(!$('v-rekordy').hidden)records();if(!$('v-gracz').hidden)player()});

// ---------- Trasy ----------
function route(){
  let h=location.hash.slice(1);const daily=h==='dzis',t=daily&&dayGame();if(daily)h=t.id;
  const game=GAMES[h],view=game?'play':h==='rekordy'||h==='gracz'?h:'start';
  halt();stop();for(const v of['start','play','rekordy','gracz'])$('v-'+v).hidden=v!==view;$('win').hidden=true;
  document.body.className=game?'playing':'';$('home').hidden=view==='start';$('nav').hidden=!!game;$('opts').hidden=!game;
  $('title').textContent=game?game.name:view==='rekordy'?'Rekordy':view==='gracz'?'Gracz':'Kupodoku';
  chip();scrollTo(0,0);
  if(!game){turn++;job?.terminate();job=null;busy=false;if(view==='rekordy')records();else if(view==='gracz')player();else home();return}
  recordTab=h;
  if(daily){if(read('kupo:dzis')?.daily===t.day&&resume('kupo:dzis'))return;C=null;deal(t.id,t.size,t.lv,t.seed,t.day);return}
  if(resume('kupo:g:'+h))return;
  const last=read('kupo:g:'+h);C=null;if(last&&last.size)deal(h,last.size,last.want||last.lv);else deal(h,...game.def);
}
addEventListener('hashchange',route);

// Kupodoku sprzed zbioru gier: jedna gra pod kluczem "kupodoku", w dwóch starszych układach.
function adopt(o){
  if(!o||!o.sol||o.won||read('kupo:g:sudoku'))return;
  const first=!o.reg,n=o.n,size=first?String(n):o.size,lv=first?{'6-16':1,'9-40':2,'9-33':3,'9-27':5}[o.mode]||3:o.lv;
  const p={size,n,reg:o.reg||GEN.E.rect(n),sol:o.sol,puz:o.puz,lv};
  write('kupo:g:sudoku',{g:'sudoku',size,lv,want:o.want||lv,seed:0,daily:null,p,s:{val:o.val,notes:o.notes},sec:o.sec||0,hints:o.hints||0,undo:(o.undo||[]).slice(-30).map(([val,notes])=>JSON.stringify({val,notes})),over:false,moved:true,old:first||!!o.old});
}
const start=d=>{
  if(!read('kupo:stare')){adopt((d&&d.S)||read('kupodoku'));write('kupo:stare',1)}
  if(d&&d.c&&d.c.g&&GAMES[d.c.g])write(slot(d.c),d.c);
  route();Store.connect();
};
const hot=window.claude?.hot;hot?.snapshot?.(()=>{if(!C)return{};const{u,...c}=C;return{c:{...c,undo:C.undo.slice(-30)}}});
hot?.ready?hot.ready(start):start(hot?.data??{});
}
