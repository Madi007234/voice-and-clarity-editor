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
