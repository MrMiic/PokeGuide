/* PokeGuide Pokédex — static, no tracking. Data: data/pokemon.json, data/moves.json, data/abilities.json, data/typechart.json */
'use strict';
const $ = s => document.querySelector(s);
const COL = {Normal:"#A8A77A",Fire:"#EE8130",Water:"#6390F0",Electric:"#F7D02C",Grass:"#7AC74C",Ice:"#6CCBC6",Fighting:"#C22E28",Poison:"#A33EA1",Ground:"#E2BF65",Flying:"#A98FF3",Psychic:"#F95587",Bug:"#A6B91A",Rock:"#B6A136",Ghost:"#735797",Dragon:"#6F35FC",Dark:"#705746",Steel:"#9696B4",Fairy:"#D685AD"};
const DARK = new Set(["Electric","Ice","Ground","Steel","Normal","Grass","Bug","Rock"]);
const TYPES = Object.keys(COL);
const STAT = ["HP","Attack","Defense","Sp. Atk","Sp. Def","Speed"];
const SC = ["#6dc36d","#e8a04a","#e6c84a","#5b9be6","#5fc3a4","#e66aa1"];
const GENNAME = {1:'Kanto',2:'Johto',3:'Hoenn',4:'Sinnoh',5:'Unova',6:'Kalos',7:'Alola',8:'Galar',9:'Paldea'};
const VGNAME = {'scarlet-violet':'Scarlet / Violet','the-indigo-disk':'Scarlet / Violet (DLC)','the-teal-mask':'Scarlet / Violet (DLC)','legends-arceus':'Legends: Arceus','brilliant-diamond-and-shining-pearl':'Brilliant Diamond / Shining Pearl','sword-shield':'Sword / Shield','the-crown-tundra':'Sword / Shield (DLC)','the-isle-of-armor':'Sword / Shield (DLC)','lets-go-pikachu-lets-go-eevee':"Let's Go","ultra-sun-ultra-moon":'Ultra Sun / Ultra Moon','sun-moon':'Sun / Moon','omega-ruby-alpha-sapphire':'Omega Ruby / Alpha Sapphire','x-y':'X / Y','black-2-white-2':'Black 2 / White 2','black-white':'Black / White','heartgold-soulsilver':'HeartGold / SoulSilver','platinum':'Platinum','diamond-pearl':'Diamond / Pearl','firered-leafgreen':'FireRed / LeafGreen','emerald':'Emerald','ruby-sapphire':'Ruby / Sapphire','crystal':'Crystal','gold-silver':'Gold / Silver','yellow':'Yellow','red-blue':'Red / Blue'};
const T = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
const CC={lv:20,hp:100,one:false,st:'none',turn:1,night:false,water:false,again:false};
function catchChance(gen,rate,baseHP,lv,hpPct,status,ball){ const M=Math.floor((2*baseHP+15)*lv/100)+lv+10; const H=hpPct<=0?1:Math.max(1,Math.round(M*hpPct/100));
  let st=1; if(status==='sleep'||status==='freeze') st=gen>=5?2.5:2; else if(status!=='none') st=1.5;
  let a=(3*M-2*H)*rate*ball/(3*M); if(gen<5) a=Math.floor(a); a*=st; if(a>=255) return 1; if(a<=0) return 0;
  if(gen<5){ const b=1048560/Math.sqrt(Math.sqrt(16711680/a)); return Math.pow(b/65536,4); } const b=65536/Math.pow(255/a,0.1875); return Math.pow(b/65536,3); }
function ballList(gen,types,speed,c){ const bug=types.map(T).includes('Bug'), wat=types.map(T).includes('Water');
  return [['Poké Ball',1,''],['Great Ball',1.5,''],['Ultra Ball',2,''],
    ['Net Ball',(bug||wat)?(gen>=7?3.5:3):1,'Bug or Water type'],
    ['Nest Ball',Math.max(1,((gen>=5?41:40)-c.lv)/10),'low level'],
    ['Repeat Ball',c.again?(gen>=7?3.5:3):1,'caught this species before'],
    ['Timer Ball',gen>=5?Math.min(4,1+(c.turn-1)*0.3):(c.turn<=10?1:c.turn<=20?2:c.turn<=30?3:4),'later turns'],
    ['Quick Ball',c.turn===1?(gen>=5?5:4):1,'first turn'],
    ['Dusk Ball',c.night?(gen>=7?3:3.5):1,'night or cave'],
    ['Dive Ball',c.water?3.5:1,'surfing or fishing'],
    ['Lure Ball',c.water?(gen>=7?5:3):1,'fishing'],
    ['Fast Ball',speed>=100?4:1,'base Speed 100 or more'],
    ['Master Ball',255,'']]; }
function ccRows(gen,rate,types,stats){ const c=CC; const pct=v=>v>=0.9995?'100%':v<0.001?'0%':(v*100).toFixed(v<0.1?1:0)+'%';
  const rows=ballList(gen,types,stats[5]||0,c).map(([n,m,why])=>[n,catchChance(gen,rate,stats[0],c.lv,c.one?0:c.hp,c.st,m),why,m]).sort((a,b)=>b[1]-a[1]||a[3]-b[3]);
  return rows.map(([n,v,why,m])=>`<tr${m===1&&why?' class="off"':''}><td>${n}</td><td>${pct(v)}</td><td class="muted">${m===1&&why?'needs '+why:v>=0.9995?'one throw':v<=0?'':Math.ceil(Math.log(0.1)/Math.log(1-v))+' for 90%'}</td></tr>`).join(''); }
function ccForm(gen,rate,types,stats){ const c=CC; if(gen===0||rate==null||!stats) return '';
  return `<section class="ccsec"><h4>Catch chance</h4><div class="gmeta">Catch rate ${rate}. Chance per throw at this level, HP and status.</div><div class="ccform">
    <label>Level <input type="number" id="cclv" min="1" max="100" value="${c.lv}"></label>
    <label>Status <select id="ccst">${[['none','none'],['sleep','asleep'],['freeze','frozen'],['para','paralysed'],['burn','burned'],['poison','poisoned']].map(([v,l])=>`<option value="${v}"${c.st===v?' selected':''}>${l}</option>`).join('')}</select></label>
    <label>HP <input type="range" id="cchp" min="1" max="100" value="${c.hp}"${c.one?' disabled':''}> <b id="cchpv">${c.one?'1 HP':c.hp+'%'}</b></label>
    <label class="chk"><input type="checkbox" id="ccone"${c.one?' checked':''}> at 1 HP</label>
    <label>Turn <input type="number" id="ccturn" min="1" max="99" value="${c.turn}"></label>
    <label class="chk"><input type="checkbox" id="ccnight"${c.night?' checked':''}> night or in a cave</label>
    <label class="chk"><input type="checkbox" id="ccwater"${c.water?' checked':''}> surfing or fishing</label>
    <label class="chk"><input type="checkbox" id="ccagain"${c.again?' checked':''}> caught this species before</label></div>
    <table class="cctab"><tbody>${ccRows(gen,rate,types,stats)}</tbody></table></section>`; }
function ccInput(root,e,redo){ const t=e.target; if(!t.id||!t.id.startsWith('cc')) return false; const q=s=>root.querySelector(s);
  CC.lv=Math.min(100,Math.max(1,+q('#cclv').value||CC.lv)); CC.hp=+q('#cchp').value||CC.hp; CC.one=q('#ccone').checked; CC.st=q('#ccst').value; CC.turn=Math.max(1,+q('#ccturn').value||1); CC.night=q('#ccnight').checked; CC.water=q('#ccwater').checked; CC.again=q('#ccagain').checked;
  q('#cchp').disabled=CC.one; q('#cchpv').textContent=CC.one?'1 HP':CC.hp+'%'; q('.cctab tbody').innerHTML=redo(); return true; }
function dexGen(){ return state.game==='latest'?9:Math.max(3,+state.game||9); }

const title = s => (s||'').split('-').map(T).join(' ');
const TGT_LAB={'selected-pokemon':'One target','selected-pokemon-me-first':'One target','random-opponent':'Random foe','all-opponents':'Both foes','all-other-pokemon':'All others','all-pokemon':'Everyone','all-allies':'Your side','ally':'Partner','user-or-ally':'User or partner','user-and-allies':'User and partner','user':'User','entire-field':'Whole field','opponents-field':"Foes' side",'users-field':'Your side','specific-move':'A move','fainting-pokemon':'Fainting ally'};
const SPREAD=new Set(['all-opponents','all-other-pokemon','all-pokemon']);
const tgtLab=t=>TGT_LAB[t]||title(t);
const spreadChip=m=>SPREAD.has(m.target)?`<span class="spread" title="Hits more than one Pokémon in double battles (damage is reduced)">${TGT_LAB[m.target]}</span>`:'';
function moveStats(m){ return `<div class="mstats"><span>Power <b>${m.power||'—'}</b></span><span>Accuracy <b>${m.acc||'—'}</b></span><span>PP <b>${m.pp||'—'}</b></span><span>Priority <b>${m.prio>0?'+':''}${m.prio}</b></span><span>Target <b>${tgtLab(m.target)}</b></span>${m.chance?`<span>Effect chance <b>${m.chance}%</b></span>`:''}<span>Gen <b>${m.gen}</b></span></div>`; }
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mult = m => m===0?'0':m===0.25?'¼':m===0.5?'½':'×'+m;
const typeChip = t => { const n=T(t); return `<span class="type${DARK.has(n)?' dark':''}" style="background:${COL[n]}">${n}</span>`; };

let DATA = null, MOVES = null, ABIL = null, CH = null;
let SPECIES = [], POKE = {}, CHAINS = {}, ABIL_USERS = {}, MOVE_USERS = null;
const VNAME={red:'Red',blue:'Blue',yellow:'Yellow',gold:'Gold',silver:'Silver',crystal:'Crystal',ruby:'Ruby',sapphire:'Sapphire',emerald:'Emerald',firered:'FireRed',leafgreen:'LeafGreen',diamond:'Diamond',pearl:'Pearl',platinum:'Platinum',heartgold:'HeartGold',soulsilver:'SoulSilver',black:'Black',white:'White','black-2':'Black 2','white-2':'White 2',x:'X',y:'Y','omega-ruby':'Omega Ruby','alpha-sapphire':'Alpha Sapphire',sun:'Sun',moon:'Moon','ultra-sun':'Ultra Sun','ultra-moon':'Ultra Moon','lets-go-pikachu':"Let's Go Pikachu",'lets-go-eevee':"Let's Go Eevee",sword:'Sword',shield:'Shield','brilliant-diamond':'Brilliant Diamond','shining-pearl':'Shining Pearl','legends-arceus':'Legends: Arceus',scarlet:'Scarlet',violet:'Violet','legends-za':'Legends: Z-A'};
const VGEN={red:1,blue:1,yellow:1,gold:2,silver:2,crystal:2,ruby:3,sapphire:3,emerald:3,firered:3,leafgreen:3,diamond:4,pearl:4,platinum:4,heartgold:4,soulsilver:4,black:5,white:5,'black-2':5,'white-2':5,x:6,y:6,'omega-ruby':6,'alpha-sapphire':6,sun:7,moon:7,'ultra-sun':7,'ultra-moon':7,'lets-go-pikachu':7,'lets-go-eevee':7,sword:8,shield:8,'brilliant-diamond':8,'shining-pearl':8,'legends-arceus':8,scarlet:9,violet:9,'legends-za':9};
const vlabel=vs=>vs.map(v=>VNAME[v]||title(v)).join(' / ');
let EXTRA=null, EXTRA_P=null;
function loadExtra(){ if(EXTRA) return Promise.resolve(EXTRA); if(!EXTRA_P) EXTRA_P=Promise.all(['data/entries.json','data/locations.json'].map(u=>fetch(u).then(r=>r.ok?r.json():{}).catch(()=>({})))).then(([e,l])=>EXTRA={entries:e,locations:l}); return EXTRA_P; }
function fillExtra(sp,pk){ const E=EXTRA.entries[sp.slug]||[]; const L=EXTRA.locations[pk.slug]||EXTRA.locations[sp.forms[0]]||[]; const ge=$('#dentries'), gl=$('#dlocs'); if(!ge||!gl) return;
  const gsel=state.game!=='latest'&&!isNaN(+state.game)?+state.game:0; const pick=rows=>gsel?rows.filter(r=>r.v.some(v=>VGEN[v]===gsel)):rows;
  const er=pick(E).slice().reverse(); ge.innerHTML = er.length?`<dl class="dent">${er.map(r=>`<div><dt>${esc(vlabel(r.v))}</dt><dd>${esc(r.t)}</dd></div>`).join('')}</dl>`:'<div class="gmeta">No Pokédex entry for this selection.</div>';
  const lr=pick(L).slice().reverse(); gl.innerHTML = lr.length?`<dl class="dent dloc">${lr.map(r=>`<div><dt>${esc(vlabel(r.v))}</dt><dd>${r.a.map(a=>`<span class="larea"><b>${esc(a.n)}</b><small>${esc(a.m.join(', '))} · Lv ${esc(a.l)}</small></span>`).join('')}</dd></div>`).join('')}</dl>`:`<div class="gmeta">${L.length?'Not in the wild in the selected games.':'Not found in the wild in the main games: evolve, breed, trade or receive it as a gift.'}</div>`;
  if(gsel){ ge.insertAdjacentHTML('beforeend',`<div class="gmeta">Showing Gen ${gsel} games only (game filter). </div>`); } }
const GAMES = {latest:'Latest games (Scarlet / Violet era)', 1:'Gen 1 · Red / Blue / Yellow', 2:'Gen 2 · Gold / Silver / Crystal', 3:'Gen 3 · Ruby / Sapphire / Emerald / FireRed / LeafGreen', 4:'Gen 4 · Diamond / Pearl / Platinum / HeartGold / SoulSilver', 5:'Gen 5 · Black / White (2)', 6:'Gen 6 · X / Y / Omega Ruby / Alpha Sapphire', 7:'Gen 7 · Sun / Moon / Ultra / Let\'s Go', 8:'Gen 8 · Sword / Shield / BDSP / Legends Arceus', za:'Legends: Z-A (no abilities, real-time battles)', champions:'Pokémon Champions (2026 roster)'};
let GENS = null; let ITEMS = {};
const state = { tab:'dex', q:'', gens:new Set(), types:new Set(), tmode:'any', ability:'', egg:'', special:'', mins:[0,0,0,0,0,0,0], sort:'id', dir:1, limit:60, form:{}, shiny:false, game:'latest', tier:'',
  mq:'', mtype:'', mcls:'', msort:'name', mpow:0, mgen:'', mprio:'', aq:'', agen:'', asort:'name', chartType:'', iq:'', icat:'', isort:'name', evq:'', evstat:new Set(), evamt:'', evdir:'desc', evpure:false, evtype:'' };

// ---------- loading
async function load(){
  const [p,m,a,c] = [self.DEX_POKEMON, self.DEX_MOVES, self.DEX_ABILITIES, self.DEX_TYPECHART]; if(!p||!m||!a||!c) throw new Error('data scripts missing');
  DATA=p; MOVES=m; ABIL=a; CH=c; POKE=p.pokemon; CHAINS=p.chains; GENS=self.DEX_GENS||null; ITEMS=self.DEX_ITEMS||{};
  SPECIES = Object.values(p.species).sort((x,y)=>x.id-y.id);
  for(const s of SPECIES){ for(const f of s.forms){ const pk=POKE[f]; if(!pk) continue; pk.species=s.id; for(const [ab] of pk.abilities){ (ABIL_USERS[ab]=ABIL_USERS[ab]||new Set()).add(f); } } }
  $('#loading').hidden=true; $('#app').hidden=false;
  buildFilters(); const gp=new URLSearchParams(location.search).get('game'); if(gp && GAMES[gp]) state.game=gp; ['game','tier','sort','ability','egg','special','tmode'].forEach(id=>{ const el=$('#'+id); if(el) el.value={game:state.game,tier:'',sort:'id',ability:'',egg:'',special:'',tmode:'any'}[id]; }); $('#q').value=''; $('#shiny').checked=false; route();
}
function moveUsers(){ if(MOVE_USERS) return MOVE_USERS; MOVE_USERS={}; for(const [slug,pk] of Object.entries(POKE)){ const L=pk.learn; if(!L) continue; const add=(mv,how)=>{ (MOVE_USERS[mv]=MOVE_USERS[mv]||[]).push([slug,how]); }; for(const [l,mv] of L.level) add(mv,'Lv '+(l||1)); for(const mv of L.tm) add(mv,'TM'); for(const mv of L.egg) add(mv,'Egg'); for(const mv of L.tutor) add(mv,'Tutor'); } return MOVE_USERS; }

// ---------- helpers
const img = (slug, shiny) => `sprites/${shiny?'shiny/':''}${slug}.png`;
function effOf(atk, defs){ let m=1; for(const d of defs){ const D=T(d); if(CH.zero[atk]&&CH.zero[atk].includes(D)) return 0; if(CH.strong[atk].includes(D)) m*=2; else if(CH.half[atk]&&CH.half[atk].includes(D)) m*=0.5; } return m; }
function weaknesses(types){ return TYPES.map(a=>[a,effOf(a,types)]).filter(([,m])=>m!==1).sort((a,b)=>b[1]-a[1]); }
function strengths(types){ const best={}; for(const atk of types){ const A=T(atk); for(const def of TYPES){ const m=effOf(A,[def]); if(m!==1 && (best[def]===undefined||m>best[def])) best[def]=m; } } return Object.entries(best).sort((a,b)=>b[1]-a[1]); }
const strip = (label, arr) => arr.length ? `<div class="weak"><span class="lab">${label}</span>${arr.map(([t,m])=>`<span class="wk${DARK.has(t)?' dark':''}" style="background:${COL[t]}">${t}<i>${mult(m)}</i></span>`).join('')}</div>` : `<div class="gmeta">${label}: nothing special</div>`;
function statBars(st){ return `<div class="stats">${st.map((v,i)=>`<div class="st"><span class="l">${STAT[i]}</span><span class="v">${v}</span><span class="b"><i style="width:${Math.min(v,255)/2.55}%;background:${SC[i]}"></i></span></div>`).join('')}<div class="st tot"><span class="l">Total</span><span class="v">${st.reduce((a,b)=>a+b,0)}</span><span class="b"></span></div></div>`; }
function chainOf(sp){ const edges=CHAINS[sp.chain]||[]; const nodes=new Set([sp.slug]); edges.forEach(e=>{nodes.add(e.from);nodes.add(e.to);}); return {edges, nodes:[...nodes]}; }
function speciesBySlug(slug){ return SPECIES.find(s=>s.slug===slug); }
function gameSet(){ if(!GENS||state.game==='latest') return null; return state.game==='za'?GENS.za : state.game==='champions'?GENS.champions : GENS.gens[state.game]; }
function inGame(slug){ const g=gameSet(); if(!g) return true; if(!g._set) g._set=new Set(g.exists); return g._set.has(slug); }
function formOf(sp){ const want=state.form[sp.id]; let pk=(want && POKE[want]) ? POKE[want] : POKE[sp.forms[0]]; if(!inGame(pk.slug)){ const alt=sp.forms.find(f=>inGame(f)); if(alt) pk=POKE[alt]; } return view(pk); }
function view(pk){ const g=gameSet(); if(!g) return pk; const ov=g.ov[pk.slug]||{}; const noAb = state.game==='za' || (state.game!=='champions' && +state.game<3); const v=Object.assign({}, pk, {stats:ov.st||pk.stats, types:ov.ty||pk.types, abilities: noAb?[]:(ov.ab||pk.abilities), gtier:ov.tier}); if(+state.game>=3 && +state.game<5 && !ov.ab) v.abilities=pk.abilities.filter(x=>!x[1]); return v; }
function tierOf(slug){ return GENS && GENS.tiers[slug] || null; }
function tierChips(pk){ const t=tierOf(pk.slug); if(!t) return ''; if(state.game==='champions') return pk.gtier?`<span class="tier">Champions ${pk.gtier}</span>`:''; const parts=[]; if(t.s&&t.s!=='Illegal') parts.push('<span class="tier" title="Smogon singles tier (Gen 9)">'+t.s+'</span>'); if(t.d&&t.d!=='Illegal') parts.push('<span class="tier d" title="Smogon doubles tier">'+t.d+'</span>'); if(t.n&&t.n!=='Illegal'&&t.n!==t.s) parts.push('<span class="tier n" title="National Dex tier">NatDex '+t.n+'</span>'); return parts.join(''); }
function statHistory(sp){ if(!GENS) return ''; const base=POKE[formOf(sp).slug]; const rows=[]; let prev=null; for(let g=1; g<=8; g++){ const G=GENS.gens[g]; if(!G._set) G._set=new Set(G.exists); if(!G._set.has(base.slug)) continue; const o=G.ov[base.slug]||{}; const st=o.st||base.stats, ty=o.ty||base.types; const key=st.join()+'|'+ty.join(); if(key!==prev){ rows.push(`<tr><td>Gen ${g}</td><td>${st.join(' / ')}</td><td>${ty.map(typeChip).join(' ')}</td></tr>`); prev=key; } } const cur=base.stats.join()+'|'+base.types.join(); if(cur!==prev) rows.push(`<tr><td>Gen 9</td><td>${base.stats.join(' / ')}</td><td>${base.types.map(typeChip).join(' ')}</td></tr>`); return rows.length>1 ? `<h4>Changes over the generations</h4><div class="tblwrap"><table class="mv"><thead><tr><th>From</th><th>HP / Atk / Def / SpA / SpD / Spe</th><th>Types</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>` : '<div class="gmeta">Stats and types unchanged since it was introduced.</div>'; }
function formLabel(pk, sp){ return pk.default ? sp.name : (pk.form.includes(sp.name) ? pk.form : (/^Mega|^Primal|^Gigantamax/.test(pk.form) ? pk.form.replace(/\s*$/,'')+' '+sp.name : sp.name + ' (' + pk.form + ')')); }
function abilityBtn(ab, hidden){ const a=ABIL[ab]||{name:title(ab)}; return `<button class="abl" data-ab="${ab}">${a.name}</button>${hidden?' <small class="muted">(hidden)</small>':''}`; }
function moveRow(mv, lv){ const m=MOVES[mv]; if(!m) return ''; return `<tr><td>${lv!=null?(lv||'—'):''}</td><td><button class="mvn" data-mv="${mv}" style="--c:${COL[T(m.type)]}">${m.name}</button></td><td>${typeChip(m.type)}</td><td><span class="cls ${m.cls}">${T(m.cls)}</span></td><td>${m.power||'—'}</td><td>${m.acc||'—'}</td><td>${m.pp||'—'}</td></tr>`; }

// ---------- filters UI
function buildFilters(){
  $('#gens').innerHTML = Object.entries(GENNAME).map(([g,n])=>`<button class="chip" data-gen="${g}" aria-pressed="false">${g} · ${n}</button>`).join('');
  $('#types').innerHTML = TYPES.map(t=>`<button class="chip t${DARK.has(t)?' dark':''}" data-type="${t}" aria-pressed="false" style="--c:${COL[t]};border-color:${COL[t]};background:${COL[t]}33">${t}</button>`).join('');
  const abs = Object.entries(ABIL).sort((a,b)=>a[1].name.localeCompare(b[1].name));
  $('#ability').innerHTML = '<option value="">any ability</option>' + abs.map(([k,a])=>`<option value="${k}">${a.name}</option>`).join('');
  const eggs=[...new Set(SPECIES.flatMap(s=>s.eggs))].sort();
  $('#egg').innerHTML = '<option value="">any egg group</option>' + eggs.map(e=>`<option value="${e}">${title(e)}</option>`).join('');
  $('#gens').addEventListener('click',e=>{ const b=e.target.closest('[data-gen]'); if(!b) return; const g=+b.dataset.gen; state.gens.has(g)?state.gens.delete(g):state.gens.add(g); b.setAttribute('aria-pressed',state.gens.has(g)); refresh(); });
  $('#types').addEventListener('click',e=>{ const b=e.target.closest('[data-type]'); if(!b) return; const t=b.dataset.type; if(state.types.has(t)) state.types.delete(t); else { if(state.types.size>=2 && state.tmode==='all') state.types.clear(); state.types.add(t); } $('#types').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',state.types.has(c.dataset.type))); refresh(); });
  $('#tmode').onchange=e=>{ state.tmode=e.target.value; refresh(); };
  $('#ability').onchange=e=>{ state.ability=e.target.value; refresh(); };
  $('#egg').onchange=e=>{ state.egg=e.target.value; refresh(); };
  $('#special').onchange=e=>{ state.special=e.target.value; refresh(); };
  $('#game').innerHTML=Object.entries(GAMES).map(([k,v])=>`<option value="${k}">${v}</option>`).join(''); $('#game').onchange=e=>{ state.game=e.target.value; refresh(); if(!$('#detail').hidden){ const s=curSpecies(); if(s) renderDetail(s); } };
  if(GENS){ $('#tier').innerHTML='<option value="">any tier</option>'+GENS.tierNames.filter(t=>t!=='Illegal').map(t=>`<option>${t}</option>`).join(''); $('#tier').onchange=e=>{ state.tier=e.target.value; refresh(); }; } else { $('#tiergroup').hidden=true; }
  $('#sort').onchange=e=>{ state.sort=e.target.value; refresh(); };
  $('#dir').onclick=()=>{ state.dir*=-1; $('#dir').textContent=state.dir>0?'↑ low first':'↓ high first'; refresh(); };
  let t; $('#q').addEventListener('input',e=>{ clearTimeout(t); const has=!!e.target.value.trim(); if(!has) state.railPinned=false; $('#rail').classList.toggle('mini', has && !state.railPinned); $('#railmore').hidden=!(has && !state.railPinned); t=setTimeout(()=>{ state.q=e.target.value; refresh(); },150); });
  $('#railmore').onclick=()=>{ state.railPinned=true; $('#rail').classList.remove('mini'); $('#railmore').hidden=true; };
  document.querySelectorAll('#mins input').forEach((inp,i)=>inp.addEventListener('input',()=>{ state.mins[i]=+inp.value||0; refresh(); }));
  $('#reset').onclick=()=>{ state.railPinned=false; $('#rail').classList.remove('mini'); $('#railmore').hidden=true; state.game='latest'; state.tier=''; $('#game').value='latest'; $('#tier').value=''; state.q=''; state.gens.clear(); state.types.clear(); state.tmode='any'; state.ability=''; state.egg=''; state.special=''; state.mins=[0,0,0,0,0,0,0]; state.sort='id'; state.dir=1; $('#q').value=''; $('#tmode').value='any'; $('#ability').value=''; $('#egg').value=''; $('#special').value=''; $('#sort').value='id'; $('#dir').textContent='↑ low first'; document.querySelectorAll('#mins input').forEach(i=>i.value=''); document.querySelectorAll('#gens .chip,#types .chip').forEach(c=>c.setAttribute('aria-pressed','false')); refresh(); };
  $('#ftoggle').onclick=()=>{ const r=$('#rail'); const open=r.classList.toggle('open'); $('#ftoggle').setAttribute('aria-expanded',open); };
  $('#more').onclick=()=>{ state.limit+=60; renderList(); };
  if('IntersectionObserver' in window){ const mo=new IntersectionObserver(es=>{ if(es.some(x=>x.isIntersecting) && !$('#more').hidden) { state.limit+=60; renderList(); } },{rootMargin:'600px 0px'}); mo.observe($('#more')); }
  $('#shiny').onchange=e=>{ state.shiny=e.target.checked; renderList(); };
  document.querySelectorAll('.tab[data-tab]').forEach(b=>b.onclick=()=>{ state.tab=b.dataset.tab; go('#'+state.tab); });
  $('#grid').addEventListener('click',onCardClick);
  $('#feat').addEventListener('click',e=>{ const b=e.target.closest('[data-mv],[data-ab]'); if(!b) return; if(b.dataset.mv) showMove(b.dataset.mv); else if(b.dataset.ab) showAbility(b.dataset.ab); });
  $('#feat').addEventListener('keydown',e=>{ if(e.key!=='Enter'&&e.key!==' ') return; const b=e.target.closest('.feat.link'); if(!b||e.target!==b) return; e.preventDefault(); b.click(); });
  $('#also').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.mv) showMove(b.dataset.mv); else if(b.dataset.ab) showAbility(b.dataset.ab); else if(b.dataset.item) showItem(b.dataset.item); else if(b.dataset.more||b.dataset.toggle){ state.alsoFull=!state.alsoFull; also(); } else if(b.dataset.close){ $('#also').hidden=true; } });
  $('#iq').addEventListener('input',e=>{ state.iq=e.target.value; renderItems(); });
  $('#evq').addEventListener('input',e=>{ state.evq=e.target.value; renderEV(); });
  $('#evstat').innerHTML=STAT.map((s,i)=>`<button class="chip" data-evs="${i}" aria-pressed="false" style="--c:${SC[i]};border-color:${SC[i]};background:${SC[i]}33">${s}</button>`).join('');
  $('#evstat').addEventListener('click',e=>{ const b=e.target.closest('[data-evs]'); if(!b) return; const i=+b.dataset.evs; state.evstat.has(i)?state.evstat.delete(i):state.evstat.add(i); b.setAttribute('aria-pressed',state.evstat.has(i)); renderEV(); });
  $('#evamt').addEventListener('click',e=>{ const b=e.target.closest('[data-amt]'); if(!b) return; state.evamt=b.dataset.amt; $('#evamt').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===b)); renderEV(); }); $('#evdir').addEventListener('click',e=>{ const b=e.target.closest('[data-dir]'); if(!b) return; state.evdir=b.dataset.dir; $('#evdir').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===b)); renderEV(); }); $('#evpure').onchange=e=>{ state.evpure=e.target.checked; renderEV(); };
  $('#evgame').onchange=e=>{ state.game=e.target.value; $('#game').value=state.game; renderEV(); };
  $('#ev').addEventListener('click',e=>{ const b=e.target.closest('[data-go]'); if(b) go('#p/'+b.dataset.go); });
  bindMap();
  $('#items').addEventListener('click',e=>{ const b=e.target.closest('button[data-item]'); if(b) showItem(b.dataset.item); });
  $('#icats').addEventListener('click',e=>{ const c=e.target.closest('button[data-icat]'); if(c){ state.icat=c.dataset.icat; renderItems(); } });
  $('#pop').addEventListener('click',onPopClick);
  $('#detail').addEventListener('click',onDetailClick);
  $('#detail').addEventListener('input',e=>{ const sp=curSpecies(); if(sp){ const pk=formOf(sp); ccInput($('#dbody'),e,()=>ccRows(dexGen(),sp.catch,pk.types,pk.stats)); } });
  $('#popclose').onclick=()=>{ $('#pop').hidden=true; if($('#detail').hidden) $('#shade').hidden=true; };
  $('#dclose').onclick=closeDetail;
  $('#shade').onclick=()=>{ if(!$('#pop').hidden){ $('#pop').hidden=true; if($('#detail').hidden) $('#shade').hidden=true; return; } if(!$('#detail').hidden) closeDetail(); else $('#shade').hidden=true; };
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ if(!$('#pop').hidden){ $('#pop').hidden=true; if($('#detail').hidden) $('#shade').hidden=true; return; } if(!$('#detail').hidden) closeDetail(); else $('#shade').hidden=true; } });
  // moves tab
  $('#mq').addEventListener('input',e=>{ state.mq=e.target.value; renderMoves(); });
  $('#mreset').onclick=()=>{ Object.assign(state,{mq:'',mtype:'',mcls:'',msort:'name',mpow:0,mgen:'',mprio:''}); $('#mq').value=''; $('#mtype').value=''; $('#mcls').value=''; $('#msort').value='name'; $('#mpow').value=''; $('#mgen').value=''; $('#mprio').value=''; renderMoves(); };
  $('#areset').onclick=()=>{ Object.assign(state,{aq:'',agen:'',asort:'name'}); $('#aq').value=''; $('#agen').value=''; $('#asort').value='name'; renderAbilities(); };
  $('#ireset').onclick=()=>{ Object.assign(state,{iq:'',icat:'',isort:'name'}); $('#iq').value=''; $('#isort').value='name'; renderItems(); };
  $('#evreset').onclick=()=>{ Object.assign(state,{evq:'',evamt:'',evdir:'desc',evpure:false,evtype:''}); state.evstat.clear(); $('#evq').value=''; $('#evtype').value=''; $('#evpure').checked=false; $('#evstat').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed','false')); $('#evamt').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c.dataset.amt==='')); $('#evdir').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c.dataset.dir==='desc')); renderEV(); };
  $('#mtype').innerHTML='<option value="">any type</option>'+TYPES.map(t=>`<option>${t}</option>`).join('');
  $('#mtype').onchange=e=>{ state.mtype=e.target.value; renderMoves(); };
  $('#mcls').onchange=e=>{ state.mcls=e.target.value; renderMoves(); };
  $('#msort').onchange=e=>{ state.msort=e.target.value; renderMoves(); };
  $('#mpow').oninput=e=>{ state.mpow=+e.target.value||0; renderMoves(); }; $('#mgen').onchange=e=>{ state.mgen=e.target.value; renderMoves(); }; $('#mprio').onchange=e=>{ state.mprio=e.target.value; renderMoves(); };
  $('#agen').onchange=e=>{ state.agen=e.target.value; renderAbilities(); }; $('#asort').onchange=e=>{ state.asort=e.target.value; renderAbilities(); };
  $('#isort').onchange=e=>{ state.isort=e.target.value; renderItems(); };
  $('#evtype').innerHTML='<option value="">any type</option>'+TYPES.map(x=>`<option>${x}</option>`).join(''); $('#evtype').onchange=e=>{ state.evtype=e.target.value; renderEV(); };
  $('#moves').addEventListener('click',e=>{ const b=e.target.closest('button[data-mv]'); if(b) showMove(b.dataset.mv); });
  $('#aq').addEventListener('input',e=>{ state.aq=e.target.value; renderAbilities(); });
  $('#abilities').addEventListener('click',e=>{ const b=e.target.closest('button[data-ab]'); if(b) showAbility(b.dataset.ab); });
  $('#chart').addEventListener('click',e=>{ const b=e.target.closest('[data-ct]'); if(b){ const el=$('#type-'+b.dataset.ct); if(el){ el.scrollIntoView({behavior:'smooth',block:'center'}); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } } });
  window.addEventListener('hashchange',route); window.addEventListener('popstate',route);
}
function go(h){ history.pushState(null,'',h); route(); }
function route(){ const h=location.hash.replace('#',''); if(h.startsWith('p/')){ state.tab='dex'; openDetail(h.slice(2)); } else { if(!$('#detail').hidden){ $('#detail').hidden=true; $('#shade').hidden=true; document.body.classList.remove('noscroll'); } if(['dex','moves','abilities','items','chart','ev','team','map'].includes(h)) state.tab=h; } document.querySelectorAll('.tab[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===state.tab)); document.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==state.tab); if(state.tab==='dex') refresh(); if(state.tab==='moves') renderMoves(); if(state.tab==='abilities') renderAbilities(); if(state.tab==='chart') renderChart(); if(state.tab==='items') renderItems(); if(state.tab==='ev') renderEV(); if(state.tab==='map') renderMap(); if(typeof teamPanel==='function') teamPanel(); }

// ---------- fuzzy matching (only used when an exact search finds nothing)
function lev(a,b){ const m=a.length,n=b.length; if(!m) return n; if(!n) return m; let prev=Array.from({length:n+1},(_,i)=>i); for(let i=1;i<=m;i++){ const cur=[i]; for(let j=1;j<=n;j++){ const c=a[i-1]===b[j-1]?0:1; let v=Math.min(prev[j]+1, cur[j-1]+1, prev[j-1]+c); if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) v=Math.min(v, prev[j-1]+1); cur.push(v);} prev=cur; } return prev[n]; }
function fuzzyDist(q, name){ const n=name.toLowerCase().replace(/[^a-z0-9]/g,''); const qq=q.replace(/[^a-z0-9]/g,''); if(!qq) return 99; const d1=lev(qq, n.slice(0, qq.length)); const d2=lev(qq, n); const d=Math.min(d1,d2); return d; }
function fuzzyOk(q, name){ const qq=q.replace(/[^a-z0-9]/g,''); const tol = qq.length<=3?0 : qq.length<=5?1 : 2; return fuzzyDist(q,name)<=tol; }
let FUZZY=false;
// ---------- list
function matches(sp, fz){
  const pk=formOf(sp); const q=state.q.trim().toLowerCase();
  if(q){ const num=/^#?(\d+)$/.exec(q); if(num){ if(sp.id!==+num[1]) return false; }
    else { const hay=[sp.name, sp.genus, ...sp.forms.map(f=>POKE[f]?POKE[f].form:''), ...pk.abilities.map(([a])=>(ABIL[a]||{}).name||a), ...pk.types.map(T)].join(' ').toLowerCase(); if(!hay.includes(q)){ if(!fz) return false; if(!fuzzyOk(q, sp.name) && !sp.forms.some(f=>POKE[f]&&POKE[f].form&&fuzzyOk(q, POKE[f].form))) return false; } } }
  if(state.gens.size && !state.gens.has(sp.gen)) return false;
  if(gameSet() && !sp.forms.some(f=>inGame(f))) return false;
  if(state.tier){ const t=tierOf(pk.slug); if(!t || t.s!==state.tier) return false; }
  if(state.types.size){ const ts=new Set(pk.types.map(T)); if(state.tmode==='all'){ for(const t of state.types) if(!ts.has(t)) return false; } else if(state.tmode==='only'){ if(ts.size!==state.types.size || [...state.types].some(t=>!ts.has(t))) return false; } else if(![...state.types].some(t=>ts.has(t))) return false; }
  if(state.ability && !pk.abilities.some(([a])=>a===state.ability)) return false;
  if(state.egg && !sp.eggs.includes(state.egg)) return false;
  if(state.special==='legendary' && !sp.legendary) return false; if(state.special==='mythical' && !sp.mythical) return false; if(state.special==='regular' && (sp.legendary||sp.mythical)) return false; if(state.special==='final' && chainOf(sp).edges.some(e=>e.from===sp.slug)) return false; if(state.special==='base' && chainOf(sp).edges.some(e=>e.to===sp.slug)) return false;
  for(let i=0;i<6;i++) if(pk.stats[i]<state.mins[i]) return false; if(pk.stats.reduce((a,b)=>a+b,0)<state.mins[6]) return false;
  return true;
}
function sortKey(sp){ const pk=formOf(sp); switch(state.sort){ case 'name': return sp.name; case 'total': return pk.stats.reduce((a,b)=>a+b,0); case 'hp': return pk.stats[0]; case 'atk': return pk.stats[1]; case 'def': return pk.stats[2]; case 'spa': return pk.stats[3]; case 'spd': return pk.stats[4]; case 'spe': return pk.stats[5]; case 'height': return pk.height; case 'weight': return pk.weight; default: return sp.id; } }
let SHOWN=[];
function refresh(){ if(!DATA) return; FUZZY=false; SHOWN=SPECIES.filter(sp=>matches(sp,false)); const qf=state.q.trim().toLowerCase(); if(!SHOWN.length && qf.length>=3 && !/^#?\d+$/.test(qf)){ SHOWN=SPECIES.filter(sp=>matches(sp,true)); if(SHOWN.length){ FUZZY=true; SHOWN.sort((a,b)=>fuzzyDist(qf,a.name)-fuzzyDist(qf,b.name)||a.id-b.id); } } const d=state.dir; if(!FUZZY) SHOWN.sort((a,b)=>{ const x=sortKey(a), y=sortKey(b); return (typeof x==='string' ? x.localeCompare(y) : x-y)*d || a.id-b.id; }); state.limit=60; const n=[state.q, state.gens.size, state.types.size, state.ability, state.egg, state.special, state.mins.some(Boolean)].filter(Boolean).length; $('#fcount').textContent=n?n+' active':''; renderList(); }
function card(sp){ const pk=formOf(sp); const c=COL[T(pk.types[0])]; const forms=sp.forms.length>1?`<select class="fsel" data-sp="${sp.id}">${sp.forms.map(f=>`<option value="${f}"${f===pk.slug?' selected':''}>${POKE[f].default?sp.name:POKE[f].form}</option>`).join('')}</select>`:'';
  const gb = state.game!=='latest' ? `<span class="gbadge">${state.game==='za'?'Z-A':state.game==='champions'?'Champions':'Gen '+state.game+' data'}</span>` : '';
  return `<article class="card" style="--c:${c}" data-sp="${sp.id}"><div class="chead"><span class="num">#${String(sp.id).padStart(4,'0')}</span>${forms}${gb}<span class="gen">Gen ${sp.gen}</span></div>
    <div class="sprite"><img loading="lazy" src="${img(pk.slug, state.shiny && pk.shiny)}" alt="${esc(sp.name)}" width="96" height="96"></div>
    <div class="row"><h3>${esc(formLabel(pk,sp))}</h3><div class="types">${pk.types.map(typeChip).join('')}</div></div>
    <div class="gmeta">${esc(sp.genus)}${sp.legendary?' · Legendary':''}${sp.mythical?' · Mythical':''}</div>
    <div class="gmeta">${pk.abilities.length?'Abilities: '+pk.abilities.map(([a,h])=>(ABIL[a]||{name:title(a)}).name+(h?' (hidden)':'')).join(', '):'No abilities in this game'}</div><div class="tiers">${tierChips(pk)}</div>
    ${statBars(pk.stats)}<div class="row" style="gap:6px"><button class="btn open" data-open="${sp.slug}">Details</button><button class="btn open addbtn" data-add="${pk.slug}">+ My team</button></div></article>`; }
function also(){ const q=state.q.trim().toLowerCase(); const box=$('#also'); if(!q || q.length<2 || /^#?\d+$/.test(q)){ box.hidden=true; box.innerHTML=''; return; }
  const rank=(name)=>{ const n=name.toLowerCase(); if(n===q) return 0; if(n.startsWith(q)) return 1; if(n.includes(q)) return 2; return (q.length>=4 && fuzzyOk(q,name)) ? 3+fuzzyDist(q,name) : 9; };
  const mv=Object.entries(MOVES).map(([k,m])=>[rank(m.name),k,m]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||a[2].name.localeCompare(b[2].name)).slice(0,12);
  const ab=Object.entries(ABIL).map(([k,m])=>[rank(m.name),k,m]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||a[2].name.localeCompare(b[2].name)).slice(0,12);
  const it=Object.entries(ITEMS).map(([k,m])=>[rank(k),k,m]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1])).slice(0,12);
  if(!mv.length && !ab.length && !it.length){ box.hidden=true; box.innerHTML=''; return; }
  const grp=(lab,arr,render)=>arr.length?`<div class="aline"><span class="lab">${lab}</span>${arr.slice(0,4).map(render).join('')}${arr.length>4?`<button class="hit more" data-more="${lab}">+${arr.length-4} more</button>`:''}</div>`:'';
  const full=(lab,arr,render)=>arr.length?`<div class="aline"><span class="lab">${lab}</span>${arr.map(render).join('')}</div>`:'';
  const rM=([,k,m])=>`<button class="hit" data-mv="${k}" style="--c:${COL[T(m.type)]}">${m.name}<small>${T(m.type)} · ${m.power||'—'}</small></button>`;
  const rA=([,k,m])=>`<button class="hit" data-ab="${k}" style="--c:#6a3fa0">${m.name}</button>`;
  const rI=([,k,m])=>`<button class="hit" data-item="${esc(k)}" style="--c:#8a6d3b">${m.icon?`<img src="${m.icon}" alt="">`:''}${esc(k)}<small>${m.cat}</small></button>`;
  const f=state.alsoFull; box.hidden=false; box.classList.toggle('full',!!f);
  box.innerHTML = `<div class="ahead"><span class="lab">Also found</span><button class="hit more" data-toggle="1">${f?'less':'show all'}</button><button class="hit more" data-close="1" aria-label="Hide">✕</button></div>` + (f?full('Moves',mv,rM)+full('Abilities',ab,rA)+full('Items',it,rI):grp('Moves',mv,rM)+grp('Abilities',ab,rA)+grp('Items',it,rI)); }
function featured(){ const q=state.q.trim().toLowerCase(); const box=$('#feat'); if(!q||q.length<3||/^#?\d+$/.test(q)){ box.hidden=true; box.innerHTML=''; return; }
  const norm=s=>s.toLowerCase(); const cands=[];
  for(const [k,m] of Object.entries(MOVES)){ const n=norm(m.name); cands.push([n===q?0:n.startsWith(q)?1:9,'move',k,m]); }
  for(const [k,m] of Object.entries(ABIL)){ const n=norm(m.name); cands.push([n===q?0:n.startsWith(q)?1:9,'ability',k,m]); }
  for(const [k,m] of Object.entries(ITEMS)){ const n=norm(k); cands.push([n===q?0:n.startsWith(q)?1:9,'item',k,m]); }
  let best=cands.filter(c=>c[0]<9).sort((x,y)=>x[0]-y[0])[0];
  if(!best && (FUZZY||!SHOWN.length)){ const f=cands.map(c=>[fuzzyDist(q,c[1]==='item'?c[2]:c[3].name),c]).filter(x=>x[0]<=(q.length<=5?1:2)).sort((x,y)=>x[0]-y[0])[0]; if(f) best=f[1]; }
  const exactPokemon = !FUZZY && SHOWN.some(sp=>norm(sp.name)===q || norm(sp.name).startsWith(q));
  const pokemonFound = !FUZZY && SHOWN.length>0;
  if(!best || (best[0]>0 && (exactPokemon || pokemonFound || q.length<5))){ box.hidden=true; box.innerHTML=''; return; }
  const [,kind,k,m]=best; let html='';
  if(kind==='move') html=`<div class="feat link" role="button" tabindex="0" data-mv="${k}" title="Open ${m.name}" style="--c:${COL[T(m.type)]}"><div class="fk">Move <small>· click for the full view</small></div><div class="fh"><b>${m.name}</b>${typeChip(m.type)}<span class="cls ${m.cls}">${T(m.cls)}</span>${spreadChip(m)}</div>${moveStats(m)}<p>${esc(m.effect)}</p><button class="btn primary" data-mv="${k}">Pokémon that learn it</button></div>`;
  else if(kind==='ability') html=`<div class="feat link" role="button" tabindex="0" data-ab="${k}" title="Open ${m.name}" style="--c:#6a3fa0"><div class="fk">Ability <small>· click for the full view</small></div><div class="fh"><b>${m.name}</b><span class="gmeta">Gen ${m.gen}</span></div><p>${esc(m.effect)}</p><button class="btn primary" data-ab="${k}">Pokémon with this ability</button></div>`;
  else html=`<div class="feat" style="--c:#8a6d3b"><div class="fk">Item · ${m.cat}</div><div class="fh">${m.icon?`<img src="${m.icon}" alt="">`:''}<b>${esc(k)}</b></div><p>${esc(m.desc)}${m.move?` Teaches <b>${esc(m.move)}</b>.`:''}</p></div>`;
  box.innerHTML=html; box.hidden=false; }
function renderList(){ featured(); also(); const list=SHOWN.slice(0,state.limit); $('#grid').innerHTML=list.map(card).join(''); $('#count').textContent = FUZZY ? `No exact match for “${state.q.trim()}” — showing ${SHOWN.length} close match${SHOWN.length===1?'':'es'}` : `${SHOWN.length} of ${SPECIES.length} Pokémon`; $('#more').hidden=SHOWN.length<=state.limit; }
function onCardClick(e){ const f=e.target.closest('select.fsel'); if(f){ f.onchange=()=>{ state.form[+f.dataset.sp]=f.value; const sp=SPECIES[+f.dataset.sp-1]; const el=f.closest('.card'); const tmp=document.createElement('div'); tmp.innerHTML=card(sp); el.replaceWith(tmp.firstElementChild); }; return; }
  if(e.target.closest('[data-add]')) return;
  const o=e.target.closest('[data-open]'); if(o){ go('#p/'+o.dataset.open); return; }
  const ab=e.target.closest('button[data-ab]'); if(ab){ showAbility(ab.dataset.ab); return; } const art=e.target.closest('.card'); if(art && !e.target.closest('select')) go('#p/'+SPECIES[+art.dataset.sp-1].slug); }

// ---------- detail
let dmoves='level';
function openDetail(slug){ const sp=speciesBySlug(slug) || SPECIES.find(s=>s.forms.includes(slug)); if(!sp) return; if(POKE[slug] && !POKE[slug].default) state.form[sp.id]=slug; renderDetail(sp); $('#detail').hidden=false; $('#shade').hidden=false; document.body.classList.add('noscroll'); $('#detail').scrollTop=0; }
function closeDetail(){ $('#detail').hidden=true; $('#shade').hidden=true; document.body.classList.remove('noscroll'); if(location.hash.startsWith('#p/')) history.replaceState(null,'','#dex'); }
function renderDetail(sp){ const pk=formOf(sp); const c=COL[T(pk.types[0])]; const {edges,nodes}=chainOf(sp);
  const forms = sp.forms.length>1 ? `<div class="gforms">${sp.forms.map(f=>`<button data-form="${f}" data-sp="${sp.id}" aria-pressed="${f===pk.slug}">${POKE[f].default?sp.name:POKE[f].form}</button>`).join('')}</div>` : '';
  const evo = edges.length ? `<div class="evo">${nodes.map(n=>{ const s=speciesBySlug(n); const p=s?POKE[s.forms[0]]:null; const ins=edges.filter(e=>e.to===n); return `<div class="enode${n===sp.slug?' cur':''}"><button data-go="${n}"><img loading="lazy" src="${img(n)}" alt="" width="64" height="64"><span>${s?s.name:title(n)}</span></button>${ins.length?`<small>${ins.map(e=>`${speciesBySlug(e.from)?speciesBySlug(e.from).name:title(e.from)} → ${esc(e.how)}`).join('<br>')}</small>`:''}</div>`; }).join('')}</div>` : '<div class="gmeta">Does not evolve.</div>';
  const L=pk.learn||POKE[sp.forms[0]].learn; const tabs=L?['level','tm','egg','tutor'].filter(k=>L[k].length):[]; if(!tabs.includes(dmoves)) dmoves=tabs[0]||'level';
  const mv = L ? `<div class="mtabs">${tabs.map(k=>`<button data-mt="${k}" aria-pressed="${k===dmoves}">${{level:'Level up',tm:'TM / TR',egg:'Egg',tutor:'Tutor'}[k]} (${L[k].length})</button>`).join('')}</div><div class="gmeta">${L[dmoves+'_src']?`${{egg:'Egg',tutor:'Tutor'}[dmoves]} moves from ${VGNAME[L[dmoves+'_src']]||title(L[dmoves+'_src'])}: ${VGNAME[L.src]||title(L.src)} has no ${dmoves==='egg'?'breeding':'move tutors'}.`:`From ${VGNAME[L.src]||title(L.src)}.`}</div><div class="tblwrap"><table class="mv"><thead><tr><th>${dmoves==='level'?'Lv':''}</th><th>Move</th><th>Type</th><th>Cat.</th><th>Pow</th><th>Acc</th><th>PP</th></tr></thead><tbody>${dmoves==='level'?L.level.map(([l,m])=>moveRow(m,l)).join(''):L[dmoves].map(m=>moveRow(m,null)).join('')}</tbody></table></div>` : '<div class="gmeta">No move data.</div>';
  const gender = sp.gender<0?'Genderless':`${(8-sp.gender)/8*100}% ♂ / ${sp.gender/8*100}% ♀`;
  $('#dbody').innerHTML = `<div class="dhead" style="border-top:6px solid ${c}"><div class="dsprite"><img src="${img(pk.slug, state.shiny && pk.shiny)}" alt="" width="96" height="96"><label class="shinyl"><input type="checkbox" id="dshiny" ${state.shiny?'checked':''}> shiny</label></div>
    <div><div class="eyebrow">#${String(sp.id).padStart(4,'0')} · Gen ${sp.gen} (${GENNAME[sp.gen]}) · ${esc(sp.genus)}${sp.legendary?' · Legendary':''}${sp.mythical?' · Mythical':''}</div><h2>${esc(formLabel(pk,sp))}</h2><div class="types">${pk.types.map(typeChip).join('')}</div><div class="tiers">${tierChips(pk)}</div>${state.game!=='latest'?`<div class="gnote">Showing ${GAMES[state.game]} data</div>`:''}${forms}
    <p class="flavor">${esc(sp.flavor)}</p><button class="btn primary addbtn" data-add="${pk.slug}">+ Add to my team</button></div></div>
    <div class="dgrid"><section><h4>Base stats</h4>${statBars(pk.stats)}<div class="gmeta">EV yield: ${pk.ev.map((v,i)=>v?`${v} ${STAT[i]}`:'').filter(Boolean).join(', ')||'—'} · Base exp ${pk.exp||'—'}</div></section>
    <section><h4>Abilities</h4>${pk.abilities.length?`<ul class="ablist">${pk.abilities.map(([a,h])=>`<li>${abilityBtn(a,h)}<div class="gmeta">${esc((ABIL[a]||{}).effect||'')}</div></li>`).join('')}</ul>`:'<div class="gmeta">This game has no abilities.</div>'}
      <h4>Details</h4><div class="kv"><span>Height</span><b>${(pk.height/10).toFixed(1)} m</b><span>Weight</span><b>${(pk.weight/10).toFixed(1)} kg</b><span>Gender</span><b>${gender}</b><span>Egg groups</span><b>${sp.eggs.map(title).join(', ')||'—'}</b><span>Catch rate</span><b>${sp.catch}</b><span>Base friendship</span><b>${sp.happy??'—'}</b><span>Growth</span><b>${title(sp.growth||'')}</b><span>Hatch</span><b>${sp.hatch!=null?sp.hatch*256+' steps':'—'}</b></div></section>
    ${ccForm(dexGen(),sp.catch,pk.types,pk.stats)}<section><h4>Type matchups</h4>${strip('Damage taken', weaknesses(pk.types))}${strip('Its attacks vs', strengths(pk.types))}<div class="gmeta">Same-type attacks against each defending type.</div></section>
    <section><h4>Evolution</h4>${evo}</section><section>${statHistory(sp)}</section></div>
    <section><h4>Moves</h4>${mv}</section>
    <div class="dgrid"><section><h4>Pokédex entries</h4><div id="dentries" class="gmeta">Loading…</div></section><section><h4>Where to find it</h4><div id="dlocs" class="gmeta">Loading…</div></section></div>`;
  loadExtra().then(()=>{ if(curSpecies()===sp && formOf(sp).slug===pk.slug) fillExtra(sp,pk); });
  $('#dbody').querySelector('#dshiny').onchange=e=>{ state.shiny=e.target.checked; $('#shiny').checked=state.shiny; renderDetail(sp); renderList(); };
}
function onDetailClick(e){ const f=e.target.closest('button[data-form]'); if(f){ state.form[+f.dataset.sp]=f.dataset.form; renderDetail(SPECIES[+f.dataset.sp-1]); renderList(); return; }
  const g=e.target.closest('button[data-go]'); if(g){ go('#p/'+g.dataset.go); return; }
  const mt=e.target.closest('button[data-mt]'); if(mt){ dmoves=mt.dataset.mt; const art=$('#dbody'); const sp=SPECIES.find(s=>s.forms.includes(art.dataset.slug)); renderDetail(curSpecies()); return; }
  const mv=e.target.closest('button[data-mv]'); if(mv){ showMove(mv.dataset.mv); return; }
  const ab=e.target.closest('button[data-ab]'); if(ab){ showAbility(ab.dataset.ab); return; } }
function curSpecies(){ const h=location.hash; if(h.startsWith('#p/')){ const slug=h.slice(3); return speciesBySlug(slug)||SPECIES.find(s=>s.forms.includes(slug)); } return null; }

// ---------- popups
function popup(eyebrow, name, kind, body, users){ $('#popeye').textContent=eyebrow; $('#popn').textContent=name; $('#popk').textContent=kind||''; $('#popd').innerHTML=body; $('#popu').innerHTML=users||''; $('#popwho').hidden=!users; $('#pop').hidden=false; $('#shade').hidden=false; $('#pop').scrollTop=0; }
function showAbility(ab){ const a=ABIL[ab]; if(!a) return; const users=[...(ABIL_USERS[ab]||[])].map(f=>{ const pk=POKE[f]; const sp=SPECIES[pk.species-1]; return [sp, pk]; }).sort((x,y)=>x[0].id-y[0].id);
  $('#pop').style.setProperty('--hd', '#6a3fa0'); popup('Ability', a.name, 'Gen '+a.gen, esc(a.effect), users.length?`${users.map(([sp,pk])=>`<button class="ulink" data-go="${pk.slug}"><img loading="lazy" src="${img(pk.slug)}" alt="" width="40" height="40">${esc(formLabel(pk,sp))}${pk.abilities.find(x=>x[0]===ab)[1]?'<small>hidden</small>':''}</button>`).join('')}</div>`:''); }
function showMove(mv){ const m=MOVES[mv]; if(!m) return; const u=(moveUsers()[mv]||[]); const seen=new Set(); const users=u.filter(([s])=>{ if(seen.has(s)) return false; seen.add(s); return POKE[s]; }).map(([s,how])=>[SPECIES[POKE[s].species-1],POKE[s],how]).sort((x,y)=>x[0].id-y[0].id);
  $('#pop').style.setProperty('--hd', COL[T(m.type)]||'#6a3fa0'); popup('Move', m.name, `${T(m.type)} · ${T(m.cls)}`, `${moveStats(m)}<p>${esc(m.effect)}${SPREAD.has(m.target)?' In double battles it hits '+(m.target==='all-opponents'?'both opposing Pokémon':m.target==='all-pokemon'?'every Pokémon on the field':'every other Pokémon')+'.':''}</p>`, users.length?`${users.slice(0,400).map(([sp,pk,how])=>`<button class="ulink" data-go="${pk.slug}"><img loading="lazy" src="${img(pk.slug)}" alt="" width="40" height="40">${esc(formLabel(pk,sp))}<small>${how}</small></button>`).join('')}${users.length>400?`<div class="gmeta">and ${users.length-400} more</div>`:''}`:''); }
function onPopClick(e){ const g=e.target.closest('button[data-go]'); if(g){ $('#pop').hidden=true; go('#p/'+g.dataset.go); openDetail(g.dataset.go); } }

function showItem(n){ const it=ITEMS[n]; if(!it) return; $('#pop').style.setProperty('--hd','#8a6d3b'); popup('Item', n, it.sub&&it.sub!==it.cat?`${it.cat} · ${it.sub}`:it.cat, `${it.icon?`<img src="${it.icon}" alt="" class="popicon">`:''}<span>${esc(it.desc||'No description.')}</span>${it.move?` Teaches <b>${esc(it.move)}</b>.`:''}${it.cost?` <small style="color:var(--muted)">Shop price ${it.cost.toLocaleString()}.</small>`:''}`, ''); }
const ICAT_ORDER=['Items','Medicine','Poké Balls','TMs & HMs','Berries','Battle items','Key items','Mail','Held items','Mega stones','Z-Crystals','Tera shards'];
function renderItems(){ const q=(state.iq||'').trim().toLowerCase(); const cats=[...new Set(Object.values(ITEMS).map(i=>i.cat))].sort((a,b)=>(ICAT_ORDER.indexOf(a)+1||99)-(ICAT_ORDER.indexOf(b)+1||99));
  const rows=Object.entries(ITEMS).filter(([n,i])=>(!state.icat||i.cat===state.icat)&&(!q||n.toLowerCase().includes(q)||(i.desc||'').toLowerCase().includes(q)||(i.sub||'').toLowerCase().includes(q)||(i.move||'').toLowerCase().includes(q))).sort((a,b)=>state.isort==='name'?a[0].localeCompare(b[0]):cats.indexOf(a[1].cat)-cats.indexOf(b[1].cat)||a[0].localeCompare(b[0]));
  $('#icount').textContent=rows.length+' items'; $('#icats').innerHTML=`<button class="chip" data-icat="" aria-pressed="${!state.icat}">All</button>`+cats.map(c=>`<button class="chip" data-icat="${c}" aria-pressed="${state.icat===c}">${c}</button>`).join('');
  $('#items').innerHTML=`<div class="ilist">${rows.map(([n,i])=>`<button class="irow" data-item="${esc(n)}">${i.icon?`<img src="${i.icon}" alt="">`:'<span class="noicon"></span>'}<span><b>${esc(n)}</b>${i.move?` <span class="muted">${esc(i.move)}</span>`:''}<small>${esc(i.sub&&i.sub!==i.cat?i.sub:i.cat)}</small></span></button>`).join('')}</div>`; }
// ---------- EV training tab
function renderEV(){ if($('#evgame').options.length===0) $('#evgame').innerHTML=Object.entries(GAMES).map(([k,v])=>`<option value="${k}">${v}</option>`).join(''); $('#evgame').value=state.game;
  const q=state.evq.trim().toLowerCase(); const rows=[];
  for(const sp of SPECIES){ if(gameSet() && !sp.forms.some(f=>inGame(f))) continue; const pk=formOf(sp); const ev=pk.ev||[0,0,0,0,0,0]; const tot=ev.reduce((x,y)=>x+y,0); if(!tot) continue;
    if(state.evstat.size && ![...state.evstat].every(i=>ev[i]>0)) continue;
    if(state.evpure && ev.filter(Boolean).length>1) continue;
    if(state.evamt){ const m=state.evstat.size?Math.max(...[...state.evstat].map(i=>ev[i])):Math.max(...ev); if(m!==+state.evamt) continue; }
    if(q && !sp.name.toLowerCase().includes(q) && !pk.types.map(T).join(' ').toLowerCase().includes(q)) continue;
    if(state.evtype && !pk.types.map(T).includes(state.evtype)) continue;
    rows.push([sp,pk,ev,tot]); }
  const key=state.evstat.size? ([,,ev])=>-Math.max(...[...state.evstat].map(i=>ev[i])) : ([,,ev,tot])=>-Math.max(...ev);
  rows.sort((a,b)=>(state.evdir==='asc'?key(b)-key(a):key(a)-key(b))||a[0].id-b[0].id);
  $('#evcount').textContent=`${rows.length} Pokémon${state.game!=='latest'?' in '+GAMES[state.game]:''}`;
  $('#ev').innerHTML=`<div class="evlist">${rows.slice(0,400).map(([sp,pk,ev])=>`<button class="evrow" data-go="${pk.slug}"><img loading="lazy" src="${img(pk.slug)}" alt="" width="48" height="48"><span class="evn"><b>${esc(formLabel(pk,sp))}</b><small>#${String(sp.id).padStart(4,'0')} · ${pk.types.map(T).join(' / ')}</small></span><span class="evy">${ev.map((v,i)=>v?`<span class="evb" style="background:${SC[i]}">+${v} ${STAT[i]}</span>`:'').join('')}</span></button>`).join('')}</div>${rows.length>400?'<p class="gmeta">Showing the first 400; narrow the filters to see the rest.</p>':''}`; }
// ---------- moves tab
function renderMoves(){ const q=state.mq.trim().toLowerCase(); let rows=Object.entries(MOVES).filter(([k,m])=>(!q||m.name.toLowerCase().includes(q)||m.effect.toLowerCase().includes(q))&&(!state.mtype||T(m.type)===state.mtype)&&(!state.mcls||m.cls===state.mcls)&&(!state.mpow||(m.power||0)>=state.mpow)&&(!state.mgen||m.gen===+state.mgen)&&(!state.mprio||(state.mprio==='plus'?m.prio>0:m.prio<0)));
  const key={name:m=>m.name,type:m=>m.type+m.name,power:m=>-(m.power||0),acc:m=>-(m.acc||0),pp:m=>-(m.pp||0),gen:m=>m.gen}[state.msort]; rows.sort((a,b)=>{ const x=key(a[1]),y=key(b[1]); return typeof x==='string'?x.localeCompare(y):x-y; });
  $('#mcount').textContent=rows.length+' moves'; $('#moves').innerHTML=`<div class="tblwrap"><table class="mv"><thead><tr><th>Move</th><th>Type</th><th>Cat.</th><th>Pow</th><th>Acc</th><th>PP</th><th class="eff">Effect</th></tr></thead><tbody>${rows.slice(0,600).map(([k,m])=>`<tr><td><button class="mvn" data-mv="${k}" style="--c:${COL[T(m.type)]}">${m.name}</button></td><td>${typeChip(m.type)}</td><td><span class="cls ${m.cls}">${T(m.cls)}</span></td><td>${m.power||'—'}</td><td>${m.acc||'—'}</td><td>${m.pp||'—'}</td><td class="eff">${esc(m.effect)}</td></tr>`).join('')}</tbody></table></div>${rows.length>600?'<p class="gmeta">Showing the first 600; narrow the search to see the rest.</p>':''}`; }
// ---------- abilities tab
function renderAbilities(){ const q=state.aq.trim().toLowerCase(); const rows=Object.entries(ABIL).filter(([k,a])=>(!q||a.name.toLowerCase().includes(q)||a.effect.toLowerCase().includes(q))&&(!state.agen||a.gen===+state.agen)).sort((a,b)=>state.asort==='count'?((ABIL_USERS[b[0]]||new Set()).size-(ABIL_USERS[a[0]]||new Set()).size)||a[1].name.localeCompare(b[1].name):a[1].name.localeCompare(b[1].name));
  $('#acount').textContent=rows.length+' abilities'; $('#abilities').innerHTML=`<div class="alist">${rows.map(([k,a])=>`<button class="arow" data-ab="${k}"><b>${a.name}</b><span>${esc(a.effect)}</span><small>${(ABIL_USERS[k]||new Set()).size} Pokémon · Gen ${a.gen}</small></button>`).join('')}</div>`; }
// ---------- type chart
function tIcon(t, size){ return `<button class="ticon" type="button" title="${t}" data-ct="${t}" style="background-image:url(types/${t.toLowerCase()}.png);width:${size}px;height:${size}px"></button>`; }
function dual(t1,t2){ const defs=[t1,t2].filter(Boolean); if(!defs.length) return ''; const groups={4:[],2:[],0.5:[],0.25:[],0:[]}; for(const a of TYPES){ const m=effOf(a,defs); if(m!==1) groups[m].push(a); }
  const lab={4:'Takes 4×',2:'Takes 2×',0.5:'Takes ½',0.25:'Takes ¼',0:'Immune'};
  return `<div class="dualres">${[4,2,0.5,0.25,0].filter(k=>groups[k].length).map(k=>`<div class="dline"><span class="tlab">${lab[k]}</span><span class="ticons">${groups[k].map(x=>tIcon(x,28)).join('')}</span></div>`).join('')||'<span class="gmeta">No weaknesses or resistances.</span>'}</div>`; }
function renderChart(){ const t1=state.dual1||'', t2=state.dual2||'';
  const TS=[...TYPES].sort(); const ic=x=>tIcon(x,26); const badge=x=>`<span class="imm">${ic(x)}</span>`;
  const cell=(main,zero,right,lab)=>`<div class="tcell${right?' r':''}" data-l="${lab||''}">${main.map(ic).join('')}${zero.map(badge).join('')}</div>`;
  const rows=TS.map(t=>{ const weak=TS.filter(x=>effOf(x,[t])>1), res=TS.filter(x=>effOf(x,[t])===0.5), imm=TS.filter(x=>effOf(x,[t])===0), se=TS.filter(x=>effOf(t,[x])>1), nve=TS.filter(x=>effOf(t,[x])===0.5), no=TS.filter(x=>effOf(t,[x])===0);
    return `<div class="trow" id="type-${t}" style="--c:${COL[t]}">${cell(res,imm,true,'Resists ½× · 0× immune')}${cell(weak,[],true,'Weak to 2×')}<div class="tcmid"><button class="tcpill" type="button" data-ct="${t}"><span class="ticon" style="background-image:url(types/${t.toLowerCase()}.png);width:26px;height:26px"></span><b>${t}</b></button></div>${cell(se,[],false,'Super effective 2×')}${cell(nve,no,false,'Not very effective ½× · 0× no effect')}</div>`; });
  const matrix=`<details class="tmatrix"><summary>Full 18 × 18 chart (rows attack, columns defend)</summary><div class="tblwrap"><table class="tchart"><thead><tr><th class="corner">atk ↓ / def →</th>${TS.map(t=>`<th>${tIcon(t,22)}</th>`).join('')}</tr></thead><tbody>${TS.map(a=>`<tr><th>${tIcon(a,22)}</th>${TS.map(d=>{ const m=effOf(a,[d]); return `<td class="m${m===2?' g':m===0.5?' r':m===0?' z':''}">${m===1?'':mult(m)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  const opts=sel=>'<option value="">—</option>'+TS.map(x=>`<option${x===sel?' selected':''}>${x}</option>`).join('');
  $('#chart').innerHTML=`<div class="tcontrols"><div class="dualbox"><span class="lab">Check a Pokémon's typing</span><select id="dual1">${opts(t1)}</select><span class="gmeta">+</span><select id="dual2">${opts(t2)}</select>${dual(t1,t2)}</div></div>
    <div class="thead2"><span>Defending · damage it takes</span><span>Attacking · damage it deals</span></div>
    <div class="trow tags"><div class="r"><i class="tag red">Resists ½×</i> <i class="tag zero">0× = immune</i></div><div class="r"><i class="tag green">Weak to 2×</i></div><div></div><div><i class="tag green">Super effective 2×</i></div><div><i class="tag red">Not very effective ½×</i> <i class="tag zero">0× = no effect</i></div></div>
    <div class="tbody2">${rows.join('')}</div><p class="gmeta">Click a type to jump to its row.</p>${matrix}`;
  $('#dual1').onchange=e=>{ state.dual1=e.target.value; renderChart(); }; $('#dual2').onchange=e=>{ state.dual2=e.target.value; renderChart(); }; }

// ---------- mascot
(function(){ const L=document.getElementById('logo'), B=document.getElementById('bubble'); if(!L||!B) return; const lines=["NOOIT","WeeeeZeeeeeeniew","ZIMA!","jajajajaj","Feeën!!","PjiewPjiew","Yeeeee ii yee","GEPAKT!","Scheer je weg Jan","HELP","Leyak","STOP!!"]; let t; L.addEventListener('click',()=>{ L.classList.remove('spin'); void L.offsetWidth; L.classList.add('spin'); B.textContent=lines[Math.floor(Math.random()*lines.length)]; B.hidden=false; clearTimeout(t); t=setTimeout(()=>{B.hidden=true;},2600); }); })();
// ---------- Maps tab: every region map of the guides, with a game picker per area
const MAPST = { regions:null, catches:{}, region:'', game:'', loc:'', loading:false };
const GAMES_LIST = () => (self.DEX_GAMES||[]);
function slugOf(name){ const hit=SPECIES.find(sp=>sp.name===name); if(hit) return hit.slug; const f=Object.values(POKE).find(x=>x.name===name); return f?f.slug:name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,''); }
async function loadMapData(){ if(MAPST.regions) return; MAPST.loading=true; const r=await fetch('maps/regions.json'); MAPST.regions=await r.json();
  await Promise.all(GAMES_LIST().map(async g=>{ try{ const x=await fetch(g.catches); MAPST.catches[g.key]=x.ok?await x.json():{}; }catch(e){ MAPST.catches[g.key]={}; } })); MAPST.loading=false; }
function mapKeys(){ return Object.keys(MAPST.regions||{}); }
function mapTitle(k){ return MAPST.regions[k].title; }
function gamesWith(title, sec){ return GAMES_LIST().filter(g=>{ const c=MAPST.catches[g.key]||{}; return c[title] && (!sec || c[title][sec]); }); }
function dRects(M, name){ const u=M.unit||8, [ox,oy]=M.off||[0,0]; if(M.shapes && M.shapes[name]) return M.shapes[name]; const b=M.secs[name]; if(!b||(b[0]===0&&b[1]===0&&b[2]<=1&&b[3]<=1)) return []; return [[(b[0]+ox)*u,(b[1]+oy)*u,b[2]*u,b[3]*u]]; }
function bindMap(){ const panel=document.querySelector('[data-panel="map"]'); if(!panel) return;
  panel.addEventListener('click',e=>{ const r=e.target.closest('button[data-mreg]'); if(r){ MAPST.region=r.dataset.mreg; MAPST.loc=''; DZM.s=1; DZM.x=0; DZM.y=0; renderMap(); return; }
    const g=e.target.closest('button[data-mgame]'); if(g){ MAPST.game=g.dataset.mgame; renderMap(); return; }
    const l=e.target.closest('button[data-mloc]'); if(l){ MAPST.loc=l.dataset.mloc; renderMap(); $('#dmaplist').scrollIntoView({behavior:'smooth',block:'start'}); return; }
    const pk=e.target.closest('button[data-go]'); if(pk){ go('#p/'+pk.dataset.go); return; }
    if(e.target.id==='dmaploc'){ MAPST.loc=''; renderMap(); } });
  $('#dmapsvg').addEventListener('click',e=>{ if(DZM.moved) return; const t=e.target.closest('[data-loc]'); if(!t||!t.classList.contains('on')) return; MAPST.loc = MAPST.loc===t.dataset.loc ? '' : t.dataset.loc; renderMap(); });
  $('#dmapsvg').addEventListener('mouseover',e=>dHover(e.target.closest('[data-loc]'),e)); $('#dmapsvg').addEventListener('mousemove',e=>{ const g=e.target.closest('[data-loc]'); if(g) dHover(g,e); }); $('#dmapzoom').addEventListener('mouseleave',()=>dHover(null));
  $('#dmapzoom').addEventListener('wheel',e=>{ e.preventDefault(); dZoomAt(e.deltaY<0?1.25:0.8,e.clientX,e.clientY); },{passive:false});
  $('#dzin').onclick=()=>dZoomAt(1.4); $('#dzout').onclick=()=>dZoomAt(1/1.4); $('#dzfit').onclick=()=>{ DZM.s=1; DZM.x=0; DZM.y=0; dApplyZoom(); };
  const z=$('#dmapzoom'); let sx=0,sy=0,ox=0,oy=0,down=false; z.addEventListener('pointerdown',e=>{ if(DZM.s<=1.01||e.button) return; down=true; DZM.moved=false; sx=e.clientX; sy=e.clientY; ox=DZM.x; oy=DZM.y; z.classList.add('drag'); z.setPointerCapture(e.pointerId); });
  z.addEventListener('pointermove',e=>{ if(!down) return; const dx=e.clientX-sx, dy=e.clientY-sy; if(Math.abs(dx)+Math.abs(dy)>4) DZM.moved=true; DZM.x=ox+dx; DZM.y=oy+dy; dApplyZoom(); });
  const up=()=>{ if(!down) return; down=false; z.classList.remove('drag'); setTimeout(()=>{ DZM.moved=false; },50); }; z.addEventListener('pointerup',up); z.addEventListener('pointercancel',up); }
const DZM={s:1,x:0,y:0,moved:false};
function dApplyZoom(){ const w=$('#dmapwrap'), z=$('#dmapzoom'); if(!w) return; const W=z.clientWidth, H=z.clientHeight; DZM.x=Math.min(0,Math.max(-(DZM.s-1)*W,DZM.x)); DZM.y=Math.min(0,Math.max(-(DZM.s-1)*H,DZM.y)); w.style.transform=`translate(${DZM.x}px,${DZM.y}px) scale(${DZM.s})`; z.classList.toggle('zoomed',DZM.s>1.01); }
function dZoomAt(f,cx,cy){ const z=$('#dmapzoom'); const r=z.getBoundingClientRect(); cx=cx==null?r.width/2:cx-r.left; cy=cy==null?r.height/2:cy-r.top; const ns=Math.min(6,Math.max(1,DZM.s*f)); const k=ns/DZM.s; DZM.x=cx-(cx-DZM.x)*k; DZM.y=cy-(cy-DZM.y)*k; DZM.s=ns; if(DZM.s<=1.01){ DZM.s=1; DZM.x=0; DZM.y=0; } dApplyZoom(); }
function dHover(g,ev){ const hc=$('#dmaphover'); if(!g||!g.classList.contains('on')){ hc.hidden=true; return; } const title=mapTitle(MAPST.region); const gs=gamesWith(title,g.dataset.loc);
  hc.innerHTML=`<b>${esc(g.dataset.loc)}</b>${gs.length} game${gs.length===1?'':'s'} have wild Pokémon here<br><span class="muted">tap to open</span>`;
  const z=$('#dmapzoom').getBoundingClientRect(); let px=ev.clientX-z.left+14, py=ev.clientY-z.top+14; hc.hidden=false; if(px+hc.offsetWidth>z.width-6) px=Math.max(6,ev.clientX-z.left-hc.offsetWidth-14); if(py+hc.offsetHeight>z.height-6) py=Math.max(6,ev.clientY-z.top-hc.offsetHeight-14); hc.style.left=px+'px'; hc.style.top=py+'px'; }
async function renderMap(){ if(!MAPST.regions){ $('#dmapnote').textContent='Loading the maps…'; await loadMapData(); if(state.tab!=='map') return; }
  const keys=mapKeys(); if(!keys.includes(MAPST.region)) MAPST.region=keys[0]; const M=MAPST.regions[MAPST.region]; const title=mapTitle(MAPST.region);
  $('#dmapregs').innerHTML=keys.map(k=>`<button class="chip" data-mreg="${k}" aria-pressed="${k===MAPST.region}">${mapTitle(k)}</button>`).join('');
  const gs=gamesWith(title); if(MAPST.game && !gs.some(g=>g.key===MAPST.game)) MAPST.game='';
  $('#dmapgames').innerHTML=`<button class="chip" data-mgame="" aria-pressed="${!MAPST.game}">All games</button>`+gs.map(g=>`<button class="chip" data-mgame="${g.key}" aria-pressed="${g.key===MAPST.game}">${esc(g.name)}</button>`).join('');
  $('#dmapnote').textContent = gs.length ? `${gs.length} guide${gs.length===1?'':'s'} on this site cover ${title}. Click a green area to see what each game has there.` : `No guide on this site covers ${title} yet.`;
  const imgEl=$('#dmapimg'); const src='maps/'+M.img; if(imgEl.getAttribute('src')!==src) imgEl.setAttribute('src',src); $('#dmapsvg').setAttribute('viewBox',`0 0 ${M.w} ${M.h}`);
  const sel=MAPST.game?gs.filter(g=>g.key===MAPST.game):gs; const has=new Set(); sel.forEach(g=>Object.keys((MAPST.catches[g.key]||{})[title]||{}).forEach(x=>has.add(x)));
  if(MAPST.loc && !M.secs[MAPST.loc]) MAPST.loc='';
  const names=Object.keys(M.secs).sort((a,b)=>{ const A=dRects(M,a).reduce((t,r)=>t+r[2]*r[3],0), B=dRects(M,b).reduce((t,r)=>t+r[2]*r[3],0); return B-A; });
  let svg='';
  for(const name of names){ const on=has.has(name), isSel=MAPST.loc===name; const rects=dRects(M,name); if(!rects.length) continue;
    svg+=`<g class="sec${on?' on':''}${isSel?' sel':''}" data-loc="${esc(name)}">${rects.map(([x,y,w,h])=>`<rect x="${x+0.25}" y="${y+0.25}" width="${Math.max(w-0.5,0.5)}" height="${Math.max(h-0.5,0.5)}" rx="1"/>`).join('')}<title>${esc(name)}${on?'':' (nothing to catch)'}</title></g>`; }
  if(MAPST.loc){ const rects=dRects(M,MAPST.loc); const x0=Math.min(...rects.map(r=>r[0])), x1=Math.max(...rects.map(r=>r[0]+r[2])), y0=Math.min(...rects.map(r=>r[1])); svg+=`<text class="lbl" x="${(x0+x1)/2}" y="${y0-3}" text-anchor="middle" style="font-size:${Math.max(6,Math.round(M.w/32))}px">${esc(MAPST.loc)}</text>`; }
  $('#dmapsvg').innerHTML=svg; dApplyZoom(); $('#dmaptitle').textContent=title+' — in-game map'; $('#dmaploc').hidden=!MAPST.loc; $('#dmaploc').textContent=MAPST.loc?`Clear ${MAPST.loc}`:'';
  const list=$('#dmaplist');
  if(!MAPST.loc){ const all=names.filter(n=>has.has(n)).map(n=>[n, sel.filter(g=>((MAPST.catches[g.key]||{})[title]||{})[n]).length]).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}));
    list.innerHTML=all.length?`<div class="maplist"><h3>Areas with wild Pokémon</h3><div class="gmeta">${all.length} areas on the ${esc(title)} map. The number is how many games have something there.</div><div class="mall">${all.map(([n,c])=>`<button data-mloc="${esc(n)}">${esc(n)}<small>${c}</small></button>`).join('')}</div></div>`:''; return; }
  const here=gamesWith(title, MAPST.loc); const cur=here.find(g=>g.key===MAPST.game)||here[0]; if(!cur){ list.innerHTML=`<div class="maplist"><h3>${esc(MAPST.loc)}</h3><div class="gmeta">No game has wild Pokémon here.</div></div>`; return; }
  const rows=(MAPST.catches[cur.key][title]||{})[MAPST.loc]||[]; const byLoc=new Map(); rows.forEach(r=>{ const k=r[5]||MAPST.loc; if(!byLoc.has(k)) byLoc.set(k,[]); byLoc.get(k).push(r); });
  const row=r=>{ const sl=slugOf(r[0]); return `<button class="mrow" data-go="${esc(sl)}"><img loading="lazy" src="${img(sl)}" alt="" onerror="this.style.visibility='hidden'"><span><b>${esc(r[0])}</b><small>${esc(r[1])}${r[2]==null?'':' · Lv '+(r[2]===r[3]?r[2]:r[2]+'–'+r[3])}${r[4]?' · '+esc(r[4]):''}</small></span></button>`; };
  const sections=[...byLoc.entries()].sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true})).map(([loc,rs])=>(byLoc.size>1||loc!==MAPST.loc?`<div class="msub">${esc(loc)}</div>`:'')+rs.map(row).join('')).join('');
  const uniq=new Set(rows.map(r=>r[0])).size;
  list.innerHTML=`<div class="maplist"><h3>${esc(MAPST.loc)}</h3><div class="gchips">${here.map(g=>`<button class="chip" data-mgame="${g.key}" aria-pressed="${g.key===cur.key}">${esc(g.name)}</button>`).join('')}</div><div class="gmeta">${esc(cur.name)}: ${uniq} Pokémon · ${rows.length} encounter${rows.length===1?'':'s'} · <a href="${cur.href}">open the ${esc(cur.name)} guide</a></div><div class="mrows">${sections}</div></div>`; }
load().catch(err=>{ $('#loading').textContent='Could not load the Pokédex data ('+err.message+'). Try reloading.'; });

document.addEventListener('click',e=>{ const g=document.getElementById('gmenu'); if(g&&g.open&&!e.target.closest('#gmenu')) g.open=false; });
