import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {makeServer} from '../src/server.js'
import {run,agents} from '../src/core/registry.js'
const id=agents[0].id
const sample=JSON.parse(await readFile(new URL('../examples/input.json',import.meta.url),'utf8'))
const expected=JSON.parse(await readFile(new URL('../examples/report.json',import.meta.url),'utf8'))
let server,url
before(async()=>{server=makeServer({model:''}).listen(0,'127.0.0.1');await once(server,'listening');url='http://127.0.0.1:'+server.address().port})
after(()=>new Promise(resolve=>server.close(resolve)))
const post=(body,headers={})=>fetch(url+'/api/run/'+id,{method:'POST',headers:{'content-type':'application/json',...headers},body:typeof body==='string'?body:JSON.stringify(body)})
test('one workflow is exposed and the downloaded sample generates its documented report',()=>{
 assert.equal(agents.length,1)
 assert.deepEqual(run(id,sample),expected)
 assert.throws(()=>run('__proto__',{}),/Unknown workflow/)
 assert.throws(()=>run(id,[]))
})
test('CLI reads a local input and produces report JSON',()=>{
 const stdout=execFileSync(process.execPath,['src/cli.js','examples/input.json'],{encoding:'utf8'})
 assert.deepEqual(JSON.parse(stdout),expected)
})
test('the home route redirects to the dedicated browser workbench and all module assets are served',async()=>{
 const root=await fetch(url+'/',{redirect:'manual'});assert.equal(root.status,302)
 assert.equal(root.headers.get('location'),'/tools/'+id+'/')
 const page=await fetch(url+root.headers.get('location'));assert.equal(page.status,200)
 const html=await page.text()
 assert.ok(html.includes('data-tool="'+id+'"'))
 assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/)
 for(const file of ['site.js','fields.js','style.css','src/core/registry.js','src/core/input.js','src/agents/'+id+'.js']){
  const res=await fetch(url+'/tools/'+id+'/'+file);assert.equal(res.status,200,file);await res.text()
 }
 assert.equal((await fetch(url+'/tools/'+id+'/src/server.js')).status,404)
 assert.deepEqual(await (await fetch(url+'/tools/'+id+'/example.json')).json(),sample)
})
test('API matches the sample report and gracefully handles disabled Ollama',async()=>{
 const r=await post({input:sample});assert.equal(r.status,200);assert.deepEqual(await r.json(),expected)
 const explained=await post({input:sample,explain:true});assert.equal(explained.status,200)
 const result=await explained.json();assert.match(result.explanationError,/not configured/)
})
test('reject malformed JSON, wrong content type, cross-origin requests and invalid explanation mode',async()=>{
 assert.equal((await post('{')).status,400)
 assert.equal((await post('{}',{'content-type':'text/plain'})).status,400)
 assert.equal((await post({input:sample},{origin:'http://example.test'})).status,403)
 assert.equal((await post({input:sample,explain:'yes'})).status,400)
})
test('reject oversized requests and unregistered example aliases',async()=>{
 const r=await post({input:{oversized:'x'.repeat(1024*1024)}})
 assert.equal(r.status,400);assert.match((await r.json()).error,/1 MiB/)
 assert.equal((await fetch(url+'/api/examples/__proto__')).status,404)
})
