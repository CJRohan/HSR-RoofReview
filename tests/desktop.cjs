const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage(),errors=[];
 p.on('pageerror',e=>{errors.push(e);console.error(e)});
 p.on('dialog',d=>d.accept());
 p.setDefaultTimeout(8000);
 await p.goto(process.env.URL||'http://127.0.0.1:5578/');
 await p.setInputFiles('#assignment',process.argv[2]);
 await p.waitForFunction(()=>document.querySelector('#stats').textContent);
 const b=await p.locator('#stage').boundingBox(),s=Math.min(b.width/2352,b.height/1512);
 const click=(x,y)=>p.mouse.click(b.x+b.width/2+(x-1176)*s,b.y+b.height/2+(y-756)*s);
 const stats=()=>p.innerText('#stats'),key=k=>p.keyboard.press(k);
 const poly=async()=>{
 for(const [x,y] of [[150,200],[1600,200],[1600,1200],[150,1200]])await click(x,y);
 await key('Enter')
 };
 await p.click('[data-t=brush]');await key('e');await click(120,800);
 assert.match(await stats(),/Red 0 /);
 await click(800,800);assert.match(await stats(),/Red 149 /);
 await key('b');await p.click('[data-t=poly]');await poly();
 assert.match(await stats(),/Red 149 /);
 await p.click('#protect');await poly();assert.match(await stats(),/Red 0 /);
 await p.click('#reset');await key('u');await poly();
 await p.click('#done');await p.click('#flag');
 const download=p.waitForEvent('download');await p.click('#save');
 await(await download).saveAs(process.argv[3]);
 assert.deepEqual(errors,[]);console.log('Desktop OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
