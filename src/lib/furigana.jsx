/**
 * Rich text for Japanese:
 *   {漢字|かんじ}   -> kanji with furigana on top (<ruby>)
 *   [X]            -> the answer blank (only meaningful in `question`)
 *   *word*         -> highlighted word (mainly for translations)
 *
 * Example: "{昨日|きのう}は{寿司|すし}を[X]。"
 */
const TOKEN = /\{([^{}|]+)\|([^{}]+)\}|\[X\]|\*([^*]+)\*/g

export function parseRich(text = '') {
  const out = []
  let last = 0
  for (const m of String(text).matchAll(TOKEN)) {
    if (m.index > last) out.push({ type: 'text', value: text.slice(last, m.index) })
    if (m[1] !== undefined) out.push({ type: 'ruby', base: m[1], reading: m[2] })
    else if (m[0] === '[X]') out.push({ type: 'blank' })
    else out.push({ type: 'em', value: m[3] })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ type: 'text', value: text.slice(last) })
  return out
}

/** Plain text version: kanji only, or reading only (useful for copying / AI prompts). */
export function toPlain(text = '', { reading = false, blank = '＿＿' } = {}) {
  return parseRich(text)
    .map((t) => (t.type === 'ruby' ? (reading ? t.reading : t.base) : t.type === 'blank' ? blank : t.value))
    .join('')
}

export function Rich({ text, showFurigana = true, blank = null, className }) {
  if (!text) return null
  return (
    <span className={className}>
      {parseRich(text).map((t, i) => {
        if (t.type === 'text') return <span key={i}>{t.value}</span>
        if (t.type === 'em') return <em key={i} className="hl">{t.value}</em>
        if (t.type === 'blank') return <span key={i}>{blank ?? '＿＿'}</span>
        return (
          <ruby key={i}>
            {t.base}
            <rt className={showFurigana ? '' : 'hidden-rt'}>{t.reading}</rt>
          </ruby>
        )
      })}
    </span>
  )
}
