import { useState } from 'react'

/** A prompt for the AI agent, with a Copy button. */
export default function CopyPrompt({ text, compact = false }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* clipboard blocked */ }
  }
  return (
    <div className={`prompt-box ${compact ? 'compact' : ''}`}>
      <code>{text}</code>
      <button className="btn small" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
    </div>
  )
}
