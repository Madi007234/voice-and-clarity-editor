import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { editor } from '../src/agents/editor.js'
import { makeServer } from '../src/server.js'

test('a sentence exactly at the configured threshold is not flagged', () => {
 const result = editor({
  draft: 'One two three four five six seven eight. Nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen.',
  sentenceLimit: 8
 })
 assert.equal(result.comparison.before.longSentences, 1)
 assert.deepEqual(
  result.findings.filter(f => f.title.startsWith('Long sentence')).map(f => f.title),
  ['Long sentence (9 words)']
 )
})

test('the highest supported threshold handles both sides of the boundary', () => {
 const words = count => Array.from({ length: count }, (_, i) => 'word' + i).join(' ')
 const result = editor({ draft: words(120) + '. ' + words(121) + '.', sentenceLimit: 120 })
 assert.equal(result.comparison.sentenceLimit, 120)
 assert.equal(result.comparison.before.words, 241)
 assert.equal(result.comparison.before.longSentences, 1)
})

test('Unicode repetition is detected on the correct line and never silently removed', () => {
 const draft = 'Café, café.\r\nCafé Cafe\u0301.'
 const result = editor({ draft })
 const repeats = result.findings.filter(f => f.title.startsWith('Repeated word'))
 assert.equal(repeats.length, 1)
 assert.match(repeats[0].detail, /^Line 2:/)
 assert.equal(result.revision, draft)
})

test('punctuation-only drafts yield zero counts without invalid statistics', () => {
 const result = editor({ draft: '...?!' })
 assert.deepEqual(result.comparison.before, { words: 0, sentences: 0, wordsPerSentence: 0, longSentences: 0 })
 assert.equal(result.metrics.Flags, 0)
 assert.equal(Object.hasOwn(result.comparison, 'sample'), false)
})

test('paragraph breaks delimit sentences even if the first paragraph has no punctuation', () => {
 const result = editor({ draft: 'The first paragraph\n\nAnother paragraph follows.' })
 assert.equal(result.comparison.before.sentences, 2)
 assert.equal(result.comparison.before.words, 6)
 assert.deepEqual(result.comparison.before, result.comparison.after)
})

test('CLI keeps Unicode text and applies an explicit threshold from a JSON file', async t => {
 const dir = await mkdtemp(join(tmpdir(), 'editor-regression-'))
 t.after(() => rm(dir, { recursive: true, force: true }))
 const path = join(dir, 'черновик.json')
 const draft = 'Текст текст.'
 await writeFile(path, JSON.stringify({ draft, sentenceLimit: 8 }), 'utf8')
 const report = JSON.parse(execFileSync(process.execPath, ['src/cli.js', path], { encoding: 'utf8' }))
 assert.equal(report.revision, draft)
 assert.equal(report.comparison.sentenceLimit, 8)
 assert.match(report.findings[0].title, /текст/)
})

test('the local API validates threshold values and still returns a usable report after a bad request', async t => {
 const server = makeServer({ model: '' }).listen(0, '127.0.0.1')
 t.after(() => new Promise(resolve => server.close(resolve)))
 await once(server, 'listening')
 const url = 'http://127.0.0.1:' + server.address().port + '/api/run/editor'
 const post = sentenceLimit => fetch(url, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ input: { draft: 'The work is done.', sentenceLimit } }),
  signal: AbortSignal.timeout(5000)
 })
 const bad = await post('32')
 assert.equal(bad.status, 400)
 assert.match((await bad.json()).error, /threshold/)
 const good = await post(32)
 assert.equal(good.status, 200)
 assert.equal((await good.json()).comparison.before.words, 4)
})
