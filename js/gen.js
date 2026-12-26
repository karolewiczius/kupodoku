// Generatory plansz do wszystkich gier. Plik działa i na stronie, i jako Web Worker.
const GEN=(()=>{
  let rand=Math.random;
  const seeded=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const rnd=k=>rand()*k|0;
  const mix=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
  const pc=x=>{let c=0;while(x){x&=x-1;c++}return c};

  // ---------- Kupodoku: układ bloków, generator i ocena trudności ----------
  function engine(){
    // Prostokątne bloki [wysokość, szerokość]; rozmiary spoza listy (liczby pierwsze) mają bloki krzywe.
    const BOX={4:[2,2],6:[2,3],8:[2,4],9:[3,3],10:[2,5],12:[3,4],14:[2,7],15:[3,5],16:[4,4]};
    const rect=n=>{const[h,w]=BOX[n];return Array.from({length:n*n},(_,i)=>((i/n|0)/h|0)*(n/w)+(i%n/w|0))};
    const near=(i,n)=>{const o=[];if(i>=n)o.push(i-n);if(i<n*n-n)o.push(i+n);if(i%n)o.push(i-1);if(i%n<n-1)o.push(i+1);return o};
    // Krzywe bloki: zaczyna od rzędów i zamienia pola sąsiadów, pilnując spójności i zwartych kształtów.
    function jigsaw(n){
      const N=n*n,g=Array.from({length:N},(_,i)=>i/n|0),nb=g.map((_,i)=>near(i,n));
      const whole=k=>{const s=g.indexOf(k),seen=new Set([s]),q=[s];while(q.length)for(const j of nb[q.pop()])if(g[j]===k&&!seen.has(j)){seen.add(j);q.push(j)}return seen.size===n};
      const edge=i=>nb[i].reduce((c,j)=>c+(g[j]!==g[i]),0);
      for(let t=0,T=2.2;t<N*60;t++,T=Math.max(.45,T*.9995)){
        const a=rnd(N),b=nb[a][rnd(nb[a].length)],A=g[a],B=g[b];if(A===B)continue;
        const opts=[];for(let x=0;x<N;x++)if(g[x]===B&&nb[x].some(j=>g[j]===A&&j!==a))opts.push(x);
        if(!opts.length)continue;
        const x=opts[rnd(opts.length)],adj=nb[a].includes(x)?1:0,was=edge(a)+edge(x)-(adj&&g[a]!==g[x]?1:0);
        g[a]=B;g[x]=A;
        const d=edge(a)+edge(x)-(adj&&g[a]!==g[x]?1:0)-was;
        if((d>0&&rand()>Math.exp(-d/T))||!whole(A)||!whole(B)){g[a]=A;g[x]=B}
      }
      // Blok leżący w jednej linii powtarzałby tylko regułę rzędu lub kolumny.
      for(let k=0;k<n;k++){const a=g.indexOf(k),b=g.lastIndexOf(k);if(b-a===n-1&&(a/n|0)===(b/n|0)||b-a===N-n)return jigsaw(n)}
      return g;
    }
    // Wszystko, co wynika z samego układu planszy.
    function shape(n,reg){
      const N=n*n,rows=[],cols=[],regs=[];
      for(let k=0;k<n;k++){rows.push([]);cols.push([]);regs.push([])}
      for(let i=0;i<N;i++){rows[i/n|0].push(i);cols[i%n].push(i);regs[reg[i]].push(i)}
      const is=new Uint8Array(N*N),peers=[];
      for(const h of[...rows,...cols,...regs])for(const a of h)for(const b of h)if(a!==b)is[a*N+b]=1;
      for(let i=0;i<N;i++){const o=[];for(let j=0;j<N;j++)if(is[i*N+j])o.push(j);peers.push(o)}
      const cross=[];
      for(const R of regs)for(const L of[...rows,...cols]){
        const x=R.filter(i=>L.includes(i));if(x.length>1&&x.length<n)cross.push([x,R.filter(i=>!L.includes(i)),L.filter(i=>!R.includes(i))]);
      }
      return{n,N,full:(1<<n)-1,rows,cols,houses:[...rows,...cols,...regs],is,peers,cross};
    }
    const fresh=G=>({c:new Int32Array(G.N).fill(G.full),d:new Uint8Array(G.N),left:G.N});
    const copy=s=>({c:s.c.slice(),d:s.d.slice(),left:s.left});
    function place(G,s,i,b){
      if(!(s.c[i]&b))return false;
      s.c[i]=b;s.d[i]=1;s.left--;
      for(const p of G.peers[i])if(s.c[p]&b){s.c[p]&=~b;if(!s.c[p])return false}
      return true;
    }
    // Jedyne miejsce dla rzeczy w rzędzie, kolumnie lub bloku. -1 to sprzeczność.
    function hidden(G,s){
      let hit=0;
      for(const h of G.houses){
        let one=0,two=0,have=0;
        for(const i of h){const c=s.c[i];if(s.d[i])have|=c;else{two|=one&c;one|=c}}
        if((one|have)!==G.full)return-1;
        const u=one&~two&~have;
        if(u)for(const i of h)if(!s.d[i]){const m=s.c[i]&u;if(m){if(m&(m-1)||!place(G,s,i,m))return-1;hit=1}}
      }
      return hit;
    }
    // Pole, w którym mieści się już tylko jedna rzecz.
    function naked(G,s){
      let hit=0;
      for(let i=0;i<G.N;i++)if(!s.d[i]&&!(s.c[i]&(s.c[i]-1))){if(!place(G,s,i,s.c[i]))return-1;hit=1}
      return hit;
    }
    function locked(G,s){
      let hit=0;const c=s.c;
      for(const[x,a,b]of G.cross){
        let mx=0,ma=0,mb=0;for(const i of x)mx|=c[i];for(const i of a)ma|=c[i];for(const i of b)mb|=c[i];
        const p=mx&~ma&mb,q=mx&~mb&ma;
        if(p){hit=1;for(const i of b)c[i]&=~p}
        if(q){hit=1;for(const i of a)c[i]&=~q}
      }
      return hit;
    }
    // Pary i trójki: k pól z k rzeczami oraz k rzeczy w k polach.
    function subsets(G,s,k){
      let hit=0;const c=s.c;
      const pick=(a,use)=>{const go=(f,u,m)=>{if(m===k){if(pc(u)===k)use(u);return}for(let x=f;x<a.length;x++){const w=u|a[x];if(pc(w)<=k)go(x+1,w,m+1)}};go(0,0,0)};
      for(const h of G.houses){
        const open=h.filter(i=>!s.d[i]);if(open.length<=k)continue;
        pick(open.map(i=>c[i]).filter(m=>pc(m)<=k),u=>{
          if(open.filter(i=>!(c[i]&~u)).length!==k)return;
          for(const i of open)if(c[i]&~u&&c[i]&u){c[i]&=~u;hit=1}
        });
        const at=[];let all=0;for(const i of open)all|=c[i];
        for(let v=0;v<G.n;v++)if(all>>v&1){let m=0;open.forEach((i,x)=>{if(c[i]>>v&1)m|=1<<x});at.push([v,m])}
        pick(at.map(a=>a[1]).filter(m=>pc(m)<=k),u=>{
          let vs=0,q=0;for(const[v,m]of at)if(m&&!(m&~u)){vs|=1<<v;q++}
          if(q!==k)return;
          open.forEach((i,x)=>{if(u>>x&1&&c[i]&~vs&&c[i]&vs){c[i]&=vs;hit=1}});
        });
      }
      return hit;
    }
    function xwing(G,s){
      let hit=0;const{n}=G,c=s.c;
      for(let v=0;v<n;v++)for(const[A,B]of[[G.rows,G.cols],[G.cols,G.rows]]){
        const m=A.map(l=>l.reduce((q,i,x)=>q|(!s.d[i]&&c[i]>>v&1)<<x,0));
        for(let a=0;a<n;a++)if(pc(m[a])===2)for(let b=a+1;b<n;b++)if(m[a]===m[b])
          for(let x=0;x<n;x++)if(m[a]>>x&1)B[x].forEach((i,y)=>{if(y!==a&&y!==b&&!s.d[i]&&c[i]>>v&1){c[i]&=~(1<<v);hit=1}});
      }
      return hit;
    }
    function xywing(G,s){
      let hit=0;const c=s.c,{N,is}=G,two=[];
      for(let i=0;i<N;i++)if(!s.d[i]&&pc(c[i])===2)two.push(i);
      for(const p of two){
        const w=two.filter(q=>is[p*N+q]&&pc(c[q]&c[p])===1&&pc(c[q])===2);
        for(let a=0;a<w.length;a++)for(let b=a+1;b<w.length;b++){
          const q=w[a],r=w[b],z=c[q]&c[r]&~c[p];
          if(pc(c[p])!==2||pc(z)!==1||(c[q]|c[r])!==(c[p]|z)||pc(c[q])!==2||pc(c[r])!==2||(c[q]&c[p])===(c[r]&c[p]))continue;
          for(const i of G.peers[q])if(i!==p&&!s.d[i]&&is[r*N+i]&&c[i]&z){c[i]&=~z;hit=1}
        }
      }
      return hit;
    }
    // Rozwiązuje jak człowiek. Szczebel: 1 jedyne miejsce, 2 jedyna rzecz, 3 pary i wykluczanie, 4 trójki i skrzydła.
    // Zwraca najwyższy użyty szczebel albo 0, gdy utknie. Z polem `stop` kończy, gdy tylko je odgadnie.
    function logic(G,puz,rung,stop=-1){
      const s=fresh(G);let top=1;
      for(let i=0;i<G.N;i++)if(puz[i]&&!place(G,s,i,1<<puz[i]-1))return 0;
      while(s.left){
        let r=hidden(G,s);
        if(!r&&rung>1){r=naked(G,s);if(r>0)top=Math.max(top,2)}
        if(r<0)return 0;
        if(stop>=0&&s.d[stop])return top;
        if(r)continue;
        if(rung>2&&(locked(G,s)||subsets(G,s,2))){top=Math.max(top,3);continue}
        if(rung>3&&(subsets(G,s,3)||xwing(G,s)||xywing(G,s))){top=4;continue}
        return 0;
      }
      return top;
    }
    // Przeszukiwanie z nawrotami. Zwraca planszę, null (brak rozwiązań) albo undefined (przekroczony limit).
    function search(G,s,lim){
      const go=s=>{
        for(let r=1;r&&s.left;){r=hidden(G,s);if(!r)r=naked(G,s);if(r<0)return null}
        if(!s.left)return s;
        if(--lim.k<0)return undefined;
        let best=-1,m=99;for(let i=0;i<G.N;i++)if(!s.d[i]){const p=pc(s.c[i]);if(p<m){m=p;best=i;if(p===2)break}}
        const o=[];for(let v=0;v<G.n;v++)if(s.c[best]>>v&1)o.push(1<<v);
        for(const b of mix(o)){const t=copy(s);if(place(G,t,best,b)){const z=go(t);if(z!==null)return z}}
        return null;
      };
      return go(s);
    }
    const fill=G=>{const z=search(G,fresh(G),{k:G.N*2});return z?Array.from(z.c,b=>32-Math.clz32(b)):null};
    // Bez pola i jest nadal jedno rozwiązanie, gdy nie da się tam wstawić nic innego.
    function unique(G,puz,sol,i,k){
      const s=fresh(G);
      for(let j=0;j<G.N;j++)if(puz[j]&&j!==i&&!place(G,s,j,1<<puz[j]-1))return false;
      s.c[i]&=~(1<<sol[i]-1);if(!s.c[i])return true;
      return search(G,s,k)===null;
    }
    function dig(G,puz,test,min=0){
      let left=puz.filter(Boolean).length,hit=0;
      for(const i of mix([...puz.keys()])){
        if(left<=min)break;if(!puz[i])continue;
        const v=puz[i];puz[i]=0;if(test(i,v)){left--;hit++}else puz[i]=v;
      }
      return hit;
    }
    // Poziom gotowej planszy według najtrudniejszej potrzebnej techniki: 3 lub mniej, 4, 5 albo 6.
    const grade=(G,puz)=>{const t=logic(G,puz,4);return t===0?6:t<3?3:t+1};
    function make(size,lv){
      const n=parseInt(size),bent=!BOX[n]||/j/.test(size);let best=null;
      for(let tries=0;;tries++){
        let reg,G,sol;
        do{reg=bent?jigsaw(n):rect(n);G=shape(n,reg);for(let t=0;t<8&&!sol;t++)sol=fill(G)}while(!sol);
        const puz=[...sol],by=r=>i=>logic(G,puz,r,i)>0;
        if(lv===1)dig(G,puz,by(1),Math.round(G.N*.56));
        else if(lv===2)dig(G,puz,by(2),Math.round(G.N*.46));
        else if(lv===3)dig(G,puz,by(2));
        else if(lv===4){dig(G,puz,by(2));dig(G,puz,by(3))}
        else if(lv===5){dig(G,puz,by(3));dig(G,puz,by(4))}
        else{dig(G,puz,by(4));let k=n>12?1500:4000;dig(G,puz,i=>{if(k<=0)return false;const lim={k:Math.min(400,k)},was=lim.k,ok=unique(G,puz,sol,i,lim);k-=1+was-Math.max(0,lim.k);return ok})}
        const got=lv<4?lv:grade(G,puz);
        if(!best||got>best.lv)best={size,n,reg,sol,puz,lv:got};
        if(best.lv>=lv||tries>(n<11?4000:600))return best;
      }
    }
    return{BOX,rect,jigsaw,shape,logic,search,fresh,place,grade,make};
  }
  const E=engine();

  // ---------- Wspólne pomoce ----------
  const range=n=>Array.from({length:n},(_,i)=>i);
  const near8=(w,h)=>range(w*h).map(i=>{const r=i/w|0,c=i%w,o=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if((a||b)&&r+a>=0&&r+a<h&&c+b>=0&&c+b<w)o.push((r+a)*w+c+b);return o});
  const near4=(w,h)=>range(w*h).map(i=>{const r=i/w|0,c=i%w,o=[];if(r)o.push(i-w);if(r<h-1)o.push(i+w);if(c)o.push(i-1);if(c<w-1)o.push(i+1);return o});
  const joined=(free,nb)=>{const s=free.indexOf(true);if(s<0)return false;const seen=new Set([s]),q=[s];while(q.length)for(const j of nb[q.pop()])if(free[j]&&!seen.has(j)){seen.add(j);q.push(j)}return seen.size===free.filter(Boolean).length};

  // ---------- Uwaga, kupa! (saper bez zgadywania) ----------
  // Odkrywa planszę samą logiką. Zwraca otwarte i pewne pola; done, gdy nie trzeba zgadywać.
  function sweep(nb,mine,start){
    const N=nb.length,open=new Uint8Array(N),flag=new Uint8Array(N),num=nb.map(a=>a.reduce((c,j)=>c+mine[j],0));
    const total=mine.reduce((a,b)=>a+b,0);
    const pop=i=>{const q=[i];while(q.length){const x=q.pop();if(open[x])continue;open[x]=1;if(!num[x])for(const j of nb[x])if(!open[j])q.push(j)}};
    pop(start);
    for(;;){
      let hit=false;const cs=[];
      for(let i=0;i<N;i++)if(open[i]&&num[i]){
        const u=nb[i].filter(j=>!open[j]&&!flag[j]);if(!u.length)continue;
        const r=num[i]-nb[i].reduce((c,j)=>c+flag[j],0);
        if(!r){u.forEach(pop);hit=true}else if(r===u.length){for(const j of u)flag[j]=1;hit=true}else cs.push([u,r,i]);
      }
      if(hit)continue;
      const by=new Map();cs.forEach((c,k)=>c[0].forEach(j=>by.has(j)?by.get(j).push(k):by.set(j,[k])));
      for(const[A,ra]of cs){
        for(const k of new Set(A.flatMap(j=>by.get(j)))){
          const[B,rb]=cs[k];if(B===A)continue;
          const only=B.filter(j=>!A.includes(j));if(!only.length||rb-ra!==only.length)continue;
          const rest=A.filter(j=>!B.includes(j));
          for(const j of only)flag[j]=1;rest.forEach(pop);hit=true;break;
        }
        if(hit)break;
      }
      if(hit)continue;
      const un=range(N).filter(i=>!open[i]&&!flag[i]),left=total-flag.reduce((a,b)=>a+b,0);
      if(un.length&&!left){un.forEach(pop);continue}
      if(un.length===left)return{done:true,open,flag,num};
      return{done:false,open,flag,num,un};
    }
  }
  function saper(size,lv){
    const[w,h]=size.split('x').map(Number),N=w*h,nb=near8(w,h),count=Math.round(N*[.12,.155,.185,.21][lv-1]);
    for(;;){
      const start=(1+rnd(h-2))*w+1+rnd(w-2),safe=new Set([start,...nb[start]]);
      const mine=Array(N).fill(0);mix(range(N).filter(i=>!safe.has(i))).slice(0,count).forEach(i=>mine[i]=1);
      for(let t=0;t<260;t++){
        const r=sweep(nb,mine,start);
        if(r.done)return{w,h,start,mine,count,lv};
        // Utknął: przenieś jedną kupę z niejasnego miejsca gdzie indziej.
        const edge=r.un.filter(i=>nb[i].some(j=>r.open[j])),from=(edge.length?edge:r.un).filter(i=>mine[i]);
        const far=r.un.filter(i=>!mine[i]&&!safe.has(i)&&!edge.includes(i)),to=far.length?far:r.un.filter(i=>!mine[i]&&!safe.has(i));
        const src=from.length?from:r.un.filter(i=>mine[i]);
        if(!src.length||!to.length)break;
        mine[src[rnd(src.length)]]=0;mine[to[rnd(to.length)]]=1;
        if(mine.reduce((a,b)=>a+b,0)!==count)break;
      }
    }
  }

  // ---------- Kupogram (nonogram rozwiązywalny linia po linii) ----------
  const runs=a=>{const o=[];let k=0;for(const x of[...a,0])if(x===1)k++;else if(k){o.push(k);k=0}return o};
  // Część wspólna wszystkich ustawień w linii. 0 nieznane, 1 pełne, 2 puste.
  function line(cl,st){
    const n=st.length,k=cl.length;
    const pre=(cl,st)=>{
      const f=range(k+1).map(()=>Array(n+1).fill(false));f[0][0]=true;
      for(let i=1;i<=n;i++)f[0][i]=f[0][i-1]&&st[i-1]!==1;
      for(let j=1;j<=k;j++)for(let i=1;i<=n;i++){
        if(st[i-1]!==1&&f[j][i-1]){f[j][i]=true;continue}
        const p=i-cl[j-1];if(p<0)continue;
        let ok=true;for(let x=p;x<i;x++)if(st[x]===2){ok=false;break}
        f[j][i]=ok&&(p===0?j===1:st[p-1]!==1&&f[j-1][p-1]);
      }
      return f;
    };
    const f=pre(cl,st),b=pre([...cl].reverse(),[...st].reverse()),g=(j,i)=>b[k-j][n-i];
    if(!f[k][n])return null;
    const W=Array(n).fill(false),B=Array(n).fill(false);
    for(let i=0;i<n;i++)if(st[i]!==1)for(let j=0;j<=k;j++)if(f[j][i]&&g(j,i+1)){W[i]=true;break}
    for(let j=0;j<k;j++)for(let p=0;p+cl[j]<=n;p++){
      const e=p+cl[j];let ok=true;for(let x=p;x<e;x++)if(st[x]===2){ok=false;break}
      if(!ok||!(p===0?j===0:st[p-1]!==1&&f[j][p-1])||!(e===n?j===k-1:st[e]!==1&&g(j+1,e+1)))continue;
      for(let x=p;x<e;x++)B[x]=true;
    }
    return st.map((v,i)=>B[i]&&W[i]?0:B[i]?1:2);
  }
  function lines(n,rows,cols){
    const st=Array(n*n).fill(0);let sweeps=0;
    for(let hit=true;hit;sweeps++){
      hit=false;
      for(let q=0;q<2*n;q++){
        const at=q<n?range(n).map(c=>q*n+c):range(n).map(r=>r*n+q-n),was=at.map(i=>st[i]);
        if(!was.includes(0))continue;
        const now=line(q<n?rows[q]:cols[q-n],was);if(!now)return{bad:true,st};
        now.forEach((v,x)=>{if(v&&!was[x]){st[at[x]]=v;hit=true}});
      }
    }
    return{done:!st.includes(0),st,sweeps};
  }
  function kupogram(size,lv){
    const n=+size,N=n*n,nb=near8(n,n),half=Math.ceil(n/2);let best=null;
    const clue=g=>[range(n).map(r=>runs(range(n).map(c=>g[r*n+c]))),range(n).map(c=>runs(range(n).map(r=>g[r*n+c])))];
    for(let t=0;t<40;t++){
      const twin=lv<3||rnd(3)===0,at=i=>twin?(i/n|0)*n+n-1-i%n:i;
      let g=Array(N).fill(0);
      for(let i=0;i<N;i++)if(!twin||i%n<half)g[i]=g[at(i)]=rand()<[.6,.54,.5][lv-1]?1:0;
      for(let k=0;k<[2,1,1][lv-1];k++)g=g.map((v,i)=>{const c=nb[i].reduce((a,j)=>a+g[j],0);return c>4||(c===4&&v)?1:c<3?0:v});
      if(twin&&n>7&&lv<3){const r=Math.floor(n*.35),c=Math.floor(n*.3);for(const x of[c,n-1-c]){for(const j of nb[r*n+x])g[j]=1;g[r*n+x]=0}} // oczka
      for(let fix=0;fix<120;fix++){
        const[rows,cols]=clue(g),r=lines(n,rows,cols),full=g.reduce((a,b)=>a+b,0)/N;
        if(full>.8||full<.3||rows.filter(a=>!a.length).length>1||cols.filter(a=>!a.length).length>1&&!r.done)break;
        if(r.done){
          const p={n,rows,cols,sol:g,sweeps:r.sweeps,lv};
          if(!best||(lv===1?p.sweeps<best.sweeps:p.sweeps>best.sweeps))best=p;
          break;
        }
        const un=range(N).filter(i=>!r.st[i]),i=un[rnd(un.length)];g[i]=g[at(i)]=1-g[i];
      }
      if(best&&t>=6)return best;
    }
    return best||kupogram(size,lv);
  }

  // ---------- Hydraulik (obracanie rur) ----------
  // Bity: 1 góra, 2 prawo, 4 dół, 8 lewo.
  const turnPipe=(m,k=1)=>{for(;k--;)m=(m<<1|m>>3)&15;return m};
  const step=(i,d,n,wrap)=>{let r=i/n|0,c=i%n;if(d===0)r--;if(d===1)c++;if(d===2)r++;if(d===3)c--;if(wrap)return(r+n)%n*n+(c+n)%n;return r<0||c<0||r>=n||c>=n?-1:r*n+c};
  function water(p,cur){
    const{n,src,wrap}=p,wet=new Set([src]),q=[src];let loose=0;
    for(let i=0;i<n*n;i++)for(let d=0;d<4;d++)if(cur[i]>>d&1){const j=step(i,d,n,wrap);if(j<0||!(cur[j]>>(d+2)%4&1))loose++}
    while(q.length){const i=q.pop();for(let d=0;d<4;d++)if(cur[i]>>d&1){const j=step(i,d,n,wrap);if(j>=0&&cur[j]>>(d+2)%4&1&&!wet.has(j)){wet.add(j);q.push(j)}}}
    return{wet,done:!loose&&wet.size===n*n};
  }
  function rury(size,lv){
    const n=+size,N=n*n,wrap=lv>2,src=(n>>1)*n+(n>>1);
    for(;;){
      const sol=Array(N).fill(0),act=[src],seen=new Set(act);
      while(act.length){
        const x=rand()<(lv===4?.85:.35)?act.length-1:rnd(act.length),i=act[x];
        const o=pc(sol[i])>2?[]:[0,1,2,3].filter(d=>{const j=step(i,d,n,wrap);return j>=0&&!seen.has(j)});
        if(!o.length){act.splice(x,1);continue}
        const d=o[rnd(o.length)],j=step(i,d,n,wrap);sol[i]|=1<<d;sol[j]|=1<<(d+2)%4;seen.add(j);act.push(j);
      }
      if(seen.size<N)continue;
      const lock=sol.map(()=>lv===1&&rnd(3)===0?1:0),start=sol.map((m,i)=>lock[i]?m:turnPipe(m,rnd(4))),p={n,src,wrap,sol,lock,start,lv};
      if(water(p,start).wet.size<N*.6)return p;
    }
  }

  // ---------- Papier do kibla (namioty) ----------
  // 0 nieznane, 1 papier, 2 puste. Same pewne wnioski, więc pełny wynik jest jedyny.
  function papers(n,tree,rc,cc,rung){
    const N=n*n,n4=near4(n,n),n8=near8(n,n),L=[...range(n).map(r=>[range(n).map(c=>r*n+c),rc[r]]),...range(n).map(c=>[range(n).map(r=>r*n+c),cc[c]])];
    const trees=range(N).filter(i=>tree[i]);let deep=false;
    const push=st=>{
      for(let hit=true;hit;){
        hit=false;
        const set=(i,v)=>{if(st[i]===v)return true;if(st[i])return false;st[i]=v;hit=true;if(v===1)for(const j of n8[i])if(!set(j,2))return false;return true};
        for(const[at,k]of L)if(k>=0){
          let a=0,u=0;for(const i of at){if(st[i]===1)a++;else if(!st[i])u++}
          if(a>k||a+u<k)return false;
          if(u&&a===k){for(const i of at)if(!st[i])st[i]=2;hit=true}
          else if(u&&a+u===k)for(const i of at)if(!st[i]&&!set(i,1))return false;
        }
        for(const t of trees){const o=n4[t].filter(i=>st[i]!==2);if(!o.length)return false;if(o.length===1&&!st[o[0]]&&!set(o[0],1))return false}
        const have=st.reduce((a,v)=>a+(v===1),0);if(have>trees.length)return false;
        if(have===trees.length&&st.includes(0)){for(let i=0;i<N;i++)if(!st[i])st[i]=2;hit=true}
      }
      return true;
    };
    const st=range(N).map(i=>tree[i]||!n4[i].some(j=>tree[j])?2:0);
    if(!push(st))return null;
    for(let hit=rung>1;hit&&st.includes(0);){
      hit=false;
      for(let i=0;i<N&&!hit;i++)if(!st[i])for(const v of[1,2]){
        const t=[...st];let ok=true;t[i]=v;if(v===1)for(const j of n8[i]){if(t[j]===1){ok=false;break}t[j]=2}
        if(!ok||!push(t)){const w=3-v;st[i]=w;if(w===1)for(const j of n8[i])st[j]=2;deep=true;if(!push(st))return null;hit=true;break}
      }
    }
    return{done:!st.includes(0),st,deep};
  }
  function papier(size,lv){
    const n=+size,N=n*n,n4=near4(n,n),n8=near8(n,n);let best=null;
    for(let t=0;t<900;t++){
      const tent=Array(N).fill(0),tree=Array(N).fill(0),want=Math.floor(N/5);let k=0;
      for(const i of mix(range(N))){
        if(k>=want)break;if(tree[i]||n8[i].some(j=>tent[j]))continue;
        const o=n4[i].filter(j=>!tent[j]&&!tree[j]);if(!o.length)continue;
        tent[i]=1;tree[o[rnd(o.length)]]=1;k++;
      }
      if(k<want-1)continue;
      const rc=range(n).map(r=>range(n).reduce((a,c)=>a+tent[r*n+c],0)),cc=range(n).map(c=>range(n).reduce((a,r)=>a+tent[r*n+c],0));
      const r=papers(n,tree,rc,cc,lv>1?2:1);if(!r||!r.done)continue;
      const p={n,tree,rows:rc,cols:cc,sol:tent,lv:r.deep?2:1};
      if(lv===3){
        let hid=0;for(const q of mix(range(2*n))){const a=q<n?p.rows:p.cols,x=q%n,v=a[x];a[x]=-1;const z=papers(n,tree,p.rows,p.cols,2);if(z&&z.done)hid++;else a[x]=v;if(hid>=n*.8)break}
        if(hid>=2)p.lv=3;
      }
      if(!best||p.lv>best.lv)best=p;if(best.lv>=lv)return best;
    }
    return best||papier(size,lv);
  }

  // ---------- Święty spokój (jeden kibel w rzędzie, kolumnie i pomieszczeniu) ----------
  function thrones(n,reg,lim=2,skip){
    const out=[],pos=[];
    const go=(r,cols,regs)=>{
      if(r===n){if(!skip||pos.some((c,x)=>c!==skip[x]))out.push([...pos]);return}
      for(let c=0;c<n&&out.length<lim;c++){
        const g=reg[r*n+c];if(cols>>c&1||regs>>g&1||(r&&Math.abs(pos[r-1]-c)<2))continue;
        pos[r]=c;go(r+1,cols|1<<c,regs|1<<g);
      }
    };
    go(0,0,0);return out;
  }
  // Szczebel: 1 ostatnie wolne pole, 2 pole blokujące całe pomieszczenie, 3 grupy pomieszczeń w grupie linii.
  function calm(n,reg,rung){
    const N=n*n,n8=near8(n,n),on=Array(N).fill(true),got=[];let top=1;
    const units=[...range(n).map(r=>range(n).map(c=>r*n+c)),...range(n).map(c=>range(n).map(r=>r*n+c)),...range(n).map(k=>range(N).filter(i=>reg[i]===k))];
    const hits=(a,b)=>a!==b&&((a/n|0)===(b/n|0)||a%n===b%n||reg[a]===reg[b]||n8[a].includes(b));
    const sat=new Set();
    while(got.length<n){
      let hit=false;
      for(const u of units){
        if(u.some(i=>sat.has(i)))continue;
        const o=u.filter(i=>on[i]);if(!o.length)return 0;
        if(o.length===1){const q=o[0];sat.add(q);got.push(q);for(let i=0;i<N;i++)if(hits(q,i))on[i]=false;hit=true;break}
      }
      if(hit)continue;
      const open=units.map(u=>u.some(i=>sat.has(i))?null:u.filter(i=>on[i]));
      if(rung>1){
        for(let i=0;i<N;i++)if(on[i]&&!sat.has(i)&&open.some(o=>o&&!o.includes(i)&&o.every(j=>hits(i,j)))){on[i]=false;hit=true}
        if(hit){top=Math.max(top,2);continue}
      }
      if(rung>2){
        const rs=range(n).filter(k=>open[2*n+k]);
        const pick=(f,s)=>{
          if(s.length>1&&s.length<rs.length)for(const ax of[0,1]){
            const ls=new Set(s.flatMap(k=>open[2*n+k].map(i=>ax?i%n:i/n|0)));
            if(ls.size===s.length)for(let i=0;i<N;i++)if(on[i]&&!sat.has(i)&&ls.has(ax?i%n:i/n|0)&&!s.includes(reg[i])){on[i]=false;hit=true}
            // i odwrotnie: grupa linii mieści się w grupie pomieszczeń
            const lines=range(n).filter(l=>open[ax?n+l:l]);
            const inside=lines.filter(l=>open[ax?n+l:l].every(i=>s.includes(reg[i])));
            if(inside.length===s.length)for(let i=0;i<N;i++)if(on[i]&&!sat.has(i)&&s.includes(reg[i])&&!inside.includes(ax?i%n:i/n|0)){on[i]=false;hit=true}
            if(hit)return true;
          }
          for(let x=f;x<rs.length&&s.length<4;x++)if(pick(x+1,[...s,rs[x]]))return true;
          return false;
        };
        if(pick(0,[])){top=3;continue}
      }
      return 0;
    }
    return top;
  }
  function spokoj(size,lv){
    const n=+size,N=n*n,nb=near4(n,n);let best=null;
    const whole=(reg,k)=>joined(reg.map(r=>r===k),nb);
    for(let t=0;t<400;t++){
      let pos;do pos=mix(range(n));while(pos.some((c,r)=>r&&Math.abs(c-pos[r-1])<2));
      const reg=Array(N).fill(-1);pos.forEach((c,r)=>reg[r*n+c]=r);
      const pull=range(n).map(()=>.25+rand());
      for(let left=N-n;left;){const i=rnd(N);if(reg[i]>=0)continue;const o=nb[i].filter(j=>reg[j]>=0);if(!o.length)continue;const r=reg[o[rnd(o.length)]];if(rand()<pull[r]){reg[i]=r;left--}}
      let ok=false;
      for(let k=0;k<220;k++){
        const alt=thrones(n,reg,1,pos)[0];if(!alt){ok=true;break}
        // Zabierz drugiemu rozwiązaniu jedno pole, oddając je sąsiedniemu pomieszczeniu.
        let done=false;
        for(const r of mix(range(n))){
          const i=r*n+alt[r];if(alt[r]===pos[r])continue;
          const was=reg[i];
          for(const to of mix([...new Set(nb[i].map(j=>reg[j]).filter(x=>x!==was))])){reg[i]=to;if(whole(reg,was)){done=true;break}reg[i]=was}
          if(done)break;
        }
        if(!done)break;
      }
      if(!ok)continue;
      const got=calm(n,reg,3)||4;
      const p={n,reg,sol:pos,lv:got};
      if(!best||Math.abs(got-lv)<Math.abs(best.lv-lv))best=p;if(got===lv)return best;
    }
    return best||spokoj(size,lv);
  }

  // ---------- Kupa czy papier (binarne) ----------
  const binLines=n=>[...range(n).map(r=>range(n).map(c=>r*n+c)),...range(n).map(c=>range(n).map(r=>r*n+c))];
  const okLine=(a,n)=>{let x=0,y=0;for(let i=0;i<n;i++){if(a[i]===1)x++;if(a[i]===2)y++;if(i>1&&a[i]&&a[i]===a[i-1]&&a[i]===a[i-2])return false}return x<=n/2&&y<=n/2};
  const words={};
  const wordsOf=n=>words[n]||(words[n]=(()=>{const o=[],go=a=>{if(!okLine(a,n))return;if(a.length===n){o.push(a);return}go([...a,1]);go([...a,2])};go([]);return o})());
  // Szczebel: 1 dwójki i liczenie, 2 wszystkie układy linii, 3 co by było gdyby.
  function binary(n,puz,rung){
    const L=binLines(n);let top=1;
    const easy=v=>{
      for(let hit=true;hit;){
        hit=false;
        for(const at of L){
          for(let x=0;x+2<n;x++){const[a,b,c]=[at[x],at[x+1],at[x+2]],A=v[a],B=v[b],D=v[c];
            if(A&&A===B&&A===D)return false;
            if(A&&A===B&&!D){v[c]=3-A;hit=true}else if(B&&B===D&&!A){v[a]=3-B;hit=true}else if(A&&A===D&&!B){v[b]=3-A;hit=true}}
          let x=0,y=0;for(const i of at){if(v[i]===1)x++;if(v[i]===2)y++}
          if(x>n/2||y>n/2)return false;
          if(x+y<n&&(x===n/2||y===n/2)){for(const i of at)if(!v[i])v[i]=x===n/2?2:1;hit=true}
        }
      }
      return true;
    };
    const v=[...puz];if(!easy(v))return 0;
    while(v.includes(0)){
      let hit=false;
      if(rung>1)for(const at of L){
        const now=at.map(i=>v[i]);if(!now.includes(0))continue;
        const fit=wordsOf(n).filter(w=>w.every((x,i)=>!now[i]||now[i]===x));if(!fit.length)return 0;
        now.forEach((x,i)=>{if(!x&&fit.every(w=>w[i]===fit[0][i])){v[at[i]]=fit[0][i];hit=true}});
      }
      if(hit){top=Math.max(top,2);if(!easy(v))return 0;continue}
      if(rung>2)for(let i=0;i<n*n&&!hit;i++)if(!v[i])for(const x of[1,2]){const t=[...v];t[i]=x;if(!easy(t)){v[i]=3-x;hit=true;top=3;if(!easy(v))return 0;break}}
      if(!hit)return 0;
    }
    return top;
  }
  function binarne(size,lv){
    const n=+size,N=n*n,W=wordsOf(n);
    const full=()=>{for(;;){const rows=[];let k=400;
      const go=()=>{if(rows.length===n)return true;if(--k<0)return false;
        for(let t=0;t<30;t++){const w=W[rnd(W.length)];rows.push(w);let ok=true;for(let c=0;c<n&&ok;c++)ok=okLine(rows.map(r=>r[c]),n);if(ok&&go())return true;rows.pop();if(k<0)return false}return false};
      if(go())return rows.flat()}};
    for(let t=0;;t++){
      const sol=full(),puz=[...sol];let left=N;
      const dig=(r,min)=>{let hit=0;for(const i of mix(range(N))){if(left<=min)break;if(!puz[i])continue;const v=puz[i];puz[i]=0;if(binary(n,puz,r)){left--;hit++}else puz[i]=v}return hit};
      if(lv===1)dig(1,Math.round(N*.42));else dig(1,0);
      let got=Math.min(lv,2);
      if(lv>2&&dig(2,0))got=3;
      if(lv>3)got=dig(3,0)?4:got;
      if(got>=lv||t>45)return{n,sol,puz,lv:got};
    }
  }

  // ---------- Przepychacz (sokoban układany od tyłu) ----------
  const DIR=w=>[-w,1,w,-1];
  function reach(wall,box,from,w){const seen=new Uint8Array(wall.length),q=[from];seen[from]=1;let low=from;while(q.length){const i=q.pop();if(i<low)low=i;for(const d of DIR(w)){const j=i+d;if(!wall[j]&&!box.has(j)&&!seen[j]){seen[j]=1;q.push(j)}}}return{seen,low}}
  function sokoban(size,lv){
    const w=+size,h=w,N=w*h,boxes=[1,2,3,3,4][lv-1],need=[4,8,12,18,22][lv-1];let best=null;
    for(let t=0;t<14;t++){
      const wall=Array(N).fill(1),inner=range(N).filter(i=>{const r=i/w|0,c=i%w;return r&&c&&r<h-1&&c<w-1});
      const target=Math.round(inner.length*(.58+rand()*.14));let i=inner[rnd(inner.length)],open=0;
      for(let k=0;k<4000&&open<target;k++){
        const r=i/w|0,c=i%w;
        for(const[a,b]of rnd(3)?[[0,0]]:[[0,0],[0,1],[1,0],[1,1]]){const j=(r+a)*w+c+b;if(r+a<h-1&&c+b<w-1&&wall[j]){wall[j]=0;open++}}
        const o=DIR(w).map(d=>i+d).filter(j=>inner.includes(j));i=o[rnd(o.length)];
      }
      const floor=range(N).filter(i=>!wall[i]),goals=mix([...floor]).slice(0,boxes).sort((a,b)=>a-b);
      if(floor.length<boxes*3+4)continue;
      const seen=new Map(),q=[];
      const add=(bx,from,d)=>{const s=new Set(bx),{low}=reach(wall,s,from,w),k=bx.join()+'/'+low;if(seen.has(k))return;seen.set(k,d);q.push([bx,low,d])};
      for(const f of floor)if(!goals.includes(f))add(goals,f,0);
      let deep=[];
      for(let x=0;x<q.length&&q.length<9000;x++){
        const[bx,from,d]=q[x],s=new Set(bx),{seen:can}=reach(wall,s,from,w);
        const away=bx.filter(b=>!goals.includes(b)).length;
        if(away===boxes){if(!deep.length||d>deep[0][2])deep=[q[x]];else if(d===deep[0][2])deep.push(q[x])}
        bx.forEach((b,k)=>{for(const e of DIR(w)){const p=b+e,z=p+e;if(!can[p]||wall[z]||s.has(z))continue;const nb=[...bx];nb[k]=p;nb.sort((a,b)=>a-b);add(nb,z,d+1)}});
      }
      if(!deep.length)continue;
      const[bx,from,d]=deep[rnd(deep.length)],{seen:can}=reach(wall,new Set(bx),from,w),spots=floor.filter(i=>can[i]);
      if(!best||d>best.pushes)best={w,h,wall,goals,boxes:bx,man:spots[rnd(spots.length)],pushes:d,lv};
      if(best.pushes>=need&&t>1)break;
    }
    return best||sokoban(size,lv);
  }
  // Najkrótsze rozwiązanie z danego ustawienia: lista [pole kupy, kierunek] albo null.
  function sokoSolve(p,boxes,man,lim=30000){
    const{w,wall}=p,goal=new Set(p.goals),seen=new Set(),q=[];
    const add=(bx,from,prev,mv)=>{const{low}=reach(wall,new Set(bx),from,w),k=bx.join()+'/'+low;if(!seen.has(k)){seen.add(k);q.push([bx,low,prev,mv])}};
    add([...boxes].sort((a,b)=>a-b),man,-1,null);
    for(let x=0;x<q.length&&q.length<lim;x++){
      const[bx,from]=q[x];
      if(bx.every(b=>goal.has(b))){const o=[];for(let y=x;q[y][3];y=q[y][2])o.unshift(q[y][3]);return o}
      const s=new Set(bx),{seen:can}=reach(wall,s,from,w);
      bx.forEach((b,k)=>DIR(w).forEach((e,d)=>{
        const to=b+e;if(!can[b-e]||wall[b-e]||wall[to]||s.has(to))return;
        if(!goal.has(to)&&(wall[to-w]||wall[to+w])&&(wall[to-1]||wall[to+1]))return; // róg
        const nb=[...bx];nb[k]=to;nb.sort((a,b)=>a-b);add(nb,b,x,[b,d]);
      }));
    }
    return null;
  }

  // ---------- Gaś światło! ----------
  const plus=(n,hole)=>range(n*n).map(i=>hole[i]?[]:[i,...near4(n,n)[i]].filter(j=>!hole[j]));
  // Najkrótsza lista naciśnięć (eliminacja Gaussa mod 2, potem przegląd jądra).
  function darken(n,hole,lit){
    const P=plus(n,hole),V=range(n*n).filter(i=>!hole[i]),M=V.map(i=>[...V.map(j=>P[j].includes(i)?1:0),lit[i]?1:0]),piv=[];
    let r=0;for(let c=0;c<V.length;c++){const x=M.findIndex((m,y)=>y>=r&&m[c]);if(x<0)continue;[M[r],M[x]]=[M[x],M[r]];for(let y=0;y<M.length;y++)if(y!==r&&M[y][c])for(let z=c;z<=V.length;z++)M[y][z]^=M[r][z];piv.push(c);r++}
    if(M.some((m,y)=>y>=r&&m[V.length]))return null;
    const free=range(V.length).filter(c=>!piv.includes(c));let best=null;
    for(let k=0;k<1<<Math.min(free.length,10);k++){
      const x=Array(V.length).fill(0);free.forEach((c,b)=>x[c]=k>>b&1);
      piv.forEach((c,y)=>{let v=M[y][V.length];for(const f of free)v^=M[y][f]&x[f];x[c]=v});
      const o=V.filter((_,c)=>x[c]);if(!best||o.length<best.length)best=o;
    }
    return best;
  }
  function swiatlo(size,lv){
    const n=+size,N=n*n,nb=near4(n,n);
    for(;;){
      const hole=Array(N).fill(0);
      if(lv===4){for(const i of mix(range(N)).slice(0,Math.round(N*.18))){hole[i]=1;if(!joined(hole.map(x=>!x),nb))hole[i]=0}if(!hole.includes(1))continue}
      const P=plus(n,hole),lit=Array(N).fill(0),V=mix(range(N).filter(i=>!hole[i])),k=rnd(2)+Math.round(lv===1?Math.min(4,n)-1:V.length*(lv===2?.3:.5));
      for(const i of V.slice(0,k))for(const j of P[i])lit[j]^=1;
      const s=darken(n,hole,lit);
      if(s&&s.length>=[2,Math.min(4,n),n,n-1][lv-1])return{n,hole,lit,best:s.length,lv};
    }
  }

  // ---------- Pary, 2048, Glista, Przesuwanka, Spuszczanka ----------
  function pary(size,lv){const N=+size,k=lv===2?3:2,kinds=mix(range(16)).slice(0,N/k).map(x=>x+1);return{N,k,cards:mix(kinds.flatMap(v=>Array(k).fill(v))),lv}}
  function zlota(size,lv){
    const n=+size,N=n*n,nb=near4(n,n),want=lv===1?0:lv===2?Math.max(1,n-3):Math.max(2,Math.round(N/8));
    for(;;){
      const wall=Array(N).fill(0);mix(range(N)).slice(0,want).forEach(i=>wall[i]=1);
      if(!joined(wall.map(x=>!x),nb)||range(N).some(i=>!wall[i]&&nb[i].filter(j=>!wall[j]).length<(n>3?2:1)))continue;
      const t=Array(N).fill(0);mix(range(N).filter(i=>!wall[i])).slice(0,2).forEach(i=>t[i]=1);
      return{n,wall,start:t,rs:1+rnd(2**31-2),lv};
    }
  }
  function glista(size,lv){
    const n=+size,N=n*n,nb=near4(n,n),mid=n>>1;
    for(;;){
      const wall=Array(N).fill(0),set=(r,c)=>{if(r>=0&&c>=0&&r<n&&c<n)for(const[a,b]of[[r,c],[n-1-r,n-1-c]])wall[a*n+b]=1};
      if(lv>1)for(let i=0;i<n;i++){set(0,i);set(i,0)}
      if(lv===3)for(let k=0;k<n/3;k++){const r=2+rnd(n-4),c=2+rnd(n-4);set(r,c);if(rnd(2))set(r,c+1);if(rnd(2))set(r+1,c)}
      if(lv===4)for(let k=0;k<n/3;k++){const r=2+rnd(n-4),c=2+rnd(n-4),d=rnd(2),l=3+rnd(n>>2);for(let x=0;x<l;x++)if(d?c+x<n-2:r+x<n-2)set(r+(d?0:x),c+(d?x:0))}
      for(let c=mid-4;c<mid+4;c++)if(c>0&&c<n-1)wall[mid*n+c]=0;
      const free=wall.map(x=>!x);
      if(lv>2&&wall.filter(Boolean).length<4*n+(lv===3?2:4))continue;
      if(!joined(free,nb)||(lv>1&&range(N).some(i=>free[i]&&nb[i].filter(j=>free[j]).length<2)))continue;
      return{n,wall,wrap:lv===1,start:[mid*n+mid-1,mid*n+mid-2,mid*n+mid-3],rs:1+rnd(2**31-2),lv};
    }
  }
  function przesuwanka(size,lv){
    const n=+size,N=n*n,nb=near4(n,n);
    for(;;){
      let t=[...range(N-1).map(x=>x+1),0];
      if(lv===1){let z=N-1,was=-1;for(let k=0;k<n*n*2+rnd(2);k++){const o=nb[z].filter(j=>j!==was),j=o[rnd(o.length)];t[z]=t[j];t[j]=0;was=z;z=j}}
      else{
        t=mix(t);let inv=0;for(let a=0;a<N;a++)for(let b=a+1;b<N;b++)if(t[a]&&t[b]&&t[a]>t[b])inv++;
        const row=n-(t.indexOf(0)/n|0);if((n%2?inv%2:(inv+row+1)%2)!==0){const[a,b]=range(N).filter(i=>t[i]).slice(0,2);[t[a],t[b]]=[t[b],t[a]]}
      }
      if(t.filter((v,i)=>v&&v!==i+1).length>=Math.min(N-1,n*2))return{n,start:t,pic:1+rnd(16),lv};
    }
  }
  // Stos budowany od końca: każda dokładana grupa da się potem spuścić, więc planszę można wyczyścić do zera.
  function group(cols,x,y){const v=cols[x]&&cols[x][y];if(!v)return[];const k=(a,b)=>a*100+b,seen=new Set([k(x,y)]),q=[[x,y]],o=[];while(q.length){const[a,b]=q.pop();o.push([a,b]);for(const[c,d]of[[a+1,b],[a-1,b],[a,b+1],[a,b-1]])if(cols[c]&&cols[c][d]===v&&!seen.has(k(c,d))){seen.add(k(c,d));q.push([c,d])}}return o}
  function spuszczanka(size,lv){
    const n=+size,kinds=mix(range(9)).slice(0,lv+2).map(x=>x+1),cols=range(n).map(()=>[]),plan=[];
    for(let miss=0;miss<400;){
      const v=kinds[rnd(kinds.length)],k=2+rnd(Math.max(2,5-lv)),up=rnd(2),x=rnd(up?n:n-k+1);
      const was=cols.map(c=>[...c]);let ok=x===0||cols[x-1].length>0,at;
      if(up){const y=rnd(cols[x].length+1);ok=ok&&cols[x].length+k<=n;at=[x,y];if(ok)cols[x].splice(y,0,...Array(k).fill(v))}
      else{const low=Math.min(...range(k).map(a=>cols[x+a].length)),y=rnd(low+1);ok=ok&&range(k).every(a=>cols[x+a].length<n);at=[x,y];if(ok)for(let a=0;a<k;a++)cols[x+a].splice(y,0,v)}
      if(ok&&group(cols,at[0],at[1]).length===k){plan.unshift(at);miss=0}else{was.forEach((c,i)=>cols[i]=c);miss++}
    }
    return{n,kinds,cols,plan,lv};
  }

  const sudoku=(size,lv)=>E.make(size,lv);
  const ALL={sudoku,binarne,saper,kupogram,rury,papier,spokoj,sokoban,swiatlo,pary,zlota,glista,przesuwanka,spuszczanka};
  // Ten sam numer, rozmiar i poziom zawsze dają tę samą planszę.
  function deal(id,size,lv,seed){
    let h=2166136261;for(const c of[id,size,lv,seed].join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);
    rand=seeded(h);try{return ALL[id](size,lv)}finally{rand=Math.random}
  }
  return{E,ALL,deal,seeded,sweep,near8,near4,lines,runs,turnPipe,water,papers,thrones,calm,binary,okLine,binLines,reach,sokoSolve,DIR,darken,plus,group};
})();
if(typeof document==='undefined'&&typeof importScripts==='function')onmessage=e=>{const[id,size,lv,seed]=e.data;postMessage(id==='solve'?GEN.sokoSolve(size,lv,seed):GEN.deal(id,size,lv,seed))};
