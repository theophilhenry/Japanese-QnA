import { useEffect, useRef, useState } from 'react'
import { bind, unbind } from 'wanakana'
import { Rich } from '../lib/furigana.jsx'
import { finalizeKana } from '../lib/questionSet.js'

const MODES = {
  hiragana: { label: 'あ', title: 'Romaji → hiragana (CAPS → katakana)', ime: true },
  katakana: { label: 'ア', title: 'Romaji → katakana', ime: 'toKatakana' },
  off: { label: 'A', title: 'No conversion (use your own Japanese keyboard)', ime: null },
}
const NEXT_MODE = { hiragana: 'katakana', katakana: 'off', off: 'hiragana' }

export default function Quiz({ session, setSession, showFurigana, furiToggle, onHome, onFinish }) {
  const { set, idx, answers, hintsUsed } = session
  const q = set.questions[idx]
  const total = set.questions.length
  const isLast = idx === total - 1
  // typing mode follows the question's answer_format unless the learner switches it
  const [modeOverride, setModeOverride] = useState({})
  const mode = modeOverride[q.id] ?? q.answer_format
  const setMode = (m) => setModeOverride((o) => ({ ...o, [q.id]: m }))
  const inputRef = useRef(null)

  // Bind WanaKana romaji→kana conversion to the (uncontrolled) input
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.value = answers[q.id] ?? ''
    el.focus()
    const ime = MODES[mode].ime
    if (!ime) return
    bind(el, { IMEMode: ime })
    return () => { try { unbind(el) } catch { /* already unbound */ } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id, mode])

  const setAnswer = (value) =>
    setSession((s) => ({ ...s, answers: { ...s.answers, [q.id]: value } }))

  const commit = () => {
    const el = inputRef.current
    if (!el) return
    const v = mode === 'off' ? el.value.trim() : finalizeKana(el.value, mode)
    el.value = v
    setAnswer(v)
  }

  const go = (i) => {
    commit()
    setSession((s) => ({ ...s, idx: Math.max(0, Math.min(total - 1, i)) }))
  }

  const submitOne = () => {
    commit()
    if (isLast) onFinish()
    else go(idx + 1)
  }

  const used = hintsUsed[q.id] ?? 0
  const revealHint = () =>
    setSession((s) => ({ ...s, hintsUsed: { ...s.hintsUsed, [q.id]: Math.min(q.hints.length, used + 1) } }))

  const current = answers[q.id] ?? ''
  const answeredCount = set.questions.filter((x) => (answers[x.id] ?? '').trim()).length

  return (
    <div className="quiz">
      <header className="topbar">
        <button className="link" onClick={() => { commit(); onHome() }}>← Sets</button>
        <div className="topbar-title">{set.title}{set.level ? <span className="tag">{set.level}</span> : null}</div>
        <div className="topbar-right">
          {furiToggle}
          <button className="chip strong" onClick={() => { commit(); onFinish() }}>
            Review & submit ({answeredCount}/{total})
          </button>
        </div>
      </header>

      <nav className="dots">
        {set.questions.map((x, i) => (
          <button
            key={x.id}
            className={`dot ${i === idx ? 'active' : ''} ${(answers[x.id] ?? '').trim() ? 'done' : ''}`}
            onClick={() => go(i)}
            title={`Question ${i + 1}`}
          >{i + 1}</button>
        ))}
      </nav>

      <main className="stage">
        <div className="qnum">Question {idx + 1} / {total}</div>
        <div className="sentence" lang="ja">
          <Rich
            text={q.question}
            showFurigana={showFurigana}
            blank={<span className={`blank ${current ? 'filled' : ''}`}>{current || '？'}</span>}
          />
        </div>
        {!q.question.includes('[X]') && current && (
          <div className="answer-echo" lang="ja">→ {current}</div>
        )}
        {q.translation && <div className="translation"><Rich text={q.translation} /></div>}
        {q.instruction && (
          <div className="instruction" lang="ja"><Rich text={q.instruction} showFurigana={showFurigana} /></div>
        )}

        {q.hints.length > 0 && (
          <div className="hints">
            {q.hints.slice(0, used).map((h, i) => (
              <div key={i} className="hint" lang="ja">
                <span className="hint-level">Hint {i + 1}</span>
                <Rich text={h} showFurigana={showFurigana} />
              </div>
            ))}
            {used < q.hints.length && (
              <button className="link" onClick={revealHint}>
                {used === 0 ? 'Show a hint' : 'Show a stronger hint'} ({used}/{q.hints.length})
              </button>
            )}
          </div>
        )}
      </main>

      <footer className="answer-bar">
        <div className="nav-btns">
          <button className="btn small" disabled={idx === 0} onClick={() => go(idx - 1)}>← Prev</button>
        </div>
        <form
          className="answer-box"
          onSubmit={(e) => { e.preventDefault(); submitOne() }}
        >
          <button
            type="button"
            className={`mode mode-${mode}`}
            title={`${MODES[mode].title} — click to switch`}
            onClick={() => { commit(); setMode(NEXT_MODE[mode]) }}
          >{MODES[mode].label}</button>
          <input
            ref={inputRef}
            lang="ja"
            placeholder="答え"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            onInput={(e) => setAnswer(e.target.value)}
          />
          <button type="submit" className="send" title={isLast ? 'Finish' : 'Next (Enter)'}>
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 20.5 21 12 3 3.5l2.5 8.5L3 20.5Zm2.5-8.5H13" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" /></svg>
          </button>
        </form>
        <div className="nav-btns">
          <button className="btn small" onClick={submitOne}>{isLast ? 'Finish →' : 'Next →'}</button>
        </div>
      </footer>
    </div>
  )
}
