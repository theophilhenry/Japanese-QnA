# 日本語 QnA

A small React app for practising Japanese grammar and vocabulary. **You answer, an AI agent grades.**

Questions are plain JSON files that anyone (or any AI) can write. You type answers in romaji
and they turn into kana as you type. Instead of string-matching, an AI agent grades your answers
afterwards and explains each one, because Japanese allows too many valid answers for exact matching.

![Answering a question](docs/screenshots/question.png)

## Why grade with AI?

Japanese has many correct ways to say the same thing. `たべました`, `食べました` and
`たべたの` can all be "right" depending on what the question is testing. Hard-coded answer
checks either reject valid answers or need endless lists of variants.

This app stays out of the way: it shows the question, collects your answer, and saves it to a file.
An AI agent then reads the file with a grading guide (`AGENT-ASSESSMENT-README.md`) and gives
feedback like a teacher would: correct, acceptable, partly correct or incorrect, with a short explanation.

## Features

- **Furigana**: kanji show their reading on top, written as `{漢字|かんじ}` in JSON. You can toggle it on and off.
- **Romaji → kana as you type** using [WanaKana](https://github.com/WaniKani/WanaKana). CAPS gives katakana, `-` gives ー.
- **4-level hints** per question, from vague to almost the answer. The number you used is recorded.
- **Load question sets** straight from the `questions/` folder.
- **Answers save straight into the project** (`answers/<set>_answer.json`) so an agent can find them.
- **Feedback screen** that shows the agent's assessment: score, verdict per question, model answer, explanation and tips.
- **History**: every attempt is kept. See past answers, past feedback and a score-over-time chart for each set.
- **Delete a set** (from the ⋮ menu) together with all its answers, feedback and history (asks for confirmation first).
- **Progress auto-save**: unfinished answers are kept in the browser.
- **Agent guides** for both making questions and grading them, plus a JSON validator.

| Pick a set | Feedback from the agent |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Feedback](docs/screenshots/feedback.png) |

## Quick start

You need [Node.js](https://nodejs.org/) 18 or newer.

```bash
git clone <your-repo-url> japanese-qna
cd japanese-qna
npm install
npm run dev
```

The app opens at <http://localhost:5173>. A sample N5 set is included, so you can try it right away.

> Run it with `npm run dev`. The dev server includes a tiny local API that lists `questions/` and writes
> to `answers/`. See [Running without the dev server](#running-without-the-dev-server) for the alternative.

## How to use it

You need an AI agent that can read and write files in this folder, such as
Claude Code, the Claude desktop app with the folder connected, Cursor, or similar.

### 1. Get a question set

Ask your agent:

```text
Read AGENT-QUESTION-MAKER.md and make 10 N5 questions about て-form. Use Bunpro as the source.
```

It writes `questions/<set-name>.json`. Press **Refresh** in the app and the set appears.
You can also write sets by hand, or drop someone else's JSON into `questions/`.

### 2. Answer

- Type in romaji: `tabemashita` → `たべました`.
- `TENISU` (caps) → `テニス`, and `ko-hi-` → `こーひー` (or `コーヒー` in katakana mode).
- The round button next to the input switches **あ** (hiragana), **ア** (katakana) and **A** (no conversion, for your own Japanese keyboard/IME).
- Press <kbd>Enter</kbd> to go to the next question. Use the numbered dots to jump around.
- Stuck? **Show a hint** reveals hints one level at a time.

You won't be told whether an answer is right. That's on purpose.

### 3. Submit

**Review & submit** lists all your answers. **Submit & save** writes `answers/<set>_answer.json`.

### 4. Get it graded

Ask your agent:

```text
Read AGENT-ASSESSMENT-README.md and assess "<set-name>".
```

It writes `answers/<set>_assessment.json` and gives you a short summary in chat.

### 5. Read the feedback

Click **Feedback** next to the set. The **⋮** menu has **History**, which shows every attempt, with its answers, its feedback and how your score changed over time. To practise your weak spots, copy the follow-up prompt shown there:

```text
Read AGENT-QUESTION-MAKER.md and make a follow-up set from the "Practice next" list in answers/<set-name>_assessment.json.
```

These prompts are also on the app's home page with copy buttons.

## Question format

Text notation, used in all question, hint and feedback text:

| Write | Shows as |
|---|---|
| `{昨日|きのう}` | 昨日 with きのう above it (furigana) |
| `{食|た}べる` | Only the kanji part gets furigana |
| `[X]` | The answer blank (one per question, optional) |
| `*ate*` | Highlighted word, used in translations |

A minimal set:

```json
{
  "schema_version": 1,
  "title": "N5 · Polite past",
  "level": "N5",
  "questions": [
    {
      "id": "q1",
      "question": "{昨日|きのう}は{寿司|すし}を[X]。",
      "translation": "Yesterday I *ate* sushi.",
      "instruction": "X = {食|た}べる (taberu) → polite, past",
      "hints": [
        "Polite verbs end in ～ます.",
        "The past of ～ます is ～ました.",
        "{食|た}べる is a る-verb: drop る, then add ました.",
        "た・べ・ま・し・___"
      ],
      "answer_format": "hiragana",
      "reference_answers": ["たべました", "食べました"]
    }
  ]
}
```

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Unique within the set |
| `question` | yes | Japanese sentence with furigana markup and an optional `[X]` blank |
| `instruction` | yes | What to put in the blank (base word + target form) |
| `hints` | yes | 1–4 hints, vague → specific |
| `answer_format` | yes | `hiragana` or `katakana`, which sets the typing mode |
| `translation` | no | English meaning |
| `reference_answers` | no | Hidden from the learner. Examples for the grader, not the only accepted answers |
| `notes_for_assessor` | no | Accepted variants, common mistakes to explain |

The full spec, with set-level fields and the rules for writing good questions, is in
[`AGENT-QUESTION-MAKER.md`](AGENT-QUESTION-MAKER.md). The assessment file format is in
[`AGENT-ASSESSMENT-README.md`](AGENT-ASSESSMENT-README.md).

Check your JSON before using it:

```bash
npm run validate                                  # every set and assessment
npm run validate -- questions/my-set.json         # one file
```

## Project structure

```
questions/                  Question sets: <set-name>.json
answers/                    <set>_answer.json (from the app) + <set>_assessment.json (from the agent)
answers/history/<set>/      Earlier attempts, moved here when you re-submit
AGENT-QUESTION-MAKER.md     Guide for agents that write question sets
AGENT-ASSESSMENT-README.md  Guide for agents that grade answers
scripts/validate.mjs        JSON validator (npm run validate)
vite.config.js              Vite config + the small local files API
src/
  App.jsx                   Home screen and routing
  screens/                  Quiz, Review, Assessment (feedback)
  lib/furigana.jsx          {漢字|かな} / [X] / *em* parser and renderer
  lib/questionSet.js        Loading, normalizing and saving sets and answers
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the app with the local files API (recommended) |
| `npm run build` | Build a static version into `dist/` |
| `npm run preview` | Serve the built version |
| `npm run validate` | Check question and assessment JSON files |

## Running without the dev server

The static build (`npm run build`) works on any static host, but the browser can't access your folders there:

- **Upload Question** and **Open Assessment** buttons appear on the home page. Use them to load sets and feedback (they're hidden when you use `npm run dev`).
- History and Delete aren't available.
- **Submit** downloads `<set>_answer.json`. Move it into `answers/` before asking the agent to grade it.

## Privacy

Everything stays on your machine. The app has no backend beyond the local dev server, and your
answers are only plain files in `answers/`. If you fork this repo and don't want your answers in
it, add this to `.gitignore`:

```gitignore
answers/**/*.json
```

## Contributing

Question sets are the most useful contribution. Please:

1. Follow [`AGENT-QUESTION-MAKER.md`](AGENT-QUESTION-MAKER.md). Write original sentences, and don't copy them from other sites.
2. Run `npm run validate` and fix any errors.
3. Name files `<level>-<topic>.json`, e.g. `n5-te-form.json`.

Bug fixes and UI improvements are welcome too. Open an issue first for bigger changes.

## Credits

- [WanaKana](https://github.com/WaniKani/WanaKana) for romaji → kana conversion
- [React](https://react.dev/) and [Vite](https://vite.dev/)
- UI inspired by [Bunpro](https://bunpro.jp/). This project is not affiliated with Bunpro or WaniKani.
