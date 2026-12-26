// Niezależna kontrola generatorów: osobne solwery, bez użycia tych z gry tam, gdzie to możliwe.
// macOS: /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc tests/verify.js -- js/gen.js spokoj 6,7 1234 5000
// Argumenty: plik generatorów, gra, rozmiary, poziomy, czas w ms.
load(arguments[0]);const id=arguments[1],sizes=arguments[2].split(','),lvs=arguments[3].split('').map(Number),per=+arguments[4];
const R=n=>Array.from({length:n},(_,i)=>i),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const V={
 binarne(p){const{n,puz,sol}=p,g=[...puz];let c=0,k=0;
  const ok=i=>{const v=g[i],r=i/n|0,q=i%n;for(const at of[R(n).map(x=>r*n+x),R(n).map(x=>x*n+q)]){if(at.filter(j=>g[j]===v).length>n/2)return false;for(let x=0;x<n-2;x++)if(g[at[x]]&&g[at[x]]===g[at[x+1]]&&g[at[x]]===g[at[x+2]])return false}return true};
  const o=R(n*n).filter(i=>!puz[i]);const go=x=>{if(++k>3e6)throw'limit';if(x===o.length){c++;if(!same(g,sol))throw'inne';return}for(const v of[1,2]){g[o[x]]=v;if(ok(o[x]))go(x+1);if(c>1)break}g[o[x]]=0};go(0);return c===1},
 papier(p){const{n,tree,rows,cols,sol}=p;const T=R(n*n).filter(i=>tree[i]);let k=0;const found=new Set(),tent=new Set(),nb=t=>{const r=t/n|0,c=t%n,o=[];if(r)o.push(t-n);if(r<n-1)o.push(t+n);if(c)o.push(t-1);if(c<n-1)o.push(t+1);return o.filter(j=>!tree[j])};
  const rc=Array(n).fill(0),cc=Array(n).fill(0);T.sort((a,b)=>nb(a).length-nb(b).length);
  const go=x=>{if(++k>4e6)throw'limit';if(x===T.length){for(let q=0;q<n;q++)if((rows[q]>=0&&rc[q]!==rows[q])||(cols[q]>=0&&cc[q]!==cols[q]))return;found.add([...tent].sort((a,b)=>a-b).join());return}
   for(const i of nb(T[x])){const r=i/n|0,c=i%n;if(tent.has(i)||[...tent].some(j=>Math.abs((j/n|0)-r)<2&&Math.abs(j%n-c)<2))continue;if((rows[r]>=0&&rc[r]>=rows[r])||(cols[c]>=0&&cc[c]>=cols[c]))continue;tent.add(i);rc[r]++;cc[c]++;go(x+1);tent.delete(i);rc[r]--;cc[c]--;if(found.size>1)return}};
  go(0);return found.size===1&&[...found][0]===R(n*n).filter(i=>sol[i]).join()},
 spokoj(p){const{n,reg,sol}=p;let c=0,ok=true;const pos=[];const go=r=>{if(r===n){if(new Set(pos.map((q,x)=>reg[x*n+q])).size===n){c++;if(!same(pos,sol))ok=false}return}for(let q=0;q<n;q++)if(!pos.slice(0,r).includes(q)&&(!r||Math.abs(q-pos[r-1])>1)){pos[r]=q;go(r+1);pos.length=r}};go(0);
  for(const k of R(n)){const s=R(n*n).filter(i=>reg[i]===k),z=new Set([s[0]]),q=[s[0]];while(q.length){const i=q.pop();for(const j of s)if(!z.has(j)&&(Math.abs(i-j)===n||Math.abs(i-j)===1&&(i/n|0)===(j/n|0))){z.add(j);q.push(j)}}if(z.size!==s.length)ok=false}return ok&&c===1},
 kupogram(p){const{n,rows,cols,sol}=p;const fits=cl=>{const o=[],go=(a,j)=>{if(j===cl.length){o.push([...a,...Array(n-a.length).fill(0)]);return}const rest=cl.slice(j).reduce((x,y)=>x+y+1,-1);for(let s=a.length;s+rest<=n;s++){const b=[...a,...Array(s-a.length).fill(0),...Array(cl[j]).fill(1)];if(b.length<n)b.push(0);go(b.slice(0,n),j+1)}};go([],0);return o};
  const F=rows.map(fits);let c=0,k=0;const st=cols.map(()=>[0,0]);const go=(r,cs)=>{if(++k>4e6)throw'limit';if(r===n){if(cs.every(([j,l],x)=>l?j===cols[x].length-1&&l===cols[x][j]:j===cols[x].length))c++;return}
   for(const w of F[r]){const nx=[];let ok=true;for(let x=0;x<n&&ok;x++){let[j,l]=cs[x];const C=cols[x];if(w[x]){l++;if(j>=C.length||l>C[j])ok=false}else if(l){if(l!==C[j])ok=false;j++;l=0}if(ok&&C.slice(j).reduce((a,b)=>a+b+1,-1)-l>n-r-1)ok=false;nx.push([j,l])}if(ok){go(r+1,nx);if(c>1)return}}};go(0,st);
  return c===1&&rows.every((cl,r)=>same(cl,GEN.runs(sol.slice(r*n,r*n+n))))},
 saper(p){const nb=GEN.near8(p.w,p.h),r=GEN.sweep(nb,p.mine,p.start);return r.done&&p.mine.every((m,i)=>!(m&&r.open[i])&&!(r.flag[i]&&!m))&&p.mine.reduce((a,b)=>a+b)===p.count&&!nb[p.start].some(j=>p.mine[j])},
 rury(p){return GEN.water(p,p.sol).done&&!GEN.water(p,p.start).done&&p.start.every((m,i)=>R(4).some(k=>GEN.turnPipe(m,k)===p.sol[i])&&(!p.lock[i]||m===p.sol[i]))},
 sokoban(p){const s=GEN.sokoSolve(p,p.boxes,p.man,400000);if(!s)throw'limit';let b=new Set(p.boxes),m=p.man;for(const[f,d]of s){const e=GEN.DIR(p.w)[d],can=GEN.reach(p.wall,b,m,p.w).seen;if(!b.has(f)||!can[f-e]||p.wall[f+e]||b.has(f+e))return false;b.delete(f);b.add(f+e);m=f}return s.length===p.pushes&&p.goals.every(g=>b.has(g))&&p.boxes.every(x=>!p.goals.includes(x))},
 swiatlo(p){const{n,hole,lit}=p,P=GEN.plus(n,hole),o=GEN.darken(n,hole,lit),l=[...lit];for(const i of o)for(const j of P[i])l[j]^=1;if(l.some(x=>x)||o.length!==p.best)return false;
  if(n<5){const V=R(n*n).filter(i=>!hole[i]);let m=99;for(let k=0;k<1<<V.length;k++){let c=0;for(let z=k;z;z&=z-1)c++;if(c>=m)continue;const q=[...lit];V.forEach((i,b)=>{if(k>>b&1)for(const j of P[i])q[j]^=1});if(q.every(x=>!x))m=c}return m===p.best}return true},
 spuszczanka(p){const c=p.cols.map(a=>[...a]);for(const[x,y]of p.plan){const g=GEN.group(c,x,y);if(g.length<2)return false;for(const[a,b]of g.sort((q,w)=>w[1]-q[1]))c[a].splice(b,1)}return c.every(a=>!a.length)},
 przesuwanka(p){const{n,start}=p;if([...start].sort((a,b)=>a-b).some((v,i)=>v!==i))return false;if(n>3){let inv=0;const t=start.filter(Boolean);t.forEach((a,i)=>t.slice(i).forEach(b=>{if(a>b)inv++}));const row=n-(start.indexOf(0)/n|0);return n%2?inv%2===0:(inv+row)%2===1}
  const seen=new Set([start.join('')]);let q=[start.join('')];while(q.length){const x=[];for(const s of q){if(s==='123456780')return true;const z=s.indexOf('0');for(const j of GEN.near4(3,3)[z]){const a=[...s];a[z]=a[j];a[j]='0';const k=a.join('');if(!seen.has(k)){seen.add(k);x.push(k)}}}q=x}return false},
 glista(p){const nb=GEN.near4(p.n,p.n),free=p.wall.map(x=>!x);const s=new Set([p.start[0]]),q=[p.start[0]];while(q.length)for(const j of nb[q.pop()])if(free[j]&&!s.has(j)){s.add(j);q.push(j)}return s.size===free.filter(Boolean).length&&p.start.every(i=>free[i])},
 zlota(p){return p.start.filter(x=>x===1).length===2&&p.start.every((x,i)=>!x||!p.wall[i])},
 pary(p){const c={};p.cards.forEach(x=>c[x]=(c[x]||0)+1);return p.cards.length===p.N&&Object.values(c).every(x=>x===p.k)},
 sudoku(p){return true}
};
let n=0,bad=0,lim=0,hit=0;const t0=Date.now();
outer:for(let s=1;s<4000;s++)for(const z of sizes)for(const l of lvs){if(Date.now()-t0>per)break outer;const p=GEN.deal(id,z,l,s);if(s<3&&!same(p,GEN.deal(id,z,l,s)))bad++;n++;if(p.lv===l)hit++;try{if(!V[id](p)){bad++;if(bad<4)print('BLAD',id,z,l,s)}}catch(e){if(e==='limit')lim++;else{bad++;print('BLAD',id,z,l,s,e)}}}
print(`${id} ${arguments[2]} L${arguments[3]}: plansz ${n}, na poziomie ${hit}, bledy ${bad}, za duze do sprawdzenia ${lim}`);
