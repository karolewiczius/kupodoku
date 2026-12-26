// Gracze, punkty, rekordy i odznaki. Zapis lokalny, a na claude.ai także w prywatnej bazie właściciela konta.
const Store=(()=>{
  const LS='kupo:gracze',load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const dev=load('kupo:urzadzenie')||uid();put('kupo:urzadzenie',dev);
  const today=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const blank=()=>({v:1,players:{},tops:{},best:{}});
  const fresh=(name,face)=>({id:uid(),name,face,at:Date.now(),born:Date.now(),dev:{},days:{},daily:{},badges:{}});
  let D={...blank(),...load(LS,{})},cur=load('kupo:gracz'),listeners=[],remote=null,state='lokalnie';
  const alive=()=>Object.values(D.players).filter(p=>!p.gone).sort((a,b)=>a.born-b.born);
  // Bez gracza w zapisie powstaje jeden tymczasowy. Znika przy scalaniu, jeśli nic nie zagrał.
  function me(){
    if(!D.players[cur]||D.players[cur].gone){let p=alive()[0];if(!p){p=fresh('Gracz',2);p.auto=true;D.players[p.id]=p}cur=p.id;put('kupo:gracz',cur)}
    return D.players[cur];
  }
  // Liczniki są osobne dla każdego urządzenia, więc scalanie niczego nie gubi ani nie liczy podwójnie.
  const mine=p=>p.dev[dev]||(p.dev[dev]={rev:0,xp:0,g:{}});
  const played=p=>Object.values(p.dev).some(d=>d.rev);
  const topSort=a=>a.sort((x,y)=>y.pts-x.pts||x.at-y.at);
  function merge(a,b){
    const o=blank();
    for(const id of new Set([...Object.keys(a.players),...Object.keys(b.players)])){
      const x=a.players[id],y=b.players[id];if(!x||!y){o.players[id]=structuredClone(x||y);continue}
      const p=structuredClone(x.at>=y.at?x:y),q=x.at>=y.at?y:x;
      for(const d in q.dev)if(!p.dev[d]||q.dev[d].rev>p.dev[d].rev)p.dev[d]=structuredClone(q.dev[d]);
      p.days={...q.days,...p.days};for(const k in q.daily)p.daily[k]=Math.max(p.daily[k]||0,q.daily[k]);
      for(const k in q.badges)p.badges[k]=Math.min(p.badges[k]||Infinity,q.badges[k]);
      o.players[id]=p;
    }
    for(const g of new Set([...Object.keys(a.tops),...Object.keys(b.tops)])){const m=new Map();for(const r of[...(a.tops[g]||[]),...(b.tops[g]||[])])m.set(r.id,r);o.tops[g]=topSort([...m.values()]).slice(0,10)}
    for(const k of new Set([...Object.keys(a.best),...Object.keys(b.best)])){const m={...(a.best[k]||{})};for(const[p,r]of Object.entries(b.best[k]||{}))if(!m[p]||r.sec<m[p].sec)m[p]=r;o.best[k]=m}
    const real=Object.values(o.players).filter(p=>!p.gone&&!(p.auto&&!played(p)));
    if(real.length)for(const p of Object.values(o.players))if(p.auto&&!played(p))delete o.players[p.id];
    return o;
  }
  // ---------- Synchronizacja ----------
  let doc=null,busy=false,again=false,ready=false;
  async function flush(){
    if(!doc||!ready)return;if(busy){again=true;return}
    busy=true;
    try{do{again=false;await doc.set(JSON.parse(JSON.stringify(D)));state='zapisano na koncie'}while(again)}
    catch(e){state=e&&e.code==='quota_exceeded'?'baza pełna, zapis tylko tutaj':'zapis tylko w tej przeglądarce'}
    busy=false;tell();
  }
  const tell=()=>listeners.forEach(f=>f());
  function save(){put(LS,D);put('kupo:gracz',cur);flush()}
  async function connect(){
    try{
      const c=window.claude;if(!c||!c.use)return;
      const[db,user]=await Promise.all([c.use('db'),c.use('user')]);const id=user&&await user.id();if(!db||!id)return;
      doc=db.doc(`data/users/${id}/gracze`);state='łączę z kontem…';tell();
      const slow=setTimeout(()=>{if(!ready){state='brak połączenia, zapis tylko tutaj';tell()}},10000);
      doc.onSnapshot(s=>{
        if(s.metadata.hasPendingWrites)return;
        if(s.exists){const r=s.data();if(r&&r.v===1){D=merge(D,r);me();put(LS,D)}}
        if(s.metadata.fromCache)return;
        clearTimeout(slow);const first=!ready;ready=true;state='zapisano na koncie';
        if(first&&alive().some(played))flush();tell();
      },()=>{clearTimeout(slow);doc=null;state='zapis tylko w tej przeglądarce';tell()});
    }catch{state='zapis tylko w tej przeglądarce';tell()}
  }
  // ---------- Poziomy i odznaki ----------
  const RANKS=['Świeżak na nocniku','Uczeń Klozetowy','Rozwijacz Papieru','Pomocnik Hydraulika','Strażnik Szczotki','Mistrz Spłuczki','Kapitan Kaczki','Doktor Przepychacz','Baron Kafelków','Hrabia Sedesu','Książę Kanalizacji','Złoty Tron'];
  const need=l=>25*l*(l-1); // punkty doświadczenia potrzebne na poziom l
  const rank=xp=>{let l=1;while(xp>=need(l+1))l++;return{l,name:RANKS[Math.min(RANKS.length-1,(l-1)/2|0)],from:need(l),to:need(l+1)}};
  function sum(p){
    const o={xp:0,plays:0,wins:0,sec:0,clean:0,hard:0,g:{}};
    for(const d of Object.values(p.dev)){o.xp+=d.xp;for(const[k,s]of Object.entries(d.g)){const t=o.g[k]||(o.g[k]={plays:0,wins:0,sec:0,clean:0,hard:0,top:0});for(const f of['plays','wins','sec','clean','hard'])t[f]+=s[f]||0;t.top=Math.max(t.top,s.top||0);o.plays+=s.plays;o.wins+=s.wins;o.sec+=s.sec;o.clean+=s.clean||0;o.hard+=s.hard||0}}
    return o;
  }
  function streak(p){const d=new Date();let n=0;if(!p.days[today(d)])d.setDate(d.getDate()-1);while(p.days[today(d)]){n++;d.setDate(d.getDate()-1)}return n}
  const BADGES=[
    ['pierwsza',1,'Pierwsze spłukanie','Wygraj pierwszą grę',(s)=>s.wins>=1],
    ['dziesiec',4,'Udrażniacz','Wygraj 10 gier',s=>s.wins>=10],
    ['piecdziesiat',5,'Szorowanie na błysk','Wygraj 50 gier',s=>s.wins>=50],
    ['sto','zloto','Setka na tronie','Wygraj 100 gier',s=>s.wins>=100],
    ['piecgier',11,'Rozgałęzienie','Wygraj w 5 różnych grach',s=>Object.values(s.g).filter(x=>x.wins).length>=5],
    ['wszystkie','puchar','Cała łazienka','Wygraj w każdej grze',s=>GAME_IDS.every(k=>s.g[k]&&s.g[k].wins)],
    ['czysto',7,'Czyste ręce','Wygraj 10 gier bez podpowiedzi',s=>s.clean>=10],
    ['trudne',10,'Nurek','Wygraj grę na najwyższym poziomie',s=>s.hard>=1],
    ['trudne10',16,'Głęboki nurek','Wygraj 10 gier na najwyższym poziomie',s=>s.hard>=10],
    ['blysk','kropla','Szybki prysznic','Wygraj planszę logiczną w minutę',(s,p,e)=>e&&e.won&&!e.arcade&&e.sec<=60],
    ['maraton',12,'Długie posiedzenie','Graj łącznie przez godzinę',s=>s.sec>=3600],
    ['trzy','ogien','Regularność','Graj 3 dni z rzędu',(s,p)=>streak(p)>=3],
    ['tydzien','ogien','Błonnik działa','Graj 7 dni z rzędu',(s,p)=>streak(p)>=7],
    ['dzienna',3,'Kupa dnia','Ukończ planszę dnia',(s,p)=>Object.keys(p.daily).length>=1],
    ['dzienne7',3,'Cała rolka','Ukończ 7 plansz dnia',(s,p)=>Object.keys(p.daily).length>=7],
    ['zlota','zloto','Alchemik','Ułóż złotą kupę w Złotej kupie',(s,p,e)=>e&&e.g==='zlota'&&e.peak>=11],
    ['glista','glista','Tasiemiec','Zjedz 25 kąsków w jednej grze Glisty',(s,p,e)=>e&&e.g==='glista'&&e.peak>=25],
    ['kolos',13,'Wielkie sprzątanie','Wygraj Kupodoku 16×16',(s,p,e)=>e&&e.won&&e.g==='sudoku'&&e.size==='16']];
  // Zapisuje wynik gry. Zwraca, co się zmieniło, żeby pokazać to na ekranie końca.
  function finish(e){ // e: {g,size,lv,won,pts,sec,hints,seed,daily,xp,arcade,peak,top}
    const p=me(),before=rank(sum(p).xp),m=mine(p),t=m.g[e.g]||(m.g[e.g]={plays:0,wins:0,sec:0,clean:0,hard:0,top:0}),day=today();
    m.rev++;t.plays++;t.sec+=e.sec;delete p.auto;
    let out={xp:0,badges:[]};
    if(e.won){t.wins++;if(!e.hints)t.clean++;if(e.top)t.hard++}
    if(e.pts>0){ // wygrana albo jakikolwiek wynik w grze na punkty
      t.top=Math.max(t.top,e.pts);
      p.days[day]=1;if(e.daily)p.daily[e.daily]=Math.max(p.daily[e.daily]||0,e.pts);
      out.xp=e.xp;m.xp+=e.xp;
      const list=D.tops[e.g]||(D.tops[e.g]=[]),row={id:uid(),p:p.id,name:p.name,pts:e.pts,sec:e.sec,size:e.size,lv:e.lv,seed:e.seed,hints:e.hints,at:Date.now()};
      list.push(row);topSort(list);list.length=Math.min(list.length,10);out.place=list.indexOf(row)+1;
      if(!e.arcade&&!e.hints){const k=[e.g,e.size,e.lv].join('/'),b=D.best[k]||(D.best[k]={}),was=b[p.id];if(!was||e.sec<was.sec){b[p.id]={sec:e.sec,at:Date.now(),name:p.name};out.fast=!!was;out.first=!was}}
    }
    const s=sum(p);for(const[id,,name,,f]of BADGES)if(!p.badges[id]&&f(s,p,e)){p.badges[id]=Date.now();out.badges.push(id)}
    const now=rank(s.xp);out.up=now.l>before.l?now:null;save();tell();return out;
  }
  const edit=f=>{const p=me();f(p);p.at=Date.now();delete p.auto;save();tell()};
  return{me,alive,sum,rank,streak,today,finish,edit,merge,connect,BADGES,played,
    get data(){return D},get state(){return state},on:f=>listeners.push(f),
    name:id=>D.players[id]&&!D.players[id].gone?D.players[id].name:null,
    add(name,face){const p=fresh(name,face);D.players[p.id]=p;cur=p.id;save();tell()},
    pick(id){if(D.players[id]&&!D.players[id].gone){cur=id;save();tell()}},
    drop(id){const p=D.players[id];if(!p)return;p.gone=true;p.at=Date.now();save();me();tell()}};
})();
