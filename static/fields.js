const text=(key,label,max=24000)=>({key,label,max,type:'text'})
const number=(key,label)=>({key,label,type:'number'})
const lines=(key,label)=>({key,label,type:'lines'})
const structured=(key,label)=>({key,label,type:'rows'})
export const fields={
 editor:[text('draft','Draft text'),text('sample','A sample of your writing (optional)')]
}
export function decode(spec,value){
 if(spec.type==='number'){if(!value.trim())throw Error(spec.label+' is required.');return Number(value)}
 if(spec.type==='lines')return value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 if(spec.type==='rows'){try{return JSON.parse(value)}catch{throw Error(spec.label+': invalid JSON.')}}
 return value
}
export function encode(spec,value){
 if(value==null)return ''
 if(spec.type==='lines')return Array.isArray(value)?value.join('\n'):String(value)
 if(spec.type==='rows')return JSON.stringify(value,null,2)
 return String(value)
}
