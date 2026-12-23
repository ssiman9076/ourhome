import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
const images=Object.fromEntries(['home','start','food','bed','play','photo'].map(k=>['/'+k,readFileSync('assets/'+k+'.webp').toString('base64')]))
const scripts={'/three.js':read('three.min.js'),'/live.js':read('live.js')}
const encode=o=>'{'+Object.entries(o).map(([k,v])=>JSON.stringify(k)+': '+JSON.stringify(v)).join(', ')+'}'
writeFileSync('worker/index.js',read('server.js')+'\nconst html='+JSON.stringify(read('index.html'))+'\nconst scripts='+encode(scripts)+'\nconst images='+encode(images))
