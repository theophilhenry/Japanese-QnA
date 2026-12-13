import { useEffect, useState } from 'react'
import { api } from '../lib/questionSet.js'

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString(undefined, {
  year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
}) : 'Unknown date')

const pct = (score) =>
  score && score.max_points ? Math.round((score.points / score.max_points) * 100) : null

export default function History({ set, onOpen, onHome }) {
  const [attempts, setAttempts] = useState(null)

  useEffect(() => {
    api.get(`/api/history/${encodeURIComponent(set.name)}`).then((a) => setAttempts(a ?? []))
  }, [set.name])

  // oldest → newest, only assessed attempts, for the progress bars
  const graded = (attempts ?? []).filter((a) => pct(a.score) !== null).slice().reverse()

  return (
    <div className="page">
      <header className="topbar">
        <button className="link" onClick={onHome}>← Sets</button>
        <div className="topbar-title">History: {set.title}</div>
        <div className="topbar-right" />
      </header>

      <div className="page-body">
        {attempts === null && <p className="muted">Loading…</p>}
        {attempts?.length === 0 && (
          <div className="card"><p className="muted">No submitted attempts yet.</p></div>
        )}

        {graded.length > 1 && (
          <div className="card">
            <h2>Score over time</h2>
            <div className="progress-bars">
              {graded.map((a) => (
                <div key={a.id} className="pbar" title={`${fmtDate(a.submitted_at)}: ${a.score.points}/${a.score.max_points}`}>
                  <div className="pbar-val">{pct(a.score)}%</div>
                  <div className="pbar-track"><div className="pbar-fill" style={{ height: `${pct(a.score)}%` }} /></div>
                  <div className="pbar-date">{a.submitted_at ? new Date(a.submitted_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '?'}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <ol className="review-list">
          {(attempts ?? []).map((a, i) => (
            <li key={a.id} className="card attempt">
              <div>
                <div className="attempt-title">
                  Attempt {attempts.length - i}
                  {a.current && <span className="tag good">latest</span>}
                </div>
                <div className="muted small">
                  Submitted {fmtDate(a.submitted_at)}
                  {a.total != null && ` · ${a.answered}/${a.total} answered`}
                </div>
              </div>
              <div className="attempt-right">
                {a.score
                  ? <span className="attempt-score">{a.score.points}<span>/{a.score.max_points}</span></span>
                  : <span className="verdict v-none">{a.hasAssessment ? 'Assessed' : 'Not assessed yet'}</span>}
                <div className="set-btns">
                  {a.hasAnswer && <button className="btn small" onClick={() => onOpen(a, 'answer')}>Answers</button>}
                  {a.hasAssessment && <button className="btn small primary" onClick={() => onOpen(a, 'assessment')}>Feedback</button>}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
