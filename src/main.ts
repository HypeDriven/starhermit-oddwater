import { showCursor, hideCursor } from "./cursor.js";
import { localizedStyle as __l10nStyle } from "./l10n/font.js";
import { localizedDrawOptions as __l10nDrawOptions } from "./l10n/font.js";
import { withLanguageRender as __l10nRender } from "./l10n/menu.js";
// localization-runtime:attached
import { localizedFont as __l10nFont, setLocalizedStyles as __l10nStyles } from "./l10n/font.js";
import { openLocalizedOptions as __l10nOptions } from "./l10n/menu.js";
// display-localization:attached
import { localizedText as __displayText, preserveUserText as __keepDisplayText } from "./l10n/text.js";
import { frame, onFixedUpdate, onRender, onStart, onSuspend, onQuit, setFixedRate, levelSettings, setBusy, setReady } from 'starhermit:engine';
import { AmbientLight, HemisphereLight, DirectionalLight, PointLight, BoxGeometry, SphereGeometry, CylinderGeometry, TorusGeometry, BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, MeshBasicMaterial, PerspectiveCamera, Color, Group, Vector3, OrthographicCamera, FogExp2, DoubleSide, ACESFilmicToneMapping, scene, renderer } from 'starhermit:scene';
import { onAction, onPointerButton, onPointerMove, onWheel, onKey, onTouch, gamepads } from 'starhermit:input';
import { storage } from 'starhermit:storage';
import * as draw from 'starhermit:draw';
import * as ui from 'starhermit:ui';
import {newAquarium,restoreAquarium,advance,swim,feed,feedSide,waterChange,waterChangeSide,harmony,sideHarmony,species,addFish,clamp,isDay,isSideDay,comfort,sideComfort,foods,upgrade,rinseFilter,rinseSide,trimPlants,plantAquarium,plantSide,startNursery,welcomeFry,observe,observeMorph,completeProject,record,rehomeFish,moveFishToTank,setHeater,setSideHeater,placeHardscape,moveHardscape,removeHardscape,newWeekAquarium,namedWeeks} from './simulation.js';
import type {Fish,FoodKind,WeekId} from './simulation.js';
import {budgets as graphicsBudgets} from './graphics.js';
import {createFish as makeFish,animateFish,updateFishQuality,removeFishVisual,syncFishVisuals} from './fish.js';
import {prepareSound,toggleSound,soundEnabled,sound} from './sound.js';
import {AquariumWater,setSubmergedMaterial,updateSubmergedMaterials} from './water/aquarium.js';
import {leafScattering} from './tissue.js';
import {Gravel} from './gravel.js';
import {Invertebrates} from './invertebrates.js';
import type {Resident} from './invertebrates.js';
import {HabitatGarden} from './habitats.js';
import {setHabitat,startBrood,welcomeShrimp,shareShrimp,recordBehaviour,noteFor,crewActivity} from './ecology.js';
import type {HabitatKind} from './ecology.js';
import {notebook,drawNotebook} from './notebook.js';
import {Cinematic} from './cinematic.js';
import {rocks,branches} from './obstacles.js';
import type {HardscapeKind,HardscapePiece} from './obstacles.js';
import type {CinematicView} from './cinematic.js';

let tank=newAquarium();
try{tank=restoreAquarium(storage.getJson('oddwater-v1'));}catch{}
let time=0,speed=1,view='tank',activeTool='observe',tab='care',selected=-1,toast='Welcome, keeper. Explore care, tiny habitats and field notes in Notebook.',toastUntil=9,saveClock=0,lightOn=true;
let rehomeConfirmation=-1,moveConfirmation=-1,dragHardscapeId=-1;
let lightPreview:'auto'|'day'|'night'='auto';
let yaw=.18,pitch=.26,distance=22.4,dragging=false,dragX=0,dragY=0,downX=0,downY=0,moved=false,showHelp=false;
let filterBody:Mesh|undefined;
let habitatGarden:HabitatGarden|undefined;
let substrate:Gravel|undefined,aquariumWater:AquariumWater|undefined,residents:Invertebrates|undefined,selectedResident:Resident|undefined;
let width=1280,height=800,S=1,compact=false;
const C={ink:'#e5ece1',muted:'#91a99f',lime:'#d4eda2',gold:'#efd69b',panel:'#102c2a',line:'#35514a'};
const camera=new PerspectiveCamera(40,16/9,.1,100);renderer.camera=camera;scene.background=new Color(0x071a1b);scene.fog=new FogExp2(0x0b2928,.016);renderer.antialias='fxaa';renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;
const sun=new DirectionalLight(0xf1ffe2,2.8);sun.position.set(-3,11,6);scene.add(sun,sun.target,new HemisphereLight(0x9ce8cd,0x24302a,.95),new AmbientLight(0x8bc3bd,.3));renderer.shadowMap.enabled=false;sun.castShadow=false;sun.shadow.camera=new OrthographicCamera(-10,10,9,-9,.1,35);sun.shadow.mapSize=2048;sun.shadow.bias=-.00015;sun.shadow.normalBias=.025;sun.shadow.radius=2;
const glow=new PointLight(0xbbeeca,8,19);glow.position.set(0,6,0);scene.add(glow);
const smallSphere=new SphereGeometry(1,8,6),box=new BoxGeometry(1,1,1);
function material(color:number,rough=.6){const m=new MeshStandardMaterial({color,roughness:rough,metalness:.06});setSubmergedMaterial(m);return m;}
const wood=material(0x51422d,.93),rim=material(0x354a42,.35),sand=material(0x8b8263,.94),black=material(0x081716,.7);
const scapeStoneMat=material(0x5d695b,.95);
setSubmergedMaterial(scapeStoneMat,{surface:`fn surface(s: Surface) -> Surface {var o=s;let p=s.world*35.0;let grain=sin(p.x+sin(p.z*1.8))*sin(p.y+p.z)*.07+sin(s.world.y*30.0+s.world.x*12.0)*.055;o.base_color=vec4f(s.base_color.rgb*(.82+grain),s.base_color.a);return o;}`});
function mesh(geo:BufferGeometry,mat:MeshStandardMaterial|MeshBasicMaterial,x:number,y:number,z:number,sx=1,sy=1,sz=1,parent:Group|typeof scene=scene){const m=new Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=mat instanceof MeshStandardMaterial&&!mat.transparent;m.receiveShadow=true;parent.add(m);return m;}
function branch(a:Vector3,b:Vector3,r1:number,r2:number,mat=wood,parent:Group|typeof scene=scene){const d=b.clone().sub(a);const m=new Mesh(new CylinderGeometry(r2,r1,d.length(),9),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new Vector3(0,1,0),d.normalize());m.castShadow=mat instanceof MeshStandardMaterial&&!mat.transparent;m.receiveShadow=true;parent.add(m);return m;}
setSubmergedMaterial(wood,{surface:`fn surface(s: Surface) -> Surface {var o=s;let bark=sin(s.uv.x*90.0+sin(s.uv.y*16.0)*2.0)*.12+sin(s.uv.x*210.0+s.uv.y*9.0)*.05;o.base_color=vec4f(s.base_color.rgb*(.7+bark),s.base_color.a);o.roughness=.94;return o;}`});
setSubmergedMaterial(sand,{surface:`fn surface(s: Surface)->Surface{var o=s;let grain=sin(s.world.x*120.0+s.world.z*70.0)*sin(s.world.z*170.0);o.base_color=vec4f(s.base_color.rgb*(0.94+grain*0.06),s.base_color.a);return o;}`});
const mainTankGroup=new Group();scene.add(mainTankGroup);
const sideTankGroup=new Group();sideTankGroup.visible=false;scene.add(sideTankGroup);
const hardscapeGroup=new Group();mainTankGroup.add(hardscapeGroup);
const hardscapeVisuals=new Map<number,Group>();
const scapeStoneGeo=(()=>{const g=new SphereGeometry(1,16,12),ra=g.getAttribute('position')!,a=ra.array;for(let j=0;j<a.length;j+=3){const n=1+.1*Math.sin(a[j]*7+a[j+2]*5)+.06*Math.cos(a[j+1]*10-a[j+2]*6);a[j]*=n;a[j+1]*=n;a[j+2]*=n;}g.computeVertexNormals();return g;})();
// Leave a few frames for the built-in materials and touch controls to paint.
const detailStartFrame=12;
let graphicsLevel='';
function updateGraphics(){
 const f=frame(),intro=f.frame<detailStartFrame;
 const quality=intro?'low':f.quality;
 const levelName=intro?'quantum':f.level;
 if(graphicsLevel===levelName)return;
 graphicsLevel=levelName;
 const q=graphicsBudgets[quality],level=levelSettings(levelName);
 renderer.antialias=level.antialias;
 renderer.motionBlur = q.bloom ? { intensity: 0.25, samples: 8, maxPixels: 16, targetFps: 60, camera: false } : null;
 renderer.shadowMap.enabled=q.shadow>0&&level.shadows;
 sun.castShadow=renderer.shadowMap.enabled;
 sun.shadow.mapSize=q.shadow||512;
 sun.shadow.penumbra=q.bloom?{angle:1.2,samples:12,maxRadius:.7}:null;
 renderer.ao=q.aoSamples?{blendIntensity:.48,radius:.36,samples:q.aoSamples,resolution:q.aoResolution}:null;
 renderer.bloom=q.bloom?{strength:.08,radius:.25,threshold:1.1,resolution:q.bloom}:null;
 if(substrate)substrate.mesh.count=Math.min(q.gravel,substrate.model.stones.length);
 updateSubmergedMaterials(quality);
 aquariumWater?.setQuality(quality);
}
function fillTank(frameNumber:number){
 if(!substrate&&frameNumber>=2){
  const modestDevice=levelSettings(frame().levelCeiling).index<=3;
  substrate=new Gravel(modestDevice?graphicsBudgets.low.gravel:graphicsBudgets.high.gravel);
  substrate.mesh.count=graphicsBudgets.low.gravel;
  mainTankGroup.add(substrate.mesh);
 }else if(substrate&&!habitatGarden&&frameNumber>=3){
  habitatGarden=new HabitatGarden(substrate);
  habitatGarden.update(tank);
 }else if(substrate&&!residents&&frameNumber>=4){
  residents=new Invertebrates(substrate,tank);
 }
}
function buildTank(){
 mesh(box,black,0,-1.17,0,14.6,1.85,6.6,mainTankGroup);mesh(box,rim,0,-.28,0,14.5,.2,6.5,mainTankGroup);mesh(box,sand,0,-.04,0,14,.35,6,mainTankGroup);
 const back=new MeshBasicMaterial({color:0x0d3633});mesh(box,back,0,2.9,-3.07,14.1,6.1,.07,mainTankGroup);
 const glass=new MeshBasicMaterial({color:0x86cfba,transparent:true,opacity:.045,side:DoubleSide,depthWrite:false});
 mesh(box,glass,-7.05,2.9,0,.06,6.1,6,mainTankGroup);mesh(box,glass,7.05,2.9,0,.06,6.1,6,mainTankGroup);
 for(const x of [-7.1,7.1])for(const z of [-3.1,3.1])mesh(box,rim,x,2.95,z,.055,6.25,.055,mainTankGroup);
 for(const z of [-3.1,3.1]){mesh(box,rim,0,6.05,z,14.3,.06,.06,mainTankGroup);mesh(box,rim,0,.02,z,14.3,.06,.06,mainTankGroup);}
 const strip=new MeshBasicMaterial({color:0xd3f6cd});mesh(box,strip,0,6.3,-.3,10,.045,.16,mainTankGroup);branch(new Vector3(-5.1,6.05,-3),new Vector3(-5.1,6.3,-.3),.025,.025,rim,mainTankGroup);branch(new Vector3(5.1,6.05,-3),new Vector3(5.1,6.3,-.3),.025,.025,rim,mainTankGroup);
 for(let i=0;i<8;i++){const rock=new SphereGeometry(1,24,16);const ra=rock.getAttribute('position')!;const a=ra.array;for(let j=0;j<a.length;j+=3){const n=1+.1*Math.sin(a[j]*8+a[j+2]*4)+.065*Math.cos(a[j+1]*11-a[j+2]*7);a[j]*=n;a[j+1]*=n;a[j+2]*=n;}rock.computeVertexNormals();const spec=rocks[i]!;const rm=material(spec.color,.98);setSubmergedMaterial(rm,{surface:`fn surface(s: Surface) -> Surface {var o=s;let p=s.world*35.0;let grain=sin(p.x+sin(p.z*1.8))*sin(p.y+p.z)*.07+sin(s.world.y*30.0+s.world.x*12.0)*.055;o.base_color=vec4f(s.base_color.rgb*(.8+grain),s.base_color.a);return o;}`});const m=mesh(rock,rm,spec.x,spec.y,spec.z,...spec.r,mainTankGroup);m.rotation.set(...spec.rot);}
 for(const b of branches)branch(new Vector3(...b.a),new Vector3(...b.b),b.ra,b.rb,wood,mainTankGroup);
 // Sponge filter, lift tube and gentle air return.
 const sponge=material(0x172b27,.97);filterBody=mesh(box,sponge,6.45,.95,-2.15,.65,1.6,.65,mainTankGroup);branch(new Vector3(6.45,1,-2.15),new Vector3(6.45,5.5,-2.15),.055,.055,rim,mainTankGroup);
 // 45 L side observation tank: compact glass cube with warm slate backing and soft sand bed.
 mesh(box,black,0,-1.05,0,8.2,1.65,4.2,sideTankGroup);mesh(box,rim,0,-.22,0,8.1,.16,4.1,sideTankGroup);mesh(box,sand,0,-.02,0,7.6,.3,3.6,sideTankGroup);
 const sideBack=new MeshBasicMaterial({color:0x123a3c});mesh(box,sideBack,0,2.4,-1.88,7.7,4.9,.06,sideTankGroup);
 mesh(box,glass,-3.85,2.4,0,.05,4.9,3.7,sideTankGroup);mesh(box,glass,3.85,2.4,0,.05,4.9,3.7,sideTankGroup);
 for(const x of [-3.9,3.9])for(const z of [-1.9,1.9])mesh(box,rim,x,2.42,z,.05,5.0,.05,sideTankGroup);
 for(const z of [-1.9,1.9]){mesh(box,rim,0,4.88,z,7.9,.055,.055,sideTankGroup);mesh(box,rim,0,.02,z,7.9,.055,.055,sideTankGroup);}
 mesh(box,strip,0,5.12,-.2,5.6,.04,.14,sideTankGroup);
 const sideSponge=material(0x1a302b,.95);mesh(box,sideSponge,3.3,.75,-1.25,.5,1.1,.5,sideTankGroup);branch(new Vector3(3.3,.8,-1.25),new Vector3(3.3,4.45,-1.25),.045,.045,rim,sideTankGroup);
 const sideWater=new MeshBasicMaterial({color:0x6bc4b4,transparent:true,opacity:.18,side:DoubleSide,depthWrite:false});
 const sw=mesh(box,sideWater,0,4.72,0,7.6,.04,3.6,sideTankGroup);sw.renderOrder=20;
}
function leafGeo(len:number,w:number){const v:number[]=[],uv:number[]=[],ix:number[]=[];for(let j=0;j<=14;j++){const t=j/14;const wj=Math.sin(Math.PI*t)**.82*w*(1+.055*Math.sin(t*25));for(const side of [-1,0,1]){v.push(side*wj,len*t,Math.sin(t*Math.PI)*len*.2+(1-Math.abs(side))*wj*.35);uv.push((side+1)*.5,t);}}for(let j=0;j<14;j++)for(let k=0;k<2;k++){const a=j*3+k;ix.push(a,a+1,a+3,a+1,a+4,a+3);}const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(v,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;}

const plants:Group[]=[];
const sidePlants:Group[]=[];
const greens=[0x3c7140,0x578849,0x255d37,0x76944c,0x9a7850];
function plant(x:number,z:number,tall:boolean,targetGroup:Group=mainTankGroup,list:Group[]=plants){const g=new Group();g.position.set(x,.14,z);targetGroup.add(g);list.push(g);const n=tall?10:7;for(let j=0;j<n;j++){const a=j*2.4;const len=(tall?2.1:1)*(.7+Math.random()*.6);const lm=material(greens[j%greens.length],.68);lm.side=DoubleSide;setSubmergedMaterial(lm,{light:leafScattering,surface:`fn surface(s: Surface) -> Surface {var o=s;let rib=1.0-smoothstep(.01,.035,abs(s.uv.x-.5));let veins=pow(abs(sin(s.uv.y*110.0+abs(s.uv.x-.5)*25.0)),20.0);o.base_color=vec4f(s.base_color.rgb*(.9+rib*.25+veins*.08),s.base_color.a);o.roughness=.51;return o;}`});const l=mesh(leafGeo(len,tall?.12:.22),lm,Math.cos(a)*.08,0,Math.sin(a)*.08,1,1,1,g);l.rotation.set(Math.cos(a)*.55,a,Math.sin(a)*.55);}return g;}
function buildPlants(){for(const [x,z,t] of [[-5.9,-2.1,1],[-4.8,-2.3,1],[-3.8,-2.2,1],[-1.8,-2.1,1],[3.6,-2.3,1],[4.6,-2.3,1],[5.5,-1.4,1],[-5.4,1.7,0],[3.8,1.7,0],[4.8,1.3,0],[-2.8,.7,0],[1.5,-1.8,0],[-6,.3,0],[5.7,.4,0]])plant(x,z,!!t);for(let i=0;i<18;i++)plant(-6+Math.random()*12,Math.random()*4.4-2.2,false).scale.set(.4,.4,.4);}
function syncSidePlants(){while(sidePlants.length<tank.sideTank.plants){const i=sidePlants.length;plant(-2.7+(i%6)*1.05,-1.1+Math.floor(i/6)*1.4,i<4,sideTankGroup,sidePlants);}}
function makeHardscapeVisual(piece:HardscapePiece){
 const g=new Group();
 if(piece.kind==='stone'){
  const m=mesh(scapeStoneGeo,scapeStoneMat,0,.22,0,.46,.32,.40,g);m.rotation.set(.2,.4,.15);
 }else{
  branch(new Vector3(-.62,.14,0),new Vector3(.62,.42,0),.15,.08,wood,g);
  branch(new Vector3(-.1,.24,0),new Vector3(.28,.64,.16),.07,.025,wood,g);
  branch(new Vector3(-.3,.18,0),new Vector3(-.56,.34,-.22),.06,.02,wood,g);
 }
 hardscapeGroup.add(g);
 return g;
}
function syncHardscapeVisuals(){
 const ids=new Set(tank.hardscape.map(h=>h.id));
 for(const [id,g] of hardscapeVisuals){if(!ids.has(id)){hardscapeGroup.remove(g);hardscapeVisuals.delete(id);}}
 for(const piece of tank.hardscape){
  let g=hardscapeVisuals.get(piece.id);
  if(!g){g=makeHardscapeVisual(piece);hardscapeVisuals.set(piece.id,g);}
  const y=substrate?substrate.model.heightAt(piece.x,piece.z)+.04:.16;
  g.position.set(piece.x,y,piece.z);g.rotation.y=piece.rot;
 }
}
function activeFishList(){return tank.activeTank==='side'?tank.sideTank.fish:tank.fish;}
function activePelletList(){return tank.activeTank==='side'?tank.sideTank.pellets:tank.pellets;}
function applyTankView(){
 const inSide=tank.activeTank==='side';
 mainTankGroup.visible=!inSide;
 sideTankGroup.visible=inSide;
 if(aquariumWater)aquariumWater.group.visible=!inSide;
 if(residents)residents.group.visible=!inSide;
 if(habitatGarden)habitatGarden.setVisible(!inSide);
 syncFishVisuals(activeFishList());
 syncSidePlants();
 syncHardscapeVisuals();
}
function createFish(f:Fish){scene.add(makeFish(f).root);}
const pelletVisuals:Mesh[]=[];const pelletMat=material(0xc99655,.8);
const nurseryEggs=new Group();mainTankGroup.add(nurseryEggs);const eggMaterial=new MeshStandardMaterial({color:0xe3dba7,emissive:0x5d6732,emissiveIntensity:.35,roughness:.3});nurseryEggs.position.set(-5.1,.78,-1.9);for(let i=0;i<6;i++)mesh(smallSphere,eggMaterial,(i%3)*.10,Math.floor(i/3)*.12,0,.045,.055,.045,nurseryEggs);habitatGarden?.update(tank);
nurseryEggs.visible=false;
const selectionHalo=new Mesh(new TorusGeometry(.43,.012,6,40),new MeshBasicMaterial({color:0xe4eaa3,transparent:true,opacity:.65,depthWrite:false}));selectionHalo.rotation.x=Math.PI/2;scene.add(selectionHalo);selectionHalo.visible=false;
function notify(s:string){toast=s;toastUntil=time+6;}
function save(){try{storage.setJson('oddwater-v1',tank as never);}catch{notify('Save unavailable. Keep this session open to retain progress.');}}
function useFeed(){
 const inSide=tank.activeTank==='side';
 const ok=inSide?feedSide(tank):feed(tank);
 if(ok){
  const count=activePelletList().length;
  notify(count>(inSide?12:24)?'A little goes a long way. Uneaten food becomes waste.':tank.foodKind==='flakes'?'Dinner is served. Watch the school rush to the flakes.':'Dinner is served. Watch the school find the food.');
  activeTool='observe';sound('feed');
  if(!inSide){aquariumWater?.ripple(0,0,.07);if(tank.foodKind==='flakes'){aquariumWater?.ripple(.35,.2,.05);aquariumWater?.ripple(-.3,-.15,.05);}}
  save();
 }else notify('There is already plenty of food in the water.');
}
function addPlant(){
 if(tank.activeTank==='side'){const msg=plantSide(tank);syncSidePlants();notify(msg);save();return;}
 const before=tank.plants,message=plantAquarium(tank);if(tank.plants>before){plant((Math.random()-.5)*11,(Math.random()-.5)*4,Math.random()>.5);record(tank,'A new plant takes root.');}notify(message);save();
}
function switchActiveTank(next:'main'|'side'){
 if(tank.activeTank===next)return;
 tank.activeTank=next;selected=-1;selectedResident=undefined;rehomeConfirmation=-1;moveConfirmation=-1;dragHardscapeId=-1;activeTool='observe';tab='care';
 applyTankView();
 notify(next==='side'?'Viewing the 45 L side tank. Its water runs independently.':'Back at the 180 L main tank.');
 save();
}
function notebookAction(action:string,value?:string|number){
 if(action==='feed'||action==='plant'){doAction(action);return;}
 let message='';
 if(action==='target-feed'){activeTool='feed';selected=-1;selectedResident=undefined;notebook.open=false;notify('Tap the water to place a small meal for nearby neighbours.');return;}
 if(action==='food'){tank.foodKind=value as FoodKind;message=foods[tank.foodKind].hint;}
 if(action==='filter'||action==='aerator')message=upgrade(tank,action);
 if(action==='rinse')message=tank.activeTank==='side'?rinseSide(tank):rinseFilter(tank);
 if(action==='trim')message=trimPlants(tank);
 if(action==='nursery')message=startNursery(tank,Number(value));
 if(action==='welcome-fry'){message=welcomeFry(tank);applyTankView();}
 if(action==='light-hours'){if(tank.activeTank==='side'){tank.sideTank.lightHours=Number(value);record(tank,'Side tank light period set to '+value+' hours.');}else{tank.lightHours=Number(value);record(tank,'Light period set to '+value+' hours.');}message='Light cycle updated. Plants grow by day; the tank rests at night.';}
 if(action==='heater'&&typeof value==='number'){if(tank.activeTank==='side')setSideHeater(tank,value);else setHeater(tank,value);}
 if(action==='project')message=completeProject(tank)?'Project complete. A new keeper project is waiting.':'Keep tending this project; it will be ready in time.';
 if(action==='habitat'){const [slot,kind]=String(value).split(':');message=setHabitat(tank,Number(slot),kind as HabitatKind);}
 if(action==='add-hardscape'){message=placeHardscape(tank,value as HardscapeKind);syncHardscapeVisuals();}
 if(action==='remove-hardscape'){message=removeHardscape(tank,Number(value));syncHardscapeVisuals();}
 if(action==='move-hardscape'){tank.activeTank='main';applyTankView();activeTool='scape';selected=-1;selectedResident=undefined;notebook.open=false;notify('Drag any driftwood or stone across the gravel. Tap Done when finished.');return;}
 if(action==='start-week'){
  if(!tank.week){try{storage.setJson('oddwater-sandbox-v1',tank as never);}catch{}}
  tank=newWeekAquarium(value as WeekId,tank.completedWeeks);
  selected=-1;selectedResident=undefined;rehomeConfirmation=-1;moveConfirmation=-1;activeTool='observe';notebook.open=false;
  applyTankView();residents?.sync(tank);habitatGarden?.update(tank);
  const spec=namedWeeks.find(w=>w.id===value);
  notify(`Named week started: ${spec?.title??value}.`);save();return;
 }
 if(action==='exit-week'){
  const done=[...tank.completedWeeks];
  let restored=newAquarium();
  try{const raw=storage.getJson('oddwater-sandbox-v1');if(raw)restored=restoreAquarium(raw);}catch{}
  restored.completedWeeks=[...new Set([...restored.completedWeeks,...done])];
  restored.week=null;
  tank=restored;selected=-1;selectedResident=undefined;rehomeConfirmation=-1;moveConfirmation=-1;activeTool='observe';notebook.open=false;
  applyTankView();residents?.sync(tank);habitatGarden?.update(tank);
  notify('Returned to your main aquarium.');save();return;
 }
 if(action==='brood')message=startBrood(tank,harmony(tank));
 if(action==='welcome-shrimp')message=welcomeShrimp(tank);
 if(action==='share-shrimp'){message=shareShrimp(tank);selectedResident=undefined;}
 if(action==='field-note'&&selectedResident)message=recordBehaviour(tank,selectedResident.id,isDay(tank));
 residents?.sync(tank);
 if(message)notify(message);save();
}
function findNeighbour(key:string){
 selected=-1;selectedResident=undefined;rehomeConfirmation=-1;moveConfirmation=-1;
 if(key.startsWith('fish-id-')){
  const id=Number(key.slice(8)),list=activeFishList();
  selected=list.findIndex(f=>f.id===id);
 }else if(key.startsWith('fish-')){
  const t=Number(key.slice(5)),list=activeFishList();
  selected=list.findIndex(f=>f.type===t);
  if(selected<0){notify('Add this species from Meet the neighbours first.');return;}
 }else{
  if(tank.activeTank==='side')switchActiveTank('main');
  selectedResident=residents?.animals.find(r=>key.startsWith('resident-')?r.id===Number(key.slice(9)):r.name===key);
 }
 if(selected>=0||selectedResident){
  const f=selected>=0?activeFishList()[selected]:undefined;
  const fresh=observe(tank,selectedResident?.name??(f?'fish-'+f.type:key));
  const wash=f?observeMorph(tank,f):null;
  if(wash)notify('A rare colour wash recorded in the field guide!');
  else if(fresh)notify('A new field-guide observation.');
  notebook.open=false;activeTool='observe';view='tank';tab='care';save();
 }
}
function doAction(a:string){
 const inSide=tank.activeTank==='side';
 if(a==='feed')useFeed();
 if(a==='change'){
  if(inSide){waterChangeSide(tank);sound('water');notify('Side tank: 30% water changed.');save();}
  else{waterChange(tank);sound('water');aquariumWater?.ripple(5.5,-1.6,.16);substrate?.model.disturb(5.5,-1.6,.8,2.2);notify('30% water changed. Dissolved waste is diluted; the filter stays alive.');save();}
 }
 if(a==='plant')addPlant();
 if(a==='clean'){if(inSide)tank.sideTank.algae=Math.max(0,tank.sideTank.algae-.18);else tank.algae=Math.max(0,tank.algae-.18);notify('Glass polished. A clearer window into a small world.');save();}
 if(a==='watch')startTour();
}
const css=ui.stylesFromCss(`button { background:#163531; color:#dbe6da; border:1px solid #3b554b; border-radius:9px; padding:10px 16px; font-size:14px; min-height:44px; } button:hover {background:#294c40;border-color:#aec48b;} button:selected {background:#cce49a;color:#17342a;border-color:#cce49a;} button:disabled {opacity:.4;} .small {padding:7px 11px;min-height:34px;font-size:12px;} .notebook-tab {padding:7px 4px;min-height:34px;font-size:12px;} .heater-selected {background:#cce49a;color:#17342a;border-color:#cce49a;} .primary {background:#cce49a;color:#18362c;border-color:#cce49a;} .clear {background:#0d2724;border-color:#385247;} label {color:#dce6db;font-size:14px;} paragraph {color:#9bb1a4;font-size:14px;} .serif {font-family:serif;font-size:25px;} .shop {width:220px; min-height:80px;text-align:left;} .mobile {padding:9px 10px;font-size:12px;} `);__l10nStyles(css.styles);
function txt(s:string,x:number,y:number,size=14,color=C.ink,font='sans-serif',align:'start'|'center'|'end'='start'){draw.text(__displayText(s),x*S,y*S,__l10nDrawOptions({size:size*S,color,font: __l10nFont(font),align}));}
function line(x:number,y:number,w:number){draw.line(x*S,y*S,(x+w)*S,y*S,C.line,1);}
function rect(x:number,y:number,w:number,h:number,color:string,r=0){if(r)draw.roundRect(x*S,y*S,w*S,h*S,r*S,color);else draw.rect(x*S,y*S,w*S,h*S,color);}
function button(id:string,label:string,x:number,y:number,w:number,style='',selectedFlag=false){if(notebook.open)return false;let clicked=false;ui.area({x:x*S,y:y*S,width:w*S,height:60*S},()=>{clicked=ui.id(id).style(__l10nStyle(style)).button(__displayText(label),{selected:selectedFlag});});return clicked;}
const tasks=[{title:'Dinner with the neighbours',detail:'Feed your fish for the first time',done:()=>tank.fed>0},{title:'A little more wilderness',detail:'Grow your planting to 11 plants',done:()=>tank.plants>=11},{title:'An excellent glass of water',detail:'Complete a 30% water change',done:()=>tank.changed>0},{title:'A clean sponge',detail:'Rinse the filter sponge in old tank water',done:()=>tank.counters.rinsed>0}];
function hud(){const f=frame();S=ui.preferences().scale;width=f.width/S;height=f.height/S;compact=width<850;const w=width,h=height;
 const safeHeight=h-f.safeArea.bottom/S;
 const roomyToolbar=compact&&w>=600;
 // Idle / cinematic mode hides ALL UI/HUD overlays (no bars, captions or hint text).
 if(cine.active){tourOverlay(w,h);return;}
 const inSide=tank.activeTank==='side';
 // The aquarium stays visible behind a restrained instrument-like HUD.
 rect(0,0,w,78,'#091e1bea');line(24,77,w-48);txt('ODDWATER',compact?18:28,17,compact?22:27,C.lime,'serif');txt('A FRESHWATER AQUARIUM',compact?18:29,49,compact?8:10,C.muted);
 if(!compact&&w>1050){
  const activeWeekSpec=tank.week?namedWeeks.find(wk=>wk.id===tank.week!.id):undefined;
  txt(inSide?'OBSERVATION  /  45 L':activeWeekSpec?`NAMED WEEK  /  ${activeWeekSpec.title.toUpperCase()}`:'FRESHWATER  /  180 L',w/2,23,11,activeWeekSpec?C.gold:C.muted,'monospace','center');
  txt(inSide?'A companion observation tank.':activeWeekSpec?(tank.week!.completed?'The water held! Return to main tank in Goals.':`${tank.week!.held.toFixed(1)} / ${tank.week!.target} h held`):'A planted community tank.',w/2,42,15,C.ink,'serif','center');
 }
 if(!compact&&button('notebook','Notebook  J',260,20,112,'small',notebook.open)){notebook.open=!notebook.open;showHelp=false;}
 if(!compact&&button('tank-switch',inSide?'Main 180 L':'Side 45 L',380,20,104,'small',inSide))switchActiveTank(inSide?'main':'side');
 if(button('options','⚙',w-59,19,40,'small'))__l10nOptions();if(button('help','?',w-105,19,40,'small',showHelp))showHelp=!showHelp;if(!compact&&button('sound',soundEnabled()?'Sound on':'Sound off',w-193,20,84,'small',soundEnabled()))toggleSound();
 if(!compact){leftPanel(25,107);rightPanel(w-240,107);}
 else {
  const curH=Math.round(inSide?sideHarmony(tank):harmony(tank)),curT=inSide?tank.sideTank.temp:tank.temp;
  rect(14,91,w-28,43,'#102c2ae8',10);txt(curH+'% harmony',26,104,13,C.lime);txt(curT.toFixed(1)+' °C',w/2,104,13,C.ink,'sans-serif','center');txt(inSide?'45 L Side':'Day '+(Math.floor(tank.hours/24)+1),w-28,104,13,C.muted,'sans-serif','end');
 }
 if(!compact){txt(inSide?'45 L SIDE TANK':'THE TANK',w/2,101,12,C.lime,'monospace','center');txt(activeTool==='scape'?'Drag driftwood or stones across the gravel':activeTool==='feed'?'Tap the water to place food':'Drag to orbit  ·  Scroll to get closer  ·  Click a fish to meet it',w/2,122,11,C.muted,'sans-serif','center');}
 if(activeTool==='scape'){if(button('done-scape','Done scaping',w/2-70,compact?188:145,140,'primary'))activeTool='observe';}
 const by=safeHeight-(compact?145:122);rect(compact?10:25,by,w-(compact?20:50),compact?134:105,'#0c2422f2',14);
 if(!compact){txt('KEEPER’S TOOLS',45,by+14,10,C.muted,'monospace');txt(activeTool==='feed'?'Tap the water to sprinkle food.':activeTool==='scape'?'Drag driftwood or stone to move it.':'Leave it be for a while and the camera will wander.',w-44,by+14,11,C.muted,'sans-serif','end');}
 const labels=['Feed','Water change','Plant','Clean glass','Watch'];const ids=['feed','change','plant','clean','watch'];const gap=compact?5:10,start=compact?20:45;
 const sx=roomyToolbar?w-238:compact?20:w-294;
 const toolsWidth=roomyToolbar?sx-start-18:w-40;
 const bw=compact?(toolsWidth-gap*4)/5:124;
 const toolY=by+(roomyToolbar?33:compact?12:36);
 for(let i=0;i<5;i++){if(button(ids[i],compact?['Feed','Water','Plant','Clean','Watch'][i]:labels[i],start+i*(bw+gap),toolY,bw,i===0?'primary':compact?'mobile':'',activeTool===ids[i]))doAction(ids[i]);}
 const sy=by+(roomyToolbar?33:compact?73:41);txt(compact?'TIME':'TIME FLOWS',sx,sy-13,9,C.muted,'monospace');for(let i=0;i<4;i++){const val=[0,1,5,20][i];if(button('speed'+i,['Ⅱ','1×','5×','20×'][i],sx+i*57,sy,54,'small',speed===val))speed=val;}
 if(!compact){if(button('light',lightPreview==='auto'?'Light: Auto':lightPreview==='day'?'Daylight':'Moonlight',w-240,523,110,'small',!lightOn)){lightPreview=lightPreview==='auto'?'night':lightPreview==='night'?'day':'auto';}}
 if(compact){
  const smallPhone=w<365;
  if(button('notebook-mobile','Notebook',smallPhone?96:112,143,smallPhone?84:96,'small',notebook.open)){notebook.open=!notebook.open;showHelp=false;view='tank';}
  if(button('zoom-in','+',19,143,smallPhone?36:42,'small'))distance=clamp(distance-2,10.2,31);
  if(button('zoom-out','−',smallPhone?58:65,143,smallPhone?36:42,'small'))distance=clamp(distance+2,10.2,31);
  if(button('tank-switch-mobile',inSide?'180 L':'45 L',smallPhone?184:213,143,smallPhone?46:66,'small',inSide))switchActiveTank(inSide?'main':'side');
  if(button('mobile-stats',view==='stats'?'Close':'Tank notes',w-(smallPhone?84:104),143,smallPhone?74:94,'small',view==='stats'))view=view==='stats'?'tank':'stats';
  if(view==='stats'){rect(14,187,w-28,Math.min(510,safeHeight-342),'#0d2b27f8',12); if(button('mobile-water','Water',27,199,75,'small',tab==='care'))tab='care'; if(button('mobile-journal','Journal',105,199,85,'small',tab==='journal'))tab='journal'; if(button('mobile-fish','Fish',195,199,65,'small',tab==='shop'))tab='shop'; if(tab==='care')rightPanel(28,253);else if(tab==='journal')mobileJournal(29,251);else mobileShop(29,251);}
 }
 const list=activeFishList();
 if(time<toastUntil){const tw=Math.min(w-32,620),ny=by-(selected>=0?360:selectedResident?279:57);rect((w-tw)/2,ny,tw,42,'#1c3e32f5',9);if(compact&&toast.length>51){const cut=toast.lastIndexOf(' ',51);txt(toast.slice(0,cut),w/2,ny+7,11,C.ink,'sans-serif','center');txt(toast.slice(cut+1),w/2,ny+23,11,C.ink,'sans-serif','center');}else txt(toast,w/2,ny+13,compact?11:13,C.ink,'sans-serif','center');}
 if(selectedResident&&!notebook.open)residentCard(w/2-145,by-222,selectedResident);
 if(selected>=0&&list[selected]&&!notebook.open)fishCard(w/2-160,by-304,list[selected]!);
 if(tab==='shop'&&!compact&&!notebook.open)shopPanel(w/2-266,136);
 if(showHelp)help(w,h);
 drawNotebook(tank,w,safeHeight,S,{act:notebookAction,find:findNeighbour});

}
function mobileJournal(x:number,y:number){txt('The keeper’s journal',x,y,21,C.lime,'serif');for(let i=0;i<tasks.length;i++){const task=tasks[i],yy=y+38+i*75,done=task.done();txt((done?'✓ ':'')+task.title,x,yy,12,done?C.lime:C.ink);txt(done?'Done.':task.detail,x,yy+21,10,C.muted);}}
function mobileShop(x:number,y:number){txt('Meet the neighbours',x,y,21,C.lime,'serif');for(let i=0;i<species.length;i++){const p=species[i]!,yy=y+36+i*66;txt(p.name,x,yy,15,C.ink,'serif');txt(p.eatsShrimp?'Hunts shrimp if moss is thin':'A group of '+p.group,x,yy+22,10,p.eatsShrimp?C.gold:C.muted);if(button('mobile-buy'+i,'Add group',x+177,yy+4,105,'small')){if(tank.fish.length+p.group>35)notify('The tank has reached its comfortable population limit.');else{addFish(tank,i,p.group);applyTankView();save();notify('New neighbours arrive.');}}}}
function leftPanel(x:number,y:number){txt('FIELD NOTES',x,y,10,C.muted,'monospace');txt('A world in a glass.',x,y+23,24,C.ink,'serif');txt(tank.activeTank==='side'?'45 L side tank · own water':'Community tank · established filter',x,y+57,11,C.muted);line(x,y+87,196);
 txt('01   THE KEEPER’S JOURNAL',x,y+109,10,C.lime,'monospace');let row=y+140;for(let i=0;i<tasks.length;i++){const task=tasks[i],done=task.done();txt(done?'✓':'·',x,row,16,done?C.lime:C.muted);txt(task.title,x+23,row+1,12,C.ink);txt(done?'Done.':task.detail,x+23,row+22,10,C.muted);row+=67;}
 const yy=row+9;line(x,yy,196);
 if(button('catalog',tab==='shop'?'Close collection':'Meet the neighbours  →',x,yy+22,200,'small',tab==='shop'))tab=tab==='shop'?'care':'shop';}
function rightPanel(x:number,y:number){
 const inSide=tank.activeTank==='side',st=tank.sideTank;
 const q=inSide?sideHarmony(tank):harmony(tank);
 txt(inSide?'SIDE WATER (45 L)':'LIVING WATER',x,y,10,C.muted,'monospace');txt(Math.round(q)+'%',x,y+24,38,q>75?C.lime:C.gold,'serif');txt(q>80?'Quietly thriving':q>60?'Needs attention':'Time for care',x+92,y+41,11,C.muted);rect(x,y+76,206,3,'#2a4237');rect(x,y+76,206*q/100,3,C.lime);
 const wTemp=inSide?st.temp:tank.temp,wPh=inSide?st.ph:tank.ph,wAmm=inSide?st.ammonia:tank.ammonia,wNitri=inSide?st.nitrite:tank.nitrite,wNitra=inSide?st.nitrate:tank.nitrate,wOx=inSide?st.oxygen:tank.oxygen;
 const items=[['Temperature',wTemp.toFixed(1)+' °C','24–26 °C'],['Acidity',wPh.toFixed(1)+' pH','6.5–7.2'],['Ammonia',wAmm.toFixed(3)+' mg/L','near zero'],['Nitrite',wNitri.toFixed(3)+' mg/L','near zero'],['Nitrate',wNitra.toFixed(1)+' mg/L','below 25'],['Oxygen',wOx.toFixed(1)+' mg/L','above 6']];for(let i=0;i<items.length;i++){const yy=y+99+i*35;txt(items[i]![0]!,x,yy,11,C.muted);txt(items[i]![1]!,x+206,yy,12,C.ink,'monospace','end');}
 line(x,y+317,206);
 if(inSide){
  txt(st.fish.length+' / 8 fish  ·  '+st.plants+' plants',x,y+330,12,C.ink);
  txt('Independent water chemistry',x,y+349,10,C.muted);
 }else{
  txt(tank.fish.length+' fish  ·  '+tank.plants+' plants',x,y+330,12,C.ink);
  txt(tank.ecology.colony.filter(n=>n.type<2).length+' shrimp · '+tank.ecology.colony.filter(n=>n.type===2||n.type===3).length+' snails · '+tank.ecology.colony.filter(n=>n.type>=4).length+' aquatic insects',x,y+349,10,C.muted);
 }
 const hour=Math.floor(tank.hours%24),minute=Math.floor((tank.hours%1)*60);txt('DAY '+(Math.floor(tank.hours/24)+1)+'  /  '+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0'),x,y+369,10,C.muted,'monospace');
 const dirt=inSide?st.filterDirt:tank.filterDirt,lh=inSide?st.lightHours:tank.lightHours;
 txt('Filter flow '+Math.round((1-dirt*.58)*100)+'%  ·  '+lh+' h light',x,y+390,10,C.muted);
}
function fishCard(x:number,y:number,f:Fish){
 const inSide=tank.activeTank==='side';
 rect(x,y,320,294,'#112f2bf5',12);const p=species[f.type]!;
 txt(p.name,x+18,y+13,21,C.lime,'serif');txt(p.latin,x+18,y+41,10,C.muted,'serif');
 const washTag=f.morph==='pale'?' · Pale wash':f.morph==='gold'?' · Gold wash':'';
 txt(f.name+' · '+(f.growth<.95?'Juvenile · '+Math.round(f.growth*100)+'% grown':'Settled adult')+washTag,x+18,y+64,11,C.gold);
 txt('Health '+Math.round(f.health)+'% · '+(f.hunger<.25?'Well fed':f.hunger<.7?'Curious':'Hungry'),x+18,y+86,12,C.ink);
 txt('Comfort '+Math.round(inSide?sideComfort(tank,f):comfort(tank,f))+'% · Stress '+Math.round(f.stress)+'%',x+18,y+108,11,C.muted);
 txt('Trust '+Math.round(f.bond)+'% · Prefers '+foods[p.food].name.toLowerCase(),x+18,y+130,11,C.muted);
 txt('Rename this neighbour',x+18,y+150,9,C.muted);
 ui.area({x:(x+18)*S,y:(y+164)*S,width:245*S,height:34*S},()=>{const name=ui.textField(__displayText('Fish name '+f.id),f.name,{width:230*S,maxChars:18});if(name.trim()&&name!==f.name){f.name=name;save();}});
 const moveLabel=moveConfirmation===f.id?'Confirm move':inSide?'Move to main tank':'Move to side tank';
 if(button('move-fish',moveLabel,x+18,y+204,270,'small',moveConfirmation===f.id)){
  if(moveConfirmation===f.id){
   const dest=inSide?'main':'side';
   const msg=moveFishToTank(tank,f.id,dest);
   applyTankView();selected=-1;moveConfirmation=-1;rehomeConfirmation=-1;notify(msg);save();
  }else{moveConfirmation=f.id;rehomeConfirmation=-1;}
 }
 if(!inSide&&button('rehome-fish',rehomeConfirmation===f.id?'Confirm rehoming':'Rehome with another keeper',x+18,y+246,270,'small')){if(rehomeConfirmation===f.id){const before=tank.fish.length;notify(rehomeFish(tank,f.id));if(tank.fish.length<before){removeFishVisual(f.id);selected=-1;}rehomeConfirmation=-1;moveConfirmation=-1;save();}else{rehomeConfirmation=f.id;moveConfirmation=-1;}}
 if(button('close-fish','×',x+275,y+10,35,'small')){selected=-1;rehomeConfirmation=-1;moveConfirmation=-1;}
}
function residentCard(x:number,y:number,r:Resident){
 rect(x,y,290,208,'#112f2bf5',12);txt(r.name,x+18,y+14,22,C.lime,'serif');
 const n=r.state;txt((n.growth<.95?'Young · '+Math.round(n.growth*100)+'% grown':'Settled adult')+' · Energy '+Math.round(n.energy*100)+'%',x+18,y+45,11,C.gold);
 const words=__displayText(r.detail).split(' ');let first='';while(words.length&&(first+' '+words[0]).length<42)first+=(first?' ':'')+words.shift();txt(__keepDisplayText(first),x+18,y+72,11,C.ink);txt(__keepDisplayText(words.join(' ')),x+18,y+90,11,C.ink);
 txt(crewActivity(tank,n,isDay(tank)),x+18,y+115,12,C.lime);const note=noteFor(tank,n,isDay(tank));
 txt(note?(tank.ecology.notes.includes(note)?'Already in your field notes':'A new behavior to remember'):'Meals, nights, moults and young bring discoveries.',x+18,y+140,10,C.muted);
 if(button('record-behavior','Record behavior',x+18,y+162,208,'small'))notebookAction('field-note');
 if(button('close-resident','×',x+247,y+10,35,'small'))selectedResident=undefined;
}
function shopPanel(x:number,y:number){
 rect(x,y,532,450,'#0d2926fa',16);txt('Meet the neighbours',x+23,y+20,27,C.lime,'serif');txt('Community fish, plus an optional shrimp hunter (check Guide).',x+23,y+58,12,C.muted);
 for(let i=0;i<species.length;i++){
  const p=species[i]!,cx=x+22+(i%2)*250,cy=y+90+Math.floor(i/2)*112;
  txt(p.name,cx,cy,18,C.ink,'serif');
  txt(p.eatsShrimp?'Hunts shrimp if moss is thin':'A group of '+p.group+' · '+tank.fish.filter(f=>f.type===i).length+' in the tank',cx,cy+27,11,p.eatsShrimp?C.gold:C.muted);
  if(button('buy'+i,'Welcome home',cx,cy+49,220,'small',false)){
   if(tank.fish.length+p.group>35)notify('This 180 L tank has reached its comfortable population limit.');
   else{addFish(tank,i,p.group);applyTankView();notify(p.eatsShrimp?'A dwarf cichlid arrives. Keep moss at 35% to shelter shrimp.':'New neighbours arrive. Watch for a new school.');save();}
  }
 }
}
function help(w:number,h:number){const bw=Math.min(w-28,560),x=(w-bw)/2,y=Math.max(92,(h-430)/2);rect(x,y,bw,400,'#15352ffa',18);txt('Welcome to Oddwater',x+23,y+22,30,C.lime,'serif');const lines=compact?['A living planted freshwater tank.','Feed sparingly; uneaten food becomes waste.','Rinse the sponge to keep the filter flowing.','Plants and water changes control nitrate.','Snails and shrimp graze algae.','Add fish groups and plants as the tank allows.','Notebook: care, comfort, weeks, scape and habitats.','Idle or tap Watch for a cinematic tour.']:['A living planted freshwater community tank.','Feed sparingly. Flakes draw a brief school rush; leftovers become waste.','Choose flakes for the schools, sinking pellets for corys.','Plants absorb nitrate. A 30% water change dilutes waste.','Notebook (J): foods, comfort list, named weeks, movable scape and habitats.','Switch between the 180 L main tank and 45 L side tank anytime.','Drag the water to orbit. Scroll to zoom. Click a fish to inspect.','F feed · W water · P plant · V watch · Space pause · H help','Autosave is on. Gear / F1: graphics, sound, controls and accessibility.'];for(let i=0;i<lines.length;i++)txt(lines[i]!,x+23,y+80+i*26,compact?10:12,i===0?C.ink:C.muted);if(button('help-sound',soundEnabled()?'Sound on':'Sound off',x+23,y+335,110,'small',soundEnabled()))toggleSound();if(button('help-close','Back to the water',x+145,y+335,bw-168,'primary'))showHelp=false;}
// Cinematic tour: idle for a while (or press Watch / V) and the camera alternates between the
// whole tank and its inhabitants. All UI/HUD and the mouse cursor hide until any user input.
const cine=new Cinematic();
cine.onModeChange=active=>{if(active)hideCursor();else showCursor();};
let returnBlend=0,returnFrom:CinematicView|undefined,wokeFrame=-1,tourPointer:{x:number;y:number}|undefined,tourStarted=0;
let shown:CinematicView={eye:{x:0,y:3,z:22},look:{x:0,y:2.45,z:0},fov:40,focus:22};
const bokeh={focus:20,aperture:.01,maxblur:.02,samples:24,thinLens:true,nearField:true};
function orbitView(aspect:number):CinematicView{const wideFactor=aspect<1.2?1.2/aspect:1;const baseD=tank.activeTank==='side'?Math.min(distance,15.5):distance;const d=baseD*wideFactor;return {eye:{x:Math.sin(yaw)*d,y:2.5+Math.sin(pitch)*d,z:Math.cos(yaw)*Math.cos(pitch)*d},look:{x:0,y:tank.activeTank==='side'?2.15:2.45,z:0},fov:40,focus:d};}
function startTour(){if(cine.active||!residents)return;if(tank.activeTank==='side')switchActiveTank('main');notebook.open=false;showHelp=false;selected=-1;selectedResident=undefined;rehomeConfirmation=-1;moveConfirmation=-1;dragHardscapeId=-1;activeTool='observe';dragging=false;tourPointer=undefined;tourStarted=frame().time;wokeFrame=frame().frame;hideCursor();cine.enter(shown,Math.floor(time*1000));}
/** Input of any kind. True when it ended the tour (the input then does nothing else). */
function wake(){cine.poke();const f=frame().frame;if(wokeFrame===f)return true;if(!cine.active)return false;returnFrom=cine.view();cine.exit();showCursor();returnBlend=1;wokeFrame=f;return true;}
function setCamera(dt=0){
 const f=frame(),aspect=f.width/Math.max(1,f.height);camera.aspect=aspect;
 const orbit=orbitView(aspect),tour=cine.update(dt,{fish:tank.fish,residents:residents?.animals??[],day:lightOn},aspect,ui.preferences().reducedMotion);
 let view=orbit;
 if(cine.active){view=tour;if(aspect<1.2)view={...view,fov:Math.min(75,2*Math.atan(Math.tan(view.fov*Math.PI/360)*1.2/aspect)*180/Math.PI)};}
 else if(returnBlend>0&&returnFrom){returnBlend=Math.max(0,returnBlend-dt/1.4);const t=1-returnBlend,k=t*t*(3-2*t),mix=(a:number,b:number)=>a+(b-a)*k,mv=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number})=>({x:mix(a.x,b.x),y:mix(a.y,b.y),z:mix(a.z,b.z)});view={eye:mv(returnFrom.eye,orbit.eye),look:mv(returnFrom.look,orbit.look),fov:mix(returnFrom.fov,orbit.fov),focus:mix(returnFrom.focus,orbit.focus)};}
 camera.fov=view.fov;camera.updateProjectionMatrix();camera.position.set(view.eye.x,view.eye.y,view.eye.z);camera.lookAt(view.look.x,view.look.y,view.look.z);shown=view;
 // A shallow depth of field on the tiers that already run full post-processing; long lenses blur more.
 if(cine.active&&graphicsBudgets[f.quality].bloom>0){bokeh.focus=Math.max(.5,view.focus);bokeh.aperture=Math.min(.035,Math.max(.006,.3/view.fov));if(renderer.bokeh!==bokeh)renderer.bokeh=bokeh;}
 else if(renderer.bokeh)renderer.bokeh=null;
}
function tourOverlay(w:number,h:number){
 // Studio-wide idle rule: hide ALL UI/HUD overlays (no bars, captions or hint text); only the dip-to-black cut fade runs.
 if(cine.fade>.01){
  const hex=Math.round(Math.max(0,Math.min(1,cine.fade))*255).toString(16).padStart(2,'0');
  rect(0,0,w,h,'#000000'+hex);
 }
}
function pollTour(dt:number){
 for(const pad of gamepads())if(pad.buttons.some(b=>b.pressed)||pad.axes.some(a=>Math.abs(a)>.3)){wake();break;}
 if(cine.tickIdle(dt,!!residents&&!notebook.open&&!showHelp&&!dragging&&dragHardscapeId<0&&activeTool!=='feed'&&activeTool!=='scape'&&rehomeConfirmation<0&&moveConfirmation<0))startTour();
}
function pickHardscape(x:number,y:number):HardscapePiece|undefined{
 if(tank.activeTank!=='main')return undefined;
 let best=48*S,hit:HardscapePiece|undefined;
 for(const piece of tank.hardscape){
  const p=new Vector3(piece.x,.35,piece.z).project(camera);
  const d=Math.hypot((p.x*.5+.5)*width*S-x,(-p.y*.5+.5)*height*S-y);
  if(d<best){best=d;hit=piece;}
 }
 return hit;
}
function screenToGravel(px:number,py:number):{x:number;z:number}|undefined{
 const ndc=new Vector3((px/(width*S))*2-1,-(py/(height*S))*2+1,.5).unproject(camera);
 const dir=ndc.sub(camera.position).normalize();
 if(Math.abs(dir.y)<1e-4)return undefined;
 const t=(.35-camera.position.y)/dir.y;
 if(t<=0)return undefined;
 return {x:clamp(camera.position.x+dir.x*t,-5.8,5.8),z:clamp(camera.position.z+dir.z*t,-2,2.2)};
}
function pickFish(x:number,y:number){
 rehomeConfirmation=-1;moveConfirmation=-1;
 const list=activeFishList();
 let index=-1,best=34*S;
 for(let i=0;i<list.length;i++){const f=list[i]!,v=new Vector3(f.x,f.y,f.z);v.project(camera);const dx=(v.x*.5+.5)*width*S-x,dy=(-v.y*.5+.5)*height*S-y;const d=Math.sqrt(dx*dx+dy*dy);if(d<best){best=d;index=i;}}
 selected=index;selectedResident=undefined;
 if(tank.activeTank==='main'){
  const resident=residents?.pick(x,y,width*S,height*S,camera);
  if(resident){const p=resident.root.position.clone().project(camera);if(Math.hypot((p.x*.5+.5)*width*S-x,(-p.y*.5+.5)*height*S-y)<best){selected=-1;selectedResident=resident;}}
 }
 if(selected>=0){
  const f=list[selected]!;
  const fresh=observe(tank,'fish-'+f.type);
  const wash=observeMorph(tank,f);
  if(wash){notify('A rare colour wash recorded in the field guide!');save();}
  else if(fresh){notify('A new field-guide observation.');save();}
 }else if(selectedResident&&observe(tank,selectedResident.name)){notify('A new field-guide observation.');save();}
 if(index<0&&!selectedResident&&tank.activeTank==='main'&&y/(height*S)>.55){const gx=clamp((x/(width*S)-.5)*18,-6.6,6.6);substrate?.model.disturb(gx,1.8,.7,1.1);}
}
function overDetail(px:number,py:number){
 const x=px/S,y=py/S,by=height-frame().safeArea.bottom/S-(compact?145:122);
 if(selected>=0&&x>=width/2-160&&x<=width/2+160&&y>=by-304&&y<=by-10)return true;
 if(selectedResident&&x>=width/2-145&&x<=width/2+145&&y>=by-222&&y<=by-14)return true;
 if(tab==='shop'&&!compact&&x>=width/2-266&&x<=width/2+266&&y>=136&&y<=586)return true;
 return false;
}
onPointerButton(e=>{
 if(e.pressed&&wake())return;
 if(e.button!==0)return;
 if(e.pressed){
  if(ui.pointerOver()||showHelp||notebook.open||overDetail(e.x,e.y))return;
  if(activeTool==='scape'){
   const hit=pickHardscape(e.x,e.y);
   if(hit){dragHardscapeId=hit.id;return;}
  }
  dragging=true;downX=dragX=e.x;downY=dragY=e.y;moved=false;
 }else{
  if(dragHardscapeId>=0){dragHardscapeId=-1;save();notify('Hardscape moved. Fish treat driftwood and stones as cover.');return;}
  if(dragging){
   dragging=false;
   if(!moved){
    if(activeTool==='feed'){
     const inSide=tank.activeTank==='side';
     const x=clamp((e.x/(width*S)-.5)*(inSide?8:15),inSide?-3: -6,inSide?3:6);
     const ok=inSide?feedSide(tank,x,.4):feed(tank,x,1);
     if(ok){if(!inSide)aquariumWater?.ripple(x,1,.08);sound('feed');notify(tank.foodKind==='flakes'?'Flakes placed. Watch the school rush to the surface!':'A small sprinkle. The school is on its way.');save();}
     else notify('There is already plenty of food in the water.');
     activeTool='observe';
    }else if(activeTool!=='scape')pickFish(e.x,e.y);
   }
  }
 }
});
onPointerMove((x,y)=>{
 cine.poke();
 if(cine.active){if(!tourPointer||frame().time-tourStarted<1.5)tourPointer={x,y};if(Math.hypot(x-tourPointer.x,y-tourPointer.y)>8*S)wake();return;}
 if(dragHardscapeId>=0){
  const hit=screenToGravel(x,y);
  if(hit&&moveHardscape(tank,dragHardscapeId,hit.x,hit.z)){syncHardscapeVisuals();substrate?.model.disturb(hit.x,hit.z,.45,.45);}
  return;
 }
 if(!dragging)return;
 const dx=x-dragX,dy=y-dragY;if(Math.abs(x-downX)+Math.abs(y-downY)>7)moved=true;
 if(moved){yaw=clamp(yaw-dx*.003,-1.1,1.1);pitch=clamp(pitch+dy*.002,.02,.65);}
 dragX=x;dragY=y;
});
onWheel((_x,y)=>{if(wake())return;if(!ui.pointerOver())distance=clamp(distance+y*.75,10.2,31);});
onAction(e=>{if(!e.pressed)return;if(wake())return;if(e.action==='options')__l10nOptions();else if(e.action==='target_feed')notebookAction('target-feed');else if(e.action==='notebook'){notebook.open=!notebook.open;showHelp=false;}else if(e.action==='pause')speed=speed===0?1:0;else if(e.action==='help'){showHelp=!showHelp;notebook.open=false;}else doAction(e.action);});
onKey(e=>{if(e.pressed&&!e.repeat)wake();});
onTouch(e=>{if(e.phase==='start')wake();});
setReady(false,{label:__displayText('Loading the living aquarium'),seconds:120});
onStart(()=>{
 showCursor();
 setBusy(__displayText('Preparing the living aquarium'),{seconds:120});
 setFixedRate(30);
 buildTank();
 buildPlants();
 syncSidePlants();
 syncHardscapeVisuals();
 for(const f of activeFishList())createFish(f);
 for(let i=0;i<50;i++)pelletVisuals.push(mesh(smallSphere,pelletMat,0,-10,0,.035,.027,.035));
 for(let i=9;i<tank.plants;i++)plant((Math.random()-.5)*11,(Math.random()-.5)*4,false);
 aquariumWater=new AquariumWater();
 applyTankView();
 setCamera();
 setBusy(null);
 setReady(true);
});
onFixedUpdate(dt=>{time+=dt;saveClock+=dt;if(speed>0){const wasReady=tank.nursery?.ready,broodReady=tank.ecology.brood?.ready,weekDone=tank.week?.completed;advance(tank,dt,speed);if(tank.nursery?.ready&&!wasReady){notify('The nursery has hatched. Open Notebook to welcome two juveniles.');sound('dream');save();}if(tank.ecology.brood?.ready&&!broodReady){notify('The shrimp brood is ready. Visit Habitat / Colony.');sound('dream');save();}if(tank.week?.completed&&!weekDone){const spec=namedWeeks.find(w=>w.id===tank.week!.id);notify(`Named week complete: ${spec?.title??tank.week!.id}. The water held!`);sound('dream');save();}swim(tank,dt*Math.min(speed,3),time);substrate?.update(dt);residents?.update(dt,time,tank);}if(saveClock>12){save();saveClock=0;}});
let soundStarted=false;
let requestedFishQuality='';
onRender(__l10nRender(()=>{
 const f=frame();
 fillTank(f.frame);
 if(f.frame>=detailStartFrame){
  if(requestedFishQuality!==f.quality){
   requestedFishQuality=f.quality;
   updateFishQuality(f.quality);
  }
  if(!soundStarted){
   soundStarted=true;
   void prepareSound().catch(error=>console.error('Aquarium audio: '+String(error)));
  }
 }
 const inSide=tank.activeTank==='side';
 lightOn=lightPreview==='auto'?(inSide?isSideDay(tank):isDay(tank)):lightPreview==='day';
 sun.intensity=lightOn?2.8:.3;glow.color.set(lightOn?0xbbeeca:0x739fdb);glow.intensity=lightOn?8+tank.aerator:5;
 updateGraphics();const dt=Math.min(.1,frame().delta);pollTour(dt);setCamera(dt);animateFish(time,speed===0);
 if(!inSide){
  aquariumWater?.update(time,camera,lightOn,tank.aerator);
  if(tank.rush&&f.frame%14===0)aquariumWater?.ripple(tank.rush.x+(Math.random()-.5)*.8,tank.rush.z+(Math.random()-.5)*.6,.028);
 }
 if(filterBody){filterBody.scale.set(.65+tank.filter*.07,1.6+tank.filter*.22,.65+tank.filter*.07);filterBody.position.y=.95+tank.filter*.11;}
 const pellets=activePelletList();
 for(let i=0;i<pelletVisuals.length;i++){const p=pellets[i],m=pelletVisuals[i]!;m.visible=!!p;if(p){m.position.set(p.x,p.y,p.z);m.scale.setScalar(p.kind==='greens'?.07:p.kind==='sinking'?.034:.027);m.material=pelletMat;}}
 for(let i=0;i<plants.length;i++){const maturity=i<14||i>=32?.8+tank.plantGrowth*.35:.4;plants[i]!.scale.setScalar(maturity);plants[i]!.rotation.z=Math.sin(time*.6+i*.7)*.025;plants[i]!.rotation.x=Math.sin(time*.45+i)*.025;}
 for(let i=0;i<sidePlants.length;i++){sidePlants[i]!.rotation.z=Math.sin(time*.6+i*.8)*.025;}
 habitatGarden?.update(tank);
 if(habitatGarden)habitatGarden.setVisible(!inSide);
 if(substrate&&hardscapeVisuals.size&&!inSide)syncHardscapeVisuals();
 nurseryEggs.visible=!inSide&&!!tank.nursery;nurseryEggs.scale.setScalar(tank.nursery?.ready?1.3:1);
 const list=activeFishList();
 const watched=selected>=0?list[selected]:undefined;
 const draggedPiece=dragHardscapeId>=0?tank.hardscape.find(h=>h.id===dragHardscapeId):undefined;
 selectionHalo.visible=!cine.active&&(!!watched||!!selectedResident||!!draggedPiece);
 if(draggedPiece)selectionHalo.position.set(draggedPiece.x,(substrate?.model.heightAt(draggedPiece.x,draggedPiece.z)??.16)+.15,draggedPiece.z);
 else if(watched)selectionHalo.position.set(watched.x,watched.y-.18,watched.z);
 else if(selectedResident)selectionHalo.position.copy(selectedResident.root.position);
 hud();}));
onSuspend(save);onQuit(save);

// localization-runtime:menu
import { installLanguageMenu as __installLanguageMenu } from "./l10n/menu.js";
__installLanguageMenu(false);
