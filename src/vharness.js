// Headless smoke test: stubs THREE + DOM, then drives the real game code.
const fs = require('fs');
let src = fs.readFileSync(__dirname + '/all.js', 'utf8').replace(/\nboot\(\);\s*$/, '\n');

class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; } clone() { return new V3(this.x, this.y, this.z); } multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; } lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; } setScalar(s) { this.x = this.y = this.z = s; return this; } project() { this.z = 0; return this; } }
class Euler { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Quat { copy() { return this; } setFromEuler() { return this; } }
class Mat4 { compose() { return this; } }
class Color { constructor(r = 0, g = 0, b = 0) { if (g === 0 && b === 0 && r > 1) { this.r = this.g = this.b = 0; } else { this.r = r; this.g = g; this.b = b; } } set() { return this; } setHex() { return this; } copy() { return this; } }
class BA { constructor(a, s) { this.array = a; this.itemSize = s; this.count = a.length / s; } getX(i) { return this.array[i * this.itemSize]; } getY(i) { return this.array[i * this.itemSize + 1]; } getZ(i) { return this.array[i * this.itemSize + 2]; } setY(i, v) { this.array[i * this.itemSize + 1] = v; } setXYZ(i, x, y, z) { this.array[i * 3] = x; this.array[i * 3 + 1] = y; this.array[i * 3 + 2] = z; } }
class Geo { constructor(n) { n = n || 36; this.attributes = { position: new BA(new Float32Array(n * 3), 3), normal: new BA(new Float32Array(n * 3), 3) }; this.index = null; } setAttribute(k, v) { this.attributes[k] = v; } rotateX() { return this; } computeVertexNormals() {} translate() { return this; } toNonIndexed() { return this; } clone() { return new Geo(this.attributes.position.count); } applyMatrix4() { return this; } dispose() { geoDisposed++; } }
let geoDisposed = 0, renders = 0;
class Plane extends Geo { constructor(w, h, sx, sz) { super((sx + 1) * (sz + 1)); } }
class SphereG extends Geo { constructor() { super(200); } }
class Mat { constructor(o) { Object.assign(this, o || {}); this.color = new Color(); this.emissive = new Color(); this.opacity = this.opacity === undefined ? 1 : this.opacity; } dispose() {} }
class O3 { constructor() { this.position = new V3(); this.rotation = new Euler(); this.scale = new V3(1, 1, 1); this.quaternion = new Quat(); this.children = []; this.visible = true; this.userData = {}; this.renderOrder = 0; } add(...c) { for (const x of c) { this.children.push(x); x.parent = this; } return this; } remove(...c) { for (const x of c) { const i = this.children.indexOf(x); if (i >= 0) { this.children.splice(i, 1); if (x.parent === this) x.parent = null; } } return this; } traverse(f) { f(this); this.children.forEach((c) => c.traverse(f)); } lookAt() {} }
class Mesh extends O3 { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
class Light extends O3 { constructor() { super(); this.intensity = 1; this.target = new O3(); this.shadow = { camera: {}, mapSize: { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; } }, map: null }; } }
const THREE = {
  Vector3: V3, Euler, Quaternion: Quat, Matrix4: Mat4, Color, BufferAttribute: BA, BufferGeometry: Geo,
  PlaneGeometry: Plane, SphereGeometry: SphereG, BoxGeometry: class extends Geo { constructor() { super(36); } }, CylinderGeometry: class extends Geo { constructor() { super(60); } }, ConeGeometry: class extends Geo { constructor() { super(48); } }, IcosahedronGeometry: class extends Geo { constructor() { super(60); } }, DodecahedronGeometry: class extends Geo { constructor() { super(108); } }, CircleGeometry: class extends Geo { constructor() { super(48); } }, RingGeometry: class extends Geo { constructor() { super(96); } }, TorusGeometry: class extends Geo { constructor() { super(200); } },
  MeshLambertMaterial: Mat, MeshStandardMaterial: Mat, ACESFilmicToneMapping: 4, PCFSoftShadowMap: 2, MeshBasicMaterial: Mat, PointsMaterial: Mat, SpriteMaterial: Mat, CanvasTexture: class {},
  Mesh, Group: class extends O3 {}, Points: class extends Mesh {}, Sprite: class extends Mesh { constructor(m) { super(null, m); } }, Scene: class extends O3 {},
  PerspectiveCamera: class extends O3 { updateProjectionMatrix() {} },
  HemisphereLight: Light, DirectionalLight: Light, PointLight: Light, Fog: class { constructor() { this.color = new Color(); } },
  WebGLRenderer: class { constructor() { this.shadowMap = { enabled: false }; } setPixelRatio() {} setSize() {} render() { renders++; } },
  DoubleSide: 2, BackSide: 1,
};
class El {
  constructor(tag) { this.tag = tag; this.children = []; this.style = {}; this.dataset = {}; this._cl = new Set(); this.classList = { add: (c) => this._cl.add(c), remove: (c) => this._cl.delete(c), contains: (c) => this._cl.has(c) }; this.innerHTML = ''; this.textContent = ''; this.value = ''; this._q = {}; this.className = ''; }
  get firstChild() { return this.children[0]; } get lastChild() { return this.children[this.children.length - 1]; } get parentNode() { return this._p; }
  appendChild(c) { this.children.push(c); c._p = this; return c; } removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); }
  querySelector(s) { return this._q[s] || (this._q[s] = new El('q')); } addEventListener() {} focus() {} requestPointerLock() { return Promise.resolve(); }
  getContext() { return new Proxy({}, { get: () => () => {}, set: () => true }); }
}
const els = {};
const document = {
  getElementById(id) { if (!els[id]) { const e = new El('div'); if (['hpb', 'mpb', 'stb'].includes(id)) e.children = [new El('b'), new El('span')]; if (id === 'xpb') e.children = [new El('b')]; els[id] = e; } return els[id]; },
  createElement(t) { return new El(t); }, body: new El('body'), addEventListener() {}, exitPointerLock() {}, pointerLockElement: null,
};
const timers = [];
const sandbox = {
  THREE, document, window: {}, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener() {}, performance: { now: () => Date.now() },
  localStorage: (() => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; })(),
  setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimeout() {}, requestAnimationFrame() {}, Promise, console,
};
require(__dirname + '/vgeo.js').vgeoPatch(THREE);
const names = Object.keys(sandbox);
const exportsList = 'manorItems,HGLOW,makeFire,clearChunks,THEME,applyTheme,applyThemeData,propItems,CFL,buildSun,buildMoon,buildBack,buildFx,BIOMES,PROPS_BY_BIOME,STORY,ST_CAST,CB,fallCut,calPick,genChapter,HERALD_UQ,UQ_BY_CAL,themeId,UQ,uqFam,CAL,HERALD_FORM,animateModel,buildMonster,cpvOpts,SEL,buildHumanoid,animHuman,RACES,projModel,impactFx,tickVfx,VFXC,HAIRSTYLES,RACE_HAIR,hairPalette,OUTFIT,outfitFor,addWalkers,tickWalkers,stanceHands,stanceFor,STANCES,animHuman,ruins,isRuined,ruinTown,buildRuin,townDefenders,raidRetreat,retreatShots,SMOKES,TOWNS,startEvent,wtypes,wtype,WFAM,WMODEL,CLASS_WPN,meleeSwing,fireWeapon,knockFoe,playerAttack,weaponMesh,buildViewmodel,genWeapon,pickWType,startTitle,showTitle,titleShots,continueGame,recapShots,autoSave,openSettings,setCuts,titleToCreate,hasSave,saveGame,loadGame,nearestTown,WL,CELL,LM_CELL,oceanRaw,isOcean,seaFeat,dockInfo,shipwrightData,startSail,endSail,seaBattle,fireGun,nearGun,washAshore,shipState,shipPrice,seaColossus,DOCKS,fallenList,permaDeath,useAllyPotion,allyPotionTarget,funeralCut,dealHit,skillDesc,offerSkill,skScale,offerInsight,stampSkills,mapData,mapTrack,openMap,closeMap,drawMap,fastTravel,MV,mapIcons,enterPhase,MOUNTS,mnt,giveMount,ride,RECIPES,mats,addMat,craft,canCraft,SOUNDS,CAST_SND,SFX,updatePlayer,shopMenu,shopClick,musicStep,musicPlace,startEvent,evState,evFail,EVENTS,STORY,ST_CAST,makeStory,grantStory,sts,useStory,ensureLair,lairKey,buildLair,setupChapter,endArena,victory,genQuest,acceptQuest,questTarget,progressText,completeQuest,questShots,NEWQ,QMAX,qmaxFor,updatePickups,openDialog,skillCine,wantsCine,castSkill,useSkill,lmPrompt,ABILITIES,KINGDOM,kingdomCells,buildKingdom,standing,warCut,openCourt,courtClick,addXp,dropLoot,packLevel,MSTAT,NAT_SHAPES,biomeFams,buildDungeonWaves,ext,addRep,facRep,FACTIONS,warSides,collideWorld,LMCOL,collideLandmarks,kill,DIVINE,DV_CAST,makeDivine,grantDivine,dvs,useDivine,lmGate,playLmDescent,bossDiorama,lmDims,LM_FILMED,lmNear,campMenu,campClick,megaCamp,onPackDefeated,renderMenu,dialogClick,nearTown,startShowcase,danceModel,DANCES2,fx2,newContract,contractDone,memberMenu,memberClick,crec,coloClick,coloMenu,MUTS,cqSpec,cqActive,CQ_MAX,todaysMut,tickBounty,factionsHtml,soldierChar,victory,SIG,PASSIVE,HERALD_BY_CAL,bossStyle,landmarkShots,LMB,LM_FOUND,updateLandmarks,makeEnemy,ARCH,megaPack,MEGA_VOICE,chapterCut,CAL_NARR,HERO_REPLY,CLASS_GREET,buildMonster,skillDesc,enterCamp,leaveCamp,campfireClick,cdata,playCut,endCut,nextShot,battleCut,specialPack,startEncounter,coloStart,coloRec,useAllyPotion,genKit,SHAPES,castSkill,makeAlly,NEW_CAST,COLO,ext,allyPotionTarget,biomeFams,packFams,joinFaction,factionArmor,bodyType,bodyList,buildHumanoid,heroOpts,animateModel,buildMonster,bestiaryHtml,BODY,GEO,scanWeapon,propItems,propMesh,summonKind,summonText,makeSummon,castSummon,colossusOf,telegraph,vocalize,speak,bark,arenaOpts,closeDialog,specialPack,spawnPack,buildSpecialWaves,facRep,totalBounty,envoyData,factionsHtml,megaInfo,megaPack,campClick,clockText,tierOf,removePack,genQuest,buildHumanoid,buildMonster,weaponMesh,animateModel,beginWind,endWind,quickSwing,poseIdle,atkKeys,keysFor,samplePose,heroOpts,WHOLD,ARM_L1,ARM_L2,solveArm,rotWeapon,WPN,hashStr,RNG,MSTAT,G,boot,frame,startNewGame,startEncounter,beginArena,useSkill,playerAttack,castSkill,addXp,openDialog,dialogClick,saveGame,loadGame,respawn,defeat,victory,endArena,SHAPES,RACES,CLASSES,genKit,kitAtLevel,makeAlly,makeEnemy,updateCombat,heightAt,biomeAt,renderMenu,openMenu,closeMenu,hurt,syncFollowers,nearestNpc,TOWNS,deriveStats,dodge,spawnWave,leaveArena,MODS,DMG_SHAPES,EL,hasSave,renderCreate,initCreate,setupChapter,townInfo,SLOT_LEVELS,shoot,usePotion,rollLoot,updateExplore,genChapter,MUS,musicUpdate,musicStart,musicTick,musicMode,assistAim,updateTouchHud,enableTouch,updateHud,audioCtx,sfx,modeCfg,TCH,genQuest,acceptQuest,questKill,DGB,updateGates,dgInfo,nearestDungeons,onPackDefeated,offerSpecial,completeQuest,QMAX,waypointList,updateWaypoints,portraitURL,partyTabHtml,questsTabHtml,siteInfo,updateSites,updateTowns,questFor,npcQuestState,gateProximity,nextDungeonRoom,spawnCamp,updatePickups,restoreQuestWorld,genCitizen,npcMenu,forgeOffer,dgLevel,refreshPlayer,buildWaves,lmInfo,buildLandmark,updateLandmarks,LMB,LMCOL,LM_FOUND,resetLandmarks,SLOTS,genItem,genArmor,giveItem,itemScore,equipItem,gearLook,classVariants,WVAR,spawnDrop,updateDrops,dropLoot,settleDrops,BAG_MAX,equippedOf,randSlot,gearSum,itemTip,CLS_BY_ID,groundY,townTier,townRepAdd,townBaseTier,TIER_Q,buildTown,buildCity,updateRise,armorStock,tomeStock,PETS,makePet,syncPet,updatePet,shopClick,shopMenu,qmaxFor,settlementReport,npcMenu,dialogClick,genWeapon,EL,genTerrainSkill,dgRooms,dgLevel,genSpecial,buildWaves,packLevel,weaponOrnament,wvarFor,WQ,castSkill,tomeStock,updatePillars,TERRAIN,XPROP,XPROP_BIOME,XWPN,XWVAR,XW_N0,XSK,XSK_W,XS_CAST';
const fn = new Function(...names, src + '\n;return {' + exportsList + '};');
const X = fn(...names.map((n) => sandbox[n]));
const G = X.G;
function flush() { while (timers.length) { const t = timers.shift(); t.fn(); } }
let clock = 100000;
function run(sec, hook, dt) {
  dt = dt || 1 / 30;
  for (let t = 0; t < sec; t += dt) { if (hook) hook(t); clock += dt * 1000; X.frame(clock); flush(); }
}
function assert(c, m) { if (!c) { console.log('ASSERT FAIL:', m); process.exitCode = 1; } }
if (!process.env.CUTS) G.cutsOff = true;
G.noEvents = true; G.noInsights = true;
module.exports = { THREE_REAL: THREE,  win: sandbox.window, X, G, run, flush, assert, THREE, timers, els, stats: () => ({ geoDisposed, renders }) };
