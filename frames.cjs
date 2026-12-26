// Requires Playwright, Chromium and a WebGL 2 capable renderer for the offline bake.
const {chromium}=require('playwright'),{build}=require('esbuild'),fs=require('node:fs');
(async()=>{
const source=(await build({entryPoints:['frames.js'],bundle:true,write:false})).outputFiles[0].text
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.log(e))
 await page.setContent('<!doctype html><title>Duoren</title>')
 await page.addScriptTag({content:source})
 for(const i of [0,1,2,3,4]){
  const img=await page.evaluate(k=>k===4?window.models():window.background(k),i)
  const name=i===4?'units.webp':'court'+i+'.webp'
  fs.writeFileSync(name,Buffer.from(img,'base64'));console.log(name,img.length)
 }
}finally{await browser.close()}
})()
