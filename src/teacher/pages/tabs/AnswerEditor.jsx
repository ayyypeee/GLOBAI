import { fmt, uid } from '../../../shared/gradebook'
import '../../../shared/assessments.css'

const LETTERS = 'ABCDEFGH'

// Edits the correct answer of one question. Used in the builder and in the results review.
function AnswerEditor({ q, onChange }) {
  const patch = (change) => onChange({ ...q, ...change })

  if (q.type === 'mcq') {
    const setChoice = (id, text) => patch({ choices: q.choices.map((c) => (c.id === id ? { ...c, text } : c)) })
    const removeChoice = (id) =>
      patch({ choices: q.choices.filter((c) => c.id !== id), correct: q.correct === id ? '' : q.correct })
    return (
      <div className="as-answers">
        <span className="as-answers-title">Choices (select the correct one)</span>
        {q.choices.map((c, i) => (
          <div key={c.id} className={`as-choice${q.correct === c.id ? ' correct' : ''}`}>
            <input
              type="radio"
              name={`correct-${q.id}`}
              checked={q.correct === c.id}
              onChange={() => patch({ correct: c.id })}
              aria-label={`Mark choice ${LETTERS[i]} as correct`}
            />
            <span className="as-choice-letter">{LETTERS[i]}.</span>
            <input
              className="as-input"
              placeholder={`Choice ${LETTERS[i]}`}
              value={c.text}
              onChange={(e) => setChoice(c.id, e.target.value)}
            />
            <button
              type="button"
              className="as-icon-btn danger"
              title="Remove choice"
              disabled={q.choices.length <= 2}
              onClick={() => removeChoice(c.id)}
            >
              ✕
            </button>
          </div>
        ))}
        {q.choices.length < 8 && (
          <button type="button" className="as-add" onClick={() => patch({ choices: [...q.choices, { id: uid(), text: '' }] })}>
            + Add choice
          </button>
        )}
      </div>
    )
  }

  const filled = q.answers.filter((a) => a.trim()).length
  const setAnswer = (i, value) => patch({ answers: q.answers.map((a, n) => (n === i ? value : a)) })
  const isEnum = q.type === 'enum'

  return (
    <div className="as-answers">
      <span className="as-answers-title">{isEnum ? 'Correct items' : 'Accepted answers'}</span>
      <p className="as-note">
        {isEnum
          ? `Students type ${Math.max(filled, 1)} item(s). Order does not matter. Each correct item earns ${fmt(
              (Number(q.points) || 0) / Math.max(filled, 1),
            )} point(s).`
          : 'Capital letters and extra spaces are ignored. Add other spellings or synonyms you will accept.'}
      </p>
      {q.answers.map((a, i) => (
        <div key={i} className="as-choice">
          <span className="as-choice-letter">{i + 1}.</span>
          <input
            className="as-input"
            placeholder={isEnum ? `Item ${i + 1}` : i === 0 ? 'Correct answer' : 'Another accepted answer'}
            value={a}
            onChange={(e) => setAnswer(i, e.target.value)}
          />
          <button
            type="button"
            className="as-icon-btn danger"
            title="Remove"
            disabled={q.answers.length <= 1}
            onClick={() => patch({ answers: q.answers.filter((_, n) => n !== i) })}
          >
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="as-add" onClick={() => patch({ answers: [...q.answers, ''] })}>
        {isEnum ? '+ Add item' : '+ Add accepted answer'}
      </button>
    </div>
  )
}

export default AnswerEditor