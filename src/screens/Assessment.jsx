import { Rich } from '../lib/furigana.jsx'
import CopyPrompt from '../lib/CopyPrompt.jsx'

const VERDICTS = {
  correct: { label: 'Correct', cls: 'good' },
  acceptable: { label: 'Acceptable', cls: 'ok' },
  partial: { label: 'Partly correct', cls: 'warn' },
  incorrect: { label: 'Incorrect', cls: 'bad' },
  unanswered: { label: 'No answer', cls: 'none' },
  pending: { label: 'Not graded yet', cls: 'none' },
}

/** Show a submitted answer file (no grading yet) with the same layout as feedback. */
export function answersAsAssessment(ans) {
  return {
    kind: 'answers',
    set_name: ans.set_name,
    title: ans.title,
    submitted_at: ans.submitted_at,
    results: (ans.answers ?? []).map((a) => ({
      id: a.id,
      question: a.question,
      user_answer: a.user_answer,
      hints_used: a.hints_used,
      verdict: a.user_answer ? 'pending' : 'unanswered',
    })),
  }
}

export default function Assessment({ data, showFurigana, furiToggle, onBack, backLabel = '← Sets', isCurrent = true }) {
  const answersOnly = data.kind === 'answers'
  const results = data.results ?? []
  const counts = results.reduce((acc, r) => ({ ...acc, [r.verdict]: (acc[r.verdict] ?? 0) + 1 }), {})
  const score = data.score ?? {}

  return (
    <div className="page">
      <header className="topbar">
        <button className="link" onClick={onBack}>{backLabel}</button>
        <div className="topbar-title">{answersOnly ? 'Answers' : 'Feedback'}: {data.title ?? data.set_name}</div>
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
          {answersOnly && (
            <p className="muted small">
              Submitted {data.submitted_at ? new Date(data.submitted_at).toLocaleString() : ''}.
              {isCurrent ? ' Not graded yet. Ask your agent:' : ' This attempt was never graded.'}
            </p>
          )}
          {answersOnly && isCurrent && data.set_name && (
            <CopyPrompt compact text={`Read AGENT-ASSESSMENT-README.md and assess "${data.set_name}".`} />
          )}
          {!answersOnly && isCurrent && data.set_name && (
            <>
              <p className="muted small" style={{ marginBottom: 0 }}>Want a new set for your weak spots? Ask your agent:</p>
              <CopyPrompt compact text={`Read AGENT-QUESTION-MAKER.md and make a follow-up set from the "Practice next" list in answers/${data.set_name}_assessment.json.`} />
            </>
          )}
          {!answersOnly && <p className="muted small">
            {!isCurrent && 'Older attempt · '}Assessed {data.assessed_at ? new Date(data.assessed_at).toLocaleString() : ''}{data.assessed_by ? ` by ${data.assessed_by}` : ''}
          </p>}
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
                      blank={<span className="blank small filled">{r.model_answer ? <Rich text={r.model_answer} showFurigana={showFurigana} /> : (answersOnly && r.user_answer) || '？'}</span>} />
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
