export const SCHEMA_VERSION = 1

// Short keys from the original brainstorm are accepted too (Q, Q_desc, H, A_format).
const ALIASES = {
  question: ['question', 'Q', 'q'],
  instruction: ['instruction', 'Q_desc', 'q_desc', 'description'],
  hints: ['hints', 'H', 'h'],
  answer_format: ['answer_format', 'A_format', 'a_format'],
  translation: ['translation', 'english', 'en'],
  reference_answers: ['reference_answers', 'answers', 'A'],
}

const pick = (obj, keys) => {
  for (const k of keys) if (obj[k] !== undefined) return obj[k]
  return undefined
}

/** Validate + normalize an uploaded question set. Throws a readable Error. */
export function normalizeSet(raw, fallbackName = 'questions') {
  const data = Array.isArray(raw) ? { questions: raw } : raw
  if (!data || !Array.isArray(data.questions)) {
    throw new Error('JSON must be an object with a "questions" array (see AGENT-QUESTION-MAKER.md).')
  }
  const questions = data.questions.map((q, i) => {
    const question = pick(q, ALIASES.question)
    if (!question || typeof question !== 'string') throw new Error(`Question #${i + 1} has no "question" text.`)
    const fmt = String(pick(q, ALIASES.answer_format) ?? 'hiragana').toLowerCase()
    const hints = pick(q, ALIASES.hints)
    const refs = pick(q, ALIASES.reference_answers)
    return {
      ...q,
      id: String(q.id ?? `q${i + 1}`),
      question,
      instruction: pick(q, ALIASES.instruction) ?? '',
      translation: pick(q, ALIASES.translation) ?? '',
      hints: Array.isArray(hints) ? hints.slice(0, 4) : hints ? [String(hints)] : [],
      answer_format: fmt.startsWith('kata') ? 'katakana' : 'hiragana',
      reference_answers: Array.isArray(refs) ? refs : refs ? [String(refs)] : [],
    }
  })
  return {
    schema_version: data.schema_version ?? SCHEMA_VERSION,
    title: data.title ?? fallbackName,
    description: data.description ?? '',
    level: data.level ?? '',
    topic: data.topic ?? '',
    source: data.source ?? null,
    questions,
  }
}

/** File-name-safe set name, e.g. "N5 Past polite.json" -> "N5-Past-polite" */
export function setNameFromFile(fileName) {
  return fileName.replace(/\.json$/i, '').replace(/[^\w\-.]+/g, '-').replace(/^-+|-+$/g, '') || 'questions'
}

/** IME mode leaves a trailing "n" unconverted; finish it on submit. */
export function finalizeKana(value = '', format = 'hiragana') {
  const v = value.trim()
  if (/nn?$/i.test(v)) {
    const prev = v.replace(/nn?$/i, '').slice(-1)
    const kata = format === 'katakana' || /[゠-ヿ]/.test(prev) || /N$/.test(v)
    return v.replace(/nn?$/i, kata ? 'ン' : 'ん')
  }
  return v
}

export function buildAnswerFile({ name, set, answers, hintsUsed }) {
  const items = set.questions.map((q) => ({
    id: q.id,
    question: q.question,
    translation: q.translation,
    instruction: q.instruction,
    answer_format: q.answer_format,
    reference_answers: q.reference_answers,
    hints: q.hints,
    user_answer: (answers[q.id] ?? '').trim(),
    hints_used: hintsUsed[q.id] ?? 0,
  }))
  return {
    schema_version: SCHEMA_VERSION,
    kind: 'answers',
    set_name: name,
    question_file: `questions/${name}.json`,
    title: set.title,
    level: set.level,
    submitted_at: new Date().toISOString(),
    total: items.length,
    answered: items.filter((a) => a.user_answer).length,
    answers: items,
  }
}

export function downloadJson(fileName, data) {
  const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function readJsonFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => {
      try { resolve(JSON.parse(r.result)) } catch (e) { reject(new Error(`Not valid JSON: ${e.message}`)) }
    }
    r.onerror = () => reject(r.error)
    r.readAsText(file)
  })
}

// Progress is kept in the browser so a refresh doesn't lose answers.
export const progressStore = {
  key: (name) => `jpqna:progress:${name}`,
  load(name) {
    try { return JSON.parse(localStorage.getItem(this.key(name))) } catch { return null }
  },
  save(name, data) {
    try { localStorage.setItem(this.key(name), JSON.stringify(data)) } catch { /* ignore */ }
  },
  clear(name) {
    try { localStorage.removeItem(this.key(name)) } catch { /* ignore */ }
  },
}

export const api = {
  async available() {
    try { return (await fetch('/api/health')).ok } catch { return false }
  },
  async get(path) {
    const r = await fetch(path)
    return r.ok ? r.json() : null
  },
  async deleteSet(name) {
    const r = await fetch(`/api/sets/${encodeURIComponent(name)}`, { method: 'DELETE' })
    const body = await r.json()
    if (!r.ok) throw new Error(body.error || 'Delete failed')
    return body
  },
  async saveAnswers(name, data) {
    const r = await fetch(`/api/answers/${encodeURIComponent(name)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!r.ok) throw new Error((await r.json()).error || 'Save failed')
    return r.json()
  },
}
