// Ekrany i zasady gier. Każda gra: plansza p (z generatora, niezmienna), stan s (zapisywany, cofany) i u (zaznaczenie, narzędzie).
const LEVELS=[['Siku','bardzo łatwe'],['Kupka','łatwe'],['Kupa','średnie'],['Klocek','trudne'],['Zator','bardzo trudne'],['Szambo','ekstremalne']];
const R=n=>Array.from({length:n},(_,i)=>i);
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const KEY='123456789ABCDEFG';
const same=(a,b)=>a.every((x,i)=>x===b[i]);
const cls=(...a)=>a.filter(Boolean).join(' ');
const where=(i,w)=>`Wiersz ${(i/w|0)+1}, kolumna ${i%w+1}`;
const cell=(u,i,c,html,label)=>`<button data-i="${i}" class="${c}" tabindex="${i===u.sel?0:-1}" aria-label="${label}">${html}</button>`;
// Siatka planszy: rzędy, kolumny, najmniejsza szerokość pola w px i ewentualne własne ścieżki.
function lay(b,rows,cols,min=0,rt=`repeat(${rows},minmax(0,1fr))`,ct=`repeat(${cols},minmax(0,1fr))`,ar=cols/rows){b.style.gridTemplate=`${rt}/${ct}`;b.style.setProperty('--ar',ar);b.style.setProperty('--min',min*cols+'px')}
const memo=f=>{const m=new WeakMap();return k=>{if(!m.has(k))m.set(k,f(k));return m.get(k)}};
// Sąsiednie bloki dostają różne odcienie.
const tintOf=memo(reg=>{
  const n=Math.sqrt(reg.length),by=R(n).map(()=>new Set());
  reg.forEach((r,i)=>{for(const j of[i%n<n-1?i+1:i,i+n<n*n?i+n:i])if(reg[j]!==r){by[r].add(reg[j]);by[reg[j]].add(r)}});
  let best=[],low=99;
  for(let t=0;t<60&&low>3;t++){const c=Array(n).fill(-1);for(const r of R(n).sort(()=>Math.random()-.5)){let k=0;while([...by[r]].some(q=>c[q]===k))k++;c[r]=k}if(Math.max(...c)<low){low=Math.max(...c);best=c}}
  return reg.map(r=>Math.min(best[r],4));
});
const ribs=(reg,i,n)=>cls(i%n<n-1&&reg[i+1]!==reg[i]&&'right',i+n<n*n&&reg[i+n]!==reg[i]&&'down');
const lcg=s=>(s.r=s.r*48271%2147483647)/2147483647;
const sq=a=>a.map(n=>[String(n),`${n}×${n}`]);
const nb8=memo(p=>GEN.near8(p.w||p.n,p.h||p.n)),nb4=memo(p=>GEN.near4(p.w||p.n,p.h||p.n));
const GAMES={};

// ---------- Kupodoku ----------
const shapeOf=memo(p=>GEN.E.shape(p.n,p.reg));
const BENT=['5','7','9j','11','13'];
GAMES.sudoku={
  name:'Kupodoku',desc:'Sudoku z kiblami zamiast cyfr',color:'#ff9db5',
  art:()=>cover([[1,10,10,38],[2,52,10,38],[6,10,52,38],[4,52,52,38]],tiles(2,()=>'#fffdfb')),
  sizes:[...sq([4,6,8,9,10,12,14,15,16]).map(a=>[...a,'Równe bloki']),...BENT.map(s=>[s,`${parseInt(s)}×${parseInt(s)} krzywe`,'Krzywe bloki'])],
  def:['6',1],daily:['9',3],cap:{4:3},
  lv:['wystarczy szukać jedynego miejsca dla danej rzeczy.','więcej pustych pól. Czasem trzeba zauważyć, że w pole pasuje już tylko jedna rzecz.','te same sposoby co w Kupce, ale zniknęło każde pole startowe, które dało się zabrać.','trzeba wykluczać parami i na styku bloku z linią. Bez notatek będzie ciężko.','potrzebne są trójki, X-wing albo XY-wing.','nie wystarczą nawet trójki, X-wing i XY-wing. Zostają łańcuchy albo próby.'],
  rule:p=>{const h=GEN.E.BOX[p.n],bent=BENT.includes(p.size);return`W każdym rzędzie, kolumnie i ${bent?'krzywym bloku (jeden odcień, gruba ramka)':`bloku ${h[0]}×${h[1]}`} każda z ${p.n} rzeczy trafia się dokładnie raz. Kropka oznacza pole startowe, a czerwone pole powtórkę.`},
  par:p=>p.n*p.n*[2,4,7,10,14,20][p.lv-1],grid:p=>[p.n,p.n],big:p=>p.n>10,tools:[['note','Notatki','n']],erase:true,
  init:p=>({val:[...p.puz],notes:p.puz.map(()=>[])}),sel:p=>p.puz.indexOf(0),
  info:(p,s)=>`zostało ${s.val.filter(v=>!v).length} pól`,
  draw(p,s,b,u){
    const{n,reg,puz}=p,G=shapeOf(p),h=GEN.E.BOX[n],bent=BENT.includes(p.size),t=bent?tintOf(reg):null,nc=n<5?2:n<10?3:4,nr=Math.ceil(n/nc);
    lay(b,n,n,n>10?28:0);b.classList.toggle('bent',bent);
    b.innerHTML=s.val.map((v,i)=>{
      const bad=v&&G.peers[i].some(j=>s.val[j]===v),k=bent?t[i]:((i/n|0)/h[0]|0)%2^(i%n/h[1]|0)%2;
      return cell(u,i,cls(k&&'t'+k,ribs(reg,i,n),puz[i]&&'given',G.is[u.sel*p.n*p.n+i]&&'peer',v&&v===s.val[u.sel]&&'same',i===u.sel&&'sel',bad&&'bad',i===u.pop&&'pop'),
        v?pic(v):s.notes[i].length?`<span class="notes" style="grid-template:repeat(${nr},minmax(0,1fr))/repeat(${nc},minmax(0,1fr))">${R(n).map(x=>s.notes[i].includes(x+1)?pic(x+1):'<i></i>').join('')}</span>`:'',
        `${where(i,n)}, blok ${reg[i]+1}: ${v?A[v-1][0]:'puste'}${bad?', powtórka':''}`)}).join('');
  },
  pad(p,s,u){const n=p.n;return{wide:n<5?2:n<10?3:4,slim:n<7?n:n<9?4:n<11?5:6,many:n>9,html:R(n).map(x=>{const on=s.notes[u.sel].includes(x+1);return`<button data-v="${x+1}" class="${cls(s.val.filter(v=>v===x+1).length>=n&&'done',on&&'noted')}" title="${A[x][0]}" aria-label="${A[x][0]}, klawisz ${KEY[x]}${on?', w notatkach pola':''}">${pic(x+1)}<span>${KEY[x]} <i>${A[x][0]}</i></span></button>`}).join('')}},
  put(p,s,u,v){
    const i=u.sel;if(p.puz[i]||v>p.n)return;
    if(!v){s.val[i]=0;s.notes[i]=[];return}
    if(u.tool==='note'){s.val[i]=0;const a=s.notes[i],x=a.indexOf(v);x<0?a.push(v):a.splice(x,1);return}
    s.val[i]=s.val[i]===v?0:v;s.notes[i]=[];if(s.val[i]){u.pop=i;for(const j of shapeOf(p).peers[i])s.notes[j]=s.notes[j].filter(x=>x!==v)}
  },
  key(p,s,u,k){const v=KEY.indexOf(k.toUpperCase())+1;if(v)this.put(p,s,u,v);return v>0},
  hint(p,s,u){let i=u.sel;if(s.val[i]===p.sol[i])i=s.val.findIndex((v,j)=>v!==p.sol[j]);if(i<0)return;u.sel=i;u.pop=i;s.val[i]=p.sol[i];s.notes[i]=[];for(const j of shapeOf(p).peers[i])s.notes[j]=s.notes[j].filter(x=>x!==p.sol[i])},
  done:(p,s)=>same(s.val,p.sol)};

// ---------- Kupa czy papier ----------
GAMES.binarne={
  name:'Kupa czy papier',desc:'Dwie rzeczy, nigdy trzy z rzędu',color:'#ffd23e',
  art:()=>cover([[2,10,10,38],[3,52,10,38],[3,10,52,38],[2,52,52,38]],tiles(2,i=>i%3?'#fff':'#ffeef1')),
  sizes:sq([6,8,10,12,14]),def:['6',1],daily:['10',3],cap:{6:3},
  lv:['wystarczą pary i liczenie, a pól startowych jest sporo.','te same sposoby, ale pól startowych jest tak mało, jak się da.','trzeba porównywać wszystkie możliwe układy całej linii.','czasem trzeba sprawdzić, co by było gdyby.'],
  rule:p=>`W każdym rzędzie i kolumnie jest po ${p.n/2} kup i po ${p.n/2} papierów. Trzy takie same rzeczy nie mogą stać obok siebie. Klikaj pole, żeby zmieniać: kupa, papier, puste.`,
  par:p=>p.n*p.n*[1.5,2.5,4,6][p.lv-1],grid:p=>[p.n,p.n],big:p=>p.n>10,erase:true,
  init:p=>({val:[...p.puz]}),sel:p=>p.puz.indexOf(0),info:(p,s)=>`zostało ${s.val.filter(v=>!v).length} pól`,
  draw(p,s,b,u){
    const n=p.n,bad=new Set();
    for(const at of GEN.binLines(n)){for(let x=0;x<n-2;x++){const v=s.val[at[x]];if(v&&v===s.val[at[x+1]]&&v===s.val[at[x+2]])at.slice(x,x+3).forEach(i=>bad.add(i))}for(const v of[1,2]){const o=at.filter(i=>s.val[i]===v);if(o.length>n/2)o.forEach(i=>bad.add(i))}}
    lay(b,n,n,n>10?26:0);
    b.innerHTML=s.val.map((v,i)=>cell(u,i,cls(p.puz[i]&&'given t1',i===u.sel&&'sel',bad.has(i)&&'bad',i===u.pop&&'pop'),v?pic(v+1):'',`${where(i,n)}: ${['puste','kupa','papier'][v]}`)).join('');
  },
  tap(p,s,u,i,alt){if(p.puz[i])return;s.val[i]=(s.val[i]+(alt?2:1))%3;u.pop=i},
  put(p,s,u,v){if(!p.puz[u.sel]&&v<3)s.val[u.sel]=v},key(p,s,u,k){if('12'.includes(k)){this.put(p,s,u,+k);return true}},
  hint(p,s,u){let i=s.val.findIndex((v,j)=>v&&v!==p.sol[j]);if(i<0)i=s.val[u.sel]?s.val.indexOf(0):u.sel;if(i<0)return;s.val[i]=p.sol[i];u.sel=u.pop=i},
  done:(p,s)=>same(s.val,p.sol)};

// ---------- Uwaga, kupa! ----------
const numsOf=memo(p=>nb8(p).map(a=>a.reduce((c,j)=>c+p.mine[j],0)));
const flood=(p,s,i)=>{const q=[i],num=numsOf(p);while(q.length){const x=q.pop();if(s.open[x]||s.flag[x])continue;s.open[x]=1;if(!num[x])q.push(...nb8(p)[x])}};
GAMES.saper={
  name:'Uwaga, kupa!',desc:'Przejdź trawnik i w nic nie wdepnij',color:'#9ed65a',
  art:()=>cover([['flaga',10,8,42],[2,50,46,44]],tiles(2,i=>i%3?'#7cc142':'#8fd14f')),
  sizes:[['8x8','8×8'],['10x10','10×10'],['12x12','12×12'],['16x16','16×16'],['20x16','20×16']],def:['8x8',1],daily:['12x12',2],
  lv:['kup jest mało.','kup jest trochę więcej.','gęsto.','bardzo gęsto.'],noUndo:true,alt:true,keep:true,
  rule:()=>'Liczba mówi, ile kup leży na ośmiu sąsiednich polach. Odkryj wszystkie czyste pola. Prawy przycisk, przytrzymanie palca albo tryb Chorągiewka oznacza kupę. Kliknięcie liczby z kompletem chorągiewek odkrywa resztę sąsiadów. Tej planszy nigdy nie trzeba zgadywać.',
  par:p=>p.w*p.h*[1,1.4,1.9,2.5][p.lv-1],grid:p=>[p.h,p.w],big:p=>p.w>10,tools:[['flag','Chorągiewka','f']],
  init(p){const s={open:p.mine.map(()=>0),flag:p.mine.map(()=>0),dead:-1};flood(p,s,p.start);return s},sel:p=>p.start,
  info:(p,s)=>`kup do oznaczenia: ${p.count-s.flag.reduce((a,b)=>a+b,0)}`,
  draw(p,s,b,u){
    const num=numsOf(p);lay(b,p.h,p.w,p.w>10?26:0);
    b.innerHTML=p.mine.map((m,i)=>{const o=s.open[i],show=s.dead>=0&&m;
      return cell(u,i,cls(o||show?'soil':(i%p.w+(i/p.w|0))%2?'grass':'grass g2',i===s.dead&&'bad',i===u.sel&&'cur',i===u.pop&&'pop'),show?pic(2):s.flag[i]?art('flaga'):o&&num[i]?`<b class="n${num[i]}">${num[i]}</b>`:'',`${where(i,p.w)}: ${show?'kupa':s.flag[i]?'chorągiewka':o?num[i]||'czysto':'zakryte'}`)}).join('');
  },
  tap(p,s,u,i,alt){
    if(s.dead>=0)return;
    const step=j=>{if(p.mine[j])s.dead=j;else flood(p,s,j)};
    if(s.open[i]){const a=nb8(p)[i];if(numsOf(p)[i]&&a.filter(j=>s.flag[j]).length===numsOf(p)[i])for(const j of a)if(!s.flag[j]&&!s.open[j]){step(j);if(s.dead>=0)return}return}
    if(alt||u.tool==='flag'){s.flag[i]^=1;u.pop=i}else if(!s.flag[i])step(i);
  },
  hint(p,s,u){const o=p.mine.map((m,i)=>i).filter(i=>!p.mine[i]&&!s.open[i]),i=o.find(i=>nb8(p)[i].some(j=>s.open[j]))??o[0];if(i==null)return;s.flag[i]=0;flood(p,s,i);u.sel=u.pop=i},
  lost:(p,s)=>s.dead>=0,lostText:'Wdepnięte!',done:(p,s)=>p.mine.every((m,i)=>m||s.open[i])};

// ---------- Kupogram ----------
const sprite=[0,0,0,1,1,0,0,0, 0,0,1,1,1,1,0,0, 0,1,1,1,1,1,1,0, 1,1,0,1,1,0,1,1, 1,1,1,1,1,1,1,1, 0,1,1,0,0,1,1,0, 1,0,1,1,1,1,0,1, 0,1,0,0,0,0,1,0];
GAMES.kupogram={
  name:'Kupogram',desc:'Zamaluj pola i odkryj stworka',color:'#8fdcf0',
  art:()=>cover([],tiles(8,i=>sprite[i]?'#7a4522':'#fffdfb')),
  sizes:sq([5,8,10,12,15,20]),def:['8',1],daily:['12',2],
  lv:['obrazek wypełnia się prawie sam.','trzeba kilka razy wracać do tych samych linii.','mało pewniaków, dużo wracania. Obrazek bywa niesymetryczny.'],alt:true,paint:true,
  rule:()=>'Liczby mówią, jak długie są kolejne zamalowane odcinki w rzędzie i kolumnie. Między odcinkami jest co najmniej jedno puste pole. Przeciągaj, żeby malować. Prawy przycisk albo tryb Krzyżyk oznacza pole na pewno puste.',
  par:p=>p.n*p.n*[1.2,1.8,2.6][p.lv-1],grid:p=>[p.n,p.n],big:p=>p.n>10,tools:[['x','Krzyżyk','x']],
  init:p=>({g:Array(p.n*p.n).fill(0)}),sel:()=>0,info:(p,s)=>`zamalowane ${s.g.filter(x=>x===1).length} z ${p.sol.filter(x=>x).length}`,
  draw(p,s,b,u){
    const n=p.n,m=Math.max(...p.rows.map(a=>a.length),...p.cols.map(a=>a.length)),f=Math.max(1.4,m*.62+.3),t=`minmax(0,${f}fr) repeat(${n},minmax(0,1fr))`,ok=(at,c)=>GEN.runs(at.map(i=>s.g[i]===1?1:0)).join()===c.join();
    lay(b,n+1,n+1,0,t,t,1);b.style.setProperty('--clue',`clamp(8px,${(58/(n+f)).toFixed(2)}cqw,19px)`);
    b.innerHTML='<i class="corner"></i>'+p.cols.map((c,x)=>`<i class="${cls('clue col',ok(R(n).map(r=>r*n+x),c)&&'ok',(x+1)%5===0&&x<n-1&&'right')}">${(c.length?c:[0]).map(v=>`<b>${v}</b>`).join('')}</i>`).join('')
      +R(n).map(r=>`<i class="${cls('clue',ok(R(n).map(c=>r*n+c),p.rows[r])&&'ok',(r+1)%5===0&&r<n-1&&'down')}">${(p.rows[r].length?p.rows[r]:[0]).map(v=>`<b>${v}</b>`).join('')}</i>`
      +R(n).map(c=>{const i=r*n+c,v=s.g[i];return cell(u,i,cls(v===1&&'full',(c+1)%5===0&&c<n-1&&'right',(r+1)%5===0&&r<n-1&&'down',i===u.sel&&'cur'),v===2?art('nie'):'',`${where(i,n)}: ${['nieznane','zamalowane','puste'][v]}`)}).join('')).join('');
  },
  // Pociągnięcie: pierwsze pole ustala wartość, dalsze zmieniają tylko pola w tym samym stanie co ono.
  stroke(p,s,u,i,alt){const x=alt||u.tool==='x'?2:1,from=s.g[i];return{from,to:from===x?0:x}},
  brush(s,i,k){if(s.g[i]===k.from)s.g[i]=k.to},
  tap(p,s,u,i,alt){this.brush(s,i,this.stroke(p,s,u,i,alt))},
  hint(p,s,u){const o=p.sol.map((v,i)=>i).filter(i=>(s.g[i]===1)!==!!p.sol[i]&&(p.sol[i]||s.g[i]===1)),i=o[Math.random()*o.length|0];if(i==null)return;s.g[i]=p.sol[i]?1:2;u.sel=i},
  done:(p,s)=>p.sol.every((v,i)=>(s.g[i]===1)===!!v)};

// ---------- Hydraulik ----------
const pipe=(m,wet,src)=>{const d=['M50 50V-4','M50 50H104','M50 50V104','M50 50H-4'].filter((_,k)=>m>>k&1).join(''),end=[1,2,4,8].includes(m);return`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" stroke="#43200f" stroke-width="38" fill="none" stroke-linecap="butt" stroke-linejoin="round"/>${end||src?'<circle cx="50" cy="50" r="28" fill="#43200f"/>':'<circle cx="50" cy="50" r="19" fill="#43200f"/>'}<path d="${d}" stroke="${wet?'#4fc0e0':'#b4c0cc'}" stroke-width="26" fill="none"/>${end||src?`<circle cx="50" cy="50" r="22" fill="${wet?'#4fc0e0':'#b4c0cc'}"/>`:`<circle cx="50" cy="50" r="13" fill="${wet?'#4fc0e0':'#b4c0cc'}"/>`}${src?'<use href="#s1" x="24" y="22" width="52" height="52"/>':''}</svg>`};
GAMES.rury={
  name:'Hydraulik',desc:'Obracaj rury, aż woda dojdzie wszędzie',color:'#b9c6d3',
  art:()=>cover([[11,18,14,72]],tiles(1,()=>'#e9f6fb')),
  sizes:sq([5,7,9,11,13]),def:['5',1],daily:['9',2],
  lv:['co trzecia rura jest już dobrze przykręcona.','wszystkie rury są luźne.','rury przechodzą przez krawędź planszy na drugą stronę.','długie, kręte rury, które przechodzą przez krawędź.'],alt:true,
  rule:p=>`Klikaj, żeby obracać rury. Woda płynie od kibla i ma dotrzeć do każdej rury, bez żadnego otwartego końca.${p.wrap?' Rura wychodząca za krawędź wraca z przeciwnej strony.':''} Tryb Przykręć blokuje rurę, żeby nie ruszyć jej przypadkiem.`,
  par:p=>p.n*p.n*[1.2,1.8,3,3.5][p.lv-1],grid:p=>[p.n,p.n],big:p=>p.n>10,tools:[['lock','Przykręć','l']],
  init:p=>({cur:[...p.start],lock:[...p.lock]}),sel:p=>p.src,info:(p,s)=>`z wodą ${GEN.water(p,s.cur).wet.size} z ${p.n*p.n}`,
  draw(p,s,b,u){const w=GEN.water(p,s.cur).wet;lay(b,p.n,p.n,p.n>10?26:0);b.innerHTML=s.cur.map((m,i)=>cell(u,i,cls('flat',s.lock[i]&&'t1 given',i===u.sel&&'cur',i===u.pop&&'pop'),pipe(m,w.has(i),i===p.src),`${where(i,p.n)}: rura ${['w górę','w prawo','w dół','w lewo'].filter((_,k)=>m>>k&1).join(', ')}${w.has(i)?', z wodą':''}${s.lock[i]?', przykręcona':''}`)).join('')},
  tap(p,s,u,i,alt){if(p.lock[i])return;if(u.tool==='lock'){s.lock[i]^=1;return}if(!s.lock[i])s.cur[i]=GEN.turnPipe(s.cur[i],alt?3:1)},
  hint(p,s,u){const o=R(p.n*p.n).filter(i=>s.cur[i]!==p.sol[i]);if(!o.length)return;const w=GEN.water(p,s.cur).wet,i=o.find(i=>w.has(i))??o[0];s.cur[i]=p.sol[i];s.lock[i]=1;u.sel=u.pop=i},
  done:(p,s)=>GEN.water(p,s.cur).done};

// ---------- Papier do kibla ----------
const cycle=(v,alt)=>alt?(v===1?0:1):[2,0,1][v]; // puste → wykluczone → rzecz → puste
GAMES.papier={
  name:'Papier do kibla',desc:'Każdy kibel dostaje swoją rolkę',color:'#c9a4f5',
  art:()=>cover([[1,6,24,50],[3,48,24,46]],tiles(1,()=>'#fffdfb')),
  sizes:sq([6,8,10,12,14]),def:['6',1],daily:['10',2],
  lv:['wystarczy liczyć rolki i skreślać pola.','czasem trzeba sprawdzić, co by było gdyby.','jak w Kupce, ale brakuje części liczb.'],alt:true,
  rule:()=>'Obok każdego kibla (nie na skos) stoi jego własna rolka papieru. Rolki nigdy się nie stykają, nawet rogami. Liczby mówią, ile rolek jest w rzędzie i kolumnie. Pierwsze kliknięcie wyklucza pole, drugie stawia rolkę.',
  par:p=>p.n*p.n*[1.5,3,4][p.lv-1],grid:p=>[p.n,p.n],big:p=>p.n>10,
  init:p=>({m:Array(p.n*p.n).fill(0)}),sel:p=>p.tree.indexOf(0),info:(p,s)=>`rolki ${s.m.filter(x=>x===1).length} z ${p.sol.filter(x=>x).length}`,
  draw(p,s,b,u){
    const n=p.n,t=`repeat(${n},minmax(0,1fr)) minmax(0,.8fr)`;lay(b,n+1,n+1,n>10?24:0,t,t,1);
    const num=(v,at)=>{const k=at.filter(i=>s.m[i]===1).length;return`<i class="${cls('clue one',v>=0&&k===v&&'ok',v>=0&&k>v&&'bad')}">${v<0?'?':v}</i>`};
    b.innerHTML=R(n).map(r=>R(n).map(c=>{const i=r*n+c,v=s.m[i],bad=v===1&&nb8(p)[i].some(j=>s.m[j]===1);
      return cell(u,i,cls(p.tree[i]&&'t3',v===2&&'dry',i===u.sel&&'cur',bad&&'bad',i===u.pop&&'pop'),p.tree[i]?pic(1):v===1?pic(3):v===2?art('nie'):'',`${where(i,n)}: ${p.tree[i]?'kibel':['puste','rolka','wykluczone'][v]}`)}).join('')+num(p.rows[r],R(n).map(c=>r*n+c))).join('')+p.cols.map((v,c)=>num(v,R(n).map(r=>r*n+c))).join('')+'<i class="corner"></i>';
  },
  tap(p,s,u,i,alt){if(!p.tree[i]){s.m[i]=cycle(s.m[i],alt);u.pop=i}},
  hint(p,s,u){let i=s.m.findIndex((v,j)=>v===1&&!p.sol[j]);if(i>=0){s.m[i]=2;u.sel=i;return}const o=R(p.n*p.n).filter(j=>p.sol[j]&&s.m[j]!==1);i=o[Math.random()*o.length|0];if(i==null)return;s.m[i]=1;u.sel=u.pop=i},
  done:(p,s)=>p.sol.every((v,i)=>(s.m[i]===1)===!!v)};

// ---------- Święty spokój ----------
GAMES.spokoj={
  name:'Święty spokój',desc:'Jeden kibel na pokój, żadnych sąsiadów',color:'#ffb27a',
  art:()=>cover([[1,38,8,26],[1,66,37,26],[1,9,66,26]],tiles(3,i=>['#ffeef1','#fff','#fff1cf','#ffeef1','#fff1cf','#fff1cf','#e9e2fb','#e9e2fb','#fff1cf'][i])),
  sizes:sq([5,6,7,8,9,10]),def:['5',1],daily:['8',2],cap:{5:3},
  lv:['zawsze jest pokój, rząd lub kolumna z jednym wolnym polem.','trzeba skreślać pola, które zablokowałyby cały pokój.','trzeba łączyć kilka pokoi i kilka linii naraz.','te sposoby nie wystarczą, czekają Cię próby.'],alt:true,
  rule:()=>'W każdym rzędzie, kolumnie i pokoju (jeden odcień, gruba ramka) stoi dokładnie jeden kibel. Kible nie stykają się nawet rogami. Pierwsze kliknięcie wyklucza pole, drugie stawia kibel.',
  par:p=>p.n*p.n*[1.5,2.5,4,6][p.lv-1],grid:p=>[p.n,p.n],
  init:p=>({m:Array(p.n*p.n).fill(0)}),sel:()=>0,info:(p,s)=>`kible ${s.m.filter(x=>x===1).length} z ${p.n}`,
  draw(p,s,b,u){const n=p.n,t=tintOf(p.reg),on=R(n*n).filter(i=>s.m[i]===1),clash=i=>on.some(j=>j!==i&&((i/n|0)===(j/n|0)||i%n===j%n||p.reg[i]===p.reg[j]||nb8(p)[i].includes(j)));lay(b,n,n);b.classList.add('bent');
    b.innerHTML=s.m.map((v,i)=>{const bad=v===1&&clash(i);return cell(u,i,cls(t[i]&&'t'+t[i],ribs(p.reg,i,n),i===u.sel&&'cur',bad&&'bad',i===u.pop&&'pop'),v===1?pic(1):v===2?art('nie'):'',`${where(i,n)}, pokój ${p.reg[i]+1}: ${['puste','kibel','wykluczone'][v]}${bad?', konflikt':''}`)}).join('')},
  tap(p,s,u,i,alt){s.m[i]=cycle(s.m[i],alt);u.pop=i},
  hint(p,s,u){const ok=i=>p.sol[i/p.n|0]===i%p.n;let i=s.m.findIndex((v,j)=>v===1&&!ok(j));if(i>=0){s.m[i]=2;u.sel=i;return}const o=R(p.n*p.n).filter(j=>ok(j)&&s.m[j]!==1);i=o[Math.random()*o.length|0];if(i==null)return;s.m[i]=1;u.sel=u.pop=i},
  done:(p,s)=>s.m.every((v,i)=>(v===1)===(p.sol[i/p.n|0]===i%p.n))};

// ---------- Przepychacz ----------
GAMES.sokoban={
  name:'Przepychacz',desc:'Wepchnij każdą kupę do kibla',color:'#ff8d7a',
  art:()=>cover([[4,4,28,48],[2,50,34,42]],tiles(1,()=>'#ffeef1')),
  sizes:[['7','7×7'],['8','8×8'],['9','9×9'],['10','10×10']],def:['7',1],daily:['8',3],
  lv:['jedna kupa.','dwie kupy.','trzy kupy.','trzy kupy i dłuższa droga.','cztery kupy.'],dpad:true,
  rule:p=>`Kupy można tylko pchać, po jednej naraz, nigdy ciągnąć. Najkrótsze rozwiązanie ma ${p.pushes} pchnięć. Chodź strzałkami, przeciągnięciem albo klikając pole. W razie zaklinowania użyj Cofnij.`,
  par:p=>p.pushes*[6,7,8,10,12][p.lv-1],skill:(p,s)=>Math.min(1.5,1.5*p.pushes/Math.max(1,s.push)),
  init:p=>({box:[...p.boxes],man:p.man,push:0}),sel:p=>p.man,info:(p,s)=>`pchnięcia ${s.push}, najmniej ${p.pushes}`,
  draw(p,s,b,u){lay(b,p.h,p.w);b.innerHTML=p.wall.map((w,i)=>{if(w)return`<i class="wall"></i>`;const goal=p.goals.includes(i),box=s.box.includes(i),man=s.man===i;
    return`<button data-i="${i}" tabindex="-1" class="${cls('flat',(i%p.w+(i/p.w|0))%2&&'t1',goal&&box&&'ready',i===u.hint&&'hint',i===u.pop&&'pop')}" aria-label="${where(i,p.w)}: ${man?'przepychacz':box?goal?'kupa w kiblu':'kupa':goal?'kibel':'podłoga'}">${goal&&!box?art('dziura'):''}${box?pic(2):''}${man?pic(4):''}</button>`}).join('')},
  move(p,s,u,d){const e=GEN.DIR(p.w)[d],to=s.man+e,k=s.box.indexOf(to);if(p.wall[to])return;if(k>=0){const z=to+e;if(p.wall[z]||s.box.includes(z))return;s.box[k]=z;s.push++;if(p.goals.includes(z))u.pop=z}s.man=to;u.hint=-1},
  tap(p,s,u,i){const d=GEN.DIR(p.w).indexOf(i-s.man);if(d>=0)return this.move(p,s,u,d);if(!s.box.includes(i)&&GEN.reach(p.wall,new Set(s.box),s.man,p.w).seen[i]){s.man=i;u.hint=-1}},
  ask:(p,s)=>[p,s.box,s.man],answer(p,s,u,r){if(!r||!r.length)return'Stąd już się nie da. Cofnij kilka ruchów.';const[i,d]=r[0];u.hint=i;return`Pchnij zaznaczoną kupę ${['w górę','w prawo','w dół','w lewo'][d]}. Zostało co najmniej ${r.length} pchnięć.`},
  done:(p,s)=>s.box.every(b=>p.goals.includes(b))};

// ---------- Gaś światło! ----------
GAMES.swiatlo={
  name:'Gaś światło!',desc:'Zgaś całą łazienkę jak najszybciej',color:'#6f7bd6',
  art:()=>cover([['zarowka',10,8,40],['zgaszona',52,8,38],['zgaszona',10,51,38],['zarowka',51,50,40]],tiles(2,i=>i%3?'#2a3160':'#ffe98a')),
  sizes:sq([3,4,5,6,7]),def:['4',1],daily:['5',3],
  lv:['kilka ruchów.','trochę ruchów.','dużo ruchów.','część kafelków jest zepsuta i niczego nie przełącza.'],
  rule:p=>`Kliknięcie przełącza światło na polu i u czterech sąsiadów. Zgaś wszystko. Da się w ${p.best} ruchach.`,
  par:p=>p.best*8+p.n*4,skill:(p,s)=>Math.min(1.5,1.5*p.best/Math.max(1,s.k)),grid:p=>[p.n,p.n],
  init:p=>({lit:[...p.lit],k:0}),sel:p=>p.hole.indexOf(0),info:(p,s)=>`ruchy ${s.k}, najmniej ${p.best}`,
  draw(p,s,b,u){lay(b,p.n,p.n);b.innerHTML=s.lit.map((v,i)=>p.hole[i]?'<i class="wall dark"></i>':cell(u,i,cls(v?'lit':'off',i===u.hint&&'hint',i===u.sel&&'cur'),art(v?'zarowka':'zgaszona'),`${where(i,p.n)}: ${v?'świeci':'zgaszone'}`)).join('')},
  tap(p,s,u,i){if(p.hole[i])return;for(const j of[i,...nb4(p)[i]])if(!p.hole[j])s.lit[j]^=1;s.k++;u.hint=-1},
  hint(p,s,u){const o=GEN.darken(p.n,p.hole,s.lit);if(o&&o.length){u.hint=u.sel=o[0];return`Kliknij zaznaczone pole. Stąd najmniej ${o.length} ruchów.`}},
  done:(p,s)=>s.lit.every(x=>!x)};

// ---------- Pary ----------
GAMES.pary={
  name:'Pary w toalecie',desc:'Zapamiętaj, co jest pod kafelkami',color:'#5fd0bd',
  art:()=>cover([[6,8,10,40],['kropla',56,14,32],['kropla',14,56,32],[6,52,52,40]],tiles(2,i=>i%3?'#4fb6d4':'#fff')),
  sizes:[['12','12 kafelków'],['18','18 kafelków'],['24','24 kafelki'],['30','30 kafelków']],def:['12',1],daily:['24',1],
  lv:['zwykłe pary.','trzeba znaleźć trójki.','pary, ale co trzecie pudło dwa zakryte kafelki zamieniają się miejscami.'],noUndo:true,
  rule:p=>`Odkrywaj po ${p.k===3?'trzy kafelki i szukaj trójek':'dwa kafelki i szukaj par'}. Liczy się jak najmniej prób.${p.lv===3?' Po co trzecim pudle dwa zaznaczone kafelki zamieniają się miejscami.':''}`,
  par:p=>p.N*[5,7,7][p.lv-1],skill:(p,s)=>Math.min(1.5,1.9*(p.N/p.k)/Math.max(1,s.tries)),grid:p=>[p.N/(p.N>12?6:4),p.N>12?6:4],
  init:p=>({cards:[...p.cards],up:[],got:[],tries:0,miss:0,swap:[]}),sel:()=>0,wake(p,s){if(s.up.length>=p.k)s.up=[];s.peek=false},
  info:(p,s)=>`znalezione ${s.got.length/p.k} z ${p.N/p.k}, próby ${s.tries}`,
  draw(p,s,b,u){const[h,w]=this.grid(p);lay(b,h,w);b.innerHTML=s.cards.map((v,i)=>{const got=s.got.includes(i),on=got||s.peek||s.up.includes(i);return cell(u,i,cls(on?got?'t2':'':'back',s.swap.includes(i)&&'hint',i===u.sel&&'cur',i===u.pop&&'pop'),on?pic(v):art('kropla'),`Kafelek ${i+1}: ${on?A[v-1][0]:'zakryty'}`)}).join('')},
  tap(p,s,u,i,alt,api){
    if(s.up.length>=p.k||s.up.includes(i)||s.got.includes(i)||s.peek)return;
    s.up.push(i);s.swap=[];u.pop=i;if(s.up.length<p.k)return;
    s.tries++;if(s.up.every(j=>s.cards[j]===s.cards[i])){s.got.push(...s.up);s.up=[];return}
    api.later(950,()=>{s.up=[];s.miss++;if(p.lv===3&&s.miss%3===0){const o=s.cards.map((_,j)=>j).filter(j=>!s.got.includes(j));if(o.length>2){const a=o.splice(Math.random()*o.length|0,1)[0],c=o[Math.random()*o.length|0];[s.cards[a],s.cards[c]]=[s.cards[c],s.cards[a]];s.swap=[a,c]}}});
  },
  hint(p,s,u,api){if(s.up.length>=p.k)return;s.peek=true;api.later(1100,()=>{s.peek=false})},done:(p,s)=>s.got.length===p.N};

// ---------- Przesuwanka ----------
GAMES.przesuwanka={
  name:'Przesuwanka',desc:'Poskładaj obrazek z kafelków',color:'#f2c078',
  art:()=>`<svg viewBox="0 0 100 100" aria-hidden="true">${[[0,0,8,8],[1,0,53,8],[0,1,8,53]].map(([c,r,x,y])=>`<rect x="${x}" y="${y}" width="40" height="40" rx="4" fill="#fffdfb"/><svg x="${x}" y="${y}" width="40" height="40" viewBox="${c*50} ${r*50} 50 50"><use href="#s6" width="100" height="100"/></svg>`).join('')}</svg>`,
  sizes:sq([3,4,5,6]),def:['3',1],daily:['4',2],
  lv:['obrazek jest tylko trochę pomieszany.','obrazek jest całkiem pomieszany.','całkiem pomieszany i bez numerków.'],
  rule:()=>'Przesuwaj kafelki w puste miejsce, aż powstanie obrazek. Kliknij kafelek w tym samym rzędzie lub kolumnie co luka, użyj strzałek albo przeciągnij.',
  par:p=>[0,0,0,60,180,360,600][p.n]*[.6,1,1.3][p.lv-1],swipe:true,
  init:p=>({t:[...p.start],k:0}),sel:p=>p.start.indexOf(1),info:(p,s)=>`ruchy ${s.k}`,
  draw(p,s,b,u){const n=p.n,w=100/n,end=this.done(p,s);lay(b,n,n);b.innerHTML=s.t.map((v,i)=>{if(!v&&!end)return'<i class="gap"></i>';const k=(v||n*n)-1;return`<button data-i="${i}" tabindex="${v===1?0:-1}" class="flat ${(k%n+(k/n|0))%2?'t1':''}" aria-label="${where(i,n)}: kafelek ${k+1}"><svg viewBox="${k%n*w} ${(k/n|0)*w} ${w} ${w}" aria-hidden="true"><use href="#s${p.pic}" width="100" height="100"/></svg>${p.lv<3&&!end?`<b class="tag">${k+1}</b>`:''}</button>`}).join('')},
  tap(p,s,u,i){const n=p.n,z=s.t.indexOf(0);if(i===z||((i/n|0)!==(z/n|0)&&i%n!==z%n))return;const e=(i/n|0)===(z/n|0)?Math.sign(i-z):Math.sign(i-z)*n;for(let j=z;j!==i;j+=e){s.t[j]=s.t[j+e];s.k++}s.t[i]=0},
  move(p,s,u,d){const n=p.n,z=s.t.indexOf(0),j=[z+n<n*n?z+n:-1,z%n?z-1:-1,z-n,z%n<n-1?z+1:-1][d];if(j>=0)this.tap(p,s,u,j)},
  done:(p,s)=>s.t.every((v,i)=>v===(i+1)%(p.n*p.n))};

// ---------- Złota kupa (2048) ----------
const CHAIN=['s10','s16','s15','s9','s7','s12','s3','s5','s4','s6','a-zloto','s1','a-puchar'];
const HUE=['#eef8d8','#f7dbe2','#dfe6fb','#ffe3c7','#ece0fd','#fff3c4','#ffd3e0','#cfe0ff','#ffc9c4','#fff0a8','#fff','#d2f1fa','#ffe98a'];
// Linie pól liczone od krawędzi, do której wszystko się zsuwa: góra, prawo, dół, lewo.
const slots=(n,d)=>R(n).map(k=>R(n).map(x=>[x*n+k,k*n+n-1-x,(n-1-x)*n+k,k*n+x][d]));
const GOAL=n=>n<4?8:n>5?12:11;
GAMES.zlota={
  name:'Złota kupa',desc:'Łącz takie same aż do złotej',color:'#ffe04a',arcade:true,noUndo:true,dpad:true,
  art:()=>cover([['zloto',14,12,72]],tiles(1,()=>'#fff7d6')),
  sizes:sq([3,4,5,6]),def:['4',1],
  lv:['pusta plansza.','na planszy tkwi trochę korków.','korków jest więcej.'],
  rule:p=>`Strzałki albo przeciągnięcie przesuwają wszystko naraz. Dwie takie same rzeczy łączą się w następną. Cel: ${2**GOAL(p.n)}${GOAL(p.n)===11?', czyli złota kupa':''}. Potem graj dalej o rekord.`,
  init:p=>({t:[...p.start],score:0,peak:1,r:p.rs}),info:(p,s)=>`${s.score} pkt, najlepsze ${2**s.peak}`,
  draw(p,s,b,u){lay(b,p.n,p.n);b.innerHTML=s.t.map((v,i)=>p.wall[i]?`<i class="wall cork">${art('korek')}</i>`:v?`<i class="${cls('tile',i===s.born&&'pop')}" style="background:${HUE[Math.min(v,13)-1]}"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#${CHAIN[Math.min(v,13)-1]}"/></svg><b>${2**v}</b></i>`:'<i class="tile none"></i>').join('')},
  slide(p,t,d){let gain=0,peak=0;const o=[...t];for(const line of slots(p.n,d)){let seg=[];const flush=()=>{const v=seg.map(i=>t[i]).filter(Boolean),r=[];for(let x=0;x<v.length;x++)if(v[x]===v[x+1]){r.push(v[x]+1);gain+=2**(v[x]+1);x++}else r.push(v[x]);seg.forEach((i,x)=>{o[i]=r[x]||0;peak=Math.max(peak,o[i])});seg=[]};for(const i of line)if(p.wall[i])flush();else seg.push(i);flush()}return{o,gain,peak,hit:!same(o,t)}},
  move(p,s,u,d){const r=this.slide(p,s.t,d);if(!r.hit)return;s.t=r.o;s.score+=r.gain;const e=R(p.n*p.n).filter(i=>!s.t[i]&&!p.wall[i]);if(e.length){const i=e[lcg(s)*e.length|0];s.t[i]=lcg(s)<.9?1:2;s.born=i}s.peak=Math.max(s.peak,r.peak)},
  over(p,s){return!R(4).some(d=>this.slide(p,s.t,d).hit)},good:(p,s)=>s.peak>=GOAL(p.n),score:(p,s)=>s.score,peak:s=>s.peak,xp:x=>Math.round(x/90)};

// ---------- Glista ----------
GAMES.glista={
  name:'Glista',desc:'Jedz, rośnij i nie ugryź się w ogon',color:'#f79ac0',arcade:true,noUndo:true,dpad:true,
  art:()=>cover([['glista',6,8,84],[16,8,8,26]],tiles(1,()=>'#e4f3dc')),
  sizes:sq([12,16,20]),def:['12',1],
  lv:['bez ścian, a krawędź przenosi na drugą stronę.','ściany dookoła.','ściany i losowe przeszkody.','labirynt.'],
  rule:()=>'Kieruj strzałkami, klawiszami WSAD albo przeciągnięciem. Każdy kąsek wydłuża i przyspiesza glistę. Cel: 10 kąsków. Spacja zatrzymuje grę.',
  init(p){const s={body:[...p.start],dir:1,next:1,eat:0,r:p.rs,dead:false,run:false,food:-1};this.serve(p,s);return s},wake(p,s){s.run=false},
  serve(p,s){const e=R(p.n*p.n).filter(i=>!p.wall[i]&&!s.body.includes(i));s.food=e.length?e[lcg(s)*e.length|0]:-1;s.kind=1+(lcg(s)*16|0)},
  info:(p,s)=>s.run?`kąski ${s.eat}`:s.dead?`kąski ${s.eat}`:'ruszaj strzałką albo przeciągnięciem',
  draw(p,s,b){
    const n=p.n,xy=i=>[i%n+.5,(i/n|0)+.5];lay(b,1,1,0,undefined,undefined,1);
    let d='',was=null;for(const i of s.body){const[x,y]=xy(i);d+=(was&&Math.abs(was[0]-x)+Math.abs(was[1]-y)===1?'L':'M')+x+' '+y+(was&&Math.abs(was[0]-x)+Math.abs(was[1]-y)===1?'':'h.01');was=[x,y]}
    const[hx,hy]=xy(s.body[0]),[ex,ey]=[[.2,0],[0,.2],[.2,0],[0,.2]][s.dir],[fx,fy]=[[0,-.12],[.12,0],[0,.12],[-.12,0]][s.dir];
    b.innerHTML=`<svg class="yard" viewBox="0 0 ${n} ${n}" role="img" aria-label="Glista, długość ${s.body.length}"><rect width="${n}" height="${n}" fill="#e4f3dc"/>${R(n*n).filter(i=>(i%n+(i/n|0))%2).map(i=>`<rect x="${i%n}" y="${i/n|0}" width="1" height="1" fill="#d6ebc9"/>`).join('')}${R(n*n).filter(i=>p.wall[i]).map(i=>`<use href="#a-mur" x="${i%n}" y="${i/n|0}" width="1" height="1"/>`).join('')}${s.food>=0?`<use href="#s${s.kind}" x="${s.food%n+.04}" y="${(s.food/n|0)+.04}" width=".92" height=".92"/>`:''}<path d="${d}" stroke="#43200f" stroke-width=".88" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${s.dead?'#b98a95':'#ff8fa8'}" stroke-width=".64" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${hx+ex+fx}" cy="${hy+ey+fy}" r=".09" fill="#43200f"/><circle cx="${hx-ex+fx}" cy="${hy-ey+fy}" r=".09" fill="#43200f"/></svg>`;
  },
  move(p,s,u,d){if(s.dead)return;if((d+2)%4!==s.dir)s.next=d;s.run=true},
  pause(s){s.run=false},
  tick(p,s){
    if(!s.run||s.dead)return 0;s.dir=s.next;
    const n=p.n,h=s.body[0];let r=(h/n|0)+[-1,0,1,0][s.dir],c=h%n+[0,1,0,-1][s.dir];
    if(p.wrap){r=(r+n)%n;c=(c+n)%n}
    const i=r*n+c,eat=i===s.food;if(r<0||c<0||r>=n||c>=n||p.wall[i]||(s.body.includes(i)&&!(i===s.body[s.body.length-1]&&!eat))){s.dead=true;s.run=false;return 0}
    s.body.unshift(i);if(eat){s.eat++;this.serve(p,s)}else s.body.pop();
    return Math.max(75,200-p.lv*10-s.eat*3);
  },
  over:(p,s)=>s.dead||s.food<0,good:(p,s)=>s.eat>=10,score:(p,s)=>s.eat*10*(p.lv+(p.n===12?1:0)),peak:s=>s.eat,xp:x=>Math.round(x/6)};

// ---------- Spuszczanka ----------
GAMES.spuszczanka={
  name:'Spuszczanka',desc:'Spuszczaj grupy, wyczyść wszystko',color:'#4fc0e0',arcade:true,noUndo:true,
  art:()=>cover([[7,9,66,26],[7,37,66,26],[6,65,66,26],[2,9,37,26],[6,37,37,26],[2,9,8,26]],tiles(3,i=>[1,2,5].includes(i)?'#d9f3fa':'#fffdfb')),
  sizes:sq([8,10,12]),def:['8',1],
  lv:['trzy rzeczy.','cztery rzeczy.','pięć rzeczy.','sześć rzeczy.'],
  rule:()=>'Kliknij grupę co najmniej dwóch takich samych rzeczy, żeby ją spuścić. Większa grupa daje dużo więcej punktów. Każdą planszę da się wyczyścić do zera, a za to jest premia.',
  init:p=>({cols:p.cols.map(c=>[...c]),score:0,big:0}),sel:p=>p.n*(p.n-1),info:(p,s)=>`${s.score} pkt, zostało ${s.cols.flat().length}`,grid:p=>[p.n,p.n],big:p=>p.n>10,
  spot:(p,i)=>[i%p.n,p.n-1-(i/p.n|0)],
  group(p,s,i){const[x,y]=this.spot(p,i);return GEN.group(s.cols,x,y).map(([a,b])=>(p.n-1-b)*p.n+a)},
  draw(p,s,b,u){const n=p.n,g=new Set(this.group(p,s,u.sel));lay(b,n,n,n>10?26:0);b.innerHTML=R(n*n).map(i=>{const[x,y]=this.spot(p,i),v=(s.cols[x]||[])[y];return cell(u,i,cls(!v&&'none',v&&g.has(i)&&g.size>1&&'grp',i===u.sel&&'cur'),v?pic(v):'',`${where(i,n)}: ${v?A[v-1][0]:'pusto'}`)}).join('')},
  hover(p,s,i){const g=this.group(p,s,i);return g.length>1?g:[]},
  tap(p,s,u,i){const[x,y]=this.spot(p,i),g=GEN.group(s.cols,x,y);if(g.length<2)return;s.score+=g.length*(g.length-1)*5*p.lv;s.big=Math.max(s.big,g.length);for(const[a,b]of g.sort((q,w)=>w[1]-q[1]))s.cols[a].splice(b,1);s.cols=s.cols.filter(c=>c.length);while(s.cols.length<p.n)s.cols.push([]);if(!s.cols.flat().length)s.score+=1000*p.lv},
  over:(p,s)=>!s.cols.some((c,x)=>c.some((v,y)=>c[y+1]===v||(s.cols[x+1]||[])[y]===v)),good:(p,s)=>s.cols.flat().length<=p.n,score:(p,s)=>s.score,peak:s=>s.big,xp:x=>Math.round(x/80)};

const GAME_IDS=['sudoku','saper','kupogram','rury','sokoban','papier','spokoj','binarne','swiatlo','pary','przesuwanka','zlota','glista','spuszczanka'];
const levelsOf=(id,size)=>GAMES[id].lv.slice(0,(GAMES[id].cap||{})[parseInt(size)]||9);
const sizeName=(id,size)=>(GAMES[id].sizes.find(a=>a[0]===size)||[0,size])[1];
