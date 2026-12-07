import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newAquarium,restoreAquarium,feed,feedSide,swim,advance,waterChange,waterChangeSide,upgrade,rinseFilter,plantAquarium,trimPlants,startNursery,welcomeFry,nurseryNeeds,nurseryWait,observe,observeMorph,completeProject,projectInfo,milestoneList,comfort,sideComfort,comfortRoster,quirk,isDay,addFish,setHeater,setSideHeater,harmony,sideHarmony,placeHardscape,moveHardscape,removeHardscape,hardscapeCover,moveFishToTank,newWeekAquarium,namedWeeks,guide,species} from '../src/simulation.ts';
import {Cinematic,IDLE_SECONDS} from '../src/cinematic.ts';
import {setHabitat} from '../src/ecology.ts';
import {contact} from '../src/obstacles.ts';
const copy=s=>JSON.parse(JSON.stringify(s));
// The simulation places fish and food with Math.random; a fixed sequence keeps these checks repeatable.
let seed=0x2545f491;Math.random=()=>{seed=(seed+0x6d2b79f5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
test('a v1 aquarium migrates without losing fish or plants, and drops Wonder, dreams and claims',()=>{
 const before=newAquarium();before.wonder=137;before.plants=14;before.dreams=2;before.claimed=[0,2];before.fish[0].health=73;
 const old=copy(before);old.version=1;
 for(const k of ['filter','aerator','filterDirt','lightHours','foodKind','plantGrowth','cuttings','crewEnergy','observed','milestones','counters','project','nursery','log'])delete old[k];
 for(const f of old.fish)for(const k of ['name','stress','bond','growth','meals'])delete f[k];
 const after=restoreAquarium(old);assert.equal(after.version,4);assert.equal(after.plants,14);for(const k of ['wonder','dreams','claimed','milestones'])assert.equal(k in after,false,k);assert.equal(after.fish.length,19);assert.equal(after.fish[0].health,73);assert.equal(after.fish[0].growth,1);assert.ok(after.fish.every(f=>f.name&&Number.isFinite(f.stress)));
});
test('new progression, juvenile growth and nursery progress survive a save round trip',()=>{
 const s=newAquarium();s.filter=1;s.aerator=2;s.cuttings=3;s.observed=['fish-0','Cherry shrimp'];s.nursery={type:0,hours:4.5,ready:false};s.fish[0].name='Tiny comet';s.fish[0].growth=.43;s.project.cycle=2;s.project.calm=1.25;
 const restored=restoreAquarium(copy(s));for(const key of ['filter','aerator','cuttings','observed','nursery','project'])assert.deepEqual(restored[key],s[key]);assert.equal(restored.fish[0].name,'Tiny comet');assert.equal(restored.fish[0].growth,.43);assert.equal(restored.pellets.length,0);
});
test('food choice changes sinking rate, and reaching the food increases trust',()=>{
 const flakes=newAquarium(),pellets=newAquarium();flakes.fish.forEach(f=>f.hunger=0);pellets.fish.forEach(f=>f.hunger=0);feed(flakes,0,0,'flakes');feed(pellets,0,0,'sinking');swim(flakes,2,0);swim(pellets,2,0);assert.ok(pellets.pellets[0].y<flakes.pellets[0].y-.5);
 const s=newAquarium(),f=s.fish.find(f=>f.type===2);s.fish=[f];f.x=0;f.y=4.5;f.z=1.5;f.hunger=.8;s.pellets=[{x:f.x,y:f.y,z:f.z,age:0,kind:'sinking'}];swim(s,.01,0);assert.equal(f.meals,1);assert.equal(f.bond,3);assert.equal(s.pellets.length,0);assert.ok(f.hunger<.8);
});
test('the food cap refuses extra portions without advancing meal or project counters',()=>{
 const s=newAquarium();for(let i=0;i<6;i++)assert.ok(feed(s));assert.equal(s.pellets.length,48);const meals=s.counters.meals;assert.equal(feed(s,0,0,'greens'),false);assert.equal(s.counters.meals,meals);
});
test('filter and air upgrades are free, capped and improve their actual ecosystem functions',()=>{
 const base=newAquarium(),improved=restoreAquarium(copy(base));base.ammonia=improved.ammonia=.3;base.oxygen=improved.oxygen=4.5;upgrade(improved,'filter');upgrade(improved,'aerator');assert.equal(improved.filter,1);assert.equal(improved.aerator,1);advance(base,80,1);advance(improved,80,1);assert.ok(improved.ammonia<base.ammonia);assert.ok(improved.oxygen>base.oxygen);
 improved.filter=2;assert.match(upgrade(improved,'filter'),/fully upgraded/);assert.equal(improved.filter,2);
});
test('a careful filter rinse restores flow while retaining bacteria',()=>{
 const s=newAquarium();s.filterDirt=.85;const bacteria=s.bacteria;rinseFilter(s);assert.ok(s.filterDirt<.2);assert.equal(s.bacteria,bacteria);assert.equal(s.counters.rinsed,1);
});
test('planting uses saved cuttings first and respects the plant limit',()=>{
 const s=newAquarium();s.plantGrowth=.8;trimPlants(s);assert.equal(s.cuttings,2);const count=s.plants;plantAquarium(s);assert.equal(s.plants,count+1);assert.equal(s.cuttings,1);s.cuttings=0;plantAquarium(s);assert.equal(s.plants,count+2);s.cuttings=1;trimPlants(s);assert.equal(s.cuttings,1);s.plants=36;plantAquarium(s);assert.equal(s.cuttings,1);
});
test('the nursery enforces habitat, school and water prerequisites',()=>{
 const s=newAquarium();assert.match(startNursery(s,0),/11 plants/);assert.equal(s.nursery,null);s.plants=11;assert.match(nurseryNeeds(s,0),/filter upgrade/);s.filter=1;assert.equal(nurseryNeeds(s,0),'');s.ammonia=.5;assert.match(nurseryNeeds(s,0),/82%/);s.ammonia=.01;assert.match(nurseryNeeds(s,3),/adult pair/);
});
test('nursery development pauses in poor water, then produces exactly two growing juveniles',()=>{
 const s=newAquarium();s.plants=11;s.filter=1;startNursery(s,0);assert.ok(s.nursery);s.ammonia=1;advance(s,8,1);assert.equal(s.nursery.hours,0);s.ammonia=.01;
 for(let i=0;i<125;i++)advance(s,8,1);assert.equal(s.nursery.ready,true);const before=s.fish.length;welcomeFry(s);assert.equal(s.fish.length,before+2);assert.equal(s.counters.bred,2);assert.equal(s.nursery,null);welcomeFry(s);assert.equal(s.fish.length,before+2);
 const juvenile=s.fish.at(-1);assert.equal(juvenile.growth,.32);juvenile.hunger=.1;advance(s,80,1);assert.ok(juvenile.growth>.32);assert.equal(restoreAquarium(copy(s)).fish.at(-1).growth,juvenile.growth);
});
test('observations, milestones and projects complete once',()=>{
 const s=newAquarium();assert.equal(observe(s,'fish-0'),true);assert.equal(observe(s,'fish-0'),false);
 const observer=()=>milestoneList(s).find(m=>m.id==='observer');assert.ok(observer().progress<observer().target);
 for(const key of ['fish-1','fish-2','fish-3','Cherry shrimp','Amano shrimp'])observe(s,key);
 assert.ok(observer().progress>=observer().target);assert.equal(milestoneList(s).some(m=>m.id==='reverie'),false);
 feed(s,0,0,'flakes');feed(s,0,0,'sinking');feed(s,0,0,'greens');assert.equal(projectInfo(s).ready,true);assert.equal(completeProject(s),true);assert.equal(s.project.cycle,1);assert.equal(completeProject(s),false);
});
test('social schools and plant shelter affect comfort and stress',()=>{
 const good=newAquarium(),lonely=newAquarium();good.plants=14;lonely.fish=lonely.fish.filter(f=>f.type!==0||f===lonely.fish[0]);assert.ok(comfort(good,good.fish[0])>comfort(lonely,lonely.fish[0]));advance(good,160,1);advance(lonely,160,1);assert.ok(lonely.fish[0].stress>good.fish[0].stress);
});
test('light schedules have real nights, and paused time does not progress care',()=>{
 const s=newAquarium();s.hours=7;assert.equal(isDay(s),true);s.hours=15;assert.equal(isDay(s),false);s.lightHours=12;assert.equal(isDay(s),true);const before=copy(s);advance(s,800,0);assert.deepEqual(s,before);
});
test('capacity constraints keep purchases and nurseries within tank limits',()=>{
 const s=newAquarium();assert.equal(addFish(s,0,17),false);assert.equal(s.fish.length,19);assert.equal(addFish(s,0,16),true);assert.equal(s.fish.length,35);s.plants=15;s.filter=1;assert.match(nurseryNeeds(s,0),/space/);
});
test('long simulated care stays finite and preserves water-change dilution',()=>{
 const s=newAquarium();for(let i=0;i<500;i++){advance(s,8,20);swim(s,.05,i*.05);if(i%50===0)waterChange(s);}for(const key of ['ammonia','nitrite','nitrate','oxygen','filterDirt','plantGrowth','crewEnergy'])assert.ok(Number.isFinite(s[key]),key);assert.ok(s.fish.every(f=>f.health>=12&&f.health<=100&&f.stress>=0&&f.stress<=100));s.nitrate=20;waterChange(s);assert.equal(s.nitrate,14);
});
test('rehoming makes space, preserves a social group and keeps new fish IDs distinct',async()=>{
 const {rehomeFish}=await import('../src/simulation.ts');const s=newAquarium();const first=s.fish[0];rehomeFish(s,first.id);assert.equal(s.fish.length,18);assert.equal(s.counters.rehomed,1);const second=s.fish.find(f=>f.type===0);rehomeFish(s,second.id);assert.equal(s.fish.filter(f=>f.type===0).length,6);const third=s.fish.find(f=>f.type===0);assert.match(rehomeFish(s,third.id),/social group/);assert.equal(s.fish.length,17);addFish(s,0,2,.32);assert.equal(new Set(s.fish.map(f=>f.id)).size,s.fish.length);assert.equal(restoreAquarium(copy(s)).counters.rehomed,2);
});
test('school quirks are steady per fish, bounded and not all alike',()=>{
 const values=[0,1,2,3,4,5,6,7].map(id=>quirk(id,1));assert.ok(values.every(v=>v>=-1&&v<=1));assert.equal(quirk(3,1),quirk(3,1));assert.ok(new Set(values.map(v=>v.toFixed(3))).size>6);
});
test('fish steer round rocks, driftwood and the filter instead of passing through them',async()=>{
 const {contact}=await import('../src/obstacles.ts');const {species}=await import('../src/simulation.ts');
 const s=newAquarium();s.filter=2;addFish(s,0,4);addFish(s,1,6);let worst=0,inside=0;
 for(let i=0;i<6000;i++){swim(s,1/30,i/30);if(i%200===0)feed(s,(i%7)-3,0,i%3?'sinking':'flakes');
  for(const f of s.fish){const half=species[f.type].size*1.42*(.35+.65*f.growth)*.5,pad=half*.36,sp=Math.hypot(f.vx,f.vy,f.vz)||1;
   for(const along of [.8,0,-.8]){const c=contact(f.x+f.vx/sp*half*along,f.y+f.vy/sp*half*along,f.z+f.vz/sp*half*along,pad,s.filter);if(c){worst=Math.max(worst,c.depth);if(c.depth>.03)inside++;}}}}
 assert.ok(worst<.08,'deepest penetration '+worst.toFixed(3));assert.ok(inside<20,'samples inside '+inside);
});
test('heater settings take effect gradually and change comfort by species',()=>{
 const cool=newAquarium(),warm=restoreAquarium(copy(cool));
 setHeater(cool,23);setHeater(warm,27);
 assert.equal(cool.temp,25);assert.equal(warm.temp,25);
 advance(cool,80,0);assert.equal(cool.temp,25);
 advance(cool,80,1);advance(warm,80,1);
 assert.ok(cool.temp>23&&cool.temp<25);
 assert.ok(warm.temp<27&&warm.temp>25);
 assert.ok(comfort(cool,cool.fish.find(f=>f.type===2))>comfort(warm,warm.fish.find(f=>f.type===2)));
 assert.ok(comfort(warm,warm.fish.find(f=>f.type===3))>comfort(cool,cool.fish.find(f=>f.type===3)));
 const at25={...warm,temp:25};
 assert.ok(harmony(at25)>harmony(warm));
});
test('heater target and current temperature survive saves and old tanks inherit 25 °C',()=>{
 const tank=newAquarium();setHeater(tank,27);advance(tank,80,1);
 const saved=copy(tank),restored=restoreAquarium(saved);
 assert.equal(restored.heaterTarget,27);assert.equal(restored.temp,tank.temp);
 setHeater(restored,27.5);assert.equal(restored.heaterTarget,27);
 delete saved.heaterTarget;
 assert.equal(restoreAquarium(saved).heaterTarget,25);
 assert.equal(restoreAquarium(saved).temp,tank.temp);
 saved.heaterTarget=30;
 assert.equal(restoreAquarium(saved).heaterTarget,25);
});
test('fish nursery waits on ammonia and oxygen, persists the wait, then carries on',()=>{
 const s=newAquarium();s.plants=12;s.filter=1;startNursery(s,0);
 advance(s,80,1);const h=s.nursery.hours;assert.ok(h>0);
 s.ammonia=.35;advance(s,8,1);assert.equal(s.nursery.waiting,true);assert.equal(s.nursery.hours,h);
 assert.ok(s.log.some(l=>/nursery waits on the water/.test(l.text)));
 assert.equal(restoreAquarium(copy(s)).nursery.waiting,true);
 s.ammonia=.01;s.oxygen=5.0;advance(s,8,1);assert.equal(s.nursery.waiting,true);assert.equal(s.nursery.hours,h);
 assert.match(nurseryWait(s,harmony(s)),/oxygen/);
 s.oxygen=7.4;advance(s,8,1);assert.equal(Boolean(s.nursery.waiting),false);assert.ok(s.nursery.hours>h);
});
test('movable driftwood and stone can be placed, dragged, removed, collide and add cover',()=>{
 const s=newAquarium();const initial=s.hardscape.length;assert.ok(initial>=3);
 assert.match(placeHardscape(s,'driftwood',0,1.2),/placed/);
 assert.equal(s.hardscape.length,initial+1);
 const added=s.hardscape.at(-1);
 assert.equal(moveHardscape(s,added.id,2.5,1.5),true);
 assert.equal(added.x,2.5);assert.equal(added.z,1.5);
 assert.ok(contact(2.5,.35,1.5,.2,s.filter,s.hardscape));
 const withCover=comfort(s,s.fish[0]);
 const bare=restoreAquarium(copy(s));bare.hardscape=[];bare.plants=6;s.plants=6;
 assert.ok(comfort(s,s.fish[0])>comfort(bare,bare.fish[0]));
 assert.ok(hardscapeCover(s)>0);
 const saved=restoreAquarium(copy(s));assert.equal(saved.hardscape.length,s.hardscape.length);assert.equal(saved.hardscape.at(-1).x,2.5);
 assert.match(removeHardscape(s,added.id),/removed/);assert.equal(s.hardscape.length,initial);
 assert.ok(withCover>=0);
});
test('comfort roster sorts gasping and thermally stressed fish ahead of comfortable ones',()=>{
 const s=newAquarium();
 const calm=comfortRoster(s);assert.equal(calm.length,s.fish.length);assert.equal(calm[0].status,'fine');
 s.temp=27;
 const warm=comfortRoster(s);assert.equal(warm[0].status,'warm');assert.equal(warm[0].fish.type,2);
 s.oxygen=5.0;
 const gasping=comfortRoster(s);assert.equal(gasping[0].status,'gasping');assert.match(gasping[0].reason,/low oxygen/);
});
test('neon tetras can show pale or gold colour washes recorded once in the field guide',()=>{
 const s=newAquarium();
 const pale=s.fish.find(f=>f.type===0&&f.morph==='pale');
 const gold=s.fish.find(f=>f.type===0&&f.morph==='gold');
 assert.ok(pale&&gold);
 assert.equal(observeMorph(s,pale),'pale');assert.equal(observeMorph(s,pale),null);
 assert.equal(observeMorph(s,gold),'gold');assert.deepEqual(s.morphsSeen,['pale','gold']);
 const restored=restoreAquarium(copy(s));assert.deepEqual(restored.morphsSeen,['pale','gold']);
 assert.equal(restored.fish.find(f=>f.id===pale.id).morph,'pale');
});
test('flakes trigger a short shared surface rush that changes only schooling behavior',()=>{
 const s=newAquarium();s.fish.forEach(f=>{f.hunger=0;f.y=2.2;});
 assert.equal(s.rush,null);
 feed(s,2.5,0,'flakes');assert.ok(s.rush&&s.rush.timer>0);
 const beforeY=s.fish.filter(f=>f.type===0).reduce((a,f)=>a+f.y,0)/8;
 for(let i=0;i<60;i++)swim(s,1/30,i/30);
 const afterY=s.fish.filter(f=>f.type===0).reduce((a,f)=>a+f.y,0)/8;
 assert.ok(afterY>beforeY+.4,'school rises toward flake spot');
 for(let i=0;i<180;i++)swim(s,1/30,2+i/30);
 assert.equal(s.rush,null);
});
test('45 L side tank keeps independent water, enforces minimum groups on move and persists',()=>{
 const s=newAquarium();
 const cory=s.fish.find(f=>f.type===2);
 assert.match(moveFishToTank(s,cory.id,'side'),/social group/);
 const tetra=s.fish.find(f=>f.type===0);
 assert.match(moveFishToTank(s,tetra.id,'side'),/45 L side tank/);
 assert.equal(s.sideTank.fish.length,1);assert.equal(s.fish.length,18);
 setSideHeater(s,27);s.sideTank.ammonia=.25;
 advance(s,80,1);
 assert.ok(s.sideTank.temp>s.temp+.3);assert.ok(s.sideTank.ammonia>s.ammonia);
 waterChangeSide(s);feedSide(s,0,0,'flakes');assert.ok(sideHarmony(s)>=0&&sideComfort(s,s.sideTank.fish[0])>=0);
 const restored=restoreAquarium(copy(s));assert.equal(restored.sideTank.fish.length,1);assert.equal(restored.sideTank.heaterTarget,27);
 assert.match(moveFishToTank(s,tetra.id,'main'),/returned to the 180 L/);assert.equal(s.sideTank.fish.length,0);assert.equal(s.fish.length,19);
});
test('optional dwarf cichlid is documented in guide, hunts shrimp in thin moss and spares them in thick moss',()=>{
 const entry=guide.find(g=>g.key==='fish-4');assert.ok(entry);assert.match(entry.detail,/shrimp/i);assert.match(entry.detail,/35%/);assert.match(entry.detail,/not required/i);
 const thin=newAquarium();addFish(thin,4,1);assert.equal(species[4].eatsShrimp,true);
 const startShrimp=thin.ecology.colony.filter(n=>n.type<2).length;
 for(let i=0;i<50;i++)advance(thin,8,1);
 assert.ok(thin.ecology.colony.filter(n=>n.type<2).length<startShrimp,'hunts shrimp when moss is thin');
 const thick=newAquarium();addFish(thick,4,1);setHabitat(thick,0,'moss');thick.ecology.habitats[0].maturity=.6;
 for(let i=0;i<50;i++)advance(thick,8,1);
 assert.equal(thick.ecology.colony.filter(n=>n.type<2).length,startShrimp,'moss >= 35% shelters shrimp');
 thin.ecology.colony=thin.ecology.colony.filter(n=>n.type>=2);
 advance(thin,80,1);assert.ok(Number.isFinite(harmony(thin)));
});
test('named weeks start with set conditions and complete when the water holds',()=>{
 assert.equal(namedWeeks.length,3);
 const heavy=newWeekAquarium('overstocked');
 assert.equal(heavy.fish.length,28);assert.ok(heavy.ammonia>.1);assert.equal(heavy.week.completed,false);
 const winter=newWeekAquarium('short-light');assert.equal(winter.lightHours,6);assert.ok(winter.nitrate>25);
 const still=newWeekAquarium('still-water');assert.ok(still.oxygen<5.5);
 // Stabilize water so the week holds for 6 tank hours.
 heavy.ammonia=.01;heavy.nitrite=.005;heavy.filterDirt=.05;heavy.filter=2;heavy.aerator=2;heavy.plants=20;
 for(let i=0;i<70;i++)advance(heavy,8,1);
 assert.equal(heavy.week.completed,true);assert.ok(heavy.completedWeeks.includes('overstocked'));
 const restored=restoreAquarium(copy(heavy));assert.equal(restored.week.completed,true);assert.ok(restored.completedWeeks.includes('overstocked'));
});
test('idle cinematic mode hides UI and cursor on idle timeout and restores both on exit',()=>{
 const cine=new Cinematic();
 const events=[];cine.onModeChange=active=>events.push(active);
 assert.equal(cine.hidesUi,false);
 assert.equal(cine.tickIdle(IDLE_SECONDS-1,true),false);
 assert.equal(cine.tickIdle(2,true),true);
 cine.enter({eye:{x:0,y:3,z:22},look:{x:0,y:2.45,z:0},fov:40,focus:22},1);
 assert.equal(cine.hidesUi,true);assert.deepEqual(events,[true]);
 cine.exit();
 assert.equal(cine.hidesUi,false);assert.deepEqual(events,[true,false]);
});
