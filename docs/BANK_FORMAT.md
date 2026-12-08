# Question bank format

A bank is one UTF-8 JSON file. Import it from the Library screen, or write it in the built-in editor and use **Export** to save a copy.

```json
{
  "format": "examiner-bank",
  "version": 1,
  "id": "my-exam",
  "title": "My certification exam",
  "description": "Optional. Shown on the bank page.",
  "author": "Optional",
  "sections": [
    { "id": "part-1", "name": "Part 1" },
    { "id": "part-2", "name": "Part 2" }
  ],
  "exam": {
    "questionCount": 100,
    "timeLimitMinutes": 120,
    "passingPercent": 75,
    "sectionQuotas": { "part-1": 60, "part-2": 40 }
  },
  "questions": [
    {
      "id": "p1-001",
      "section": "part-1",
      "topic": "Topic name",
      "stem": "Question text. Line breaks are kept.",
      "choices": ["First", "Second", "Third", "Fourth"],
      "answer": [1],
      "explanation": "Optional. Shown in practice mode and in the results review."
    }
  ]
}
```

## Fields

| Field | Required | Notes |
|---|---|---|
| `title` | yes | Bank name. |
| `id` | no | Letters, numbers, `-`, `_`. Made from the title if missing. Importing a bank with an existing id offers to replace it or keep both. |
| `sections` | no | Groups such as national and state portions. A question's `section` must match a section `id`; unknown ids are added automatically. |
| `exam.questionCount` | no | Questions drawn at random for each timed exam (default 50). Capped at the bank size. |
| `exam.timeLimitMinutes` | no | Default 60. Can be changed before each exam. |
| `exam.passingPercent` | no | Default 75. |
| `exam.sectionQuotas` | no | Fixed number of questions per section in each exam. Sections appear as separate blocks, in this order. Any remainder of `questionCount` is drawn from the whole bank. |
| `exam.mix` | no | `true` mixes the sections: each exam still takes `sectionQuotas[id]` questions from each section, but shuffles them all together instead of keeping each section in its own block, and runs on one clock (`timeLimitMinutes`; any per-section time limits are ignored). The score report still breaks the result down by section, and per-section pass marks still apply. Suits exams that interleave domains, such as CISSP. Missing or `false`: sections stay in separate blocks. |
| `questions[].id` | no | Keep ids stable: progress tracking is keyed on them. |
| `questions[].topic` | no | Used for practice filters and weak-topic stats. Defaults to "General". |
| `questions[].stem` | yes | The question. |
| `questions[].choices` | yes | 2 to 8 strings. |
| `questions[].answer` | yes | Zero-based index of the correct choice, e.g. `[0]` for the first. List more than one for "select all that apply" questions, which are scored all-or-nothing. A bare number also works. |
| `questions[].explanation` | no | Why the answer is right. |
| `questions[].explainDiagram` | no | A Mermaid diagram drawn under the explanation once the question is checked, e.g. an argument map. Bare Mermaid source (no ```` ``` ```` fences) with `accTitle:` and `accDescr:` lines. See [Explanation diagrams](#explanation-diagrams). |
| `questions[].lang` | no | The language of typed answers. `"la"` (Latin) and `"grc"` (Ancient Greek) make diacritics optional: macrons, accents, breathings, iota subscript and diaeresis may be left out or wrong, and the answer is right with a note giving the full spelling ("With macrons: puellā"); wrong letters stay wrong. Set automatically on every question of a Latin or Greek course; an accepted answer in Greek letters is treated as Greek without it. See [Latin and Greek](COURSE_FORMAT.md#latin-and-greek). |

Answer choices are shuffled at run time unless the user turns that off, so don't write choices like "Both A and B". Use a multi-answer question instead.

## Explanation diagrams

`explainDiagram` adds a figure to a question's explanation: a Mermaid diagram that maps the reasoning, such as an LSAT argument map of the stimulus (premises, conclusion, the gap). It appears only after the question is checked (in practice, under the explanation, and behind "Show explanation" when explain-first is on) and in the results review. It never shows before checking, during a running timed exam, in live rooms or in warm-ups, since it would give the answer away.

Write the bare Mermaid source as a string (no ```` ```mermaid ```` fence), with `accTitle:` and `accDescr:` lines; screen readers get them, and they show if the diagram can't be drawn. It's drawn like a lesson's diagram, in the app's colors for the current theme.

```json
{ "id": "lr-12", "topic": "Main point", "stem": "…", "choices": ["…", "…"], "answer": [1],
  "explanation": "The last sentence is supported by the other two.",
  "explainDiagram": "flowchart TD\n  accTitle: Argument map\n  accDescr: Two premises support the conclusion.\n  P1[Premise: costs rose] --> C[Conclusion: prices will rise]\n  P2[Premise: demand is steady] --> C" }
```

`tests/check-course.mts` reports a missing `accTitle`/`accDescr`, a Mermaid syntax error, or a fence inside the field.

## Other question types

`type` (default `"choice"`) picks how a question is answered. Every type keeps `choices` and `answer` so older readers can still list the questions. All are scored right or wrong as a whole; the review shows which parts were right.

| `type` | Fields | Notes |
|---|---|---|
| `"text"` | `accept`: one list of accepted answers per blank, e.g. `[["mitochondrion", "mitochondria"]]`; optional `caseSensitive: true`. `choices` and `answer` are `[]`. | Fill in the blank. Each `___` (three or more underscores) in the stem is a blank; with none, one answer box goes under the stem. Spacing, capital letters (unless `caseSensitive`), curly quotes, dashes and a final period are ignored; plain numbers compare by value (`0.50` = `.5`). Latin and Greek (`lang`): diacritics are optional, and Greek is typed in Beta Code (`a)nh/r` → ἀνήρ) with mark buttons under the box ([Latin and Greek](COURSE_FORMAT.md#latin-and-greek)). |
| `"match"` | `left`: the items to match; `choices`: the answers (extra ones are distractors); `answer[i]`: the index in `choices` that matches `left[i]` (answers may repeat). | Each left item gets a drop-down, so `choices` are plain text. |
| `"label"` | `image` (required), `markers`: `[{ "x": 30, "y": 45 }, …]` in percent of the image's width and height from the top-left; `choices` and `answer` as for match, one per marker. | The app draws numbered markers on the picture. |
| `"order"` | `choices`: the items in the correct order; `answer`: `[]`. | Shown shuffled; the learner moves items up and down. |
| `"model"` | `model`: a math manipulative and how it starts; `target`: what counts as right. `choices` and `answer` are `[]`. | Answered by changing the model. See [Model questions](#model-questions). |

| `"order"` | `choices`: the items in the correct order; `answer`: `[]`; optional `dates`: one date per item (see Dates in [COURSE_FORMAT.md](COURSE_FORMAT.md#timelines)), oldest first. | Shown shuffled; the learner moves items up and down. With `dates` it's labeled "Put in time order" and the dates show after checking. |
| `"map"` | `map`: the map, written like a lesson's map block (see [Maps](COURSE_FORMAT.md#maps)), e.g. `"base: us"`. Then either `targets`: the place(s) to pick, e.g. `["Colorado"]` (`choices` and `answer` are `[]`), or `marks`: places to number, e.g. `["Brazil", "Peru"]`, with `choices`/`answer` as for label (if `choices` is left out, the marked names are the choices). | **Find** (`targets`): the learner clicks the place(s) on the map, or picks from a list (one place: a drop-down; several: checkboxes). Names never show before checking. Names compare like the map does (`CO` = `Colorado`, `USA` = `United States`). Picking a place that isn't a target makes the answer wrong. **Label** (`marks`): numbered markers on the map with a drop-down for each. |
| `"timeline"` | `slots`: dates, oldest first, e.g. `["44 BCE", "79 CE"]`; `choices`: the events (extra ones are distractors); `answer[i]`: the event that belongs at `slots[i]`; optional `timeline`: periods for context, in timeline block lines (`era: 27 BCE – 476 CE \| Empire`). | A small timeline shows numbered slots at their dates; each slot gets a drop-down of events. |

| `"code"` | `code`: language, starter code, tests, hints, model solution (see [Code exercises](COURSE_FORMAT.md#code-exercises)). `choices` and `answer` are `[]`. | The learner writes Python or JavaScript in an editor and runs the tests; the stem is Markdown. |
| `"build"` | `tiles`: the sentence's word tiles in the correct order; optional `distractors` (extra tiles), `accept` (other correct orders, each a list of tiles), `joiner`, `punctuation`, `prompt`. `choices` and `answer` are `[]`. | Sentence builder: the learner builds the sentence from shuffled tiles. See [Sentence builders](#sentence-builders). |
| `"tone"` | `text`: Chinese characters (one syllable, or a word of up to four); `reading`: their pinyin with tone marks, one syllable per character (`"mā"`, `"xiè xie"`). `choices` and `answer` are left out (or `[]`). | Chinese courses: the learner hears the characters and picks the tone of each syllable. See [Tone questions](#tone-questions). |

Any question can have `image`: `{ "src": "data:image/png;base64,…", "alt": "What the picture shows", "caption": "Optional" }`. `alt` is required. Use a `data:` URL (the desktop app doesn't load pictures from the web). The bank editor can add pictures and write every type.

## Sentence builders

The learner builds a sentence from word tiles (for language courses, or any ordering of words).

```json
{
  "id": "ja-build-1",
  "topic": "Sentences",
  "type": "build",
  "stem": "Build the sentence in Japanese.",
  "prompt": "I drink tea every morning.",
  "tiles": ["{私|わたし}は", "{毎朝|まいあさ}", "お{茶|ちゃ}を", "{飲|の}みます"],
  "distractors": ["{水|みず}を"],
  "accept": [["{毎朝|まいあさ}", "{私|わたし}は", "お{茶|ちゃ}を", "{飲|の}みます"]],
  "punctuation": "。",
  "choices": [],
  "answer": []
}
```

| Field | Required | Meaning |
|---|---|---|
| `tiles` | yes | The tiles in the correct order, at least two, with at least two different texts (up to 30). A tile can be several words and can hold furigana markup (`{漢字|かんじ}`). |
| `distractors` | no | Extra tiles that aren't in the sentence (up to 20). |
| `accept` | no | Other correct orders, each a list of tiles. Each must be built from `tiles` and `distractors` (each tile used at most once), so an alternative may leave a tile out or use a distractor. |
| `joiner` | no | What goes between tiles when the sentence is shown: `""` (no spaces) or `" "`. Default: `""` when the course language is Japanese (`ja`), Chinese or another language written without spaces (or the tiles are Japanese/Chinese), else `" "`. |
| `punctuation` | no | A mark added after the last tile, e.g. `"。"`, `"."` or `"?"` (up to 4 characters, no spaces). Don't put it on the last tile too. |
| `prompt` | no | The meaning of the sentence (e.g. the English), shown under the stem. |

- Tiles start in a shuffled bank that never reads as a correct sentence from left to right. The shuffle depends on the question and the session, so a resumed run looks the same. Selecting a tile adds it to the end of the sentence; selecting a placed tile sends it back. With the keyboard, tiles are buttons; in the sentence, Left/Right arrows move the focused tile, Home/End move it to the start or end, and Delete or Backspace sends it back. Tiles can also be dragged. Screen readers hear the sentence after each change.
- Graded all or nothing: the placed tiles must spell `tiles` or one of the `accept` orders. Grading compares the tiles' text (furigana and width differences ignored), so two tiles with the same text (two "die" tiles) are interchangeable. After checking, tiles in the wrong place are marked and the correct sentence is shown (the correct order closest to the learner's).
- The saved answer is the list of placed tiles (indices into `tiles` followed by `distractors`), so runs save and resume.
- Practice, quizzes and timed exams use sentence builders. Live rooms and community courses don't (live rooms use choice questions only; the community editor has no fields for them).
- The course checker reports: fewer than two tiles, an `accept` order that uses a tile not in the pool or repeats `tiles` or another order, a distractor that's also a tile, a tile ending with the `punctuation` mark, so many accepted orders that the tiles can't start out of order, a space `joiner` in a Japanese course, and furigana problems in Japanese courses.

**Chinese.** In a Chinese course (`"code": "zh"`, see [COURSE_FORMAT.md](COURSE_FORMAT.md#chinese)) tiles are written in simplified characters and may carry pinyin markup (`"{我|wǒ}"`, `"{学生|xué sheng}"`), shown as one syllable over each character with the Pinyin and Tone colours switches. The joiner defaults to `""`, and grading ignores the markup.

**Chinese `text` answers.** List characters (`"你好"`) or pinyin with tone marks (`"nǐ hǎo"`), or both as separate blanks or as alternatives in one list. Characters compare exactly (spaces and punctuation ignored). A pinyin answer is any accepted answer with tone marks that splits into pinyin syllables: it needs the right tones, while spacing, capitals, apostrophes, `v` for ü and tone numbers don't matter (`ni3hao3` matches `nǐ hǎo`), and a learner who has only the tones wrong is told "Check the tones: nǐ hǎo". With `"ime": "zh"`, blanks that take pinyin turn typed tone numbers into marks. Don't set `caseSensitive` on pinyin answers (it turns the pinyin comparison off). Write characters in simplified: with the Simplified/Traditional switch the answer shown is in the learner's script, and characters typed in either script count ([COURSE_FORMAT.md](COURSE_FORMAT.md#chinese)).

```json
{ "id": "zh-hello", "type": "text", "stem": "Hello: pinyin ___, characters ___", "accept": [["nǐ hǎo"], ["你好"]], "choices": [], "answer": [] }
```

**Capitals at the start.** The sentence's first letter is capitalized for display and ignored in grading, so write tiles in their mid-sentence case (`"die Fenster"`, `"bis Ende Mai"`; nouns and names keep their capitals). Then other correct orders that start with a different tile can be listed in `accept`.

## Tone questions

Chinese courses (`"code": "zh"`) can ask for the tone of a syllable, or the tones of a word (a two-syllable word is a tone pair: pick 3+4).

```json
{ "id": "tone-ma", "topic": "Tones", "type": "tone", "stem": "Listen. Which tone is it?", "text": "马", "reading": "mǎ", "explanation": "{马|mǎ}, horse: the third tone." }
{ "id": "tone-xiexie", "topic": "Tones", "type": "tone", "stem": "Listen. Which tones are the two syllables?", "text": "谢谢", "reading": "xiè xie" }
```

| Field | Required | Meaning |
|---|---|---|
| `text` | yes | What the device's voice says: Han characters only, 1 to 4 syllables. The voice always gets characters, never pinyin (engines misread pinyin). |
| `reading` | yes | The pinyin with tone marks, syllables separated by spaces, one per character (erhua `diǎnr` covers its 儿). The neutral tone has no mark. Tone numbers are refused. |
| `audio` | no | `{ "src": "data:audio/…" }`: a recording, played instead of the device's voice. |

- **Answering.** Each syllable gets a row of five tone buttons: 1 (ā, high level), 2 (á, rising), 3 (ǎ, falling-rising), 4 (à, falling) and neutral. Keys **1–4** pick a tone and **5** (or 0) the neutral tone, filling the syllables in turn; Tab and the arrow keys move through the buttons (they are radio groups, one per syllable, named "Syllable 1 of 2: xie"), and Enter checks. Screen readers hear each choice as "tone 3, falling-rising" and each pick is announced. With the **Tone colours** switch on, the tone marks on the buttons and the answer are coloured by tone.
- **Listening.** "Listen" and "Listen slowly" say `text` with a Mandarin voice (the course's `tts`, e.g. `zh-CN`; another Mandarin voice such as zh-TW stands in; Cantonese zh-HK voices never do). Before checking, the syllables show without tone marks and the characters stay hidden.
- **No Mandarin voice** (and no recording): the item says so ("From memory: this device has no Mandarin voice"), shows the characters and the toneless pinyin, and the learner picks the tones from memory. It is graded and counted like any other question; the hint tells the learner how to add a Chinese voice.
- **Grading.** All syllables must be right. The written tones are the answer; when third-tone sandhi changes what is heard (3+3 is said 2+3, 3+3+3 is said 2+2+3), the heard tones count too. 一 and 不 are written with their tone changes in our courses (`yí dìng`), so they are graded as written. After checking, each syllable is marked, and the feedback shows the characters with marked pinyin and the pattern ("nǐ hǎo: tones 3+3. Third-tone sandhi: you hear 2+3; both answers count.").
- **Choosing characters.** Use common characters with one reading for single syllables (妈 mā, 麻 má, 马 mǎ, 骂 mà). Avoid polyphones on their own (好, 了, 行, 乐, 长, 还…) and lone neutral-tone syllables (吗): voices often say them with another tone. Inside a word they are fine; the voice reads whole words with their sandhi and neutral tones.
- The course checker reports tone questions outside Chinese courses, a `text` that isn't Han characters, a `reading` that isn't valid marked pinyin or doesn't have one syllable per character, more than four syllables, `choices`/`answer` on a tone question, and its own answer being rejected; it warns about the risky single characters above (unless the question has a recording). Practice, quizzes and timed exams use tone questions; live rooms and community courses don't. See also tone practice from the vocabulary: [Tone drills](COURSE_FORMAT.md#tone-drills).

## Model questions

The learner answers by using a math manipulative (the same models as lesson blocks; see "Math manipulatives" in [COURSE_FORMAT.md](COURSE_FORMAT.md#math-manipulatives) for every kind and its starting options).

```json
{
  "id": "mq-coins",
  "topic": "Money",
  "type": "model",
  "stem": "Make 68¢ using the fewest coins.",
  "choices": [],
  "answer": [],
  "model": { "kind": "coins" },
  "target": { "cents": 68, "fewest": true }
}
```

| Model `kind` | `target` | Right when |
|---|---|---|
| `counters` | `count`, or `colors: [red, yellow]` (needs `colors: 2` in the model) | That many counters (anywhere in the frames), or exactly that many of each color. |
| `blocks` | `value`; optional `fewest: true` | The blocks make the number in any way (34 tens and 7 ones is 347); with `fewest`, no place but the biggest may have 10 or more. |
| `numberline` | `at` (a number, or a fraction like `"3/4"`) | The marker is there. It must be a tick on the line. |
| `fractions` | `values`: one fraction per bar, from the first (`["3/4"]`); optional `exact: true` | Each listed bar shows an equal fraction (6/8 for 3/4); with `exact`, the same number of parts too. With `fixed` parts, each value must be possible. |
| `clock` | `time` `"h:mm"` | The hands show that time. The minutes must be a multiple of the model's `step`. |
| `coins` | `cents`; optional `fewest: true` | The coins add up to the amount; with `fewest`, using as few coins as possible from those offered. |

- The model starts as written in `model`; a question isn't answered until the learner changes it. The starting model can't already be right, and the target must be possible (the checker and the importer refuse both).
- `"readout": false` in the model hides the total beside it, so the learner can't just watch the number (good for reading a clock); screen readers then get a description of the pieces (where the hands point) instead of the total.
- After checking, a wrong answer shows the right answer in words and a picture of one right model. The saved answer is the model's state (a short list of numbers), so a run can be saved and resumed.
- The bank editor and community courses write model questions: pick the model, set how it starts, then set the right answer by changing the model.

Any question can have `audio`, which makes it a listening question: `{ "src": "data:audio/mpeg;base64,…", "text": "Was möchten Sie trinken?", "lang": "de-DE" }`. `src` is a recorded clip (mp3, m4a/aac, ogg/opus, wav, webm or flac as a `data:audio/…;base64` URL, up to 400 KB); without it, the device's voice speaks `text` in `lang` (in a course, `lang` defaults to the course language's voice). `text` is what is said: it's shown after the answer is checked (and in results), or straight away when the device can't play the sound, so always give it. The question shows **Listen** and **Listen slowly** buttons. A choice question with audio is "pick what you heard"; a `text` question with audio is dictation ("type what you hear", with the sentence in `accept`). Live rooms leave listening questions out. See COURSE_FORMAT.md for dialogues and speaking practice. Latin and Greek courses can add `srcs`, a recording per pronunciation scheme (`{ "ecclesiastical": "data:audio/…" }`), and their voice follows the learner's pronunciation switch; dictation there ignores diacritics ([Latin and Greek](COURSE_FORMAT.md#latin-and-greek)).

`honors: true` marks a question from an optional honors lesson: full exams leave it out, and practice includes it only when asked.
