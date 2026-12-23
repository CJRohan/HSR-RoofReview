const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const desktop=process.env.DESKTOP;
 const p=await b.newPage(desktop?{viewport:{width:1420,height:900}}:{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 p.setDefaultTimeout(4500);
 const errors=[];p.on('pageerror',e=>{errors.push(e);console.error(e)});
 await p.goto('http://127.0.0.1:5578/');
 await p.setInputFiles('#assignment',process.argv[2]);
 await p.waitForFunction(()=>document.querySelector('#stats').textContent);
 const stage=p.locator('#stage'),press=selector=>desktop?p.click(selector):p.tap(selector),tap=id=>press('#'+id),point=(x,y)=>desktop?p.mouse.click(x,y):p.touchscreen.tap(x,y);
 const box=await stage.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 const cd=await p.context().newCDPSession(p);
 async function drag(a,z){
 if(desktop){await p.mouse.move(x+a,y);await p.mouse.down();await p.mouse.move(x+z,y,{steps:5});await p.mouse.up();return}
 for(const [type,pos] of [['touchStart',a],['touchMove',z],['touchEnd',null]])
 await cd.send('Input.dispatchTouchEvent',{type,touchPoints:pos===null?[]:[{x:x+pos,y}]})
 }
 await press('[data-t=brush]');await point(x,y);
 await press('[data-l="3"]');await point(x+60,y);
 await tap('shift');
 for(const z of [-box.width*.44,60]){
 await drag(0,z);console.log(z,await p.innerText('#message'),await p.innerText('#stats'),await p.locator('#shiftInfo').textContent());await p.waitForFunction(()=>document.querySelector('#message').textContent.includes('blocked'))
 }
 await drag(0,30);await tap('discardShift');
 await drag(0,30);await tap('applyShift');await tap('undo');await tap('redo');
 await drag(30,0);await tap('applyShift');
 const download=p.waitForEvent('download');await tap('save');await(await download).saveAs(process.argv[3]);
 assert.deepEqual(errors,[]);console.log('Move OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
