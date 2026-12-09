/* PokeGuide — My team + VS (ported from the Quetzal guide). Uses globals from app.js. Saved in localStorage 'pokeguide-trainers'. */
'use strict';
const TR = self.DEX_TRAINERS || {chars:[], char_img:{}, gyms:{}};
const CI2 = TR.char_img; const CHARS2 = TR.chars.filter(c=>CI2[c]);
const NATURES = {Hardy:[null,null],Lonely:['atk','def'],Brave:['atk','spe'],Adamant:['atk','spa'],Naughty:['atk','spd'],Bold:['def','atk'],Docile:[null,null],Relaxed:['def','spe'],Impish:['def','spa'],Lax:['def','spd'],Timid:['spe','atk'],Hasty:['spe','def'],Serious:[null,null],Jolly:['spe','spa'],Naive:['spe','spd'],Modest:['spa','atk'],Mild:['spa','def'],Quiet:['spa','spe'],Bashful:[null,null],Rash:['spa','spd'],Calm:['spd','atk'],Gentle:['spd','def'],Sassy:['spd','spe'],Careful:['spd','spa'],Quirky:[null,null]};
const SKEY=['hp','atk','def','spa','spd','spe'];
const pretty = c => c ? c.charAt(0)+c.slice(1).toLowerCase() : '';
let DB = { trainers:[], current:null };
function cleanDB(d){ const tr=(Array.isArray(d.trainers)?d.trainers:[]).filter(x=>x&&typeof x==='object').slice(0,20).map(x=>({id:x.id, name:String(x.name||'').slice(0,12), char:String(x.char||''), card:(x.card&&typeof x.card==='object')?{text:String(x.card.text||''),tid:+x.card.tid||0}:null, slots:(Array.isArray(x.slots)?x.slots:[]).filter(s=>s&&typeof s==='object'&&typeof s.slug==='string').slice(0,6).map(s=>({slug:s.slug, lvl:Math.max(1,Math.min(100,+s.lvl||50)), nature:String(s.nature||'Hardy'), ability:String(s.ability||''), item:String(s.item||''), moves:(Array.isArray(s.moves)?s.moves:[]).slice(0,4).map(m=>String(m||'')), shiny:!!s.shiny, ivs:(Array.isArray(s.ivs)&&s.ivs.length===6)?s.ivs.map(x=>Math.max(0,Math.min(31,+x||0))):undefined, evs:(Array.isArray(s.evs)&&s.evs.length===6)?s.evs.map(x=>Math.max(0,Math.min(252,+x||0))):undefined}))})); return {trainers:tr, current:d.current}; }
try { const t=JSON.parse(localStorage.getItem('pokeguide-trainers')||'null'); if(t && t.trainers) DB=cleanDB(t); } catch(e){}
const cur = () => DB.trainers.find(t=>t.id===DB.current) || null;
function saveDB(){ try{ localStorage.setItem('pokeguide-trainers', JSON.stringify(DB)); }catch(e){} }
let wiz = { open:false, name:'', char:'', editing:null }; let pendingAdd = null;
function natureText(n){ const [up,down]=NATURES[n]||[null,null]; if(!up) return 'Neutral nature: no stat changes.'; const L={atk:'Attack',def:'Defense',spa:'Sp. Atk',spd:'Sp. Def',spe:'Speed'}; return `+10% ${L[up]}, −10% ${L[down]}.`; }
function calcStats(b, lvl, nature, ivs, evs){ const out={}; const [up,down]=NATURES[nature]||[null,null]; const iv=i=>(ivs&&ivs.length===6)?Math.min(31,+ivs[i]||0):31, ev=i=>(evs&&evs.length===6)?Math.floor(Math.min(252,+evs[i]||0)/4):0; SKEY.forEach((k,i)=>{ if(k==='hp'){ out.hp=Math.floor((2*b[0]+iv(0)+ev(0))*lvl/100)+lvl+10; return; } out[k]=Math.floor((Math.floor((2*b[i]+iv(i)+ev(i))*lvl/100)+5)*(k===up?1.1:k===down?0.9:1)); }); return out; }
function spOf(slug){ const pk=POKE[slug]; return pk ? SPECIES[pk.species-1] : null; }
function tabLabel(){ const t=document.querySelector('.tab[data-tab="team"]'); const c=cur(); if(t) t.textContent = c && c.slots.length ? `My team (${c.slots.length})` : 'My team'; }
function addToTeam(slug){ const c=cur(); if(!c){ pendingAdd=slug; go('#team'); return; }
  if(c.slots.length>=6) return; const pk=POKE[slug]; if(!pk) return;
  c.slots.push({slug, lvl:50, nature:'Hardy', ability:(pk.abilities[0]||[''])[0], item:'', moves:[], shiny:false}); saveDB(); tabLabel();
  if(state.tab==='team'){ drawSlots(); const el=document.querySelectorAll('#slots .slot')[c.slots.length-1]; if(el){ el.classList.add('flash'); el.scrollIntoView({behavior:'smooth',block:'nearest'}); } } }
function slotHtml(s,i){ const pk=POKE[s.slug]; if(!pk) return ''; const sp=spOf(s.slug); const st=calcStats(pk.stats,s.lvl,s.nature,s.ivs,s.evs);
  const learn=pk.learn||POKE[sp.forms[0]].learn||{level:[],tm:[],egg:[],tutor:[]}; const lv=learn.level.filter(m=>m[0]<=s.lvl); const extra=[...new Set([...learn.tm,...learn.egg,...learn.tutor])].sort();
  const mvOpts=k=>`<option value="">— move ${k+1} —</option>${s.moves[k]&&!lv.some(m=>m[1]===s.moves[k])&&!extra.includes(s.moves[k])?`<option value="${esc(s.moves[k])}" selected>${(MOVES[s.moves[k]]||{name:title(s.moves[k])}).name} (from your save)</option>`:''}<optgroup label="Level-up (≤ Lv ${s.lvl})">${lv.map(m=>`<option value="${m[1]}"${s.moves[k]===m[1]?' selected':''}>${(MOVES[m[1]]||{name:title(m[1])}).name} (Lv ${m[0]||1})</option>`).join('')}</optgroup><optgroup label="TM / egg / tutor">${extra.map(m=>`<option value="${m}"${s.moves[k]===m?' selected':''}>${(MOVES[m]||{name:title(m)}).name}</option>`).join('')}</optgroup>`;
  const mvRows=[0,1,2,3].map(k=>{ const mv=s.moves[k]; const d=mv?MOVES[mv]:null;
    return `<div class="mvrow"><select data-slot="${i}" data-mv="${k}">${mvOpts(k)}</select>${d?`${typeChip(d.type)}<span class="cls ${d.cls}">${T(d.cls)}</span><span class="pw">${d.power?'Power '+d.power:'<small>status</small>'}${d.power&&pk.types.includes(d.type)?' <small>STAB</small>':''}</span><button class="mvinfo" data-mv="${mv}" title="More about this move">?</button>`:''}</div>${d?`<div class="abdesc mvdesc">${esc(d.effect)}${d.acc?` · Accuracy ${d.acc}`:''}${d.pp?` · PP ${d.pp}`:''}</div>`:''}`; }).join('');
  const itemOpts='<option value="">no item</option>'+Object.keys(ITEMS).filter(n=>ITEMS[n].cat==='Held items'||ITEMS[n].cat==='Berries'||ITEMS[n].cat==='Mega stones'||ITEMS[n].cat==='Z-Crystals').sort().map(n=>`<option value="${esc(n)}"${s.item===n?' selected':''}>${esc(n)}</option>`).join('');
  const abOpts=pk.abilities.map(([a,h])=>`<option value="${a}"${(s.ability||pk.abilities[0][0])===a?' selected':''}>${(ABIL[a]||{name:title(a)}).name}${h?' (hidden)':''}</option>`).join('');
  const abd=(ABIL[s.ability||pk.abilities[0][0]]||{}).effect||'';
  const stats=`<div class="stats">${pk.stats.map((v,j)=>`<div class="st"><span class="l">${STAT[j]}</span><span class="v">${v}</span><span class="b"><i style="width:${Math.min(v,255)/2.55}%;background:${SC[j]}"></i></span></div>`).join('')}<div class="st tot"><span class="l">Total</span><span class="v">${pk.stats.reduce((a,b)=>a+b)}</span><span class="b"></span></div></div><div class="gmeta" style="margin-top:4px">At Lv ${s.lvl} (${s.nature}, ${s.ivs?'your IVs and EVs from the save':'perfect IVs'}): ${SKEY.map((k,j)=>`${STAT[j]} <b>${st[k]}</b>`).join(' · ')}</div>`;
  return `<div class="slot" data-i="${i}"><div class="top"><img src="${img(s.slug, s.shiny&&pk.shiny)}" width="72" height="72" alt=""><div><h3><button class="plainbtn" data-go="${s.slug}">${esc(formLabel(pk,sp))}</button>${s.shiny?' <span class="tier" style="background:linear-gradient(135deg,#d4a017,#f6d15b);color:#222">SHINY</span>':''}</h3><div class="types">${pk.types.map(typeChip).join('')}</div></div><button class="rm" data-rm="${i}">remove</button></div>
    <div class="ctl"><span>Look</span><select data-slot="${i}" data-f="shiny"><option value=""${!s.shiny?' selected':''}>Normal</option><option value="1"${s.shiny?' selected':''}>Shiny${pk.shiny?'':' (no sprite)'}</option></select>
      <span>Level</span><input type="number" min="1" max="100" value="${s.lvl}" data-slot="${i}" data-f="lvl" style="width:72px">
      <span>Ability</span><span><select data-slot="${i}" data-f="ability">${abOpts}</select>${abd?`<div class="abdesc">${esc(abd)}</div>`:''}</span>
      <span>Nature</span><span><select data-slot="${i}" data-f="nature">${Object.keys(NATURES).map(n=>`<option${s.nature===n?' selected':''}>${n}</option>`).join('')}</select><div class="abdesc">${natureText(s.nature)}</div></span>
      <span>Item</span><span><select data-slot="${i}" data-f="item">${itemOpts}</select>${s.item&&ITEMS[s.item]?`<div class="abdesc">${esc(ITEMS[s.item].desc)}</div>`:''}</span></div>
    <div class="sts">${stats}</div><div class="mvsel">${mvRows}</div></div>`; }
function drawSlots(){ setTimeout(drawVS,0); const box=$('#slots'); const c=cur(); if(!box||!c) return; const n=6-c.slots.length;
  const emptyOne = n>0 ? `<button class="slot empty" id="emptyslot" type="button">${n} empty slot${n>1?'s':''}<small>Tap to browse the Pokédex and add one, or type a name in “Add a Pokémon” above.</small></button>` : '';
  box.innerHTML=c.slots.map(slotHtml).join('')+emptyOne; const cnt=$('#teamcount'); if(cnt) cnt.textContent=`${c.slots.length} of 6`; tabLabel(); }
function redrawSlot(i){ setTimeout(drawVS,0); const c=cur(); const el=document.querySelector(`#slots .slot[data-i="${i}"]`); if(!el||!c) return drawSlots(); const tmp=document.createElement('div'); tmp.innerHTML=slotHtml(c.slots[i],i); el.replaceWith(tmp.firstElementChild); }
function teamPanel(){ if(state.tab!=='team'){ $('#team').innerHTML=''; return; }
  const c=cur(); if(!c && !wiz.open) wiz={open:true,name:'',char:'',editing:null};
  const profiles = DB.trainers.length ? `<div class="profiles">${DB.trainers.map(t=>`<button class="prof${t.id===DB.current?' on':''}" data-prof="${t.id}">${CI2[t.char]?`<img src="${CI2[t.char]}" alt="">`:''}${esc(t.name)}<span class="muted" style="font-size:11px">${t.slots.length}/6</span></button>`).join('')}<button class="btn" id="wnew">+ New trainer</button></div>` : '';
  const charBtn=ch=>`<button class="lead${wiz.char===ch?' on':''}" data-char="${ch}" style="--c:var(--accent)"><img src="${CI2[ch]}" alt=""><span>${pretty(ch)}</span></button>`;
  let trainer;
  if(wiz.open){ trainer=`<section class="tcard"><h2>${wiz.editing?'Change trainer':'New trainer'}</h2><div class="wizard">
      <div><label for="wname">Your name</label><input type="text" id="wname" value="${esc(wiz.name)}" maxlength="12" placeholder="up to 12 letters"></div>
      <div><label>Your character</label><div class="charpick">${CHARS2.map(charBtn).join('')}</div></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn" id="wsave" type="button" title="Reads your emulator save file (GBA or DS) and makes a trainer from its party">Load save file</button><input type="file" id="savefile" accept=".sav,.sa1,.srm,.dsv,.duc,.bin" hidden><button class="btn primary" id="wcreate" ${wiz.name.trim()&&wiz.char?'':'disabled'}>${wiz.editing?'Save':'Create trainer'}</button>${DB.trainers.length?'<button class="btn" id="wcancel">Cancel</button>':''}<span class="muted" style="font-size:12px">${pendingAdd&&POKE[pendingAdd]?`Pick a name and a character — <b>${esc(formLabel(POKE[pendingAdd],spOf(pendingAdd)))}</b> will be added right after.`:'Pick a name and a character to continue.'}</span></div></div></section>`; }
  else { trainer=`<section class="tcard"><div class="thead"><img class="tsprite" src="${CI2[c.char]||''}" alt=""><div><div class="eyebrow" style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:var(--muted)">Trainer</div><h2 class="name">${esc(c.name)}</h2><div class="muted" style="font-size:12px">${pretty(c.char)}</div>${c.card&&c.card.text?`<div class="muted" style="font-size:12px;margin-top:4px">From your save: ${esc(c.card.text)}</div>`:``}</div><div class="btns"><button class="btn" id="wedit">Change name / character</button><button class="btn danger" id="wdel">Delete trainer</button></div></div></section>`; }
  const teambox = (!wiz.open && c) ? `<section class="tcard"><h2>Team <span class="muted" id="teamcount"></span></h2>
      <div class="addrow"><input type="text" id="addq" placeholder="Add a Pokémon — type a name" autocomplete="off"><div class="sugg" id="sugg" hidden></div></div>
      <div class="slots" id="slots"></div>
      <p class="note">Bars are base stats; the line under them is what they become at the chosen level with perfect IVs, no EVs and the chosen nature. Moves: level-up moves known by that level, plus TM, egg and tutor moves from the newest game. Everything is saved in this browser only.</p></section>
    <section class="tcard"><h2>VS <span class="muted">your team against a trainer</span></h2><div id="vsbox"></div></section>` : '';
  $('#team').innerHTML=`<div class="teamwrap">${profiles}${trainer}${teambox}</div>`; drawSlots(); drawVS(); tabLabel(); }
// ---------- VS: against Quetzal's gym leaders / Elite Four / rivals, or another of my trainers
let vs = { opp:'' };
function vsOpts(){ const G=TR.gyms; const regions=['Kanto','Hoenn','Johto']; const groups=[];
  const mine=DB.trainers.filter(t=>t.id!==DB.current && t.slots.length); if(mine.length) groups.push(['My other trainers', mine.map(t=>['t:'+t.id, t.name+' ('+t.slots.length+')'])]);
  for(const r of regions){ for(const g of ['Gym leaders','Elite Four','Rival']){ const ks=Object.keys(G).filter(k=>G[k].region===r&&G[k].group===g).sort((a,b)=>G[a].order-G[b].order); if(ks.length) groups.push([`Quetzal · ${r} · ${g==='Elite Four'?'Elite Four & Champion':g}`, ks.map(k=>[k, (G[k].label||G[k].name)+(g==='Gym leaders'?' · '+G[k].type:'')])]); } }
  return groups.map(([g,opts])=>`<optgroup label="${g}">${opts.map(([v,l])=>`<option value="${v}"${vs.opp===v?' selected':''}>${esc(l)}</option>`).join('')}</optgroup>`).join(''); }
function oppTeam(){ if(vs.opp.startsWith('t:')){ const t=DB.trainers.find(x=>'t:'+x.id===vs.opp); if(!t) return null; return {label:t.name+' (your trainer)', mons:t.slots.map(s=>{ const pk=POKE[s.slug]; const sp=spOf(s.slug); return {name:formLabel(pk,sp), slug:s.slug, lvl:s.lvl, types:pk.types.map(T), atk:[...new Set(s.moves.map(m=>MOVES[m]).filter(d=>d&&d.power>0).map(d=>T(d.type)))]}; })}; }
  const L=TR.gyms[vs.opp]; if(!L) return null; const team=L.teams.legendary||Object.values(L.teams)[0]||[];
  return {label:(L.label||L.name)+' · '+L.region+(L.cap?' · strongest Lv '+L.cap:''), img:L.img, mons:team.map(m=>({name:(m.mega?'Mega ':'')+m.name, slug:m.slug, lvl:m.lvl, types:(m.mega?m.mega.types:m.types), atk:[...new Set(m.moves.filter(x=>x.power>0).map(x=>x.type))]}))}; }
// ----- fight calculator (one move, full HP, no weather, screens or stat stages)
function fcImmune(ab,type){ const A={Levitate:'Ground','Flash Fire':'Fire','Water Absorb':'Water','Storm Drain':'Water','Dry Skin':'Water','Volt Absorb':'Electric','Lightning Rod':'Electric','Motor Drive':'Electric','Sap Sipper':'Grass','Earth Eater':'Ground','Well-Baked Body':'Fire'}; return A[ab]===type; }
function fcEvolves(slug){ const sp=spOf(slug); return !!(sp&&CHAINS[sp.chain]&&CHAINS[sp.chain].some(e=>e.from===sp.slug)); }
function fcHit(att, def, mv){ if(!mv||!mv.pow||mv.cat==='status') return null; const eff=effOf(mv.type, def.types); if(eff===0||fcImmune(def.ability,mv.type)||(def.ability==='Wonder Guard'&&eff<2)) return {name:mv.name,min:0,max:0,eff:0,prio:mv.prio||0};
  const one=phys=>{ let A=phys?att.stats.atk:att.stats.spa, D=phys?def.stats.def:def.stats.spd; let pow=mv.pow;
    if((att.ability==='Huge Power'||att.ability==='Pure Power')&&phys) A*=2; if(att.ability==='Hustle'&&phys) A*=1.5; if(att.ability==='Technician'&&pow<=60) pow*=1.5;
    if(att.item==='Choice Band'&&phys) A*=1.5; if(att.item==='Choice Specs'&&!phys) A*=1.5; if(att.item==='Muscle Band'&&phys) pow*=1.1; if(att.item==='Wise Glasses'&&!phys) pow*=1.1;
    if(def.item==='Eviolite'&&def.evolves) D*=1.5; if(def.item==='Assault Vest'&&!phys) D*=1.5; if(def.ability==='Fur Coat'&&phys) D*=2; if(def.ability==='Thick Fat'&&(mv.type==='Fire'||mv.type==='Ice')) A*=0.5;
    const base=Math.floor(Math.floor(Math.floor(2*att.lvl/5+2)*Math.floor(pow)*Math.floor(A)/Math.floor(D))/50)+2; const stab=att.types.includes(mv.type)?(att.ability==='Adaptability'?2:1.5):1; let other=1; if(att.item==='Life Orb') other*=1.3; if(att.item==='Expert Belt'&&eff>1) other*=1.2; if((def.ability==='Filter'||def.ability==='Solid Rock'||def.ability==='Prism Armor')&&eff>1) other*=0.75; if(def.ability==='Multiscale'||def.ability==='Shadow Shield') other*=0.5;
    const roll=r=>Math.floor(Math.floor(Math.floor(base*r/100)*stab)*eff*other); return [roll(85),roll(100)]; };
  let r; if(mv.cat==='physical') r=one(true); else if(mv.cat==='special') r=one(false); else { const a=one(true), b=one(false); r=a[1]>=b[1]?a:b; }
  return {name:mv.name,min:r[0],max:r[1],eff,prio:mv.prio||0}; }
function fcBest(att,def,list){ let best=null; for(const mv of list){ const h=fcHit(att,def,mv); if(h&&(!best||h.max>best.max||(h.max===best.max&&h.min>best.min))) best=h; } return best; }
function fcHits(h,hp){ if(!h||h.max<=0) return {lo:Infinity,hi:Infinity}; return {lo:Math.ceil(hp/h.max), hi:Math.ceil(hp/h.min)}; }
function fcKO(x,sturdy){ if(x.lo===Infinity) return 'no damage'; let lo=x.lo, hi=x.hi; if(sturdy&&lo===1){ lo=2; hi=Math.max(hi,2); } if(lo===hi) return lo===1?'OHKO':lo+'HKO'; if(hi>6) return lo+'+ hits'; return lo+'–'+hi+' hits'; }
function fcPct(h,hp){ if(!h||h.max<=0) return '0%'; const a=Math.min(100,Math.round(h.min/hp*1000)/10), b=Math.min(100,Math.round(h.max/hp*1000)/10); return a===b?a+'%':a+'–'+b+'%'; }
function fcAbName(a){ return a?((ABIL[a]||{name:title(a)}).name):''; }
function fcSlot(s){ const pk=POKE[s.slug]; const sp=spOf(s.slug); const st=calcStats(pk.stats,s.lvl,s.nature,s.ivs,s.evs); const own=(s.moves||[]).map(m=>MOVES[m]).filter(d=>d&&d.power>0).map(d=>({name:d.name,type:T(d.type),pow:d.power,cat:d.cls,prio:d.prio||0}));
  let moves=own, guessed=false; if(!own.length){ const learn=pk.learn||POKE[sp.forms[0]].learn||{level:[]}; moves=learn.level.filter(m=>m[0]<=s.lvl).map(m=>MOVES[m[1]]).filter(d=>d&&d.power>0).map(d=>({name:d.name,type:T(d.type),pow:d.power,cat:d.cls,prio:d.prio||0})); guessed=true; }
  return {name:formLabel(pk,sp), slug:s.slug, lvl:s.lvl, types:pk.types.map(T), stats:st, ability:fcAbName(s.ability||(pk.abilities[0]||[''])[0]), item:s.item||'', evolves:fcEvolves(s.slug), moves, guessed, real:!!s.ivs}; }
function fcGymMon(m){ const pk=m.slug?POKE[m.slug]:null; const base=pk?pk.stats:[70,70,70,70,70,70]; const st=calcStats(base,m.lvl,'Hardy'); const types=(m.mega?m.mega.types:m.types).map(T);
  return {name:(m.mega?'Mega ':'')+m.name, slug:m.slug, lvl:m.lvl, types, stats:st, ability:'', item:'', evolves:false, moves:m.moves.filter(x=>x.power>0).map(x=>({name:T(x.type)+' move ('+x.power+')',type:T(x.type),pow:x.power,cat:'',prio:0})), rough:!pk}; }
function fcSpeed(me,them,a,b){ const sa=me.stats.spe*(me.item==='Choice Scarf'?1.5:1), sb=them.stats.spe*(them.item==='Choice Scarf'?1.5:1); const pa=a?a.prio:0, pb=b?b.prio:0; if(pa!==pb) return pa>pb?1:-1; return sa>sb?1:sa<sb?-1:0; }
function fcCell(me,them){ const mine=fcBest(me,them,me.moves), theirs=fcBest(them,me,them.moves); const hm=fcHits(mine,them.stats.hp), ht=fcHits(theirs,me.stats.hp); const sp=fcSpeed(me,them,mine,theirs);
  const myN=them.ability==='Sturdy'&&hm.lo===1?2:hm.lo, thN=me.ability==='Sturdy'&&ht.lo===1?2:ht.lo; let cls='a'; if(myN<thN||(myN===thN&&sp>0&&myN!==Infinity)) cls='g'; else if(thN<myN||(myN===thN&&sp<0)) cls='r'; if(myN===Infinity&&thN===Infinity) cls='';
  return {mine,theirs,sp,cls,txt:{ko:fcKO(hm,them.ability==='Sturdy'),pct:fcPct(mine,them.stats.hp),tko:fcKO(ht,me.ability==='Sturdy'),tpct:fcPct(theirs,me.stats.hp)}}; }
function drawVS(){ const box=$('#vsbox'); const c=cur(); if(!box||!c) return;
  if(!vs.opp){ const first=Object.keys(TR.gyms).filter(k=>TR.gyms[k].region==='Kanto'&&TR.gyms[k].group==='Gym leaders').sort((a,b)=>TR.gyms[a].order-TR.gyms[b].order)[0]; vs.opp=first||''; }
  const head=`<div class="vsrow"><select id="vsopp">${vsOpts()}</select></div>`;
  const O=oppTeam(); if(!O){ box.innerHTML=head+'<p class="note">No opponent data.</p>'; bindVS(); return; }
  if(!c.slots.length){ box.innerHTML=head+'<p class="note">Add Pokémon to your team first.</p>'; bindVS(); return; }
  let theirs; if(vs.opp.startsWith('t:')){ const t=DB.trainers.find(x=>'t:'+x.id===vs.opp); theirs=t.slots.map(fcSlot); } else { const L=TR.gyms[vs.opp]; const team=L.teams.legendary||Object.values(L.teams)[0]||[]; theirs=team.map(fcGymMon); }
  const mine=c.slots.map(fcSlot); const SPT={1:'you move first','-1':'they move first',0:'speed tie'};
  const th=mine.map(m=>`<th><button class="plainbtn" data-go="${m.slug}"><img src="${img(m.slug)}" alt="">${esc(m.name)}</button><small>Lv ${m.lvl} · ${m.stats.hp} HP · ${m.stats.spe} Spe</small></th>`).join('');
  const rows=theirs.map(om=>{ const cells=mine.map(m=>{ const r=fcCell(m,om); const myMv=r.mine?r.mine.name:'no attacking move'; const thMv=r.theirs?r.theirs.name:'no attacking move';
      return `<td class="c ${r.cls}" title="${esc(m.name)} ${esc(myMv)}: ${r.txt.pct} of ${esc(om.name)} (${r.txt.ko}). ${esc(om.name)} ${esc(thMv)}: ${r.txt.tpct} of ${esc(m.name)} (${r.txt.tko}). ${SPT[r.sp]}."><b>${r.txt.ko}</b><i>${esc(myMv)} ${r.txt.pct}</i><i class="tk">takes ${r.txt.tpct} · ${r.txt.tko}</i><i class="sp">${r.sp>0?'faster':r.sp<0?'slower':'tie'}</i></td>`; }).join('');
    const sprite = om.slug && POKE[om.slug] ? `<img src="${img(om.slug)}" alt="">` : '';
    return `<tr><td class="opp">${om.slug&&POKE[om.slug]?`<button class="plainbtn" data-go="${om.slug}">${sprite}${esc(om.name)}</button>`:esc(om.name)}<small>Lv ${om.lvl} · ${om.types.join('/')} · ${om.stats.hp} HP · ${om.stats.spe} Spe</small></td>${cells}</tr>`; }).join('');
  const guessed=mine.filter(m=>m.guessed).map(m=>m.name); const real=mine.some(m=>m.real); const gym=!vs.opp.startsWith('t:');
  box.innerHTML=head+`<div class="gmeta" style="margin-bottom:6px">${O.img?`<img src="${O.img}" alt="" style="height:40px;vertical-align:middle;margin-right:6px">`:''}<b>${esc(O.label)}</b> · ${theirs.length} Pokémon</div><div class="vswrap vs"><table><thead><tr><th style="text-align:left">Their Pokémon</th>${th}</tr></thead><tbody>${rows}</tbody></table></div>
    <div class="vskey"><span style="background:rgba(46,125,50,.22)">green</span>you knock it out first · <span style="background:rgba(198,40,40,.22)">red</span>it knocks you out first · <span style="background:rgba(239,108,0,.22)">orange</span>same number of hits. Big = hits your best move needs, then that move and its damage; takes = their best move on you. One move each at full HP, no weather, screens, stat changes or multi-hit effects.${gym?' Their Pokémon: perfect IVs, neutral nature, no item; only the type and power of their moves are known here, so the stronger of a physical or special hit is shown.':''} Yours: ${real?'the IVs and EVs from your save':'perfect IVs, no EVs'}.${guessed.length?` ${guessed.join(', ')}: no attacking moves set, so the strongest level-up move known at that level is used.`:''}</div>`;
  bindVS(); }
function bindVS(){ const o=$('#vsopp'); if(o) o.onchange=()=>{ vs.opp=o.value; drawVS(); }; }
// ---------- events
$('#team').addEventListener('input',e=>{ const t=e.target;
  if(t.id==='wname'){ wiz.name=t.value; const b=$('#wcreate'); if(b) b.disabled=!(wiz.name.trim()&&wiz.char); return; }
  if(t.id==='addq'){ const q=t.value.trim().toLowerCase(); const box=$('#sugg'); if(!q){ box.hidden=true; return; }
    const hits=SPECIES.filter(sp=>sp.name.toLowerCase().includes(q)).sort((a,b)=>(b.name.toLowerCase().startsWith(q))-(a.name.toLowerCase().startsWith(q))||a.id-b.id).slice(0,12);
    box.innerHTML=hits.map(sp=>`<button data-add2="${sp.forms[0]}"><img src="${img(sp.forms[0])}" alt="">${esc(sp.name)}<span style="margin-left:auto;color:var(--muted);font-size:11px">${POKE[sp.forms[0]].types.map(T).join(' / ')}</span></button>`).join('')||'<div style="padding:8px 10px;color:var(--muted);font-size:12px">No Pokémon with that name</div>'; box.hidden=false; return; }
  const c=cur(); if(!c||t.dataset.slot===undefined) return; const i=+t.dataset.slot; const s=c.slots[i]; if(!s) return;
  if(t.dataset.f==='lvl'){ s.lvl=Math.max(1,Math.min(100,+t.value||1)); s.moves=s.moves.map(m=>{ const pk=POKE[s.slug]; const L=pk.learn||POKE[spOf(s.slug).forms[0]].learn; if(!L||!m) return m; const lvOk=L.level.some(x=>x[1]===m&&x[0]<=s.lvl); return (lvOk||L.tm.includes(m)||L.egg.includes(m)||L.tutor.includes(m))?m:''; }); }
  else if(t.dataset.f==='nature') s.nature=t.value;
  else if(t.dataset.f==='ability') s.ability=t.value;
  else if(t.dataset.f==='item') s.item=t.value;
  else if(t.dataset.f==='shiny') s.shiny=!!t.value;
  else if(t.dataset.mv!==undefined) s.moves[+t.dataset.mv]=t.value;
  saveDB(); redrawSlot(i); });
$('#team').addEventListener('click',e=>{ const es=e.target.closest('#emptyslot'); if(es){ go('#dex'); window.scrollTo({top:0,behavior:'smooth'}); return; } const mi=e.target.closest('button.mvinfo'); if(mi){ showMove(mi.dataset.mv); return; }
  const gb=e.target.closest('button[data-go]'); if(gb){ go('#p/'+gb.dataset.go); return; }
  const ch=e.target.closest('button[data-char]'); if(ch){ wiz.char=ch.dataset.char; document.querySelectorAll('#team .lead').forEach(b=>b.classList.toggle('on',b.dataset.char===wiz.char)); const b=$('#wcreate'); if(b) b.disabled=!(wiz.name.trim()&&wiz.char); return; }
  const pf=e.target.closest('button[data-prof]'); if(pf){ DB.current=+pf.dataset.prof; wiz.open=false; saveDB(); teamPanel(); return; }
  if(e.target.id==='wsave'){ const f=$('#savefile'); if(f){ f.value=''; f.click(); } return; }
  if(e.target.id==='wcreate'){ if(wiz.editing){ const t=DB.trainers.find(x=>x.id===wiz.editing); if(t){ t.name=wiz.name.trim(); t.char=wiz.char; } } else { const t={id:Date.now(),name:wiz.name.trim(),char:wiz.char,slots:[]}; DB.trainers.push(t); DB.current=t.id; } wiz={open:false,name:'',char:'',editing:null}; saveDB(); teamPanel(); if(pendingAdd){ const n=pendingAdd; pendingAdd=null; addToTeam(n); } return; }
  if(e.target.id==='wcancel'){ wiz.open=false; if(!cur()&&DB.trainers.length) DB.current=DB.trainers[0].id; teamPanel(); return; }
  if(e.target.id==='wedit'){ const c=cur(); wiz={open:true,name:c.name,char:c.char,editing:c.id}; teamPanel(); return; }
  if(e.target.id==='wnew'){ wiz={open:true,name:'',char:'',editing:null}; teamPanel(); return; }
  if(e.target.id==='wdel'){ const c=cur(); if(!c) return; if(!e.target.dataset.sure){ e.target.dataset.sure='1'; e.target.textContent='Really delete? click again'; return; } DB.trainers=DB.trainers.filter(t=>t.id!==c.id); DB.current=DB.trainers.length?DB.trainers[0].id:null; saveDB(); wiz={open:!DB.trainers.length,name:'',char:'',editing:null}; teamPanel(); return; }
  const a2=e.target.closest('button[data-add2]'); if(a2){ addToTeam(a2.dataset.add2); const q=$('#addq'); if(q) q.value=''; $('#sugg').hidden=true; return; }
  const r=e.target.closest('button[data-rm]'); if(r){ const c=cur(); c.slots.splice(+r.dataset.rm,1); saveDB(); drawSlots(); return; } });
document.addEventListener('click',e=>{ const s=$('#sugg'); if(s && !e.target.closest('.addrow')) s.hidden=true; const a=e.target.closest('button[data-add]'); if(a){ addToTeam(a.dataset.add); if(cur()){ a.textContent='✓ added to '+cur().name; a.disabled=true; } } });
tabLabel();

// ----- save file import (party -> trainer)
document.addEventListener('change',e=>{ const t=e.target; if(t.id!=='savefile') return; const file=t.files&&t.files[0]; if(!file||!window.PGSave) return; const r=new FileReader(); r.onload=()=>{ let res; try{ res=PGSave.parse(r.result,{}); }catch(err){ res={error:'This file could not be read ('+err.message+').'}; } if(res.error){ alert(res.error); return; } dexSaveTrainer(res); }; r.readAsArrayBuffer(file); });
function dexMoveSlug(id){ if(!dexMoveSlug.m){ dexMoveSlug.m={}; Object.entries(MOVES||{}).forEach(([k,v])=>{ if(v&&v.id!=null) dexMoveSlug.m[v.id]=k; }); } return dexMoveSlug.m[id]||''; }
function dexSaveTrainer(r){ const t=r.trainer; const want=t.gender==='F'?['MAY','DAWN','ROSA','HILDA','LYRA','LEAF','KRIS']:['BRENDAN','LUCAS','NATE','HILBERT','ETHAN','RED','GOLD']; const char=want.find(c=>CHARS2.includes(c))||CHARS2[0]||'';
  const slots=r.party.map(m=>{ if(m.isEgg||!m.nat) return null; const sp=SPECIES[m.nat-1]; if(!sp||sp.id!==m.nat) return null; const slug=sp.slug; const pk=POKE[slug]; if(!pk) return null; const ab=pk.abilities||[]; const ability=m.hiddenAbility?((ab.find(a=>a[1])||ab[0]||[''])[0]):((ab[m.ability===1?1:0]||ab[0]||[''])[0]);
    return {slug, lvl:Math.max(1,Math.min(100,m.level||1)), nature:m.natureName||'Hardy', ability:ability||'', item:'', moves:(m.moves||[]).map(dexMoveSlug).filter(Boolean).slice(0,4), shiny:!!m.shiny, ivs:(m.ivs||[]).slice(0,6), evs:(m.evs||[]).slice(0,6)}; }).filter(Boolean).slice(0,6);
  const card={text:`${r.base} · ID ${String(t.tid).padStart(5,'0')} · ${t.badges} badge${t.badges===1?'':'s'} · ${t.hours}h ${String(t.minutes).padStart(2,'0')}m${t.money!=null?' · $'+t.money.toLocaleString('en'):''} · ${t.dexCaught} caught`, tid:t.tid};
  const name=String(t.name||'Trainer').slice(0,12); const ex=DB.trainers.find(x=>x.card&&x.card.tid===t.tid&&x.name===name);
  if(ex){ ex.slots=slots; ex.card=card; DB.current=ex.id; } else { const id=Date.now(); DB.trainers.push({id,name,char,slots,card}); DB.current=id; }
  wiz={open:false,name:'',char:'',editing:null}; saveDB(); tabLabel(); if(typeof render==='function') render(); else teamPanel();
  alert(`${name}'s save (${r.base}): ${slots.length} Pokémon from the party added to your team.${r.all.length-r.party.length?` The ${r.all.length-r.party.length} in the boxes are not shown here.`:''}`); }

// ----- header upload: find the guide for this save and open it there
document.addEventListener('click',e=>{ if(e.target.closest('#hdrsave')){ const f=$('#hdrsavefile'); if(f){ f.value=''; f.click(); } } });
document.addEventListener('change',e=>{ const t=e.target; if(t.id!=='hdrsavefile') return; const file=t.files&&t.files[0]; if(!file||!window.PGSave) return; const r=new FileReader(); r.onload=()=>{ const det=PGSave.detect(r.result); if(det.error){ alert(det.error); return; } dexSavePick(det, r.result, file.name); }; r.readAsArrayBuffer(file); });
function dexSavePick(det, buf, name){ const list=PGSave.match(det); const old=$('#savepick'); if(old) old.remove(); const box=document.createElement('div'); box.id='savepick';
  box.innerHTML=`<div class="sp-card"><h3>This save is from ${esc(det.r.base)}</h3><p>${list.length?'Pick the game it belongs to and its guide opens with your run and trainer filled in.':'None of the game guides is for this game yet.'}</p>${list.map(g=>`<button class="btn${g.exact?' primary':''}" type="button" data-sg="${g.path}">${esc(g.name)}${g.exact?'':' <small class="muted">· less likely</small>'}${g.custom?' <small class="muted">· save files not supported yet</small>':''}</button>`).join('')}<button class="btn" type="button" data-sg="dex">Make a trainer here in the Pokédex instead</button><button class="btn" type="button" data-sg="">Cancel</button></div>`;
  document.body.appendChild(box); box.addEventListener('click',e=>{ const b=e.target.closest('[data-sg]'); if(!b){ if(e.target===box) box.remove(); return; } const p=b.dataset.sg; box.remove(); if(!p) return; if(p==='dex'){ dexSaveTrainer(det.r); go('#team'); return; } try{ PGSave.stash(buf,name); }catch(err){ alert('The save file could not be carried over. Open that guide and use its Load save file button.'); return; } location.href=p; }); }
