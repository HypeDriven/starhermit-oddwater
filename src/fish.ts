import type {QualityTier} from 'starhermit:engine';
import {GLTFLoader,Group,Mesh,MeshStandardMaterial,SphereGeometry,ConeGeometry,DoubleSide,Vector3,scene} from 'starhermit:scene';
import type {Fish} from './simulation.js';
import {species,clamp,quirk} from './simulation.js';
import {setSubmergedMaterial} from './water/aquarium.js';
import {fishScattering} from './tissue.js';
const ids=['neon-tetra','harlequin-rasbora','peppered-cory','pearl-gourami'];
const cache=new Map<QualityTier,Group[]>();
const pending=new Map<QualityTier,Promise<Group[]>>();
let wanted:QualityTier='low',active:QualityTier|undefined;
const fallbackBody=new SphereGeometry(1,12,8),fallbackFin=new ConeGeometry(1,1,4);
const fallbackMaterials=species.map(fish=>new MeshStandardMaterial({color:fish.color,roughness:.48}));
const paleMaterial=new MeshStandardMaterial({color:0xdff2f6,roughness:.42});
const goldMaterial=new MeshStandardMaterial({color:0xf3d47c,roughness:.40});
export interface FishVisual {root:Group;yaw:number;phase:{value:number};prevPhase:{value:number};variants:Group|undefined;placeholder:Group|undefined;tail:Group|undefined;fish:Fish;}
export const fishVisuals:FishVisual[]=[];
const BEND=`
fn vertex(v: Vertex) -> Vertex {
 var o=v;
 let x=v.position.x;
 let tail=clamp((0.30-x)/0.80,0.0,1.0);
 let a=uniforms.phase+x*7.5;
 let bend=sin(a)*tail*tail*0.12;
 let slope=cos(a)*7.5*tail*tail*0.12-sin(a)*tail*0.30;
 o.position.z=v.position.z+bend;
 o.normal=normalize(vec3f(v.normal.x-slope*v.normal.z,v.normal.y,v.normal.z));
 o.v0=vec4f(v.position,1.0);
 return o;
}
fn vertex_previous(v: Vertex) -> vec3f {
 let x=v.position.x;
 let tail=clamp((0.30-x)/0.80,0.0,1.0);
 let a=uniforms.prevPhase+x*7.5;
 let bend=sin(a)*tail*tail*0.12;
 return vec3f(v.position.x,v.position.y,v.position.z+bend);
}`;
const WASH_SURFACE=`
fn surface(s: Surface) -> Surface {
 var o=s;
 let k=uniforms.washMix;
 if(k>0.01){
  let luma=dot(s.base_color.rgb,vec3f(0.299,0.587,0.114));
  let washed=mix(s.base_color.rgb,vec3f(luma)*uniforms.washTint,k);
  o.base_color=vec4f(washed,s.base_color.a);
 }
 return o;
}`;
async function templates(tier:QualityTier):Promise<Group[]>{
 const saved=cache.get(tier);if(saved)return saved;
 let loading=pending.get(tier);
 if(!loading){
  loading=Promise.all(ids.map(async id=>(await new GLTFLoader().loadAsync(`assets/fish/${tier}/${id}.glb`)).scene));
  pending.set(tier,loading);
 }
 try{const models=await loading;cache.set(tier,models);return models;}finally{pending.delete(tier);}
}
function placeholderMat(fish:Fish){
 if(fish.type===0&&fish.morph==='pale')return paleMaterial;
 if(fish.type===0&&fish.morph==='gold')return goldMaterial;
 return fallbackMaterials[fish.type]!;
}
function makePlaceholder(v:FishVisual){
 const color=placeholderMat(v.fish);
 const placeholder=new Group(),tail=new Group();
 const body=new Mesh(fallbackBody,color);
 body.scale.set(.41,v.fish.type===3?.23:v.fish.type===4?.19:.15,.11);
 const fin=new Mesh(fallbackFin,color);
 fin.rotation.z=-Math.PI/2;
 fin.scale.set(.16,.25,.055);
 fin.position.x=-.14;
 tail.position.x=-.35;
 tail.add(fin);
 placeholder.add(body,tail);
 v.root.add(placeholder);
 v.placeholder=placeholder;
 v.tail=tail;
}
function dress(v:FishVisual,models:Group[]){
 if(v.placeholder){
  v.root.remove(v.placeholder);
  v.placeholder=undefined;
  v.tail=undefined;
 }
 if(v.variants){v.root.remove(v.variants);v.variants.traverse(o=>{if(o instanceof Mesh){const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats)m.dispose();}});}
 const modelIndex=Math.min(v.fish.type,models.length-1);
 const model=models[modelIndex]!.clone(true);
 if(v.fish.type===4)model.scale.set(1.08,.82,1.15);
 const morph=v.fish.type===0?v.fish.morph:undefined;
 const washMix=morph==='pale'?.62:morph==='gold'?.65:v.fish.type===4?.58:0;
 const washTint=morph==='pale'?new Vector3(1.32,1.42,1.46):morph==='gold'?new Vector3(1.48,1.26,.68):v.fish.type===4?new Vector3(1.42,.82,.48):new Vector3(1,1,1);
 model.traverse(o=>{if(o instanceof Mesh){
  const source=Array.isArray(o.material)?o.material:[o.material];
  const mats=source.map(m=>{const material=m.clone();if(material instanceof MeshStandardMaterial){
   material.roughness=.38;material.metalness=.08;material.side=DoubleSide;
   if(morph==='pale')material.color.setHex(0xe8f6fa);
   else if(morph==='gold')material.color.setHex(0xf7dc88);
   else if(v.fish.type===4)material.color.setHex(0xf2965c);
   setSubmergedMaterial(material,{uniforms:{phase:v.phase,prevPhase:v.prevPhase,washMix:{value:washMix},washTint:{value:washTint}},vertex:BEND,...(washMix>0?{surface:WASH_SURFACE}:{}),light:fishScattering});
  }return material;});
  o.material=Array.isArray(o.material)?mats:mats[0]!;o.castShadow=true;o.receiveShadow=true;
 }});
 v.variants=model;v.root.add(model);
}
export function createFish(fish:Fish):FishVisual{
 const root=new Group(),size=species[fish.type]!.size*1.42;
 root.scale.setScalar(size);
 const v:FishVisual={root,yaw:0,phase:{value:fish.phase},prevPhase:{value:fish.phase},variants:undefined,placeholder:undefined,tail:undefined,fish};
 const models=active&&cache.get(active);
 if(models)dress(v,models);else makePlaceholder(v);
 fishVisuals.push(v);
 return v;
}
export function removeFishVisual(id:number){
 const index=fishVisuals.findIndex(v=>v.fish.id===id);
 if(index<0)return;
 const v=fishVisuals[index]!;
 v.root.parent?.remove(v.root);
 v.variants?.traverse(o=>{if(o instanceof Mesh){const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats)m.dispose();}});
 fishVisuals.splice(index,1);
}
export function syncFishVisuals(list:readonly Fish[]){
 const wantedSet=new Set(list);
 for(let i=fishVisuals.length-1;i>=0;i--){
  const v=fishVisuals[i]!;
  if(!wantedSet.has(v.fish))removeFishVisual(v.fish.id);
 }
 const existing=new Set(fishVisuals.map(v=>v.fish));
 for(const f of list){
  if(!existing.has(f))scene.add(createFish(f).root);
 }
}
let changing=false;
export function updateFishQuality(tier:QualityTier){
 wanted=tier;
 if(changing||active===tier)return;
 changing=true;
 void templates(tier).then(models=>{
  if(wanted!==tier)return;
  for(const v of fishVisuals)dress(v,models);
  active=tier;
 }).catch(error=>console.error('Fish models: '+String(error))).finally(()=>{
  changing=false;
  if(wanted!==tier)updateFishQuality(wanted);
 });
}
export function animateFish(time:number,paused:boolean){
 for(const v of fishVisuals){const f=v.fish;
  v.root.position.set(f.x,f.y,f.z);v.root.scale.setScalar(species[f.type]!.size*1.42*(.35+.65*f.growth));
  const target=Math.atan2(-f.vz,f.vx);let diff=target-v.yaw;
  while(diff>Math.PI)diff-=Math.PI*2;while(diff< -Math.PI)diff+=Math.PI*2;
  v.yaw+=diff*.09;v.root.rotation.set(0,v.yaw,clamp(f.vy*.4,-.3,.3));
  v.prevPhase.value=v.phase.value;
  if(!paused)v.phase.value=time*(7+species[f.type]!.speed*4)*(1+.12*quirk(f.id,3))+f.phase;
  if(v.tail)v.tail.rotation.y=Math.sin(v.phase.value)*.26;
 }
}
