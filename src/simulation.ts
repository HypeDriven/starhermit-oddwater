import {newEcology,restoreEcology,advanceEcology,habitatPositions} from './ecology.js';
import type {Ecology} from './ecology.js';
import {contact,defaultHardscape} from './obstacles.js';
import type {HardscapeKind,HardscapePiece} from './obstacles.js';
// Oddwater's forgiving freshwater ecosystem. All progression uses simulated hours.
export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export type FoodKind='flakes'|'sinking'|'greens';
export type FishMorph='normal'|'pale'|'gold';
export type WeekId='overstocked'|'short-light'|'still-water';
export interface FlakeRush{x:number;z:number;timer:number;}
export const foods:Record<FoodKind,{name:string;hint:string;sink:number}>={
 flakes:{name:'Flakes',hint:'Small meals for the tetras, rasboras and gourami.',sink:.18},
 sinking:{name:'Sinking pellets',hint:'Reach the corys and other bottom grazers.',sink:.65},
 greens:{name:'Algae wafer',hint:'A slow meal for shrimp and snails; fish may nibble.',sink:.42},
};
export const species=[
 {name:'Neon tetra',latin:'Paracheirodon innesi',color:0x62dfe5,size:.58,zone:2.8,speed:.75,school:true,group:6,food:'flakes' as FoodKind,minSchool:6,tempMin:23,tempMax:26,eatsShrimp:false},
 {name:'Harlequin rasbora',latin:'Trigonostigma heteromorpha',color:0xe7b17c,size:.72,zone:3.5,speed:.62,school:true,group:6,food:'flakes' as FoodKind,minSchool:6,tempMin:24,tempMax:27,eatsShrimp:false},
 {name:'Peppered cory',latin:'Corydoras paleatus',color:0xb4b39b,size:.82,zone:.6,speed:.42,school:true,group:4,food:'sinking' as FoodKind,minSchool:4,tempMin:23,tempMax:25,eatsShrimp:false},
 {name:'Pearl gourami',latin:'Trichopodus leerii',color:0xd9bc9b,size:1.13,zone:4.4,speed:.32,school:false,group:1,food:'flakes' as FoodKind,minSchool:1,tempMin:25,tempMax:27,eatsShrimp:false},
 {name:'Dwarf cichlid',latin:'Apistogramma cacatuoides',color:0xe3844f,size:.95,zone:1.4,speed:.48,school:false,group:1,food:'sinking' as FoodKind,minSchool:1,tempMin:24,tempMax:27,eatsShrimp:true},
];
export const heaterTargets=[23,24,25,26,27] as const;
export interface Fish{id:number;type:number;x:number;y:number;z:number;vx:number;vy:number;vz:number;hunger:number;health:number;phase:number;name:string;stress:number;bond:number;growth:number;meals:number;morph?:'pale'|'gold';}
export interface Pellet{x:number;y:number;z:number;age:number;kind:FoodKind;}
export interface Nursery{type:number;hours:number;ready:boolean;waiting?:boolean;}
export interface Counters{rinsed:number;trimmed:number;bred:number;meals:number;foodKinds:number;rehomed:number;}
export interface KeeperProject{cycle:number;baseline:Counters;started:number;calm:number;}
export interface SideTank{
 ammonia:number;nitrite:number;nitrate:number;oxygen:number;temp:number;heaterTarget:number;ph:number;bacteria:number;plants:number;algae:number;food:number;filterDirt:number;lightHours:number;fish:Fish[];pellets:Pellet[];rush:FlakeRush|null;
}
export interface ActiveWeek{id:WeekId;held:number;target:number;completed:boolean;}
export interface WeekSpec{id:WeekId;title:string;condition:string;detail:string;target:number;}
export const namedWeeks:readonly WeekSpec[]=[
 {id:'overstocked',title:'Heavy bioload',condition:'28 fish · high ammonia · dirty sponge',detail:'Starts with 28 fish, 0.14 mg/L ammonia and a loaded filter. Hold 85% harmony and ammonia at or below 0.03 for 6 tank hours.',target:6},
 {id:'short-light',title:'Short winter day',condition:'6 h light · 32 mg/L nitrate · sparse plants',detail:'Starts on a 6-hour photoperiod with high nitrate and 7 plants. Hold 85% harmony and nitrate at or below 20 for 6 tank hours.',target:6},
 {id:'still-water',title:'Still water',condition:'5.1 mg/L oxygen · clogged filter · algae',detail:'Starts with low oxygen, a clogged sponge and heavy algae. Hold 85% harmony and oxygen at or above 6.8 for 6 tank hours.',target:6},
];
export interface Aquarium{
 version:4;ecology:Ecology;hours:number;ammonia:number;nitrite:number;nitrate:number;oxygen:number;temp:number;heaterTarget:number;ph:number;bacteria:number;plants:number;algae:number;food:number;fed:number;changed:number;fish:Fish[];pellets:Pellet[];healthy:number;
 filter:number;aerator:number;filterDirt:number;lightHours:number;foodKind:FoodKind;plantGrowth:number;cuttings:number;crewEnergy:number;observed:string[];counters:Counters;project:KeeperProject;nursery:Nursery|null;log:{hour:number;text:string}[];
 hardscape:HardscapePiece[];nextHardscapeId:number;morphsSeen:('pale'|'gold')[];rush:FlakeRush|null;sideTank:SideTank;activeTank:'main'|'side';predationClock:number;week:ActiveWeek|null;completedWeeks:WeekId[];
}
const names=['Ripple','Clover','Pebble','Juniper','Miso','Pip','Fern','Comet','Moss','Opal','Puddle','Willow','Nori','Copper','Bramble','Lumen','Biscuit','Cedar','Pearl','Wisp','Echo','Maple','Dew','Tansy','Nimbus','Reed','Cinder','Dapple','Brook','Sprout','Olive','Coral','Mica','Cress','Finch'];
const counts=():Counters=>({rinsed:0,trimmed:0,bred:0,meals:0,foodKinds:0,rehomed:0});
export function newSideTank():SideTank{
 return {ammonia:.012,nitrite:.006,nitrate:6.5,oxygen:7.5,temp:25,heaterTarget:25,ph:6.9,bacteria:.85,plants:4,algae:.03,food:0,filterDirt:.03,lightHours:8,fish:[],pellets:[],rush:null};
}
export function newAquarium():Aquarium{
 const s:Aquarium={version:4,ecology:newEcology(),hours:8,ammonia:.015,nitrite:.008,nitrate:8.2,oxygen:7.4,temp:25,heaterTarget:25,ph:6.9,bacteria:.85,plants:9,algae:.04,food:0,fed:0,changed:0,fish:[],pellets:[],healthy:0,filter:0,aerator:0,filterDirt:.04,lightHours:8,foodKind:'flakes',plantGrowth:.15,cuttings:0,crewEnergy:.8,observed:[],counters:counts(),project:{cycle:0,baseline:counts(),started:8,calm:0},nursery:null,log:[],hardscape:defaultHardscape(),nextHardscapeId:4,morphsSeen:[],rush:null,sideTank:newSideTank(),activeTank:'main',predationClock:0,week:null,completedWeeks:[]};
 addFish(s,0,8);addFish(s,1,6);addFish(s,2,4);addFish(s,3,1);
 // Ensure a couple of starting neon tetras show the pale and gold colour washes for discovery.
 if(s.fish[1]&&s.fish[1].type===0)s.fish[1].morph='pale';
 if(s.fish[5]&&s.fish[5].type===0)s.fish[5].morph='gold';
 record(s,'An established aquarium. A whole community to get to know.');return s;
}
function finite(value:unknown,fallback:number,lo:number,hi:number){return typeof value==='number'&&Number.isFinite(value)?clamp(value,lo,hi):fallback;}
function restoreFishList(list:unknown,max:number,xBound:number,zBound:number,startId=0):Fish[]{
 const out:Fish[]=[];
 if(!Array.isArray(list))return out;
 const ids=new Set<number>();
 for(const [index,value] of list.slice(0,max).entries()){
  if(!value||typeof value!=='object')continue;const f=value as Record<string,unknown>;
  const type=Math.floor(finite(f.type,0,0,species.length-1));const p=species[type]!;
  let id=Math.floor(finite(f.id,startId+index,0,1e8));while(ids.has(id))id++;ids.add(id);
  const fish:Fish={
   id,type,
   x:finite(f.x,0,-xBound,xBound),y:finite(f.y,p.zone,.28,5.6),z:finite(f.z,0,-zBound,zBound),
   vx:finite(f.vx,p.speed,-2,2),vy:finite(f.vy,0,-2,2),vz:finite(f.vz,0,-2,2),
   hunger:finite(f.hunger,.43,0,1),health:finite(f.health,100,12,100),phase:finite(f.phase,0,0,7),
   name:typeof f.name==='string'&&f.name.trim()?f.name.trim().slice(0,18):names[index%names.length]!,
   stress:finite(f.stress,12,0,100),bond:finite(f.bond,0,0,100),growth:finite(f.growth,1,.3,1),meals:finite(f.meals,0,0,1e8),
  };
  if(type===0&&(f.morph==='pale'||f.morph==='gold'))fish.morph=f.morph;
  out.push(fish);
 }
 return out;
}
// The storage key stays oddwater-v1: migration is additive and never resets a good aquarium.
export function restoreAquarium(raw:unknown):Aquarium{
 if(!raw||typeof raw!=='object')return newAquarium();
 const saved=raw as Record<string,unknown>;
 // Wonder, dreams and reward claims from schemas 1–3 are ignored: purchases are gone, the tank stays.
 if(![1,2,3,4].includes(saved.version as number)||!Array.isArray(saved.fish)||!saved.fish.length||saved.fish.length>50)return newAquarium();
 const s=newAquarium();
 const limits:Record<string,[number,number]>={hours:[0,1e7],ammonia:[0,100],nitrite:[0,100],nitrate:[0,1000],oxygen:[2,9],temp:[15,35],ph:[5.8,8],bacteria:[0,1.5],plants:[0,36],algae:[0,1],food:[0,100],fed:[0,1e8],changed:[0,1e8],healthy:[0,1e10],filter:[0,2],aerator:[0,2],filterDirt:[0,1],lightHours:[6,12],plantGrowth:[0,1],cuttings:[0,20],crewEnergy:[0,1],predationClock:[0,20]};
 for(const [key,[lo,hi]] of Object.entries(limits)){const dest=s as unknown as Record<string,unknown>;dest[key]=finite(saved[key],dest[key] as number,lo,hi);}
 if(typeof saved.heaterTarget==='number')setHeater(s,saved.heaterTarget);
 s.filter=Math.floor(s.filter);s.aerator=Math.floor(s.aerator);s.plants=Math.floor(s.plants);s.cuttings=Math.floor(s.cuttings);
 s.foodKind=typeof saved.foodKind==='string'&&Object.keys(foods).includes(saved.foodKind)?saved.foodKind as FoodKind:'flakes';
 s.observed=Array.isArray(saved.observed)?[...new Set(saved.observed.filter((v):v is string=>typeof v==='string'&&guide.some(g=>g.key===v)))]:[];
 s.fish=[];
 for(const [index,value] of saved.fish.slice(0,35).entries()){
  if(!value||typeof value!=='object')continue;const f=value as Record<string,unknown>;
  const type=Math.floor(finite(f.type,0,0,species.length-1));addFish(s,type,1,1,'normal');const out=s.fish[s.fish.length-1]!;
  for(const key of ['x','y','z','vx','vy','vz','hunger','health','phase','stress','bond','growth','meals'] as const){const ranges:Record<string,[number,number]>={x:[-6.5,6.5],y:[.28,5.6],z:[-2.65,2.65],vx:[-2,2],vy:[-2,2],vz:[-2,2],hunger:[0,1],health:[12,100],phase:[0,7],stress:[0,100],bond:[0,100],growth:[.3,1],meals:[0,1e8]};const [lo,hi]=ranges[key]!;out[key]=finite(f[key],out[key],lo,hi);}
  out.id=index;out.name=typeof f.name==='string'&&f.name.trim()?f.name.trim().slice(0,18):names[index%names.length]!;
  if(type===0&&(f.morph==='pale'||f.morph==='gold'))out.morph=f.morph;else delete out.morph;
 }
 if(!s.fish.length)return newAquarium();s.pellets=[];s.rush=null;
 const c=saved.counters as Partial<Counters>|undefined;for(const key of Object.keys(s.counters) as (keyof Counters)[])s.counters[key]=Math.floor(finite(c?.[key],0,0,key==='foodKinds'?7:1e8));
 const project=saved.project as Partial<KeeperProject>|undefined;s.project={cycle:Math.floor(finite(project?.cycle,0,0,1e6)),started:finite(project?.started,s.hours,0,s.hours),calm:finite(project?.calm,0,0,100),baseline:counts()};
 for(const key of Object.keys(s.counters) as (keyof Counters)[])s.project.baseline[key]=finite(project?.baseline?.[key],s.counters[key],0,s.counters[key]);
 const nursery=saved.nursery as Partial<Nursery>|undefined;
 if(nursery&&Number.isInteger(nursery.type)&&(nursery.type??-1)>=0&&(nursery.type??species.length)<species.length){
  s.nursery={type:nursery.type!,hours:finite(nursery.hours,0,0,12),ready:nursery.ready===true,...(nursery.waiting===true?{waiting:true}:{})};
 }else s.nursery=null;
 s.log=Array.isArray(saved.log)?saved.log.filter((v):v is {hour:number;text:string}=>!!v&&typeof v==='object'&&Number.isFinite(v.hour)&&typeof v.text==='string').slice(-30).map(v=>({hour:v.hour,text:v.text.slice(0,180)})):[];
 s.ecology=restoreEcology(saved.ecology);
 if(Array.isArray(saved.hardscape)){
  const ids=new Set<number>();
  s.hardscape=[];
  for(const rawPiece of saved.hardscape.slice(0,8)){
   if(!rawPiece||typeof rawPiece!=='object')continue;
   const piece=rawPiece as Partial<HardscapePiece>;
   if(piece.kind!=='stone'&&piece.kind!=='driftwood')continue;
   let id=Math.floor(finite(piece.id,s.hardscape.length+1,1,1e8));while(ids.has(id))id++;ids.add(id);
   s.hardscape.push({id,kind:piece.kind,x:finite(piece.x,0,-5.8,5.8),z:finite(piece.z,1.2,-2,2.2),rot:finite(piece.rot,0,-6.29,6.29)});
  }
  s.nextHardscapeId=Math.max(1,...s.hardscape.map(h=>h.id+1),Math.floor(finite(saved.nextHardscapeId,1,1,1e8)));
 }
 s.morphsSeen=Array.isArray(saved.morphsSeen)?[...new Set(saved.morphsSeen.filter((v):v is 'pale'|'gold'=>v==='pale'||v==='gold'))]:[];
 const side=saved.sideTank as Partial<SideTank>|undefined;
 if(side&&typeof side==='object'){
  const st=newSideTank();
  const sLimits:Record<string,[number,number]>={ammonia:[0,100],nitrite:[0,100],nitrate:[0,1000],oxygen:[2,9],temp:[15,35],ph:[5.8,8],bacteria:[0,1.5],plants:[0,12],algae:[0,1],food:[0,100],filterDirt:[0,1],lightHours:[6,12]};
  for(const [key,[lo,hi]] of Object.entries(sLimits)){const dest=st as unknown as Record<string,unknown>;dest[key]=finite((side as Record<string,unknown>)[key],dest[key] as number,lo,hi);}
  if(typeof side.heaterTarget==='number'&&heaterTargets.some(v=>v===side.heaterTarget))st.heaterTarget=side.heaterTarget;
  st.plants=Math.floor(st.plants);
  const startId=s.fish.reduce((n,f)=>Math.max(n,f.id+1),0);
  st.fish=restoreFishList(side.fish,8,3.6,1.8,startId);
  s.sideTank=st;
 }
 s.activeTank=saved.activeTank==='side'?'side':'main';
 const week=saved.week as Partial<ActiveWeek>|undefined;
 const spec=week?namedWeeks.find(w=>w.id===week.id):undefined;
 s.week=spec?{id:spec.id,held:finite(week?.held,0,0,spec.target),target:spec.target,completed:week?.completed===true}:null;
 s.completedWeeks=Array.isArray(saved.completedWeeks)?[...new Set(saved.completedWeeks.filter((v):v is WeekId=>namedWeeks.some(w=>w.id===v)))]:[];
 if(saved.version===1)record(s,'The keeper’s notebook is open: foods, equipment, observations and a nursery.');return s;
}
export function record(s:Aquarium,text:string){s.log.push({hour:s.hours,text});if(s.log.length>30)s.log.shift();}
function nextFishId(s:Aquarium){
 const mainMax=s.fish.reduce((n,f)=>Math.max(n,f.id+1),0);
 const sideMax=s.sideTank?s.sideTank.fish.reduce((n,f)=>Math.max(n,f.id+1),0):0;
 return Math.max(mainMax,sideMax);
}
export function addFish(s:Aquarium,type:number,n:number,growth=1,morph?:FishMorph){
 const p=species[type];if(!p||!Number.isInteger(n)||n<1||s.fish.length+n>35)return false;
 for(let i=0;i<n;i++){
  const id=nextFishId(s);
  const fish:Fish={id,type,x:(Math.random()-.5)*11,y:p.zone+(Math.random()-.5)*.8,z:(Math.random()-.5)*4.4,vx:p.speed*(Math.random()>.5?1:-1),vy:0,vz:0,hunger:.43,health:100,phase:Math.random()*6.28,name:names[id%names.length]!,stress:growth<1?8:12,bond:0,growth,meals:0};
  if(type===0){
   const pick=morph??(Math.random()<.16?'pale':Math.random()<.16?'gold':'normal');
   if(pick==='pale'||pick==='gold')fish.morph=pick;
  }
  s.fish.push(fish);
 }
 return true;
}
export function rehomeFish(s:Aquarium,id:number){
 const index=s.fish.findIndex(f=>f.id===id);if(index<0)return 'That fish is already with another keeper.';
 const f=s.fish[index]!,p=species[f.type]!;
 if(s.fish.filter(g=>g.type===f.type).length<=p.minSchool)return 'Keep a complete social group before rehoming a neighbour.';
 s.fish.splice(index,1);s.counters.rehomed++;record(s,`${f.name} joins another keeper’s aquarium. Space for a new generation.`);return `${f.name} has a new home with another keeper.`;
}
export function moveFishToTank(s:Aquarium,id:number,dest:'main'|'side'){
 if(dest==='side'){
  const index=s.fish.findIndex(f=>f.id===id);if(index<0)return 'That fish is not in the main tank.';
  const f=s.fish[index]!,p=species[f.type]!;
  if(s.fish.filter(g=>g.type===f.type).length<=p.minSchool)return 'Keep a complete social group before moving a neighbour.';
  if(s.sideTank.fish.length>=8)return 'The 45 L side tank is at its comfortable limit (8 fish).';
  s.fish.splice(index,1);
  f.x=clamp(f.x*.55,-3.2,3.2);f.y=clamp(f.y,.4,4.4);f.z=clamp(f.z*.6,-1.4,1.4);
  s.sideTank.fish.push(f);
  record(s,`${f.name} moved to the 45 L side tank for closer watching.`);
  return `${f.name} moved to the 45 L side tank.`;
 }
 const index=s.sideTank.fish.findIndex(f=>f.id===id);if(index<0)return 'That fish is not in the side tank.';
 if(s.fish.length>=35)return 'The tank has reached its comfortable population limit.';
 const f=s.sideTank.fish[index]!;
 s.sideTank.fish.splice(index,1);
 s.fish.push(f);
 record(s,`${f.name} returned to the 180 L main tank.`);
 return `${f.name} returned to the 180 L main tank.`;
}
export function placeHardscape(s:Aquarium,kind:HardscapeKind,x?:number,z?:number){
 if(kind!=='stone'&&kind!=='driftwood')return 'Choose driftwood or stone.';
 if(s.hardscape.length>=8)return 'Leave open swimming room (8 hardscape pieces maximum).';
 const id=s.nextHardscapeId++;
 const slot=s.hardscape.length;
 const px=clamp(x??(-4.2+(slot%4)*2.7),-5.8,5.8),pz=clamp(z??(slot%2===0?1.35:-.4),-2,2.2);
 const rot=((id*1.37)%6.28)-3.14;
 s.hardscape.push({id,kind,x:px,z:pz,rot});
 const label=kind==='driftwood'?'Driftwood':'River stone';
 record(s,`${label} placed in the tank. Fish can use it as cover.`);
 return `${label} placed. Drag it in the tank to rearrange.`;
}
export function moveHardscape(s:Aquarium,id:number,x:number,z:number){
 const piece=s.hardscape.find(h=>h.id===id);if(!piece)return false;
 piece.x=clamp(x,-5.8,5.8);piece.z=clamp(z,-2,2.2);return true;
}
export function removeHardscape(s:Aquarium,id:number){
 const index=s.hardscape.findIndex(h=>h.id===id);if(index<0)return 'That hardscape piece is already removed.';
 const piece=s.hardscape[index]!;s.hardscape.splice(index,1);
 const label=piece.kind==='driftwood'?'Driftwood':'River stone';
 record(s,`${label} lifted out of the tank.`);
 return `${label} removed.`;
}
export function hardscapeCover(s:Aquarium){
 return Math.min(6,s.hardscape.reduce((sum,h)=>sum+(h.kind==='driftwood'?1.5:1),0));
}
export function isDay(s:Aquarium){const hour=s.hours%24;return hour>=7&&hour<7+s.lightHours;}
export function isSideDay(s:Aquarium){const hour=s.hours%24;return hour>=7&&hour<7+s.sideTank.lightHours;}
export function setHeater(s:Aquarium,target:number){
 if(heaterTargets.some(value=>target===value))s.heaterTarget=target;
}
export function setSideHeater(s:Aquarium,target:number){
 if(heaterTargets.some(value=>target===value))s.sideTank.heaterTarget=target;
}
function temperaturePenalty(temp:number,type:number){
 const {tempMin,tempMax}=species[type]!;
 return 10*Math.max(0,tempMin-temp,temp-tempMax);
}
export function comfort(s:Aquarium,f:Fish,counts?:readonly number[]){
 const p=species[f.type]!,school=counts?.[f.type]??s.fish.filter(g=>g.type===f.type).length;
 const cover=s.plants+Math.min(4,hardscapeCover(s)*.6);
 return clamp(100-temperaturePenalty(s.temp,f.type)-Math.max(0,p.minSchool-school)*9-Math.max(0,11-cover)*1.5-Math.max(0,s.fish.length-(24+s.filter*5))*2-Math.max(0,s.lightHours-10)*5-(s.oxygen<6?(6-s.oxygen)*14:0),0,100);
}
export function sideComfort(s:Aquarium,f:Fish){
 const st=s.sideTank;
 return clamp(100-temperaturePenalty(st.temp,f.type)-Math.max(0,4-st.plants)*2-Math.max(0,st.fish.length-6)*4-Math.max(0,st.lightHours-10)*5-(st.oxygen<6?(6-st.oxygen)*14:0),0,100);
}
export type FishWaterState='gasping'|'cool'|'warm'|'uneasy'|'fine';
export interface ComfortRow{fish:Fish;comfort:number;status:FishWaterState;reason:string;severity:number;}
export function fishWaterStatus(s:Aquarium,f:Fish,counts?:readonly number[],inSide=false):ComfortRow{
 const p=species[f.type]!;
 const water=inSide?s.sideTank:s;
 const c=inSide?sideComfort(s,f):comfort(s,f,counts);
 if(water.oxygen<6)return {fish:f,comfort:c,status:'gasping',reason:'Gasping — low oxygen',severity:4};
 if(water.ammonia>.05)return {fish:f,comfort:c,status:'gasping',reason:'Gasping — high ammonia',severity:4};
 if(water.nitrite>.05)return {fish:f,comfort:c,status:'gasping',reason:'Gasping — high nitrite',severity:4};
 if(water.temp<p.tempMin-.05)return {fish:f,comfort:c,status:'cool',reason:'Too cool for species',severity:3};
 if(water.temp>p.tempMax+.05)return {fish:f,comfort:c,status:'warm',reason:'Too warm for species',severity:3};
 if(c<75)return {fish:f,comfort:c,status:'uneasy',reason:'Uneasy — needs cover or school',severity:2};
 return {fish:f,comfort:c,status:'fine',reason:'Fine',severity:0};
}
export function comfortRoster(s:Aquarium,inSide=false):ComfortRow[]{
 const list=inSide?s.sideTank.fish:s.fish;
 const counts=species.map(()=>0);
 for(const f of list)counts[f.type]!++;
 return list.map(f=>fishWaterStatus(s,f,counts,inSide)).sort((a,b)=>b.severity-a.severity||a.comfort-b.comfort||a.fish.name.localeCompare(b.fish.name));
}
export function harmony(s:Aquarium){const hungry=s.fish.reduce((a,f)=>a+f.hunger,0)/Math.max(1,s.fish.length),stress=s.fish.reduce((a,f)=>a+f.stress,0)/Math.max(1,s.fish.length);const thermal=s.fish.reduce((a,f)=>a+temperaturePenalty(s.temp,f.type),0)/Math.max(1,s.fish.length);return clamp(100-s.ammonia*140-s.nitrite*190-Math.max(0,s.nitrate-25)*1.3-Math.max(0,6-s.oxygen)*15-thermal-hungry*14-s.algae*10-stress*.035,0,100);}
export function sideHarmony(s:Aquarium){
 const st=s.sideTank;
 const hungry=st.fish.length?st.fish.reduce((a,f)=>a+f.hunger,0)/st.fish.length:0;
 const stress=st.fish.length?st.fish.reduce((a,f)=>a+f.stress,0)/st.fish.length:0;
 const thermal=st.fish.length?st.fish.reduce((a,f)=>a+temperaturePenalty(st.temp,f.type),0)/st.fish.length:0;
 return clamp(100-st.ammonia*140-st.nitrite*190-Math.max(0,st.nitrate-25)*1.3-Math.max(0,6-st.oxygen)*15-thermal-hungry*14-st.algae*10-stress*.035,0,100);
}
export function feed(s:Aquarium,x=0,z=0,kind:FoodKind=s.foodKind){
 const n=kind==='greens'?3:8;if(s.pellets.length+n>48)return false;
 for(let i=0;i<n;i++)s.pellets.push({x:x+(Math.random()-.5)*1.2,y:5.65-Math.random()*.12,z:z+(Math.random()-.5)*1.1,age:0,kind});
 if(kind==='flakes')s.rush={x,z,timer:5.5};
 s.fed++;s.counters.meals++;s.counters.foodKinds|=1<<(['flakes','sinking','greens'] as const).indexOf(kind);return true;
}
export function feedSide(s:Aquarium,x=0,z=0,kind:FoodKind=s.foodKind){
 const st=s.sideTank,n=kind==='greens'?2:5;if(st.pellets.length+n>24)return false;
 const cx=clamp(x,-3,3),cz=clamp(z,-1.3,1.3);
 for(let i=0;i<n;i++)st.pellets.push({x:cx+(Math.random()-.5)*.8,y:4.65-Math.random()*.1,z:cz+(Math.random()-.5)*.7,age:0,kind});
 if(kind==='flakes')st.rush={x:cx,z:cz,timer:5.5};
 return true;
}
export function waterChange(s:Aquarium){s.ammonia*=.7;s.nitrite*=.7;s.nitrate*=.7;s.food*=.7;s.oxygen=Math.min(8.4,s.oxygen+.6);s.changed++;record(s,'Fresh water: dissolved waste is diluted. The filter’s bacteria stay.');}
export function waterChangeSide(s:Aquarium){const st=s.sideTank;st.ammonia*=.7;st.nitrite*=.7;st.nitrate*=.7;st.food*=.7;st.oxygen=Math.min(8.4,st.oxygen+.6);record(s,'Side tank: 30% water changed.');}
export function plantSide(s:Aquarium){if(s.sideTank.plants>=12)return 'The 45 L side tank planting is full.';s.sideTank.plants++;record(s,'Side tank: a new plant takes root.');return 'A new plant takes root in the 45 L side tank.';}
export function rinseSide(s:Aquarium){if(s.sideTank.filterDirt<.08)return 'The side filter is already flowing freely.';s.sideTank.filterDirt=Math.max(0,s.sideTank.filterDirt-.7);record(s,'Side tank sponge rinsed in old tank water.');return 'Side filter rinsed; bacteria preserved.';}
export function upgrade(s:Aquarium,kind:'filter'|'aerator'){
 const level=s[kind];if(level>=2)return 'This equipment is already fully upgraded.';
 s[kind]++;record(s,`${kind==='filter'?'Biological filter':'Air return'} upgraded to level ${s[kind]+1}.`);return kind==='filter'?'More filter media. Bacteria gain room to process waste.':'A gentler, richer flow of oxygen. The shrimp approve.';
}
export function rinseFilter(s:Aquarium){if(s.filterDirt<.08)return 'The filter is already flowing freely.';s.filterDirt=Math.max(0,s.filterDirt-.7);s.counters.rinsed++;record(s,'Filter sponge rinsed in old tank water; bacteria preserved.');return 'Filter rinsed in old tank water. Flow restored; bacteria preserved.';}
export function trimPlants(s:Aquarium){if(s.plantGrowth<.6)return 'Let the stems mature before taking cuttings.';if(s.cuttings>=20)return 'The cutting basket is full. Plant some before trimming again.';s.plantGrowth-=.45;s.cuttings=Math.min(20,s.cuttings+2);s.counters.trimmed++;record(s,'Two healthy cuttings saved from a careful trim.');return 'Two cuttings saved. Your next plants can come from this tank.';}
export function plantAquarium(s:Aquarium){if(s.plants>=36)return 'The planting is full. Leave open swimming space.';if(s.cuttings)s.cuttings--;s.plants++;s.plantGrowth=Math.max(0,s.plantGrowth-.035);return 'A new plant takes root. More habitat, less nitrate.';}
export function nurseryWait(s:Aquarium,quality:number){
 if(s.ammonia>.05)return 'ammonia must fall below 0.05.';
 if(s.oxygen<6)return 'oxygen must recover to 6.';
 if(quality<82)return 'harmony must recover to 82%.';
 if(s.plants<11)return 'plant cover must reach 11 plants.';
 return '';
}
export function nurseryNeeds(s:Aquarium,type:number){
 const p=species[type];if(!p)return 'Choose a fish species.';
 if(s.fish.length>33)return 'Leave space for two juveniles (33 fish or fewer).';
 if(s.fish.filter(f=>f.type===type&&f.growth>.9).length<Math.max(2,p.minSchool))return 'A settled adult pair or complete school is needed.';
 if(s.plants<11)return 'Grow at least 11 plants for sheltered eggs.';
 if(s.filter<1)return 'Add the first biological filter upgrade.';
 if(harmony(s)<82)return 'Reach 82% harmony before preparing a nursery.';
 if(s.ammonia>.05)return 'Let ammonia fall below 0.05 before preparing a nursery.';
 if(s.oxygen<6)return 'Raise oxygen to 6 before preparing a nursery.';
 return '';
}
export function startNursery(s:Aquarium,type:number){if(s.nursery)return 'A nursery is already being tended.';const need=nurseryNeeds(s,type);if(need)return need;s.nursery={type,hours:0,ready:false};record(s,`A sheltered ${species[type]!.name.toLowerCase()} nursery is prepared.`);return 'Eggs sheltered among the leaves. Keep the water calm for 12 tank hours.';}
export function welcomeFry(s:Aquarium){if(!s.nursery?.ready)return 'The nursery needs more calm tank hours.';if(s.fish.length>33)return 'Leave space for two juveniles.';const type=s.nursery.type;addFish(s,type,2,.32);s.counters.bred+=2;s.nursery=null;record(s,`Two young ${species[type]!.name.toLowerCase()} join their school.`);return 'Two juveniles join the school. Watch them grow with good care.';}
export function observe(s:Aquarium,key:string){if(!guide.some(g=>g.key===key)||s.observed.includes(key))return false;s.observed.push(key);record(s,`Field guide: ${guide.find(g=>g.key===key)?.name??key} observed.`);return true;}
export function observeMorph(s:Aquarium,f:Fish):'pale'|'gold'|null{
 if(f.type!==0||(f.morph!=='pale'&&f.morph!=='gold'))return null;
 if(s.morphsSeen.includes(f.morph))return null;
 s.morphsSeen.push(f.morph);
 record(s,f.morph==='pale'?'Field guide: pale-wash neon tetra spotted.':'Field guide: gold-wash neon tetra spotted.');
 return f.morph;
}
export const guide=[
 ...species.map((p,i)=>({key:'fish-'+i,name:p.name,detail:i===2?'Bottom forager; offer sinking pellets.':i===3?'Likes leaf cover, quiet water and surface flakes.':i===4?'Bold bottom-dweller; hunts shrimp when moss cover is thin (below 35%). Shrimp are not required.':'Keep a complete school, leaf cover and small flake meals.'})),
 {key:'Cherry shrimp',name:'Cherry shrimp',detail:'Browses biofilm. Algae wafers support the clean-up crew.'},
 {key:'Amano shrimp',name:'Amano shrimp',detail:'An energetic grazer of algae, soft debris and wafers.'},
 {key:'Nerite snail',name:'Nerite snail',detail:'Grazes glass and leaves; a little biofilm is useful habitat.'},
 {key:'Ramshorn snail',name:'Ramshorn snail',detail:'Browses the substrate and fallen food around plants.'},
 {key:'Mayfly nymph',name:'Mayfly nymph',detail:'A freshwater insect exploring the planted substrate.'},
 {key:'Water boatman',name:'Water boatman',detail:'Paddles through the water column and rests near the surface.'},
];
export function milestoneList(s:Aquarium){return [
 {id:'observer',title:'Every neighbour has a name',detail:'Observe 6 different species',progress:s.observed.length,target:6},
 {id:'botanist',title:'A garden that gives back',detail:'Take cuttings from mature stems',progress:s.counters.trimmed,target:1},
 {id:'engineer',title:'A little room to breathe',detail:'Upgrade both filter and air return',progress:Math.min(1,s.filter)+Math.min(1,s.aerator),target:2},
 {id:'nursery',title:'A smaller generation',detail:'Welcome two home-raised juveniles',progress:s.counters.bred,target:2},
 {id:'naturalist',title:'The complete field guide',detail:'Observe every species in the tank',progress:s.observed.length,target:guide.length},
 {id:'steward',title:'Room for the next generation',detail:'Rehome two fish while keeping social groups',progress:s.counters.rehomed,target:2},
 {id:'colony',title:'A thriving little colony',detail:'Welcome six home-raised cherry shrimp',progress:s.ecology.born,target:6},
 {id:'fieldwork',title:'The small hours',detail:'Record all four behavior field notes',progress:s.ecology.notes.length,target:4},
 ];}
export function projectInfo(s:Aquarium){
 const b=s.project.baseline,stage=s.project.cycle%4;
 const titles=['A meal at every depth','The cutting exchange','An unhurried morning','A new generation'];
 const details=['Serve all three foods, then let harmony reach 85%.','Take two fresh cuttings from a mature planting.','Keep harmony at 85% for four tank hours.','Raise two juveniles in the sheltered nursery.'];
 const kinds=s.counters.foodKinds;
 const progress=stage===0?((kinds&1?1:0)+(kinds&2?1:0)+(kinds&4?1:0)):stage===1?s.counters.trimmed-b.trimmed:stage===2?s.project.calm:s.counters.bred-b.bred;
 const target=stage===0?3:stage===1?1:stage===2?4:2;
 return {title:titles[stage]!,detail:details[stage]!,progress:Math.max(0,progress),target,ready:progress>=target&&(stage!==0||harmony(s)>=85)};
}
export function completeProject(s:Aquarium){const p=projectInfo(s);if(!p.ready)return false;s.project={cycle:s.project.cycle+1,baseline:{...s.counters},started:s.hours,calm:0};s.counters.foodKinds=0;s.project.baseline.foodKinds=0;record(s,`Keeper project complete: ${p.title}.`);return true;}
export function weekHolding(s:Aquarium,quality:number){
 if(!s.week)return false;
 if(quality<85)return false;
 if(s.week.id==='overstocked')return s.ammonia<=.03;
 if(s.week.id==='short-light')return s.nitrate<=20;
 return s.oxygen>=6.8;
}
export function newWeekAquarium(id:WeekId,completedWeeks:readonly WeekId[]=[]):Aquarium{
 const spec=namedWeeks.find(w=>w.id===id)??namedWeeks[0]!;
 const s=newAquarium();
 s.completedWeeks=[...new Set(completedWeeks)];
 s.week={id:spec.id,held:0,target:spec.target,completed:false};
 s.log=[];
 if(spec.id==='overstocked'){
  addFish(s,0,6);addFish(s,1,3);
  s.ammonia=.14;s.nitrite=.04;s.filterDirt=.65;
 }else if(spec.id==='short-light'){
  s.lightHours=6;s.nitrate=32;s.plants=7;s.plantGrowth=.08;
 }else{
  s.oxygen=5.1;s.filterDirt=.72;s.algae=.38;
 }
 record(s,`Named week started: ${spec.title}. ${spec.condition}.`);
 return s;
}
export function advice(s:Aquarium){
 if(s.ammonia>.07||s.nitrite>.05)return 'Change some water; pause feeding until waste falls.';
 if(s.oxygen<6)return 'Oxygen is low. Upgrade the air return and clear leftover food.';
 if(s.filterDirt>.65)return 'Rinse the filter sponge in old tank water to restore flow.';
 if(s.fish.some(f=>f.type===2&&f.hunger>.6))return 'The corys are hungry. Try a small sinking-pellet meal.';
 if(s.fish.reduce((a,f)=>a+f.hunger,0)/s.fish.length>.65)return 'Offer a small meal; watch who reaches the food.';
 if(s.lightHours>10&&s.algae>.25)return 'Shorten the light period. Long days encourage algae.';
 if(s.nursery?.ready)return 'The nursery is ready. Welcome the juveniles in the notebook.';
 if(s.plantGrowth>=.6)return 'Stems are ready for a careful trim and free cuttings.';
 if(s.nursery?.waiting)return 'The nursery is waiting on the water. Restore ammonia and oxygen.';
 if(s.nursery)return 'Eggs are developing among the leaves. Calm water helps them hatch.';
 return 'The tank is settled. Observe its residents or work on a keeper project.';
}
function advanceSide(s:Aquarium,h:number){
 const st=s.sideTank;
 st.temp+=(st.heaterTarget-st.temp)*(1-Math.exp(-h*.85));
 const light=isSideDay(s)?1:0,load=st.fish.length/6;
 st.filterDirt=clamp(st.filterDirt+h*(.0022*load+st.food*.022),0,1);
 const efficiency=1-st.filterDirt*.58,production=.02*load+st.food*.18;
 const convert=Math.min(st.ammonia+h*production,st.bacteria*.16*efficiency*h),convert2=Math.min(st.nitrite+convert*.8,st.bacteria*.14*efficiency*h);
 st.ammonia=Math.max(0,st.ammonia+production*h-convert);
 st.nitrite=Math.max(0,st.nitrite+convert*.8-convert2);
 st.nitrate=Math.max(0,st.nitrate+convert2*3.2-st.plants*.008*light*h);
 st.bacteria=clamp(st.bacteria+h*.008,0,1.2);
 st.food=Math.max(0,st.food-h*.08);
 st.oxygen=clamp(st.oxygen+h*((7.7-st.oxygen)*.38+st.plants*.018*light-.11*load-st.food*.16),2,9);
 st.algae=clamp(st.algae+h*(light*.011+st.nitrate*.0003-.007-st.plants*.0007),0,1);
 st.ph=clamp(st.ph+(6.9-st.ph)*h*.03-st.food*h*.001,5.8,8);
 const quality=sideHarmony(s);
 for(const f of st.fish){
  f.hunger=clamp(f.hunger+h*.035,0,1);
  const desired=clamp(100-sideComfort(s,f)-f.bond*.04+Math.max(0,75-quality)*.6+Math.max(0,f.hunger-.7)*35,0,100);
  f.stress=clamp(f.stress+(desired-f.stress)*Math.min(1,h*.22),0,100);
  f.health=clamp(f.health+h*(quality>65?.15:-.4),12,100);
  f.growth=clamp(f.growth+h*(quality>75&&f.hunger<.7?.014:.003),.3,1);
 }
}
export function advance(s:Aquarium,seconds:number,speed:number){
 const h=seconds*speed/80;if(h<=0)return;s.hours+=h;s.temp+=(s.heaterTarget-s.temp)*(1-Math.exp(-h*.85));const light=isDay(s)?1:0,load=s.fish.length/19;
 s.filterDirt=clamp(s.filterDirt+h*(.0025*load+s.food*.018),0,1);
 const efficiency=(1+s.filter*.42)*(1-s.filterDirt*.58),production=.022*load+s.food*.16;
 const convert=Math.min(s.ammonia+h*production,s.bacteria*.16*efficiency*h),convert2=Math.min(s.nitrite+convert*.8,s.bacteria*.14*efficiency*h);
 s.ammonia=Math.max(0,s.ammonia+production*h-convert);s.nitrite=Math.max(0,s.nitrite+convert*.8-convert2);s.nitrate=Math.max(0,s.nitrate+convert2*3.2-s.plants*.005*(.55+s.plantGrowth*.45)*light*h);
 s.bacteria=clamp(s.bacteria+h*.008,0,1.2+s.filter*.12);s.food=Math.max(0,s.food-h*(.08+s.crewEnergy*.035*(s.ecology.colony.length/13)));
 s.oxygen=clamp(s.oxygen+h*((7.7-s.oxygen)*(.35+s.aerator*.22)+s.plants*.014*light-.12*load-s.food*.15),2,9);
 s.algae=clamp(s.algae+h*(light*.012+s.nitrate*.0003-.007-s.plants*.0005-s.crewEnergy*.002*(s.ecology.colony.length/13)),0,1);

 s.plantGrowth=clamp(s.plantGrowth+h*(light?(s.nitrate>1?.022:.009):-.002),0,1);
 s.ph=clamp(s.ph+(6.9-s.ph)*h*.03-s.food*h*.001,5.8,8);
 const quality=harmony(s);advanceEcology(s,h,quality,!!light);if(quality>80)s.healthy+=seconds*speed;
 const schools=species.map(()=>0);for(const f of s.fish)schools[f.type]!++;
 for(const f of s.fish){f.hunger=clamp(f.hunger+h*.035,0,1);const desired=clamp(100-comfort(s,f,schools)-f.bond*.04+Math.max(0,75-quality)*.6+Math.max(0,f.hunger-.7)*35,0,100);f.stress=clamp(f.stress+(desired-f.stress)*Math.min(1,h*.22),0,100);f.health=clamp(f.health+h*(quality>65?.15:-.4),12,100);f.growth=clamp(f.growth+h*(quality>75&&f.hunger<.7?.014:.003),.3,1);}
 // Optional predator (dwarf cichlid) hunts shrimp when moss cover is thin (< 35%).
 const hunters=s.fish.filter(f=>species[f.type]!.eatsShrimp);
 const mossCover=s.ecology.habitats.reduce((v,bed)=>v+(bed.kind==='moss'?bed.maturity:0),0);
 const shrimp=s.ecology.colony.filter(n=>n.type<2);
 if(hunters.length&&shrimp.length&&mossCover<.35){
  s.predationClock+=h*hunters.length;
  if(s.predationClock>=4){
   s.predationClock-=4;
   shrimp.sort((a,b)=>a.growth-b.growth||a.id-b.id);
   const prey=shrimp[0]!;
   const idx=s.ecology.colony.findIndex(n=>n.id===prey.id);
   if(idx>=0)s.ecology.colony.splice(idx,1);
   hunters.sort((a,b)=>b.hunger-a.hunger);
   hunters[0]!.hunger=Math.max(0,hunters[0]!.hunger-.45);
   record(s,'A dwarf cichlid caught a shrimp in thin cover. Grow moss to 35% to shelter the colony.');
  }
 }else if(mossCover>=.35){
  s.predationClock=Math.max(0,s.predationClock-h*.5);
 }
 if(quality>=85)s.project.calm+=h;
 if(s.nursery&&!s.nursery.ready){
  const wait=nurseryWait(s,quality);
  if(wait&&!s.nursery.waiting){s.nursery.waiting=true;record(s,'The nursery waits on the water: '+wait);}
  else if(!wait&&s.nursery.waiting){delete s.nursery.waiting;record(s,'The water has recovered; the nursery carries on.');}
  if(!wait){s.nursery.hours=Math.min(12,s.nursery.hours+h);if(s.nursery.hours>=12){s.nursery.ready=true;record(s,'The nursery has hatched. Two juveniles are ready to join their school.');}}
 }
 if(s.week&&!s.week.completed){
  if(weekHolding(s,quality)){
   s.week.held=Math.min(s.week.target,s.week.held+h);
   if(s.week.held>=s.week.target){
    s.week.completed=true;
    if(!s.completedWeeks.includes(s.week.id))s.completedWeeks.push(s.week.id);
    const spec=namedWeeks.find(w=>w.id===s.week!.id);
    record(s,`Named week complete: ${spec?.title??s.week.id}. The water held.`);
   }
  }else{
   s.week.held=Math.max(0,s.week.held-h*.25);
  }
 }
 advanceSide(s,h);
}

// A steady per-animal quirk in -1..1 (after SimPond's fish::quirk), so schools are never in lockstep.
export function quirk(id:number,salt:number){const v=Math.sin(id*127.1+salt*311.7)*43758.5453;return (v-Math.floor(v))*2-1;}
/** Keep a fish's nose, middle and tail out of the hardscape: push it out and drop the velocity into the surface. */
export function collide(f:Fish,half:number,pad:number,filter:number,hardscape?:readonly HardscapePiece[]){
 for(let pass=0;pass<5;pass++){
  const sp=Math.hypot(f.vx,f.vy,f.vz),hx=sp>1e-4?f.vx/sp:1,hy=sp>1e-4?f.vy/sp:0,hz=sp>1e-4?f.vz/sp:0;let moved=false;
  for(const along of [.8,0,-.8]){
   const c=contact(f.x+hx*half*along,f.y+hy*half*along,f.z+hz*half*along,pad,filter,hardscape);if(!c)continue;
   // Under an overhang at the floor (or at the surface) the way out is sideways.
   let nx=c.nx,ny=c.ny,nz=c.nz;if((ny<0&&f.y+ny*c.depth<.3)||(ny>0&&f.y+ny*c.depth>5.58)){const h=Math.hypot(nx,nz);if(h>.05){nx/=h;nz/=h;}else{nx=-hx;nz=-hz;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;}ny=0;}
   f.x=clamp(f.x+nx*c.depth,-6.5,6.5);f.y=clamp(f.y+ny*c.depth,.28,5.6);f.z=clamp(f.z+nz*c.depth,-2.65,2.65);
   const into=f.vx*nx+f.vy*ny+f.vz*nz;if(into<0){f.vx-=nx*into;f.vy-=ny*into;f.vz-=nz*into;}moved=true;
  }
  if(!moved)return;
 }
 // Still wedged where rocks overlap: the way out of a pile of stones is up and over.
 for(let lift=0;lift<12;lift++){let deepest=0;const sp=Math.hypot(f.vx,f.vy,f.vz),hx=sp>1e-4?f.vx/sp:1,hy=sp>1e-4?f.vy/sp:0,hz=sp>1e-4?f.vz/sp:0;
  for(const along of [.8,0,-.8]){const c=contact(f.x+hx*half*along,f.y+hy*half*along,f.z+hz*half*along,pad,filter,hardscape);if(c)deepest=Math.max(deepest,c.depth);}
  if(deepest<=.01)return;f.y=clamp(f.y+Math.max(.03,deepest),.28,5.6);if(f.vy<0)f.vy=0;}
}
export function swim(s:Aquarium,dt:number,t:number){
 if(s.rush){s.rush.timer-=dt;if(s.rush.timer<=0)s.rush=null;}
 const night=!isDay(s);
 for(let i=s.pellets.length-1;i>=0;i--){const p=s.pellets[i];p.age+=dt;p.y=Math.max(.25,p.y-dt*foods[p.kind].sink);{const c=contact(p.x,p.y,p.z,.03,s.filter,s.hardscape);if(c&&c.ny>.2)p.y+=c.depth/c.ny;}if(p.kind==='greens'&&p.y<.5){for(const n of s.ecology.colony)if(n.type<4)n.energy=clamp(n.energy+dt*.02,0,1);s.crewEnergy=clamp(s.crewEnergy+dt*.02,0,1);p.age+=dt*.8;}if(p.age>(p.kind==='greens'?70:45)){s.food+=p.kind==='greens'?.025:.04;s.pellets.splice(i,1);}}
 for(const f of s.fish){const p=species[f.type]!,pace=(1+.08*quirk(f.id,1))*(1+.05*Math.sin(t*.05+f.phase*3)),hold=1+.25*quirk(f.id,2);let ax=-f.x*.025,ay=(p.zone+Math.sin(t*.28+f.phase)*.5-f.y)*.24,az=-f.z*.06;let nearest:Pellet|undefined;let best=100;
  if(f.hunger>.12)for(const pellet of s.pellets){if(pellet.kind==='greens'&&f.hunger<.8)continue;const preference=pellet.kind===p.food?1:2.8;const d=preference*((pellet.x-f.x)**2+(pellet.y-f.y)**2+(pellet.z-f.z)**2);if(d<best){best=d;nearest=pellet;}}
  const rushing=!!s.rush&&p.school&&p.food==='flakes';
  if(nearest&&best<70){ax+=(nearest.x-f.x)*.7;ay+=(nearest.y-f.y)*.7;az+=(nearest.z-f.z)*.7;if(best<.16){const n=s.pellets.indexOf(nearest);if(n>=0)s.pellets.splice(n,1);f.hunger=Math.max(0,f.hunger-.22);f.bond=clamp(f.bond+(nearest.kind===p.food?3:1),0,100);f.meals++;}}
  else if(rushing&&s.rush){
   // A shared surface rush when flakes land in one spot — purely behavioral.
   ax+=(s.rush.x-f.x)*1.05;ay+=(5.2-f.y)*1.3;az+=(s.rush.z-f.z)*1.05;
  }else {ax+=Math.sin(t*.37+f.phase)*.12;az+=Math.cos(t*.24+f.phase)*.13+(1.6-f.z)*.018*f.bond/100;}
  // Stressed or resting fish treat placed driftwood and stones as cover.
  if(!nearest&&!rushing&&s.hardscape.length&&(f.stress>20||night||p.eatsShrimp)){
   let cover:HardscapePiece|undefined,cd=1e9;
   for(const h of s.hardscape){const d=(h.x-f.x)**2+(h.z-f.z)**2;if(d<cd){cd=d;cover=h;}}
   if(cover&&cd>.7&&cd<22){const pull=night||f.stress>30?.18:.09;ax+=(cover.x-f.x)*pull;az+=(cover.z-f.z)*pull;ay+=(.95-f.y)*pull*.6;}
  }
  for(const g of s.fish){if(g===f)continue;const dx=g.x-f.x,dy=g.y-f.y,dz=g.z-f.z;const d=dx*dx+dy*dy+dz*dz;if(d<.38&&d>.001){ax-=dx/(d+.1)*.22;ay-=dy/(d+.1)*.2;az-=dz/(d+.1)*.22;}else if(g.type===f.type&&p.school&&d<12&&(!nearest||rushing)){const boost=rushing?1.5:1;ax+=(dx*.012+(g.vx-f.vx)*.08)*hold*boost;ay+=dy*.01*hold*boost;az+=(dz*.012+(g.vz-f.vz)*.08)*hold*boost;}}
  if(Math.abs(f.x)>5.8)ax-=Math.sign(f.x)*(Math.abs(f.x)-5.8)*1.5;if(Math.abs(f.z)>2.2)az-=Math.sign(f.z)*(Math.abs(f.z)-2.2)*1.5;if(f.y>5.3)ay-=(f.y-5.3)*2;if(f.y<.4)ay+=(.4-f.y)*2;
  // Low refuges are obstacles for bottom foragers, with open water above.
  for(let i=0;i<s.ecology.habitats.length;i++)if(s.ecology.habitats[i]!.kind==='cave'&&f.y<1.1){const b=habitatPositions[i]!,dx=f.x-b.x,dz=f.z-b.z;if(dx*dx+dz*dz<.85){ax+=dx*.7;az+=dz*.7;ay+=.15;}}
  // Rocks, driftwood, placed hardscape and the filter: look ahead along the heading and steer round what is there.
  const half=p.size*1.42*(.35+.65*f.growth)*.5,pad=half*.36,sp=Math.hypot(f.vx,f.vy,f.vz)||1,hx=f.vx/sp,hy=f.vy/sp,hz=f.vz/sp;
  for(const reach of [half+.25,half+.7+sp*.6]){const c=contact(f.x+hx*reach,f.y+hy*reach,f.z+hz*reach,pad+.12,s.filter,s.hardscape);if(c){const k=1.2+c.depth*6;ax+=c.nx*k;ay+=c.ny*k;az+=c.nz*k;const into=f.vx*c.nx+f.vy*c.ny+f.vz*c.nz;if(into<0){ax-=c.nx*into*2;ay-=c.ny*into*2;az-=c.nz*into*2;}break;}}
  f.vx+=ax*dt;f.vy+=ay*dt;f.vz+=az*dt;const v=Math.sqrt(f.vx*f.vx+f.vy*f.vy+f.vz*f.vz);const cap=p.speed*pace*(nearest?1.8:rushing?1.6:1.1)*(1-f.stress*.002);if(v>cap){f.vx*=cap/v;f.vy*=cap/v;f.vz*=cap/v;}if(v<.12)f.vx+=.1*dt;f.x=clamp(f.x+f.vx*dt,-6.5,6.5);f.y=clamp(f.y+f.vy*dt,.28,5.6);f.z=clamp(f.z+f.vz*dt,-2.65,2.65);
  collide(f,half,pad,s.filter,s.hardscape);
 }
 swimSide(s,dt,t);
}
export function swimSide(s:Aquarium,dt:number,t:number){
 const st=s.sideTank;
 if(st.rush){st.rush.timer-=dt;if(st.rush.timer<=0)st.rush=null;}
 for(let i=st.pellets.length-1;i>=0;i--){const p=st.pellets[i]!;p.age+=dt;p.y=Math.max(.25,p.y-dt*foods[p.kind].sink);if(p.age>(p.kind==='greens'?70:45)){st.food+=p.kind==='greens'?.025:.04;st.pellets.splice(i,1);}}
 for(const f of st.fish){
  const p=species[f.type]!,pace=(1+.08*quirk(f.id,1))*(1+.05*Math.sin(t*.05+f.phase*3));
  let ax=-f.x*.05,ay=(Math.min(3.8,p.zone)+Math.sin(t*.28+f.phase)*.4-f.y)*.25,az=-f.z*.08;
  let nearest:Pellet|undefined,best=100;
  if(f.hunger>.12)for(const pellet of st.pellets){if(pellet.kind==='greens'&&f.hunger<.8)continue;const pref=pellet.kind===p.food?1:2.8;const d=pref*((pellet.x-f.x)**2+(pellet.y-f.y)**2+(pellet.z-f.z)**2);if(d<best){best=d;nearest=pellet;}}
  const rushing=!!st.rush&&p.school&&p.food==='flakes';
  if(nearest&&best<50){ax+=(nearest.x-f.x)*.7;ay+=(nearest.y-f.y)*.7;az+=(nearest.z-f.z)*.7;if(best<.16){const n=st.pellets.indexOf(nearest);if(n>=0)st.pellets.splice(n,1);f.hunger=Math.max(0,f.hunger-.22);f.bond=clamp(f.bond+(nearest.kind===p.food?3:1),0,100);f.meals++;}}
  else if(rushing&&st.rush){ax+=(st.rush.x-f.x)*1.05;ay+=(4.3-f.y)*1.25;az+=(st.rush.z-f.z)*1.05;}
  else{ax+=Math.sin(t*.37+f.phase)*.12;az+=Math.cos(t*.24+f.phase)*.13;}
  for(const g of st.fish){if(g===f)continue;const dx=g.x-f.x,dy=g.y-f.y,dz=g.z-f.z,d=dx*dx+dy*dy+dz*dz;if(d<.35&&d>.001){ax-=dx/(d+.1)*.22;ay-=dy/(d+.1)*.2;az-=dz/(d+.1)*.22;}else if(g.type===f.type&&p.school&&d<9&&!nearest){ax+=dx*.012+(g.vx-f.vx)*.08;ay+=dy*.01;az+=dz*.012+(g.vz-f.vz)*.08;}}
  if(Math.abs(f.x)>3.1)ax-=Math.sign(f.x)*(Math.abs(f.x)-3.1)*1.8;if(Math.abs(f.z)>1.3)az-=Math.sign(f.z)*(Math.abs(f.z)-1.3)*1.8;if(f.y>4.4)ay-=(f.y-4.4)*2;if(f.y<.4)ay+=(.4-f.y)*2;
  f.vx+=ax*dt;f.vy+=ay*dt;f.vz+=az*dt;const v=Math.hypot(f.vx,f.vy,f.vz);const cap=p.speed*pace*(nearest?1.8:rushing?1.5:1.1);if(v>cap){f.vx*=cap/v;f.vy*=cap/v;f.vz*=cap/v;}if(v<.1)f.vx+=.1*dt;
  f.x=clamp(f.x+f.vx*dt,-3.5,3.5);f.y=clamp(f.y+f.vy*dt,.32,4.55);f.z=clamp(f.z+f.vz*dt,-1.65,1.65);
 }
}
