import { Rich } from '../lib/furigana.jsx'
import CopyPrompt from '../lib/CopyPrompt.jsx'

const VERDICTS = {
  correct: { label: 'Correct', cls: 'good' },
  acceptable: { label: 'Acceptable', cls: 'ok' },
  partial: { label: 'Partly correct', cls: 'warn' },
  incorrect: { label: 'Incorrect', cls: 'bad' },
  unanswered: { label: 'No answer', cls: 'none' },
}

export default function Assessment({ data, showFurigana, furiToggle, onHome }) {
  const results = data.results ?? []
  const counts = results.reduce((acc, r) => ({ ...acc, [r.verdict]: (acc[r.verdict] ?? 0) + 1 }), {})
  const score = data.score ?? {}

  return (
    <div className="page">
      <header className="topbar">
        <button className="link" onClick={onHome}>← Sets</button>
        <div className="topbar-title">Feedback: {data.title ?? data.set_name}</div>
        <div className="topbar-right">{furiToggle}</div>
      </header>

      <div className="page-body">
        <div className="card">
          <div className="score-row">
            {score.points !== undefined && score.max_points !== undefined && (
              <div className="score-big">{score.points}<span>/{score.max_points}</span></div>
            )}
            <div className="score-tags">
              {Object.entries(VERDICTS).map(([k, v]) => counts[k] ? (
                <span key={k} className={`verdict v-${v.cls}`}>{v.label}: {counts[k]}</span>
              ) : null)}
            </div>
          </div>
          {data.summary && <p className="summary" lang="ja"><Rich text={data.summary} showFurigana={showFurigana} /></p>}
          {Array.isArray(data.focus_next) && data.focus_next.length > 0 && (
            <div className="focus">
              <b>Practice next:</b>
              <ul>{data.focus_next.map((f, i) => <li key={i} lang="ja"><Rich text={f} showFurigana={showFurigana} /></li>)}</ul>
            </div>
          )}
          {data.set_name && (
            <>
              <p className="muted small" style={{ marginBottom: 0 }}>Want a new set for your weak spots? Ask your agent:</p>
              <CopyPrompt compact text={`Read AGENT-QUESTION-MAKER.md and make a follow-up set from the "Practice next" list in answers/${data.set_name}_assessment.json.`} />
            </>
          )}
          <p className="muted small">
            Assessed {data.assessed_at ? new Date(data.assessed_at).toLocaleString() : ''}{data.assessed_by ? ` by ${data.assessed_by}` : ''}
          </p>
        </div>

        <ol className="review-list">
          {results.map((r, i) => {
            const v = VERDICTS[r.verdict] ?? { label: r.verdict, cls: 'none' }
            return (
              <li key={r.id ?? i} className={`card result v-${v.cls}`}>
                <div className="row-between">
                  <span className="muted small">Question {i + 1}</span>
                  <span className={`verdict v-${v.cls}`}>{v.label}</span>
                </div>
                {r.question && (
                  <div className="review-q" lang="ja">
                    <Rich text={r.question} showFurigana={showFurigana}
                      blank={<span className="blank small filled">{r.model_answer ? <Rich text={r.model_answer} showFurigana={showFurigana} /> : '？'}</span>} />
                  </div>
                )}
                <div className="answers-grid" lang="ja">
                  <div className="muted small">Your answer</div>
                  <div className={r.verdict === 'correct' ? 'ans good' : 'ans'}>{r.user_answer || '—'}</div>
                  {r.model_answer && <>
                    <div className="muted small">Model answer</div>
                    <div className="ans good"><Rich text={r.model_answer} showFurigana={showFurigana} /></div>
                  </>}
                  {Array.isArray(r.also_accepted) && r.also_accepted.length > 0 && <>
                    <div className="muted small">Also OK</div>
                    <div className="ans">{r.also_accepted.map((x, j) => <span key={j} className="alt"><Rich text={x} showFurigana={showFurigana} /></span>)}</div>
                  </>}
                </div>
                {r.explanation && <p className="explanation" lang="ja"><Rich text={r.explanation} showFurigana={showFurigana} /></p>}
                {r.tip && <p className="tip" lang="ja">💡 <Rich text={r.tip} showFurigana={showFurigana} /></p>}
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
