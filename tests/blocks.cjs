const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const file of process.argv.slice(2)){
 const desktop=file.includes('Blocks_B');
 const p=await browser.newPage(desktop?{}:{viewport:{width:375,height:812},isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e)});
 p.setDefaultTimeout(6000);
 await p.goto(process.env.URL||'http://127.0.0.1:5582/');
 await p.setInputFiles('#assignment',file);
 await p.waitForFunction(()=>document.querySelector('#stats').textContent);
 const tap=id=>p.click('#'+id);
 assert.equal(await p.innerText('#shift'),'Drag');
 if(file.includes('Blocks_A')){
  await tap('pick');
  const b=await p.locator('#stage').boundingBox(),s=Math.min(b.width/2352,b.height/1512);
  await p.touchscreen.tap(b.x+b.width/2+(102-1176)*s,b.y+b.height/2+(106-756)*s);
  assert.match(await p.innerText('#position'),/^1 \//);
 }else await tap('nextHint');
 await tap('accept');
 assert.match(await p.innerText('#message'),/Added/);
 await tap('undo');await tap('redo');
 const dl=p.waitForEvent('download');await tap('save');
 await(await dl).saveAs('/tmp/'+require('path').basename(file)+'.return');
 console.log(await p.innerText('#name'),'OK');assert.deepEqual(errors,[]);
 await p.context().close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
