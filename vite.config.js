import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const QUESTIONS_DIR = path.join(ROOT, 'questions')
const ANSWERS_DIR = path.join(ROOT, 'answers')

// Only allow plain file names (no folders, no "..")
const safeName = (s) => /^[\w\-. ]+$/.test(s) && !s.includes('..') ? s : null

const readJson = (file) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null }
}

const rel = (p) => path.relative(ROOT, p).replaceAll('\\', '/')

/**
 * Before a set is re-submitted, move its old answer + assessment to
 * answers/history/<set>/<timestamp>_answer.json / _assessment.json.
 * Returns the history folder (or null if there was nothing to move).
 */
function archivePrevious(name) {
  const olds = ['_answer.json', '_assessment.json']
    .map((suffix) => ({ suffix, file: path.join(ANSWERS_DIR, `${name}${suffix}`) }))
    .filter((o) => fs.existsSync(o.file))
  if (!olds.length) return null
  const prev = readJson(path.join(ANSWERS_DIR, `${name}_answer.json`))
  const when = (prev?.submitted_at ?? new Date().toISOString()).replace(/[:.]/g, '-').slice(0, 19)
  const dir = path.join(ANSWERS_DIR, 'history', name)
  fs.mkdirSync(dir, { recursive: true })
  for (const o of olds) fs.renameSync(o.file, path.join(dir, `${when}${o.suffix}`))
  return rel(dir)
}

const historyDir = (name) => path.join(ANSWERS_DIR, 'history', name)

/** Summary of one attempt (answer file + optional assessment). */
function attemptInfo(id, answerFile, assessmentFile, current) {
  const answer = readJson(answerFile)
  const assessment = fs.existsSync(assessmentFile) ? readJson(assessmentFile) : null
  return {
    id,
    current,
    submitted_at: answer?.submitted_at ?? null,
    answered: answer?.answered ?? null,
    total: answer?.total ?? null,
    hasAnswer: !!answer,
    hasAssessment: !!assessment,
    score: assessment?.score ?? null,
    assessed_at: assessment?.assessed_at ?? null,
  }
}

/** Current attempt + archived attempts in answers/history/<name>/, newest first. */
function listAttempts(name) {
  const out = []
  const cur = path.join(ANSWERS_DIR, `${name}_answer.json`)
  const curA = path.join(ANSWERS_DIR, `${name}_assessment.json`)
  if (fs.existsSync(cur) || fs.existsSync(curA)) out.push(attemptInfo('current', cur, curA, true))
  const dir = historyDir(name)
  if (fs.existsSync(dir)) {
    const ids = new Set(fs.readdirSync(dir)
      .map((f) => f.match(/^(.+)_(answer|assessment)\.json$/)?.[1]).filter(Boolean))
    for (const id of [...ids].sort().reverse()) {
      out.push(attemptInfo(id, path.join(dir, `${id}_answer.json`), path.join(dir, `${id}_assessment.json`), false))
    }
  }
  return out
}

/** File path for one attempt's answer/assessment. */
function attemptFile(name, id, kind) {
  const suffix = kind === 'assessment' ? '_assessment.json' : '_answer.json'
  if (id === 'current') return path.join(ANSWERS_DIR, `${name}${suffix}`)
  return path.join(historyDir(name), `${id}${suffix}`)
}

const send = (res, status, body) => {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

/**
 * Tiny local "backend" that only exists while `npm run dev` is running.
 * It lets the app list question sets in /questions and save answers to /answers
 * without any download dialog, so an AI agent can find them in the project folder.
 */
function localFilesApi() {
  return {
    name: 'local-files-api',
    configureServer(server) {
      fs.mkdirSync(QUESTIONS_DIR, { recursive: true })
      fs.mkdirSync(ANSWERS_DIR, { recursive: true })

      server.middlewares.use('/api', (req, res) => {
        const url = new URL(req.url, 'http://x')
        const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent)

        // GET /api/health
        if (parts[0] === 'health') return send(res, 200, { ok: true })

        // GET /api/sets  -> list of question sets
        if (parts[0] === 'sets' && parts.length === 1 && req.method === 'GET') {
          const files = fs.readdirSync(QUESTIONS_DIR).filter((f) => f.endsWith('.json'))
          const sets = files.map((file) => {
            const name = file.replace(/\.json$/, '')
            const data = readJson(path.join(QUESTIONS_DIR, file))
            return {
              file,
              name,
              title: data?.title ?? name,
              level: data?.level ?? null,
              questionCount: Array.isArray(data?.questions) ? data.questions.length : 0,
              valid: !!data,
              hasAnswer: fs.existsSync(path.join(ANSWERS_DIR, `${name}_answer.json`)),
              hasAssessment: fs.existsSync(path.join(ANSWERS_DIR, `${name}_assessment.json`)),
              attemptCount: listAttempts(name).length,
            }
          })
          return send(res, 200, sets)
        }

        // GET /api/sets/:name -> question set json
        if (parts[0] === 'sets' && parts.length === 2 && req.method === 'GET') {
          const name = safeName(parts[1].replace(/\.json$/, ''))
          const data = name && readJson(path.join(QUESTIONS_DIR, `${name}.json`))
          return data ? send(res, 200, data) : send(res, 404, { error: 'not found' })
        }

        // DELETE /api/sets/:name -> removes the set, its answers, assessment and history
        if (parts[0] === 'sets' && parts.length === 2 && req.method === 'DELETE') {
          const name = safeName(parts[1].replace(/\.json$/, ''))
          if (!name) return send(res, 400, { error: 'bad name' })
          const removed = []
          const files = [
            path.join(QUESTIONS_DIR, `${name}.json`),
            path.join(ANSWERS_DIR, `${name}_answer.json`),
            path.join(ANSWERS_DIR, `${name}_assessment.json`),
          ]
          try {
            for (const f of files) if (fs.existsSync(f)) { fs.rmSync(f); removed.push(rel(f)) }
            const dir = historyDir(name)
            if (fs.existsSync(dir)) { fs.rmSync(dir, { recursive: true }); removed.push(rel(dir) + '/') }
            return send(res, 200, { ok: true, removed })
          } catch (e) {
            return send(res, 500, { error: String(e), removed })
          }
        }

        // GET /api/history/:name -> list of attempts
        if (parts[0] === 'history' && parts.length === 2 && req.method === 'GET') {
          const name = safeName(parts[1])
          return name ? send(res, 200, listAttempts(name)) : send(res, 400, { error: 'bad name' })
        }

        // GET /api/history/:name/:id/(answer|assessment)
        if (parts[0] === 'history' && parts.length === 4 && req.method === 'GET') {
          const name = safeName(parts[1])
          const id = safeName(parts[2])
          const kind = parts[3]
          if (!name || !id || !['answer', 'assessment'].includes(kind)) return send(res, 400, { error: 'bad request' })
          const data = readJson(attemptFile(name, id, kind))
          return data ? send(res, 200, data) : send(res, 404, { error: 'not found' })
        }

        // GET /api/answers/:name and /api/assessments/:name
        if ((parts[0] === 'answers' || parts[0] === 'assessments') && parts.length === 2 && req.method === 'GET') {
          const name = safeName(parts[1])
          const suffix = parts[0] === 'answers' ? '_answer.json' : '_assessment.json'
          const data = name && readJson(path.join(ANSWERS_DIR, `${name}${suffix}`))
          return data ? send(res, 200, data) : send(res, 404, { error: 'not found' })
        }

        // POST /api/answers/:name -> writes answers/<name>_answer.json
        if (parts[0] === 'answers' && parts.length === 2 && req.method === 'POST') {
          const name = safeName(parts[1])
          if (!name) return send(res, 400, { error: 'bad name' })
          let body = ''
          req.on('data', (c) => (body += c))
          req.on('end', () => {
            try {
              const data = JSON.parse(body)
              const file = path.join(ANSWERS_DIR, `${name}_answer.json`)
              const archivedTo = archivePrevious(name)
              fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8')
              send(res, 200, { ok: true, path: rel(file), archivedTo })
            } catch (e) {
              send(res, 400, { error: String(e) })
            }
          })
          return
        }

        send(res, 404, { error: 'unknown endpoint' })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), localFilesApi()],
  server: { open: true },
})
