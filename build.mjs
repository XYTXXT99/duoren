import { readFileSync as read,writeFileSync as write } from 'node:fs'
import {build} from 'esbuild'
const code=(await build({entryPoints:['game.js'],bundle:true,write:false,format:'iife',minify:true,legalComments:'none',target:'es2020',charset:'utf8'})).outputFiles[0].text
const styles=read('game.css','utf8').replace('/*font*/',()=>read('brush.woff2','base64'))
const licenses=read('NOTICES.txt','utf8').replaceAll('*/','* /')
const out=read('shell.html','utf8').replace('/*style*/',()=>styles).replace('/*bundle*/',()=>('/*!\n'+licenses+'\n*/\n'+code).replace(/<\/script/gi,'<\\/script'))
write('index.html',out)
console.log('Duoren HTML:',Buffer.byteLength(out),'bytes')
