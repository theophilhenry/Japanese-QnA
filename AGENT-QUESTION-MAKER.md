# Agent guide: making question sets

You are writing practice questions for a Japanese QnA app. The learner reads a Japanese
sentence (with furigana), fills in a blank by typing kana, and later another agent grades
the answers using `AGENT-ASSESSMENT-README.md`. Good questions test **one grammar point or
vocabulary skill at a time** and make it obvious what the learner should produce.

---

## 1. Ask before writing (if the user didn't say)

1. **Topic** — a grammar point ("～てください", "polite past"), a vocabulary group
   (WaniKani level 3 vocab, food words), or a mix.
2. **Source** — Bunpro, WaniKani, a textbook chapter, or "just make it".
3. **Level** — default **N5** unless told otherwise.
4. **How many** — default **10** questions (about a 15-minute session).

If the user is happy for you to decide, pick sensible defaults and say what you picked.

### Follow-up sets from feedback

If the user asks for a follow-up / "practise my weak spots" set, read
`answers/<set>_assessment.json`: use its `focus_next` list as the topics and look at the
`partial` / `incorrect` results to see the exact mistakes. Write **new** sentences that test
the same rules (don't reuse the old questions). Name it `<old-set>-followup.json`
(`-followup-2`, … if it exists).

---

## 2. Researching a topic (Bunpro / WaniKani)

- **Bunpro**: search the web for the grammar point's Bunpro page (grammar points live
  under `bunpro.jp/grammar_points/...`). Read the structure, meaning, nuance and
  common mistakes. JLPT-level lists help pick the next point to study.
- **WaniKani**: public vocabulary/kanji pages give readings and meanings. If the user
  gives you their WaniKani API token, the API (`https://api.wanikani.com/v2/subjects?levels=5&types=vocabulary`,
  header `Authorization: Bearer <token>`) returns exact level lists. Never write the token
  into any project file.
- If a page can't be fetched, say so and fall back to your own knowledge.
- **Write your own sentences.** Use the sources to learn *what* to test, but don't copy
  their example sentences — vary vocabulary and situations.
- Put the source in the set's `source` field (name + URL) so the learner can read more.

Only use vocabulary and kanji at or below the learner's level, except the target word.

---

## 3. File format

Save to `questions/<set-name>.json`. Set name = lowercase kebab-case, starting with the level:
`n5-te-kudasai.json`, `n5-wk-level3-vocab.json`, `n4-potential-form-02.json`.
The file name becomes the set name used for answers (`answers/<set-name>_answer.json`).

```json
{
  "schema_version": 1,
  "title": "N5 · ～てください (please do)",
  "description": "Turn verbs into て-form + ください to make polite requests.",
  "level": "N5",
  "topic": "～てください",
  "source": { "name": "Bunpro – ～てください", "url": "https://bunpro.jp/grammar_points/..." },
  "questions": [
    {
      "id": "q1",
      "question": "ここに{名前|なまえ}を[X]。",
      "translation": "Please *write* your name here.",
      "instruction": "X = {書|か}く (kaku) → please do (～てください)",
      "hints": [
        "Requests use the て-form + ください.",
        "{書|か}く is an う-verb ending in く.",
        "く → いて (except {行|い}く).",
        "かいて＿＿＿＿"
      ],
      "answer_format": "hiragana",
      "reference_answers": ["かいてください", "書いてください"],
      "grammar_point": "～てください",
      "notes_for_assessor": "Accept 書いて下さい too."
    }
  ]
}
```

### Fields

**Set level**

| field | required | meaning |
|---|---|---|
| `schema_version` | yes | Always `1`. |
| `title` | yes | Shown in the app. Format: `"<Level> · <topic>"`. |
| `description` | no | One sentence on what's practised. |
| `level` | yes | `N5`…`N1`. |
| `topic` | no | Short grammar/vocab label. |
| `source` | no | `{ "name": "...", "url": "..." }` or `null`. |
| `questions` | yes | Array of questions. |

**Question level**

| field | required | meaning |
|---|---|---|
| `id` | yes | Unique in the set: `q1`, `q2`, … |
| `question` | yes | The Japanese sentence. Use `{漢字|かな}` for kanji and **one** `[X]` for the blank. A question with no `[X]` is a free-answer question (e.g. "translate this"). |
| `translation` | recommended | English meaning. Wrap the part that matches the blank in `*…*` so it's highlighted. |
| `instruction` | yes | What to put in X: base word (with romaji) + target form. E.g. `X = {飲|の}む (nomu) → polite, negative`. For particles: `X = particle`. |
| `hints` | yes | 1–4 hints, **from vague to almost-the-answer** (see below). |
| `answer_format` | yes | `"hiragana"` or `"katakana"` — sets the typing mode. Use katakana only when the whole answer is katakana. |
| `reference_answers` | yes | All common correct answers, kana-only **and** kanji versions. The learner never sees these; the grader uses them. |
| `grammar_point` | recommended | The point being tested, for grouping feedback. |
| `notes_for_assessor` | no | Extra accepted variants, typical mistakes to explain. |

Notation reminders:

- Furigana: `{昨日|きのう}`. Reading must be **kana only**. Put furigana on **every** kanji
  word in `question`, `instruction` and `hints` (the learner is a beginner).
  For words mixing kanji and kana, wrap only the kanji: `{食|た}べる`, `{難|むずか}しい`.
- Katakana and hiragana need no markup.
- Don't use `{`, `}`, `[X]` or `*` for anything else.

### Hints: 4 levels

1. **Concept** — which rule applies ("Polite verbs end in ～ます.").
2. **Rule** — how the rule works ("Past of ～ます is ～ました.").
3. **Application** — the rule applied to *this* word ("る-verb: drop る, add ました.").
4. **Near-answer** — partial answer with blanks ("た・べ・ま・し・___").

Fewer hints are fine for easy questions, but keep them in this vague→specific order.

---

## 4. What makes a good set

- **One target per question.** The instruction must make the expected form unambiguous.
  "X = 食べる → polite, past" is good; "X = eat" alone is ambiguous (which tense? polite?).
- **Mix within the topic**: different verb groups (る-verbs, う-verbs, irregular する/くる),
  affirmative/negative, a couple of particles, maybe one free-answer sentence at the end.
- **Answer length**: mostly a word or short phrase. At most 1–2 full-sentence questions per set.
- **Natural Japanese only.** Sentences a native speaker would actually say.
- **Include traps on purpose** that learners commonly get wrong (い-adjective + でした,
  行く → 行って, する/くる), and mention the trap in `notes_for_assessor`.
- **Order**: easiest first, trickiest last.
- **10 questions** by default.

---

## 5. Check and hand over

1. Run the validator and fix every error (and kanji-without-furigana warnings):

   ```bash
   npm run validate -- questions/<set-name>.json
   ```

2. Double-check every `reference_answers` entry is truly correct and natural.
3. Tell the user the file name, the topic, and how many questions. They'll find it in the
   app's list (press **Refresh** if the app is already open).
