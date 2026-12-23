const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 p.setDefaultTimeout(10000);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e);console.error(e)});
 p.on('dialog',d=>d.accept());
 const url=process.env.URL||'http://127.0.0.1:5578/';
 await p.goto(url);await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await p.setInputFiles('#assignment',process.argv[2]);
 await p.waitForSelector('#welcome',{state:'detached'});
 await p.waitForFunction(()=>document.querySelector('#stats').textContent);
 await p.waitForTimeout(500);
 const stage=p.locator('#stage'),stats=()=>p.innerText('#stats'),tap=id=>p.tap(id);
 let box=await stage.boundingBox();console.log(box,await stats());
 assert(box.height>220);
 const x=box.x+box.width/2,y=box.y+box.height/2;
 await tap('[data-t=brush]');await tap('[data-l="3"]');
 const before=await stats();
 const session=await p.context().newCDPSession(p);
 const touch=(type,...xs)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y,id}))});
 await touch('touchStart',x);await touch('touchStart',x,x+30);await touch('touchMove',x-30,x+50);await touch('touchEnd');
 assert.equal(await stats(),before);console.log('Pinch',await p.innerText('#zoom'));
 await tap('#fit');await stage.tap();const after=await stats();console.log(after);assert.notEqual(after,before);
 await tap('#undo');assert.equal(await stats(),before);await tap('#redo');assert.equal(await stats(),after);
 await tap('[data-l="1"]');await stage.tap();assert.equal(await stats(),after);
 await tap('[data-t=poly]');await stage.tap();await tap('#cancel');
 await tap('#scan button:nth-child(3)');
 await p.waitForTimeout(400);await p.context().setOffline(true);await p.reload();
 await tap('#resume');await p.waitForFunction(()=>document.querySelector('#stats').textContent);
 assert.equal(await stats(),after);assert.equal(await p.innerText('#scan .on'),'3');
 await p.setViewportSize({width:844,height:390});await p.waitForTimeout(250);
 console.log('Offline landscape',await stage.boundingBox());
 await tap('#fit');await tap('#done');
 const exportFile=async()=>{
 const dl=p.waitForEvent('download');await p.click('#save');
 const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'roof-check-')),'review.zip');
 await(await dl).saveAs(file);console.log(file);return file
 };
 const f=await exportFile();
 await p.context().setOffline(false);
 const q=await browser.newPage();q.on('pageerror',e=>{errors.push(e);console.error(e)});
 await q.goto(url);await q.setInputFiles('#assignment',process.argv.slice(2));await q.waitForSelector('#welcome',{state:'detached'});
 await q.waitForFunction(()=>document.querySelector('#stats').textContent);
 await q.setInputFiles('#files',f);await q.waitForFunction(()=>document.querySelector('#message').textContent.includes('Imported 1'));
 assert.equal(await q.innerText('#stats'),after);console.log(await q.innerText('#count'));
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
