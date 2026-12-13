#!/usr/bin/env node
// Validate question sets (and assessments).
// Usage: npm run validate                 -> every questions/*.json + answers/*_assessment.json
//        npm run validate -- questions/x.json
import fs from 'node:fs'
import path from 'node:path'

const RUBY = /\{([^{}|]+)\|([^{}]+)\}/g
const KANJI = /[一-鿿々]/
const VERDICTS = ['correct', 'acceptable', 'partial', 'incorrect', 'unanswered']

function checkRich(text, where, errors, warnings) {
  if (typeof text !== 'string') return
  const opens = (text.match(/\{/g) || []).length
  const closes = (text.match(/\}/g) || []).length
  if (opens !== closes) errors.push(`${where}: unbalanced { } in "${text}"`)
  for (const m of text.matchAll(RUBY)) {
    if (!KANJI.test(m[1])) warnings.push(`${where}: furigana base "${m[1]}" has no kanji`)
    if (KANJI.test(m[2])) errors.push(`${where}: reading "${m[2]}" must be kana only`)
  }
  const bare = text.replace(RUBY, '')
  if (KANJI.test(bare)) warnings.push(`${where}: kanji without furigana in "${text}"`)
}

function validateQuestions(data) {
  const errors = [], warnings = []
  if (!data || !Array.isArray(data.questions)) return { errors: ['missing "questions" array'], warnings }
  if (!data.title) warnings.push('missing "title"')
  if (data.questions.length === 0) errors.push('"questions" is empty')
  const ids = new Set()
  data.questions.forEach((q, i) => {
    const w = `questions[${i}]${q.id ? ` (${q.id})` : ''}`
    if (!q.id) errors.push(`${w}: missing "id"`)
    else if (ids.has(q.id)) errors.push(`${w}: duplicate id`)
    ids.add(q.id)
    if (typeof q.question !== 'string' || !q.question.trim()) errors.push(`${w}: missing "question"`)
    else {
      const blanks = (q.question.match(/\[X\]/g) || []).length
      if (blanks > 1) errors.push(`${w}: only one [X] blank is supported`)
      checkRich(q.question, `${w}.question`, errors, warnings)
    }
    if (!q.instruction) warnings.push(`${w}: no "instruction" (learner may not know what to answer)`)
    checkRich(q.instruction, `${w}.instruction`, errors, warnings)
    if (!Array.isArray(q.hints)) warnings.push(`${w}: "hints" should be an array (1-4 items)`)
    else {
      if (q.hints.length > 4) errors.push(`${w}: max 4 hints`)
      q.hints.forEach((h, j) => checkRich(h, `${w}.hints[${j}]`, errors, warnings))
    }
    if (!['hiragana', 'katakana'].includes(q.answer_format)) errors.push(`${w}: answer_format must be "hiragana" or "katakana"`)
    if (!Array.isArray(q.reference_answers) || q.reference_answers.length === 0) warnings.push(`${w}: no "reference_answers" (assessor will have to work it out)`)
  })
  return { errors, warnings }
}

function validateAssessment(data) {
  const errors = [], warnings = []
  if (!data || !Array.isArray(data.results)) return { errors: ['missing "results" array'], warnings }
  data.results.forEach((r, i) => {
    const w = `results[${i}]${r.id ? ` (${r.id})` : ''}`
    if (!r.id) errors.push(`${w}: missing "id"`)
    if (!VERDICTS.includes(r.verdict)) errors.push(`${w}: verdict must be one of ${VERDICTS.join(', ')}`)
    if (!r.explanation) warnings.push(`${w}: no explanation`)
    ;['model_answer', 'explanation', 'tip'].forEach((k) => {
      const t = r[k]
      if (typeof t === 'string' && (t.match(/\{/g) || []).length !== (t.match(/\}/g) || []).length)
        errors.push(`${w}.${k}: unbalanced { }`)
    })
  })
  return { errors, warnings }
}

const args = process.argv.slice(2)
const files = args.length ? args : [
  ...(fs.existsSync('questions') ? fs.readdirSync('questions').filter((f) => f.endsWith('.json')).map((f) => path.join('questions', f)) : []),
  ...(fs.existsSync('answers') ? fs.readdirSync('answers').filter((f) => f.endsWith('_assessment.json')).map((f) => path.join('answers', f)) : []),
]

let failed = false
for (const file of files) {
  let data
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) {
    console.log(`✗ ${file}\n    error: invalid JSON — ${e.message}`); failed = true; continue
  }
  const { errors, warnings } = file.endsWith('_assessment.json') ? validateAssessment(data) : validateQuestions(data)
  console.log(`${errors.length ? '✗' : '✓'} ${file}`)
  errors.forEach((e) => console.log(`    error: ${e}`))
  warnings.forEach((w) => console.log(`    warn:  ${w}`))
  if (errors.length) failed = true
}
if (!files.length) console.log('No files to validate.')
process.exit(failed ? 1 : 0)
