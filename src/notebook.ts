import { localizedStyle as __l10nStyle } from "./l10n/font.js";
import { localizedDrawOptions as __l10nDrawOptions } from "./l10n/font.js";
// localization-runtime:attached
import { localizedFont as __l10nFont } from "./l10n/font.js";
// display-localization:attached
import { localizedText as __displayText, wrapDisplayText as __wrapDisplay, preserveUserText as __keepDisplayText } from "./l10n/text.js";
import * as draw from 'starhermit:draw';
import * as ui from 'starhermit:ui';
import {foods,species,guide,harmony,sideHarmony,advice,projectInfo,milestoneList,nurseryNeeds,nurseryWait,heaterTargets,comfortRoster,hardscapeCover,namedWeeks} from './simulation.js';
import {habitats,neighbours,fieldNotes,broodNeeds,courtingWait} from './ecology.js';
import type {HabitatKind} from './ecology.js';
import type {Aquarium,FoodKind} from './simulation.js';
export const notebook={open:false,tab:0,page:0,care:0,goals:0,nurseryType:0,habitat:0,bed:0};
export interface NotebookActions{act:(action:string,value?:string|number)=>void;find:(key:string)=>void;}
export function drawNotebook(s:Aquarium,w:number,h:number,scale:number,actions:NotebookActions){
 if(!notebook.open)return;
 const fit=Math.min(1,(h-20)/720);w/=fit;h/=fit;scale*=fit;
 const compact=w<850,bw=Math.min(w-20,790),x=(w-bw)/2,y=compact?90:Math.max(92,(h-620)/2),bh=Math.max(360,Math.min(h-y-18,650));
 const ink='#e5ece1',muted='#9bb1a4',lime='#d4eda2',gold='#efd69b',coral='#f2a288';
 const box=(a:number,b:number,c:number,d:number,color:string,r=0)=>draw.roundRect(a*scale,b*scale,c*scale,d*scale,r*scale,color);
 const text=(value:string,a:number,b:number,size=12,color=ink)=>draw.text(__displayText(value),a*scale,b*scale,__l10nDrawOptions({size:size*scale,color,font:__l10nFont('sans-serif')}));
 const semanticLabel=(id:string,value:string,a:number,b:number,width:number,height:number)=>{
  ui.id(id).target(__displayText(value),{x:a*scale,y:b*scale,width:width*scale,height:height*scale},{role:'label'});
 };
 const wrap=(value:string,a:number,b:number,width:number,size=12,color=muted)=>{
  const lines=__wrapDisplay(value,width,line=>draw.measureText(__displayText(__keepDisplayText(line)),__l10nDrawOptions({size:size*scale,font:__l10nFont('sans-serif')})).width/scale);
  lines.forEach((line,i)=>text(line,a,b+i*(size+6),size,color));return Math.max(1,lines.length)*(size+6);
 };

 const button=(id:string,label:string,a:number,b:number,width:number,selected=false)=>{
  const compactTab=id.startsWith('tab')||id.startsWith('care')||id.startsWith('habitat-tab')||id.startsWith('goals-tab');
  let clicked=false;ui.area({x:a*scale,y:b*scale,width:width*scale,height:52*scale},()=>{clicked=ui.id('notebook-'+id).style(__l10nStyle(compactTab?'notebook-tab':'small'),id.startsWith('heater-')&&selected&&'heater-selected').button(__displayText(label),{selected});});return clicked;
 };
 box(0,78,w,h-78,'#03110db0');box(x,y,bw,bh,'#102f2bfc',15);
 text('THE KEEPER’S NOTEBOOK',x+18,y+17,compact?16:23,lime);
 if(button('close','×',x+bw-52,y+10,36)){notebook.open=false;return;}
 const tabs=['Care','Goals','Guide','Log','Habitat'],tw=(bw-36)/5;
 for(let i=0;i<5;i++)if(button('tab'+i,tabs[i]!,x+18+i*tw,y+48,tw-5,notebook.tab===i)){notebook.tab=i;notebook.page=0;}
 const left=x+20,top=y+104,contentW=bw-40,bottom=y+bh-82;
 const pages=(total:number,perPage:number)=>{
  const max=Math.max(1,Math.ceil(total/perPage));notebook.page=Math.min(notebook.page,max-1);
  if(button('previous','←',left,bottom,48))notebook.page=(notebook.page+max-1)%max;
  text(`${notebook.page+1} / ${max}`,left+62,bottom+13,12,muted);
  if(button('next','→',x+bw-69,bottom,48))notebook.page=(notebook.page+1)%max;
 };
 const inSide=s.activeTank==='side';
 if(notebook.tab===0){
  const labels=['Meals & water','Equipment','Plants & nursery','Comfort'],partW=(bw-36)/4;
  for(let i=0;i<4;i++)if(button('care'+i,compact?['Meals','Equipment','Nursery','Comfort'][i]!:labels[i]!,x+18+i*partW,top-4,partW-5,notebook.care===i)){notebook.care=i;notebook.page=0;}
  const cy=top+54;
  if(notebook.care===0){
   text('A meal for every neighbour',left,cy,18,lime);
   const kinds:FoodKind[]=['flakes','sinking','greens'];
   for(let i=0;i<3;i++)if(button('food'+i,compact?['Flakes','Pellets','Wafer'][i]!:foods[kinds[i]!].name,left+i*(contentW/3),cy+33,contentW/3-5,s.foodKind===kinds[i]))actions.act('food',kinds[i]);
   wrap(foods[s.foodKind].hint,left,cy+85,contentW);
   if(button('serve','Serve a small meal',left,cy+123,contentW/2-5))actions.act('feed');
   if(button('place','Place food',left+contentW/2+5,cy+123,contentW/2-5))actions.act('target-feed');
   text(`Grazers’ energy  ${Math.round(s.crewEnergy*100)}%`,left,cy+182,12,gold);
   wrap('A little algae and biofilm feed the clean-up crew. An occasional wafer helps; leftovers still become waste.',left,cy+207,contentW);
   wrap(advice(s),left,cy+276,contentW,12,lime);
  }else if(notebook.care===1){
   const curTemp=inSide?s.sideTank.temp:s.temp,curTarget=inSide?s.sideTank.heaterTarget:s.heaterTarget,curDirt=inSide?s.sideTank.filterDirt:s.filterDirt,curLight=inSide?s.sideTank.lightHours:s.lightHours;
   text(inSide?'45 L side tank equipment':'A tank that can grow with you',left,cy,18,lime);
   text(inSide?'Side sponge filter':`Biological filter  ·  level ${s.filter+1}`,left,cy+36,14);
   text(`Sponge load ${Math.round(curDirt*100)}% · flow ${Math.round((1-curDirt*.58)*100)}%`,left,cy+61,12,muted);
   const fw=contentW/2-5;
   if(!inSide&&button('upgrade-filter',s.filter>=2?'Filter complete':'Add filter media',left,cy+85,fw))actions.act('filter');
   if(button('rinse','Rinse sponge',inSide?left:left+fw+10,cy+85,fw))actions.act('rinse');
   if(!inSide){
    text(`Air return  ·  level ${s.aerator+1}`,left,cy+148,14);
    if(button('upgrade-air',s.aerator>=2?'Air return complete':'Upgrade air return',left,cy+176,Math.min(contentW,220)))actions.act('aerator');
   }
   text(`Light period  ·  ${curLight} hours per tank day`,left,cy+238,13,gold);
   const values=[6,8,10,12];for(let i=0;i<4;i++)if(button('photoperiod'+i,values[i]+' h',left+i*contentW/4,cy+265,contentW/4-5,curLight===values[i]))actions.act('light-hours',values[i]);
   wrap('Longer days grow plants and algae. Nights let the tank rest. Preview lighting does not change this cycle.',left,cy+317,contentW,11);
   const setpoint=__displayText('Heater')+' · '+curTarget+' °C';
   const temperature=__displayText('Temperature')+' · '+curTemp.toFixed(1)+' °C';
   const temperatureWidth=draw.measureText(temperature,__l10nDrawOptions({size:12*scale,font:__l10nFont('sans-serif')})).width/scale;
   text(__keepDisplayText(setpoint),left,cy+367,13,gold);
   text(__keepDisplayText(temperature),left+contentW-temperatureWidth,cy+367,12,muted);
   const step=contentW/heaterTargets.length;
   for(let i=0;i<heaterTargets.length;i++){
    const target=heaterTargets[i]!;
    if(button('heater-'+target,target+' °C',left+i*step,cy+389,step-5,curTarget===target))actions.act('heater',target);
   }
  }else if(notebook.care===2){
   text('Stems, shelter and a new generation',left,cy,compact?15:18,lime);
   text(`Stem maturity ${Math.round(s.plantGrowth*100)}% · ${s.cuttings} cuttings saved`,left,cy+31,12,gold);
   if(button('trim','Trim stems',left,cy+57,contentW/2-5))actions.act('trim');
   if(button('plant',s.cuttings?'Plant a cutting':'Add a plant',left+contentW/2+5,cy+57,contentW/2-5))actions.act('plant');
   if(s.nursery){
    text(`${species[s.nursery.type]!.name} nursery`,left,cy+127,16,lime);
    text(`${s.nursery.hours.toFixed(1)} / 12 calm tank hours`,left,cy+155,12,gold);
    const wait=nurseryWait(s,harmony(s));
    const statusText=s.nursery.ready?'Two juveniles are ready to join their school.':s.nursery.waiting?'Waiting on the water: '+(wait||'settling.'):'Progress pauses if ammonia rises above 0.05, oxygen drops below 6, or harmony falls below 82%.';
    wrap(statusText,left,cy+182,contentW,12,s.nursery.waiting?coral:muted);
    if(button('welcome','Welcome juveniles',left,cy+251,Math.min(contentW,240)))actions.act('welcome-fry');
   }else{
    text('Prepare a sheltered nursery',left,cy+127,16,lime);
    if(button('nursery-species',species[notebook.nurseryType]!.name+'  →',left,cy+154,Math.min(contentW,260)))notebook.nurseryType=(notebook.nurseryType+1)%species.length;
    const need=nurseryNeeds(s,notebook.nurseryType);
    wrap(need||'Shelter and water quality are ready. Eggs need 12 calm tank hours.',left,cy+208,contentW,12,need?muted:lime);
    if(button('prepare','Prepare nursery',left,cy+277,Math.min(contentW,250)))actions.act('nursery',notebook.nurseryType);
   }
  }else{
   const roster=comfortRoster(s,inSide);
   const fine=roster.filter(r=>r.status==='fine').length;
   const gasping=roster.filter(r=>r.status==='gasping').length;
   const uneasy=roster.length-fine-gasping;
   text(inSide?'Who is comfortable · 45 L side tank':'Who is comfortable',left,cy,compact?15:18,lime);
   const summary=`${fine} fine · ${gasping} gasping`+(uneasy>0?` · ${uneasy} uneasy`:'');
   text(summary,left,cy+30,12,gasping>0?coral:uneasy>0?gold:lime);
   semanticLabel('comfort-summary',summary,left,cy+30,contentW,20);
   if(!roster.length){
    wrap('No fish are in the 45 L side tank yet. Click a fish in the main tank to move one over for watching.',left,cy+66,contentW,12,muted);
   }else{
    pages(roster.length,4);
    for(let row=0;row<4;row++){
     const item=roster[notebook.page*4+row];if(!item)break;const yy=cy+62+row*76;
     const badgeColor=item.status==='gasping'?coral:item.status==='fine'?lime:gold;
     const title=__keepDisplayText(item.fish.name)+' · '+__displayText(species[item.fish.type]!.name);
     text(__keepDisplayText(title),left,yy,compact?13:15,ink);
     const statusLine=`${Math.round(item.comfort)}% · ${__displayText(item.reason)}`;
     text(__keepDisplayText(statusLine),left,yy+24,11,badgeColor);
     semanticLabel('comfort-row-'+item.fish.id,title+' '+statusLine,left,yy,contentW-95,42);
     if(button('comfort-visit-'+item.fish.id,'Visit',left+contentW-88,yy+2,88))actions.find('fish-id-'+item.fish.id);
    }
   }
  }
 }else if(notebook.tab===1){
  const gLabels=['Projects','Named weeks'];
  for(let i=0;i<2;i++)if(button('goals-tab'+i,gLabels[i]!,left+i*contentW/2,top-4,contentW/2-5,notebook.goals===i)){notebook.goals=i;notebook.page=0;}
  const cy=top+52;
  if(notebook.goals===0){
   const project=projectInfo(s);
   text('KEEPER PROJECT '+(s.project.cycle+1),left,cy,10,gold);
   text(project.title,left,cy+18,compact?17:21,lime);
   wrap(project.detail,left,cy+46,contentW);
   text(`${Math.min(project.target,project.progress).toFixed(project.target===4?1:0)} / ${project.target}`,left,cy+86,12,gold);
   if(button('project',project.ready?'Complete project':'Project in progress',left,cy+108,Math.min(contentW,240)))actions.act('project');
   const milestones=milestoneList(s);pages(milestones.length,2);
   for(let row=0;row<2;row++){
    const m=milestones[notebook.page*2+row];if(!m)break;const yy=cy+168+row*92;
    text(m.title,left,yy,compact?13:16,lime);text(m.detail,left,yy+23,11,muted);
    const done=m.progress>=m.target;
    text(done?'✓ Achieved':`${Math.min(m.progress,m.target)} / ${m.target}`,left,yy+48,12,gold);
   }
  }else{
   text(`Named weeks · ${s.completedWeeks.length} / ${namedWeeks.length} held`,left,cy,compact?15:18,lime);
   let listY=cy+34;
   if(s.week){
    const activeSpec=namedWeeks.find(w=>w.id===s.week!.id);
    const status=s.week.completed?`${activeSpec?.title??s.week.id} — the water held!`:`${activeSpec?.title??s.week.id} · ${s.week.held.toFixed(1)} / ${s.week.target} h held`;
    text(status,left,listY,12,s.week.completed?lime:gold);
    if(button('exit-week','Return to main tank',left+contentW-180,listY-8,180))actions.act('exit-week');
    listY+=50;
   }
   for(let i=0;i<namedWeeks.length;i++){
    const spec=namedWeeks[i]!,yy=listY+i*98,done=s.completedWeeks.includes(spec.id),running=s.week?.id===spec.id;
    text((done?'✓ ':'○ ')+spec.title,left,yy,compact?14:16,done?lime:ink);
    wrap(spec.detail,left,yy+24,contentW-120,10,muted);
    if(button('week-'+spec.id,running?'Restart':'Start week',left+contentW-110,yy+10,110,running))actions.act('start-week',spec.id);
   }
  }
 }else if(notebook.tab===2){
  const summary=`FIELD GUIDE  ·  ${s.observed.length} / ${guide.length} observed`;
  text(summary,left,top,12,gold);
  semanticLabel('guide-summary',summary,left,top,contentW,20);
  pages(guide.length,3);
  for(let row=0;row<3;row++){
   const g=guide[notebook.page*3+row];if(!g)break;const yy=top+35+row*112,seen=s.observed.includes(g.key);
   const detailWidth=contentW-(compact?0:110);
   text((seen?'✓ ':'○ ')+g.name,left,yy,compact?15:18,lime);
   semanticLabel('guide-species-'+g.key,g.name,left,yy,detailWidth,24);
   const detailHeight=wrap(g.detail,left,yy+28,detailWidth,11);
   semanticLabel('guide-care-'+g.key,g.detail,left,yy+28,detailWidth,detailHeight);
   const fish=species[notebook.page*3+row];
   if(fish){
    const temperature=__keepDisplayText(__displayText('Temperature')+' · '+fish.tempMin+'–'+fish.tempMax+' °C');
    const baseline=yy+(compact?76:61);
    text(temperature,left,baseline,11,gold);
    semanticLabel('guide-temperature-'+g.key,temperature,left,baseline,contentW-110,20);
    if(g.key==='fish-0'){
     const pale=s.morphsSeen.includes('pale')?'✓':'○',goldM=s.morphsSeen.includes('gold')?'✓':'○';
     const washText=__displayText('Colour washes')+` · ${__displayText('Pale')} ${pale} · ${__displayText('Gold')} ${goldM}`;
     text(__keepDisplayText(washText),left,baseline+19,10,lime);
     semanticLabel('guide-morphs',washText,left,baseline+19,contentW-110,18);
    }
   }
   if(button('find-'+g.key,seen?'Visit':'Observe',left+contentW-110,yy+(compact?58:25),110))actions.find(g.key);
  }
 }else if(notebook.tab===3){
  text('What changed in your aquarium',left,top,18,lime);
  const log=[...s.log].reverse();pages(log.length,4);
  for(let row=0;row<4;row++){
   const entry=log[notebook.page*4+row];if(!entry)break;const yy=top+38+row*87;
   const hour=Math.floor(entry.hour%24);text(`DAY ${Math.floor(entry.hour/24)+1} · ${String(hour).padStart(2,'0')}:00`,left,yy,10,gold);
   wrap(entry.text,left,yy+20,contentW,11);
  }
 }else{
  const labels=['Layout','Scape','Colony','Field notes'];
  for(let i=0;i<4;i++)if(button('habitat-tab'+i,labels[i]!,left+i*contentW/4,top-4,contentW/4-5,notebook.habitat===i)){notebook.habitat=i;notebook.page=0;}
  const cy=top+57,e=s.ecology;
  if(notebook.habitat===0){
   text('Small places, different lives',left,cy,compact?16:20,lime);
   for(let i=0;i<3;i++)if(button('bed'+i,['Left bed','Middle bed','Right bed'][i]!,left+i*contentW/3,cy+33,contentW/3-5,notebook.bed===i))notebook.bed=i;
   const bed=e.habitats[notebook.bed]!,p=habitats[bed.kind];
   text(p.name+(bed.kind==='moss'?` · ${Math.round(bed.maturity*100)}% mature`:bed.kind==='leaves'?` · ${Math.round(bed.maturity*100)}% remaining`:''),left,cy+89,15,gold);
   wrap(p.detail,left,cy+116,contentW,12);
   const kinds:HabitatKind[]=['moss','leaves','cave','bare'];
   for(let i=0;i<4;i++){const kind=kinds[i]!,item=habitats[kind];if(button('habitat-'+kind,compact?['Moss','Leaves','Refuge','Open gravel'][i]!:item.name,left+(i%2)*contentW/2,cy+186+Math.floor(i/2)*57,contentW/2-5))actions.act('habitat',notebook.bed+':'+kind);}
   wrap('Choose a bed, then place a habitat. Replacing a habitat starts it afresh. Low leaf litter can be renewed; mature moss keeps growing.',left,cy+316,contentW,11);
  }else if(notebook.habitat===1){
   text('Movable hardscape',left,cy,compact?16:20,lime);
   text(`${s.hardscape.length} / 8 pieces · Cover bonus +${hardscapeCover(s).toFixed(1)}`,left,cy+30,12,gold);
   if(button('add-wood','Add driftwood',left,cy+56,contentW/2-5))actions.act('add-hardscape','driftwood');
   if(button('add-stone','Add stone',left+contentW/2+5,cy+56,contentW/2-5))actions.act('add-hardscape','stone');
   if(button('move-scape','Drag pieces in tank',left,cy+110,contentW))actions.act('move-hardscape');
   pages(Math.max(1,s.hardscape.length),2);
   for(let row=0;row<2;row++){
    const piece=s.hardscape[notebook.page*2+row];if(!piece)break;const yy=cy+174+row*80;
    text((piece.kind==='driftwood'?'Driftwood':'River stone')+' #'+piece.id,left,yy,compact?13:16,lime);
    text(`Position (${piece.x.toFixed(1)}, ${piece.z.toFixed(1)}) · Fish cover`,left,yy+24,11,muted);
    if(button('remove-scape-'+piece.id,'Remove',left+contentW-92,yy+4,92))actions.act('remove-hardscape',piece.id);
   }
  }else if(notebook.habitat===2){
   text('A living clean-up crew',left,cy,18,lime);
   const shrimp=e.colony.filter(n=>n.type<2).length;
   text(`${shrimp} / 13 shrimp · ${e.born} raised · ${e.moults} moults`,left,cy+30,12,gold);
   const need=broodNeeds(s,harmony(s));
   wrap(e.brood?`Cherry brood: ${e.brood.hours.toFixed(1)} / 16 settled hours. `+(e.brood.ready?'Shrimplets are ready.':e.brood.waiting?'Waiting on the water: '+(courtingWait(s,harmony(s))||'settling.'):need||'Safe in the moss.'):need||'Moss and water are ready for a cherry shrimp brood.',left,cy+55,contentW,11);
   if(button('brood',e.brood?.ready?'Welcome shrimplets':e.brood?'Brood developing':'Shelter a brood',left,cy+119,contentW/2-5))actions.act(e.brood?.ready?'welcome-shrimp':'brood');
   if(button('share','Share two adults',left+contentW/2+5,cy+119,contentW/2-5))actions.act('share-shrimp');
   pages(e.colony.length,2);
   for(let row=0;row<2;row++){const n=e.colony[notebook.page*2+row];if(!n)break;const yy=cy+185+row*80;
    text(neighbours[n.type]!.name+' #'+(n.id+1),left,yy,compact?13:16,lime);
    text((n.growth<.95?'Young · '+Math.round(n.growth*100)+'% grown':'Adult')+' · energy '+Math.round(n.energy*100)+'%',left,yy+25,11,muted);
    if(button('watch'+n.id,'Watch',left+contentW-85,yy+4,85))actions.find('resident-'+n.id);
   }
  }else{
   text(`Patient fieldwork · ${e.notes.length} / 4`,left,cy,18,lime);
   text('Watch a resident, then record its behavior.',left,cy+31,compact?10:12,muted);
   for(let i=0;i<fieldNotes.length;i++){const f=fieldNotes[i]!,yy=cy+66+i*72; text((e.notes.includes(f.id)?'✓ ':'○ ')+f.title,left,yy,compact?13:16,lime);wrap(f.hint,left,yy+24,contentW,11);}
  }
 }
 const footerHarmony=Math.round(inSide?sideHarmony(s):harmony(s));
 const footerFish=inSide?s.sideTank.fish.length:s.fish.length;
 const footerPlants=inSide?s.sideTank.plants:s.plants;
 text(`${footerHarmony}% harmony · ${footerFish} fish · ${footerPlants} plants`,left,y+bh-23,10,muted);
}
