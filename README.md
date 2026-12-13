# Japanese QnA

A one-page React app for practising Japanese grammar and vocab. You answer, an AI agent grades.

## Run it

```bash
npm install
npm run dev
```

Needs Node.js 18+. The page opens at http://localhost:5173.

## Flow

1. **Get questions.** Put a question set in `questions/` (or click **Upload Question** to load any JSON).
   Ask an agent to make one: *"Read AGENT-QUESTION-MAKER.md and make 10 N5 questions about ～てください."*
2. **Answer.** Type romaji; it becomes hiragana as you type (CAPS → katakana, `-` → ー). The round button
   left of the input switches あ / ア / A (no conversion, for your own Japanese keyboard).
   Hints unlock one level at a time.
3. **Submit.** Saves `answers/<set>_answer.json` (or downloads it if you're not using `npm run dev`).
4. **Assess.** Ask an agent: *"Read AGENT-ASSESSMENT-README.md and assess "<set>"."*
   It writes `answers/<set>_assessment.json` and summarises in chat.
5. **Feedback.** Click **Feedback** next to the set in the app.

Progress is kept in the browser, so a refresh won't lose answers.

## Folder layout

```
questions/                 question sets (<set>.json)
answers/                   <set>_answer.json (app) + <set>_assessment.json (agent)
AGENT-QUESTION-MAKER.md    guide for agents that write question sets
AGENT-ASSESSMENT-README.md guide for agents that grade answers
scripts/validate.mjs       `npm run validate` checks question/assessment JSON
src/                       the React app
```

## Text notation

| Write | Shows |
|---|---|
| `{昨日|きのう}` | 昨日 with きのう above it |
| `[X]` | the answer blank |
| `*to*` | highlighted word (translations) |

Full JSON format: see `AGENT-QUESTION-MAKER.md`.
