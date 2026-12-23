'use strict';
async function readKit(f){
 if(f.size>300000000)throw Error('Unexpected file size.');
 const decoder=new TextDecoder(),pics=new Map(),hints=new Map();
 let offset=0,kit,regions;const sources=new Map(),blocks=new Map();
 while(offset+30<=f.size){
 const v=new DataView(await f.slice(offset,offset+30).arrayBuffer());
 if(v.getUint32(0,true)!==0x04034b50)break;
 const size=v.getUint32(18,true),len=v.getUint16(26,true),method=v.getUint16(8,true);
 const name=decoder.decode(await f.slice(offset+30,offset+30+len).arrayBuffer()),start=offset+30+len+v.getUint16(28,true);
 if(start+size>f.size)throw Error('Incomplete ZIP.');
 const raw=f.slice(start,start+size,'image/png');
 if(name==='Sources/index.json'&&method===0)regions=JSON.parse(await raw.text());
 const block=/^Sources\/(G\d\d_\d\d)\.json$/.exec(name);
 if(block&&method===0)blocks.set(block[1],JSON.parse(await raw.text()));
 const match=/^Sources\/(G\d\d_\d\d)_(green|new|check|lake|points)\.png$/.exec(name);
 if(match&&method===0){
  const [,id,key]=match;
  if(!sources.has(id))sources.set(id,{});
  sources.get(id)[key]=URL.createObjectURL(raw);
 }
 if(/^Hints\/G\d\d_\d\d\.png$/.test(name)&&method===0){
  hints.set(name.slice(6,-4),URL.createObjectURL(raw));
 }
 if(name==='Review.html'&&method===8){
 if(v.getUint32(22,true)>45000000)throw Error('Invalid assignment.');
 const text=await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
 const line=text.split('\n').find(x=>x.startsWith('const kit={'));
 if(!line)throw Error('Missing assignment data.');
 kit=JSON.parse(line.slice(10,-1));
 }else if(/^RGB\/G\d\d_\d\d\.png$/.test(name)&&method===0){
 pics.set(name.slice(4,-4),URL.createObjectURL(raw));
 }
 offset=start+size
 }
 if(!kit||!['A','B','C'].includes(kit.key)||kit.dataset!=="51d83579314f50e0a3a2bfad6c1e49ffde036052b50bf474f5e22baaff39aa12"||pics.size!==kit.tiles.length||![27,28].includes(pics.size)||kit.tiles.some(t=>!/^G\d\d_\d\d$/.test(t.id)||!pics.has(t.id)||t.batch!==kit.key))throw Error('Choose a Grouped, Hints or Sources assignment ZIP.');
 for(const tile of kit.tiles){
  tile.hint=hints.get(tile.id);
  tile.blocks=blocks.get(tile.id);
  tile.sources=sources.get(tile.id)||{};
  tile.regions=regions?.[tile.id];
  if(regions)for(const key of ['new','check']){
   const boxes=tile.regions?.[key];
   if(tile.blocks){
    const groups=tile.blocks[key];
    if(!Array.isArray(groups)||groups.length!==boxes.length)throw Error('Invalid block index.');
    groups.forEach((runs,i)=>{
     const [x,y,w,h]=boxes[i];
     if(!Array.isArray(runs)||!runs.length||runs.some(([a,n])=>
       !Number.isInteger(a)||!Number.isInteger(n)||n<1||a<0||a+n>3556224||
       a%2352<x||a%2352+n>x+w||Math.floor(a/2352)<y||Math.floor(a/2352)>=y+h
     ))throw Error('Invalid block shape.');
    })
   }
   if(!Array.isArray(boxes)||(boxes.length&&!tile.sources[key])||boxes.some(b=>!Array.isArray(b)||b.length!==4||!b.every(Number.isInteger)||b[0]<0||b[1]<0||b[2]<1||b[3]<1||b[0]+b[2]>2352||b[1]+b[3]>1512))throw Error('Invalid source layer index.');
  }
 }
 return {kit,pics}
}
const byId=id=>document.getElementById(id);
const loading=byId('loading'),resume=byId('resume'),input=byId('assignment');
document.querySelector('main').inert=document.querySelector('header').inert=true;
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(reg=>{
 const ready=()=>{if(reg.waiting)byId('cache').textContent='Update ready · save ZIP and close all tabs'};
 ready();reg.onupdatefound=()=>reg.installing.addEventListener('statechange',ready)
}).catch(()=>loading.textContent='Offline startup unavailable. Keep your ZIP.');
function lastFile(write){
 return new Promise((resolve,reject)=>{
 const request=indexedDB.open('roof-local-source',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('source');
 request.onerror=()=>reject(request.error);
 request.onsuccess=()=>{
 const db=request.result;
 try{
 const tx=db.transaction('source',write?'readwrite':'readonly'),store=tx.objectStore('source');
 const q=write?store.put(write,'last'):store.get('last');
 tx.oncomplete=()=>{db.close();resolve(q.result)};
 tx.onabort=()=>{db.close();reject(tx.error)}
 }catch(e){db.close();reject(e)}
 }
 })
}
async function openFiles(files,restore=false){
 if(!files.length)return;
 input.disabled=resume.disabled=true;
 try{
 if(![1,3].includes(files.length))throw Error('Choose one assignment or all three.');
 const kits=[],pictures=new Map();
 for(const f of files){
 loading.textContent='Reading '+f.name+'…';
 const {kit,pics}=await readKit(f);
 if(kits.some(k=>k.key===kit.key))throw Error('Duplicate batch.');
 kits.push(kit);
 for(const [id,url] of pics){if(pictures.has(id))throw Error('Duplicate tile.');pictures.set(id,url)}
 }
 const kit=kits.length===1?kits[0]:{dataset:kits[0].dataset,key:'All',tiles:kits.sort((a,b)=>a.key.localeCompare(b.key)).flatMap(k=>k.tiles)};
 let cached=restore;
 if(!restore&&files.length===1){
 loading.textContent='Saving assignment for offline use…';
 try{await lastFile(files[0]);cached=true}catch{}
 }
 document.querySelector('main').inert=document.querySelector('header').inert=false;
 byId('welcome').remove();startReview(kit,pictures);
 if(!cached&&files.length===1)alert('Could not keep the assignment offline. Keep the original and save review ZIPs regularly.')
 }catch(e){loading.textContent='Could not open. '+e.message;input.value='';input.disabled=resume.disabled=false}
}
async function boot(){
 input.onchange=()=>{navigator.storage?.persist?.().catch(()=>{});openFiles([...input.files])};
 try{const file=await lastFile();if(file){
 resume.hidden=false;resume.textContent='Resume · '+file.name;loading.textContent='Resume restores locally saved edits. Choose assignment ZIP for another file. Restore opens a saved review inside its assignment.';resume.onclick=()=>openFiles([file],true)
 }}catch{loading.textContent='Storage unavailable. Save a ZIP after each tile.'}
}
input.disabled=true;
function enable(){input.disabled=false;boot()}
if(navigator.locks)navigator.locks.request('roof-review-editor',{ifAvailable:true},lock=>{
 if(!lock){loading.textContent='Close the other Roof Review window, then reload.';return}
 enable();return new Promise(()=>{})
});else enable();
