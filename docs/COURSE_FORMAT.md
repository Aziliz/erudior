# Course format

A course is one UTF-8 JSON file holding everything for one subject: lessons, question banks, notecard decks, a glossary, quick-reference sheets and math drill templates. Import it from the Library. Courses never share questions, topics or progress with each other.

```json
{
  "format": "examiner-course",
  "version": 1,
  "id": "my-course",
  "title": "My course",
  "description": "Shown in the Library.",
  "modules": [{ "id": "m1", "title": "Foundations" }],
  "lessons": [],
  "banks": [],
  "decks": [],
  "glossary": [],
  "references": [],
  "drills": []
}
```

Every section is optional except `title`. Ids must use letters, numbers, `-` and `_`. Keep ids stable between versions of a course file, because progress (completed lessons, card schedules, question stats) is keyed on them.

## Lessons

```json
{
  "id": "agency-1",
  "module": "m1",
  "title": "Brokerage relationships",
  "minutes": 20,
  "topics": ["Agency"],
  "quiz": ["q-012", "q-047", "q-103"],
  "body": "## Heading\n\nMarkdown text. [[Transaction broker]] links to the glossary; [[term|shown text]] changes the link text."
}
```

- `body` is Markdown (GitHub-flavored, so tables work). Block quotes render as call-out boxes, which suit exam tips.
- `topics` connects the lesson to question and notecard topics. The lesson page offers "practice questions on this" and "flip related notecards" for them, and the planner uses the topics of lessons you've finished to choose practice questions.
- `quiz` (optional) lists question ids from the course's first bank, in order. The lesson ends with that quiz: answers and explanations show as you go, every question is scored, and getting 70% (rounded up) marks the lesson complete. Lessons with a quiz can't be checked off by hand. Ids that aren't in the bank are skipped. There's no fixed size: include just enough questions to cover what the lesson teaches.
- `drills` and `refs` (optional) list math drill ids and quick-reference sheet ids. The lesson's Study tools box links them, along with the notecards for the lesson's topics.
- `honors: true` (optional) makes it an honors lesson: optional extra depth. It isn't needed to finish its module or the course, its quiz doesn't count toward grades, and full exams skip its questions; study time on it still counts. A module with `honors: true` is an honors module: all its lessons are honors lessons, and it has its own module quiz.
- Lesson bodies (and quick-reference sheets) can show pictures (`![alt text](data:image/svg+xml;base64,…)`; bundled courses keep them in `images/` and the build embeds them) and Mermaid diagrams in a ```` ```mermaid ```` block. Each diagram needs `accTitle:` and `accDescr:` lines; it's drawn in the app's colors and redrawn when the theme changes. A question can carry one too, shown under its explanation only after checking: `explainDiagram` (bare Mermaid source; see [Explanation diagrams](BANK_FORMAT.md#explanation-diagrams)).
- Lesson bodies (and quick-reference sheets) can hold **worked examples with fading** in an ```` ```example ```` block; see [Worked examples](#worked-examples) below.
- Lesson bodies can hold **math manipulatives** (counters, base-ten blocks, number lines, fraction bars, a clock, coins) in a ```` ```manipulative ```` block; see [Math manipulatives](#math-manipulatives) below.

- Lesson bodies can hold **dialogues** (```` ```dialogue ````) and **speaking practice** (```` ```speak ````); see [Listening and speaking](#listening-and-speaking) below.

- Lesson bodies can hold interactive **maps** (```` ```map ````), **timelines** (```` ```timeline ````) and **science simulations** (```` ```sim ````); see [Maps](#maps), [Timelines](#timelines) and [Simulations](#simulations) below. Question banks have matching `map` and `timeline` question types ([BANK_FORMAT.md](BANK_FORMAT.md#other-question-types)). `samples/demo-maps-timelines-sims.json` (built by `scripts/build-demo-widgets.py`) shows all of them.

- Lesson bodies (and quick-reference sheets) can hold **runnable Python or JavaScript** in a ```` ```code ```` block, and question banks can hold graded **code exercises**; see [Code exercises](#code-exercises) below.
- A **module** can also have a `quiz` (`{ "id": "m1", "title": "Foundations", "quiz": ["q-1", "q-9"] }`). It appears at the end of the module in the Lessons tab, unlocks once every lesson in the module is complete, works like a lesson quiz, and passing it at 70% marks the module complete.

## Question banks

Same as a standalone bank (see [BANK_FORMAT.md](BANK_FORMAT.md)), placed in the `banks` array. The `format` and `version` fields can be left out inside a course.

## Notecard decks

```json
{
  "id": "agency-cards",
  "title": "Agency",
  "description": "Optional",
  "cards": [{ "id": "c1", "front": "Prompt", "back": "Answer", "topic": "Agency" }]
}
```

Fronts and backs are Markdown and can use `[[glossary]]` links, math and pictures. A picture works exactly as in lessons: `![alt text](data:image/svg+xml;base64,…)` in the course file (bundled courses write `![alt text](images/name.svg)` and the build embeds the file), alt text required. On the card it's scaled to fit: never wider than the card, and at most about 40% of the screen height, so the answer and the rating buttons stay in view. Keep card pictures simple; a detailed figure belongs in the lesson.

## Worked examples

A worked example shows every step of a solution. Fading turns it into practice: the last steps are left for the learner, who works each one out and then reveals it to check. A typical lesson runs the same kind of problem three times: fully worked, then with the last step faded, then with most steps faded.

````markdown
```example fade=1
title: Prorating property taxes
problem: Annual taxes are $3,650 and the seller owns the home for 120 days of the year. How much of the tax does the seller owe?
step: Daily rate = $3,650 ÷ 365 = $10 per day
step: Seller's days = 120
step: Seller owes 120 × $10 = $1,200
answer: $1,200
```
````

- Each line starting with `title:`, `problem:`, `step:` or `answer:` (any case) starts a field; any other line continues the field above, so a step can be several lines, a list, a table or display math (`$$…$$`). Every field is Markdown with math, glossary links and pictures, rendered like the lesson text. The block must start at the beginning of a line (not indented, not inside a list).
- `problem:` and at least one `step:` are required; `title:` and `answer:` are optional; steps are numbered in order.
- `fade=N` hides the last N steps. Each hidden step shows "Your turn: work out this step." with a **Show step** button; only the next hidden step can be revealed, so they come out in order. The answer stays hidden until every step is shown, then **Show answer** reveals it. Revealed text gets keyboard focus, so screen readers read it. Without `fade` (or `fade=0`) the example is fully worked and nothing is hidden. If N is the number of steps, the block is labeled a practice problem.
- Printing shows every step and the answer. Revealing is per page view; nothing is saved.
- The course checker reports a block with no steps, no problem, `fade` larger than the number of steps (it's treated as "all steps"), a `fade` that isn't a whole number, unknown options, text before the first field, a repeated title/problem/answer, empty fields and unclosed blocks. Math in the fields is checked like any lesson math.
- A `### Example …` heading's colored box ends where an example block starts; the block has its own panel, so it doesn't need the heading.

## Math manipulatives

A **manipulative** is a math model the learner can play with: counters in a ten-frame, base-ten blocks, a number line, fraction bars, an analog clock or US coins. Lessons (and reference sheets and notecards) show one with a ```` ```manipulative ```` block; practice questions use the same models with `"type": "model"` (see [BANK_FORMAT.md](BANK_FORMAT.md#model-questions)).

````markdown
```manipulative blocks
value: 124
caption: This shows 124. Break a ten into 10 ones. Is it still 124?
```
````

- The word after `manipulative` is the kind: `counters`, `blocks`, `numberline`, `fractions`, `clock` or `coins`. Each line is `key: value`; lists are separated by commas or spaces. The body can also be JSON (`{"value": 124}`), which is how community courses store it. The block must start at the beginning of a line.
- Every key is optional. `caption:` is a line shown above the model (plain text). `readout: false` hides the total shown beside the model (the number, amount, time or fraction).

| Kind | Keys (default) | What the learner does |
|---|---|---|
| `counters` | `frames` 1 or 2 (1), `colors` 1 or 2 (1), `count` red counters at the start, `count2` yellow ones (needs `colors: 2`) | Tap a box to add or remove a counter; buttons add or take away each color, and Clear. Yellow counters also have a ring, so the colors differ by more than color. |
| `blocks` | `places` 1–4 (3: hundreds, tens, ones), `value` the number built at the start (0) | Add or take away blocks in each place (up to 20), **Break** a block into 10 of the next smaller place, **Trade** 10 for one of the next bigger place. |
| `numberline` | `min` (0), `max` (min + 10 steps), `step` space between ticks (1; `0.5`, or `1/4` to label fractions), `at` where the marker starts (0 if on the line, else `min`), `hops` sizes for hop buttons (one step) | Hop buttons, arrow keys (one step), Page Up/Down (biggest hop), Home/End, or tap/drag to a tick. Each move is drawn as a labeled arc. At most 100 ticks. |
| `fractions` | `bars` one starting fraction per bar as shaded/parts (`0/1`), up to 4 bars and 12 parts; `fixed: true` keeps the number of parts | Tap a part to shade up to it; buttons shade or unshade one part, add or remove a part, or cut every part in half (1/2 becomes 2/4). With two bars the total compares them (1/2 = 2/4). |
| `clock` | `time` "h:mm" (12:00), `step` minutes the minute hand moves per press: 1, 5, 15, 30 or 60 (5) | Buttons move the hour or minute hand; the clock is a slider: arrow keys move the minute hand, Page Up/Down the hour; drag either hand. The hour hand moves along with the minutes, as on a real clock. |
| `coins` | `coins` offered: `penny`, `nickel`, `dime`, `quarter`, `half`, `dollar` (the first four), `start` coins already on the mat (`quarter, dime`) | Add or take away each coin (up to 20 of each); tap a coin on the mat to take it away. Coins are plain labeled circles sized like the real ones. |

- Accessibility: every action has a real button (unusable ones stay focusable and say so), the number line and clock are sliders that take arrow keys, the model is described in words for screen readers ("3 hundreds, 4 tens, 7 ones: 347") and each change is announced. The picture works in every theme and at 320 px wide; a **Start over** button returns to the starting state.
- Without JavaScript (and in prerendered pages and print) the block shows a picture of its starting state with the same description. Changes aren't saved; it's a model to explore.
- The course checker reports unknown kinds and keys, values out of range (`at` off the ticks, more counters than boxes, a bar with more shaded than parts, a coin in `start` that isn't offered…), lines it can't read, repeated keys and unclosed blocks.
## Read-aloud (early readers)

Every lesson, question, answer choice and explanation can be read aloud with the device's own voice (the browser's text-to-speech). Every lesson has a **Read aloud** button (read the whole lesson, highlighting the part being read, with Pause/Resume and Stop) and every question has a small speaker button. Math is read from its TeX source ("$x^2 - 1$" → "x squared minus 1", "$\frac{3}{4}$" → "3 fourths"), pictures by their alt text.

Courses for children who can't read yet (kindergarten to grade 2) set `"readAloud": true` at the top of the course file. That adds:

- a speaker button on every paragraph, list item, table and equation, and a "Read this part" button under every heading;
- a big "Read the lesson to me" button and larger text;
- a speaker button beside every answer choice (and match and order items), and a big "Read to me" button on the question;
- each new question read aloud by itself, then the feedback after checking. Each learner can turn this off with "Read questions to me" on the question screen or "Read each question aloud by itself" on the question bank page (`progress.study.autoRead`);
- no confidence ratings, explain-it-yourself box or covered choices (they need reading).

When the device has no voice (some desktop systems have none), the read buttons are hidden and nothing else changes; a part with a recording (below) keeps its button.

### Recorded audio

The course's `audio` object holds recordings that replace the computer voice:

```json
"audio": {
  "The cat sat on the mat.": "data:audio/mpeg;base64,…",
  "sound:m": "data:audio/mpeg;base64,…",
  "sound:s": "say:sss",
  "St. Louis": "say:Saint Louis"
}
```

- A **key** is either the words exactly as they're read aloud (a paragraph, a question stem, an answer choice, an explanation, a `listen` word), compared ignoring capital letters, spacing, punctuation and Markdown marks, with math written as its TeX (`"$2 + 3 = 5$"` matches the sentence "2 + 3 = 5"); or a name that a block refers to, like `sound:m` for the sound of the letter m (see Phonics below).
- A **value** is a recording as a `data:audio/…` URL (MP3, M4A, OGG, WAV, WebM; embed it like a picture, keep each under 400 KB), or `say:` followed by the words the computer voice should say instead (a pronunciation fix).
- A recording that fails to play falls back to the computer voice. The course checker reports values that aren't recordings or `say:` text, recordings that aren't embedded and recordings over 400 KB.

## Phonics and handwriting

Three lesson blocks for early readers. They're lesson blocks, not question types: they teach and let children practice as often as they like (nothing is scored). To check what was learned, use ordinary multiple-choice questions with `listen` or `blend` (below) in the lesson's quiz.

Text-to-speech can say words and letter names but can't reliably say a sound by itself ("mmm", the short a), so sounds come from recordings in the course's `audio` (keys `sound:<letters>`: `sound:m`, `sound:sh`). Without a recording a sound falls back to its `say=` text, or the letter name and the word ("m, as in moon"). Give every sound a recording in a real course.

### Letter sounds

````markdown
```sounds
Mm word=moon
s word=sun say="sss"
sh word=ship sound=data:audio/mpeg;base64,…
```
````

- One line per tile: the letters shown first, then options. Tapping the letters plays the sound; the word button says the word (the computer voice, or a recording under the word's key).
- `sound=` names the recording: a key in `audio` or a `data:audio` URL. Default `sound:<letters>` (`Mm` uses `sound:m`).
- `say=` is what the computer voice says when there's no recording. Quote values with spaces.

### Blending

````markdown
```blend
cat = c a t
ship = sh i p
city = c[s] i t y
```
````

- One word per line: the word, `=`, then its sound units separated by spaces. Each unit plays `sound:<unit>`; `c[s]` shows c but plays `sound:s`.
- The child sees the first sound, taps it to hear it and see the next one, and so on; then **Blend the sounds** plays the sounds quickly together and then the word, which appears. **Next word** moves through the list.
- The checker reports units that don't spell the word.

### Tracing letters

````markdown
```trace tolerance=loose
a b c A B C
```
````

- Lists the letters to trace (a–z, A–Z; spaces optional). One writing pad at a time with **Next letter** (**Next kana**, **Next kanji**, **Next hanzi**); printing shows them all as a tracing worksheet.
- The pad shows the writing lines (top, dashed middle, baseline, tail line), the letter as a lane with a dashed center line, a numbered dot where each stroke starts and an arrow for its direction, in manuscript (ball-and-stick print) style.
- The child traces with a finger, pen or mouse. Each stroke is checked when the pen lifts: it must start near its number, go the way of the arrow, stay inside the lane and cover at least three quarters of it (reaching its end). A stroke can be finished in more than one go. The next number lights up after each stroke; a stroke that goes off the path is erased with a hint ("Start at number 2", "Follow the arrow"). **Show me** moves a dot along the stroke; **Start over** clears the pad. Feedback is spoken too when the device has a voice.
- `tolerance=` `loose`, `normal` (default) or `tight`: how far from the center line a tracing may wander.
- Kana trace too: the 46 basic hiragana and 46 basic katakana and their ゛/゜ forms (が, ぱ, ガ, パ, ヴ…), e.g. `` ```trace `` with `あいうえお`. A kana pad is a square box with a dashed cross (like Japanese practice paper) instead of writing lines, the strokes follow standard school stroke order, and ゛/゜ are the last strokes, at the top right. The pad is labeled "hiragana ne" / "katakana ne"; feedback is written only, and the finished kana is said aloud in Japanese when the device has a Japanese voice. Small kana (ゃ, っ) can't be traced.
- Kanji trace too: all 2,136 jōyō kanji (the 2010 table, with its official forms 𠮟 塡 剝 頰 and the common alternates 叱 填 剥 頬), e.g. `` ```trace `` with `日本`. Kana and kanji can be mixed in one block ("Trace the characters"). A kanji pad is the same square box with a dashed cross as a kana pad, with thinner lanes and smaller stroke numbers because kanji strokes are short and close together (the check allows the same tolerance as for letters). It's labeled "kanji 日" ("Trace the kanji 日: 4 strokes"), with no reading, since a kanji's reading depends on the word; feedback is written only and nothing is said aloud. Other kanji, and 々, can't be traced; the course checker reports them.
- Kanji strokes come from [KanjiVG](https://kanjivg.tagaini.net) (© Ulrich Apel, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)): stroke order and direction exactly as KanjiVG draws them. `scripts/build-kanji-strokes.mjs` converts a KanjiVG release into `src/lib/kanjiStrokes.data.ts` (an adaptation, so it's under CC BY-SA 3.0 too, and credited in the third-party licenses) and `src/lib/kanjiList.ts` (which kanji can be traced); `scripts/data/joyo-kanji.txt` is the checked jōyō list. The stroke data (about 0.9 MB, 260 KB compressed) is loaded the first time a lesson traces a kanji, so a kanji pad shows an empty box for a moment, and lessons without kanji never download it.
- Hanzi trace in Chinese courses (`language.code` `"zh"`): there every Han character in a trace block is a **hanzi**, not a kanji. Traceable are the 3,088 reading characters of HSK 1–9 (2025 exam syllabus) in simplified and their Taiwan traditional forms (OpenCC `s2tw`, plus the other traditional forms OpenCC lists for one simplified character, such as 發 and 髮 for 发): 4,337 characters, e.g. `` ```trace `` with `你好学學`. The character traced is the one written in the block (once the course has a simplified/traditional switch, the learner's script). Stroke order is mainland (PRC) order for both scripts. The pad is the kanji pad (square box, dashed cross, small numbers, only the current stroke's number and arrow while tracing), but shows each stroke's outline (filled, the current stroke highlighted) instead of a lane; the tracing is checked against the stroke's median (the line through its middle, from where the stroke starts) with the same checks as kanji: start point, direction, staying within the tolerance of the line and covering it. It's labeled "hanzi 学" ("Trace the hanzi 学: 8 strokes", **Next hanzi**), feedback is written, and the finished character is said aloud in Chinese when the device has a Chinese voice. Other Han characters can't be traced in a Chinese course; the course checker reports them. So does it for three Taiwan forms of syllabus characters that Make Me a Hanzi has no strokes for: 汙 (污), 溼 (湿) and 譁 (哗); the checker suggests the other traditional form that has strokes (濕, 污, 嘩), which a trace block can give with `trad=`. Kana and Latin letters trace as usual. Japanese (and all other) courses keep KanjiVG kanji, even for characters both datasets have (学).
- Hanzi strokes come from [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) `graphics.txt` (derived from Arphic PL KaitiM GB and UKai, [Arphic Public License](https://ftp.gnu.org/non-gnu/chinese-fonts-truetype/LICENSE)). `node scripts/build-hanzi-strokes.mjs <scratch dir> <date> --fetch` downloads its pinned inputs (`graphics.txt` at a Make Me a Hanzi commit, AnimCJK's `dictionaryZhHans.txt` at a commit for the syllabus levels, OpenCC's `STCharacters.txt` at a tag, and opencc-js from npm; each checked by SHA-256 or version) and makes one data file per HSK band, `src/lib/hanziStrokes.<band>.data.ts` (modified files under the same licence, each with the notice of modification at its top), plus `src/lib/hanziList.ts` (which hanzi are traceable and which file holds each, small enough for the checkers and the worker) and `scripts/data/hsk-hanzi.txt` (the syllabus characters by level). The licence text and the notice are in the third-party licenses (`scripts/licenses/makemeahanzi-*`). A lesson downloads only the files that hold the characters it traces: HSK 1–3 (923 characters, about 2.2 MB, 0.95 MB compressed), HSK 4, 5 and 6 (about 1.6 MB, 0.7 MB compressed, each) and HSK 7–9 in three parts by code point (1.3–1.9 MB, 0.55–0.8 MB compressed, each). A traditional form is in the file of the lowest band that needs it (學 with HSK 1–3).

### Questions with sounds

Any question can carry:

- `"listen": "sun"`: a big **Listen** button under the stem that says the word (or plays the recording under that key). "Listen. Which word did you hear?"
- `"blend": ["c", "a", "t"]`: sound tiles the child taps one by one, then **Say the sounds fast** (the word itself isn't said or shown). The checker requires one of the choices to be the word the sounds spell.

```json
{ "id": "q-cat", "topic": "Blending", "stem": "Tap each sound, then say them fast. Which word is it?",
  "blend": ["c", "a", "t"], "choices": ["cat", "cot", "cut"], "answer": 0 }
```

`samples/early-readers-demo.json` is a small course with all of this (import it from the Library).

## Student work: writing, labs and activity logs

Work a parent or teacher reviews lives in four optional top-level fields. Lessons link to it with an ```` ```assignment ```` block, and the course gets an **Assignments** tab listing everything. `samples/demo-student-work.json` has one of each.

```json
"rubrics": [{
  "id": "paragraph",
  "title": "Persuasive paragraph",
  "criteria": [{
    "id": "claim",
    "name": "Topic sentence",
    "description": "Optional",
    "levels": [
      { "points": 4, "label": "Excellent", "description": "Clearly says what you think…" },
      { "points": 3, "label": "Good", "description": "…" },
      { "points": 1, "label": "Not yet", "description": "…" }
    ]
  }]
}],
"writing": [{
  "id": "class-pet",
  "title": "Should our class get a pet?",
  "module": "m1",
  "kind": "essay",
  "prompt": "Markdown: what to write.",
  "words": { "min": 80, "max": 200 },
  "rubric": "paragraph",
  "selfCheck": true,
  "minutes": 20
}],
"labs": [{
  "id": "ice-melt",
  "title": "Does salt make ice melt faster?",
  "module": "m1",
  "minutes": 40,
  "adult": true,
  "intro": "Markdown: what the lab finds out.",
  "safety": ["Never taste anything in a science lab."],
  "materials": ["2 ice cubes the same size", "1 teaspoon of salt"],
  "steps": ["Markdown step", { "text": "Measure the salt with an adult.", "adult": true }],
  "tables": [{ "id": "watch", "title": "What you saw", "columns": ["Time", "Plain", "Salted"], "rows": 5, "rowLabels": ["Start", "5 min", "10 min", "15 min", "20 min"] }],
  "questions": [
    { "id": "saw", "kind": "observation", "prompt": "What differences did you see?" },
    { "id": "why", "kind": "conclusion", "prompt": "Did salt make the ice melt faster? Explain with your data." }
  ],
  "photos": "Take a photo of both plates after 20 minutes.",
  "rubric": "lab-basic"
}],
"activityLog": {
  "title": "Movement log",
  "types": ["Walking or running", "Biking", "Sports or games"],
  "weeklyMinutes": 150,
  "weeklyDays": 5,
  "prompt": "Markdown shown above the log.",
  "uploads": true
}
```

- **Rubrics:** each criterion needs an `id`, a `name` and at least two `levels` with different `points` (shown highest first) and a `label`; `description` says what work at that level looks like. A score is the sum of the chosen levels' points out of the sum of each criterion's highest. `rubric` on a writing assignment or lab names a rubric by id, or holds a rubric object inline (it gets the id `<item id>-rubric` unless it has its own).
- **Writing:** `kind` is `essay` (a full editor with bold, italic and lists) or `short` (a few sentences). `prompt` is Markdown. `words` is the length target (either end optional); the editor shows a live count against it and asks before handing in work under `min`. In Chinese and Japanese courses (`language.code` `zh` or `ja`) the length is counted in characters: each Han character or kana counts one (punctuation doesn't), so `"words": { "min": 500, "max": 600 }` means 500–600 characters, and the editor says "characters". Elsewhere it's words (a Han run inside an English text still counts by character). `selfCheck` (default true whenever there's a rubric) lets the student rate their own work against the rubric before handing it in; the reviewer sees those picks next to their own. Writing and lab ids share one namespace within the course.
- **Labs:** `safety` (at least one note) shows first in a warning box; `adult: true` adds "An adult must be with you for this whole lab" there and an "Adult needed" tag on the cards. A step can be `{ "text", "adult": true }` ("Adult step"); a lab with adult steps must be `adult: true`. Materials and steps get checkboxes. `tables` are data tables the student fills in: `columns` are the headings, `rows` the starting number of rows (students can add more unless `rowLabels` fixes the first column's labels, one per row). `questions` are `observation` (shown under "What did you notice?") or `conclusion` ("What did you find out?"). `photos` (text, or `true` for a default prompt) asks for photos; they're shrunk to 1600 px and go in the portfolio with the lab. Lab text (intro, steps, questions) is Markdown with math.
- **Activity log:** one per course (PE, art, music). `types` fill the "What you did" menu ("Other" is added). `weeklyMinutes` / `weeklyDays` are the weekly goals the student sees as meters (weeks start on Monday). `uploads` (default true) allows a photo or file (picture, PDF, audio or video, up to 15 MB) with each entry.
- **Lesson links:** a block lists one link per line: `writing: <id>`, `lab: <id>` or `log` (the course's activity log). Each becomes a card with the title, a short detail (length target, minutes, adult flag), the student's status and an **Open** button.

````markdown
```assignment
writing: class-pet
lab: ice-melt
log
```
````

- **Handing in and grading:** with a homeschool family or a teacher's computer, **Hand in** sends the work to the Parent or Teacher area → **Student work**, where it's graded by clicking a level for each rubric criterion (or a percent when there's no rubric), with a comment and optional notes per criterion, or sent back for another draft. A grade is saved as graded work on the student's records (one per assignment, replaced on regrading), so it counts in the course grade's "graded work" part. A student on their own device in a class hands work in with the class's **Hand in work** file (photos travel inside it). Without a family or a class (the website, or the app before a family is set up) there's no one to hand in to: the student marks the work finished and can print it; work stays on that device.
- **Hours:** in a homeschool family, minutes logged in an activity log are added to the student's time on that course for that day (taken back if the entry is deleted), so they count toward attendance, hours by subject and the state's required hours. Time on a writing or lab screen counts like any study screen.
- **Portfolio:** handed-in writing (with its grade, rubric levels and comment), labs (data tables, answers, photos) and activity-log totals with pictures of work print under their course in the portfolio report.
- The course checker reports unknown or repeated ids, rubrics with fewer than two levels or duplicate points, missing prompts, labs without safety notes, materials, steps or anything to record, adult steps in a lab not marked `adult`, tables without columns, an activity log without types, and assignment blocks that link missing items or can't be read.

## Maps

A map block draws an interactive map: shaded regions, labeled points, routes with arrows and a key. Learners can zoom (+ / − buttons or keys), drag to pan when zoomed in, and point at a place (or Tab to the map and move with the arrow keys) to see its name. The title, the key (each group with its places) and the caption are plain text in the page, so the map reads without the picture, in print and to screen readers.

````markdown
```map
base: us
title: The Louisiana Purchase (1803)
view: fit
region: Arkansas, Missouri, Iowa | All of the state
region: Montana, Wyoming, Colorado | Part of the state
point: St. Louis | 38.63, -90.20
route: Lewis and Clark | 38.63, -90.20; 47.30, -101.03; 46.13, -123.88 | Lewis and Clark's route
caption: The United States bought this land from France.
```
````

One setting per line (`key: value`; parts separated by `|`); lines starting with `#` are ignored. The block must start at the beginning of a line.

| Line | Meaning |
|---|---|
| `base:` | `world` (countries, Natural Earth 1:110m; Antarctica only when the map names it), `us` (the 50 states and DC; Alaska and Hawaii as insets) or `none` with your own `geojson:` or `svg:`. Default `world`. |
| `title:`, `caption:` | Shown above and below; Markdown with math. A caption can run over several lines. |
| `region: names \| group` | Shades places (comma-separated). Regions, points and routes with the same group share a color and a line in the key (up to 6 groups); without a group they're shaded in the accent color. |
| `point: name \| lat, lon \| group` | A dot with its name. Positions are latitude, longitude in degrees (south and west negative), or `39.74N, 104.99W`. |
| `route: name \| lat, lon; lat, lon; … \| group` | A line with an arrow at the end (long routes follow the curve of the Earth). `line:` is the same without the arrow, dashed (borders, fronts). |
| `label: text \| lat, lon` | Free text on the map (oceans, deserts). |
| `view:` | What the map opens on: `fit` (everything marked), place names (`view: France, Spain`) or two corners (`view: 30, -15 to 55, 20`). Default: the whole base map. |
| `labels:` | `on` writes the names of shaded regions on the map; `all` writes every region's name. Points are always labeled. |
| `projection:` | `equal-earth` (world default), `albers-usa` (us default), `mercator` (default for GeoJSON) or `plain`. |
| `geojson:` | Your own shapes: a GeoJSON FeatureCollection (on the following lines, or a `data:` URL). Each feature's `properties.name` is its place name. With `projection: plain` coordinates are x, y in your own units. |
| `svg:` | Your own drawing (on the following lines, or a `data:` URL): every `path`, `polygon`, `rect`, `circle` and `ellipse` with an `id`, `data-name`, `aria-label` or `<title>` becomes a named place; unnamed shapes are drawn as background. Only the shapes are read (no styles, scripts or text), and positions for points and routes are x, y in the SVG's units. Transforms aren't applied. |

- Place names match without regard to capital letters, accents or a leading "the". US states also match their two-letter abbreviations (`CO`); countries match common names (`USA`, `UK`, `Ivory Coast`, `Burma`, `Czech Republic`, `DR Congo`). The world map's names: `United States`, `Democratic Republic of the Congo`, `Republic of the Congo`, `Bosnia and Herzegovina`, `North Macedonia`, `Eswatini`, `South Sudan` and so on (Natural Earth's short forms are spelled out).
- The shapes load only when a map is shown (about 40 KB compressed for each base map).
- The course checker reports unknown lines, bad positions, names that aren't on the map, points outside it and unclosed blocks.

## Timelines

````markdown
```timeline
title: Ancient Rome
era: 509–27 BCE | Republic
era: 27 BCE – 476 CE | Empire
event: c. 753 BCE | Rome is founded (the traditional date) | Rome
event: 264–146 BCE | The Punic Wars | Wars
event: March 15, 44 BCE | Julius Caesar is killed | Rome
caption: There was no year 0: 1 BCE is followed by 1 CE.
```
````

- `event: date | text | category` and `era: range | name | category` (category optional; up to 6 get their own colors and a key). Eras are periods drawn as bands above the line. Text is Markdown with math. `title:` and `caption:` as for maps.
- **Dates:** `1776`, `July 4, 1776`, `4 July 1776`, `July 1776`, `1776-07-04`, `44 BCE` (or BC; `CE`/`AD` optional), `AD 476`, `c. 3000 BCE` (or ca., circa, about), `1960s`, `15th century`, `5th century BCE`, `65 million years ago`, `3.5 billion years ago`, `10,000 years ago`. **Ranges:** `1861–1865`, `1861-1865`, `1914 to 1918`, `27 BCE – 14 CE`; `753–509 BCE` makes both ends BCE. The date is shown exactly as written.
- Events are listed oldest first whatever order they're written in. On screens at least 520 px wide the timeline runs across the page with + / − / Fit zoom buttons and sideways scrolling (labels are stacked so they never overlap); on narrower screens, in print and to screen readers it's an ordered list.
- The course checker reports dates it can't read, ranges that end before they start, eras without a range, missing text and unclosed blocks.

## Simulations

````markdown
```sim projectile
title: How far does it go?
speed: 20
angle: 30 [5, 85]
fixed: gravity
caption: Find the angle that sends the ball farthest.
```
````

The word after ```` ```sim ```` is the kind. Each line sets a setting's starting value, optionally with a narrower slider range in `[min, max]`; `fixed:` hides settings the learner shouldn't change; `title:` (default: the kind's name) and `caption:` as above. Every simulation has sliders, live readouts, a picture and a graph; nothing moves until Play. Play/Pause, Step and Reset are real buttons, sliders work with the arrow keys, and screen readers hear a one-sentence summary when a run ends, pauses or steps, or a setting changes. With the system's "reduce motion" setting, Play becomes Run (jumps ahead and draws the graph at once) and the circuit and gas pictures stay still.

| Kind | Settings (default, range) | Shows |
|---|---|---|
| `projectile` | `speed` m/s (20, 1–50), `angle` ° (45, 0–90), `height` m (0, 0–50), `gravity` m/s² (9.8, 1–25) | The path as height against distance; time, distance, height, speed, highest point, landing distance. |
| `pendulum` | `length` m (1, 0.1–5), `angle` ° (20, 1–170), `gravity`, `damping` per s (0, 0–1) | The swing (solved exactly, not with the small-angle shortcut) and angle against time; the period from 2π√(L/g) and as measured. |
| `circuit` | `voltage` V (9, 1–24), `r1`, `r2` Ω (10, 20; 1–100), `r3` Ω (0 = none), `layout`: `series` or `parallel` | The circuit with moving charges (Show the motion), total resistance, current, each resistor's current and voltage, power; current against voltage. |
| `gas` | `temperature` K (300, 50–1000), `volume` L (25, 1–50), `amount` mol (1, 0.1–3), `graph`: `volume` or `temperature` | Particles in a box; pressure from PV = nRT in kPa and atm; pressure against volume (Boyle) or temperature (Gay-Lussac). |
| `population` | `model`: `predator-prey` (rabbits and foxes: `prey` 40, `predators` 9, `birth` 0.6, `catch` 0.025, `gain` 0.01, `death` 0.5) or `logistic` (`start` 10, `rate` 0.5, `capacity` 500) | Numbers over time (Lotka–Volterra or logistic growth). |

The course checker reports unknown kinds and settings, values outside their range and bad choices.

## Code exercises

For Computer Science: students write and run Python or JavaScript in the app, and tests check it. Each block or exercise picks its language. `samples/demo-code-course.json` shows every piece (import it from the Library).

### Runnable examples in lessons

````markdown
```code python
name = input("What is your name? ")
print("Hi", name + "!")
--- input ---
Ada
```
````

- The info string is the language (`python` or `py`, `javascript` or `js`), optionally followed by `readonly` (can be run, not edited). The block must start at the beginning of a line.
- The page shows the code in an editor with a **Run** button, **Start over** after an edit, and the output under it. Edits are kept on this device (per student) until Start over.
- A program that uses `input()` (or `prompt()` in JavaScript) gets a "Typed input" box: one line per question the program asks. Lines after a `--- input ---` line in the block fill it in to start with.
- Without JavaScript (printed or prerendered pages) the block is plain code. Other fenced blocks (```` ```python ````, etc.) stay plain code that can't be run. Code in blocks and in `code spans` is never read as math.
- The course checker reports a missing or unknown language, unknown options, an empty or unclosed block, and code that doesn't compile (JavaScript always; Python when the checking computer has python3).

### Graded exercises (question type `"code"`)

```json
{
  "id": "py-double",
  "type": "code",
  "topic": "Functions",
  "stem": "Write a function `double(n)` that **returns** twice `n`.",
  "code": {
    "language": "python",
    "function": "double",
    "starter": "def double(n):\n    pass\n",
    "solution": "def double(n):\n    return n * 2\n",
    "tests": [
      { "args": [4], "expect": 8 },
      { "args": [-3], "expect": -6, "hidden": true },
      { "name": "Typing Ada", "stdin": ["Ada"], "stdout": "Hello, Ada!" }
    ],
    "hints": ["Multiply `n` by 2.", "Use `return`, not `print`."],
    "timeLimit": 5
  },
  "explanation": "Optional, shown after checking like any question's."
}
```

- `stem` is Markdown (code spans, bold, lists), unlike other question stems. `choices` and `answer` are left out (or `[]`).
- `language`: `"python"` or `"javascript"`. `starter`: the code the student starts from. `solution`: the model solution, required by the checker; it's shown after a correct answer, or with **Show a model solution** after a wrong one (never before checking, never during a timed exam; the results page shows it).
- `tests` (at least one, and at least one not hidden). Every test runs the student's whole program from the top, in a fresh start:
  - **Call test:** `args` (a list, `[]` for none) calls the function named by `function` (or the test's own `call`) and compares what it returns with `expect` (any JSON: numbers, text, `true`/`false`, `null` = Python `None`, lists, objects/dicts). Numbers may differ by tiny rounding errors; `tolerance` allows more. Python tuples count as lists and sets as sorted lists.
  - **Output test:** `stdout` is what the program must print. Trailing spaces at line ends and blank lines at the end don't matter; everything else does. Python's `input("prompt")` prints its prompt (without the typed text), so include prompts in `stdout`, or have the exercise use `input()` without one.
  - A test may have both (a function that prints). `stdin` (a string, or a list of lines) is the typed input for `input()` (and JavaScript's `input()`/`prompt()`), for either kind.
  - `hidden: true`: the student sees only how many hidden tests passed. `name`: what the test is called in the results (default: the call, like `double(4)`, or "Output").
- `hints` (optional): shown one at a time on request (not in timed exams). Markdown.
- `timeLimit` (optional, 1–30 seconds, default 5): how long each test may run before it's stopped as an endless loop.
- The student presses **Run tests** as often as they like (each test shows passed/failed, expected and actual values or output, and errors with the line number and a plain-language tip; Python errors show only the student's own lines), or **Run code** to just run the program with their own typed input. **Check answer** hands in the code as of the last test run; it's right when every test passed. Editing after a run means running the tests again before Check answer works. The answer saved with the session is `[code, stamp]`, the stamp recording the last run's result for exactly that code, so resume and results work like other questions. Drafts are also kept on the device per question.
- Exercises work in practice, lesson and module quizzes, and timed exams (no hints or solution there; a test run still shows which visible tests pass). Warm-ups and the "Missed questions" notecards skip them. Live rooms and community courses don't have them.
- JavaScript runs in a Web Worker started for each run, with the network and the app's saved data removed; Python runs in Pyodide in its own worker, downloaded (about 6 MB, once, then cached) the first time Python runs or a Python exercise opens. Only Python's standard library is available. Desktop and website both load Pyodide from jsDelivr at a pinned version (`src/lib/codeRun.ts`).
- The course checker runs every exercise's model solution against its tests and reports any failure, and reports starter code that already passes every test. JavaScript runs in Node; Python runs with the checking computer's python3 (skipped if it has none), using the same test harness as the app.

## Glossary

```json
{ "term": "Earnest money", "definition": "Deposit made by a buyer…", "aliases": ["EM"], "topic": "Contracts" }
```

## Quick-reference sheets

```json
{ "id": "formulas", "title": "Math formulas", "body": "Markdown, usually tables." }
```

Sheets print cleanly from the app.

## Reader texts

`texts` is the course's library: books, poems, plays and primary sources read in the app's reader (the **Reading** tab, which also lists the `readingList` books to find elsewhere under "More to read").

```json
"texts": [{
  "id": "lamplighter",
  "title": "The Lamplighter's Last Round",
  "author": "A. Writer",
  "date": "1894",
  "kind": "prose",
  "lang": "en-US",
  "subject": "English language arts",
  "about": "Markdown introduction, shown in the library and under **About this text**.",
  "source": "Edition used, and why it's in the public domain.",
  "lineNumbers": 5,
  "glossary": [{ "term": "lamplighter", "definition": "A person who lit the gas street lamps." }],
  "sections": [
    { "id": "ch1", "title": "The Ladder", "body": "Markdown…", "questions": ["r-1", "r-2"] }
  ]
}]
```

- `id`, `title` and at least one section are required; section ids must be unique within the text. Keep ids stable: the student's place, reading time and finished parts are keyed on them.
- `kind`: `prose` (default) and `document` are Markdown, like lessons (pictures, math, tables, glossary links). `poem` and `play` are laid out line by line: each line of `body` is a line of the text, a blank line starts a new stanza (or speech), leading spaces indent, and every `lineNumbers`-th line (default 5; `0` for none) is numbered in the margin. In a play, a line in capitals ending in a period (`HAMLET.`) is a speaker, and a line wrapped in `*…*` or `[…]` is a stage direction; neither is counted, as in printed editions. A `#` line is a heading in both.
- Footnotes in any kind: `[^1]` in the text and a `[^1]: note` line (indented lines continue it). The notes are numbered in the order they're first used, open in a pop-up from the marker, and are listed under the section.
- `glossary`: words explained for this text only. `[[term]]` links look here first, then in the course glossary.
- `questions`: reading questions after the section, ids from the course's question bank (the biggest one, as for lesson quizzes). They run as practice (answers and explanations shown, recorded like any practice), then return to the text.
- `lang` sets the text's language (for screen readers and read-aloud); the default is the course's language, else English. `subject` is the subject for the homeschool reading log (default English language arts, or World languages in a language course).
- The reader follows the Display settings (theme, reading width, text size), remembers the part and the paragraph or line at the top of the screen, and has **Read aloud** (the device's voice, paragraph by paragraph from where you are, highlighting each) when a voice exists for the language. Reading time counts only while the window is visible and the student scrolled, typed or clicked in the last four minutes (or read-aloud is playing); it's saved to progress (`progress.reading`, and the day's activity, so a minute of reading keeps a streak) and, in homeschool families, to the student's study time like other study screens. "I've read this part" marks a section; when every section is read the text is finished, and a homeschool student's reading log gets the book (title, author, date, subject, minutes read in the app). The parent can edit or delete the entry; reading it again updates the minutes only.
- Texts live in the course file, like lessons, so a course stays one signed file that works offline. Only the open section is rendered, so a long book is fine; a large library is better as a course of its own (a course is the unit of download).
- Copyright: only public-domain texts (in the US, as of 2026, works published in 1930 or earlier; a later edition or translation can still be under copyright, so check the one you use) or texts you have the right to publish. Say which in `source`.
- The course checker reports missing ids or titles, repeated ids, empty or untitled sections, unknown kinds, reading questions that aren't in the bank, footnotes without a note (and notes never used), and checks the math in every section.
- `samples/demo-reader.json` shows a story, a poem, a play scene and a document-style letter (all sample texts written for Erudior).

## Listening and speaking

Language courses (and any course with spoken content) can use sound in three places: words, lessons and questions. Sound is a recorded clip when the course has one, otherwise the device's own voice (text-to-speech) for the course's `language.tts`. Clips are embedded like pictures, as `data:audio/…;base64` URLs (mp3 is the safest format; m4a/aac, ogg/opus, wav, webm and flac also work), at most 400 KB each.

**Words:** a vocabulary item can have `"audio": "data:audio/mpeg;base64,…"`, its recorded pronunciation. (Latin and Greek: clips per pronunciation scheme and how the voice follows the switch are in [Latin and Greek](#latin-and-greek).) The 🔊 buttons and the automatic playback after a recall card use it in place of the device's voice.

**Dialogues** play line by line with speaker labels and translations:

````markdown
```dialogue lang=de-DE
# Im Café
Kellner: Guten Tag! Was möchten Sie trinken?
= Hello! What would you like to drink?
audio: data:audio/mpeg;base64,…
Anna: Einen Kaffee, bitte.
= A coffee, please.
```
````

- `Name: text` starts a line (the name is up to 40 characters, before the first colon). `= …` is the translation of the line above, and `audio: data:audio/…` its recorded clip. A `# …` first line is the title. Other lines continue the text (or translation) above, so long lines can wrap. Lines and translations are Markdown with math and glossary links.
- `lang=…` (optional) sets the voice; the default is the course language. The text is marked with that language for screen readers.
- The student can play one line (🔊) or **Play all** (in order, with a short pause between speakers, and **Stop**), **Hide the words** to listen first, and turn **Translations** off. The line being played is highlighted.

**Speaking practice** is a list of phrases to say:

````markdown
```speak lang=de-DE
# Introduce yourself
Ich heiße Anna.
= My name is Anna.
audio: data:audio/mpeg;base64,…
Wie heißt du?
= What's your name?
```
````

- Every line is a phrase (colons are fine), with optional `= translation` and `audio:` lines after it.
- Each phrase has **Listen**, **Slower**, **Record yourself** (then **Stop recording**), **Your recording**, **Compare: model, then you**, **Keep a copy** and **Delete recording**. There's no automatic scoring: students compare by ear and try again. Recordings stay on the device: they're held in memory while the page is open and dropped when the student records again, deletes it, or leaves the page, unless they keep a copy (saved as a file they choose; never uploaded). Recordings stop after three minutes.
- Without a microphone, or when it isn't allowed, the student gets a plain explanation and can still listen and repeat out loud; on a device that can't record at all, the Record button is hidden with a note.

**Listening questions:** any question can have `audio` (see BANK_FORMAT.md): "pick what you heard" (choice) or dictation (`text`).

Without JavaScript (printing, prerendered pages) dialogues and phrases show as text with their translations. The course checker reports unknown options, lines without a speaker, translations or audio before the first line, repeated translations, audio that isn't an embedded `data:audio` URL, clips over 400 KB, empty and unclosed blocks, and listening questions without `text` (or without a voice language). `samples/demo-listening.json` shows all of it (its clips are made with a computer voice, espeak-ng; real courses should use recordings of native speakers).

## Spanish and French

Courses with `"language": { "code": "es" }` or `"fr"` check typed words like German, with their own leniencies:

- **Nouns** are written with their article (`el perro`, `la casa`; `le chien`, `l'école`). Leaving the article out gets another try ("Include the article"); a wrong article (`la perro`) is wrong. French `le école` or `la école` gets another try with a note that le and la become l' before a vowel.
- **Accents** are part of the spelling. The same letters without them (`cancion`, `nino`, `fenetre`, `coeur`) get another try with a note pointing to the accent buttons (`keys`), never a miss.
- Spanish ¿ ¡ and French « » are ignored, curly apostrophes count as straight ones, and a space after an elided word (`l' école`, `j' aime`) is ignored.

## Japanese

Language courses with `"language": { "code": "ja", "tts": "ja-JP", "ime": "ja", … }` get Japanese support (demo: `samples/demo-japanese.json`; walkthroughs `scripts/japanese-walkthrough.mjs` and `scripts/build-walkthrough.mjs`).

- **Typing.** `"ime": "ja"` turns on the built-in romaji → kana converter wherever the learner types Japanese (vocabulary recall cards and `text` question blanks): `neko` → ねこ, `kippu` → きっぷ, `nn` or `n'` → ん (a trailing `n` becomes ん on Enter or when leaving the box), `-` → ー, `,` `.` → 、。, `xtu`/`ltu` → っ and `xa`, `xya`… → small kana. Capital letters give katakana (`TAKUSHI-` → タクシー), as does the ひらがな/カタカナ switch on vocabulary cards. A Japanese keyboard on the learner's device still works (the converter leaves kana and kanji alone and waits while the keyboard is composing).
- **Furigana.** Write `{漢字|かんじ}` anywhere in lesson text, reference sheets, notecards, question stems, choices and explanations, and vocabulary examples and notes. It becomes `<ruby>` with the reading above the kanji. The base must contain a kanji and the reading must be kana (the checker enforces both in Japanese courses); other braces, such as set notation, are left alone. Put furigana only over the kanji: `{食|た}べる`, `お{茶|ちゃ}`. A **Furigana on/off** switch on Japanese lessons, quizzes and vocabulary hides every reading (the setting is per device); hidden readings keep their space so lines don't jump. Read-aloud reads the kanji, not the reading.
- **Vocabulary.** `term` is the word as normally written (kanji where the level expects it, else kana; plain text, no furigana markup). `reading` is its kana reading, required when `term` has kanji. Vocabulary cards put the reading over the kanji automatically. On English → Japanese cards both the written form (typed with a device keyboard) and the kana reading are accepted; typing the reading of a kanji word shows "Written with kanji: …". Hiragana for a katakana word, or the reverse, and leftover romaji get another try instead of a miss. Use `"directions": ["meaning"]` for items that make no sense to type from English (single kana: the converter would type them for the learner).
- **Sentence builders.** A `"type": "build"` question (see [BANK_FORMAT.md](BANK_FORMAT.md#sentence-builders)) has the learner put word tiles in order. In a Japanese course the tiles join without spaces (no `joiner` needed) and can carry furigana: `"tiles": ["{私|わたし}は", "お{茶|ちゃ}を", "{飲|の}みます"], "punctuation": "。"`. List other natural word orders in `accept`.
- **Pitch accent.** Standard (Tokyo) pitch accent is written as the number of the mora after which the pitch drops: `0` flat (*heiban*: low, then high to the end and onto a following particle), `1` high first mora then low (*atamadaka*), `n` low, high up to mora `n`, then low (*nakadaka*), and `n` = the word's mora count for a drop after the last mora, so a following particle is low (*odaka*). Morae are counted on the kana: small ゃゅょぁぃぅぇぉゎ belong to the kana before them (きょう = きょ・う, 2), while っ, ん, ー and long vowels are morae of their own (がっこう = 4, コーヒー = 4).
  - On a word: `"pitch": 2` (橋 はし), or a list when several are standard, main one first: `"pitch": [0, 2]`. It applies to `reading` (or to `term` for a kana-only word). The checker requires whole numbers from 0 to the reading's mora count, no repeats, and reports `pitch` in courses that aren't Japanese.
  - In text (lessons, questions, examples, notes…): put the accent after the furigana reading, `{橋|はし:2}`, or mark a kana-only word with `[はし:0]`, `[タクシー:1]`. Plain `{漢字|かんじ}` is unchanged; `[[glossary]]` links, Markdown `[links](…)` and brackets holding anything but kana and a number are left alone. The checker reports an accent outside 0…morae and kanji inside `[…:n]` (write `{漢字|かな:n}` instead).
  - Display: a line over the high morae with a short tick where the pitch drops (after the last mora for odaka; no tick for flat words). In `{橋|はし:2}` the accent is drawn over the furigana, so hiding furigana hides it too. Vocabulary cards show the accent on the reading after answering (on the word itself for kana-only words), and the word lists show the accented reading under each word with kanji. Screen readers hear the accent in words ("pitch: drop after the 2nd mora", "pitch: flat"); the marks are CSS only. A **Pitch accent on/off** switch next to the furigana switch hides every mark (per device). Read-aloud, search and answer checking ignore the markup (`[はし:0]` is read and matched as はし), and answers are never graded on accent.
- **Answers in `text` questions.** When an accepted answer is Japanese, spaces, Japanese punctuation (。、「」・), full-width/half-width differences and furigana markup are ignored when comparing. List every acceptable written form (`["みず", "水"]`).
- **Writing.** `` ```trace `` blocks trace kana and the jōyō kanji stroke by stroke (see [Tracing letters](#tracing-letters)); kanji stroke order comes from KanjiVG.
- **Fonts.** Japanese uses the device's Japanese fonts (Hiragino, Yu Gothic, Meiryo, Noto Sans CJK…); no CJK font is bundled. Japanese text is never italicized, even when it's in `*italics*` to mark the language.

## Chinese

Mandarin courses opt in with `"language": { "code": "zh", "name": "Chinese", "tts": "zh-CN", "ime": "zh", … }` (demo: `samples/demo-chinese.json`). Courses are written in simplified characters.

- **Pinyin markup.** Write `{汉字|hàn zì}` anywhere furigana works (lesson text, reference sheets, notecards, question stems, choices and explanations, glossary definitions, vocabulary examples and notes). It becomes ruby with **one syllable over each character**. Rules (the checker enforces them in Chinese courses):
  - The base is Han characters only. Keep digits, Latin letters and punctuation outside the markup: `3{个|gè}`, `{你好|nǐ hǎo}！`.
  - The reading is Hanyu Pinyin with tone marks (ā á ǎ à; the neutral tone has no mark: `{谢谢|xiè xie}`), one syllable per character, **separated by spaces** (an apostrophe or hyphen also separates: `{西安|Xī'ān}`). Unspaced pinyin (`nǐhǎo`) is not accepted, so a reading always splits one way. Capitals are fine (`{中国|Zhōng guó}`); write ü, not v.
  - Tone numbers (`ni3 hao3`) are reported, with the marked spelling suggested.
  - Erhua: a syllable ending in -r covers a following 儿, `{一点儿|yì diǎnr}`; where 儿 is read on its own, give it its syllable (`{女儿|nǚ ér}`).
  - Braces whose base has no Han characters (set notation, math) are left alone; markup that doesn't fit the rules shows as written.
- **Vocabulary.** `term` is the word in simplified characters (plain text, no markup); `reading` is required: its pinyin with tone marks, syllables separated by spaces (`"term": "你好", "reading": "nǐ hǎo"`). The checker requires one syllable per Han character (characters such as the OK in 卡拉OK get none). Vocabulary cards and word lists put the pinyin over the characters; it isn't repeated under the word.
- **Typing.** `"ime": "zh"` turns on pinyin typing where the learner types Chinese: vocabulary recall cards (English → Chinese) and `text` question blanks whose accepted answers are pinyin. A tone number after a syllable becomes its tone mark as it's typed: `ni3hao3` → nǐhǎo, `lv4` or `lu:4` → lǜ, `5` or `0` → neutral (no mark). The mark goes on a or e, else the o of ou, else the last vowel (`liu2` → liú, `gui4` → guì). Marks typed directly, and characters from a Chinese keyboard on the device, are left alone (the converter waits while the keyboard is composing). Blanks whose answers are characters get no conversion.
- **Grading.** Recall cards accept the characters (`term`, or an `alt` written in characters) or the pinyin (`reading`, or a pinyin `alt`). Pinyin needs the tones; spacing, capitals, apostrophes, `v` or `u:` for ü, ü written after j q x y, and tone numbers instead of marks don't matter (`Nǐ Hǎo`, `nǐhǎo` and `ni3hao3` all match `nǐ hǎo`). Right syllables with a wrong or missing tone get one more try ("Check the tones" / "Add the tones", the answer not shown); a second miss counts, with "Check the tones: nǐ hǎo". `lu` for `lǜ` is a different word, not a tone slip. In `text` questions a pinyin answer (one with tone marks) is compared the same way, and a tones-only miss shows "Check the tones: …" after checking. Characters are compared exactly, ignoring spaces and punctuation.
- **Pinyin on/off.** A switch on Chinese lessons, quizzes and vocabulary hides every pinyin reading (per device, like the furigana switch; the two are separate). Hidden readings keep their space so lines don't jump.
- **Tone colours.** A second switch, off by default (per device), colours each character and its syllable by tone: 1 red, 2 green, 3 blue, 4 purple, neutral grey. The colours are set for every theme (light, sepia, dark, dim, high contrast) with at least 4.5:1 contrast on the page backgrounds (7:1 in high contrast); the tone marks always carry the tone too, and while colours are on, screen readers hear each tone in words ("你 (tone 3)").
- **Simplified / Traditional.** Courses are written in simplified characters. A third switch (per device; off = Simplified) shows the whole course in traditional characters: Taiwan character forms with mainland vocabulary (OpenCC `s2tw`, never `s2t` or `s2twp`; 台 stays 台). Lessons, questions, choices, explanations, vocabulary, notecards, glossary, reference sheets, the reading list and course titles all convert; pinyin, ids and topics don't. The fonts switch to the TC families. The switch shows on courses whose `language` has a `traditional` table.
  - **The table.** `language.traditional` is made by the courses build (content/languages/zh_script.py in the courses repo; `python3 content/languages/zh_script.py course.json` prints one for a course file): `{"chars": {"发": "髮", …}, "phrases": {"出发": "出發", …}, "alone": {"钟": "鐘"}, "overrides": {…}}`, covering only the course's own characters. The app converts each Han run (Han characters as shown, pinyin readings skipped, so `{头|tóu}{发|fà}` is one word) with the longest `phrases` entry first, then `alone` (a run of one character), then `chars`. `overrides` repeats what the author set, for the checker.
  - **Overrides** (course folder `traditional.yaml`, on top of the shared content/languages/chinese-scripts/traditional.yaml): `words: {衣服干了: 衣服乾了}` (in this word or phrase), `alone: {只: 隻, 钟: 鐘, 干: 干}` (this character when it stands alone: a character list, a one-character word), `chars: {系: 係}` (this character everywhere no word covers), `forms: {臺: 台}` (a form OpenCC gives, replaced everywhere; shared), `ok: [后, 以后]` (OpenCC's form confirmed, a character everywhere or a word in that word). The build warns about every word with a one-to-many character (发 干 后 里 面 只 钟 台 系 冲 当 历 几 周 …, chinese-scripts/one-to-many.txt) that no override or `ok` confirms.
  - **Vocabulary** may give `trad`, the term in traditional characters, character for character (`"term": "钟", "trad": "鐘"`). It's shown in Traditional, and becomes a `words` (or, for one character, `alone`) override unless traditional.yaml says otherwise.
  - **Notecards** may give their own traditional text, `"trad": {"front": "鐘", "back": "clock · radical 金 · 20 strokes"}` (either or both). A card with `trad` shows it in Traditional and isn't converted (a side it doesn't give shows as written); cards without it convert.
  - **`{=…=}` never converts.** For text about the simplified forms themselves (radicals like 讠 纟, "simplified 发 stands for 發 and 髮", component notes and stroke counts). It can span a whole section: put `{=` and `=}` on lines of their own around it. It can hold pinyin markup (`{={学|xué}=}`) but not another `{=…=}` or `{+…+}`.
  - **`{+…+}` always shows traditional**, in both scripts. A new character with its traditional form beside it: `simplified {={卖|mài}=} · traditional {+{卖|mài}+}` reads "simplified 卖 · traditional 賣" whichever script is on.
  - **Trace blocks follow the learner's script**, even inside `{=…=}`: in Traditional each character is converted on its own (`alone`, then `chars`), or the block gives its traditional characters, one for each: `` ```trace trad=鐘錶 `` over `钟表`.
  - **Answers in either script count**: recall cards accept the term, its `trad` and the other script's form; `text` answers accept both scripts and show the answer in the learner's script.
  - **Checks.** The build stops when OpenCC would change a text's length or a word needs two forms; the course checker (tests/check-course.mts, OpenCC via `opencc-js`) checks that the app's conversion of every text, in both scripts, equals OpenCC `s2tw` plus the overrides (text in `{=…=}` excepted), and reports unbalanced markup and trace `trad=` of the wrong length.
- **Read-aloud, search and answers.** Read-aloud and the speak buttons read the characters (the zh-CN voice), never the pinyin. Search finds both characters and pinyin. Answer checking ignores the markup: an accepted answer `{中国|Zhōng guó}` matches 中国, and spaces and Chinese punctuation are ignored as for Japanese.
- **Writing.** `` ```trace `` blocks trace hanzi stroke by stroke: the HSK 1–9 characters, simplified and traditional, in mainland stroke order (Make Me a Hanzi; see [Tracing letters](#tracing-letters)).
- **Fonts.** Chinese uses the device's fonts (PingFang SC/TC, Microsoft YaHei/JhengHei, Noto Sans CJK SC/TC…); no CJK font is bundled. Chinese is never italicized. Line breaks inside a paragraph join Chinese text without a space.

- **Tones.** `type: "tone"` questions ask for the tones of a syllable or word ([BANK_FORMAT.md](BANK_FORMAT.md#tone-questions)), and `language.tones` makes tone practice from the vocabulary ([Tone drills](#tone-drills)).

## Tone drills

Chinese courses can turn on tone practice made from their vocabulary: the app says a word with the device's Mandarin voice (from its characters, never the pinyin), and the learner picks the tone of each syllable (keys 1–4, 5 for neutral). Words of one syllable and tone pairs (two syllables) are drilled by default.

```json
"language": { "code": "zh", "name": "Chinese", "tts": "zh-CN", "ime": "zh", "tones": { "max": 2, "round": 10 } }
```

| Field | Meaning |
|---|---|
| `tones` | `true` or an object: turns tone practice on (Chinese courses only). |
| `tones.lesson` | The lesson that opens tone practice (e.g. the course's tones lesson); none: open from the start. `tones.from`: that lesson is in an earlier course. |
| `tones.max` | Longest word drilled, in syllables, 1 to 4 (default 2: single syllables and tone pairs). |
| `tones.round` | Prompts per round, 1 to 100 (default 10). |

- **Which words.** Vocabulary items whose `term` is Han characters with a valid `reading` of 1 to `max` syllables. Single characters that voices often misread alone (polyphones such as 好 了 行 乐 长 还, and lone neutral tones such as 吗) are skipped; they're fine inside words. A word's recorded `audio` plays instead of the voice.
- **Where.** A **Tones** panel on the Vocabulary tab starts a round from the words of every finished lesson (no word repeats in a round; words with the tones the learner misses most come up more), and shows accuracy per tone. Each lesson with drillable words gets a **Practise the tones** button next to "Practice these words", for that lesson's words at any time (once tone practice is open).
- **Grading and feedback** are as for tone questions: every syllable right, third-tone sandhi accepted as heard, then the marked pinyin and the pattern. The first answer to each word counts toward each tone's accuracy (saved with the conjugation tallies, keys `zh:tone-1` … `zh:tone-0`); misses come back later in the round as practice.
- **No Mandarin voice.** The round still runs: each item is labelled "From memory (no Mandarin voice)", shows the characters and the toneless pinyin, and asks for the tones the learner remembers, with a hint on adding a Chinese voice in the device's speech settings. Accuracy is counted the same way.
- The checker reports `tones` in a non-Chinese course, unknown fields, `max` or `round` out of range, an unknown `lesson`, and a course with no word that can be drilled.

## Latin and Greek

Latin (`"code": "la"`) and Ancient Greek (`"code": "grc"`) courses get typing helpers, answers where diacritics are optional, dictionary entries on words, and a switch between two pronunciations. Demo: `samples/demo-classical.json` (a Latin course with a Greek lesson); walkthrough `scripts/classical-walkthrough.mjs`; tests `tests/classical.test.mts`.

```json
"language": {
  "code": "la", "name": "Latin", "level": "Latin I", "ime": "la",
  "keys": ["ā", "ē", "ī", "ō", "ū", "ȳ"],
  "pronunciations": [
    { "id": "restored", "label": "Restored classical" },
    { "id": "ecclesiastical", "label": "Ecclesiastical" }
  ]
}
```

```json
"language": {
  "code": "grc", "name": "Ancient Greek", "level": "Ancient Greek I", "ime": "grc",
  "pronunciations": [
    { "id": "restored", "label": "Restored Attic" },
    { "id": "modern", "label": "Modern Greek" }
  ]
}
```

| Field | Meaning |
|---|---|
| `language.code` | `la` or `grc`. Every question of the course is checked with diacritics optional (each question gets `"lang"` set to the code when it's loaded; see below). |
| `language.ime` | `"grc"`: Beta Code typing (below). `"la"`: `a_` → ā (optional, below). |
| `language.keys` | Buttons under typing boxes. Latin: `["ā", "ē", "ī", "ō", "ū", "ȳ"]`. Greek courses need none: the Greek buttons are built in. |
| `language.pronunciations` | The pronunciations the learner can pick: a list of `{ "id", "label" }`, at least two, ids unique, lower-case letters, digits and hyphens. **The first is the default.** The engine knows how to voice `restored` and `ecclesiastical` (Latin) and `restored` and `modern` (Greek); see Audio. |
| `language.tts` | Leave it out (or set it to `la` / `grc`). The voice then follows the pronunciation switch; another value (such as `it-IT`) bypasses it, and the checker reports it. |

### Typing Greek (Beta Code)

`"ime": "grc"` turns on a converter wherever the learner types Greek: vocabulary recall cards, conjugation drills, and `text` blanks whose accepted answers are in Greek letters (a blank whose answers are English or Latin is left as typed). Letters follow TLG Beta Code:

| Type | a | b | g | d | e | z | h | q | i | k | l | m | n | c | o | p | r | s | t | u | f | x | y | w |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Get | α | β | γ | δ | ε | ζ | η | θ | ι | κ | λ | μ | ν | ξ | ο | π | ρ | σ/ς | τ | υ | φ | χ | ψ | ω |

- **Also:** `j` = ξ (as on a Greek keyboard). TLG's `v` (digamma ϝ) is **not** converted: Attic courses don't use it, and a learner who types `v` almost always means ν.
- **Marks** go after the letter, in any order: `)` smooth breathing, `(` rough breathing, `/` acute, `\` grave, `=` circumflex, `|` iota subscript, `+` diaeresis. `a)nh/r` → ἀνήρ, `a/)` → ἄ too, `w)|dh/` → ᾠδή, `r(h/twr` → ῥήτωρ, `tw=| a)nqrw/pw|` → τῷ ἀνθρώπῳ, `i+/` → ΐ. A second mark of the same kind replaces the first (`ἀ(` → ἁ). A mark that can't go on the letter before it (`k)`) stays as typed.
- **Capitals:** type the capital letter (`E(lla/s`), or `*` before the letter as TLG does (`*(ella/s`). The marks can come before the capital (TLG: `*)a`, or `)A`) or after it (`A)`). All three give Ἑλλάς / Ἀ. Note that TLG files are all upper case; here an upper-case letter is a capital.
- **Final sigma** is chosen by position: ς at the end of a word (before a space, punctuation or the end of the box, so also when the answer is submitted), σ inside a word. `s1`, `s2`, `s3` are accepted for TLG compatibility and give the sigma the position calls for (there's no lunate sigma).
- **Punctuation:** `:` gives the raised dot ·; `;` is the Greek question mark.
- **Pass-through:** the converter's own output, and Greek typed on a device's Greek keyboard (polytonic or monotonic, NFC or NFD), are left alone. Output is always NFC.
- **Buttons** under the box: ἀ (smooth breathing), ἁ (rough), ά (acute), ὰ (grave), ᾶ (circumflex), ᾳ (iota subscript), ϊ (diaeresis) and ς. A mark combines with the letter before the cursor into one precomposed character (ἀ + acute → ἄ).
- A Latin course that asks for a Greek answer (a blank or word in Greek letters) gets the same converter and buttons for that box.

### Typing Latin

Macrons are optional in answers, so Latin needs no converter. The course's `keys` (ā ē ī ō ū ȳ) add them with a click. **Keyboard alternative:** with `"ime": "la"`, an underscore after a vowel gives its macron (`puella_` → puellā, `A_` → Ā). An underscore is never part of Latin text, so nothing else changes; it's for learners who want macrons without leaving the keyboard (phones already offer ā on a long press). Courses may leave `ime` out.

### Answers: diacritics optional

In `la` and `grc` courses every typed answer — vocabulary recall and meaning cards, `text` questions (including dictation, a `text` question with `audio`), and conjugation drills — is compared with macrons, breves, accents, breathings, iota subscript and diaeresis ignored, after NFC, with ς/σ, the oxia/tonos forms, ϐ/β, ϑ/θ, the raised dot (U+0387/U+00B7) and the elision apostrophes (’ ʼ ' ᾽ U+1FBD, U+1FBF, U+02BC) unified. Capitals don't matter (unless the question is `caseSensitive`).

- An exact answer is right.
- An answer right only once diacritics are ignored — missing **or wrong** (present but wrong) — is **right, with a note** giving the full spelling: "With macrons: puellā", "With accents: ἀνθρώπου", "With accents and breathings: ἀνήρ", "With iota subscript: τῷ". The note names the kinds of mark that differ (in Greek, Latin-style macrons are "vowel lengths").
- A wrong letter, a wrong ending or another word is wrong.
- Build questions (`type: "build"`) are answered with tiles, not typed, so nothing changes there. Writers never build a choice question whose only difference is a diacritic, except in lessons that teach it.
- Questions carry the answers' language in `"lang"` (`"la"`, `"grc"`). It's set automatically on every question of a `la`/`grc` course; a standalone bank can set it itself. A `text` answer written in Greek letters is treated as Greek even without it.

### Vocabulary

```json
{ "id": "amo", "lesson": "l03", "term": "amō", "dict": "amō, amāre, amāvī, amātum", "pos": "verb", "meanings": ["love", "like"] }
{ "id": "puella", "lesson": "l02", "term": "puella", "dict": "puella, puellae, f.", "gender": "f", "pos": "noun", "meanings": ["girl"] }
{ "id": "aner", "lesson": "l04", "term": "ἀνήρ", "dict": "ἀνήρ, ἀνδρός, ὁ", "gender": "m", "pos": "noun", "meanings": ["man", "husband"] }
```

| Field | Meaning |
|---|---|
| `term` | The headword the learner types (*puella*, *amō*, *magnus*, *ἀνήρ*, *λύω*). |
| `dict` | The full dictionary entry, shown with the word: on both sides of the card (under the word on Latin → English cards, on the back after answering), in the lesson's word list, the Vocabulary tab and search. It must start with the headword (checker). |
| `gender` | `m`, `f`, `n`, or a combination: `m/f` (also written `m, f`, read as `m/f`). Shown in words ("feminine", "masculine or feminine") unless `dict` already ends with the gender (`… f.`). |

**Recall** (English → Latin/Greek) accepts the headword (or an `alt`) **or the full entry**: `amo amare amavi amatum`, `amō, amāre, amāvī, amātum` and `amō amāre amāvī amātum` all match `dict` (punctuation, hyphens and spacing don't matter: `magnus a um` matches `magnus, -a, -um`), with the same diacritic rules and notes. **Meaning** cards (→ English) are checked as in other courses; a Latin or Greek name inside a gloss (*Rōma*) ignores diacritics too.

The Vocabulary tab's **Find a word** box and the app's search (Ctrl+K, which now lists words with their entries) ignore Greek diacritics and Latin macrons: `amare` finds amāre, `λογος` finds λόγος.

A word's recorded `audio` is played for the course's default (first) pronunciation; with another pronunciation picked, the voice reads the word.

### Pronunciation switch

Lessons, quizzes, the Vocabulary tab and the vocabulary and drill runners show a **Pronunciation** selector (when the course lists two or more), with one line under it saying what the audio is and that it's approximate ("Audio: an Italian voice reading respelled text, so it's only approximate."). The choice is kept per language code on the device (`erudior.pron.la`, `erudior.pron.grc`), like the furigana and script switches, so it carries across Latin I–IV.

**Audio.** No device has a Latin or Ancient Greek voice, so the nearest voice reads a respelling (lib/classicalSpeech.ts). Where the device has no matching voice, the listen buttons hide, as for any language. Lessons must describe the sounds in words, IPA and English comparisons, and never claim the audio is exact.

| Scheme | Voice | Text |
|---|---|---|
| Latin `restored` | Italian (it-IT) | Respelled so Italian rules give roughly the classical sounds: c and g hard (ce → che, gi → ghi, sc before e/i → sch), v → u glide (vīnum → uinum), ae → ai, oe → oi, gn → ngn, ph th → p t, y → i, x → cs, h dropped, ti and double consonants kept, macrons dropped. |
| Latin `ecclesiastical` | Italian (it-IT) | Nearly as written: macrons dropped, ae/oe → e, ti before a vowel → zi (not after s, t, x), ph → f, th → t, y → i, j → i. |
| Greek `modern` | Greek (el-GR) | Reduced to monotonic: breathings and iota subscripts dropped, grave and circumflex → acute. |
| Greek `restored` | Italian (it-IT) | Transliterated for an Italian voice: φ θ χ → p t k, η → è, ω → o, υ → u, ει → e, ου → u, αι οι αυ ευ kept, iota subscript silent, γ before γ κ χ ξ → n, rough breathing → h, ζ → sd. Very approximate: no aspiration, no vowel length, no pitch accent. |

Other scheme ids are allowed (for `pron` blocks); their audio is the Italian voice unchanged (Latin) or the Greek voice (Greek). Greek letters quoted in a Latin course are read as Greek.

This applies everywhere the course language is spoken: the 🔊 buttons on words, question `audio` (listening and dictation), and dialogue and speaking blocks.

**Recordings per scheme.** A recording is kept, and can be given per pronunciation:

- Questions: `"audio": { "text": "Cicerō", "src": "data:audio/…", "srcs": { "restored": "data:audio/…", "ecclesiastical": "data:audio/…" } }`. `srcs` maps scheme ids to clips (validated like `src`). With `srcs`, the learner's scheme plays its clip; a scheme without one is read by the voice from `text` (or plays `src` when there's no `text`). Without `srcs`, `src` plays for every scheme, as before.
- Dialogue and speak lines: `audio: data:…` (every scheme) and `audio ecclesiastical: data:…` (that scheme), one per scheme, after the line. Same choice as `srcs`, the line's text standing in for `text`.

### Pronunciation-specific text: ```` ```pron ````

A block whose body is Markdown, shown only when the learner's pronunciation matches:

````markdown
```pron restored
*c* is always hard, as in *cat*: *Cicerō* [ˈkɪkɛroː].
```

```pron ecclesiastical
*c* before *e* or *i* is English *ch*: *Cicerō* [ˈtʃitʃero].
```
````

- The info string is one scheme id from `language.pronunciations`. The body is Markdown (math, glossary links, tables…) but can't hold another fenced block (no `dialogue`, `example`, … inside: put those outside, since audio follows the switch anyway).
- On screen, a block for another scheme shrinks to a small note, "Shown for Ecclesiastical pronunciation. Switch to Ecclesiastical", whose button changes the switch; the block for the active scheme is labelled "Restored classical pronunciation". Printing shows every scheme's blocks, each with its label.
- **Inline**, for a few words inside a paragraph: `{pron=restored}[aɪ̯], like eye{/pron}{pron=ecclesiastical}[e], like bet{/pron}`. Keep each inside one paragraph; it's hidden (not noted) for other schemes, and printed with its scheme's label.
- Search reads every scheme's text; the checker reports a scheme the course doesn't declare, an empty or unclosed block, a nested fence, and an unclosed or nested inline mark. These work in any course that declares `pronunciations`.

### Language attributes and fonts

- Lesson italics and blockquotes get `lang` from the course code (`lang="la"`, `lang="grc"`), as German gets `lang="de"`. Refined by script: in a Greek course, italics in Latin letters (a transliteration, *anēr*) get `lang="grc-Latn"`; in a Latin course, italics in Greek letters get `lang="grc"`. Greek typing boxes are `lang="grc"`.
- **Fonts.** Source Serif 4 has only basic Greek and Public Sans none, so Greek and Greek Extended (U+0370–03FF, U+1F00–1FFF) come from Noto Serif / Noto Sans (fontsource, the Greek subsets only, about 40 KB a style), first in both font stacks with a `unicode-range`, so they load only on pages with Greek letters and polytonic text looks the same everywhere. Greek isn't italicized (course italics mark the language); transliterations are.
- SVG pictures are shown as images, which use the device's fonts: give Greek text a polytonic font in `font-family` (e.g. `"Gentium Plus", "Noto Serif", "Times New Roman", serif`) or convert it to paths. `node scripts/preview-figure.mjs picture.svg` draws Greek with the app's Greek fonts as a fallback and prints that reminder.

### Checks

The course checker (tests/check-course.mts) reports, in `la` and `grc` courses, on every text (lessons, questions and their answers, `accept` lists, vocabulary terms, `dict`, examples, notes, cards, glossary, reference sheets, reader texts):

- Greek text that isn't NFC;
- a Greek word with Latin or Cyrillic letters in it (look-alikes such as o/ο, a/α, v/ν, k/κ, p/ρ), a Latin word with Greek or Cyrillic letters;
- ς inside a Greek word, σ at the end of one (a lone σ, as in "the letter σ", is fine), a lunate sigma;
- a `dict` that doesn't start with the headword, a `gender` that isn't m, f, n or a combination, a word whose own `term` or `dict` typed back isn't accepted;
- `language.tts` set to a voice that bypasses the switch, and malformed `language.pronunciations` (fewer than two, bad or repeated ids);
- in any course, `pron` blocks and marks naming a scheme the course doesn't declare.

## Conjugation drills

Japanese, German, Spanish and French courses can drill verb (and, for Japanese and German, adjective) forms, and Latin and Greek courses can drill nouns, adjectives, pronouns and verbs (see "Latin and Greek inflection" below): the app picks a word the learner has unlocked and a target form ("polite past negative", "て form", "er/sie/es, present", "Perfekt, ich", "dative singular, with ein"), the learner types the form, and it's checked exactly, with the same leniencies as vocabulary recall (kana or kanji and romaji typing for Japanese; a capitals note and another try for ae/oe/ue/ss for German). After each answer the right form and a one-line rule are shown ("Group 1 (う-verb) て form: く → いて"). A round has 10 prompts (or `round`); the first answer to each counts toward that form's accuracy, shown on the Vocabulary tab, and misses come back later in the round as practice. Demos: `samples/demo-japanese.json`, `samples/demo-listening.json` (German); walkthrough `scripts/conjugation-walkthrough.mjs`.

**The course** lists the forms it drills, each unlocked by the lesson that teaches it (no `lesson`: always on; `from`: the lesson is in an earlier course, as on carried-over words). The button appears on the Vocabulary tab when the course has this setting and at least one word with `conj`.

```json
"language": {
  "code": "ja", "name": "Japanese", "ime": "ja",
  "conjugation": {
    "round": 10,
    "forms": [
      { "form": "polite", "lesson": "n5-masu" },
      { "form": "te", "lesson": "n5-te-form" },
      { "form": "adj-negative", "lesson": "n5-i-adj" }
    ]
  }
}
```

Forms (ids):

- Japanese verbs: `polite` (〜ます), `polite-negative` (〜ません), `polite-past` (〜ました), `polite-past-negative` (〜ませんでした), `negative` (plain 〜ない), `past` (〜た), `past-negative` (〜なかった), `te`, `volitional` (〜よう/〜おう), `potential`, `conditional` (〜ば), `passive`, `causative`, `imperative`.
- Japanese adjectives: `adj-negative`, `adj-past`, `adj-past-negative`, `adj-te`, `adverb` (〜く/〜に).
- German verbs: `present`, `preterite` (Präteritum), `perfect` (Perfekt), `imperative` (du, ihr, Sie), `subjunctive` (Konjunktiv II; only verbs that give `forms.subjunctive`). Each prompt picks a person.
- German adjectives: `adj-nom`, `adj-acc`, `adj-dat`, `adj-gen` (endings after der/die/das, ein/kein or no article; no genitive without an article). The noun comes from the course's unlocked nouns written with their article (`"der Hund"`, plural from `"plural": "die Hunde"`); the learner types the article and the adjective (the noun may be typed too).

**Words** opt in with `conj`, their class. Japanese forms are generated from the dictionary form (`term` and `reading`); German weak verbs and adjectives are generated by rule, and everything irregular is given in `forms`. Nothing irregular is guessed: a word the rules can't settle is refused by the checker until its data says.

| `conj` | Language | What it means |
|---|---|---|
| `godan` | ja | Group 1 (う-verbs): 書く, 泳ぐ, 話す, 待つ, 死ぬ, 遊ぶ, 読む, 帰る, 買う. 行く (te/past いって/いった) and ある (negative ない) are handled by rule. くださる, なさる, いらっしゃる, おっしゃる, ござる and 問う aren't supported. |
| `ichidan` | ja | Group 2 (る-verbs): る after an い- or え-row kana (食べる, 見る). くれる gets no imperative. |
| `suru` | ja | する and する compounds (勉強する); potential できる. |
| `kuru` | ja | 来る (くる), written 来る or くる, and compounds (持って来る). |
| `i-adj` | ja | い-adjectives (高い). いい (or 良い read いい) uses よ- by rule (よくない). |
| `ii-adj` | ja | Compounds of いい (かっこいい → かっこよくない). かわいい is a regular `i-adj`. |
| `na-adj` | ja | な-adjectives, written without な (静か, きれい); negative じゃない or ではない. |
| `weak` | de | Regular verbs: every form generated (machen, arbeiten, öffnen, sammeln, studieren). |
| `strong` | de | Needs `forms.present2`, `present3`, `preterite`, `perfect`. |
| `mixed` | de | Regular present, irregular past (bringen, haben): needs `forms.preterite`, `perfect`. |
| `modal` | de | Modal verbs and wissen: needs `forms.present1`, `preterite`, `perfect`; no imperative. |
| `adj` | de | Adjectives (klein, dunkel → dunkl-, teuer → teur-, müde). Not lila, rosa, prima… |

German `forms` (all text, written as in a main clause, er/sie/es unless named; a separable prefix goes at the end):

| Key | Example | When |
|---|---|---|
| `present1` | `bin`, `kann`, `weiß` | ich, when not stem + -e (sein, modals, wissen) |
| `present2`, `present3` | `fährst`, `fährt` | du and er/sie/es; both, when the stem changes (required for strong verbs) |
| `present1pl`, `present2pl` | `sind`, `seid` | wir/sie and ihr, when irregular (sein) |
| `preterite` | `fuhr`, `machte`, `rief an` | Präteritum er/sie/es; persons follow from it (fuhrst, machtest) |
| `perfect` | `ist gefahren`, `hat gemacht` | `hat`/`ist` + participle. Required for strong, mixed and modal verbs, weak verbs with sein (reisen), and any verb that might start with a prefix (besuchen, erzählen, antworten…) |
| `imperative` | `gib`, `lies`, `sei` | du imperative when not the plain stem (e → i verbs, sein, werden) |
| `imperativeSie` | `seien Sie` | Sie imperative when not infinitive + Sie |
| `subjunctive` | `wäre`, `hätte`, `würde` | Konjunktiv II er/sie/es; drilled only when given |
| `sep` | `auf` | Separable prefix of aufmachen; forms become "mache auf", "hat aufgemacht" |
| `stem` | `hoh` | Adjectives whose stem changes before an ending (hoch) |

```json
{ "id": "fahren", "lesson": "de1-travel", "term": "fahren", "pos": "verb", "meanings": ["to drive"],
  "conj": "strong", "forms": { "present2": "fährst", "present3": "fährt", "preterite": "fuhr", "perfect": "ist gefahren" } },
{ "id": "kaku", "lesson": "n5-masu", "term": "書く", "reading": "かく", "pos": "verb", "meanings": ["to write"], "conj": "godan" }
```

Spanish and French verbs (persons drilled: Spanish yo, tú, él/ella/usted, nosotros, ellos/ellas/ustedes, never vosotros; French je, tu, il/elle/on, nous, vous, ils/elles):

| `conj` | Language | What it means |
|---|---|---|
| `ar`, `er`, `ir` | es | -ar, -er, -ir verbs (hablar, comer, vivir; reflexive levantarse). Regular forms are generated; irregular ones come from `forms`. |
| `er` | fr | Regular -er verbs (parler; se laver, s'appeler). -ger, -cer, -yer and e/é + consonant + -er verbs (manger, commencer, payer, acheter, préférer, appeler) need `forms.present`. |
| `ir` | fr | finir-type verbs with -iss- (finir, choisir). |
| `re` | fr | vendre-type verbs (vendre, attendre). |
| `irr` | fr | Everything else (être, avoir, aller, faire, prendre, venir…): needs `forms.present` and `forms.participle`. |

Spanish and French `forms` (tables are six comma-separated forms: es yo, tú, él, nosotros, vosotros, ellos; fr je, tu, il, nous, vous, ils; reflexive tables include the pronoun, `me levanto, …`):

| Key | Example | When |
|---|---|---|
| `present` | `tengo, tienes, tiene, tenemos, tenéis, tienen` | any irregular person: stem changes, irregular yo, spelling changes. Spanish -cer/-cir/-ger/-gir/-uir verbs and very short verbs (ser, ir, dar, ver) are refused without it |
| `preterite` | `tuve, tuviste, tuvo, tuvimos, tuvisteis, tuvieron` | es: irregular or respelled pretérito indefinido. Not drilled without it for -car/-gar/-zar, -aer/-eer/-uir, stem-changing -ir verbs and one-syllable stems |
| `participle` | `hecho`, `fait` | irregular past participle (regular: -ado/-ido, -ído after a, e, o; French -é/-i/-u) |
| `imperative` | `ten`; `sois, soyons, soyez` | es: tú command when not the él present; fr: tu, nous, vous when not the present (an -er verb's tu drops the -s by rule). Spanish reflexive commands (levántate) are drilled only when given |
| `imperativeUsted` | `sea`, `vaya` | es: usted command when not made from the yo present (hablo → hable, busco → busque, tengo → tenga) |
| `aux` | `être` | fr: verbs conjugated with être; pronominal verbs use être automatically. With être, every agreement of the participle the person allows is accepted (elle est allée, ils sont allés) |

A table cell may list alternatives with a slash (`paie/paye`): all are accepted and the first is shown. A Spanish sentence-builder question whose `punctuation` is `?` or `!` gets the opening ¿ or ¡ automatically, so tiles don't need it.

Forms: Spanish `present`, `preterite` (pretérito indefinido), `perfect` (pretérito perfecto, he hablado), `imperative` (tú and usted), `imperfect`, `future`, `conditional`, `gerund` (one form, not drilled for reflexive verbs); French `present`, `perfect` (passé composé), `imperative` (tu, nous, vous), `imperfect` (imparfait), `future` (futur simple), `conditional`.

B1 forms: Spanish `subjunctive` (present subjunctive), `imperfectSubjunctive` (from the ellos preterite: tuvieron → tuviera, -se forms accepted), `pluperfect` (había + participle); French `subjunctive` (subjonctif présent, from the ils present and the nous imparfait), `pluperfect` (avais/étais + participle, agreement as in the passé composé). Subjunctive answers may be typed with que (qu'il). `subjunctive` in `forms` is a six-person table: needed for every Spanish verb with a `present` table, -ger/-gir/-guir/-cer/-cir verbs and ser, ir, estar, dar, saber, haber, ver; for French être, avoir, aller, faire, pouvoir, savoir, vouloir, valoir, falloir and pleuvoir.

B2 forms (compound tenses, built from the participle and auxiliary the data already gives; no new keys): Spanish `futurePerfect` (habré + participle), `conditionalPerfect` (habría), `perfectSubjunctive` (haya, que accepted), `pluperfectSubjunctive` (hubiera or hubiese); French `futurePerfect` (futur antérieur: aurai/serai), `conditionalPerfect` (conditionnel passé: aurais/serais), `perfectSubjunctive` (subjonctif passé: aie/sois, que accepted). Agreement with être and `agreement: none` work as in the passé composé. Verbs whose `noForms` lists `perfect` or `pluperfect` for a reason that also applies (gustar-type verbs, se casser) should list the new forms too.

More keys for those forms: `imperfect` (es: six-person table, needed for ser, ir and ver), `futureStem` (irregular future/conditional stem: `tendr`, `har`; `ser`, `aur`, `fer`, `viendr`; tener, poner, salir, venir, poder, saber, haber, caber, querer, hacer, decir, valer and compounds, and French être, avoir, aller, faire, venir/tenir and compounds, envoyer, courir, mourir, cueillir, acquérir and every -oir verb are refused without it), `gerund` (es: irregular gerund such as `durmiendo`, `pidiendo`; -yendo after a vowel is by rule; -ir verbs with an irregular present aren't drilled without it), `agreement` (fr: `none` for pronominal verbs whose se is indirect, so the passé composé doesn't agree: ils se sont parlé; se parler, se téléphoner, se demander, se dire, s'écrire and similar are known), `imperfectStem` (fr: `ét` for être; every other imparfait comes from the nous present). French -er verbs with a present table make their future from the je form + r (achèterai, appellerai, paierai/payerai); é-verbs accept both préférerai and préfèrerai. Answers may include the subject pronoun (yo hablo, j'aime).

Progress is kept per language and form (`progress.conj["ja:te"] = { right, wrong, last }`), like vocabulary, so a German A1 learner's Perfekt accuracy carries into A2; it travels with backups and family student files.

The course checker reports unknown forms or classes, forms of the other language, unknown lessons, a Japanese class that doesn't fit the dictionary form (ichidan needs る after an い/え-row kana; godan must end in う, く, ぐ, す, つ, ぬ, ぶ, む or る), missing German parts, separable-looking verbs without `forms.sep`, and adjective drills with no nouns. It also prints warnings to review, which don't fail the check: godan verbs that look ichidan (帰る, 入る, 知る, 切る), readings shared by an ichidan and a godan verb (かえる, きる, いる, へる, ねる), な-adjectives ending in い marked `i-adj` (きれい), compounds of いい, one-kanji する verbs (愛する), and e → i German verbs without `forms.imperative`.

**Class-specific unlocks.** A `language.conjugation.forms` entry may give `conj`, a list of the word classes it applies to. Without `conj`, the entry covers every class, as before. The same form may appear in several entries with different `conj` lists and lessons (the same form with the same classes only once). A word's form is open when an entry for that form whose `conj` includes the word's class (or has no `conj`) has its lesson done. The Vocabulary tab shows the form once, open when any entry is. The checker reports classes that aren't the language's.

```json
"forms": [
  { "form": "pres-act-ind", "lesson": "la1-first-second-conjugations", "conj": ["v1", "v2"] },
  { "form": "pres-act-ind", "lesson": "la1-third-conjugation", "conj": ["v3"] },
  { "form": "pres-act-ind", "lesson": "la1-third-io-fourth", "conj": ["v3-io", "v4"] },
  { "form": "gen", "lesson": "grc1-second-declension", "conj": ["decl2"] },
  { "form": "gen", "lesson": "grc1-first-feminine", "conj": ["decl1-eta", "decl1-alpha"] },
  { "form": "gen", "lesson": "grc1-first-short-masculine", "conj": ["decl1-short", "decl1-masc"] }
]
```

**`noForms`** (optional, on a word with `conj`): forms the word doesn't have or that sound wrong, left out of its drills, e.g. `"noForms": ["potential", "volitional"]` on できる or 分かる. Use the form names above. A word with `"directions": ["meaning"]` (recognition only, such as regional or slang words) is never drilled, though its `conj` and `forms` are still checked.

### Latin and Greek inflection

Latin (`la`) and Ancient Greek (`grc`, Attic) courses drill nouns, adjectives, pronouns and verbs with the same course setting, words, rounds and progress as other conjugation drills. A prompt asks for one form of one word, such as "genitive plural" of *puella* or "3rd person plural, perfect active indicative" of *capiō*, and the learner types it. Generated forms are fully marked: Latin macrons; Greek polytonic accents, breathings and iota subscripts, in NFC. Whether diacritics are optional in the learner's answer is decided by vocabulary recall grading (`checkRecall` in `lib/vocab.ts`), which drill answers go through unchanged (`checkClassical` in `lib/conjugation.ts`). Every accepted spelling (every gender of *amātus est*, *λύουσι* and *λύουσιν*, alternative forms) is one of the prompt's answers.

**The course** lists drilled forms in `language.conjugation.forms`, as for the other languages: `{ "form": "gen", "lesson": "la1-genitive" }`. A form joins the drills when its lesson is done (no `lesson`: always on; `from`: the lesson is in an earlier course). A word joins when its own lesson is done. Declensions and conjugations are taught one at a time, so an entry may name the classes it opens the form for, with `conj` (see "Class-specific unlocks" above): `{ "form": "pres-act-ind", "lesson": "la1-third-conjugation", "conj": ["v3"] }`. Greek 1st declension nouns can be unlocked by group: `decl1-eta` (τιμή), `decl1-alpha` (long -ᾱ: χώρα), `decl1-short` (short -ᾰ: θάλαττα, μοῖρα) and `decl1-masc` (πολίτης, νεανίας). The group is read from `dict` (gender, the -η/-α ending, the genitive, and an accent that shows a short α); `conj` stays `decl1`. `noForms` on a word leaves forms out. A recognition-only word (`"directions": ["meaning"]`) is never drilled, but its data is still checked.

**Words** give `conj` (the class), `dict` (the full dictionary entry, which the forms are made from) and, for nouns, the gender (in `dict` or in `gender`). `term` must be the first part of `dict`.

```json
{ "id": "puella", "lesson": "la1-01", "term": "puella", "dict": "puella, puellae, f.", "gender": "f", "pos": "noun", "meanings": ["girl"], "conj": "decl1" },
{ "id": "capio", "lesson": "la1-12", "term": "capiō", "dict": "capiō, capere, cēpī, captum", "pos": "verb", "meanings": ["to take", "to seize"], "conj": "v3-io" },
{ "id": "luo", "lesson": "gr1-05", "term": "λύω", "dict": "λύω, λύσω, ἔλυσα, λέλυκα, λέλυμαι, ἐλύθην", "pos": "verb", "meanings": ["to loosen", "to release"], "conj": "omega", "forms": { "long": "present future aorist", "short": "perfect" } }
```

#### Latin classes

| `conj` | Words | `dict` |
|---|---|---|
| `decl1` | puella, agricola | `puella, puellae, f.` or `puella, -ae, f.` |
| `decl2` | servus, puer, ager, vir, bellum, fīlius/-ium | `servus, servī, m.`; `puer, puerī, m.`; `ager, agrī, m.`; `bellum, bellī, n.`; `fīlius, fīliī, m.` (`-ī` and `-us`/`-um` abbreviations work) |
| `decl3` | consonant stems: rēx, corpus, nōmen | `rēx, rēgis, m.`; `corpus, corporis, n.` (genitive in full, except `-is` after a nominative in -is, -ēs or -e) |
| `decl3-i` | i-stems: cīvis, urbs, nox; neuters in -e, -al, -ar (mare, animal) | `cīvis, cīvis, m.`; `mare, maris, n.` |
| `decl4` | manus; neuters in -ū (cornū) | `manus, manūs, f.`; `cornū, cornūs, n.` |
| `decl5` | diēs, rēs | `diēs, diēī, m.`; `rēs, reī, f.` |
| `adj12` | 1st/2nd declension: magnus, miser, pulcher, meus | `magnus, -a, -um`; `miser, -era, -erum`; `pulcher, -chra, -chrum` (or the three forms in full) |
| `adj3` | 3rd declension, all i-stems: three endings (ācer), two (omnis), one (fēlīx, ingēns, present participles) | `ācer, ācris, ācre`; `omnis, -e`; `fēlīx, fēlīcis` (one ending: nominative and genitive) |
| `pron` | pronouns: table only | `ego, meī`; `hic, haec, hoc` |
| `v1` `v2` `v3` `v3-io` `v4` | the conjugations; deponents are found from the dict (1st part in -or) | `amō, amāre, amāvī, amātum`; `hortor, hortārī, hortātus sum`; semi-deponents `audeō, audēre, ausus sum` |
| `irr` | irregular verbs; compounds of sum, eō and ferō with `forms.prefix` (below) | `sum, esse, fuī, futūrus`; `possum, posse, potuī`; `eō, īre, iī, itum`; `ferō, ferre, tulī, lātum`; `volō, velle, voluī`; `nōlō, nōlle, nōluī`; `mālō, mālle, māluī`; `fīō, fierī, factus sum`; `afferō, afferre, attulī, allātum` |

Gender is `m.`, `f.`, `n.` or `c.` at the end of a noun's `dict`, or `"gender": "m"`/`"f"`/`"n"`. A verb's fourth part may be the supine (`amātum`), the participle (`amātus`) or the future participle (`futūrus`). Write `—` for a part the verb lacks (`timeō, timēre, timuī, —`): those forms then don't exist. If a part is left out instead, the checker asks for it. A deponent's or semi-deponent's future participle is made from its perfect participle (*hortātūrus*, *gāvīsūrus*); where it isn't, give it as a fourth part after the perfect: `morior, morī, mortuus sum, moritūrus`, `nāscor, nāscī, nātus sum, nāscitūrus`, `orior, orīrī, ortus sum, oritūrus`, `fruor, fruī, frūctus sum, fruitūrus` (L&S). It makes the future active participle and infinitive; `—` there means the verb has neither.

Rules the generator follows (Allen & Greenough): -ius/-ium nouns take the genitive in -iī (as `dict` gives it), with the older -ī also accepted. The vocative of -ius is -ī for proper names (capitalized: Vergilī), fīlius and genius (fīlī, genī), and -ie for other nouns (socie, nūntie; A&G 49 c); that vocative is rare, so the checker warns unless the word gives `sg.voc` or leaves it out with `"noForms": ["voc"]`. -us nouns and adjectives have the vocative in -e. i-stem accusative plural is -ēs, with -īs accepted. -ns adjectives have the ablative -ī, with -e accepted. Comparatives are made with -ior, -ius; superlatives with -issimus, -rimus after -er, and -limus for facilis, difficilis, similis, dissimilis, gracilis and humilis. bonus, malus, magnus, parvus and multus compare irregularly (built in). omnis, tōtus, medius, the possessives and similar adjectives have no comparison. Adjectives in a vowel + -us (idōneus, arduus) compare with magis and need forms or `noForms`; -quus is not a vowel + -us, so aequus, antīquus and propinquus compare normally (aequior, aequissimus). dīcō, dūcō and faciō (and compounds) have the imperatives dīc, dūc and fac; compounds in -ficiō keep -e. Deponents have no passive and no drilled future imperative (*hortātor, hortantor* are rare outside legal Latin; give them in a table to drill them), and their passive-looking forms are drilled under the active ids: the "present indicative" of *hortor* is *hortor, hortāris…*, its "present infinitive" is *hortārī*, and its perfect participle is `perf-pass-ptc`. Semi-deponents have an active present system and a passive-looking perfect, also under the active ids.

Built in, so no table is needed: sum, possum, eō, ferō, volō, nōlō, mālō and fīō (with `conj: "irr"`), and the compounds of sum, eō and ferō with `forms.prefix` (below); deus (plural deī/diī/dī; vocative deus), domus (with the locative domī), vīs (plural vīrēs), mare (ablative marī/mare; no genitive plural); meus (vocative mī); celer (genitive plural celerum); cēterus (no masculine nominative or vocative singular in use, no comparison: cētera, cēterum, cēterī… are drilled; `"noForms": ["adj-voc"]` leaves out the other vocatives too).

**Latin words that need a table:**
- pronouns;
- pronominal adjectives (ūnus, sōlus, tōtus, alius, alter, uter, nūllus, ūllus, neuter, uterque): at least `sg.gen` and `sg.dat`;
- adjectives of one ending with consonant-stem forms (A&G 119, 121): vetus, dīves, pauper, prīnceps, particeps, compos, sōspes, superstes, caelebs, caeles, hospes, inops, supplex, praepes, ūber, memor, immemor (ablative memorī, but genitive plural memorum and no neuter plural). The generator refuses them, so they need a full table. Any other one-ending adjective not in -x, -ns or -rs (hebes, pār) is generated as an i-stem and the checker warns: check it;
- Greek-type nouns; neuters in -us (vulgus);
- i-stems with -im or -ī (turris, nāvis): `sg.acc`, `sg.abl` (the checker warns);
- -ubus 4th declension datives (the checker warns);
- 5th declension nouns other than diēs and rēs, for the plural (the checker warns);
- other irregular verbs (dō, edō, compounds of volō or dō): `conj: "irr"` with the present system as a table (the perfect system still comes from `dict`). An `irr` verb ending in -sum, -eō or -ferō without `forms.prefix` gets a checker warning;
- locatives, given as `sg.loc`/`pl.loc` (Rōmae, Athēnīs).

**Compound verbs (Latin): compounds of sum, eō and ferō.** Give `conj: "irr"` and the prefix as it is written in the first principal part: `"forms": { "prefix": "ab" }` for abeō, `"ad"` for adsum, `"af"` for afferō, `"au"` for auferō, `"cōn"` for cōnferō, `"īn"` for īnferō, `"re"` for referō, `"trāns"` for trānseō. `dict` is written in full, as for any verb: `afferō, afferre, attulī, allātum`; `absum, abesse, āfuī, āfutūrus`. The checker refuses a prefix that doesn't make the term and the infinitive from the simplex.
- The present system (present, imperfect and future, both subjunctives, imperatives, present infinitives, present participle, gerund, gerundive) is the simplex's with the prefix in front: afferēbam, afferrem, affer; abībam, abeundī.
- The perfect system comes from `dict`, so assimilated prefixes need nothing more: attulī, allātum; abstulī, ablātum; āfuī, āfutūrus.
- prō and re keep their old d before a vowel (A&G 198 a, 203 e): `"prō"` makes prōsum, prōdes, prōdesse and prōdeō, prōdīs; `"re"` (or `"red"`) makes redeō and referō.
- **sum** (A&G 170, 198): no passive, gerund, gerundive or supine. The present participle exists only as absēns and praesēns (A&G 170 b). Absum and adsum also take āforem, adforem beside abessem, adessem, and the future infinitive āfore, adfore, dēfore, prōfore beside -futūrus esse (A&G 170 a, L&S).
- **eō** (A&G 203): the perfect contracts ii before s (abīstī, abīstis, abīssem, abīsse; abiistī… accepted). Compounds with ad-, ante-, circum-, in-, ob-, praeter-, sub- and trāns- are transitive and have a full personal passive (adeor, adīris, adītur; adībar; aditus sum; adīrī; aditum īrī; adeundus). The others (abeō, exeō, redeō, pereō, prōdeō, coeō…) have no personal passive, only the impersonal 3rd singular, which isn't drilled: their passive forms, perfect passive participle and gerundive aren't drilled, but the supine still makes the future participle (abitūrus). For a compound the rule gets wrong, give the passive as a table or leave it out with `noForms`.
- **ferō** (A&G 200): every form, active and passive (afferor, afferris, affertur; allātus sum).

A table still overrides single cells (`"pres-act-ind.1sg": "adsum/assum"`). Compounds of other irregular verbs still need the table.

#### Greek classes

| `conj` | Words | `dict` |
|---|---|---|
| `decl1` | all four types: -η (τιμή), -ᾱ after ε, ι, ρ (χώρα), short -ᾰ (θάλαττα, μοῖρα), masculine -ης/-ᾱς (πολίτης, νεανίας) | `τιμή, τιμῆς, ἡ`; `θάλαττα, θαλάττης, ἡ`; `πολίτης, πολίτου, ὁ` (`-ῆς`, `-ου` abbreviations work) |
| `decl2` | -ος masculine and feminine, -ον neuter | `λόγος, λόγου, ὁ`; `ὁδός, ὁδοῦ, ἡ`; `δῶρον, δώρου, τό` |
| `decl3` | consonant stems: stops (φύλαξ, ἐλπίς, σῶμα, χάρις), nasals (δαίμων), ντ (γέρων), liquids (ῥήτωρ, θήρ) | `φύλαξ, φύλακος, ὁ` (genitive in full, with its accent) |
| `decl3-i` | ι-stems like πόλις, πόλεως | `πόλις, πόλεως, ἡ` |
| `decl3-eu` | ευ-stems like βασιλεύς | `βασιλεύς, βασιλέως, ὁ` |
| `decl3-s` | σ-stem neuters like γένος | `γένος, γένους, τό` |
| `adj12` | ἀγαθός, -ή, -όν; ἄξιος, -ᾱ, -ον (also οἷος, οἵα, οἷον); two endings ἄδικος, -ον; μέγας and πολύς (built in). A feminine or neuter written in full must be the same stem (τοιοῦτος, τοιαύτη, τοιοῦτο needs a table) | `ἀγαθός, -ή, -όν`; `ἄξιος, -α, -ον`; `ἄδικος, -ον` |
| `adj3` | oxytone -ης/-ες (ἀληθής), -ων/-ον (σώφρων) | `ἀληθής, -ές`; `σώφρων, -ον` |
| `adj` | other adjectives and numerals with genders (πᾶς, ἡδύς): table only | `πᾶς, πᾶσα, πᾶν` |
| `pron` | the article (built in: `term` ὁ, `dict` `ὁ, ἡ, τό`) and pronouns: tables | `αὐτός, αὐτή, αὐτό` |
| `omega` | thematic ω-verbs and deponents/middles (-ομαι), with a first, second or root aorist (ἔβην, ἔγνων, ἔδυν, ἑάλων) | the six principal parts, `—` for a missing one: `λύω, λύσω, ἔλυσα, λέλυκα, λέλυμαι, ἐλύθην`; `βούλομαι, βουλήσομαι, —, —, βεβούλημαι, ἐβουλήθην` |
| `contract` | -άω, -έω, -όω verbs, written uncontracted | `τιμάω, τιμήσω, ἐτίμησα, τετίμηκα, τετίμημαι, ἐτιμήθην` |
| `irr` | -μι verbs (δίδωμι, τίθημι, ἵστημι, εἶμι, φημί), οἶδα, suppletive verbs (ἔρχομαι): table only. εἰμί is built in. | the principal parts |

Accents are made by rule (Smyth), not guessed:
- Finite verbs are recessive, but accents in contract verbs follow the contraction (τιμάω → τιμῶ, τίμαε → τίμα).
- Final -αι/-οι are short for accent, except in the optative (λῦσαι infinitive, λύσαι optative).
- Nouns and adjectives keep the accent of the nominative (3rd declension: of the genitive in `dict`), as far as the ultima allows.
- The 1st declension genitive plural is -ῶν, but feminine adjectives are accented like the masculine (ἀξίων).
- Oxytone 1st/2nd declension words take a circumflex in the genitive and dative.
- One-syllable 3rd declension stems accent the ending in the genitive and dative (θηρός, θηρῶν, θηρσί). The exceptions παῖς, δμώς, θώς, Τρώς, δᾴς, οὖς and φῶς keep the stem accent in the genitive plural.
- -εως/-εων in πόλις count as short.
- Infinitives and participles have their fixed accents (λιπεῖν, λελυκέναι, λυθῆναι, λελυμένος; participles keep the masculine's syllable).

Augments are made from the present for the imperfect, and taken from `dict` for the aorist and aorist passive indicatives:
- syllabic ἐ-, ἐρρ- before ρ; ἑα- for ἁ- in ἑάλων;
- temporal augment (α, ε → η, ο → ω, αι → ῃ, οι → ῳ, αυ, ευ → ηυ…);
- εἰ- for ἔχω, ἕπομαι, ἐργάζομαι, ἐάω, ἐθίζω, ἕλκω, ἕρπω, ἑστιάω, ἑλίσσω;
- ἐ- or ἠ- for βούλομαι, δύναμαι, μέλλω.

Reduplication comes from the perfect principal parts, and the pluperfect adds ἐ- to a consonant-reduplicated perfect.

Other generation rules:
- **Future:** a future in -ῶ (μενῶ, ἐρῶ) inflects like -έω. A future in -ομαι has no active.
- **Aorist:** an aorist in -ον is a second aorist (λιπεῖν, λιπών, λιποῦ). One in -άμην/-όμην has no active. εὑρίσκω and λαμβάνω have the oxytone imperative (εὑρέ, λαβέ).
- **Root aorists** (Smyth 682–687): an aorist in a long vowel + -ν (ἔβην, ἀπέδρᾱν, ἔγνων, ἔδῡν, ἔφῡν, ἑάλων, ἐβίων), under `omega` or `contract`. The indicative is ἔβην, ἔβης, ἔβη, ἔβημεν, ἔβητε, ἔβησαν; the subjunctive contracts (βῶ, βῇς; γνῶ, γνῷς; ἀποδρῶ, ἀποδρᾷς; δύω, δύῃς is thematic); the optative has the short vowel (βαίην, γνοίην, ἁλοίην; βιῴην), and the υ-roots have none; the imperative is βῆθι, βήτω, βῆτε, βάντων (γνῶθι, δῦθι), with -βα also accepted in compounds of βαίνω (κατάβηθι/κατάβα); the infinitive βῆναι, γνῶναι, δῦναι; the participle βάς, γνούς, δύς. There is no root-aorist middle. A longer root (ἁλω-, βιω-) has no regular imperative: give it or leave it out with `noForms`. A deponent present with an active root aorist (ἁλίσκομαι, ἑάλων) has the active aorist only.
- **Alternatives in `dict`:** a principal part written "X or Y" inflects X; if Y is the same aorist or perfect with another augment or reduplication (ἑάλων or ἥλων, ἑάλωκα or ἥλωκα), both are accepted.
- **Deponents:** a -ομαι verb has no active, except a perfect in -α (γέγονα, ἑάλωκα) or a root aorist; if its future is middle, it has no future passive either. βούλομαι and οἴομαι have the 2nd singular in -ει only.
- **Dual:** not drilled.

**Quantity hints (Greek).** Where an accent depends on the length of an α, ι or υ that nothing written shows, the generator refuses those forms until the word says. Examples: πολῖτα and πολῖται, λῦε, λῦσαι, λελύσθαι. The checker names the vowel or stem. For nouns and adjectives, `forms.long` or `forms.short` gives the vowel letter: `"long": "ι"` for πολίτης, `"short": "ι"` for νεανίας. For verbs, it names the stems: `"long": "present future aorist", "short": "perfect"` for λύω, and `"short": "aorist"` for λείπω (λίπε). Lengths the accents in `dict` already show (σῶμα, ἐλπίδος, χώρα after ρ, θάλαττα with -ης) aren't asked for.

**Compound verbs (Greek).** Give the prefix as it is written in the present: `"forms": { "prefix": "προσ" }` for προσβάλλω, `"ἀπο"` for ἀπολύω, `"συλ"` for συλλέγω. `dict` is written in full (`προσβάλλω, προσβαλῶ, προσέβαλον, προσβέβληκα, προσβέβλημαι, προσεβλήθην`). The simplex is generated and the prefix put back:
- the augment goes after the prefix (προσέβαλλον, ἀπέλυον, παρεῖχον);
- a final vowel elides before a vowel, except in περί and πρό;
- before a rough breathing the consonant aspirates (ἀφ-, καθ-, ἐφ-);
- ἐκ becomes ἐξ before a vowel; the assimilated forms of ἐν and σύν go back to ἐν-/συν- before the augment or a vowel: `"ἐγ"` (before κ, γ, χ, ξ: ἐγκαλύπτω, ἐνεκάλυψα), `"ἐμ"` (ἐμβάλλω, ἐνέβαλον), `"ἐλ"`, `"ἐρ"`, `"συγ"` (συγγιγνώσκω, συνέγνων), `"συμ"`, `"συλ"`, `"συρ"`, `"συσ"` (συσσῴζω, συνέσωσα). Before σ + consonant σύν is συ- (συσκευάζω, συνεσκεύασα): `"συ"` or `"συσ"` both work;
- the accent goes no further back than the augment, or than the prefix's last syllable (πρόσβαλλε, ἀπόλυε);
- the augment is only in the indicative: the other aorist forms have the prefix on the unaugmented stem (ὑπεσχόμην, but ὑπόσχωμαι, ὑπόσχοιτο, ὑπόσχου, ὑποσχέσθαι, ὑποσχόμενος);
- a prefix given as written before a vowel is written in full before a consonant: `"ὑπ"` for ὑπισχνέομαι makes ὑποσχήσομαι and ὑπόσχωμαι, `"ἀπ"`/`"ἀφ"`, `"κατ"`/`"καθ"`, `"ἐπ"`, `"μετ"`, `"παρ"`, `"ἀν"`, `"δι"` likewise. Where a part could be read either way (ἀν-άξω or ἀνα-ξω), the vowel the simplex starts with decides.

Without the prefix, a compound's aorist doesn't match its present, so its aorist and imperfect are refused; one whose augment can't be seen (ὑπ-εσχόμην beside ὑπ-ισχνέομαι: ι and υ augment to the same letter) keeps its indicative, as `dict` gives it, but its other aorist forms are refused rather than made wrong (*ὑπέσχωμαι). The checker warns about a verb that starts like a compound (ἀπο-, κατα-, ὑπ-…) unless it has `forms.prefix` or its aorist shows the augment at the start (ἀπατάω, ἠπάτησα; καθαίρω, ἐκάθηρα). A verb that only looks like one and has no aorist to show it (μεθύω) takes `"prefix": "—"`, which says it isn't a compound.

**Greek words that need a table:**
- -μι verbs, οἶδα, ἔρχομαι and other suppletive verbs (`irr`);
- a principal part whose augment isn't regular from the present, such as εἶπον (λέγω), ἤνεγκα (φέρω) or ἑσπόμην (ἕπομαι): the aorist forms, and the imperfect except for the εἰ- verbs. An aorist in ἐ + consonant is always the syllabic augment, so one from another stem is generated (ἔσχον, ἔφαγον, ἔδραμον, ὑπεσχόμην); only ἔσχον's active optative σχοίην and imperative σχές (παράσχοιμι, παράσχες) need a table, and its compounds' middle imperative is recessive (παράσχου, ὑπόσχου);
- perfect middles of consonant stems (λέλειμμαι, γέγραμμαι);
- contracted 2nd declension nouns (νοῦς);
- 3rd declension vowel stems other than πόλις and βασιλεύς (ἰχθύς, βοῦς), and masculine σ-stems (Σωκράτης);
- barytone -ης adjectives (συνήθης), comparatives in -ίων, πᾶς, ἡδύς and other adjectives;
- the pronouns: personal pronouns, αὐτός, the reflexives, possessives, οὗτος, ἐκεῖνος, ὅδε, ἄλλος, τίς/τις, ὅς;
- the numerals εἷς, οὐδείς, δύο, τρεῖς, τέτταρες (`pron`, with genders);
- vocatives the rule doesn't give (δέσποτα, ἄδελφε; the checker warns).

Built in: εἰμί; πατήρ, μήτηρ, θυγάτηρ, ἀνήρ, γυνή, ναῦς; μέγας, πολύς; the article.

#### Form names

Noun and pronoun forms: `nom`, `gen`, `dat`, `acc`, `abl` (Latin), `voc`, `loc` (Latin; only words that give a locative). A prompt picks the number, and the gender for gendered pronouns ("genitive plural").

Adjective forms: `adj-nom`, `adj-gen`, `adj-dat`, `adj-acc`, `adj-abl` (Latin), `adj-voc`. A prompt picks the number and gender ("genitive plural, feminine"). Latin also has `comparative` and `superlative`: the nominative singular, by gender (maior, maior, maius).

Verb forms are `tense-voice-mood` ids:
- tenses: `pres`, `impf`, `fut`, `perf`, `plpf`, `futp` (Latin future perfect), `aor` (Greek);
- voices: `act`, `pass`; Greek also `mid`, and `mp` (middle/passive) in the present, imperfect, perfect and pluperfect;
- moods: `ind`, `subj`, `opt` (Greek), `imp`, `inf`, `ptc`.

A finite form's prompt picks the person ("3rd person plural, perfect active indicative"); a participle's prompt picks the gender of the nominative singular ("perfect passive participle, masculine"). An infinitive is one prompt.

- **Latin:**
  - indicative: `pres-act-ind`, `impf-act-ind`, `fut-act-ind`, `perf-act-ind`, `plpf-act-ind`, `futp-act-ind`, and the same with `pass`;
  - subjunctive: `pres-act-subj`, `impf-act-subj`, `perf-act-subj`, `plpf-act-subj`, and `pass`;
  - imperatives: `pres-act-imp` (2nd singular and plural), `pres-pass-imp`, `fut-act-imp` (2nd and 3rd singular and plural);
  - infinitives: `pres-act-inf`, `pres-pass-inf`, `perf-act-inf`, `perf-pass-inf`, `fut-act-inf`, `fut-pass-inf`;
  - participles: `pres-act-ptc`, `perf-pass-ptc`, `fut-act-ptc`, `gerundive`;
  - `gerund` (genitive, dative, accusative, ablative).
- **Greek:**
  - present: `pres-act-` and `pres-mp-` + `ind`, `subj`, `opt`, `imp`, `inf`, `ptc`;
  - imperfect: `impf-act-ind`, `impf-mp-ind`;
  - future: `fut-act-`, `fut-mid-` and `fut-pass-` + `ind`, `opt`, `inf`, `ptc`;
  - aorist: `aor-act-`, `aor-mid-` and `aor-pass-` + `ind`, `subj`, `opt`, `imp`, `inf`, `ptc`;
  - perfect: `perf-act-` and `perf-mp-` + `ind`, `inf`, `ptc`;
  - pluperfect: `plpf-act-ind`, `plpf-mp-ind`.
  - Imperatives are 2nd and 3rd singular and plural.

Latin perfect passive and future infinitive answers accept every gender (amāta est, amātum esse); the masculine is shown. Greek forms with movable ν are shown as λύουσι(ν) and accepted with or without the ν. Participle prompts also accept the dictionary-style answer "amātus, -a, -um".

#### Tables

`forms` keys are slots, or rows of slots. A row's value lists every slot under it, comma-separated, in table order. Write `—` for a form the word doesn't have (it's then not drilled), and separate alternatives with a slash, the usual one first: `"pl.nom": "deī/diī/dī"`. A slot key overrides the row it's in, and a table overrides generated forms, so a table can fix one cell of a regular word.

| Key | Slots, in order | Example |
|---|---|---|
| `sg`, `pl` (nouns, pronouns) | nom, gen, dat, acc, (abl), voc | `"sg": "ego, meī, mihi, mē, mē"` (a pronoun row may leave out the vocative) |
| `sg.gen`, `pl.abl`… | one form | `"sg.voc": "deus"`, `"sg.loc": "Rōmae"` |
| `sg`, `pl` (adjectives, gendered pronouns) | each case nom → voc, each masculine, feminine, neuter | `"sg": "hic, haec, hoc, huius, huius, huius, …"` (15 or 18 forms, or 12 or 15 without the vocative) |
| `sg.nom`… (adjectives) | masculine, feminine, neuter | `"sg.nom": "ūnus, ūna, ūnum"` |
| `sg.gen.f`… | one form | `"sg.gen.f": "alterīus"` |
| `comparative`, `superlative` (Latin) | masculine, feminine, neuter | `"comparative": "maior, maior, maius"` |
| `pres-act-ind`… (finite verbs) | 1st, 2nd, 3rd singular, 1st, 2nd, 3rd plural | `"pres-act-ind": "volō, vīs, vult/volt, volumus, vultis/voltis, volunt"` |
| `pres-act-imp` (Latin) | 2nd singular, 2nd plural | `"pres-act-imp": "fer, ferte"` |
| `fut-act-imp` (Latin), Greek `…-imp` | 2nd, 3rd singular, 2nd, 3rd plural | `"aor-act-imp": "ἐλθέ, ἐλθέτω, ἔλθετε, ἐλθόντων"` |
| `pres-act-inf`… | one form | `"aor-act-inf": "ἐλθεῖν"` |
| `perf-pass-ptc`, `gerundive`, Greek `…-ptc` | masculine, feminine, neuter | `"aor-act-ptc": "ἐλθών, ἐλθοῦσα, ἐλθόν"` |
| `gerund` | genitive, dative, accusative, ablative | `"gerund": "eundī, eundō, eundum, eundō"` |
| `perf-act-ind.2sg`… | one form | `"perf-act-ind.2sg": "amāvistī/amāstī"` |
| `long`, `short` (Greek) | quantity hints (above) | `"long": "ι"` |
| `prefix` (Greek; Latin compounds of sum, eō, ferō) | compound verbs (above) | `"prefix": "προσ"`, `"prefix": "af"` |

Movable ν in a Greek table is written `(ν)`: `"ἐστί(ν)"`.

**Words the rules can't make.** A noun or adjective whose `dict` the generator refuses (plural-only *castra, arma, Ἀθῆναι*; *vetus*; *Σωκράτης, ἰχθύς, ἥρως*) is still drilled under its real class from a complete table: every slot, with `—` for forms the word lacks (plural-only nouns: `"sg": "—, —, —, —, —, —"`). Adjectives need all 18 (Latin) or 15 (Greek) forms per number. Latin nouns may leave out the locative.

#### Checking: `scripts/print-forms.mts`

The course checker (`tests/check-course.mts`) refuses a Latin or Greek word whose `dict` doesn't parse or fit its class, or whose genitive accent doesn't fit the persistent accent. It refuses a table key that isn't a slot of the word's class, and a row with the wrong number of forms. For every drilled form of every word, each slot must generate or come from the table; otherwise the checker says "give its forms", with the reason (a missing principal part, a quantity hint, an irregular augment, a consonant-stem perfect middle), or asks for the form in `noForms`. It also warns about words to look at again, for example nouns that look like i-stems, -ius vocatives, verbs without a supine, and possible compounds.

Writers and reviewers print every form of a word to check it against the grammar:

```
npx tsx scripts/print-forms.mts content/languages/latin-1/course.json puella capiō
npx tsx scripts/print-forms.mts content/languages/greek-1/course.json λύω --rules
npx tsx scripts/print-forms.mts content/languages/greek-1/course.json --missing
```

A word is its id or its term; with no word, every word with `conj` is printed. Each line gives the slot id, the label the learner sees, the answer and the other accepted forms. `--rules` adds the one-line rule shown after answering. Forms the course doesn't drill are marked "(not drilled)", and slots that are needed but neither generate nor come from a table show `MISSING` with the reason. `--missing` prints only words with something missing in a drilled form, and exits non-zero if there is one. Never assume the generator is right for an unusual word: print it, and give a table or `noForms` where it's wrong.

## Math drills

A drill is a problem template. Each run picks random inputs, computes the answer, and fills both into the text.

```json
{
  "id": "commission-split",
  "title": "Commission split",
  "topic": "Commission",
  "vars": {
    "price": { "min": 250000, "max": 900000, "step": 5000 },
    "rate": { "choices": [5, 5.5, 6] }
  },
  "calc": {
    "total": "price * rate / 100",
    "half": "round(total / 2, 2)"
  },
  "prompt": "A home sells for {price:money0} at {rate}%, split evenly. What does each brokerage get?",
  "answer": "half",
  "format": "money",
  "tolerance": 0.01,
  "solution": "{price:money0} × {rate}% = {total:money}, so each side gets **{half:money}**."
}
```

- `vars`: `{min, max, step}` for a number in a range, or `{choices: [...]}` to pick one value (numbers, text, or `{label, value}` where the label is shown and the value is used in math).
- `calc`: evaluated top to bottom; each can use any var or earlier calc.
- `where` (optional): conditions every problem must meet, e.g. `["b^2 - 4*a*c > 0", "root == round(root)"]`. Inputs are re-rolled (up to 500 times) until all hold, so you can ask for whole-number roots, nonzero coefficients, valid triangles and so on.
- `funcs` (optional): functions the drill can use, e.g. `{"f(x)": "a*x^3 + b*x"}`. They can use the drill's values and each other.
- `answer` / `format` / `tolerance`: the classic single number answer (see below for more answer types).
- `prompt` and `solution`: Markdown with `{name}` or `{name:format}` placeholders and math (see Math notation). Careful: any `{name}` that matches a value is filled, even inside TeX, so with a value named `g`, `\dfrac{v^2}{g}` shows 9.8 in place of g. Pick value names that don't clash with letters you write alone in TeX braces.

### Expressions

Operators `+ - * / ^` (`^` is right-associative; `-2^2 = -4`), parentheses, `!` (factorial), `|x|` (absolute value), comparisons `< <= > >= == !=`, and `and`, `or`, `not` (true is 1, false is 0). Constants `pi`, `e`, `tau`. Numbers can use scientific notation (`6.02e23`).

| Group | Functions |
|---|---|
| Rounding | `round(x, digits)`, `floor`, `ceil`, `trunc`, `abs`, `sign`, `min`, `max`, `clamp(x, lo, hi)`, `mod(a, b)` |
| Powers and logs | `sqrt`, `cbrt`, `root(x, n)`, `exp`, `ln`, `log(x)` (base 10), `log(x, b)`, `log2`, `log10` |
| Trig (radians) | `sin`, `cos`, `tan`, `sec`, `csc`, `cot`, `asin`, `acos`, `atan`, `atan2(y, x)`, `sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh` |
| Trig (degrees) | `sind`, `cosd`, `tand`, `secd`, `cscd`, `cotd`, `asind`, `acosd`, `atand`, `atan2d`, plus `deg(r)` and `rad(d)` |
| Counting | `fact(n)`, `nCr(n, r)`, `nPr(n, r)`, `gcd`, `lcm` |
| Other | `hypot(a, b, …)`, `if(cond, a, b)`, `isprime(n)`, `gamma`, `lgamma`, `erf` |
| Statistics of a list | `mean(…)`, `median(…)`, `variance(…)` / `stdev(…)` (sample, n − 1), `pvariance(…)` / `pstdev(…)` (population), `total(…)`, `quartile(k, …)` (k = 0–4, median-of-halves) |
| Distributions | `normpdf(x, μ, σ)`, `normcdf(x, μ, σ)` (μ, σ default 0, 1), `invnorm(p, μ, σ)`, `tpdf(t, df)`, `tcdf(t, df)`, `invt(p, df)`, `chi2pdf`, `chi2cdf(x, df)`, `invchi2(p, df)`, `fcdf(x, d1, d2)`, `binompdf(n, p, k)`, `binomcdf(n, p, k)`, `poissonpdf(λ, k)`, `poissoncdf(λ, k)`, `geompdf(p, k)`, `geomcdf(p, k)` |
| Calculus (on a drill function) | `deriv(f, x)` and `deriv(f, x, 2)`, `integ(f, a, b)`, `solve(f, lo, hi)` (a root between lo and hi), `limit(f, a)` (or one side: `limit(f, a, 1)` / `limit(f, a, -1)`), `extremum(f, lo, hi, 1)` (x of the max; `-1` for the min), `sum(f, from, to)`, `prod(f, from, to)` |

The calculus functions are numerical (accurate to about 6 significant figures) and also accept built-ins, e.g. `integ(sin, 0, pi)`.

### Answers

Single number: `answer` names the value, `format` sets how it's shown and the default tolerance (`money` 0.01, `money0` 1, `integer` 0, others 0.01), and `tolerance` overrides it.

For anything else, give `answers`, a list of answer boxes:

```json
"answers": [
  { "name": "x", "label": "$x =$" },
  { "name": "y", "label": "$y =$", "kind": "fraction", "lowestTerms": true },
  { "name": "F", "label": "Force", "format": "sci", "sigfigs": 3, "units": { "N": 1, "kN": 1000 } },
  { "kind": "expression", "expression": "3*a*x^2 + 2*b*x", "variables": ["x"], "label": "$f'(x) =$" },
  { "kind": "expression", "expression": "a*x^(n+1)/(n+1)", "plusC": true }
]
```

- **number** (default): any equivalent value. People can type math: `3/4`, `1 3/4`, `sqrt(3)/2`, `2pi`, `6.02e23`, `$1,250`. Options: `tolerance` (absolute), `relTolerance` (e.g. `0.01` = 1%), `sigfigs` (accept anything that matches at that many significant figures).
- **fraction**: must be typed as a whole number or fraction (`-7/4`, `1 3/4`), no decimals; `lowestTerms` requires it reduced.
- **expression**: an algebraic answer, checked by plugging values into both. `expression` is the correct one, written with the drill's values and functions (e.g. `deriv(f, x)` works); `variables` lists the letters allowed (default `x`); `plusC` accepts answers that differ by a constant (antiderivatives); `show` sets how the correct answer is displayed (otherwise it's generated).
- `units` (number kinds): accepted units and their factor to the answer's unit; the first is shown. People can type `25 km/h` and it's converted. With no unit typed, the first unit is assumed.
- `label`: text beside the box (math allowed).

The answer is right only when every box is right. A live preview shows how typed math reads.

### Placeholders

`{name}` inserts a value (or a choice's label); `{name:format}` formats it:

| Format | Shows |
|---|---|
| `money`, `money0` | $1,234.56 / $1,235 |
| `percent`, `pct1` | 6.5% |
| `int`, `num1`, `num2`, `num4`, `dp3` (fixed decimals), `sig3` (significant figures) | numbers |
| `month` | a month name from 1–12 |
| `frac` / `texfrac` | 3/4 / `\frac{3}{4}` for math |
| `sci` / `texsci` | 2.02 × 10^2 / `2.02 \times 10^{2}` for math |
| `deg` | 45° |
| `coef` | a coefficient before a variable: 1 → nothing, -1 → `-`, 3 → `3` |
| `signed`, `signedcoef` | a following term: `+ 3` / `- 3`; `signedcoef` also drops a 1 |

So `"$x^2 {b:signedcoef}x {c:signed} = 0$"` shows $x^2 - 5x + 6 = 0$.

## Math notation

Anywhere text is shown (lessons, questions and choices, explanations, notecards, glossary definitions, drills), TeX math renders with KaTeX: inline `$…$` or `\(…\)`, and display `$$…$$` or `\[…\]`. Dollar amounts stay text: an inline `$` only starts math when it's followed by a non-space, and only ends it when it's preceded by a non-space and not followed by a digit. Write `\$` for a literal dollar sign.

## Figures

Drills can have a `figure` (or a list of them); lessons can include them as fenced blocks: ` ```plot `, ` ```shape ` or ` ```figure ` followed by the JSON. Any number can be an expression using the drill's values and functions.

```json
{
  "type": "plot",
  "x": [-5, 5], "y": [-4, 12],
  "functions": ["f", { "f": "2x + 1", "label": "g", "dashed": true }],
  "tangents": [{ "f": "f", "at": "p" }],
  "shade": [{ "f": "f", "from": 0, "to": "b" }],
  "points": [[0, 1], { "at": ["p", "f(p)"], "label": "P", "open": false }],
  "caption": "f and its tangent at P"
}
```

- `type`: `plot` (grid, axes and ticks), `shape` (a plain diagram with true proportions; the view fits the shapes when `x`/`y` are left out), or `numberline` (one horizontal line over the `x` range; put points and segments at y = 0, e.g. an open point and an arrow for $x > 2$). Lessons use ` ```numberline ` blocks for these.
- `xLabel`, `yLabel`: axis titles for plots (default x and y). `equal: true` gives a plot the same scale on both axes so circles look round. `"yAxisAt": "left"` and `"xAxisAt": "bottom"` move an axis and its numbers to the edge (useful when numbers at x = 0 would sit on the data); `"grid": false` hides grid and axes.
- `curves`: parametric curves `{ "x": "3cos(t)", "y": "2sin(t)", "t": [0, "2pi"] }`; polar curves as `r(t)cos(t)`, `r(t)sin(t)`.
- `slopeField`: `{ "f": "x - y", "step": 0.5 }` draws the slope field of dy/dx = f(x, y).
- `vectorField`: `{ "u": "-y", "v": "x", "step": 1 }` draws arrows scaled to fit; when a few arrows near a singularity are far longer than the rest, they are capped so the others stay visible.
- `bars`: `[{ "x": 1, "height": 4, "width": 1, "label": "A" }, …]` for histograms and bar charts. When bars have labels, the x-axis numbers are left out so the two don't overlap.
- `functions`: a drill function name or an expression in `x`; optional `label`, `color`, `dashed`, `from`, `to`. Curves break at asymptotes and are clipped to the view.
- `tangents`, `shade` (between `f` and the x-axis, or `g`), `points`, `segments` (`from`, `to`, `label`, `arrow`, `dashed`), `polygons`, `circles` (`center`, `r`), `labels` (`at`, `text`), `rightAngles` (`[vertex, a, b]`), `width`, `caption`. Text fields can use `{placeholders}`. Curve, point and segment labels are placed automatically where they cover the fewest lines and other text (try the usual spot first, then nearby ones); `labels` stay exactly where you put them.

The bundled `samples/math-sampler-course.json` (built by `content/math-sampler/build.py`) shows all of this: algebra, geometry, trig, physics, calculus and graphing.

The course editor validates drills and shows a live sample (with its figure and answer) as you type.

## Local virtual machine labs

Set `vmLab` on a lesson to use two local Linux VMs. Learners can run the machines in the Windows, macOS or Linux desktop app and view previously saved results on other platforms.

| Scenario ID | Learner activity | Authored fields |
| --- | --- | --- |
| `linux-nfs-autofs-v1` | Repeatable NFS practice, scored out of four | `vmLab` |
| `linux-nfs-autofs-exam-v1` | Timed NFS practical, scored out of four | `vmLab`, optional `vmExamMinutes` |
| `rhcsa-rhel10-practice-v1` | Fixed ten-area RHCSA practice form, 180 minutes, 300 practice points | `vmLab` |
| `linux-admin-exam-v1` | Timed, weighted practical across the selected machines | `vmLab`, required `vmTasks`, optional `vmExamMinutes` |

The following lesson can be imported in a course with a module named `linux`.

```json
{
  "id": "multi-task-practical",
  "module": "linux",
  "title": "Administer a client and a server",
  "body": "Work on each task on its designated VM.",
  "vmLab": "linux-admin-exam-v1",
  "vmExamMinutes": 30,
  "vmTasks": [
    { "id": "client-operator", "points": 3 },
    { "id": "server-team-directory", "points": 4 },
    { "id": "client-nfs", "points": 3 }
  ]
}
```

Select one to ten distinct built-in tasks in display order. See the VM guide for the complete task catalog. The fixed RHCSA form supplies its own rubric and duration. Give each task 1–100 whole points. A timed lesson defaults to 20 minutes and accepts whole durations from 1 to 240 minutes. The engine fixes the duration and task weights when each learner begins. A later course revision applies to new attempts.

The client account objective checks that `labtech` belongs to `labops`. The server directory objective checks that `/srv/team` belongs to `labops` with mode `2770`. The NFS objective checks autofs and the expected file on the remote filesystem at `/mnt/projects`. Each objective must pass at submission and after its assigned VM reboots. The engine reports both observations and can resume a partially graded submission.

See the [RHCSA practice exam](../samples/rhcsa-10-practice-exam.json), [importable demonstration](../samples/demo-vm-lab.json) and [host setup and grading guide](VM_LABS.md).

### Course tools

Set `practiceEnvironment` to `"almalinux-10.3"` to offer a desktop practice terminal or `"none"` to disable it. The terminal reuses the installed AlmaLinux practice kit and keeps a separate working environment for each learner and course. Existing RHCSA and Ansible packages retain their original practice disks. Lessons with a graded VM exercise keep their own exercise environment.

Set `calculator` to `"none"`, `"basic"`, `"scientific"` or `"graphing"`. Learners can hide an offered calculator. Older courses that omit the calculator setting retain the subject default. Both settings travel with course exports and published revisions.
