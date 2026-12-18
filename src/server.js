import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {agents,run} from './core/registry.js'
import {InputError,obj} from './core/input.js'
import {explain} from './core/ollama.js'
import {localToolPage} from './core/tool-pages.js'
const base=new URL('../',import.meta.url)
const fixtures=JSON.parse(await readFile(new URL('examples/fixtures.json',base),'utf8'))
const headers={'content-security-policy':"default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",'x-content-type-options':'nosniff','referrer-policy':'no-referrer','cache-control':'no-store'}
const out=(res,status,body,type='application/json; charset=utf-8',extra={})=>{res.writeHead(status,{...headers,...extra,'content-type':type});res.end(type.startsWith('application/json')?JSON.stringify(body):body)}
async function json(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))throw new InputError('Use application/json.')
 let size=0;const chunks=[]
 for await(const buf of req.iterator({destroyOnReturn:false})){
  size+=buf.length
  if(size<=1024*1024)chunks.push(buf);else break
 }
 if(size>1024*1024){req.resume();throw new InputError('JSON request exceeds 1 MiB.')}
 try{return obj(JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch{throw new InputError('Invalid JSON object.')}
}
export function makeServer({model=process.env.ATLAS_OLLAMA_MODEL,explainWith=explain}={}){
 return createServer({requestTimeout:35000},async(req,res)=>{
  const host=req.headers.host||''
  if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host))return out(res,403,{error:'Atlas accepts loopback hostnames only.'})
  if(req.headers.origin&&req.headers.origin!=='http://'+host)return out(res,403,{error:'Cross-origin requests are not accepted.'})
  const path=(req.url||'').split('?')[0]
  try{
   if(req.method==='GET'&&path==='/'){res.writeHead(302,{...headers,location:'/tools/'+agents[0].id+'/'});return res.end()}
   if(req.method==='GET'&&path.startsWith('/tools/')){
    const tool=await localToolPage(path)
    if(tool){const policy=path==='/tools/sources/'?' https://api.crossref.org':path==='/tools/readiness/'?' https://api.github.com':''
     return out(res,200,tool.body,tool.type,tool.page?{'content-security-policy':headers['content-security-policy'].replace("connect-src 'self'","connect-src 'self'"+policy)}:{})}
   }
   if(req.method==='GET'&&path==='/api/health')return out(res,200,{status:'ok'})
   if(req.method==='GET'&&path==='/api/workflows')return out(res,200,{agents,localModel:Boolean(model)})
   if(req.method==='GET'&&path.startsWith('/api/examples/')){
    const id=path.slice('/api/examples/'.length)
    if(Object.hasOwn(fixtures,id))return out(res,200,fixtures[id])
   }
   if(req.method==='POST'&&path.startsWith('/api/run/')){
    const id=path.slice('/api/run/'.length)
    const body=await json(req)
    if(body.explain!==undefined&&typeof body.explain!=='boolean')throw new InputError('explain must be true or false.')
    const report=run(id,body.input)
    if(body.explain){
     try{report.explanation=await explainWith(id,report,{model})}
     catch{report.explanationError=model?'Local model unavailable. The structured report is still usable.':'Local model is not configured.'}
    }
    return out(res,200,report)
   }
   return out(res,404,{error:'Route not found.'})
  }catch(e){return out(res,e instanceof InputError?400:500,{error:e instanceof InputError?e.message:'The request could not be completed.'})}
 })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const port=Number(process.env.PORT||3093)
 if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('PORT must be an integer from 1024 to 65535.')
 makeServer().listen(port,'127.0.0.1',()=>console.log('Atlas: http://127.0.0.1:'+port))
}
