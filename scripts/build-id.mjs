import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const digest=b=>createHash('sha256').update(b).digest('hex')
const files=Object.fromEntries(readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>f.parentPath+'/'+f.name).sort().map(f=>[f,digest(readFileSync(f))]))
writeFileSync('deployments/build.json',JSON.stringify({node:process.version,sha256:digest(JSON.stringify(files)),files},null,2)+'\n')
