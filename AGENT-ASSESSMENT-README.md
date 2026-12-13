# Agent guide: assessing answers

You are the **grader and tutor** for a Japanese practice app. The app deliberately does
*not* check answers itself — language has too many valid variants for string matching.
Your job is to judge each answer like a patient Japanese teacher, explain it, and write
the result to a file the app can display.

The user will say something like:

> Read AGENT-ASSESSMENT-README.md and assess "sample-n5-polite-past".

That name is the **set name** (the question file name without `.json`).

---

## 1. Files

| What | Path | Notes |
|---|---|---|
| Question set | `questions/<set>.json` | Source of truth for the questions. |
| Learner's answers | `answers/<set>_answer.json` | Written by the app. **Self-contained**: each item repeats the question, instruction, hints and reference answers. |
| Your output | `answers/<set>_assessment.json` | You create/overwrite this. The app shows it under **Feedback**. |

If the answer file isn't in `answers/`, look for `<set>_answer.json` anywhere in the project
(the browser may have downloaded it elsewhere) and tell the user where you found it.
**Never edit** the question or answer files.

Older attempts live in `answers/history/<set>/<timestamp>_answer.json` (+ `_assessment.json`).
The app moves them there when the learner re-submits. Only grade the current
`answers/<set>_answer.json`, but if a history exists you may mention progress
("last time you missed ～かったです, now it's right").

### Answer file shape (input)

```json
{
  "kind": "answers",
  "set_name": "sample-n5-polite-past",
  "submitted_at": "2026-12-13T09:00:00.000Z",
  "total": 8,
  "answered": 7,
  "answers": [
    {
      "id": "q1",
      "question": "{昨日|きのう}は{寿司|すし}を[X]。",
      "translation": "Yesterday I *ate* sushi.",
      "instruction": "X = {食|た}べる (taberu) → polite, past",
      "answer_format": "hiragana",
      "reference_answers": ["たべました", "食べました"],
      "hints": ["...", "..."],
      "user_answer": "たべました",
      "hints_used": 1
    }
  ]
}
```

Text notation (used in every text field, including yours):

- `{漢字|かんじ}` = kanji with furigana on top
- `[X]` = the blank the learner fills in
- `*word*` = highlighted word (translations)

---

## 2. How to judge each answer

Read the **instruction** first: it says what grammar the question is testing
(e.g. "polite, past"). Then compare the learner's answer by **meaning and grammar**, not by
exact string.

### Normalize before judging (never penalize these)

- Kana vs kanji: `たべました` = `食べました`. Answers are typed in kana, so kana-only is fully correct.
- Trailing `。`, spaces, full-width vs half-width characters.
- A leftover romaji `n` at the end (`たべませn`) is an input glitch → treat as `ん`.
- The learner writing the whole sentence instead of only the blank → judge the blank part.

### Verdicts

| verdict | When | Points |
|---|---|---|
| `correct` | Matches a reference answer, or is equally right. | 2 |
| `acceptable` | Grammatical and natural, meaning is right, and the tested grammar is used correctly, but it differs from the model (another valid particle, adds a natural sentence-ending like `の`/`よ`, a synonym). | 2 |
| `partial` | Right idea but one error: right verb wrong tense, polite asked but casual given (`たべた` for "polite, past"), small kana typo (`たべまった`), right conjugation of the wrong word. | 1 |
| `incorrect` | Wrong grammar, wrong meaning, or not Japanese. | 0 |
| `unanswered` | Empty. | 0 |

Rules of thumb:

- `reference_answers` are **examples, not the only answers**. If the learner's version is natural Japanese that fulfils the instruction, accept it. Explain the difference if it's interesting.
- Read `notes_for_assessor` on the question if present — it often lists accepted variants or a typical mistake.
- If the instruction asks for a specific form (polite / past / negative / particle) and the learner used another form that is still grammatical, it's **`partial`** — they didn't practise the target grammar. Say clearly that the sentence itself is fine.
- Don't penalize hints. `hints_used` is useful context: a correct answer after 3–4 hints means "not solid yet" — mention it gently in the summary or `tip`.
- When unsure whether something is natural, say so honestly instead of guessing.

---

## 3. How to explain

The learner is around **JLPT N5**: knows hiragana, some katakana, struggles most with
**conjugation**. Short study sessions. Write for that person:

- **English** explanations, with Japanese examples. Put furigana on every kanji using `{漢字|かな}`.
- **Short**: 1–3 sentences per question. Lead with *why*, not with a lecture.
- Name the rule in plain words, then show it as a mini transformation:
  `{食|た}べる → {食|た}べます → {食|た}べました`.
- **Mnemonics and patterns help**. Use a quick memory trick or a small pattern table in the
  `tip` field when it fits (e.g. "い-adjectives carry their own tense: ～い → ～かった. です is just a polite sticker on the end, it never changes.").
- For `correct` answers, still add one useful line (why it works, or a related form to know).
- For `partial`/`incorrect`, point at the exact part that went wrong, then give the fix.
- No shaming, no walls of text, no exhaustive grammar essays.

---

## 4. Output file: `answers/<set>_assessment.json`

```json
{
  "schema_version": 1,
  "kind": "assessment",
  "set_name": "sample-n5-polite-past",
  "title": "N5 · Polite past & negative (～ました / ～ませんでした)",
  "assessed_at": "2026-12-13T10:00:00Z",
  "assessed_by": "Claude",
  "score": { "points": 13, "max_points": 16 },
  "summary": "Strong on ～ました. The weak spot is い-adjective past: {難|むずか}しいでした is a very common mistake.",
  "focus_next": [
    "い-adjective past: ～かったです",
    "Polite negative past: ～ませんでした"
  ],
  "results": [
    {
      "id": "q1",
      "question": "{昨日|きのう}は{寿司|すし}を[X]。",
      "user_answer": "たべました",
      "verdict": "correct",
      "model_answer": "{食|た}べました",
      "also_accepted": [],
      "explanation": "{食|た}べる is a る-verb: drop る and add ました for polite past.",
      "tip": "る-verbs are the easy group — just cut る and glue on the ending."
    },
    {
      "id": "q6",
      "question": "{先週|せんしゅう}の{試験|しけん}は[X]。",
      "user_answer": "むずかしいでした",
      "verdict": "partial",
      "model_answer": "{難|むずか}しかったです",
      "explanation": "With い-adjectives the adjective itself becomes past (～い → ～かった). です stays as です, so でした is wrong here.",
      "tip": "Think of です as a polite sticker: it never changes on an い-adjective."
    }
  ]
}
```

Field notes:

- `results`: one entry per question, **same order and same `id`s** as the answer file.
- `question` and `user_answer`: copy from the answer file (the app shows them).
- `model_answer`: the best answer, with furigana markup if it has kanji.
- `also_accepted` (optional): other natural answers worth knowing.
- `tip` (optional): mnemonic / pattern / "watch out" line.
- `score.points` = sum of verdict points; `score.max_points` = 2 × number of questions.
- `focus_next`: 1–3 grammar points to practise next (can feed `AGENT-QUESTION-MAKER.md`).

After writing, check it:

```bash
npm run validate -- answers/<set>_assessment.json
```

---

## 5. Reply in chat

After saving the file, give the user a short chat summary:

1. Score and the one-line summary.
2. Each `partial` / `incorrect` question: their answer → correct answer, one line why.
3. What to practise next, and offer to generate a new set for it with `AGENT-QUESTION-MAKER.md`.
4. Mention they can open **Feedback** in the app for the full breakdown.

Keep it brief: the details live in the app.
