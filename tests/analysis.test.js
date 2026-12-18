import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdtemp,writeFile,mkdir,symlink,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {run} from '../src/core/registry.js'
const examples=JSON.parse(await readFile(new URL('../examples/fixtures.json',import.meta.url),'utf8'))
test('editor offers a conservative rewrite without inventing facts',()=>{
 const r=run('editor',examples.editor);assert.equal(r.metrics.Flags,2)
 assert.equal(r.revision,'The first deployment failed. I fixed the configuration and the smoke test passed.')
})
test('repeated words are flagged but not rewritten, and punctuation separates intentional repetitions',()=>{
 const r=run('editor',{draft:'This this works. No, no. Очень очень важно.'})
 assert.equal(r.findings.filter(f=>f.title.startsWith('Repeated word')).length,2)
 assert.match(r.revision,/This this/)
 assert.ok(r.findings.some(f=>f.title==='Repeated word: очень'))
})
test('before/after counts show removed stock phrases and an optional voice baseline',()=>{
 const r=run('editor',{draft:'It is important to note that the draft remains factual.',sample:'This is shorter.',sentenceLimit:8})
 assert.equal(r.comparison.before.words,10)
 assert.equal(r.comparison.after.words,4)
 assert.equal(r.comparison.sample.words,3)
 assert.equal(r.comparison.before.longSentences,1)
 assert.equal(r.comparison.after.longSentences,0)
})
test('reject invalid sentence thresholds',()=>{
 for(const sentenceLimit of [null,'32',0,8.5,121])assert.throws(()=>run('editor',{draft:'Short.',sentenceLimit}),/threshold/)
})
