const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const mobile of [false,true]){
 const p=await b.newPage(mobile?{viewport:{width:360,height:800},isMobile:true,hasTouch:true}:{});
 p.setDefaultTimeout(6000);p.on('dialog',d=>d.accept());
 const errors=[];p.on('pageerror',e=>{errors.push(e);console.error(e)});
 const click=id=>p.click('#'+id),ready=()=>p.waitForFunction(()=>document.querySelector('#stats').textContent);
 await p.goto(process.env.URL||'http://127.0.0.1:5582/');
 await p.setInputFiles('#assignment',process.argv[2]);await ready();
 await p.click('[data-t=brush]');await p.click('[data-l="3"]');await click('stage');
 await p.waitForFunction(()=>document.querySelector('#cache').textContent==='Saved here');
 const stats=await p.innerText('#stats');assert.match(stats,/Red 149/);
 await click('home');await click('stay');assert.equal(await p.innerText('#stats'),stats);
 await p.reload();await click('resume');await ready();assert.equal(await p.innerText('#stats'),stats);
 await p.goBack();await p.waitForSelector('#switcher[open]');await click('stay');
 await click('home');
 const dl=p.waitForEvent('download');await click('saveOpen');assert.equal(await(await dl).failure(),null);
 await click('continueOpen');await p.waitForSelector('#welcome');
 await p.setInputFiles('#assignment',process.argv[3]);await ready();
 assert.match(await p.innerText('#batch'),/B/);
 await click('home');await click('keepLocal');await p.waitForSelector('#welcome');
 await p.setInputFiles('#assignment',process.argv[2]);await ready();assert.equal(await p.innerText('#stats'),stats);
 await p.evaluate(()=>{URL.createObjectURL=()=>{throw Error('Simulated export failure')}});
 await click('home');await click('saveOpen');await p.waitForFunction(()=>document.querySelector('#switchStatus').textContent.includes('Save failed'));
 assert(await p.isHidden('#continueOpen'));await click('stay');
 assert.equal(await p.innerText('#stats'),stats);
 await p.evaluate(()=>{IDBDatabase.prototype.transaction=()=>{throw Error('Simulated storage failure')}});
 await click('flag');await click('home');
 assert(await p.isDisabled('#keepLocal'));await click('stay');
 assert.deepEqual(errors,[]);console.log(mobile?'mobile':'desktop','navigation OK');
 await p.context().close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
