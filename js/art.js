// Rysunki: symbole do układania i ilustracje gier.
const K='stroke="#43200f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const eyes=(x,y)=>`<g fill="#43200f"><circle cx="${x-9}" cy="${y}" r="4"/><circle cx="${x+9}" cy="${y}" r="4"/></g><path d="M${x-7} ${y+8}q7 8 14 0" fill="none" ${K}/>`;
// Zapisane gry trzymają numery rzeczy, więc nowe dopisuj tylko na końcu.
const A=[
['Kibel',`<g ${K}><rect x="26" y="8" width="48" height="34" rx="6" fill="#fff"/><path d="M36 70h28l5 23H31z" fill="#bfe6f2"/><path d="M15 46h70q0 32-35 32T15 46z" fill="#fff"/><ellipse cx="50" cy="46" rx="35" ry="10" fill="#4fc0e0"/><path d="M58 18h8"/></g>`],
['Kupa',`<path d="M50 7q18 10 10 23 18 1 15 19 17 3 15 21-2 20-22 20H31Q11 90 10 71q-1-17 15-21-3-17 14-20 14-4 11-23z" fill="#9a5a2c" ${K}/><path d="M30 50q20 8 38-3" fill="none" stroke="#6f3b18" stroke-width="4" stroke-linecap="round"/>${eyes(50,66)}`],
['Papier',`<g ${K}><path d="M52 26h36v64l-9-6-9 6-9-6-9 6z" fill="#ffd3e0"/><rect x="14" y="14" width="60" height="48" rx="6" fill="#ffd3e0"/><ellipse cx="24" cy="38" rx="14" ry="24" fill="#fff"/><ellipse cx="24" cy="38" rx="5" ry="9" fill="#b98352"/></g>`],
['Przepychacz',`<g ${K}><rect x="44" y="6" width="12" height="54" rx="5" fill="#f2c078"/><path d="M50 50q28 0 30 32H20q2-32 30-32z" fill="#e8382f"/><rect x="12" y="80" width="76" height="13" rx="6" fill="#b81f1a"/></g>`],
['Szczotka',`<g ${K}><rect x="44" y="5" width="12" height="46" rx="6" fill="#2f63d8"/><rect x="27" y="44" width="46" height="44" rx="20" fill="#7fb0ff"/><path d="M27 58H16M27 72H16M73 58h11M73 72h11M40 88v8M60 88v8M40 58l20 14M60 58L40 72"/></g>`],
['Kaczka',`<g ${K}><path d="M12 56q14 6 26 0-12-10-10-25Q31 9 52 9t23 22q1 14-9 23 24 2 22 20-3 19-34 19-40 0-42-37z" fill="#ffd21f"/><path d="M73 28l20 5-19 9z" fill="#ff8a1f"/><path d="M42 68q14 14 28 0" fill="none"/></g><circle cx="58" cy="28" r="5" fill="#43200f"/>`],
['Mydło',`<g ${K}><rect x="9" y="42" width="82" height="46" rx="20" fill="#a06be0"/><rect x="25" y="53" width="50" height="22" rx="10" fill="#c9a4f5"/><circle cx="32" cy="24" r="12" fill="#e9dcff"/><circle cx="62" cy="17" r="9" fill="#e9dcff"/><circle cx="77" cy="32" r="6" fill="#e9dcff"/></g>`],
['Mucha',`<g ${K}><ellipse cx="26" cy="42" rx="20" ry="12" transform="rotate(30 26 42)" fill="#d8f0f5"/><ellipse cx="74" cy="42" rx="20" ry="12" transform="rotate(-30 74 42)" fill="#d8f0f5"/><ellipse cx="50" cy="62" rx="19" ry="29" fill="#3f4a55"/><path d="M33 58h34M33 72h34"/><circle cx="38" cy="25" r="13" fill="#e8382f"/><circle cx="62" cy="25" r="13" fill="#e8382f"/></g>`],
['Gacie',`<g ${K}><path d="M9 24h82l-5 28q-24 2-27 30H41Q38 54 14 52z" fill="#ff8a1f"/><path d="M9 24h82l-2 11H11z" fill="#fff"/></g><g fill="#fff"><circle cx="32" cy="46" r="4"/><circle cx="50" cy="54" r="4"/><circle cx="68" cy="46" r="4"/></g>`],
['Smrodek',`<path d="M27 88Q8 87 8 70q0-13 12-17-3-19 15-23 5-18 22-16 17 2 19 19 17 3 16 20 2 5 1 17-3 18-22 18z" fill="#a4d82c" ${K}/><path d="M32 40q8-8 15-3" fill="none" stroke="#6f9a12" stroke-width="4" stroke-linecap="round"/>${eyes(50,58)}`],
['Rura',`<g ${K}><path d="M20 22h27v22q0 7 7 7h24v28H48Q20 79 20 51z" fill="#b4c0cc"/><rect x="12" y="9" width="43" height="16" rx="4" fill="#74838f"/><rect x="75" y="43" width="16" height="44" rx="4" fill="#74838f"/><path d="M31 36v15q0 17 17 17"/></g>`],
['Gazeta',`<g ${K}><path d="M74 34h16v44q0 10-9 10H66z" fill="#d9c27a"/><path d="M10 12h64v66q0 10 8 10H22q-12 0-12-12z" fill="#fff3c4"/><path d="M22 26h40v7H22z" fill="#43200f"/><path d="M22 47h16v14H22z" fill="#8a7440"/><path d="M50 47h12M50 60h12M22 74h40"/></g>`],
['Wiadro',`<g ${K}><path d="M18 38Q20 7 50 7t32 31" fill="none"/><path d="M13 38h74l-10 53H23z" fill="#12b5a0"/><ellipse cx="50" cy="38" rx="37" ry="9" fill="#0a6f64"/><path d="M20 66h60" stroke="#fff"/></g>`],
['Spray',`<g ${K}><rect x="34" y="38" width="46" height="54" rx="7" fill="#e0248c"/><path d="M38 38q2-13 19-13t19 13z" fill="#ff9dd2"/><rect x="48" y="9" width="18" height="16" rx="3" fill="#fff"/><path d="M37 11 23 5M35 18H16M37 25l-14 6"/><circle cx="57" cy="65" r="11" fill="#fff"/></g>`],
['Skarpeta',`<g ${K}><path d="M40 7h38v47q0 10-9 17L44 89q-13 9-24-2t0-23l20-16z" fill="#24408f"/><path d="M40 7h38v16H40z" fill="#fff"/><path d="M26 58l22 26-4 5q-13 9-24-2t0-23z" fill="#fff"/></g><path d="M43 35h32" stroke="#fff" stroke-width="5"/>`],
['Fasolka',`<g ${K}><path d="M30 13q24-8 28 14 2 15 16 17 20 4 16 25-6 24-32 22Q14 85 12 44 12 19 30 13z" fill="#8b1538"/></g><path d="M25 38q0-12 11-14M28 56q6 14 18 20" fill="none" stroke="#e79ab1" stroke-width="6" stroke-linecap="round"/>`]];
const pic=v=>`<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#s${v}"/></svg>`;
// Rysunki poza zestawem symboli: nazwa → kształt w polu 100×100.
const ART={
zloto:`<path d="M50 7q18 10 10 23 18 1 15 19 17 3 15 21-2 20-22 20H31Q11 90 10 71q-1-17 15-21-3-17 14-20 14-4 11-23z" fill="#ffc81f" ${K}/><path d="M30 50q20 8 38-3" fill="none" stroke="#d98a00" stroke-width="4" stroke-linecap="round"/><path d="M84 8l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#fff" stroke="#43200f" stroke-width="2"/>${eyes(50,66)}`,
zarowka:`<g ${K}><path d="M50 8q31 2 31 32 0 13-12 24-4 4-4 10H35q0-6-4-10-12-11-12-24Q19 10 50 8z" fill="#ffe04a"/><rect x="35" y="74" width="30" height="16" rx="5" fill="#b4c0cc"/><path d="M41 52l5-12 4 8 4-8 5 12" fill="none"/></g>`,
zgaszona:`<g stroke="#8a93b8" stroke-width="4" stroke-linejoin="round" fill="#4a5488"><path d="M50 8q31 2 31 32 0 13-12 24-4 4-4 10H35q0-6-4-10-12-11-12-24Q19 10 50 8z"/><rect x="35" y="74" width="30" height="16" rx="5"/></g>`,
glista:`<path d="M14 74q0-26 18-26t18 14 18 14 14-20-14-24" fill="none" stroke="#43200f" stroke-width="24" stroke-linecap="round"/><path d="M14 74q0-26 18-26t18 14 18 14 14-20-14-24" fill="none" stroke="#ff8fa8" stroke-width="16" stroke-linecap="round"/><circle cx="64" cy="28" r="4" fill="#43200f"/><circle cx="74" cy="27" r="4" fill="#43200f"/>`,
korek:`<g ${K}><circle cx="50" cy="50" r="38" fill="#7d8b99"/><circle cx="50" cy="50" r="24" fill="#b4c0cc"/><path d="M34 34l32 32M66 34L34 66"/></g>`,
flaga:`<g ${K}><path d="M30 92V10" stroke-width="7"/><path d="M32 12l48 18-48 20z" fill="#e8382f"/><path d="M16 92h30"/></g>`,
kropla:`<path d="M50 10q28 36 28 52a28 28 0 0 1-56 0q0-16 28-52z" fill="#4fc0e0" ${K}/><path d="M36 60q0 14 12 17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
dziura:`<g ${K}><ellipse cx="50" cy="54" rx="37" ry="33" fill="#fff"/><ellipse cx="50" cy="56" rx="24" ry="20" fill="#4fc0e0"/></g>`,
mur:`<rect width="100" height="100" fill="#c96f52"/><path d="M0 33h100M0 67h100M50 0v33M22 33v34M76 33v34M50 67v33" stroke="#8f4530" stroke-width="6"/>`,
nie:`<path d="M34 34l32 32M66 34L34 66" stroke="#43200f" stroke-opacity=".45" stroke-width="9" stroke-linecap="round"/>`,
puchar:`<g ${K}><path d="M28 12h44v24q0 26-22 26T28 36z" fill="#ffc81f"/><path d="M28 20H12q0 24 20 26M72 20h16q0 24-20 26" fill="none"/><path d="M44 62h12v14H44z" fill="#d98a00"/><rect x="28" y="76" width="44" height="14" rx="4" fill="#8f4530"/></g>`,
ogien:`<path d="M52 6q24 24 24 50 0 34-27 36-27-2-27-32 0-16 14-28 0 12 8 14Q42 26 52 6z" fill="#ff8a1f" ${K}/><path d="M50 56q12 10 12 20t-12 11q-12-1-12-11t12-20z" fill="#ffe04a"/>`};
const drawDefs=()=>A.map((a,x)=>`<symbol id="s${x+1}" viewBox="0 0 100 100">${a[1]}</symbol>`).join('')+Object.entries(ART).map(([k,v])=>`<symbol id="a-${k}" viewBox="0 0 100 100">${v}</symbol>`).join('');
const art=k=>`<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#a-${k}"/></svg>`;
// Okładka gry złożona z gotowych rysunków: [id, x, y, rozmiar].
const cover=(parts,back='')=>`<svg viewBox="0 0 100 100" aria-hidden="true">${back}${parts.map(([k,x,y,s])=>`<use href="#${typeof k==='number'?'s'+k:'a-'+k}" x="${x}" y="${y}" width="${s}" height="${s}"/>`).join('')}</svg>`;
const tiles=(n,f)=>Array.from({length:n*n},(_,i)=>`<rect x="${8+i%n*84/n+1}" y="${8+(i/n|0)*84/n+1}" width="${84/n-2}" height="${84/n-2}" rx="3" fill="${f(i)}"/>`).join('');
