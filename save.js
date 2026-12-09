/* PokeGuide save reader: GBA (Ruby/Sapphire/Emerald/FireRed/LeafGreen bases) and DS (Diamond/Pearl/Platinum, HeartGold/SoulSilver, Black/White, Black 2/White 2 bases).
   Reads a save file in the browser and returns the trainer, the party and the PC boxes. Nothing leaves the browser.
   Offsets follow PKHeX and the pret decompilations. Species ids are the game's own ids; the caller maps them to Pokémon. */
window.PGSave = (() => {
const NATURES = ['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'];
const u8 = (b, o) => b[o];
const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const pop = n => { let c = 0; while (n) { c += n & 1; n >>>= 1; } return c; };
const bits = (b, o, n) => { let c = 0; for (let i = 0; i < n; i++) c += pop(b[o + i]); return c; };
function crc16(b, o, n) { let c = 0xFFFF; for (let i = 0; i < n; i++) { c ^= b[o + i] << 8; for (let k = 0; k < 8; k++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c; }

// ---------- location names ----------
const rng = (p, a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(p + i); return o; };
const LOC4 = ['Mystery Zone','Twinleaf Town','Sandgem Town','Floaroma Town','Solaceon Town','Celestic Town','Jubilife City','Canalave City','Oreburgh City','Eterna City','Hearthome City','Pastoria City','Veilstone City','Sunyshore City','Snowpoint City','Pokémon League']
  .concat(rng('Route ', 201, 230))
  .concat(['Oreburgh Mine','Valley Windworks','Eterna Forest','Fuego Ironworks','Mt. Coronet','Spear Pillar','Great Marsh','Solaceon Ruins','Victory Road','Pal Park','Amity Square','Ravaged Path','Floaroma Meadow','Oreburgh Gate','Fullmoon Island','Sendoff Spring','Turnback Cave','Flower Paradise','Snowpoint Temple','Wayward Cave','Ruin Maniac Cave','Maniac Tunnel','Trophy Garden','Iron Island','Old Chateau','Galactic HQ','Verity Lakefront','Valor Lakefront','Acuity Lakefront','Spring Path','Lake Verity','Lake Valor','Lake Acuity','Newmoon Island','Battle Tower','Fight Area','Survival Area','Resort Area','Stark Mountain','Seabreak Path','Hall of Origin','Verity Cavern','Valor Cavern','Acuity Cavern','Jubilife TV','Pokétch Co.','GTS','Trainers’ School','Mining Museum','Flower Shop','Cycle Shop','Contest Hall','Poffin House','Foreign Building','Pokémon Day Care','Veilstone Store','Game Corner','Canalave Library','Vista Lighthouse','Sunyshore Market','Pokémon Mansion','Footstep House','Café','Grand Lake','Restaurant','Battle Park','Battle Frontier','Battle Factory','Battle Castle','Battle Arcade','Battle Hall','Distortion World','Global Terminal','Villa','Battleground','Rotom’s Room','T.G. Eterna Bldg','Iron Ruins','Iceberg Ruins','Rock Peak Ruins'])
  .concat(['New Bark Town','Cherrygrove City','Violet City','Azalea Town','Cianwood City','Goldenrod City','Olivine City','Ecruteak City','Mahogany Town','Lake of Rage','Blackthorn City','Mt. Silver','Pallet Town','Viridian City','Pewter City','Cerulean City','Lavender Town','Vermilion City','Celadon City','Fuchsia City','Cinnabar Island','Indigo Plateau','Saffron City'])
  .concat(rng('Route ', 1, 48))
  .concat(['Diglett’s Cave','Mt. Moon','Cerulean Cave','Rock Tunnel','Power Plant','Safari Zone','Seafoam Islands','Sprout Tower','Bell Tower','Burned Tower','National Park','Radio Tower','Ruins of Alph','Union Cave','Slowpoke Well','Lighthouse','Team Rocket HQ','Ilex Forest','Goldenrod Tunnel','Mt. Mortar','Ice Path','Whirl Islands','Mt. Silver Cave','Dark Cave','Victory Road','Dragon’s Den','Tohjo Falls','Viridian Forest','Pokéathlon Dome','S.S. Aqua','Safari Zone Gate','Cliff Cave','Frontier Access','Bellchime Trail','Sinjoh Ruins','Embedded Tower','Pokéwalker','Cliff Edge Gate']);
const LOC4X = { 2000:'Day-Care Couple', 2001:'Link trade', 2002:'Link trade', 2003:'Kanto', 2004:'Johto', 2005:'Hoenn', 2006:'Sinnoh', 2008:'Distant land', 2009:'Traveling Man', 2010:'Riley', 2011:'Cynthia', 2012:'Mystery Zone', 2013:'Mr. Pokémon', 2014:'Primo' };
const LOC5 = ['','Mystery Zone','Faraway place','Entralink','Nuvema Town','Accumula Town','Striaton City','Nacrene City','Castelia City','Nimbasa City','Driftveil City','Mistralton City','Icirrus City','Opelucid City']
  .concat(rng('Route ', 1, 18))
  .concat(['Dreamyard','Pinwheel Forest','Desert Resort','Relic Castle','PWT','Chargestone Cave','Twist Mountain','Dragonspiral Tower','Victory Road','Lacunosa Town','Undella Town','Anville Town','Pokémon League','N’s Castle','Royal Unova','Gear Station','Battle Subway','Musical Theater','Black City','White Forest','Unity Tower','Wellspring Cave','Mistralton Cave','Rumination Field','Celestial Tower','Moor of Icirrus','Shopping Mall','Challenger’s Cave','Poké Transfer Lab','Giant Chasm','Liberty Garden','P2 Laboratory','Skyarrow Bridge','Driftveil Drawbridge','Tubeline Bridge','Village Bridge','Marvelous Bridge','Entralink','Abundant Shrine','Undella Bay','Lostlorn Forest','Trial Chamber','Guidance Chamber','Entree Forest'])
  .concat(['Nimbasa City','Driftveil City','Mistralton City','Icirrus City','Opelucid City','Nuvema Town','White Forest','Black City','Cold Storage','Chargestone Cave','Twist Mountain','Dragonspiral Tower','Giant Chasm','Driftveil Drawbridge','Tubeline Bridge','Village Bridge','Marvelous Bridge','Route 5','Route 6','Route 7','Route 8','Route 9','Route 11','Route 12','Route 13','Route 14','Route 15','Route 16','Lacunosa Town','Undella Town'])
  .concat(['Accumula Gate','Undella Gate','Nacrene Gate','Castelia Gate','Nimbasa Gate','Opelucid Gate','Black Gate','White Gate','Bridge Gate','Route Gate','Abyssal Ruins','Aspertia City','Virbank City','Humilau City','Pokéstar Studios','Join Avenue','Floccesy Town','Lentimas Town','Route 19','Route 20','Route 21','Route 22','Route 23','Castelia Sewers','Floccesy Ranch','Virbank Complex','Reversal Mountain','Strange House','Victory Road','Plasma Frigate','Relic Passage','Clay Tunnel','','White Treehollow','Black Tower','Seaside Cave','Cave of Being','Hidden Grotto','Marine Tube','Virbank Gate','Aspertia Gate','Nature Preserve','Medal Office','Underground Ruins','Rock Peak Chamber','Iceberg Chamber','Iron Chamber','Pledge Grove']);
const LOC5X = { 30001:'Poké Transfer', 30002:'Link trade', 30003:'Link trade', 30004:'Kanto', 30005:'Johto', 30006:'Hoenn', 30007:'Sinnoh', 30008:'Distant land', 30014:'Entralink', 30015:'Pokémon Dream Radar', 60001:'Stranger', 60002:'Day-Care Couple', 60003:'Pokémon Breeder' };
function locName(gen, id, game) {
  if (gen === 5) return id in LOC5X ? LOC5X[id] : (id >= 40000 ? 'Event' : (LOC5[id] || ''));
  if (gen === 4) { if (id === 36 && game !== 'B2W2') return 'Cold Storage'; return id in LOC4X ? LOC4X[id] : (id >= 3000 ? 'Event' : (LOC4[id] || '')); }
  if (gen === 3) return G3.loc(game, id);
  return '';
}

// ---------- gen 4 text ----------
const G4PUNCT = { 0x19F:'Œ',0x1A0:'œ',0x1A1:'Ş',0x1A2:'ş',0x1A3:'ª',0x1A4:'º',0x1A8:'$',0x1A9:'¡',0x1AA:'¿',0x1AB:'!',0x1AC:'?',0x1AD:',',0x1AE:'.',0x1AF:'…',0x1B0:'·',0x1B1:'/',0x1B2:'‘',0x1B3:'’',0x1B4:'“',0x1B5:'”',0x1B6:'„',0x1B7:'«',0x1B8:'»',0x1B9:'(',0x1BA:')',0x1BB:'♂',0x1BC:'♀',0x1BD:'+',0x1BE:'-',0x1BF:'*',0x1C0:'#',0x1C1:'=',0x1C2:'&',0x1C3:'~',0x1C4:':',0x1C5:';',0x1D0:'@',0x1D1:'♪',0x1D2:'%',0x1DE:' ',0x1E9:'_',0xE000:' ' };
function g4char(v) {
  if (v >= 0x121 && v <= 0x12A) return String.fromCharCode(48 + v - 0x121);
  if (v >= 0x12B && v <= 0x144) return String.fromCharCode(65 + v - 0x12B);
  if (v >= 0x145 && v <= 0x15E) return String.fromCharCode(97 + v - 0x145);
  if (v >= 0x15F && v <= 0x19E) return String.fromCharCode(0xC0 + v - 0x15F);
  if (v >= 0xA2 && v <= 0xAB) return String.fromCharCode(48 + v - 0xA2);
  if (v >= 0xAC && v <= 0xC5) return String.fromCharCode(65 + v - 0xAC);
  if (v >= 0xC6 && v <= 0xDF) return String.fromCharCode(97 + v - 0xC6);
  if (v === 1) return ' ';
  return G4PUNCT[v] || '?';
}
function str4(b, o, max) { let s = ''; for (let i = 0; i < max; i++) { const v = u16(b, o + i * 2); if (v === 0xFFFF || v === 0) break; s += g4char(v); } return s; }
function str5(b, o, max) { let s = ''; for (let i = 0; i < max; i++) { const v = u16(b, o + i * 2); if (v === 0xFFFF || v === 0) break; s += v === 0x246D ? '♂' : v === 0x246E ? '♀' : String.fromCharCode(v); } return s; }

// ---------- gen 4/5 Pokémon ----------
const SHUF45 = [[0,1,2,3],[0,1,3,2],[0,2,1,3],[0,3,1,2],[0,2,3,1],[0,3,2,1],[1,0,2,3],[1,0,3,2],[2,0,1,3],[3,0,1,2],[2,0,3,1],[3,0,2,1],[1,2,0,3],[1,3,0,2],[2,1,0,3],[3,1,0,2],[2,3,0,1],[3,2,0,1],[1,2,3,0],[1,3,2,0],[2,1,3,0],[3,1,2,0],[2,3,1,0],[3,2,1,0]];
function lcg(d, a, e, seed) { for (let i = a; i + 1 < e; i += 2) { seed = (Math.imul(0x41C64E6D, seed) + 0x6073) >>> 0; const x = seed >>> 16; d[i] ^= x & 0xFF; d[i + 1] ^= (x >> 8) & 0xFF; } }
function decrypt45(src, o, len) {
  const d = new Uint8Array(src.subarray(o, o + len)); const pid = u32(d, 0), chk = u16(d, 6);
  lcg(d, 8, 136, chk); if (len > 136) lcg(d, 136, len, pid);
  const sv = (pid >>> 13) & 31, row = SHUF45[sv % 24], out = new Uint8Array(d);
  for (let blk = 0; blk < 4; blk++) out.set(d.subarray(8 + 32 * row[blk], 40 + 32 * row[blk]), 8 + 32 * blk);
  return out;
}
function pk45(src, o, gen, party, game) {
  const len = party ? (gen === 5 ? 220 : 236) : 136; const d = decrypt45(src, o, len);
  const species = u16(d, 8); if (!species) return null;
  let sum = 0; for (let i = 8; i < 136; i += 2) sum = (sum + u16(d, i)) & 0xFFFF;
  const pid = u32(d, 0), tid = u16(d, 0x0C), sid = u16(d, 0x0E), iv = u32(d, 0x38), b40 = d[0x40];
  const m = {
    gen, species, pid, item: u16(d, 0x0A), tid, sid, exp: u32(d, 0x10), friendship: d[0x14], abilityId: d[0x15],
    moves: [u16(d, 0x28), u16(d, 0x2A), u16(d, 0x2C), u16(d, 0x2E)].filter(x => x),
    ivs: [iv & 31, (iv >>> 5) & 31, (iv >>> 10) & 31, (iv >>> 20) & 31, (iv >>> 25) & 31, (iv >>> 15) & 31],
    isEgg: !!((iv >>> 30) & 1), nicknamed: !!((iv >>> 31) & 1),
    fateful: !!(b40 & 1), gender: (b40 >> 1) & 3, form: b40 >> 3,
    nick: gen === 5 ? str5(d, 0x48, 10) : str4(d, 0x48, 10),
    otName: gen === 5 ? str5(d, 0x68, 7) : str4(d, 0x68, 7),
    version: d[0x5F], otGender: d[0x84] >> 7, metLevel: d[0x84] & 0x7F,
    shiny: ((tid ^ sid ^ (pid >>> 16) ^ (pid & 0xFFFF)) < 8), checksumOk: sum === u16(d, 6), hiddenAbility: false,
  };
  m.evs = [d[0x18], d[0x19], d[0x1A], d[0x1C], d[0x1D], d[0x1B]]; // HP Atk Def SpA SpD Spe
  if (gen === 5) { m.nature = d[0x41]; m.hiddenAbility = !!(d[0x42] & 1); m.metLoc = u16(d, 0x80); m.eggLoc = u16(d, 0x7E); m.ball = d[0x83]; }
  else { m.nature = pid % 25; m.metLoc = u16(d, 0x46) || u16(d, 0x80); m.eggLoc = u16(d, 0x44) || u16(d, 0x7E); m.ball = (game === 'HGSS' && d[0x86]) ? d[0x86] : d[0x83]; }
  m.natureName = NATURES[m.nature] || 'Hardy'; m.metLocName = locName(gen, m.metLoc, game);
  if (party) { m.level = d[0x8C]; m.hp = u16(d, 0x8E); m.stats = [u16(d, 0x90), u16(d, 0x92), u16(d, 0x94), u16(d, 0x98), u16(d, 0x9A), u16(d, 0x96)]; }
  return m;
}

// ---------- gen 4 ----------
const G4GAMES = [ { key:'DP', gen:0xC100, sto:0x121E0, stoStart:0xC100, foot:0x14, t1:0x64, party:0x98, dex:0x12DC, boxOff:4, boxStride:0xFF0, boxNames:0x11EE4, curBox:0 },
  { key:'Pt', gen:0xCF2C, sto:0x121E4, stoStart:0xCF2C, foot:0x14, t1:0x68, party:0xA0, dex:0x1328, boxOff:4, boxStride:0xFF0, boxNames:0x11EE4, curBox:0 },
  { key:'HGSS', gen:0xF628, sto:0x12310, stoStart:0xF700, foot:0x10, t1:0x64, party:0x98, dex:0x12B8, boxOff:0, boxStride:0x1000, boxNames:0x12008, curBox:0x12000 } ];
function footerOk(b, start, len) { if (start + len > b.length) return false; return u32(b, start + len - 0xC) === len && [0x20060623, 0x20070903].includes(u32(b, start + len - 8)); }
function pickCopy(b, start, len, foot) {
  const ok0 = footerOk(b, start, len), ok1 = footerOk(b, start + 0x40000, len); if (ok0 !== ok1) return ok0 ? 0 : 1; if (!ok0) return -1;
  const c0 = u32(b, start + len - foot), c1 = u32(b, start + 0x40000 + len - foot);
  if (c0 === 0xFFFFFFFF && c1 !== 0xFFFFFFFE) return 1; if (c1 === 0xFFFFFFFF && c0 !== 0xFFFFFFFE) return 0; return c1 > c0 ? 1 : 0;
}
function parseG4(b) {
  const G = G4GAMES.find(g => footerOk(b, 0, g.gen) || footerOk(b, 0x40000, g.gen)); if (!G) return null;
  const gi = pickCopy(b, 0, G.gen, G.foot), si = pickCopy(b, G.stoStart, G.sto, G.foot); if (gi < 0) return null;
  const g = gi ? 0x40000 : 0, s = (si > 0 ? 0x40000 : 0) + G.stoStart; const t = G.t1;
  const out = { gen: 4, game: G.key, base: { DP:'Pokémon Diamond / Pearl', Pt:'Pokémon Platinum', HGSS:'Pokémon HeartGold / SoulSilver' }[G.key], warn: [], party: [], boxes: [] };
  out.trainer = { name: str4(b, g + t, 7), tid: u16(b, g + t + 0x10), sid: u16(b, g + t + 0x12), money: u32(b, g + t + 0x14), gender: b[g + t + 0x18] ? 'F' : 'M',
    badges: pop(b[g + t + 0x1A]) + (G.key === 'HGSS' ? pop(b[g + t + 0x1F]) : 0), hours: u16(b, g + t + 0x22), minutes: b[g + t + 0x24], dexCaught: bits(b, g + G.dex + 4, 0x40), dexSeen: bits(b, g + G.dex + 0x44, 0x40) };
  const n = Math.min(6, b[g + G.party - 4]); for (let i = 0; i < n; i++) { const m = pk45(b, g + G.party + 236 * i, 4, true, G.key); if (m) out.party.push(m); }
  if (si < 0) { out.warn.push('The PC boxes could not be read.'); return out; }
  for (let bx = 0; bx < 18; bx++) { const box = { name: str4(b, s + G.boxNames + bx * 40, 10) || 'Box ' + (bx + 1), mons: [] };
    for (let sl = 0; sl < 30; sl++) { const m = pk45(b, s + G.boxOff + bx * G.boxStride + sl * 136, 4, false, G.key); if (m) { m.slot = sl; box.mons.push(m); } } out.boxes.push(box); }
  out.currentBox = b[s + G.curBox];
  return out;
}

// ---------- gen 5 ----------
function parseG5(b) {
  const V = [ { key:'B2W2', main:0x26000, chk:0x94, misc:0x21100, dex:0x21400 }, { key:'BW', main:0x24000, chk:0x8C, misc:0x21200, dex:0x21600 } ];
  let G = null, base = 0;
  for (const v of V) { for (const off of [0, v.main]) { const f = off + v.main - 0x100; if (f + v.chk + 2 <= b.length && crc16(b, f, v.chk) === u16(b, f + v.chk + 0xE)) { if (!G) { G = v; base = off; } else if (G === v && off !== base) { /* second copy exists: keep copy 0 like PKHeX */ } } } if (G) break; }
  if (!G) return null;
  const out = { gen: 5, game: G.key, base: G.key === 'B2W2' ? 'Pokémon Black 2 / White 2' : 'Pokémon Black / White', warn: [], party: [], boxes: [] };
  const t = base + 0x19400;
  out.trainer = { name: str5(b, t + 4, 7), tid: u16(b, t + 0x14), sid: u16(b, t + 0x16), gender: b[t + 0x21] ? 'F' : 'M', hours: u16(b, t + 0x24), minutes: b[t + 0x26],
    money: u32(b, base + G.misc), badges: pop(b[base + G.misc + 4]), dexCaught: bits(b, base + G.dex + 8, 0x54), dexSeen: bits(b, base + G.dex + 0x5C, 0x54), version: b[t + 0x1F] };
  const n = Math.min(6, b[base + 0x18E04]); for (let i = 0; i < n; i++) { const m = pk45(b, base + 0x18E08 + 220 * i, 5, true, G.key); if (m) out.party.push(m); }
  for (let bx = 0; bx < 24; bx++) { const box = { name: str5(b, base + 4 + 0x28 * bx, 10) || 'Box ' + (bx + 1), mons: [] };
    for (let sl = 0; sl < 30; sl++) { const m = pk45(b, base + 0x400 + bx * 0x1000 + sl * 136, 5, false, G.key); if (m) { m.slot = sl; box.mons.push(m); } } out.boxes.push(box); }
  out.currentBox = b[base];
  return out;
}

const G3 = {};
// ---------- gen 3 ----------
const G3CH = (() => { const t = new Array(256).fill('?'); const set = (o, s) => { for (let i = 0; i < s.length; i++) t[o + i] = s[i]; };
  set(0x00, ' '); set(0x01, 'ÀÁÂÇÈÉÊËÌ'); set(0x0B, 'ÎÏÒÓÔŒÙÚÛÑßàá'); set(0x19, 'çèéêëì'); set(0x20, 'îïòóôœùúûñºª'); set(0x2D, '&+'); t[0x35] = '='; t[0x36] = ';';
  t[0x51] = '¿'; t[0x52] = '¡'; t[0x5A] = 'Í'; t[0x5B] = '%'; t[0x5C] = '('; t[0x5D] = ')'; t[0x68] = 'â'; t[0x6F] = 'í'; t[0x85] = '<'; t[0x86] = '>';
  set(0xA1, '0123456789'); set(0xAB, '!?.-·'); t[0xB0] = '…'; t[0xB1] = '“'; t[0xB2] = '”'; t[0xB3] = '‘'; t[0xB4] = '’'; t[0xB5] = '♂'; t[0xB6] = '♀'; t[0xB7] = '$'; t[0xB8] = ','; t[0xB9] = '×'; t[0xBA] = '/';
  set(0xBB, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'); set(0xD5, 'abcdefghijklmnopqrstuvwxyz'); t[0xF0] = ':'; set(0xF1, 'ÄÖÜäöü'); return t; })();
function str3(b, o, n) { let s = ''; for (let i = 0; i < n; i++) { const c = b[o + i]; if (c === 0xFF) break; s += G3CH[c]; } return s.replace(/\?+$/, m => m); }
const HOENN_IDX = [252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,267,268,269,270,271,272,273,274,275,290,291,292,276,277,285,286,327,278,279,283,284,320,321,300,301,352,343,344,299,324,302,339,340,370,341,342,349,350,318,319,328,329,330,296,297,309,310,322,323,363,364,365,331,332,361,362,337,338,298,325,326,311,312,303,307,308,333,334,360,355,356,315,287,288,289,316,317,357,293,294,295,366,367,368,359,353,354,336,335,369,304,305,306,351,313,314,345,346,347,348,280,281,282,371,372,373,374,375,376,377,378,379,382,383,384,380,381,385,386,358];
function g3nat(idx) { if (idx >= 1 && idx <= 251) return idx; if (idx >= 277 && idx <= 411) return HOENN_IDX[idx - 277]; return 0; }
const LOC3H = ['Littleroot Town','Oldale Town','Dewford Town','Lavaridge Town','Fallarbor Town','Verdanturf Town','Pacifidlog Town','Petalburg City','Slateport City','Mauville City','Rustboro City','Fortree City','Lilycove City','Mossdeep City','Sootopolis City','Ever Grande City'].concat(rng('Route ', 101, 134))
  .concat(['Underwater (Route 124)','Underwater (Route 126)','Underwater (Route 127)','Underwater (Route 128)','Underwater (Sootopolis)','Granite Cave','Mt. Chimney','Safari Zone','Battle Frontier','Petalburg Woods','Rusturf Tunnel','Abandoned Ship','New Mauville','Meteor Falls','Meteor Falls','Mt. Pyre','Aqua Hideout','Shoal Cave','Seafloor Cavern','Underwater (Seafloor Cavern)','Victory Road','Mirage Island','Cave of Origin','Southern Island','Fiery Path','Fiery Path','Jagged Pass','Jagged Pass','Sealed Chamber','Underwater (Route 134)','Scorched Slab','Island Cave','Desert Ruins','Ancient Tomb','Inside of Truck','Sky Pillar','Secret Base','Ferry']);
const LOC3K = ['Pallet Town','Viridian City','Pewter City','Cerulean City','Lavender Town','Vermilion City','Celadon City','Fuchsia City','Cinnabar Island','Indigo Plateau','Saffron City','Route 4','Route 10'].concat(rng('Route ', 1, 25))
  .concat(['Viridian Forest','Mt. Moon','S.S. Anne','Underground Path','Underground Path','Diglett’s Cave','Victory Road','Rocket Hideout','Silph Co.','Pokémon Mansion','Safari Zone','Pokémon League','Rock Tunnel','Seafoam Islands','Pokémon Tower','Cerulean Cave','Power Plant','One Island','Two Island','Three Island','Four Island','Five Island','Seven Island','Six Island','Kindle Road','Treasure Beach','Cape Brink','Bond Bridge','Three Isle Port','Sevii Isle 6','Sevii Isle 7','Sevii Isle 8','Sevii Isle 9','Resort Gorgeous','Water Labyrinth','Five Isle Meadow','Memorial Pillar','Outcast Island','Green Path','Water Path','Ruin Valley','Trainer Tower','Canyon Entrance','Sevault Canyon','Tanoby Ruins','Sevii Isle 22','Sevii Isle 23','Sevii Isle 24','Navel Rock','Mt. Ember','Berry Forest','Icefall Cave','Rocket Warehouse','Trainer Tower','Dotted Hole','Lost Cave','Pattern Bush','Altering Cave','Tanoby Chambers','Three Isle Path','Tanoby Key','Birth Island','Monean Chamber','Liptoo Chamber','Weepth Chamber','Dilford Chamber','Scufib Chamber','Rixy Chamber','Viapois Chamber','Ember Spa','Celadon Dept.']);
const LOC3E = ['Aqua Hideout','Magma Hideout','Mirage Tower','Birth Island','Faraway Island','Artisan Cave','Marine Cave','Underwater (Marine Cave)','Terra Cave','Underwater (Route 105)','Underwater (Route 125)','Underwater (Route 129)','Desert Underpass','Altering Cave','Navel Rock','Trainer Hill'];
G3.loc = (game, id) => { if (id === 0xFD) return 'Gift egg'; if (id === 0xFE) return 'In-game trade'; if (id === 0xFF) return 'Event'; if (id < 0x58) return LOC3H[id] || ''; if (id <= 0xC4) return LOC3K[id - 0x58] || ''; if (game !== 'FRLG' && id <= 0xD4) return LOC3E[id - 0xC5] || ''; return ''; };
const ORDER3 = SHUF45; // same 24 orderings: ORDER3[pid%24][position] = substructure type (0 growth, 1 attacks, 2 evs, 3 misc)
function pk3(src, o, party, hint) {
  const d = new Uint8Array(src.subarray(o, o + (party ? 100 : 80))); const pid = u32(d, 0), otid = u32(d, 4); if (!pid && !otid && !d[0x13]) return null;
  if (!(d[0x13] & 2) && !party) { /* no species flag: still try, some hacks do not set it */ }
  const key = pid ^ otid; for (let i = 0x20; i < 0x50; i += 4) { const v = u32(d, i) ^ key; d[i] = v & 255; d[i + 1] = (v >>> 8) & 255; d[i + 2] = (v >>> 16) & 255; d[i + 3] = (v >>> 24) & 255; }
  let sum = 0; for (let i = 0x20; i < 0x50; i += 2) sum = (sum + u16(d, i)) & 0xFFFF;
  const ord = ORDER3[pid % 24], pos = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) pos[ord[i]] = i;
  const G = 0x20 + 12 * pos[0], A = 0x20 + 12 * pos[1], E = 0x20 + 12 * pos[2], M = 0x20 + 12 * pos[3];
  const g0 = u32(d, G), g1 = u32(d, G + 4), orig = u16(d, M + 2), iv = u32(d, M + 4), rib = u32(d, M + 8);
  const sp16 = u16(d, G), exp32 = g1; const exp = hint === 'expansion' || hint === 'compressed';
  let layout = hint === 'compressed' ? 'compressed' : hint === 'cfru' ? 'vanilla' : ((sp16 > 2000 || exp32 > 2000000 || u16(d, G + 2) > 1500) ? 'compressed' : 'vanilla');
  const m = { gen: 3, pid, otid, tid: otid & 0xFFFF, sid: otid >>> 16, lang: d[0x12] & (layout === 'compressed' ? 7 : 255), isEgg: !!((iv >>> 30) & 1) || !!(d[0x13] & 4), badEgg: !!(d[0x13] & 1),
    nick: str3(d, 8, 10), otName: str3(d, 0x14, 7), checksumOk: sum === u16(d, 0x1C), layout,
    evs: [d[E], d[E + 1], d[E + 2], d[E + 4], d[E + 5], d[E + 3]], ivs: [iv & 31, (iv >>> 5) & 31, (iv >>> 10) & 31, (iv >>> 20) & 31, (iv >>> 25) & 31, (iv >>> 15) & 31],
    pokerus: d[M], metLoc: d[M + 1], metLevel: orig & 0x7F, metGame: (orig >>> 7) & 15, otGender: orig >>> 15, fateful: !!(rib >>> 31), ability: 0, hiddenAbility: false, friendship: d[G + 9] };
  if (layout === 'compressed') {
    m.species = g0 & 0x7FF; m.item = (g0 >>> 16) & 0x3FF; m.exp = g1 & 0x1FFFFF; m.ball = u16(d, G + 10) & 63;
    m.moves = [u16(d, A) & 0x7FF, u16(d, A + 2) & 0x7FF, u16(d, A + 4) & 0x7FF, u16(d, A + 6) & 0x7FF].filter(x => x);
    const nm = ((g1 >>> 21) & 255), nm2 = (u16(d, G + 10) >>> 6) & 255; if (nm && nm !== 0xFF) m.nick += G3CH[nm]; if (nm && nm !== 0xFF && nm2 && nm2 !== 0xFF) m.nick += G3CH[nm2];
    m.nature = (pid % 25) ^ ((d[0x12] >>> 3) & 31); m.ability = (rib >>> 29) & 3; m.hiddenAbility = m.ability === 2;
    m.shinyFlip = !!((u16(d, 0x1E) >>> 14) & 1);
  } else {
    m.species = sp16; m.item = u16(d, G + 2); m.exp = g1; m.moves = [u16(d, A), u16(d, A + 2), u16(d, A + 4), u16(d, A + 6)].filter(x => x);
    m.nature = pid % 25; const ab2 = (rib >>> 29) & 3; m.ball = ((orig >>> 11) & 15) || (u16(d, G + 10) & 31) || d[G + 10];
    if (exp) { m.ability = ab2; m.hiddenAbility = ab2 === 2; } else if (hint === 'cfru') { m.hiddenAbility = !!(iv >>> 31); m.ability = m.hiddenAbility ? 2 : (pid & 1); } else { m.ability = (iv >>> 31) & 1; }
  }
  m.shiny = (((otid >>> 16) ^ (otid & 0xFFFF) ^ (pid >>> 16) ^ (pid & 0xFFFF)) < 8) !== !!m.shinyFlip;
  m.natureName = NATURES[m.nature % 25]; m.gender = 3; // decided by the site from the gender ratio
  if (party) { m.level = d[0x54]; m.hp = u16(d, 0x56); m.stats = [u16(d, 0x58), u16(d, 0x5A), u16(d, 0x5C), u16(d, 0x60), u16(d, 0x62), u16(d, 0x5E)]; }
  return m;
}
// CFRU compressed box Pokémon (58 bytes, not encrypted)
function pk3c(src, o) {
  const d = src.subarray(o, o + 58); const pid = u32(d, 0), otid = u32(d, 4), species = u16(d, 0x1C); if (!species || !pid) return null;
  const mv = u32(d, 0x28), orig = u16(d, 0x36), iv = u32(d, 0x38);
  return { gen: 3, layout: 'cfru-box', pid, otid, tid: otid & 0xFFFF, sid: otid >>> 16, lang: d[0x12], nick: str3(d, 8, 10), otName: str3(d, 0x14, 7), species, item: u16(d, 0x1E), exp: u32(d, 0x20), friendship: d[0x25], ball: d[0x26],
    moves: [mv & 0x3FF, (mv >>> 10) & 0x3FF, (mv >>> 20) & 0x3FF, u16(d, 0x2C) & 0x3FF].filter(x => x), evs: [d[0x2E], d[0x2F], d[0x30], d[0x32], d[0x33], d[0x31]], pokerus: d[0x34], metLoc: d[0x35], metLevel: orig & 0x7F, metGame: (orig >>> 7) & 15, otGender: orig >>> 15,
    ivs: [iv & 31, (iv >>> 5) & 31, (iv >>> 10) & 31, (iv >>> 20) & 31, (iv >>> 25) & 31, (iv >>> 15) & 31], isEgg: !!((iv >>> 30) & 1), hiddenAbility: !!(iv >>> 31), ability: (iv >>> 31) ? 2 : (pid & 1), nature: pid % 25, natureName: NATURES[pid % 25], gender: 3,
    shiny: (((otid >>> 16) ^ (otid & 0xFFFF) ^ (pid >>> 16) ^ (pid & 0xFFFF)) < 8), checksumOk: true, uncertain: true };
}
function pk3q(d, o) { // Pokémon Quetzal: plain data, substructs in order, current HP in an 8-byte prefix
  const pid = u32(d, o), otid = u32(d, o + 4); if (!pid && !otid) return null; const G = o + 0x28, A = o + 0x34, E = o + 0x40, M = o + 0x4C;
  const species = u16(d, G) & 0x7FF; if (!species) return null; const iv = u32(d, M + 4), orig = u16(d, M + 2), rib = u32(d, M + 8);
  const m = { gen: 3, layout: 'quetzal', pid, otid, tid: otid & 0xFFFF, sid: otid >>> 16, species, nat: species <= 905 ? species : 0, item: (u32(d, G) >>> 16) & 0x3FF, exp: u32(d, G + 4) & 0x1FFFFF, friendship: d[G + 9],
    nick: str3(d, o + 8, 10), otName: str3(d, o + 0x14, 7), moves: [u16(d, A) & 0x7FF, u16(d, A + 2) & 0x7FF, u16(d, A + 4) & 0x7FF, u16(d, A + 6) & 0x7FF].filter(Boolean),
    evs: [d[E], d[E + 1], d[E + 2], d[E + 4], d[E + 5], d[E + 3]], ivs: [iv & 31, (iv >>> 5) & 31, (iv >>> 10) & 31, (iv >>> 20) & 31, (iv >>> 25) & 31, (iv >>> 15) & 31],
    pokerus: d[M], metLoc: d[M + 1], metLevel: orig & 0x7F, metGame: (orig >>> 7) & 15, ball: (orig >>> 11) & 15, otGender: orig >>> 15, isEgg: !!((iv >>> 30) & 1), fateful: !!(rib & 1),
    ability: (rib >>> 29) & 3, checksumOk: true, uncertain: true };
  m.hiddenAbility = m.ability === 2; m.nature = (pid % 25) ^ ((d[o + 0x12] >>> 3) & 31); m.natureName = NATURES[m.nature % 25] || 'Hardy'; m.gender = 3;
  m.shiny = (((otid >>> 16) ^ (otid & 0xFFFF) ^ (pid >>> 16) ^ (pid & 0xFFFF)) < 8);
  m.exp = 0; // the experience field is not where vanilla keeps it; the level is used instead
  m.hp = d[o + 0x23] | (d[o + 0x24] << 8); m.level = d[o + 0x58]; m.stats = [u16(d, o + 0x5A), u16(d, o + 0x5C), u16(d, o + 0x5E), u16(d, o + 0x62), u16(d, o + 0x64), u16(d, o + 0x60)];
  return m; }
// Stats a Pokémon would have from base stats, level, IVs, EVs and nature (Gen 3+ formula); used to identify
// a species when a hack numbers its species in its own way. Stat order: hp, atk, def, spa, spd, spe.
function statsOf(base, level, ivs, evs, nature) { const plus = Math.floor((nature || 0) / 5), minus = (nature || 0) % 5, slot = [-1, 0, 1, 3, 4, 2]; const out = [];
  for (let i = 0; i < 6; i++) { const inner = Math.floor((2 * base[i] + ((ivs || [])[i] || 0) + Math.floor(((evs || [])[i] || 0) / 4)) * level / 100);
    if (i === 0) { out.push(inner + level + 10); continue; } let v = inner + 5; if (plus !== minus) { if (slot[i] === plus) v = Math.floor(v * 1.1); else if (slot[i] === minus) v = Math.floor(v * 0.9); } out.push(v); }
  return out; }
function fits(m, base) { if (!m || !m.stats || !m.level || !base || base.length < 6) return false; const s = statsOf(base, m.level, m.ivs, m.evs, m.nature % 25); return s.every((v, i) => v === m.stats[i]); }
// Pick the species from a list of candidates {k, stats} by the stats a Pokémon actually has. Tries the nature from the
// personality first, then every nature (a changed nature, as with a mint); returns {k, nature} or null when it is not unique.
function identify(m, cands) { if (!m || !m.stats || !m.level) return null; const n0 = (m.nature || 0) % 25;
  const same = cands.filter(c => c.stats && fits(m, c.stats)); if (same.length) return { k: same[0].k, nature: n0, sure: same.length === 1 };
  const hits = []; for (const c of cands) { if (!c.stats) continue; for (let n = 0; n < 25; n++) { if (n === n0) continue; const s = statsOf(c.stats, m.level, m.ivs, m.evs, n); if (s.every((v, i) => v === m.stats[i])) hits.push({ k: c.k, nature: n }); } }
  if (!hits.length) return null; const keys = new Set(hits.map(h => h.k)); return { k: hits[0].k, nature: hits[0].nature, sure: keys.size === 1 && hits.length === 1 }; }
function g3sectors(b, dataSize) {
  // returns {slot:{id→offset}, counter} for the best slot
  const slots = []; let per = 14; // Quetzal keeps 16 sectors per slot (ids 0-15)
  for (let p = 0; p < 32; p++) { const o = p * 0x1000; if (o + 0x1000 > b.length) break; if (u32(b, o + 0xFF8) === 0x08012025 && u16(b, o + 0xFF4) > 13 && u16(b, o + 0xFF4) < 16) per = 16; }
  for (let s = 0; s < 2; s++) { const map = {}; let counter = -1, ok = true, n = 0;
    for (let p = 0; p < per; p++) { const o = (s * per + p) * 0x1000; if (o + 0x1000 > b.length) { ok = false; break; } if (u32(b, o + 0xFF8) !== 0x08012025) continue; const id = u16(b, o + 0xFF4); if (id > 15) continue; map[id] = o; if (id <= 13) n++; counter = u32(b, o + 0xFFC); }
    if (ok && n === 14) slots.push({ map, counter, per }); }
  if (!slots.length) { let n = 0, maxId = 0; for (let p = 0; p < 32; p++) { const o = p * 0x1000; if (o + 0x1000 > b.length) break; if (u32(b, o + 0xFF8) === 0x08012025) { n++; maxId = Math.max(maxId, u16(b, o + 0xFF4)); } } if (n >= 20 && maxId >= 20) return { single28: true }; return null; }
  if (slots.length === 1) return slots[0];
  const [a, c] = slots; if (a.counter === 0xFFFFFFFF && c.counter === 0) return c; if (c.counter === 0xFFFFFFFF && a.counter === 0) return a; return c.counter > a.counter ? c : a;
}
function parseG3(b, opts) {
  if (b.length === 0x20010) b = b.subarray(0, 0x20000); if (b.length !== 0x20000 && b.length !== 0x10000) return null;
  const hack = (opts && opts.hack) || {}; const DS = hack.sector || 3968; const sl = g3sectors(b, DS); if (!sl) return null;
  const chunk = (ids) => { const out = new Uint8Array(DS * ids.length); ids.forEach((id, i) => { if (sl.map[id] != null) out.set(b.subarray(sl.map[id], sl.map[id] + DS), i * DS); }); return out; };
  const small = chunk([0]), large = chunk([1, 2, 3, 4]), store = chunk([5, 6, 7, 8, 9, 10, 11, 12, 13]);
  if (sl.per === 16) { // Pokémon Quetzal
    const out = { gen: 3, game: 'E', base: 'Pokémon Quetzal', layout: 'quetzal', warn: [], party: [], boxes: [], currentBox: 0 };
    out.trainer = { name: str3(small, 0, 7), gender: 'M', tid: u16(small, 0x0A), sid: u16(small, 0x0C), hours: null, minutes: null, money: null, badges: null, dexCaught: null, dexSeen: null };
    const n = Math.min(6, u32(large, 0x6A4)); for (let i = 0; i < n; i++) { const m = pk3q(large, 0x6A8 + 104 * i); if (m) { m.metLocName = null; out.party.push(m); } }
    out.warn.push('Quetzal saves: only the party is read so far (its boxes and met locations use a layout this site does not know yet), so your trainer is created but nothing is placed on the map.');
    return out; }
  const code = u32(small, 0xAC); const game = code === 1 ? 'FRLG' : code === 0 ? 'RS' : 'E'; const fr = game === 'FRLG';
  const key = fr ? u32(small, 0xF20) : game === 'E' ? code : 0;
  const layout = hack.layout || ''; const out = { gen: 3, game, base: fr ? 'Pokémon FireRed / LeafGreen' : game === 'E' ? 'Pokémon Emerald' : 'Pokémon Ruby / Sapphire', warn: [], party: [], boxes: [], layout };
  const flagsOff = fr ? 0xEE0 : 0x1270, badgeByte = fr ? large[0xFE4] : ((large[0x137C] >> 7) | (large[0x137D] << 1)) & 0xFF;
  out.trainer = { name: str3(small, 0, 7), gender: small[8] ? 'F' : 'M', tid: u16(small, 0x0A), sid: u16(small, 0x0C), hours: u16(small, 0x0E), minutes: small[0x10],
    money: (u32(large, fr ? 0x290 : 0x490) ^ key) >>> 0, badges: pop(badgeByte), dexCaught: bits(small, 0x28, 49), dexSeen: bits(small, 0x5C, 49) };
  if (out.trainer.money > 9999999) out.trainer.money = null;
  const pc = fr ? 0x34 : 0x234, po = fr ? 0x38 : 0x238, n = Math.min(6, large[pc]);
  for (let i = 0; i < n; i++) { const m = pk3(large, po + 100 * i, true, layout === 'cfru' ? 'cfru' : layout === 'compressed' ? 'compressed' : layout === 'expansion' ? 'expansion' : ''); if (m) out.party.push(m); }
  if (layout === 'cfru') {
    out.warn.push('Radical Red and Unbound saves: boxes 20 to 25 cannot be read yet, and box data is read on a best-effort basis.');
    for (let bx = 0; bx < 19; bx++) { const box = { name: 'Box ' + (bx + 1), mons: [] }; for (let s = 0; s < 30; s++) { const m = pk3c(store, 4 + (bx * 30 + s) * 58); if (m) { m.slot = s; box.mons.push(m); } } out.boxes.push(box); }
  } else {
    const nb = hack.boxes || 14;
    for (let bx = 0; bx < nb; bx++) { const box = { name: str3(store, 4 + nb * 2400 + bx * 9, 8) || 'Box ' + (bx + 1), mons: [] }; for (let s = 0; s < 30; s++) { const m = pk3(store, 4 + (bx * 30 + s) * 80, false, layout === 'compressed' ? 'compressed' : layout === 'expansion' ? 'expansion' : ''); if (m && m.species) { m.slot = s; box.mons.push(m); } } out.boxes.push(box); }
  }
  out.currentBox = store[0];
  for (const m of out.party.concat(out.boxes.flatMap(x => x.mons))) { m.metLocName = G3.loc(game, m.metLoc); m.nat = (layout === 'expansion' || layout === 'compressed') ? (m.species <= 905 ? m.species : 0) : g3nat(m.species); m.uncertain = layout === 'expansion' || layout === 'compressed' || layout === 'cfru'; }
  return out;
}

// ---------- wrappers ----------
function unwrap(buf) {
  let b = new Uint8Array(buf);
  const tail = s => b.length >= s.length && String.fromCharCode(...b.subarray(b.length - s.length)) === s;
  if (tail('|-DESMUME SAVE-|')) { const pad = u32(b, b.length - 0x7A + 82 + 4); b = b.subarray(0, Math.min(b.length, pad || 0x80000)); }
  else if (b.length === 0x80000 + 0xA4) b = b.subarray(0xA4);
  if (b.length === 0x40000) { const p = new Uint8Array(0x80000).fill(0xFF); p.set(b); b = p; }
  if (b.length > 0x20000 && b.length < 0x20100) b = b.subarray(0, 0x20000);
  return b;
}
function parse(buf, opts) {
  const b = unwrap(buf); let r = null;
  if (b.length >= 0x80000) r = parseG4(b) || parseG5(b);
  if (!r) r = parseG3(b, opts);
  if (r && r.single28) return { error: 'This save keeps everything in one slot of 28 sectors, the way Elite Redux and Emerald Imperium do. Those two games cannot be read yet.' };
  if (!r) return { error: 'This file is not a save this site can read. Supported: GBA saves (.sav, 128 KB) and DS saves (.sav/.dsv, 512 KB) from Emerald, FireRed/LeafGreen, Diamond/Pearl/Platinum, HeartGold/SoulSilver, Black/White and Black 2/White 2 bases.' };
  for (const m of r.party.concat(r.boxes.flatMap(x => x.mons))) { if (m.nat === undefined) m.nat = m.species; }
  r.all = r.party.map(m => ({ ...m, where: 'party' })).concat(r.boxes.flatMap((bx, i) => bx.mons.map(m => ({ ...m, where: 'box', box: i + 1, boxName: bx.name }))));
  return r;
}
// level from experience (PokéAPI growth names)
function expAt(g, n) { if (n <= 1) return 0; const c = n * n * n;
  switch (g) { case 'fast': return Math.floor(0.8 * c); case 'medium': case 'medium-fast': return c; case 'medium-slow': return Math.floor(1.2 * c - 15 * n * n + 100 * n - 140); case 'slow': return Math.floor(1.25 * c);
    case 'slow-then-very-fast': case 'erratic': return n < 50 ? Math.floor(c * (100 - n) / 50) : n < 68 ? Math.floor(c * (150 - n) / 100) : n < 98 ? Math.floor(c * Math.floor((1911 - 10 * n) / 3) / 500) : Math.floor(c * (160 - n) / 100);
    case 'fast-then-very-slow': case 'fluctuating': return n < 15 ? Math.floor(c * (Math.floor((n + 1) / 3) + 24) / 50) : n < 36 ? Math.floor(c * (n + 14) / 50) : Math.floor(c * (Math.floor(n / 2) + 32) / 50);
    default: return c; } }
function levelOf(exp, growth) { let l = 1; while (l < 100 && expAt(growth, l + 1) <= exp) l++; return l; }
const MOVES=["","Pound","Karate Chop","Double Slap","Comet Punch","Mega Punch","Pay Day","Fire Punch","Ice Punch","Thunder Punch","Scratch","Vise Grip","Guillotine","Razor Wind","Swords Dance","Cut","Gust","Wing Attack","Whirlwind","Fly","Bind","Slam","Vine Whip","Stomp","Double Kick","Mega Kick","Jump Kick","Rolling Kick","Sand Attack","Headbutt","Horn Attack","Fury Attack","Horn Drill","Tackle","Body Slam","Wrap","Take Down","Thrash","Double-Edge","Tail Whip","Poison Sting","Twineedle","Pin Missile","Leer","Bite","Growl","Roar","Sing","Supersonic","Sonic Boom","Disable","Acid","Ember","Flamethrower","Mist","Water Gun","Hydro Pump","Surf","Ice Beam","Blizzard","Psybeam","Bubble Beam","Aurora Beam","Hyper Beam","Peck","Drill Peck","Submission","Low Kick","Counter","Seismic Toss","Strength","Absorb","Mega Drain","Leech Seed","Growth","Razor Leaf","Solar Beam","Poison Powder","Stun Spore","Sleep Powder","Petal Dance","String Shot","Dragon Rage","Fire Spin","Thunder Shock","Thunderbolt","Thunder Wave","Thunder","Rock Throw","Earthquake","Fissure","Dig","Toxic","Confusion","Psychic","Hypnosis","Meditate","Agility","Quick Attack","Rage","Teleport","Night Shade","Mimic","Screech","Double Team","Recover","Harden","Minimize","Smokescreen","Confuse Ray","Withdraw","Defense Curl","Barrier","Light Screen","Haze","Reflect","Focus Energy","Bide","Metronome","Mirror Move","Self-Destruct","Egg Bomb","Lick","Smog","Sludge","Bone Club","Fire Blast","Waterfall","Clamp","Swift","Skull Bash","Spike Cannon","Constrict","Amnesia","Kinesis","Soft-Boiled","High Jump Kick","Glare","Dream Eater","Poison Gas","Barrage","Leech Life","Lovely Kiss","Sky Attack","Transform","Bubble","Dizzy Punch","Spore","Flash","Psywave","Splash","Acid Armor","Crabhammer","Explosion","Fury Swipes","Bonemerang","Rest","Rock Slide","Hyper Fang","Sharpen","Conversion","Tri Attack","Super Fang","Slash","Substitute","Struggle","Sketch","Triple Kick","Thief","Spider Web","Mind Reader","Nightmare","Flame Wheel","Snore","Curse","Flail","Conversion 2","Aeroblast","Cotton Spore","Reversal","Spite","Powder Snow","Protect","Mach Punch","Scary Face","Feint Attack","Sweet Kiss","Belly Drum","Sludge Bomb","Mud-Slap","Octazooka","Spikes","Zap Cannon","Foresight","Destiny Bond","Perish Song","Icy Wind","Detect","Bone Rush","Lock-On","Outrage","Sandstorm","Giga Drain","Endure","Charm","Rollout","False Swipe","Swagger","Milk Drink","Spark","Fury Cutter","Steel Wing","Mean Look","Attract","Sleep Talk","Heal Bell","Return","Present","Frustration","Safeguard","Pain Split","Sacred Fire","Magnitude","Dynamic Punch","Megahorn","Dragon Breath","Baton Pass","Encore","Pursuit","Rapid Spin","Sweet Scent","Iron Tail","Metal Claw","Vital Throw","Morning Sun","Synthesis","Moonlight","Hidden Power","Cross Chop","Twister","Rain Dance","Sunny Day","Crunch","Mirror Coat","Psych Up","Extreme Speed","Ancient Power","Shadow Ball","Future Sight","Rock Smash","Whirlpool","Beat Up","Fake Out","Uproar","Stockpile","Spit Up","Swallow","Heat Wave","Hail","Torment","Flatter","Will-O-Wisp","Memento","Facade","Focus Punch","Smelling Salts","Follow Me","Nature Power","Charge","Taunt","Helping Hand","Trick","Role Play","Wish","Assist","Ingrain","Superpower","Magic Coat","Recycle","Revenge","Brick Break","Yawn","Knock Off","Endeavor","Eruption","Skill Swap","Imprison","Refresh","Grudge","Snatch","Secret Power","Dive","Arm Thrust","Camouflage","Tail Glow","Luster Purge","Mist Ball","Feather Dance","Teeter Dance","Blaze Kick","Mud Sport","Ice Ball","Needle Arm","Slack Off","Hyper Voice","Poison Fang","Crush Claw","Blast Burn","Hydro Cannon","Meteor Mash","Astonish","Weather Ball","Aromatherapy","Fake Tears","Air Cutter","Overheat","Odor Sleuth","Rock Tomb","Silver Wind","Metal Sound","Grass Whistle","Tickle","Cosmic Power","Water Spout","Signal Beam","Shadow Punch","Extrasensory","Sky Uppercut","Sand Tomb","Sheer Cold","Muddy Water","Bullet Seed","Aerial Ace","Icicle Spear","Iron Defense","Block","Howl","Dragon Claw","Frenzy Plant","Bulk Up","Bounce","Mud Shot","Poison Tail","Covet","Volt Tackle","Magical Leaf","Water Sport","Calm Mind","Leaf Blade","Dragon Dance","Rock Blast","Shock Wave","Water Pulse","Doom Desire","Psycho Boost","Roost","Gravity","Miracle Eye","Wake-Up Slap","Hammer Arm","Gyro Ball","Healing Wish","Brine","Natural Gift","Feint","Pluck","Tailwind","Acupressure","Metal Burst","U-turn","Close Combat","Payback","Assurance","Embargo","Fling","Psycho Shift","Trump Card","Heal Block","Wring Out","Power Trick","Gastro Acid","Lucky Chant","Me First","Copycat","Power Swap","Guard Swap","Punishment","Last Resort","Worry Seed","Sucker Punch","Toxic Spikes","Heart Swap","Aqua Ring","Magnet Rise","Flare Blitz","Force Palm","Aura Sphere","Rock Polish","Poison Jab","Dark Pulse","Night Slash","Aqua Tail","Seed Bomb","Air Slash","X-Scissor","Bug Buzz","Dragon Pulse","Dragon Rush","Power Gem","Drain Punch","Vacuum Wave","Focus Blast","Energy Ball","Brave Bird","Earth Power","Switcheroo","Giga Impact","Nasty Plot","Bullet Punch","Avalanche","Ice Shard","Shadow Claw","Thunder Fang","Ice Fang","Fire Fang","Shadow Sneak","Mud Bomb","Psycho Cut","Zen Headbutt","Mirror Shot","Flash Cannon","Rock Climb","Defog","Trick Room","Draco Meteor","Discharge","Lava Plume","Leaf Storm","Power Whip","Rock Wrecker","Cross Poison","Gunk Shot","Iron Head","Magnet Bomb","Stone Edge","Captivate","Stealth Rock","Grass Knot","Chatter","Judgment","Bug Bite","Charge Beam","Wood Hammer","Aqua Jet","Attack Order","Defend Order","Heal Order","Head Smash","Double Hit","Roar of Time","Spacial Rend","Lunar Dance","Crush Grip","Magma Storm","Dark Void","Seed Flare","Ominous Wind","Shadow Force","Hone Claws","Wide Guard","Guard Split","Power Split","Wonder Room","Psyshock","Venoshock","Autotomize","Rage Powder","Telekinesis","Magic Room","Smack Down","Storm Throw","Flame Burst","Sludge Wave","Quiver Dance","Heavy Slam","Synchronoise","Electro Ball","Soak","Flame Charge","Coil","Low Sweep","Acid Spray","Foul Play","Simple Beam","Entrainment","After You","Round","Echoed Voice","Chip Away","Clear Smog","Stored Power","Quick Guard","Ally Switch","Scald","Shell Smash","Heal Pulse","Hex","Sky Drop","Shift Gear","Circle Throw","Incinerate","Quash","Acrobatics","Reflect Type","Retaliate","Final Gambit","Bestow","Inferno","Water Pledge","Fire Pledge","Grass Pledge","Volt Switch","Struggle Bug","Bulldoze","Frost Breath","Dragon Tail","Work Up","Electroweb","Wild Charge","Drill Run","Dual Chop","Heart Stamp","Horn Leech","Sacred Sword","Razor Shell","Heat Crash","Leaf Tornado","Steamroller","Cotton Guard","Night Daze","Psystrike","Tail Slap","Hurricane","Head Charge","Gear Grind","Searing Shot","Techno Blast","Relic Song","Secret Sword","Glaciate","Bolt Strike","Blue Flare","Fiery Dance","Freeze Shock","Ice Burn","Snarl","Icicle Crash","V-create","Fusion Flare","Fusion Bolt","Flying Press","Mat Block","Belch","Rototiller","Sticky Web","Fell Stinger","Phantom Force","Trick-or-Treat","Noble Roar","Ion Deluge","Parabolic Charge","Forest’s Curse","Petal Blizzard","Freeze-Dry","Disarming Voice","Parting Shot","Topsy-Turvy","Draining Kiss","Crafty Shield","Flower Shield","Grassy Terrain","Misty Terrain","Electrify","Play Rough","Fairy Wind","Moonblast","Boomburst","Fairy Lock","King’s Shield","Play Nice","Confide","Diamond Storm","Steam Eruption","Hyperspace Hole","Water Shuriken","Mystical Fire","Spiky Shield","Aromatic Mist","Eerie Impulse","Venom Drench","Powder","Geomancy","Magnetic Flux","Happy Hour","Electric Terrain","Dazzling Gleam","Celebrate","Hold Hands","Baby-Doll Eyes","Nuzzle","Hold Back","Infestation","Power-Up Punch","Oblivion Wing","Thousand Arrows","Thousand Waves","Land’s Wrath","Light of Ruin","Origin Pulse","Precipice Blades","Dragon Ascent","Hyperspace Fury","Breakneck Blitz","Breakneck Blitz","All-Out Pummeling","All-Out Pummeling","Supersonic Skystrike","Supersonic Skystrike","Acid Downpour","Acid Downpour","Tectonic Rage","Tectonic Rage","Continental Crush","Continental Crush","Savage Spin-Out","Savage Spin-Out","Never-Ending Nightmare","Never-Ending Nightmare","Corkscrew Crash","Corkscrew Crash","Inferno Overdrive","Inferno Overdrive","Hydro Vortex","Hydro Vortex","Bloom Doom","Bloom Doom","Gigavolt Havoc","Gigavolt Havoc","Shattered Psyche","Shattered Psyche","Subzero Slammer","Subzero Slammer","Devastating Drake","Devastating Drake","Black Hole Eclipse","Black Hole Eclipse","Twinkle Tackle","Twinkle Tackle","Catastropika","Shore Up","First Impression","Baneful Bunker","Spirit Shackle","Darkest Lariat","Sparkling Aria","Ice Hammer","Floral Healing","High Horsepower","Strength Sap","Solar Blade","Leafage","Spotlight","Toxic Thread","Laser Focus","Gear Up","Throat Chop","Pollen Puff","Anchor Shot","Psychic Terrain","Lunge","Fire Lash","Power Trip","Burn Up","Speed Swap","Smart Strike","Purify","Revelation Dance","Core Enforcer","Trop Kick","Instruct","Beak Blast","Clanging Scales","Dragon Hammer","Brutal Swing","Aurora Veil","Sinister Arrow Raid","Malicious Moonsault","Oceanic Operetta","Guardian of Alola","Soul-Stealing 7-Star Strike","Stoked Sparksurfer","Pulverizing Pancake","Extreme Evoboost","Genesis Supernova","Shell Trap","Fleur Cannon","Psychic Fangs","Stomping Tantrum","Shadow Bone","Accelerock","Liquidation","Prismatic Laser","Spectral Thief","Sunsteel Strike","Moongeist Beam","Tearful Look","Zing Zap","Nature’s Madness","Multi-Attack","10,000,000 Volt Thunderbolt","Mind Blown","Plasma Fists","Photon Geyser","Light That Burns the Sky","Searing Sunraze Smash","Menacing Moonraze Maelstrom","Let’s Snuggle Forever","Splintered Stormshards","Clangorous Soulblaze","Zippy Zap","Splishy Splash","Floaty Fall","Pika Papow","Bouncy Bubble","Buzzy Buzz","Sizzly Slide","Glitzy Glow","Baddy Bad","Sappy Seed","Freezy Frost","Sparkly Swirl","Veevee Volley","Double Iron Bash","Max Guard","Dynamax Cannon","Snipe Shot","Jaw Lock","Stuff Cheeks","No Retreat","Tar Shot","Magic Powder","Dragon Darts","Teatime","Octolock","Bolt Beak","Fishious Rend","Court Change","Max Flare","Max Flutterby","Max Lightning","Max Strike","Max Knuckle","Max Phantasm","Max Hailstorm","Max Ooze","Max Geyser","Max Airstream","Max Starfall","Max Wyrmwind","Max Mindstorm","Max Rockfall","Max Quake","Max Darkness","Max Overgrowth","Max Steelspike","Clangorous Soul","Body Press","Decorate","Drum Beating","Snap Trap","Pyro Ball","Behemoth Blade","Behemoth Bash","Aura Wheel","Breaking Swipe","Branch Poke","Overdrive","Apple Acid","Grav Apple","Spirit Break","Strange Steam","Life Dew","Obstruct","False Surrender","Meteor Assault","Eternabeam","Steel Beam","Expanding Force","Steel Roller","Scale Shot","Meteor Beam","Shell Side Arm","Misty Explosion","Grassy Glide","Rising Voltage","Terrain Pulse","Skitter Smack","Burning Jealousy","Lash Out","Poltergeist","Corrosive Gas","Coaching","Flip Turn","Triple Axel","Dual Wingbeat","Scorching Sands","Jungle Healing","Wicked Blow","Surging Strikes","Thunder Cage","Dragon Energy","Freezing Glare","Fiery Wrath","Thunderous Kick","Glacial Lance","Astral Barrage","Eerie Spell","Dire Claw","Psyshield Bash","Power Shift","Stone Axe","Springtide Storm","Mystical Power","Raging Fury","Wave Crash","Chloroblast","Mountain Gale","Victory Dance","Headlong Rush","Barb Barrage","Esper Wing","Bitter Malice","Shelter","Triple Arrows","Infernal Parade","Ceaseless Edge","Bleakwind Storm","Wildbolt Storm","Sandsear Storm","Lunar Blessing","Take Heart","Tera Blast","Silk Trap","Axe Kick","Last Respects","Lumina Crash","Order Up","Jet Punch","Spicy Extract","Spin Out","Population Bomb","Ice Spinner","Glaive Rush","Revival Blessing","Salt Cure","Triple Dive","Mortal Spin","Doodle","Fillet Away","Kowtow Cleave","Flower Trick","Torch Song","Aqua Step","Raging Bull","Make It Rain","Psyblade","Hydro Steam","Ruination","Collision Course","Electro Drift","Shed Tail","Chilly Reception","Tidy Up","Snowscape","Pounce","Trailblaze","Chilling Water","Hyper Drill","Twin Beam","Rage Fist","Armor Cannon","Bitter Blade","Double Shock","Gigaton Hammer","Comeuppance","Aqua Cutter","Blazing Torque","Wicked Torque","Noxious Torque","Combat Torque","Magical Torque","Blood Moon","Matcha Gotcha","Syrup Bomb","Ivy Cudgel","Electro Shot","Tera Starstorm","Fickle Beam","Burning Bulwark","Thunderclap","Mighty Cleave","Tachyon Cutter","Hard Press","Dragon Cheer","Alluring Voice","Temper Flare","Supercell Slam","Psychic Noise","Upper Hand","Malignant Chain","Nihil Light","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","",""];
const GUIDES = [
  { slug: 'run-and-bun', name: 'Run & Bun', path: 'hacks/run-and-bun/', game: 'E', layout: 'expansion' },
  { slug: 'inclement-emerald', name: 'Inclement Emerald', path: 'hacks/inclement-emerald/', game: 'E', layout: 'expansion' },
  { slug: 'lazarus', name: 'Lazarus', path: 'hacks/lazarus/', game: 'E', layout: 'expansion' },
  { slug: 'emerald-kaizo', name: 'Emerald Kaizo', path: 'hacks/emerald-kaizo/', game: 'E', layout: 'vanilla' },
  { slug: 'quetzal', name: 'Quetzal', path: 'quetzal/', game: 'E', layout: 'quetzal' },
  { slug: 'elite-redux', name: 'Elite Redux', path: 'hacks/elite-redux/', game: 'E', layout: 'custom' },
  { slug: 'emerald-imperium', name: 'Emerald Imperium', path: 'hacks/emerald-imperium/', game: 'E', layout: 'custom' },
  { slug: 'radical-red', name: 'Radical Red', path: 'hacks/radical-red/', game: 'FRLG', layout: 'cfru' },
  { slug: 'unbound', name: 'Unbound', path: 'hacks/unbound/', game: 'FRLG', layout: 'cfru' },
  { slug: 'fire-red-omega', name: 'Fire Red Omega', path: 'hacks/fire-red-omega/', game: 'FRLG', layout: 'vanilla' },
  { slug: 'platinum-kaizo', name: 'Platinum Kaizo', path: 'hacks/platinum-kaizo/', game: 'Pt', layout: 'ds' },
  { slug: 'renegade-platinum', name: 'Renegade Platinum', path: 'hacks/renegade-platinum/', game: 'Pt', layout: 'ds' },
  { slug: 'sacred-gold', name: 'Sacred Gold', path: 'hacks/sacred-gold/', game: 'HGSS', layout: 'ds' },
  { slug: 'blaze-black-2-redux', name: 'Blaze Black 2 Redux', path: 'hacks/blaze-black-2-redux/', game: 'B2W2', layout: 'ds' },
];
function gameOf(base) { base = String(base || ''); return /Black 2/i.test(base) ? 'B2W2' : /HeartGold/i.test(base) ? 'HGSS' : /Platinum/i.test(base) ? 'Pt' : /FireRed/i.test(base) ? 'FRLG' : 'E'; }
function detect(buf) { // which game and which save layout a file most likely is
  let r; try { r = parse(buf, {}); } catch (e) { return { error: 'This file could not be read (' + e.message + ').' }; } if (r.error) return r;
  const d = { game: r.game === 'RS' ? 'E' : r.game, gen: r.gen, layout: 'ds', r };
  if (r.gen === 3) { const party = r.party; const okOf = R => R.party.length ? R.party.filter(m => m.checksumOk).length / R.party.length : 0; const maxSp = Math.max(0, ...r.all.map(m => m.species || 0));
    if (r.layout === 'quetzal') d.layout = 'quetzal';
    else if (r.all.some(m => m.layout === 'compressed')) d.layout = 'compressed';
    else if (okOf(r) < 0.5) { let c = null; try { c = parse(buf, { hack: { layout: 'cfru', sector: 4080 } }); } catch (e) {} if (c && !c.error && okOf(c) >= 0.5) { d.layout = 'cfru'; d.r = c; } else d.layout = 'unknown'; }
    else d.layout = maxSp > 411 ? 'expansion' : 'vanilla'; }
  return d; }
function match(det) { return GUIDES.filter(x => x.game === det.game).map(x => ({ ...x, exact: x.layout === 'ds' || x.layout === det.layout || (x.layout === 'expansion' && det.layout === 'compressed'), custom: x.layout === 'custom' })).sort((a, b) => (b.exact - a.exact) || (a.custom - b.custom)); }
function stash(buf, name) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); sessionStorage.setItem('pg-pending-save', JSON.stringify({ name, b64: btoa(s) })); }
function takeStash() { let j = null; try { j = sessionStorage.getItem('pg-pending-save'); if (j) sessionStorage.removeItem('pg-pending-save'); } catch (e) {} if (!j) return null; try { const o = JSON.parse(j); const bin = atob(o.b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return { name: o.name, buf: u.buffer }; } catch (e) { return null; } }
return { parse, detect, match, gameOf, stash, takeStash, statsOf, fits, identify, GUIDES, locName, levelOf, expAt, NATURES, G3, MOVES, moveName: id => MOVES[id] || '' };
})();
