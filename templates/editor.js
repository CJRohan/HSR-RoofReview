'use strict';
function startReview(kit,pics){
const $=id=>document.getElementById(id),tiles=kit.tiles,N=3556224,W=2352,H=1512,master=kit.key==='All';
const msg=t=>$('message').textContent=t;
$('batch').textContent=master?'Coordinator':'Batch '+kit.key;
document.title+=' · '+$('batch').textContent;
const bytes=s=>{let d=atob(s),b=new Uint8Array(d.length);for(let i=0;i<d.length;i++)b[i]=d.charCodeAt(i);return b};
function unpack(s){const b=bytes(s);let out=new Uint8Array(N);for(let i=0;i<N;i++)out[i]=(b[i>>3]>>(i&7))&1;return out}
function pack(a){let b=new Uint8Array(N/4);for(let i=0;i<N;i+=4)b[i>>2]=a[i]|a[i+1]<<2|a[i+2]<<4|a[i+3]<<6;return b}
function encode(a){let b=pack(a),s="";for(let j=0;j<b.length;j+=16384)s+=String.fromCharCode(...b.subarray(j,j+16384));return btoa(s)}
function decode(s,t){if(s===null)return unpack(t.m);
 if(typeof s!=='string'||s.length!==1185408)throw Error('Bad mask size');
 let b=bytes(s),support=unpack(t.s);if(b.length!==N/4)throw Error('Bad pixels');
 let a=new Uint8Array(N);for(let i=0;i<N;i++){a[i]=b[i>>2]>>(2*(i&3))&3;if(a[i]>3||(!support[i]&&a[i]))throw Error('Invalid or locked labels')}return a
}
const initial=t=>({events:[],pixels:null,status:'pending',note:'',time:''});
const states=new Map(tiles.map(t=>[t.id,initial(t)]));
let db,index=0,tile,pix,support,img,zoom=1,dx=0,dy=0,label=1,tool='poly',hidden=false,peek=false,space=false,drag=null,poly=[],past=[],future=[],dirty=false,busy=false,cursor=null;
const stage=$('stage'),ctx=stage.getContext('2d'),layer=document.createElement('canvas');layer.width=W;layer.height=H;
const lc=layer.getContext('2d'),colors=[[0,0,0],[21,222,153],[255,96,144]];
const cacheKey=kit.dataset+kit.key;
let writes=0;
function cache(ids=[tile.id]){
 if(!db){$('cache').textContent='Save ZIP now';return}
 let tx;
 try{
  tx=db.transaction('snapshots','readwrite');
  writes++;$('cache').textContent='Saving…';
  const finish=failed=>{
   writes--;
   if(failed)cacheFail();
   if(!writes&&db)$('cache').textContent='Saved here';
   $('keepLocal').disabled=busy||!!writes||!db;
   $('continueOpen').disabled=!!writes
  };
  tx.oncomplete=()=>finish(false);
  tx.onabort=()=>finish(true);
  const obj=tx.objectStore('snapshots');
  for(const id of ids)obj.put(states.get(id),cacheKey+':'+id);
  obj.put(index,cacheKey)
 }catch{try{tx?.abort()}catch{}cacheFail()}
}
function cacheFail(){$('cache').textContent='Save ZIP now';db=null;$('keepLocal').disabled=true;if($('switcher').open)$('switchStatus').textContent='Local save failed. Download a ZIP before leaving.';msg('Storage unavailable. Save ZIP before leaving.')}
function valid(v,t){
 if(!v||!['pending','done','flag'].includes(v.status)||typeof v.note!=='string'||v.note.length>500||typeof v.time!=='string'||v.time.length>40)throw Error('Invalid tile history');
 if(!Array.isArray(v.events)||v.events.some(e=>!e||!['brush','poly','move','accept','undo','redo','reset','note','status'].includes(e.action)||!['A','B','C','All'].includes(e.actor)||!Number.isFinite(Date.parse(e.utc))||!Array.isArray(e.runs)))throw Error('Invalid event log');
 if(v.pixels!==null)decode(v.pixels,t);return {events:v.events,pixels:v.pixels,status:v.status,note:v.note,time:v.time}
}
async function init(){
 lock(true);
 try{
 const open=indexedDB.open('hsr-review-v4',1);open.onupgradeneeded=()=>open.result.createObjectStore('snapshots');
 const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 db=await req(open);const old=await req(db.transaction('snapshots').objectStore('snapshots').get(cacheKey));
 if(old!==undefined){const obj=db.transaction('snapshots').objectStore('snapshots');const saved=await Promise.all(tiles.map(t=>req(obj.get(cacheKey+':'+t.id))));saved.forEach((v,i)=>{if(v)states.set(tiles[i].id,valid(v,tiles[i]))});index=old||0;msg('Reopened the local cache. Import a newer ZIP if needed.')}
 }catch{cacheFail()}
 lock(false);list();select(index);restoreView();$('progress').max=tiles.length;
}
function list(){
 $('list').replaceChildren();
 tiles.forEach((t,i)=>{
 let b=document.createElement('button');b.id='t'+i;b.innerHTML='<img loading="lazy" alt=""><div></div>';b.firstChild.src=pics.get(t.id);
 b.lastChild.textContent=t.batch+' · '+t.id;b.lastChild.append(document.createElement('span'));b.onclick=()=>select(i);$('list').append(b)
 });refresh()
}
function refresh(){
 let n=0,f=0;
 tiles.forEach((t,i)=>{let s=states.get(t.id),b=$('t'+i),q=b.lastChild.lastChild;
 n+=s.status==='done';f+=s.status==='flag';q.textContent=s.status==='done'?'✓ Reviewed':s.status==='flag'?'⚑ Flagged':s.time?'In progress':'To review';q.className=s.status;
 b.className=i===index?'sel':'';b.style.display=show(i)||i===index?'':'none'});
 $('count').textContent=n+' / '+tiles.length+' reviewed';$('progress').value=n;$('count').title=f+' flagged';
 if(tile){const s=states.get(tile.id);$('flag').textContent=s.status==='flag'?'Unflag':'Flag';$('done').textContent=s.status==='done'?'Reopen':'Review & next'}
}
const show=i=>$('filter').value==='all'||states.get(tiles[i].id).status===$('filter').value;
$('filter').onchange=()=>{refresh();const first=tiles.findIndex((_,i)=>show(i));if(first>=0&&!show(index))select(first);else if(first<0)msg('No matches. Current tile remains visible.')};
// Read-only reference images. No drawing path here writes to the label mask.
const sourceKeys=['green','lake','points','check','new'];
let overlays={},target=null;
function sourceEnabled(key){return $('src-'+key).checked}
function sourceLoad(key){
 if(!tile.sources?.[key]||!sourceEnabled(key)||overlays[key])return;
 const picture=overlays[key]=new Image();
 picture.onload=draw;
 picture.onerror=()=>msg('Reference layer unavailable. Check your assignment.');
 picture.src=tile.sources[key]
}
function available(){
 return ['check','new'].filter(sourceEnabled).flatMap(key=>
  tile.regions[key].map((box,index)=>({key,box,runs:tile.blocks?.[key]?.[index]})))
}
function refreshSources(){
 const enhanced=!!tile.regions;
 $('sourceBar').hidden=!enhanced;
 $('accept').hidden=$('pick').hidden=!tile.blocks;
 if(!tile.blocks&&tool==='pick')tool='brush';
 $('yellow').textContent=enhanced?'Layers':'Hints';
 $('suggest').disabled=!enhanced&&!tile.hint;
 $('options').querySelector('small').textContent=enhanced?'Layers shows source counts and visibility.':tile.hint?'Yellow outlines are suggestions only.':'No hints. Open a Sources ZIP for layers.';
 if(!enhanced)return;
 for(const key of sourceKeys){
  $('src-'+key).disabled=!tile.sources[key];
  sourceLoad(key)
 }
 for(const key of ['check','new']){
  $('count-'+key).textContent=tile.regions[key].length;
  $('total-'+key).textContent=tile.regions[key].length;
 }
 const n=available().length;
 $('position').textContent=target?((target.i+1)+' / '+n):n?'Jump':'None';
 $('backHint').disabled=$('nextHint').disabled=!n;
}
$('pick').onclick=()=>{
 if(drag||busy||poly.length)return msg('Finish your edit first.');
 tool=tool==='pick'?'brush':'pick';hidden=false;$('suggest').checked=true;controls();
 msg(tool==='pick'?'Tap inside an orange or cyan outline.':'')
};
function pickBlock(p){
 const x=Math.floor(p[0]),y=Math.floor(p[1]),id=y*W+x;
 if(x<0||x>=W||y<0||y>=H)return;
 const items=available();
 const i=items.findIndex(t=>t.runs?.some(([a,n])=>a<=id&&id<a+n));
 target=i<0?null:{...items[i],i};
 refreshSources();draw();
 if(!target)msg('Tap inside a visible suggestion or use the arrows.')
}
$('accept').onclick=()=>{
 if(!target?.runs||drag||busy||poly.length||hidden||peek||!$('suggest').checked)return;
 if(!+$('opacity').value)return msg('Raise label opacity before accepting.');
 const before=pix.slice();
 let added=0;
 for(const [a,n] of target.runs){
  for(let i=a;i<a+n;i++)if(support[i]&&pix[i]===0){pix[i]=1;added++}
 }
 if(added)edit(before,'accept');
 target=null;refreshSources();draw();
 msg(added?'Added '+added+' roof pixels. Undo to reverse.':'Already marked or protected.')
};
function jump(step){
 if(drag||poly.length||busy)return msg('Finish your edit first.');
 const items=available();if(!items.length)return;
 const i=target?(target.i+step+items.length)%items.length:step>0?0:items.length-1;
 target={...items[i],i};
 const [x,y,w,h]=target.box;
 $('suggest').checked=true;hidden=false;sectionNo=0;
 const {w:cw,h:ch}=geom();
 zoom=Math.max(1,Math.min(16,Math.min(cw/(w+160),ch/(h+160))/Math.min(cw/W,ch/H)));
 const s=geom().s;dx=(W/2-x-w/2)*s;dy=(H/2-y-h/2)*s;
 refreshSources();draw();saveView()
}
function drawSources(x,y,s){
 for(const key of sourceKeys){
  const pic=overlays[key];
  if(sourceEnabled(key)&&pic?.naturalWidth)ctx.drawImage(pic,x,y,W*s,H*s)
 }
 if(!target)return;
 const [u,v,w,h]=target.box;
 if(target.runs){
  ctx.fillStyle=target.key==='check'?'#ffb54477':'#26edff77';
  for(const [a,n] of target.runs)ctx.fillRect(x+(a%W)*s,y+Math.floor(a/W)*s,n*s,s)
 }
 ctx.save();ctx.strokeStyle=target.key==='check'?'#ffb544':'#26edff';
 ctx.lineWidth=2;ctx.setLineDash([5,5]);
 ctx.strokeRect(x+u*s-5,y+v*s-5,w*s+10,h*s+10);ctx.restore()
}
for(const key of sourceKeys){
 const box=$('src-'+key);
 try{const value=localStorage.getItem('source:'+key);if(value!==null)box.checked=value==='1'}catch{}
 box.onchange=()=>{
  try{localStorage.setItem('source:'+key,box.checked?'1':'0')}catch{}
  target=null;$('suggest').checked=true;hidden=false;refreshSources();draw()
 }
}
$('nextHint').onclick=()=>jump(1);
$('backHint').onclick=()=>jump(-1);
$('legend').onclick=()=>$('sources').showModal();
$('closeLayers').onclick=()=>$('sources').close();
$('toggleAll').onclick=()=>{$('suggest').click();$('sources').close()};

let hint;
$('suggest').onchange=draw;
function mark(i){if(label===1&&pix[i]===3&&$('protect').checked)return;pix[i]=label}
function select(i){
 if(busy||drag)return;
 if(poly.length){msg('Close the polygon or press Escape first.');return}
 sectionNo=0;index=i;tile=tiles[i];hint=new Image();hint.onload=draw;if(tile.hint)hint.src=tile.hint;
 overlays={};target=null;refreshSources();$('protect').checked=true;const s=states.get(tile.id);pix=decode(s.pixels,tile);support=unpack(tile.s);
 past=[];future=[];cursor=null;hidden=false;peek=false;zoom=1;dx=dy=0;
 $('name').textContent=tile.batch+' / '+tile.id;$('note').value=s.note;img=new Image();img.onload=draw;img.onerror=()=>msg('Missing image. Extract the whole ZIP and keep the RGB folder beside this app.');img.src=pics.get(tile.id);
 refresh();update();$('t'+index).scrollIntoView({block:'nearest'})
}
function move(step,pending=false){
 for(let a=1;a<tiles.length;a++){let j=(index+step*a+tiles.length)%tiles.length;if(show(j)&&(!pending||states.get(tiles[j].id).status==='pending')){select(j);return}}
 msg('No more matching tiles. Check flagged tiles and save your ZIP.')
}
$('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1);
function commit(change={},action='status'){
 const s=states.get(tile.id),utc=new Date().toISOString();
 const event={actor:kit.key,utc,action,runs:[],from:s.status,to:change.status??s.status,added:0,removed:0,uncertain:0,originalErased:0};
 if(change.pixels){
 const before=decode(s.pixels,tile),orig=unpack(tile.m);
 for(let i=0;i<N;){let a=before[i],b=pix[i];if(a===b){i++;continue}
 let start=i;while(i<N&&before[i]===a&&pix[i]===b){if(orig[i]&&a===1&&(b===0||b===3))event.originalErased++;i++}
 let n=i-start;event.runs.push([start,n,a,b]);if(b===1)event.added+=n;if(a===1&&(b===0||b===3))event.removed+=n;if(b===2)event.uncertain+=n;
 }}
 if('note' in change){event.action='note';if(s.events.at(-1)?.action==='note'&&s.events.at(-1).actor===kit.key)s.events.pop()}
 s.events.push(event);Object.assign(s,change,{time:utc});dirty=true;$('delivery').hidden=true;cache();refresh();if(change.pixels)update()
}
$('note').oninput=()=>commit({note:$('note').value});
$('flag').onclick=()=>{if(!drag&&!poly.length)commit({status:states.get(tile.id).status==='flag'?'pending':'flag'})};
$('done').onclick=()=>{
 if(!img?.naturalWidth)return msg('Wait for the image.');if(poly.length||drag)return msg('Finish your edit first.');
 if(states.get(tile.id).status!=='done'&&!confirm('Have you checked the whole area and removed non-roof gaps? Unpainted editable pixels will count as background.'))return; if(states.get(tile.id).status==='done')commit({status:'pending'});
 else{commit({status:'done'});move(1,true)}
};
function edit(before,action=tool){
 if(!before.some((v,i)=>v!==pix[i]))return update();
 past.push(pack(before));if(past.length>16)past.shift();future=[];changed(action)
}
function changed(action){commit({pixels:encode(pix),status:states.get(tile.id).status==='flag'?'flag':'pending'},action)}
function historyStep(a,b){if(poly.length||drag||!a.length)return;b.push(pack(pix));let packed=a.pop();pix=Uint8Array.from({length:N},(_,i)=>packed[i>>2]>>(2*(i&3))&3);changed(a===past?'undo':'redo')}
$('undo').onclick=()=>historyStep(past,future);$('redo').onclick=()=>historyStep(future,past);
$('reset').onclick=()=>{if(!drag&&!poly.length&&confirm('Restore the original OSM mask for this tile?')){let before=pix;pix=unpack(tile.m);edit(before,"reset")}};
function update(){
 let a=lc.createImageData(W,H),b=0,u=0,red=0,n=0,buf=new Uint32Array(a.data.buffer),alpha=Math.round(2.55*Number($('opacity').value))<<24;
 for(let i=0;i<N;i++){
 if(!support[i]){let k=((i%W+Math.floor(i/W))%14)<3?70:17;buf[i]=k|((k+7)<<8)|((k+11)<<16)|(213<<24);continue}
 n++;if(!pix[i])continue;
 if(pix[i]===1)b++;else if(pix[i]===2)u++;else red++;
 buf[i]=alpha|(pix[i]===1?0x99de15:pix[i]===3?0x5252ff:0xff83bc)
 }
 lc.putImageData(a,0,0);$('stats').textContent='Building '+(100*b/n).toFixed(1)+'% · Red '+red.toLocaleString()+' · Uncertain '+u.toLocaleString()+' · Editable '+(100*n/N).toFixed(1)+'%';
 $('undo').disabled=!past.length;$('redo').disabled=!future.length;draw()
}

function geom(){
 const w=stage.clientWidth,h=stage.clientHeight,s=Math.min(w/W,h/H)*zoom;
 dx=Math.max(-W*s/2,Math.min(W*s/2,dx));dy=Math.max(-H*s/2,Math.min(H*s/2,dy));
 return {w,h,s,x:(w-s*W)/2+dx,y:(h-s*H)/2+dy}
}
function draw(){
 if(!tile)return;
 syncUI();
 const {w,h,s,x,y}=geom(),r=window.devicePixelRatio||1;
 if(stage.width!==Math.round(w*r)||stage.height!==Math.round(h*r)){stage.width=Math.round(w*r);stage.height=Math.round(h*r)}
 ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
 if(img.complete&&img.naturalWidth)ctx.drawImage(img,x,y,W*s,H*s);
 if(!hidden&&!peek){ctx.drawImage(layer,x,y,W*s,H*s);if(tile.regions&&$('suggest').checked)drawSources(x,y,s);if($('suggest').checked&&hint?.naturalWidth)ctx.drawImage(hint,x,y,W*s,H*s)}
 if(drag?.move||pendingMove)showMove(pendingMove||drag,x,y,s);
 $('hide').textContent=hidden?'Show labels':'Hide labels';$('zoom').textContent=zoom.toFixed(1)+'×';
 $('finish').disabled=poly.length<3;
 ctx.strokeStyle=label===1?'#4dffad':label===2?'#bc83ff':'#ff5252';ctx.lineWidth=1.6;
 if(poly.length){
 ctx.beginPath();for(let p of poly)ctx.lineTo(x+p[0]*s,y+p[1]*s);if(cursor)ctx.lineTo(x+cursor[0]*s,y+cursor[1]*s);ctx.stroke();
 for(let p of poly){ctx.beginPath();ctx.arc(x+p[0]*s,y+p[1]*s,3,0,7);ctx.fillStyle=ctx.strokeStyle;ctx.fill()}
 }else if(cursor&&tool==='brush'&&!space){
 ctx.beginPath();ctx.arc(x+(Math.floor(cursor[0])+.5)*s,y+(Math.floor(cursor[1])+.5)*s,Number($('size').value)*s/2,0,7);ctx.stroke()
 }
}
new ResizeObserver(resizeView).observe(stage);
function zoomBy(k,x=stage.clientWidth/2,y=stage.clientHeight/2){
 let z=Math.max(1,Math.min(16,zoom*k));k=z/zoom;dx=dx*k+(x-stage.clientWidth/2)*(1-k);dy=dy*k+(y-stage.clientHeight/2)*(1-k);zoom=z;if(z===1)dx=dy=0;draw()
}
$('fit').onclick=()=>{sectionNo=0;zoomBy(0)};$('in').onclick=()=>zoomBy(1.5);$('out').onclick=()=>zoomBy(1/1.5);
stage.onwheel=e=>{e.preventDefault();if(!drag)zoomBy(Math.exp(-e.deltaY*.003),e.offsetX,e.offsetY)};
$('hide').onclick=()=>{hidden=!hidden;draw()};
function controls(){
 for(let b of $('labels').children)b.classList.toggle('on',+b.dataset.l===label);
 for(let b of $('tools').children)b.classList.toggle('on',b.dataset.t===tool);
 $('shift').classList.toggle('on',tool==='move');
 $('hint').textContent=tool==='move'?'Drag a connected green area.':tool==='poly'?'Click corners. Enter fills, Esc cancels.':tool==='pan'?'Drag to move. Select Brush to paint.':'Drag to paint. Scroll to zoom.';
 $('px').textContent=$('size').value+' px';$('pct').textContent=$('opacity').value+'%';stage.style.cursor=tool==='pan'||space?'grab':'crosshair';draw()
}
for(let b of $('labels').children)b.onclick=()=>{if(drag||poly.length)return msg('Finish or cancel the current edit.');label=+b.dataset.l;if(['pan','move','pick'].includes(tool))tool='brush';hidden=false;controls()};
for(let b of $('tools').querySelectorAll('[data-t]'))b.onclick=()=>{if(drag||poly.length)return msg('Finish or cancel the polygon first.');tool=b.dataset.t;controls()};
$('size').oninput=controls;$('opacity').oninput=()=>{controls();update()};controls();
function pointer(e){let {x,y,s}=geom();return [(e.offsetX-x)/s,(e.offsetY-y)/s]}
function paint(p,q){
 let d=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1]))||1,r=+$('size').value/2;
 for(let j=0;j<=d;j++){
 let x=Math.floor(p[0]+(q[0]-p[0])*j/d),y=Math.floor(p[1]+(q[1]-p[1])*j/d);
 for(let v=Math.max(0,Math.ceil(y-r));v<=Math.min(H-1,y+r);v++)for(let u=Math.max(0,Math.ceil(x-r));u<=Math.min(W-1,x+r);u++){
 let i=v*W+u;if(support[i]&&(v-y)**2+(u-x)**2<=r*r)mark(i)
 }}
 let x=Math.max(0,Math.floor(Math.min(p[0],q[0])-r-1)),y=Math.max(0,Math.floor(Math.min(p[1],q[1])-r-1)),w=Math.min(W,Math.ceil(Math.max(p[0],q[0])+r+1))-x,h=Math.min(H,Math.ceil(Math.max(p[1],q[1])+r+1))-y;
 if(w<=0||h<=0)return;
 let a=lc.getImageData(x,y,w,h),buf=new Uint32Array(a.data.buffer),alpha=Math.round(2.55*Number($('opacity').value))<<24;
 for(let j=0;j<h;j++)for(let k=0;k<w;k++){let i=(y+j)*W+x+k;if(support[i])buf[j*w+k]=pix[i]?alpha|(pix[i]===1?0x99de15:pix[i]===3?0x5252ff:0xff83bc):0}
 lc.putImageData(a,x,y);draw()
}
const contacts=new Map(),lens=$('lens');
let pinch=null,sectionNo=0,lastSize,viewTimer;
// Four-way connectivity avoids dragging roofs that only touch at a corner.
let pendingMove=null;
function startMove(p){
 const first=Math.floor(p[1])*W+Math.floor(p[0]);
 if(pix[first]!==1||!support[first])return msg('Drag from inside a painted green roof.');
 const seen=new Uint8Array(N),ids=new Int32Array(250004);
 let n=0,left=W,right=0,top=H,bottom=0;
 function visit(i){
  if(!seen[i]&&support[i]&&pix[i]===1){seen[i]=1;ids[n++]=i}
 }
 visit(first);
 for(let j=0;j<n;j++){
  if(n>250000)return msg('Large connected block. Correct its edges with Brush or Polygon.');
  const i=ids[j],x=i%W,y=Math.floor(i/W);
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  if(x)visit(i-1);if(x<W-1)visit(i+1);if(y)visit(i-W);if(y<H-1)visit(i+W)
 }
 const ghost=document.createElement('canvas'),gc=ghost.getContext('2d');
 ghost.width=right-left+1;ghost.height=bottom-top+1;
 const image=gc.createImageData(ghost.width,ghost.height),pixels=new Uint32Array(image.data.buffer);
 const base=lc.getImageData(left,top,ghost.width,ghost.height);
 for(const i of ids.subarray(0,n)){
  const j=(Math.floor(i/W)-top)*ghost.width+i%W-left;
  pixels[j]=0x9999de15;base.data[j*4+3]=0
 }
 gc.putImageData(image,0,0);lc.putImageData(base,left,top);
 drag={move:true,ids:ids.subarray(0,n),seen,ghost,left,top,right,bottom,p};
 previewMove(drag,p)
}
function previewMove(d,p){
 d.x=Math.round(p[0]-d.p[0]);d.y=Math.round(p[1]-d.p[1]);
 d.offset=d.y*W+d.x;
 d.blocked=d.left+d.x<0||d.right+d.x>=W||d.top+d.y<0||d.bottom+d.y>=H||
 d.ids.some(i=>{const j=i+d.offset;return !support[j]||(!d.seen[j]&&pix[j]!==0)});
 draw()
}
function showMove(d,x,y,s){
 const a=x+(d.left+d.x)*s,b=y+(d.top+d.y)*s,w=d.ghost.width*s,h=d.ghost.height*s;
 ctx.drawImage(d.ghost,a,b,w,h);
 ctx.save();ctx.lineWidth=2;ctx.strokeStyle=d.blocked?'#ff5252':'#fff';ctx.setLineDash([6,4]);
 ctx.strokeRect(a,b,w,h);ctx.restore()
}
function confirmMove(d,p){
 pendingMove=d;previewMove(d,p);
 if(d.blocked||!d.offset){
  pendingMove=null;update();
  return msg(d.blocked?'Move blocked. Keep clear of edges, locks and other labels.':'Drag the roof to a new position.')
 }
 $('shiftInfo').textContent=d.ids.length.toLocaleString()+' connected pixels · '+d.x+' across, '+d.y+' down';
 $('shiftDialog').showModal()
}
$('shiftDialog').oncancel=()=>{pendingMove=null;update()};
$('discardShift').onclick=()=>{pendingMove=null;$('shiftDialog').close();update()};
$('applyShift').onclick=()=>{
 const d=pendingMove;pendingMove=null;$('shiftDialog').close();
 const before=pix.slice();
 for(const i of d.ids)pix[i]=0;
 for(const i of d.ids)pix[i+d.offset]=1;
 edit(before,'move')
};
$('shift').onclick=()=>{
 if(poly.length||drag||busy)return msg('Finish your edit first.');
 tool=tool==='move'?'brush':'move';hidden=false;label=1;controls();
 msg(tool==='move'?'Hold and drag a green area. Check the entire selection.':'')
};

function cancelStroke(){
 const old=drag;drag=null;cursor=null;lens.hidden=true;
 if(old?.move)update();else if(old?.before){pix=old.before;update()}else draw()
}
function interrupt(){
 contacts.clear();pinch=null;cancelStroke();saveView()
}
function pair(){
 const [a,b]=contacts.values();
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
}
function local(e){
 const box=stage.getBoundingClientRect();
 return {x:e.clientX-box.left,y:e.clientY-box.top}
}
function magnify(e){
 if(e.pointerType==='mouse'||!$('magnify').checked||!drag||drag.pan)return;
 const {x,y}=local(e),r=stage.width/stage.clientWidth,c=lens.getContext('2d');
 lens.hidden=false;lens.style.left=Math.max(0,Math.min(stage.clientWidth-110,x-55))+'px';
 lens.style.top=(y>135?y-130:y+20)+'px';
 c.fillStyle='#091012';c.fillRect(0,0,220,220);
 c.drawImage(stage,(x-25)*r,(y-25)*r,50*r,50*r,0,0,220,220);
 c.fillStyle='white';c.fillRect(98,109,24,2);c.fillRect(109,98,2,24)
}
stage.onpointerdown=e=>{
 if(!tile||!img.naturalWidth||busy||e.button===2)return;
 e.preventDefault();document.activeElement.blur();msg('');
 stage.setPointerCapture(e.pointerId);contacts.set(e.pointerId,local(e));
 if(contacts.size>1){cancelStroke();pinch=pair();return}
 if(pinch)return;
 const p=pointer(e);cursor=p;
 if(space||tool==='pan'||e.button===1)drag={pan:true,x:e.clientX-dx,y:e.clientY-dy};
 else{
 if(hidden||peek||!+$('opacity').value)return msg('Show labels before editing.');
 if(p.some((v,i)=>v<0||v>=(i?H:W)))return;
 if(tool==='pick'){drag={pick:true};return}
 if(tool==='move')return startMove(p);
 if(tool==='poly')drag={vertex:true};
 else{drag={last:p,before:pix.slice()};paint(p,p)}
 magnify(e)
 }
};
stage.onpointermove=e=>{
 if(contacts.size&&!contacts.has(e.pointerId))return;
 if(contacts.has(e.pointerId))contacts.set(e.pointerId,local(e));
 if(pinch){
 if(contacts.size===2){
 const next=pair();dx+=next.x-pinch.x;dy+=next.y-pinch.y;
 zoomBy(next.d/pinch.d,next.x,next.y);pinch=next
 }return
 }
 cursor=pointer(e);if(!drag)return draw();
 if(!contacts.has(e.pointerId))return;
 if(drag.pick)return;
 if(drag.move)return previewMove(drag,cursor);
 if(drag.pan){dx=e.clientX-drag.x;dy=e.clientY-drag.y;draw()}
 else if(drag.vertex)draw();
 else{paint(drag.last,cursor);drag.last=cursor}
 magnify(e)
};
stage.onpointerleave=()=>{cursor=null;draw()};
stage.onpointercancel=stage.onlostpointercapture=e=>{if(contacts.has(e.pointerId))interrupt()};
stage.onpointerup=e=>{
 if(!contacts.delete(e.pointerId))return;
 lens.hidden=true;
 if(pinch){if(!contacts.size)pinch=null;return}
 const d=drag;drag=null;
 if(d?.pick)return pickBlock(pointer(e));
 if(d?.move)return confirmMove(d,pointer(e));
 if(d?.vertex){
 const p=pointer(e);cursor=null;
 if(p.some((v,i)=>v<0||v>=(i?H:W)))return draw();
 if(poly.length>=3&&Math.hypot(p[0]-poly[0][0],p[1]-poly[0][1])*geom().s<7)return finish();
 poly.push(p);draw()
 }else if(d?.before)edit(d.before)
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
window.addEventListener('pagehide',interrupt);
const phone=matchMedia('(max-width:950px), (max-height:590px)');
$('dismissZip').onclick=()=>$('delivery').hidden=true;
const viewKey='view1:'+cacheKey;
function saveView(){
 if(!tile||!lastSize)return;
 try{localStorage.setItem(viewKey,JSON.stringify({index,sectionNo,zoom,x:dx/lastSize.scale,y:dy/lastSize.scale,label,tool,size:$('size').value,opacity:$('opacity').value,hints:$('suggest').checked,lens:$('magnify').checked}))}catch{}
}
function restoreView(){
 let a;try{a=JSON.parse(localStorage.getItem(viewKey))}catch{}
 if(!a||!tiles[a.index])return;
 if(index!==a.index)select(a.index);
 zoom=a.zoom;sectionNo=a.sectionNo;label=a.label;tool=a.tool==='pick'&&!tile.blocks?'brush':a.tool;
 dx=a.x*geom().s;dy=a.y*geom().s;
 $('size').value=a.size;$('opacity').value=a.opacity;$('suggest').checked=a.hints;$('magnify').checked=a.lens;
 controls();update()
}
function resizeView(){
 if(!tile)return;
 if(drag)interrupt();
 if(lastSize&&lastSize.scale){let ratio=geom().s/lastSize.scale;dx*=ratio;dy*=ratio}
 draw()
}
function syncUI(){
 $('pick').classList.toggle('on',tool==='pick');
 $('accept').disabled=!target?.runs||hidden||peek||!$('suggest').checked||!!poly.length;
 $('shift').classList.toggle('on',tool==='move');
 lastSize={scale:geom().s};
 clearTimeout(viewTimer);viewTimer=setTimeout(saveView,200);
 for(const b of $('scan').children)b.classList.toggle('on',+b.textContent===sectionNo);
 $('corners').hidden=!poly.length;
 $('dock').classList.toggle('open',!!poly.length);
 $('guard').textContent=$('protect').checked?'Red locked':'Red open';
 $('guard').classList.toggle('safe',$('protect').checked);
 $('yellow').classList.toggle('lit',$('suggest').checked&&!!(tile.hint||tile.regions));
 $('yellow').disabled=!tile.hint&&!tile.regions;
}
for(let n=1;n<=6;n++){
 const b=document.createElement('button');b.textContent=n;
 b.setAttribute('aria-label','Inspect section '+n);
 b.onclick=()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:String(n)}));
 $('scan').append(b)
}
for(const id of ['guard','yellow']){
 const b=document.createElement('button');b.id=id;b.textContent='Hints';
 b.onclick=()=>id==='yellow'&&tile.regions?$('legend').click():$(id==='guard'?'protect':'suggest').click();$('scan').append(b)
}
$('protect').onchange=draw;
$('pop').onclick=()=>{if(!drag){poly.pop();draw()}};
$('cancel').onclick=()=>{if(!drag){poly=[];draw()}};
const homes=['labels','tools','undo','redo','corners'].map(id=>{
 const el=$(id),slot=document.createComment(id);el.before(slot);return {el,slot}
});
const left=document.querySelector('aside'),right=document.querySelector('aside:last-child');
function closePanels(){left.classList.remove('active');right.classList.remove('active')}
$('areas').onclick=()=>{closePanels();left.classList.add('active')};
$('more').onclick=()=>{closePanels();right.classList.add('active')};
document.querySelectorAll('.dismiss').forEach(b=>b.onclick=closePanels);
$('list').addEventListener('click',closePanels);
const helpSlot=document.createComment('guide');$('help').before(helpSlot);
function layout(){
 if(phone.matches)right.querySelector('.dismiss').after($('help'));else helpSlot.after($('help'));
 closePanels();
 for(const {el,slot} of homes)if(phone.matches)$('dock').append(el);else slot.after(el);
 const names=phone.matches?['Roof','Remove','Unsure']:['Fill roofs · B','Subtract · E','Uncertain · U'];
 [...$('labels').children].forEach((b,i)=>b.lastChild.textContent=names[i]);
 $('finish').textContent=phone.matches?'Fill':'Close shape';
 $('undo').textContent=phone.matches?'↶':'Undo';$('redo').textContent=phone.matches?'↷':'Redo'
}
phone.addEventListener('change',layout);layout();
function finish(){
 if(poly.length<3||drag||hidden||peek||!+$('opacity').value)return;
 let before=pix.slice(),path=new Path2D();
 for(let p of poly)path.lineTo(...p);path.closePath();
 let xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),right=Math.ceil(Math.max(...xs)),bottom=Math.ceil(Math.max(...ys)),left=Math.floor(Math.min(...xs));
 for(let y=Math.floor(Math.min(...ys));y<bottom;y++)for(let x=left;x<right;x++){let i=y*W+x;if(support[i]&&lc.isPointInPath(path,x+.5,y+.5,'evenodd'))mark(i)}
 poly=[];edit(before)
}
$('finish').onclick=finish;
document.onkeydown=e=>{
 if(!tile||busy||switcher.open||pendingMove||$('sources').open||$('guide').open||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)||drag)return;
 let k=e.key.toLowerCase();
 if(e.metaKey||e.ctrlKey){if(k==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}return}
 if(k===' '){e.preventDefault();space=true;controls()}
 if(/^[0-6]$/.test(k)&&!poly.length){sectionNo=+k;let j=+k-1;if(j<0)return zoomBy(0);
 let w=stage.clientWidth,h=stage.clientHeight;zoom=.96*Math.min(w*3/W,h*2/H)/Math.min(w/W,h/H);zoom=Math.max(1,zoom);let s=geom().s;
 dx=(1-j%3)*s*W/3;dy=(j<3?1:-1)*s*H/4;draw();msg('Section '+k+' of 6 · 0 fits the whole area');return}
 if(k==='y')$('suggest').click();if(k==='h'){peek=true;draw()}
 if(e.repeat)return;
 if(k==='escape'){poly=[];draw()}
 if(k==='backspace'&&poly.length){e.preventDefault();poly.pop();draw()}
 if(k==='enter'&&poly.length){e.preventDefault();finish()}
 if('beu'.includes(k)&&k.length===1)$('labels').children['beu'.indexOf(k)].click()
};
document.onkeyup=e=>{if(e.key.toLowerCase()==='h')peek=false;if(e.key===' ')space=false;controls()};
window.onblur=()=>{interrupt();space=peek=false;controls()};
window.onbeforeunload=e=>{saveView();if(!leaving&&((dirty&&!db)||writes||busy||pendingMove||poly.length||drag)){e.preventDefault();e.returnValue=''}};
$('help').onclick=()=>$('guide').showModal();$('close').onclick=()=>$('guide').close();
const enc=new TextEncoder(),dec=new TextDecoder();
function join(...chunks){let a=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0)),i=0;for(let c of chunks){a.set(c,i);i+=c.length}return a}
const le=n=>Uint8Array.of(n,n>>>8,n>>>16,n>>>24),sh=n=>le(n).slice(0,2),be=n=>le(n).reverse();
const table=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n});
function crc(a){let n=-1;for(let b of a)n=table[(n^b)&255]^(n>>>8);return (n^-1)>>>0}
function chunk(name,b){let a=join(enc.encode(name),b);return join(be(b.length),a,be(crc(a)))}
async function png(a){
 let raw=new Uint8Array((W+1)*H);for(let i=0;i<H;i++)raw.set(a.subarray(i*W,(i+1)*W),i*(W+1)+1);
 let stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));
 return join(Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',join(be(W),be(H),Uint8Array.of(8,0,0,0,0))),chunk('IDAT',new Uint8Array(await new Response(stream).arrayBuffer())),chunk('IEND',new Uint8Array()))
}
// Store-only ZIP. The first entry is a CRC-checked snapshot for restore.
function archive(entries){
 let local=[],central=[],pos=0;
 for(let [name,body] of entries){
 let path=enc.encode(name),common=join(sh(20),sh(0),sh(0),sh(0),sh(33),le(crc(body)),le(body.length),le(body.length),sh(path.length),sh(0));
 let head=join(le(0x04034b50),common,path);
 local.push(head,body);central.push(join(le(0x02014b50),sh(20),common,sh(0),sh(0),sh(0),le(0),le(pos),path));pos+=head.length+body.length
 }
 let cd=join(...central);return new Blob([...local,cd,join(le(0x06054b50),le(0),sh(entries.length),sh(entries.length),le(cd.length),le(pos),sh(0))],{type:'application/zip'})
}
async function snapshot(file){
 if(file.size>512000000)throw Error('Select the returned review ZIP, not the original app.');
 const v=new DataView(await file.slice(0,30).arrayBuffer()),end=new DataView(await file.slice(-22).arrayBuffer());
 if(v.getUint32(0,true)!==0x04034b50||v.getUint16(8,true)!==0||end.getUint32(0,true)!==0x06054b50)throw Error('Restore needs a review ZIP. Use Home to open an assignment.');
 let len=v.getUint16(26,true),start=30+len+v.getUint16(28,true);
 if(dec.decode(await file.slice(30,30+len).arrayBuffer())!=='Review.json')throw Error('Missing review record. Use the original Save ZIP download.');
 const b=new Uint8Array(await file.slice(start,start+v.getUint32(18,true)).arrayBuffer());
 if(crc(b)!==v.getUint32(14,true))throw Error('Damaged review record.');
 let a=JSON.parse(dec.decode(b));
 if(![3,4].includes(a.version)||a.dataset!==kit.dataset||!['A','B','C','All'].includes(a.key)||(!master&&a.key!==kit.key))throw Error('Different batch or dataset.');
 let batch=tiles.filter(t=>a.key==='All'||t.batch===a.key);
 if(Object.keys(a.states).length!==batch.length)throw Error('Missing tiles.');
 return batch.map(t=>[t.id,valid(a.states[t.id],t)])
}
function lock(v){busy=v;document.querySelector('main').inert=v;$('home').disabled=$('restore').disabled=$('save').disabled=v}
const switcher=$('switcher');
let leaving=false;
function switchPrompt(){
 if(busy||switcher.open||pendingMove||$('guide').open||$('sources').open)return;
 if(drag||poly.length){msg('Finish or cancel the current shape before switching.');return}
 closePanels();saveView();
 $('switchTitle').textContent='Close '+$('batch').textContent+'?';
 $('switchStatus').textContent=$('count').textContent+'. '+(db?'Completed edits stay on this browser. Keep a ZIP backup before changing devices.':'Local storage unavailable. Download a backup before leaving.');
 $('keepLocal').disabled=!db||!!writes;
 $('verified').hidden=true;
 $('saveOpen').disabled=false;
 switcher.showModal()
}
$('home').onclick=switchPrompt;
$('stay').onclick=()=>switcher.close();
switcher.oncancel=e=>{if(busy)e.preventDefault()};
$('saveOpen').onclick=async()=>{
 $('saveOpen').disabled=$('stay').disabled=$('keepLocal').disabled=true;
 $('switchStatus').textContent='Preparing your review ZIP…';
 const ok=await exportReview();
 $('saveOpen').disabled=$('stay').disabled=false;
 $('keepLocal').disabled=!db||!!writes;
 $('verified').hidden=!ok;
 $('switchStatus').textContent=ok?'Check Downloads for '+$('download').download+'. Continue once the file is saved.':$('message').textContent;
 if(ok){
  $('backupLink').href=$('download').href;
  $('backupLink').download=$('download').download;
  $('backupShare').hidden=$('share').hidden;
  $('backupShare').onclick=$('share').onclick
 }
};
function returnHome(){
 if(busy||writes)return;
 saveView();leaving=true;dirty=false;
 // Recreate the editor on the next open, releasing tile images and old listeners.
 if(history.state?.review)history.back();else location.reload()
}
$('continueOpen').onclick=returnHome;
$('keepLocal').onclick=()=>{if(db)returnHome()};
if(!history.state?.review)history.pushState({review:true},'');
window.addEventListener('popstate',()=>{
 if(leaving){location.reload();return}
 if(!history.state?.review)history.pushState({review:true},'');
 if(switcher.open&&!busy)switcher.close();else switchPrompt()
});

$('save').onclick=exportReview;
async function exportReview(){
 if(!tile||drag||poly.length)return msg('Finish the current edit before saving.');
 lock(true);
 try{
 let stamp=new Date().toISOString(),snap={version:4,key:kit.key,dataset:kit.dataset,created:stamp,states:Object.fromEntries(states)};
 let summary={},events=['tile,batch,actor,utc,action,from_status,to_status,added_px,removed_px,original_erased_px,new_uncertain_px'];
 let entries=[['Review.json',enc.encode(JSON.stringify(snap))]],log=['tile,batch,status,last_change_utc,building,background,uncertain,outside,added,removed,original_to_uncertain,red_px,note'];
 for(let t of tiles){
 msg('Preparing '+t.id+'…');
 let s=states.get(t.id);let b=0,g=0,u=0,add=0,rem=0,ignoredOriginal=0,red=0,redMask=new Uint8Array(N);
 let row=summary[t.batch]??={assigned:0,reviewed:0,flagged:0,pending:0,edited_tiles:0,unchanged_reviewed:0,reviewed_with_additions:0,reviewed_with_removals:0,added_px:0,removed_px:0,original_to_uncertain_px:0,uncertain_px:0,valid_px:0,actions:0,confirmed_red_px:0};
 row.assigned++;row[s.status==='done'?'reviewed':s.status==='flag'?'flagged':'pending']++;
 for(let e of s.events){events.push([t.id,t.batch,e.actor,new Date(e.utc).toISOString(),e.action,e.from,e.to,e.added,e.removed,e.originalErased,e.uncertain].join(','));row.actions++}
 if(s.events.some(e=>e.runs.length))row.edited_tiles++;
 if(!s.time){log.push([t.id,t.batch,s.status,'','','','','','','','','',''].join(','));continue}
 let a=decode(s.pixels,t),orig=unpack(t.m),sup=unpack(t.s),building=new Uint8Array(N),validMask=new Uint8Array(N),unknown=new Uint8Array(N);
  for(let i=0;i<N;i++){
 if(!sup[i])continue;
 if(a[i]===3){red++;redMask[i]=255}if(a[i]===2){unknown[i]=255;u++;ignoredOriginal+=orig[i];continue}
 if(s.status==='done')validMask[i]=255;
 if(a[i]===1){building[i]=255;b++;if(!orig[i])add++}else{g++;if(orig[i])rem++}
 }
 if(s.status==='done'){row.confirmed_red_px+=red;row.added_px+=add;row.removed_px+=rem;row.original_to_uncertain_px+=ignoredOriginal;row.uncertain_px+=u;row.valid_px+=b+g;row.reviewed_with_additions+=+(add>0);row.reviewed_with_removals+=+(rem>0);row.unchanged_reviewed+=+(add+rem+u===0)}
 for(let [folder,data] of [['ConfirmedBackground',redMask],['Masks',building],['Validity',validMask],['Uncertain',unknown]])entries.push([folder+'/'+t.id+'.png',await png(data)]);
 let note=s.note.replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""');
 log.push([t.id,t.batch,s.status,s.time,b,g,u,N-b-g-u,add,rem,ignoredOriginal,red,'"'+note+'"'].join(','));
 msg('Packaging '+t.id+'…')
 }
 const fields=Object.keys(Object.values(summary)[0]);
 let report=['batch,'+fields.join(','),...Object.entries(summary).map(([k,v])=>[k,...Object.values(v)].join(',')),['TOTAL',...fields.map(f=>Object.values(summary).reduce((a,v)=>a+v[f],0))].join(',')];
 entries.push(['Summary.csv',enc.encode(report.join('\r\n'))],['Events.csv',enc.encode(events.join('\r\n'))]);
 entries.push(['Review.csv',enc.encode(log.join('\r\n'))],['README.txt',enc.encode('HSR review v4. Review.json restores edits. Keep ZIP intact. Match by tile ID. Masks white = roof. ConfirmedBackground white = explicit red subtraction. State 3 = red. Use only Validity white. Validity white = reviewed and usable only. Unreviewed and flagged tiles have all-zero Validity. Uncertain white = explicitly ignored. Untouched pending tiles have no PNGs. Summary pixel totals are reviewed only. Events are actions, not unique buildings. All PNGs are 2352 x 1512 grayscale. Source masks © OpenStreetMap contributors https://www.openstreetmap.org/copyright (ODbL 1.0). User Google Earth Pro imagery omitted. No predictions or training.')]);
 const a=$('download'),file=new File([archive(entries)],'HSR_Review_v4_'+kit.key+'_'+stamp.replace(/[^0-9]/g,'')+'.zip',{type:'application/zip'});
 if(a.href)URL.revokeObjectURL(a.href);
 const url=URL.createObjectURL(file);
 $('delivery').hidden=false;
 $('share').hidden=!navigator.canShare?.({files:[file]});
 $('share').onclick=async()=>{try{await navigator.share({files:[file]})}catch{msg('Share cancelled. Use Download ZIP.')}};
 a.href=url;a.download='HSR_Review_v4_'+kit.key+'_'+stamp.replace(/[^0-9]/g,'')+'.zip';a.click();
 if(db&&!writes)dirty=false;msg('ZIP requested. Check Downloads before closing. '+$('count').textContent+'.');return true
 }catch(e){msg('Save failed. '+e.message+' Use current Chrome or Edge.')}finally{lock(false)}
};
$('restore').onclick=()=>{if(poly.length||drag)return msg('Finish the current edit first.');$('files').click()};
$('files').onchange=async()=>{
 let files=[...$('files').files];$('files').value='';if(!files.length)return;
 if(files.some(f=>/^(Blocks|Sources|Grouped|Hints)_[ABC]/i.test(f.name))){switchPrompt();return}
 lock(true);let first;
 try{
 let updates=new Map(),seen=new Set(),conflicts=0;
 for(let file of files)for(let [id,v] of await snapshot(file)){
 if(seen.has(id))throw Error('Overlapping batches. Choose only one return per batch.');seen.add(id);
 let old=states.get(id);
 if(!v.time||JSON.stringify(old)===JSON.stringify(v))continue;
 if(old.time)conflicts++;
 updates.set(id,v)
 }
 if(conflicts&&!confirm('Replace '+conflicts+' existing edits with the selected return? Cancel to keep all current work and save a backup.'))return;
 for(let [id,v] of updates)states.set(id,v);
 if(updates.size){dirty=true;$('delivery').hidden=true;first=tiles.findIndex(t=>updates.has(t.id));cache(updates.keys())}
 msg('Imported '+updates.size+' changed tiles. Unchanged tiles were preserved.')
 }catch(e){msg('No import. '+e.message)}finally{lock(false);if(first>=0){$('filter').value='all';select(first)}}
};
init();
}
