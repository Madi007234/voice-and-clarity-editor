import {str,summary,tokens} from '../core/input.js'
const patterns=[/\bit is important to note that\b/gi,/\bin today's fast-paced world\b/gi,/\bin conclusion\b/gi,/\bdelve into\b/gi,/\bэто важно отметить\b/gi,/\bследует отметить, что\b/gi]
export function editor(input){
 const draft=str(input.draft,'draft'),reference=input.sample?str(input.sample,'sample'):''
 const findings=[]
 for(const p of patterns)for(const m of draft.matchAll(p))findings.push({title:m[0],detail:'Consider replacing this opener with the actual point.',status:'review'})
 const sentences=s=>s.split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean)
 const average=s=>Math.round(tokens(s).length/Math.max(1,sentences(s).length))
 for(const s of sentences(draft))if(tokens(s).length>32)findings.push({title:'Long sentence',detail:s.slice(0,240),status:'review'})
 const revision=draft.replace(/(^|[.!?]\s+)It is important to note that\s+([A-Za-z])/g,(_,lead,first)=>lead+first.toUpperCase()).replace(/(^|[.!?]\s+)In conclusion,\s+([A-Za-z])/g,(_,lead,first)=>lead+first.toUpperCase())
 return {...summary('Voice and clarity review',{'Words per sentence':average(draft),...(reference?{'Sample words per sentence':average(reference)}:{}),Flags:findings.length},findings,'Edit for clarity and your own voice. These style signals do not establish authorship or predict detector results.'),revision}
}
