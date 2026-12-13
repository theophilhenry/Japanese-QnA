import { useEffect, useRef, useState } from 'react'
import { api, normalizeSet, progressStore, readJsonFile, setNameFromFile } from './lib/questionSet.js'
import Quiz from './screens/Quiz.jsx'
import Review from './screens/Review.jsx'
import Assessment from './screens/Assessment.jsx'
import CopyPrompt from './lib/CopyPrompt.jsx'

export default function App() {
  const [apiOk, setApiOk] = useState(false)
  const [sets, setSets] = useState([])
  const [screen, setScreen] = useState('home') // home | quiz | review | assessment
  const [session, setSession] = useState(null) // { name, set, answers, hintsUsed, idx }
  const [assessment, setAssessment] = useState(null)
  const [showFurigana, setShowFurigana] = useState(true)
  const [error, setError] = useState('')
  const uploadRef = useRef(null)
  const uploadAssessRef = useRef(null)

  const refreshSets = async () => {
    const ok = await api.available()
    setApiOk(ok)
    if (ok) setSets((await api.get('/api/sets')) ?? [])
  }
  useEffect(() => { refreshSets() }, [])

  // Keep an unsubmitted draft in localStorage. An empty draft isn't stored,
  // so "Continue" only shows when there's real unsubmitted work.
  useEffect(() => {
    if (!session) return
    const hasWork = Object.values(session.answers).some((a) => (a ?? '').trim()) ||
      Object.values(session.hintsUsed).some((n) => n > 0)
    if (hasWork) progressStore.save(session.name, {
      answers: session.answers, hintsUsed: session.hintsUsed, idx: session.idx,
    })
    else progressStore.clear(session.name)
  }, [session])

  const startSet = (name, raw) => {
    setError('')
    try {
      const set = normalizeSet(raw, name)
      const saved = progressStore.load(name)
      setSession({
        name,
        set,
        answers: saved?.answers ?? {},
        hintsUsed: saved?.hintsUsed ?? {},
        idx: Math.min(saved?.idx ?? 0, set.questions.length - 1),
      })
      setScreen('quiz')
    } catch (e) {
      setError(e.message)
    }
  }

  const openLocalSet = async (s) => startSet(s.name, await api.get(`/api/sets/${encodeURIComponent(s.name)}`))

  const openAssessment = async (s) => {
    const data = await api.get(`/api/assessments/${encodeURIComponent(s.name)}`)
    if (data) { setAssessment(data); setScreen('assessment') }
  }

  const onUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try { startSet(setNameFromFile(file.name), await readJsonFile(file)) } catch (err) { setError(err.message) }
  }

  const onUploadAssessment = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = await readJsonFile(file)
      if (!Array.isArray(data.results)) throw new Error('Assessment JSON needs a "results" array.')
      setAssessment(data)
      setScreen('assessment')
    } catch (err) { setError(err.message) }
  }

  const goHome = () => { setScreen('home'); refreshSets() }

  const furiToggle = (
    <button className="chip" onClick={() => setShowFurigana((v) => !v)} title="Toggle furigana">
      {showFurigana ? 'ふりがな ON' : 'ふりがな OFF'}
    </button>
  )

  if (screen === 'quiz' && session)
    return <Quiz session={session} setSession={setSession} showFurigana={showFurigana}
      furiToggle={furiToggle} onHome={goHome} onFinish={() => setScreen('review')} />

  if (screen === 'review' && session)
    return <Review session={session} setSession={setSession} apiOk={apiOk} showFurigana={showFurigana}
      onBack={() => setScreen('quiz')} onHome={goHome} />

  if (screen === 'assessment' && assessment)
    return <Assessment data={assessment} showFurigana={showFurigana} furiToggle={furiToggle} onHome={goHome} />

  return (
    <div className="home">
      <header className="home-head">
        <h1><ruby>日本語<rt>にほんご</rt></ruby> QnA</h1>
        <p className="muted">Answer grammar & vocab questions, then let an AI agent assess them.</p>
      </header>

      <div className="home-actions">
        <button className="btn primary" onClick={() => uploadRef.current?.click()}>Upload Question</button>
        <button className="btn" onClick={() => uploadAssessRef.current?.click()}>Open Assessment</button>
        <input ref={uploadRef} type="file" accept=".json,application/json" hidden onChange={onUpload} />
        <input ref={uploadAssessRef} type="file" accept=".json,application/json" hidden onChange={onUploadAssessment} />
      </div>
      {error && <div className="error">{error}</div>}

      <section className="card">
        <div className="row-between">
          <h2>Question sets in <code>questions/</code></h2>
          {apiOk && <button className="link" onClick={refreshSets}>Refresh</button>}
        </div>
        {!apiOk && (
          <p className="muted">
            Local folder access is off (the app isn't running through <code>npm run dev</code>).
            You can still use <b>Upload Question</b>; answers will be downloaded instead of saved to <code>answers/</code>.
          </p>
        )}
        {apiOk && sets.length === 0 && (
          <p className="muted">No sets yet. Drop a JSON file into <code>questions/</code> or ask an agent to make one with <code>AGENT-QUESTION-MAKER.md</code>.</p>
        )}
        <ul className="set-list">
          {sets.map((s) => (
            <li key={s.file}>
              <div>
                <div className="set-title">{s.title}</div>
                <div className="muted small">
                  {s.file} · {s.questionCount} questions{s.level ? ` · ${s.level}` : ''}
                  {!s.valid && <span className="tag bad">invalid JSON</span>}
                  {s.hasAnswer && <span className="tag">answered</span>}
                  {s.hasAssessment && <span className="tag good">assessed</span>}
                </div>
              </div>
              <div className="set-btns">
                {s.hasAssessment && <button className="btn small" onClick={() => openAssessment(s)}>Feedback</button>}
                <button className="btn small primary" disabled={!s.valid} onClick={() => openLocalSet(s)}>
                  {progressStore.load(s.name) ? 'Continue' : 'Start'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card how">
        <h2>Quick prompts for your AI agent</h2>
        <p className="muted small">Copy, then edit the parts in &lt;angle brackets&gt;.</p>
        <ul className="prompt-list">
          <li>
            <div className="label">Make a question set</div>
            <CopyPrompt compact text="Read AGENT-QUESTION-MAKER.md and make 10 N5 questions about <topic, e.g. て-form>. Use Bunpro as the source." />
          </li>
          <li>
            <div className="label">Make a set from WaniKani vocab</div>
            <CopyPrompt compact text="Read AGENT-QUESTION-MAKER.md and make 10 questions using WaniKani level <n> vocabulary." />
          </li>
          <li>
            <div className="label">Assess my answers</div>
            <CopyPrompt compact text={'Read AGENT-ASSESSMENT-README.md and assess "<set name>".'} />
          </li>
          <li>
            <div className="label">Practise my weak spots</div>
            <CopyPrompt compact text={'Read AGENT-QUESTION-MAKER.md and make a follow-up set from the "Practice next" list in answers/<set name>_assessment.json.'} />
          </li>
        </ul>
      </section>

      <section className="card how">
        <h2>How it works</h2>
        <ol>
          <li>Pick a set (or upload one). Type in romaji — it turns into kana as you type. <kbd>CAPS</kbd> gives katakana, <kbd>-</kbd> gives ー.</li>
          <li>Use hints if you're stuck, then submit everything. Answers go to <code>answers/&lt;set&gt;_answer.json</code>.</li>
          <li>Ask your AI agent: <i>“Read AGENT-ASSESSMENT-README.md and assess <b>&lt;set&gt;</b>.”</i></li>
          <li>Come back here and open <b>Feedback</b> to see the explanations.</li>
          <li>Submitting a set again moves the old answers and feedback to <code>answers/history/</code> first, so nothing is lost.</li>
        </ol>
      </section>
    </div>
  )
}
