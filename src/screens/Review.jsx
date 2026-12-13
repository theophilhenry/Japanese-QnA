import { useEffect, useState } from 'react'
import { Rich } from '../lib/furigana.jsx'
import { api, buildAnswerFile, downloadJson, progressStore } from '../lib/questionSet.js'
import CopyPrompt from '../lib/CopyPrompt.jsx'

export default function Review({ session, setSession, apiOk, showFurigana, onBack, onHome }) {
  const { name, set, answers, hintsUsed } = session
  const [saved, setSaved] = useState(null) // { path, method }
  const [error, setError] = useState('')
  const [previous, setPrevious] = useState({ answer: false, assessment: false })

  useEffect(() => {
    if (!apiOk) return
    Promise.all([
      api.get(`/api/answers/${encodeURIComponent(name)}`),
      api.get(`/api/assessments/${encodeURIComponent(name)}`),
    ]).then(([a, s]) => setPrevious({ answer: !!a, assessment: !!s }))
  }, [apiOk, name])

  const unanswered = set.questions.filter((q) => !(answers[q.id] ?? '').trim()).length
  const fileName = `${name}_answer.json`
  const agentPrompt = `Read AGENT-ASSESSMENT-README.md and assess "${name}".`

  const submit = async () => {
    setError('')
    const data = buildAnswerFile({ name, set, answers, hintsUsed })
    try {
      if (apiOk) {
        const r = await api.saveAnswers(name, data)
        setSaved({ path: r.path, method: 'saved', archivedTo: r.archivedTo })
      } else {
        downloadJson(fileName, data)
        setSaved({ path: fileName, method: 'downloaded' })
      }
    } catch (e) {
      // fall back to a download if the local server refused
      downloadJson(fileName, data)
      setSaved({ path: fileName, method: 'downloaded' })
      setError(`Couldn't write to the answers folder (${e.message}), so it was downloaded instead.`)
    }
    // The answers now live in the file, so the browser draft isn't needed anymore.
    progressStore.clear(name)
  }

  const startOver = () => {
    setSession((s) => ({ ...s, answers: {}, hintsUsed: {}, idx: 0 }))
    onBack()
  }

  return (
    <div className="page">
      <header className="topbar">
        {saved
          ? <button className="link" onClick={onHome}>← Sets</button>
          : <button className="link" onClick={onBack}>← Back to questions</button>}
        <div className="topbar-title">Review: {set.title}</div>
        <div className="topbar-right"><button className="link" onClick={onHome}>Sets</button></div>
      </header>

      <div className="page-body">
        {saved ? (
          <div className="card success">
            <h2>Answers {saved.method} ✓</h2>
            {saved.method === 'saved' ? (
              <p>Written to <code>{saved.path}</code> in your project folder.</p>
            ) : (
              <p>Your browser downloaded <code>{saved.path}</code>. Move it into the project's <code>answers/</code> folder so the agent can find it.</p>
            )}
            <p>Now ask your AI agent:</p>
            <CopyPrompt text={agentPrompt} />
            {saved.archivedTo && (
              <p className="muted small">Your previous attempt was moved to <code>{saved.archivedTo}</code>.</p>
            )}
            <p className="muted small">When it's done, open <b>Feedback</b> for this set on the home screen.</p>
            <p className="muted small">Your draft in this browser was cleared, so opening this set again starts fresh.</p>
            <div className="row gap">
              <button className="btn" onClick={onHome}>Back to sets</button>
              <button className="btn" onClick={startOver}>Answer this set again</button>
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="row-between">
              <div>
                <h2>Check your answers before submitting</h2>
                <p className="muted small">No right/wrong here — the AI agent grades after you submit.</p>
              </div>
              <button className="btn primary" onClick={submit}>Submit & save</button>
            </div>
            {(previous.answer || previous.assessment) && (
              <div className="archive-note">
                You've submitted this set before. Submitting again moves the old answers
                {previous.assessment ? ' and their feedback' : ''} to <code>answers/history/</code>, then saves the new ones.
              </div>
            )}
            {unanswered > 0 && <div className="warn">{unanswered} question{unanswered > 1 ? 's are' : ' is'} still empty.</div>}
          </div>
        )}
        {error && <div className="error">{error}</div>}

        <ol className="review-list">
          {set.questions.map((q, i) => {
            const a = (answers[q.id] ?? '').trim()
            return (
              <li key={q.id} className="card review-item">
                <div className="review-q" lang="ja">
                  <Rich text={q.question} showFurigana={showFurigana}
                    blank={<span className={`blank small ${a ? 'filled' : ''}`}>{a || '？'}</span>} />
                </div>
                {q.instruction && <div className="muted small" lang="ja"><Rich text={q.instruction} showFurigana={showFurigana} /></div>}
                <div className="row-between">
                  <div className="review-a" lang="ja">
                    {a ? <>Your answer: <b>{a}</b></> : <span className="empty">No answer</span>}
                    {(hintsUsed[q.id] ?? 0) > 0 && <span className="tag">{hintsUsed[q.id]} hint{hintsUsed[q.id] > 1 ? 's' : ''}</span>}
                  </div>
                  {!saved && (
                    <button className="link" onClick={() => { setSession((s) => ({ ...s, idx: i })); onBack() }}>Edit</button>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
