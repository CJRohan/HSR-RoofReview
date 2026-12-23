const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const file of process.argv.slice(2)){
 const p=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e));
 p.setDefaultTimeout(6000);
 await p.goto(process.env.URL||'http://127.0.0.1:5578/');
 await p.setInputFiles('#assignment',file);
 await p.waitForFunction(()=>document.querySelector('#stats').textContent);
 const tap=id=>p.tap('#'+id),read=id=>p.innerText('#'+id);
 const stats=await read('stats'),status=await read('count');
 const amber=Number(await read('count-check')),cyan=Number(await read('count-new'));
 assert(amber&&cyan);
 await tap('nextHint');assert.equal(await read('position'),'1 / '+(amber+cyan));
 await tap('backHint');assert.equal(await read('position'),(amber+cyan)+' / '+(amber+cyan));
 await tap('yellow');await tap('src-check');await tap('closeLayers');await tap('nextHint');
 assert.equal(await read('position'),'1 / '+cyan);
 await tap('legend');await tap('toggleAll');await tap('fit');
 await p.waitForTimeout(350);
 const original=await p.locator('#stage').screenshot();
 await tap('legend');await tap('toggleAll');await p.waitForTimeout(300);
 assert(!original.equals(await p.locator('#stage').screenshot()));
 assert.equal(await read('stats'),stats);assert.equal(await read('count'),status);
 assert(await p.isDisabled('#undo'));assert.deepEqual(errors,[]);
 console.log(await read('name'),amber,cyan,'OK');
 await p.context().close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
