import { useState } from 'react'

function ScoreInput({ value, max, onSave }) {
  const [draft, setDraft] = useState(null)
  const shown = draft === null ? (value ?? '') : draft

  const commit = async () => {
    if (draft === null) return
    const text = draft.trim()
    const next = text === '' ? null : Number(text)
    if (next === (value ?? null) || Number.isNaN(next)) {
      setDraft(null)
      return
    }
    try {
      await onSave(next)
    } finally {
      setDraft(null)
    }
  }

  return (
    <input
      className="tp-gb-input"
      type="number"
      min={0}
      max={max}
      step="any"
      value={shown}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
    />
  )
}

export default ScoreInput