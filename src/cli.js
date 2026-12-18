import {readFile} from 'node:fs/promises'
import {run,agents} from './core/registry.js'
const [cmd,arg,...extra]=process.argv.slice(2)
try{
 if(!cmd||cmd==='--help'){console.log('Usage: npm run cli -- INPUT.json')}
 else{if(arg||extra.length)throw Error('Provide one input JSON file.');console.log(JSON.stringify(run(agents[0].id,JSON.parse(await readFile(cmd,'utf8'))),null,2))}
}catch(error){console.error(error.message);process.exitCode=1}
