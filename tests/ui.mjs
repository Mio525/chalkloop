import { chromium } from 'playwright'
import {pathToFileURL} from 'node:url'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
const server=await preview({preview:{port:4189,host:'127.0.0.1',strictPort:true}})
const browser=await chromium.launch({channel:process.env.CHROME||'chrome'})
const out=process.env.EVIDENCE||'test-results'
mkdirSync(out,{recursive:true})
const errors=[]
async function page(width,height,url=pathToFileURL('dist/Chalkloop.html').href){
 const p=await browser.newPage({viewport:{width,height}})
 p.setDefaultTimeout(4500)
 p.on('requestfailed',r=>console.log('failed',r.url(),r.failure()));p.on('pageerror',e=>{console.log(e);errors.push(e)})
 p.on('console',m=>{if(['warning','error'].includes(m.type())){errors.push(m.text());console.log(m.text())}})
 if(url.startsWith('file:'))await p.context().setOffline(true)
 await p.goto(url)
 await p.getByText('Ready offline',{exact:true}).waitFor()
 await p.evaluate(()=>document.fonts.ready)
 assert.match(await p.title(),/Chalkloop/)
 assert.ok(await p.getByRole('heading',{level:1}).isVisible())
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
 return p
}
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click()
try{
 const source=await page(1488,1058)
 await source.screenshot({path:out+'/desktop.png'})
 await click(source,'Share lesson')
 await source.pdf({path:out+'/codes.pdf',format:'A4'})
 const frames=[]
 for(let i=0;i<3;i++){
 const src=await source.locator('.qr').getAttribute('src')
 const buffer=Buffer.from(src.split(',')[1],'base64')
 frames.push({name:i+'.png',mimeType:'image/png',buffer})
 writeFileSync(out+'/code-'+i+'.png',buffer)
 await click(source,'Next code')
 }
 await click(source,'Close')
 const p=await page(390,844,'http://127.0.0.1:4189/')
 await p.context().setOffline(true)
 await p.reload()
 await p.getByText('Ready offline',{exact:true}).waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await p.screenshot({path:out+'/mobile.png',fullPage:true})
 await click(p,'Scan')
 await p.locator('#files').setInputFiles([frames[2]])
 await p.getByText('1 of 2 collected').waitFor()
 await p.locator('#files').setInputFiles([frames[0]])
 await click(p,'Next step')
 await click(p,'Next step')
 await p.getByPlaceholder('Your answer').fill('5')
 await click(p,'Check answer')
 await p.getByText(/Correct!/).waitFor()
 await p.waitForTimeout(1950)
 await p.screenshot({path:out+'/answer.png',fullPage:true})
 await click(p,'New lesson')
 await p.getByLabel('Lesson title').fill('Трикутник')
 await click(p,'Create lesson')
 let box=await p.locator('.canvas').boundingBox()
 await p.mouse.move(box.x+15,box.y+15);await p.mouse.down();await p.mouse.move(box.x+98,box.y+85,{steps:15});await p.mouse.up()
 assert.equal(await p.locator('polyline').count(),1)
 await click(p,'Undo');assert.equal(await p.locator('polyline').count(),0)
 await click(p,'Redo')
 await click(p,'Text');await p.locator('.canvas').click()
 await p.getByLabel('Board text').fill('Сторона a');await click(p,'Save')
 await click(p,'Add step');await p.getByLabel('Step name').fill('Find x');await click(p,'Save')
 await click(p,'Add question')
 await p.getByLabel('Question',{exact:true}).fill('2 + 2?');await p.getByLabel('Correct answer').fill('4');await click(p,'Save')
 await p.reload();await p.getByText('Трикутник',{exact:true}).waitFor()
 await click(p,'Watch');await click(p,'Next step')
 await p.getByPlaceholder('Your answer').fill('3');await click(p,'Check answer')
 await p.getByText(/Compare your answer/).waitFor()
 await click(p,'Try again');await p.getByPlaceholder('Your answer').waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS standalone, desktop, mobile, offline reload, image recovery 3 + 1, quiz, authoring, undo/redo, persistence and retry')
}finally{await browser.close();server.httpServer.close()}


