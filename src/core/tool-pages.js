import {readFile} from 'node:fs/promises'
import {agents} from './registry.js'
const root=new URL('../../',import.meta.url)
const items=new Map(agents.map(a=>[a.id,a]))
const allowed=new Map([
 ['style.css','text/css; charset=utf-8'],['site.js','text/javascript; charset=utf-8'],['fields.js','text/javascript; charset=utf-8'],
 ['example.json','application/json; charset=utf-8'],
 ...['core/input','core/registry',...agents.map(a=>'agents/'+a.id)].map(p=>['src/'+p+'.js','text/javascript; charset=utf-8'])
])
const escape=x=>x.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const read=(file)=>readFile(new URL(file,root),'utf8')
export async function localToolPage(path){
 const match=path.match(/^\/tools\/([a-z]+)\/(.*)$/)
 if(!match)return null
 const [,id,relative]=match
 const a=items.get(id)
 if(!a)return null
 if(!relative){
  const args={TITLE:a.name,CATEGORY:a.category.toUpperCase(),ID:a.id,DESCRIPTION:a.description,ICON:a.icon}
  const html=(await read('static/page.html')).replace(/\{\{([A-Z]+)\}\}/g,(_,k)=>escape(args[k])).replace('href="./"','href="/"').replace('PRIVATE WORKSPACE','LOCAL WORKSPACE')
  return {type:'text/html; charset=utf-8',body:html,page:true}
 }
 const type=allowed.get(relative)
 if(!type)return null
 if(relative==='style.css')return {type,body:(await read('public/style.css'))+'\n'+await read('static/site.css')}
 if(relative==='example.json')return {type,body:JSON.parse(await read('examples/fixtures.json'))[id]}
 return {type,body:await read(relative.startsWith('src/')?relative:'static/'+relative)}
}
