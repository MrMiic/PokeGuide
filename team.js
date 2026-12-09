/* PokeGuide — My team + VS (ported from the Quetzal guide). Uses globals from app.js. Saved in localStorage 'pokeguide-trainers'. */
'use strict';
const TR = self.DEX_TRAINERS || {chars:[], char_img:{}, gyms:{}};
const CI2 = TR.char_img; const CHARS2 = TR.chars.filter(c=>CI2[c]);
const NATURES = {Hardy:[null,null],Lonely:['atk','def'],Brave:['atk','spe'],Adamant:['atk','spa'],Naughty:['atk','spd'],Bold:['def','atk'],Docile:[null,null],Relaxed:['def','spe'],Impish:['def','spa'],Lax:['def','spd'],Timid:['spe','atk'],Hasty:['spe','def'],Serious:[null,null],Jolly:['spe','spa'],Naive:['spe','spd'],Modest:['spa','atk'],Mild:['spa','def'],Quiet:['spa','spe'],Bashful:[null,null],Rash:['spa','spd'],Calm:['spd','atk'],Gentle:['spd','def'],Sassy:['spd','spe'],Careful:['spd','spa'],Quirky:[null,null]};
const SKEY=['hp','atk','def','spa','spd','spe'];
const pretty = c => c ? c.charAt(0)+c.slice(1).toLowerCase() : '';
let DB = { trainers:[], current:null };
function cleanDB(d){ const tr=(Array.isArray(d.trainers)?d.trainers:[]).filter(x=>x&&typeof x==='object').slice(0,20).map(x=>({id:x.id, name:String(x.name||'').slice(0,12), char:String(x.char||''), card:(x.card&&typeof x.card==='object')?{text:String(x.card.text||''),tid:+x.card.tid||0}:null, slots:(Array.isArray(x.slots)?x.slots:[]).filter(s=>s&&typeof s==='object'&&typeof s.slug==='string').slice(0,6).map(s=>({slug:s.slug, lvl:Math.max(1,Math.min(100,+s.lvl||50)), nature:String(s.nature||'Hardy'), ability:String(s.ability||''), item:String(s.item||''), moves:(Array.isArray(s.moves)?s.moves:[]).slice(0,4).map(m=>String(m||'')), shiny:!!s.shiny}))})); return {trainers:tr, current:d.current}; }
try { const t=JSON.parse(localStorage.getItem('pokeguide-trainers')||'null'); if(t && t.trainers) DB=cleanDB(t); } catch(e){}
const cur = () => DB.trainers.find(t=>t.id===DB.current) || null;
function saveDB(){ try{ localStorage.setItem('pokeguide-trainers', JSON.stringify(DB)); }catch(e){} }
let wiz = { open:false, name:'', char:'', editing:null }; let pendingAdd = null;
function natureText(n){ const [up,down]=NATURES[n]||[null,null]; if(!up) return 'Neutral nature: no stat changes.'; const L={atk:'Attack',def:'Defense',spa:'Sp. Atk',spd:'Sp. Def',spe:'Speed'}; return `+10% ${L[up]}, −10% ${L[down]}.`; }
function calcStats(b, lvl, nature){ const out={}; const [up,down]=NATURES[nature]||[null,null]; SKEY.forEach((k,i)=>{ if(k==='hp'){ out.hp=Math.floor((2*b[0]+31)*lvl/100)+lvl+10; return; } out[k]=Math.floor((Math.floor((2*b[i]+31)*lvl/100)+5)*(k===up?1.1:k===down?0.9:1)); }); return out; }
function spOf(slug){ const pk=POKE[slug]; return pk ? SPECIES[pk.species-1] : null; }
function tabLabel(){ const t=document.querySelector('.tab[data-tab="team"]'); const c=cur(); if(t) t.textContent = c && c.slots.length ? `My team (${c.slots.length})` : 'My team'; }
function addToTeam(slug){ const c=cur(); if(!c){ pendingAdd=slug; go('#team'); return; }
  if(c.slots.length>=6) return; const pk=POKE[slug]; if(!pk) return;
  c.slots.push({slug, lvl:50, nature:'Hardy', ability:(pk.abilities[0]||[''])[0], item:'', moves:[], shiny:false}); saveDB(); tabLabel();
  if(state.tab==='team'){ drawSlots(); const el=document.querySelectorAll('#slots .slot')[c.slots.length-1]; if(el){ el.classList.add('flash'); el.scrollIntoView({behavior:'smooth',block:'nearest'}); } } }
function slotHtml(s,i){ const pk=POKE[s.slug]; if(!pk) return ''; const sp=spOf(s.slug); const st=calcStats(pk.stats,s.lvl,s.nature);
  const learn=pk.learn||POKE[sp.forms[0]].learn||{level:[],tm:[],egg:[],tutor:[]}; const lv=learn.level.filter(m=>m[0]<=s.lvl); const extra=[...new Set([...learn.tm,...learn.egg,...learn.tutor])].sort();
  const mvOpts=k=>`<option value="">— move ${k+1} —</option>${s.moves[k]&&!lv.some(m=>m[1]===s.moves[k])&&!extra.includes(s.moves[k])?`<option value="${esc(s.moves[k])}" selected>${(MOVES[s.moves[k]]||{name:title(s.moves[k])}).name} (from your save)</option>`:''}<optgroup label="Level-up (≤ Lv ${s.lvl})">${lv.map(m=>`<option value="${m[1]}"${s.moves[k]===m[1]?' selected':''}>${(MOVES[m[1]]||{name:title(m[1])}).name} (Lv ${m[0]||1})</option>`).join('')}</optgroup><optgroup label="TM / egg / tutor">${extra.map(m=>`<option value="${m}"${s.moves[k]===m?' selected':''}>${(MOVES[m]||{name:title(m)}).name}</option>`).join('')}</optgroup>`;
  const mvRows=[0,1,2,3].map(k=>{ const mv=s.moves[k]; const d=mv?MOVES[mv]:null;
    return `<div class="mvrow"><select data-slot="${i}" data-mv="${k}">${mvOpts(k)}</select>${d?`${typeChip(d.type)}<span class="cls ${d.cls}">${T(d.cls)}</span><span class="pw">${d.power?'Power '+d.power:'<small>status</small>'}${d.power&&pk.types.includes(d.type)?' <small>STAB</small>':''}</span><button class="mvinfo" data-mv="${mv}" title="More about this move">?</button>`:''}</div>${d?`<div class="abdesc mvdesc">${esc(d.effect)}${d.acc?` · Accuracy ${d.acc}`:''}${d.pp?` · PP ${d.pp}`:''}</div>`:''}`; }).join('');
  const itemOpts='<option value="">no item</option>'+Object.keys(ITEMS).filter(n=>ITEMS[n].cat==='Held items'||ITEMS[n].cat==='Berries'||ITEMS[n].cat==='Mega stones'||ITEMS[n].cat==='Z-Crystals').sort().map(n=>`<option value="${esc(n)}"${s.item===n?' selected':''}>${esc(n)}</option>`).join('');
  const abOpts=pk.abilities.map(([a,h])=>`<option value="${a}"${(s.ability||pk.abilities[0][0])===a?' selected':''}>${(ABIL[a]||{name:title(a)}).name}${h?' (hidden)':''}</option>`).join('');
  const abd=(ABIL[s.ability||pk.abilities[0][0]]||{}).effect||'';
  const stats=`<div class="stats">${pk.stats.map((v,j)=>`<div class="st"><span class="l">${STAT[j]}</span><span class="v">${v}</span><span class="b"><i style="width:${Math.min(v,255)/2.55}%;background:${SC[j]}"></i></span></div>`).join('')}<div class="st tot"><span class="l">Total</span><span class="v">${pk.stats.reduce((a,b)=>a+b)}</span><span class="b"></span></div></div><div class="gmeta" style="margin-top:4px">At Lv ${s.lvl} (${s.nature}, perfect IVs): ${SKEY.map((k,j)=>`${STAT[j]} <b>${st[k]}</b>`).join(' · ')}</div>`;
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
function drawVS(){ const box=$('#vsbox'); const c=cur(); if(!box||!c) return;
  if(!vs.opp){ const first=Object.keys(TR.gyms).filter(k=>TR.gyms[k].region==='Kanto'&&TR.gyms[k].group==='Gym leaders').sort((a,b)=>TR.gyms[a].order-TR.gyms[b].order)[0]; vs.opp=first||''; }
  const head=`<div class="vsrow"><select id="vsopp">${vsOpts()}</select></div>`;
  const O=oppTeam(); if(!O){ box.innerHTML=head+'<p class="note">No opponent data.</p>'; bindVS(); return; }
  if(!c.slots.length){ box.innerHTML=head+'<p class="note">Add Pokémon to your team first.</p>'; bindVS(); return; }
  const mine=c.slots.map(s=>{ const pk=POKE[s.slug]; const sp=spOf(s.slug); const atk=[...new Set(s.moves.map(m=>MOVES[m]).filter(d=>d&&d.power>0).map(d=>T(d.type)))]; return {name:formLabel(pk,sp), slug:s.slug, types:pk.types.map(T), atk: atk.length?atk:pk.types.map(T), fromMoves: atk.length>0}; });
  const th=mine.map(m=>`<th><button class="plainbtn" data-go="${m.slug}"><img src="${img(m.slug)}" alt="">${esc(m.name)}</button></th>`).join('');
  const rows=O.mons.map(om=>{ const cells=mine.map(m=>{ const up=Math.max(...m.atk.map(t=>effOf(t,om.types)),0); const down=om.atk.length?Math.max(...om.atk.map(t=>effOf(T(t),m.types))):1; const cls = up>=2&&down<2?'g':down>=2&&up<2?'r':up>=2&&down>=2?'a':''; return `<td class="c ${cls}" title="${esc(m.name)} hits ${esc(om.name)} for ${mult(up)}; ${esc(om.name)} hits ${esc(m.name)} for ${mult(down)}"><b>${mult(up)}</b><i>takes ${mult(down)}</i></td>`; }).join('');
    const sprite = om.slug && POKE[om.slug] ? `<img src="${img(om.slug)}" alt="">` : '';
    return `<tr><td class="opp">${om.slug&&POKE[om.slug]?`<button class="plainbtn" data-go="${om.slug}">${sprite}${esc(om.name)}</button>`:esc(om.name)}<small>Lv ${om.lvl} · ${om.types.map(T).join('/')}</small></td>${cells}</tr>`; }).join('');
  box.innerHTML=head+`<div class="gmeta" style="margin-bottom:6px">${O.img?`<img src="${O.img}" alt="" style="height:40px;vertical-align:middle;margin-right:6px">`:''}<b>${esc(O.label)}</b> · ${O.mons.length} Pokémon</div><div class="vswrap vs"><table><thead><tr><th style="text-align:left">Their Pokémon</th>${th}</tr></thead><tbody>${rows}</tbody></table></div>
    <div class="vskey"><span style="background:rgba(46,125,50,.22)">green</span>you hit super effective, they don't · <span style="background:rgba(198,40,40,.22)">red</span>they hit you super effective, you don't · <span style="background:rgba(239,108,0,.22)">orange</span>both. Big number = your best damage multiplier (from the attacking moves you chose, or your own types when none are set); small = the best their moves do to you.${mine.some(m=>!m.fromMoves)?' Set attacking moves for a more exact picture.':''}</div>`;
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
    return {slug, lvl:Math.max(1,Math.min(100,m.level||1)), nature:m.natureName||'Hardy', ability:ability||'', item:'', moves:(m.moves||[]).map(dexMoveSlug).filter(Boolean).slice(0,4), shiny:!!m.shiny}; }).filter(Boolean).slice(0,6);
  const card={text:`${r.base} · ID ${String(t.tid).padStart(5,'0')} · ${t.badges} badge${t.badges===1?'':'s'} · ${t.hours}h ${String(t.minutes).padStart(2,'0')}m${t.money!=null?' · $'+t.money.toLocaleString('en'):''} · ${t.dexCaught} caught`, tid:t.tid};
  const name=String(t.name||'Trainer').slice(0,12); const ex=DB.trainers.find(x=>x.card&&x.card.tid===t.tid&&x.name===name);
  if(ex){ ex.slots=slots; ex.card=card; DB.current=ex.id; } else { const id=Date.now(); DB.trainers.push({id,name,char,slots,card}); DB.current=id; }
  wiz={open:false,name:'',char:'',editing:null}; saveDB(); tabLabel(); if(typeof render==='function') render(); else teamPanel();
  alert(`${name}'s save (${r.base}): ${slots.length} Pokémon from the party added to your team.${r.all.length-r.party.length?` The ${r.all.length-r.party.length} in the boxes are not shown here.`:''}`); }
