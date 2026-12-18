import {InputError,str,summary,tokens} from '../core/input.js'
const patterns=[/\bit is important to note that\b/gi,/\bin today's fast-paced world\b/gi,/\bin conclusion\b/gi,/\bdelve into\b/gi,/(?<!\p{L})это важно отметить(?!\p{L})/giu,/(?<!\p{L})следует отметить, что(?!\p{L})/giu]
const sentences=s=>s.split(/(?<=[.!?])\s+|\n\s*\n/).map(x=>x.trim()).filter(Boolean)
function stats(s,limit){
 const lengths=sentences(s).map(v=>tokens(v).length).filter(n=>n>0)
 const words=lengths.reduce((a,b)=>a+b,0)
 return {words,sentences:lengths.length,wordsPerSentence:lengths.length?Math.round(words/lengths.length):0,longSentences:lengths.filter(n=>n>limit).length}
}
export function editor(input){
 const draft=str(input.draft,'draft'),reference=input.sample?str(input.sample,'sample'):''
 const limit=input.sentenceLimit===undefined?32:input.sentenceLimit
 if(!Number.isInteger(limit)||limit<8||limit>120)throw new InputError('Sentence length threshold must be an integer between 8 and 120.')
 const findings=[]
 for(const p of patterns)for(const m of draft.matchAll(p))findings.push({title:m[0],detail:'Consider replacing this opener with the actual point.',status:'review'})
 const paragraphLines=draft.split(/\r?\n/)
 for(const [index,line] of paragraphLines.entries()){
  const words=[...line.matchAll(/[\p{L}][\p{L}\p{M}\p{N}]*/gu)]
  for(let i=1;i<words.length;i++){
   const left=words[i-1],right=words[i]
   const gap=line.slice(left.index+left[0].length,right.index)
   if(/^[ \t]+$/.test(gap)&&left[0].normalize('NFKC').toLowerCase()===right[0].normalize('NFKC').toLowerCase()){
    findings.push({title:'Repeated word: '+right[0],detail:'Line '+(index+1)+': review whether the immediate repetition is intentional.',status:'review'})
   }
  }
 }
 for(const s of sentences(draft)){
  const count=tokens(s).length
  if(count>limit)findings.push({title:'Long sentence ('+count+' words)',detail:s.slice(0,240),status:'review'})
 }
 const revision=draft.replace(/(^|[.!?]\s+)It is important to note that\s+([A-Za-z])/g,(_,lead,first)=>lead+first.toUpperCase()).replace(/(^|[.!?]\s+)In conclusion,\s+([A-Za-z])/g,(_,lead,first)=>lead+first.toUpperCase())
 const before=stats(draft,limit),after=stats(revision,limit),sampleStats=reference?stats(reference,limit):null
 return {...summary('Voice and clarity review',{'Words per sentence':before.wordsPerSentence,...(sampleStats?{'Sample words per sentence':sampleStats.wordsPerSentence}:{}),Flags:findings.length},findings,'Edit for clarity and your own voice. Sentence boundaries are approximate. These style signals do not establish authorship or predict detector results.'),revision,comparison:{sentenceLimit:limit,before,after,...(sampleStats?{sample:sampleStats}:{})}}
}
