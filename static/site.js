import {run} from './src/core/registry.js'
import {fields,decode,encode} from './fields.js'
const id=document.body.dataset.tool
const elem=(k,t,c)=>{const e=document.createElement(k);if(t!==undefined)e.textContent=t;if(c)e.className=c;return e}
const by=x=>document.getElementById(x),controls=new Map(),status=by('run-status'),output=by('report'),advanced=by('payload')
let result=null,example,lastInput=null
function message(text,error=false){status.textContent=text;status.classList.toggle('error',error)}
function apply(value){
 for(const spec of fields[id])controls.get(spec.key).value=encode(spec,value[spec.key]??(spec.type==='select'?'mixed':undefined))
 advanced.value=JSON.stringify(value,null,2)
}
for(const spec of fields[id]){
 const wrap=elem('div',undefined,'field'),label=elem('label',spec.label)
 const input=elem(spec.type==='select'?'select':spec.type==='number'||spec.max&&spec.max<500?'input':'textarea')
 input.id='input-'+spec.key;label.htmlFor=input.id
 if(spec.type==='select'){for(const [key,value] of Object.entries(spec.options)){const opt=elem('option',value);opt.value=key;input.append(opt)}}
 else if(spec.type==='number'){input.type='number';input.min=String(spec.min??0);input.max=String(spec.max??120);input.step='1'}
 else{input.maxLength=spec.max||90000;if(input.tagName==='TEXTAREA')input.rows=spec.type==='rows'?6:4}
 wrap.append(label,input);by('fields').append(wrap);controls.set(spec.key,input)
}
function link(label,href){const a=elem('a',label,'secondary');a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function files(label,accept,onChange){
 const node=elem('label',label,'file-label'),input=elem('input');input.type='file';input.accept=accept
 node.append(input);input.addEventListener('change',async()=>{try{await onChange(input.files)}catch(e){message(e.message,true)}finally{input.value=''}});return {node,input}
}
function resultCard(report){
 output.replaceChildren(elem('h3',report.headline))
 const metrics=elem('div',undefined,'metrics')
 Object.entries(report.metrics).forEach(([k,v])=>metrics.append(elem('span',k+' · '+v)));output.append(metrics)
 for(const f of report.findings){
  const row=elem('div',undefined,'row');row.append(elem('strong',f.title),elem('small',f.status))
  const n=elem('div',undefined,'finding');n.append(row,elem('p',f.detail));output.append(n)
 }
 if(report.comparison&&lastInput){
  output.append(elem('h3','Before and after'))
  const compare=elem('div',undefined,'comparison-grid')
  const panels=[['Original draft',lastInput.draft,report.comparison.before],['Suggested revision',report.revision,report.comparison.after]]
  for(const [label,text,stats] of panels){
   const pane=elem('section',undefined,'comparison-panel')
   pane.append(elem('h4',label),elem('small',stats.words+' words · '+stats.sentences+' sentences · '+stats.longSentences+' over '+report.comparison.sentenceLimit+' words'),elem('p',text,'explanation'))
   compare.append(pane)
  }
  output.append(compare)
  if(report.comparison.sample)output.append(elem('p','Voice sample: '+report.comparison.sample.words+' words, '+report.comparison.sample.wordsPerSentence+' words per sentence.','note'))
 }
 if(report.related?.length)output.append(elem('h3','Related supplied sources'),elem('p',report.related.map(x=>x.title+' ('+x.hits+' terms)').join(' · ')))
 output.append(elem('p',report.note,'note'))
}
function clearReport(){result=null;lastInput=null;output.replaceChildren();by('export').disabled=true}
by('example').onclick=()=>{if(!example)return;apply(example);clearReport();message('Sample loaded.')}
by('apply-json').onclick=()=>{try{const data=JSON.parse(advanced.value);if(!data||Array.isArray(data)||typeof data!=='object')throw Error('Expected a JSON object.');apply(data);clearReport();message('JSON applied to form.')}catch(e){message(e.message,true)}}
by('run').onclick=()=>{
 try{clearReport();const input=Object.fromEntries(fields[id].map(s=>[s.key,decode(s,controls.get(s.key).value)]))
  result=run(id,input);lastInput=input;advanced.value=JSON.stringify(input,null,2);resultCard(result);by('export').disabled=false;message('Report ready.')
 }catch(e){message(e.message,true)}
}
by('export').onclick=()=>{
 if(!result)return;const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}))
 const a=elem('a');a.href=url;a.download='atlas-'+id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
const connector=by('connector')
function provider(title,notice,label,action){
 const pane=elem('div',undefined,'provider'),input=elem('input'),button=elem('button',label,'quiet'),listing=elem('div')
 const note=elem('p',notice);const field=elem('label',title,'field')
 input.type='search';input.maxLength=180;field.append(input)
 pane.append(field,button,note,listing);connector.append(pane)
 button.onclick=async()=>{button.disabled=true;listing.replaceChildren(elem('p','Contacting provider…'));try{await action(input.value,listing)}catch(e){listing.replaceChildren(elem('p',e.message,'error'))}finally{button.disabled=false}}
}
if(id==='rubric'||id==='editor'||id==='sources'){
 const f=files('Load draft from TXT or Markdown','.txt,.md,text/plain',async selected=>{
  const file=selected[0];if(!file)return
  if(!/\.(txt|md)$/i.test(file.name)||file.size>72000)throw Error('Choose a TXT/MD file up to 72 KB.')
  const text=await file.text();if(text.length>24000)throw Error('Draft is longer than 24,000 characters.')
  controls.get('draft').value=text;message('Draft loaded locally.')
 })
 connector.append(f.node)
}
try{const response=await fetch('./example.json');if(!response.ok)throw Error('Sample not available.');example=await response.json();apply(example)}catch(e){message(e.message,true)}

by('explain').onclick=async()=>{
 if(!lastInput){message('Run a report first.');return}
 const button=by('explain'),input=lastInput;button.disabled=true
 try{
  const res=await fetch('/api/run/'+id,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({input,explain:true})})
  const report=await res.json()
  if(!res.ok)throw Error(report.error||'Explanation request failed.')
  if(lastInput!==input)return
  if(report.explanation){result=report;resultCard(report);output.append(elem('h3','Local Ollama explanation'),elem('p',report.explanation,'explanation'));message('Explanation ready. Verify model suggestions against the findings.')}
  else {message(report.explanationError||'No explanation returned.',true)}
 }catch(e){message(e.message,true)}finally{button.disabled=false}
}
