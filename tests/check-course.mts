// Checks a course file thoroughly: every drill generates, accepts its own correct
// answer and rejects a wrong one, figures render, all math notation parses in KaTeX,
// and no TeX leaks outside $…$. Lessons' quizzes and drills must point at real items.
//
//   npx tsx tests/check-course.mts samples/math/algebra.json [more files…]
//
// Exits non-zero and lists every problem found. Also used by tests/drills.test.mts.
import { readFileSync } from "node:fs";
import katex from "katex";
import { normalizeCourse } from "../src/lib/course.ts";
import { generate, checkAll } from "../src/lib/drills.ts";
import { renderFigure } from "../src/lib/figure.ts";
import { fractionText } from "../src/lib/answers.ts";
import { splitMath } from "../src/lib/math.ts";
import type { FigureSpec } from "../src/lib/types.ts";
import { blankCount, isCorrect, qtype } from "../src/lib/questions.ts";
import { MERMAID_BLOCK, mermaidA11y } from "../src/lib/diagram.ts";
import { EXAMPLE_BLOCK, exampleProblems, parseExample } from "../src/lib/examples.ts";
import { MANIP_BLOCK, manipProblems, readSpec, solution, startState, targetProblems } from "../src/lib/manip.ts";
import { PHONICS_BLOCK, parseTrace, parseUnits, phonicsProblems } from "../src/lib/phonics.ts";
import { letterGuide } from "../src/lib/handwriting.ts";
import { addKanjiStrokes } from "../src/lib/kanjiStrokes.ts";
import KANJI_STROKES from "../src/lib/kanjiStrokes.data.ts";
import { loadHanziStrokes, tracedHanzi } from "../src/lib/hanziLoad.ts";
import { clipKey, isAudioValue } from "../src/lib/readAloud.ts";
import { workProblems } from "../src/lib/work.ts";
import { MEDIA_BLOCK, mediaProblems, parseMedia } from "../src/lib/dialogue.ts";
import { textProblems } from "../src/lib/reader.ts";
import { audioBytes, isAudioSrc } from "../src/lib/audio.ts";
import { lessonBlockProblems } from "../src/lib/lessonBlocks.ts";
import { MAP_BLOCK, parseMapSpec, type MapSpec } from "../src/lib/mapSpec.ts";
import { buildMap } from "../src/lib/mapGeo.ts";
import { samePlace } from "../src/lib/mapNames.ts";
import { parseSpan, parseTimeline, TIMELINE_BLOCK } from "../src/lib/timeline.ts";
import { parseSim, SIM_BLOCK } from "../src/lib/sims.ts";
import { spawnSync } from "node:child_process";
import vm from "node:vm";
import { DEFAULT_TIME_LIMIT, codeBlockProblems, findCodeBlocks, judge, testCall, type CodeLang } from "../src/lib/code.ts";
import type { Question } from "../src/lib/types.ts";
import { pythonPath, runJsNode, runPythonNode } from "./code-node.mts";
import { hasKanji, isKanaOnly, moraCount, morae, normJa, rubyProblems, validAccent } from "../src/lib/kana.ts";
import { hasHan, pinyinProblems, pinyinReadingProblem } from "../src/lib/pinyin.ts";
import { scriptCourse, scriptProblems } from "../src/lib/zhScript.ts";
import * as OpenCC from "opencc-js";
import { drillableWord, normalizeToneSettings, riskySingle, toneItemProblem, toneSettingsProblems, toneSyllables } from "../src/lib/tones.ts";
import { checkRecallClassical, checkRecallJa } from "../src/lib/vocab.ts";
import { isClassical } from "../src/lib/classical.ts";
import { classicalCourseProblems, pronTextProblems } from "../src/lib/classicalCheck.ts";
import { normalizePronunciations } from "../src/lib/course.ts";
import { bankOrder, buildAnswers, buildWarnings, indicesFor, readsAsAnswer } from "../src/lib/sentenceBuild.ts";

// Kanji in ```trace blocks: the app loads their strokes on demand; the checker has them all.
addKanjiStrokes(KANJI_STROKES);
// Chinese courses trace hanzi (Make Me a Hanzi) instead: their strokes come in chunks (one per HSK
// band), and checkCourse loads the ones a course traces.
import { conjMissing, conjWordProblem, conjWordWarnings, deNoun, formsForClass, settingFits } from "../src/lib/conjugation.ts";
import { ALL_CLASSES, CONJ_FORMS, isClassical, languageClasses, languageFormKeys, languageForms, settingClasses } from "../src/lib/courseConjugation.ts";

let mermaidParse: ((src: string) => Promise<unknown>) | null = null;
async function parseMermaid(src: string): Promise<void> {
  if (!mermaidParse) {
    const { JSDOM } = await import("jsdom");
    const dom = new JSDOM("<!doctype html><html><body></body></html>");
    const g = globalThis as Record<string, unknown>;
    g.window ??= dom.window;
    g.document ??= dom.window.document;
    const { default: mermaid } = await import("mermaid");
    mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });
    mermaidParse = (s) => mermaid.parse(s);
  }
  await mermaidParse(src);
}

/** A syntax error in a lesson's code block (JavaScript via vm, Python via python3 if present). */
function compileProblem(lang: CodeLang, code: string): string | null {
  if (lang === "javascript") {
    try {
      new vm.Script(`(async function () {\n${code}\n})`, { filename: "block.js" });
      return null;
    } catch (e) {
      return String((e as Error).message);
    }
  }
  const py = pythonPath();
  if (!py) return null;
  const r = spawnSync(py, ["-I", "-c", "import sys\ncompile(sys.stdin.read(), '<block>', 'exec')"], { input: code, encoding: "utf8", timeout: 10000 });
  return r.status === 0 ? null : (r.stderr.trim().split("\n").pop() ?? "syntax error");
}

/**
 * A code exercise: its model solution passes every test and its starter code doesn't (in Node
 * for JavaScript; with the system's python3 for Python, skipped without one).
 */
async function checkExercise(q: Question, say: (s: string) => void): Promise<void> {
  const spec = q.code!;
  if (!spec.solution) return say(`question ${q.id}: code exercise has no "solution" (shown to students after they check)`);
  const jobs = spec.tests.map((t) => ({ stdin: t.stdin, call: testCall(spec, t), args: t.args }));
  const limit = spec.timeLimit ?? DEFAULT_TIME_LIMIT;
  const run = async (code: string) => (spec.language === "javascript" ? await runJsNode(code, jobs, limit) : runPythonNode(code, jobs, limit));
  const sol = await run(spec.solution);
  if (!sol) return; // no python3 here
  spec.tests.forEach((t, i) => {
    const o = judge(spec, t, sol[i]);
    if (!o.ok)
      say(
        `question ${q.id}: the model solution fails test ${i + 1} (${o.label}): ` +
          (o.problem ?? `expected ${o.expected ?? JSON.stringify(o.expectedOut)}, got ${o.actual ?? JSON.stringify(o.actualOut)}`),
      );
  });
  const starter = await run(spec.starter);
  if (starter && spec.tests.every((t, i) => judge(spec, t, starter[i]).ok)) say(`question ${q.id}: the starter code already passes every test`);
}

/** `warnings` collects things to look at again that aren't errors (e.g. ichidan/godan look-alikes). */
/** Every string in a course file (for the hanzi its trace blocks need). */
function courseStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(courseStrings);
  return v && typeof v === "object" ? Object.values(v).flatMap(courseStrings) : [];
}

export async function checkCourse(file: string, opts: { runs?: number; money?: boolean; warnings?: string[] } = {}): Promise<string[]> {
  const problems: string[] = [];
  const say = (s: string) => problems.push(s);
  const warn = (s: string) => {
    if (!opts.warnings?.includes(s)) opts.warnings?.push(s);
  };
  const raw = JSON.parse(readFileSync(file, "utf8"));
  const c = normalizeCourse(raw);
  const runs = opts.runs ?? 40;
  const diagrams: { where: string; src: string }[] = [];
  const maps: { where: string; spec: MapSpec; places?: string[] }[] = [];
  const codeChecks: { where: string; lang: CodeLang; code: string }[] = [];

  // --- Notation -----------------------------------------------------------------
  const japanese = c.language?.code === "ja";
  const chinese = c.language?.code === "zh";
  if (chinese) await loadHanziStrokes(courseStrings(raw).flatMap(tracedHanzi));
  const pronIds = (c.language?.pronunciations ?? []).map((p) => p.id);
  const checkText = (where: string, text: string | undefined, allowFigures = false) => {
    if (!text) return;
    // ```pron blocks and {pron=…} marks (Latin, Greek): a scheme the course declares.
    for (const p of pronTextProblems(text, pronIds)) say(`${where}: ${p}`);
    // Japanese courses: furigana markup {漢字|かんじ} must have a kanji base and a kana reading.
    if (japanese) for (const p of rubyProblems(text)) say(`${where}: ${p.match}: ${p.problem}`);
    // Chinese courses: pinyin markup {汉字|hàn zì}: Han characters, one marked syllable each.
    if (chinese) for (const p of pinyinProblems(text)) say(`${where}: ${p.match}: ${p.problem}`);
    let t = text;
    if (allowFigures) {
      // Worked examples: report malformed blocks, then check their fields like the lesson text.
      for (const p of exampleProblems(t)) say(`${where}: ${p}`);
      // Phonics blocks (sounds, blend, trace): their own checks; they hold no math.
      const script = chinese ? "zh" : undefined;
      for (const p of phonicsProblems(t, script)) say(`${where}: ${p}`);
      // Every traced letter, kana, kanji and hanzi must have strokes to draw (kanji: the KanjiVG
      // data; hanzi, in Chinese courses: Make Me a Hanzi).
      for (const m of t.matchAll(PHONICS_BLOCK))
        if (m[1] === "trace") for (const ch of parseTrace(m[2], m[3], script).letters) if (!letterGuide(ch, script)?.strokes.length) say(`${where}: trace: no stroke data for "${ch}"`);
      t = t.replace(PHONICS_BLOCK, "");
      // Runnable code blocks: well formed, and the code at least compiles.
      for (const p of codeBlockProblems(t)) say(`${where}: ${p}`);
      for (const b of findCodeBlocks(t)) if (b.language) codeChecks.push({ where, lang: b.language, code: b.source });
      t = t.replace(EXAMPLE_BLOCK, (_m, info: string, body: string) => {
        const ex = parseExample(info, body);
        return ["", ex.title, ex.problem, ...ex.steps, ex.answer, ""].filter((x) => x !== undefined).join("\n\n");
      });
      // Manipulatives: options and starting state must make sense.
      for (const p of manipProblems(t)) say(`${where}: ${p}`);
      t = t.replace(MANIP_BLOCK, "");
      // Dialogues and speaking practice: report malformed blocks, then check the lines' text.
      for (const p of mediaProblems(t)) say(`${where}: ${p}`);
      t = t.replace(MEDIA_BLOCK, (_m, kind: "dialogue" | "speak", info: string, body: string) => {
        const b = parseMedia(kind, info, body);
        return ["", b.title, ...b.lines.flatMap((l) => [l.text, l.translation]), ""].filter((x) => x !== undefined).join("\n\n");
      });
      // Maps, timelines and simulations: malformed blocks, then their text fields like the lesson
      // text; map place names are looked up on the base map below.
      for (const p of lessonBlockProblems(t)) say(`${where}: ${p}`);
      t = t.replace(MAP_BLOCK, (_m, _i: string, body: string) => {
        const spec = parseMapSpec(body);
        maps.push({ where, spec });
        return ["", spec.title, spec.caption, ""].filter((x) => x !== undefined).join("\n\n");
      });
      t = t.replace(TIMELINE_BLOCK, (_m, _i: string, body: string) => {
        const tl = parseTimeline(body);
        return ["", tl.title, tl.caption, ...tl.eras.map((e) => e.text), ...tl.events.map((e) => e.text), ""].filter((x) => x !== undefined).join("\n\n");
      });
      t = t.replace(SIM_BLOCK, (_m, info: string, body: string) => {
        const sim = parseSim(info, body);
        return ["", sim.title, sim.caption, ""].filter((x) => x !== undefined).join("\n\n");
      });
      t = t.replace(/```(plot|figure|shape|numberline)\s*\n([\s\S]*?)```/g, (_m, kind: string, body: string) => {
        try {
          const spec = JSON.parse(body) as FigureSpec;
          if (!spec.type) spec.type = kind === "shape" ? "shape" : kind === "numberline" ? "numberline" : "plot";
          renderFigure(spec);
        } catch (e) {
          say(`${where}: figure block: ${(e as Error).message}`);
        }
        return "";
      });
      t = t.replace(MERMAID_BLOCK, (_m, body: string) => {
        diagrams.push({ where, src: body });
        return "";
      });
      // Images: alt text required; only embedded (data:) images load in the desktop app.
      for (const m of t.matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)) {
        if (!m[1].trim()) say(`${where}: image without alt text (![alt](…))`);
        if (!m[2].startsWith("data:")) say(`${where}: image "${m[2].slice(0, 60)}" isn't embedded; put it in the course's images/ folder`);
      }
      t = t.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
      // Code spans and blocks aren't math.
      t = t.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
    }
    for (const seg of splitMath(t)) {
      if (seg.math) {
        try {
          katex.renderToString(seg.text, { displayMode: !!seg.display, throwOnError: true, strict: "ignore" });
        } catch (e) {
          say(`${where}: TeX error in "${seg.text.slice(0, 80)}": ${(e as Error).message.split("\n")[0]}`);
        }
      } else if (!opts.money) {
        const m = /\\[A-Za-z]{2,}|\$(?![\d\s.,])|\^\{|_\{/.exec(seg.text);
        if (m) {
          const at = Math.max(0, m.index - 30);
          say(`${where}: TeX outside $…$ near "${seg.text.slice(at, m.index + 30).replace(/\n/g, " ")}"`);
        }
      }
    }
  };

  for (const l of c.lessons) checkText(`lesson ${l.id}`, l.body, true);
  for (const r of c.references) checkText(`reference ${r.id}`, r.body, true);
  for (const b of c.banks)
    for (const q of b.questions) {
      const kind = qtype(q);
      // explainDiagram: bare Mermaid source, drawn under the explanation after checking.
      if (q.explainDiagram) {
        if (q.explainDiagram.includes("```")) say(`question ${q.id} explainDiagram: bare Mermaid source only, no \`\`\` fences`);
        else diagrams.push({ where: `question ${q.id} explainDiagram`, src: q.explainDiagram });
      }
      const parts: [string, string | undefined][] = [
        ["stem", q.stem],
        ["explanation", q.explanation],
        ...q.choices.map((ch, i): [string, string] => [kind === "order" ? `item ${i + 1}` : `choice ${i + 1}`, ch]),
        ...(q.left ?? []).map((l, i): [string, string] => [`left ${i + 1}`, l]),
        ...(q.accept ?? []).flatMap((a, i) => a.map((x, j): [string, string] => [kind === "build" ? `other order ${i + 1} tile ${j + 1}` : `blank ${i + 1} answer ${j + 1}`, x])),
        ...(q.tiles ?? []).map((x, i): [string, string] => [`tile ${i + 1}`, x]),
        ...(q.distractors ?? []).map((x, i): [string, string] => [`distractor ${i + 1}`, x]),
        ...(q.prompt ? [["prompt", q.prompt] as [string, string]] : []),
        ...(q.image?.caption ? [["image caption", q.image.caption] as [string, string]] : []),
      ];
      if (kind === "code") {
        // Code exercises: the prompt is Markdown; the model solution must pass and the starter must not.
        checkText(`question ${q.id} stem`, q.stem, true);
        checkText(`question ${q.id} explanation`, q.explanation);
        await checkExercise(q, say);
        continue;
      }
      for (const [what, t] of parts) checkText(`question ${q.id} ${what}`, t);
      // Questions render as plain text with math, not Markdown.
      for (const [what, t] of parts)
        if (t && (/^\s*\|.*\|\s*$/m.test(t) || /\*\*[^*]+\*\*|(^|[\s(])\*[^*\s][^*\n]*?[^*\s]\*(?=$|[\s.,;:)])|(^|[\s(])_[^_\s][^_\n]*?_(?=$|[\s.,;:)])|`/.test(t.replace(/\$[^$]*\$/g, "").replace(/_{3,}/g, ""))))
          say(`question ${q.id} ${what}: uses Markdown (tables, bold, italics, backticks), which questions don't render`);
      if (q.image && !q.image.alt.trim()) say(`question ${q.id}: image without alt text`);
      if (q.image && !q.image.src.startsWith("data:")) say(`question ${q.id}: image isn't embedded (put it in the course's images/ folder)`);
      if (kind === "text") {
        if ((q.accept ?? []).length !== blankCount(q)) say(`question ${q.id}: blanks and accept lists don't match`);
        if (!isCorrect(q, (q.accept ?? []).map((a) => a[0]))) say(`question ${q.id}: its own first accepted answer is rejected`);
        if (isCorrect(q, (q.accept ?? []).map(() => "zzqx"))) say(`question ${q.id}: a nonsense answer is accepted`);
      }
      if (kind === "match" || kind === "label") {
        if (new Set(q.choices).size !== q.choices.length) say(`question ${q.id}: the same choice is listed twice`);
        if (q.choices.some((ch) => ch.includes("$"))) say(`question ${q.id}: ${kind} answers are shown in a drop-down list, which can't show math; use plain text (math is fine on the left side)`);
        if (!isCorrect(q, q.answer)) say(`question ${q.id}: its own answer is rejected`);
      }
      if (kind === "order" && !isCorrect(q, q.choices.map((_, i) => i))) say(`question ${q.id}: the correct order is rejected`);
      if (kind === "build") {
        // Sentence builders: every correct order builds from the tiles and is accepted; the
        // starting bank doesn't already read as a sentence; no repeated alternatives.
        if ((q.tiles ?? []).length < 2) say(`question ${q.id}: a sentence builder needs at least two "tiles"`);
        buildAnswers(q).forEach((a, i) => {
          const idx = indicesFor(q, a);
          const what = i === 0 ? '"tiles"' : `"accept" entry ${i}`;
          if (!idx) say(`question ${q.id}: ${what} uses a tile that isn't in "tiles" or "distractors"`);
          else if (!isCorrect(q, idx)) say(`question ${q.id}: ${what} is rejected`);
        });
        for (const w of buildWarnings(q)) say(`question ${q.id}: ${w}`);
        if (readsAsAnswer(q, bankOrder(q)))
          say(`question ${q.id}: so many orders are right that the tiles can't start out of order`);
        if (isCorrect(q, [0])) say(`question ${q.id}: one tile alone is accepted`);
        if (q.joiner === " " && japanese) say(`question ${q.id}: "joiner" is a space in a Japanese course (Japanese is written without spaces)`);
        if (q.choices.length || q.answer.length) say(`question ${q.id}: sentence builders use "tiles"; leave "choices" and "answer" empty`);
      }
      if (kind === "tone") {
        // Tone questions: characters the voice reads + their marked pinyin, one syllable each.
        const problem = toneItemProblem(q.text ?? "", q.reading ?? "");
        if (!chinese) say(`question ${q.id}: tone questions are for Chinese courses (language code "zh")`);
        if (problem) say(`question ${q.id}: ${problem}`);
        else {
          const syls = toneSyllables(q.text!, q.reading!);
          const tones = syls.map((s) => s.tone);
          if (!isCorrect(q, tones)) say(`question ${q.id}: its own tones are rejected`);
          if (isCorrect(q, tones.map((t) => (t === 4 ? 1 : t + 1)))) say(`question ${q.id}: wrong tones are accepted`);
          const risk = riskySingle(syls);
          if (risk && !q.audio?.src) warn(`question ${q.id}: ${risk}`);
        }
        if (q.choices.length || q.answer.length) say(`question ${q.id}: tone questions use "text" and "reading"; leave "choices" and "answer" empty`);
      }
      // Listening text is spoken and shown as written: reading or script markup would be read aloud.
      if (q.audio?.text && /\{[^{}|\n]+\|[^{}\n]+\}|\{=|=\}|\{\+|\+\}/.test(q.audio.text))
        say(`question ${q.id}: audio text has {…|…}, {=…=} or {+…+} markup; write the words plainly (the voice reads it as written)`);
      if (kind === "model") {
        const r = readSpec(q.model);
        for (const p of [...r.problems, ...targetProblems(r.model, q.target)]) say(`question ${q.id}: model: ${p}`);
        const sol = q.target ? solution(r.model, q.target) : null;
        if (!sol || !isCorrect(q, sol)) say(`question ${q.id}: model: its own answer is rejected`);
        if (isCorrect(q, startState(r.model))) say(`question ${q.id}: model: the starting model is already right`);
      }
      // Early-reader extras.
      if (q.listen !== undefined && !q.listen.trim()) say(`question ${q.id}: "listen" is empty`);
      if (q.blend) {
        const word = clipKey(parseUnits(q.blend.join(" ")).map((u) => u.show).join(""));
        if (q.blend.length < 2) say(`question ${q.id}: "blend" needs at least two sounds`);
        if (kind === "choice" && !q.choices.some((ch) => clipKey(ch).split(" ").includes(word)))
          say(`question ${q.id}: none of the choices is "${word}", the word its blend sounds spell`);
      }
      if (kind === "order" && q.dates) {
        const ys = q.dates.map((d) => parseSpan(d)?.a.y ?? NaN);
        if (ys.some((y, i) => i > 0 && y < ys[i - 1])) say(`question ${q.id}: "dates" aren't oldest first, but the items must be listed in the correct (time) order`);
      }
      if (kind === "map" || kind === "timeline") {
        if (new Set(q.choices).size !== q.choices.length) say(`question ${q.id}: the same choice is listed twice`);
        if (q.choices.some((ch) => ch.includes("$"))) say(`question ${q.id}: ${kind} answers are shown in a drop-down list, which can't show math; use plain text`);
        if (!isCorrect(q, q.targets ?? q.answer)) say(`question ${q.id}: its own answer is rejected`);
      }
      if (kind === "map") maps.push({ where: `question ${q.id} map`, spec: parseMapSpec(q.map ?? ""), places: q.targets ?? q.marks });
      if (kind === "timeline") {
        const ys = (q.slots ?? []).map((d) => parseSpan(d)?.a.y ?? NaN);
        if (ys.some((y, i) => i > 0 && y < ys[i - 1])) say(`question ${q.id}: list "slots" oldest first, so the numbers read left to right on the timeline`);
        for (const e of parseTimeline(q.timeline ?? "").eras) checkText(`question ${q.id} timeline`, e.text);
      }
    }
  // Cards are Markdown like lessons (pictures, figures, diagrams and examples all render).
  for (const d of c.decks) for (const k of d.cards) (checkText(`card ${k.id} front`, k.front, true), checkText(`card ${k.id} back`, k.back, true));
  for (const g of c.glossary) checkText(`glossary ${g.term}`, g.definition);
  // Student work: writing prompts, lab text and the activity log prompt are Markdown like lessons.
  for (const w of c.writing ?? []) checkText(`writing ${w.id} prompt`, w.prompt, true);
  for (const l of c.labs ?? []) {
    checkText(`lab ${l.id} intro`, l.intro, true);
    l.steps.forEach((s, i) => checkText(`lab ${l.id} step ${i + 1}`, s.text, true));
    for (const q of l.questions) checkText(`lab ${l.id} question ${q.id}`, q.prompt, true);
  }
  checkText("activityLog prompt", c.activityLog?.prompt, true);
  for (const p of workProblems(c)) say(p);

  // --- Recorded audio ---------------------------------------------------------------
  for (const [key, v] of Object.entries(c.audio ?? {})) {
    if (!isAudioValue(v)) say(`audio "${key.slice(0, 40)}": not a data:audio URL, an audio file path or say:<text>`);
    else if (v.startsWith("data:") && v.length > 550_000) say(`audio "${key.slice(0, 40)}": the recording is over 400 KB; shorten it or lower its bit rate`);
    else if (!v.startsWith("data:") && !/^say:/i.test(v)) say(`audio "${key.slice(0, 40)}": isn't embedded (only data: URLs play in the desktop app)`);
  }

  // --- Reader texts --------------------------------------------------------------------
  const firstBank = [...c.banks].sort((a, b) => b.questions.length - a.questions.length)[0];
  for (const p of textProblems(c.texts ?? [], new Set(firstBank?.questions.map((q) => q.id) ?? []), raw.texts)) say(p);
  for (const t of c.texts ?? []) {
    if (t.about) checkText(`text ${t.id} about`, t.about, true);
    for (const g of t.glossary ?? []) checkText(`text ${t.id} glossary ${g.term}`, g.definition);
    for (const s of t.sections) checkText(`text ${t.id} section ${s.id}`, s.body, true);
  }

  // --- Japanese vocabulary --------------------------------------------------------------
  if (japanese)
    for (const v of c.vocab ?? []) {
      const where = `word ${v.id}`;
      if (hasKanji(v.term) && !v.reading) say(`${where}: "${v.term}" has kanji, so it needs a kana "reading"`);
      if (v.reading && !isKanaOnly(normJa(v.reading))) say(`${where}: "reading" must be kana only (got "${v.reading}")`);
      if (/[a-zA-Z]/.test(v.term)) say(`${where}: "term" has Latin letters; Japanese terms are kana/kanji`);
      if (/[{}|]/.test(v.term)) say(`${where}: "term" must be plain text (put the reading in "reading", not furigana markup)`);
      const typed = v.reading ?? v.term;
      if ((v.directions ?? ["meaning", "recall"]).includes("recall") && !checkRecallJa(v, typed).ok)
        say(`${where}: typing its reading "${typed}" isn't accepted`);
      for (const x of [v.example, v.note]) if (x) for (const p of rubyProblems(x)) say(`${where}: ${p.match}: ${p.problem}`);
    }

  // --- Chinese vocabulary: term in characters (simplified), reading in marked pinyin ---------
  if (chinese)
    for (const v of c.vocab ?? []) {
      const where = `word ${v.id}`;
      if (/[{}|]/.test(v.term)) say(`${where}: "term" must be plain text (put the pinyin in "reading", not markup)`);
      else if (!hasHan(v.term)) say(`${where}: "term" must be written in Chinese characters (got "${v.term}")`);
      else if (!v.reading) say(`${where}: "${v.term}" needs a "reading": its pinyin with tone marks, syllables separated by spaces`);
      else {
        const p = pinyinReadingProblem(v.term, v.reading, true);
        if (p) say(`${where}: "reading" "${v.reading}": ${p}`);
      }
      for (const x of [v.example, v.note]) if (x) for (const p of pinyinProblems(x)) say(`${where}: ${p.match}: ${p.problem}`);
      if (v.trad !== undefined && (typeof v.trad !== "string" || [...v.trad].length !== [...v.term].length || !hasHan(v.trad)))
        say(`${where}: "trad" must be the term in traditional characters, character for character`);
    }

  // --- Latin and Greek: NFC, no look-alike letters, final sigma, dict/gender, schemes -----------
  if (isClassical(c.language?.code)) {
    for (const p of classicalCourseProblems(raw, c.language!.code)) say(p);
    for (const v of c.vocab ?? []) {
      if (!(v.directions ?? ["meaning", "recall"]).includes("recall")) continue;
      if (!checkRecallClassical(v, v.term).ok) say(`word ${v.id}: typing its term "${v.term}" isn't accepted`);
      if (v.dict && !checkRecallClassical(v, v.dict).ok) say(`word ${v.id}: typing its dict "${v.dict}" isn't accepted`);
    }
  }
  if (raw.language?.pronunciations !== undefined) {
    const list = normalizePronunciations(raw.language.pronunciations) ?? [];
    if (!Array.isArray(raw.language.pronunciations) || list.length !== raw.language.pronunciations.length)
      say(`language.pronunciations: a list of { "id": "restored", "label": "Restored classical" } with unique lower-case ids`);
    else if (list.length < 2) say(`language.pronunciations: list at least two schemes (one needs no switch)`);
  }

  // --- Chinese script switch: the app's conversion equals OpenCC s2tw + the course's overrides --
  if (chinese) for (const p of scriptProblems(raw, s2tw())) say(p);
  // Trace blocks in Traditional must still be traceable.
  if (chinese && c.language?.traditional)
    for (const l of scriptCourse(c, true).lessons)
      for (const p of phonicsProblems(l.body, "zh")) if (/can't be traced/.test(p)) say(`lesson ${l.id} (Traditional): ${p}`);
  // --- Tone drills (language.tones): Chinese only; the unlocking lesson exists; words to drill ----
  if (raw.language?.tones !== undefined) {
    const t = normalizeToneSettings(raw.language.tones);
    if (!chinese) say(`language.tones: tone drills are for Chinese courses (language code "zh")`);
    else if (!t) say(`language.tones: must be true or an object ({ "lesson", "max", "round" })`);
    else {
      for (const [path, message] of toneSettingsProblems(raw.language)) say(`${path}: ${message}`);
      if (t.lesson && !t.from && !c.lessons.some((l) => l.id === t.lesson)) say(`language.tones.lesson: no lesson "${t.lesson}"`);
      const words = (c.vocab ?? []).filter((v) => drillableWord(v.term, v.reading, t.max ?? 2));
      if (!words.length) say(`language.tones: no word in "vocab" can be drilled (words of 1 to ${t.max ?? 2} syllables with a valid "reading")`);
    }
  }

  // Pitch accent: a whole number (or list of them) from 0 to the reading's mora count, Japanese only.
  for (const [i, v] of (Array.isArray(raw.vocab) ? raw.vocab : []).entries()) {
    if (v?.pitch === undefined) continue;
    const where = `word ${v.id ?? i + 1}`;
    if (!japanese) {
      say(`${where}: "pitch" (pitch accent) is only for Japanese courses`);
      continue;
    }
    const kana = typeof v.reading === "string" && v.reading ? v.reading : typeof v.term === "string" && !hasKanji(v.term) ? v.term : "";
    if (!kana) continue; // a kanji term without a reading is reported above
    const n = moraCount(kana);
    const list: unknown[] = Array.isArray(v.pitch) ? v.pitch : [v.pitch];
    if (!list.length) say(`${where}: "pitch" is an empty list; give the accent as a number, or leave it out`);
    for (const a of list)
      if (!validAccent(a, n))
        say(`${where}: "pitch" ${JSON.stringify(a)} isn't an accent for "${kana}": use a whole number from 0 (flat) to ${n} (its morae: ${morae(kana).join("・")})`);
    if (new Set(list).size !== list.length) say(`${where}: "pitch" lists the same accent twice`);
  }

  // --- Conjugation drills ---------------------------------------------------------------------
  {
    const lang = c.language?.code ?? "";
    const rawConj = raw.language?.conjugation;
    const settings = c.language?.conjugation;
    const own = new Set(c.lessons.map((l) => l.id));
    const usable = [...languageForms(lang)];
    if (rawConj !== undefined) {
      if (!Array.isArray(rawConj?.forms)) say(`language.conjugation: needs "forms": [{ "form": "…", "lesson": "…" }]`);
      else
        for (const f of rawConj.forms) {
          const form = f?.form;
          if (!CONJ_FORMS.includes(form)) say(`language.conjugation: unknown form "${form}" (${usable.join(", ") || "only Japanese, German, Spanish, French, Latin and Greek have conjugation drills"})`);
          else if (!(usable as string[]).includes(form)) say(`language.conjugation: "${form}" isn't a ${c.language?.name ?? lang} form (${usable.join(", ")})`);
        }
      const entryKey = (f: { form?: string; conj?: unknown }) => `${f?.form}|${Array.isArray(f?.conj) ? [...f.conj].sort().join(",") : "*"}`;
      if (Array.isArray(rawConj?.forms) && new Set(rawConj.forms.map(entryKey)).size < rawConj.forms.length)
        say(`language.conjugation: a form is listed twice for the same classes`);
      if (Array.isArray(rawConj?.forms))
        for (const f of rawConj.forms) {
          if (f?.conj === undefined) continue;
          if (!Array.isArray(f.conj) || !f.conj.length) say(`language.conjugation form ${f?.form}: "conj" must be a non-empty list of classes`);
          else for (const k of f.conj) if (!settingClasses(lang).includes(k)) say(`language.conjugation form ${f?.form}: unknown class "${k}" in conj (${settingClasses(lang).join(", ")})`);
        }
      if (rawConj?.round !== undefined && settings?.round === undefined) say(`language.conjugation.round: must be a whole number from 1 to 100`);
    }
    for (const s of settings?.forms ?? [])
      if (s.lesson && !s.from && !own.has(s.lesson)) say(`language.conjugation form ${s.form}: unknown lesson "${s.lesson}"`);
    const conjugatable = (c.vocab ?? []).filter((v) => v.conj);
    for (const [i, v] of (Array.isArray(raw.vocab) ? raw.vocab : []).entries()) {
      if (v?.conj !== undefined && !(ALL_CLASSES.includes(v.conj) && languageClasses(lang).includes(v.conj)))
        say(`word ${v.id ?? i + 1}: unknown "conj" "${v.conj}" (${languageClasses(lang).join(", ")})`);
      // Latin and Greek forms keys are slots of the word's class: the generator checks them.
      if (v?.forms !== undefined && !isClassical(lang))
        for (const k of Object.keys(v.forms ?? {})) if (!languageFormKeys(lang).includes(k)) say(`word ${v.id ?? i + 1}: unknown forms.${k} (${languageFormKeys(lang).join(", ")})`);
      if (v?.noForms !== undefined) {
        if (!v.conj) say(`word ${v.id ?? i + 1}: "noForms" without "conj"`);
        for (const f of Array.isArray(v.noForms) ? v.noForms : [v.noForms])
          if (!CONJ_FORMS.includes(f)) say(`word ${v.id ?? i + 1}: unknown form "${f}" in noForms`);
      }
    }
    for (const v of c.vocab ?? []) {
      const p = conjWordProblem(lang, v);
      if (p) say(`word ${v.id}: ${p}`);
      const adjClass = v.conj === "adj" || v.conj === "i-adj" || v.conj === "ii-adj" || v.conj === "na-adj";
      if (v.conj && v.pos && !isClassical(lang) && (adjClass ? !/adj/.test(v.pos) : !/verb/.test(v.pos))) warn(`word ${v.id}: "conj" ${v.conj} on a word whose pos is "${v.pos}"`);
      for (const w of conjWordWarnings(lang, v)) warn(`word ${v.id}: ${w}`);
      // Latin and Greek: every drilled form of the word generates or comes from its table.
      if (!p && isClassical(lang))
        for (const s of settings?.forms ?? []) {
          if (!formsForClass(lang, v).includes(s.form) || !settingFits(lang, s, v)) continue;
          const missing = conjMissing(lang, v, s.form);
          if (missing.length)
            say(`word ${v.id}: ${s.form} (${missing.map((m) => m.slot).join(", ")}) can't be generated: give its forms${missing[0].why ? ` (${missing[0].why})` : ""}, or list "${s.form}" in noForms`);
        }
    }
    if (settings && !conjugatable.length) say(`language.conjugation: no vocabulary has "conj", so there's nothing to drill`);
    if (conjugatable.length && !settings) warn(`vocabulary has "conj" but the course has no language.conjugation, so no forms are drilled`);
    if (lang === "de" && settings?.forms.some((f) => f.form.startsWith("adj-")) && !(c.vocab ?? []).some((v) => deNoun(v)))
      say(`language.conjugation: adjective endings need nouns written with their article ("der Hund")`);
  }

  // --- Sound -----------------------------------------------------------------------------
  const big = (src: string) => audioBytes(src) > 400_000;
  for (const [i, v] of (Array.isArray(raw.vocab) ? raw.vocab : []).entries()) {
    if (v?.audio === undefined) continue;
    if (!isAudioSrc(v.audio)) say(`word ${v.id ?? i + 1}: "audio" must be a data:audio/…;base64 URL`);
    else if (big(v.audio)) say(`word ${v.id ?? i + 1}: the audio clip is over 400 KB`);
  }
  for (const b of c.banks)
    for (const q of b.questions) {
      if (!q.audio) continue;
      if (q.audio.src && big(q.audio.src)) say(`question ${q.id}: the audio clip is over 400 KB`);
      if (!q.audio.src && !(q.audio.lang ?? c.language?.tts ?? c.language?.code)) say(`question ${q.id}: audio with only "text" needs a "lang" (or a course "language") for the voice`);
      if (!q.audio.text) say(`question ${q.id}: audio needs "text" (the words said), shown after answering and to anyone who can't play it`);
    }

  // --- References between parts ---------------------------------------------------
  const qids = new Set(c.banks.flatMap((b) => b.questions.map((q) => q.id)));
  const dids = new Set(c.drills.map((d) => d.id));
  const rids = new Set(c.references.map((r) => r.id));
  for (const l of c.lessons) {
    l.quiz?.forEach((q) => qids.has(q) || say(`lesson ${l.id}: quiz question ${q} missing`));
    l.drills?.forEach((d) => dids.has(d) || say(`lesson ${l.id}: drill ${d} missing`));
    l.refs?.forEach((r) => rids.has(r) || say(`lesson ${l.id}: reference ${r} missing`));
  }
  for (const m of c.modules) m.quiz?.forEach((q) => qids.has(q) || say(`module ${m.id}: quiz question ${q} missing`));

  // --- Drills ------------------------------------------------------------------------
  for (const d of c.drills) {
    // A TeX group like \frac{dz}{dt} gets filled in if a drill value is named dz.
    const names = new Set([...Object.keys(d.vars ?? {}), ...Object.keys(d.calc ?? {})]);
    for (const [what, text] of [["prompt", d.prompt], ["solution", d.solution]] as const)
      for (const m of text.matchAll(/\\(?:[dt]?frac|text|textrm|mathrm|operatorname|mathbf|mathit|boldsymbol)\{(\w+)\}/g))
        if (names.has(m[1])) say(`drill ${d.id} ${what}: TeX "${m[0]}" clashes with the drill value {${m[1]}} (rename the value)`);
    for (let i = 0; i < runs; i++) {
      let g;
      try {
        g = generate(d);
      } catch (e) {
        say(`drill ${d.id}: can't generate: ${String(e)}`);
        break;
      }
      checkText(`drill ${d.id} prompt`, g.prompt);
      checkText(`drill ${d.id} solution`, g.solution);
      g.parts.forEach((p, j) => {
        checkText(`drill ${d.id} answer ${j + 1}`, p.display);
        if (p.spec.label) checkText(`drill ${d.id} label ${j + 1}`, p.spec.label);
      });
      for (const [what, text] of [["prompt", g.prompt], ["solution", g.solution], ...g.parts.map((p, j) => [`label ${j + 1}`, p.spec.label ?? ""] as const)] as const) {
        const m = /\{[A-Za-z_]\w*:\w+\}/.exec(text);
        if (m) say(`drill ${d.id}: unfilled placeholder ${m[0]} in ${what} (unknown name or format)`);
      }
      if (/NaN|Infinity|undefined/.test(g.prompt + g.solution)) say(`drill ${d.id}: NaN/Infinity/undefined in text: ${(g.prompt + " | " + g.solution).slice(0, 160)}`);
      const scope = Object.fromEntries(Object.entries(g.values).filter(([, v]) => typeof v === "number")) as Record<string, number>;
      for (const f of g.figures) {
        try {
          renderFigure(f, scope, g.funcs);
        } catch (e) {
          say(`drill ${d.id}: figure: ${String(e)}`);
        }
      }
      const usesHigher = g.parts.some(
        (p) => p.spec.kind === "expression" && (/\b(deriv|integ|solve|limit|extremum|sum|prod)\(/.test(p.spec.expression!) || Object.keys(g.funcs).some((f) => new RegExp(`\\b${f}\\s*\\(`).test(p.spec.expression!))),
      );
      if (!usesHigher) {
        const typed = g.parts.map((p) => {
          if (p.spec.kind === "expression") {
            const vars = p.spec.variables ?? ["x"];
            return p.spec.expression!.replace(/\b([A-Za-z_]\w*)\b(?!\s*\()/g, (m) =>
              m in g.values && !vars.includes(m) ? `(${g.values[m]})` : m,
            );
          }
          if (p.spec.kind === "fraction") return fractionText(p.target!);
          const t = p.target!;
          return p.spec.format === "money" ? t.toFixed(2) : p.spec.format === "money0" || p.spec.format === "integer" ? String(Math.round(t)) : String(t);
        });
        const ok = checkAll(g, typed);
        if (!ok.every((r) => r.ok)) {
          say(`drill ${d.id}: correct answer rejected: typed ${JSON.stringify(typed)}, expected ${g.parts.map((p) => p.display).join(" / ")}`);
          break;
        }
      }
      const wrong = checkAll(g, g.parts.map((p) => (p.spec.kind === "expression" ? "x^7 + 13" : String((p.target ?? 0) + 1.37 + 0.6 * Math.abs(p.target ?? 0)))));
      if (wrong.some((r) => r.ok)) {
        say(`drill ${d.id}: wrong answer accepted`);
        break;
      }
    }
  }
  // --- Diagrams ------------------------------------------------------------------
  for (const d of diagrams) {
    const a11y = mermaidA11y(d.src);
    if (!a11y.title || !a11y.description) say(`${d.where}: mermaid diagram needs accTitle: and accDescr: lines (what it shows, for screen readers)`);
    try {
      await parseMermaid(d.src);
    } catch (e) {
      say(`${d.where}: mermaid error: ${String((e as Error).message ?? e).split("\n").slice(0, 3).join(" ")}`);
    }
  }

  // --- Maps: every place name must be on the map ------------------------------------
  for (const m of maps) {
    if (m.spec.problems.length) continue; // already reported
    let built;
    try {
      built = await buildMap(m.spec);
    } catch (e) {
      say(`${m.where}: map can't be drawn: ${(e as Error).message}`);
      continue;
    }
    for (const n of built.missing) say(`${m.where}: "${n}" isn't on the ${m.spec.base === "none" ? "map" : `${m.spec.base} base map`}${m.spec.base === "world" ? " (country names from Natural Earth, e.g. United States, Democratic Republic of the Congo)" : ""}`);
    for (const p of built.problems) say(`${m.where}: ${p}`);
    for (const n of m.places ?? []) {
      const on = built.regions.some((r) => samePlace(m.spec.base, r.name, n)) || built.points.some((p) => samePlace(m.spec.base, p.name, n));
      if (!on) say(`${m.where}: "${n}" isn't a region or point on this map`);
    }
  }

  // --- Code blocks in lessons: they must at least compile ------------------------------
  for (const c of codeChecks) {
    const err = compileProblem(c.lang, c.code);
    if (err) say(`${c.where}: code block doesn't compile: ${err}`);
  }

  // --- Honors -------------------------------------------------------------------------
  const honorsLesson = new Set(c.lessons.filter((l) => l.honors || c.modules.find((m) => m.id === l.module)?.honors).map((l) => l.id));
  for (const m of c.modules.filter((m) => !m.honors)) {
    const core = c.lessons.filter((l) => l.module === m.id && !honorsLesson.has(l.id));
    if (!core.length) say(`module ${m.id}: has only honors lessons (mark the module honors: true)`);
    const honorsQs = new Set(c.lessons.filter((l) => l.module === m.id && honorsLesson.has(l.id)).flatMap((l) => l.quiz ?? []));
    if (m.quiz?.some((q) => honorsQs.has(q))) say(`module ${m.id}: its module quiz uses honors questions`);
  }

  // One message per distinct problem.
  return [...new Set(problems)];
}

let opencc: ((s: string) => string) | undefined;
/** OpenCC s2tw (Taiwan forms; opencc-js, the same data as the courses build's pip opencc). */
function s2tw() {
  return (opencc ??= OpenCC.Converter({ from: "cn", to: "tw" }));
}

if (process.argv[1]?.endsWith("check-course.mts")) {
  let total = 0;
  for (const f of process.argv.slice(2)) {
    const warnings: string[] = [];
    const p = await checkCourse(f, { warnings });
    total += p.length;
    console.log(p.length ? `${f}: ${p.length} problem(s)\n  ${p.join("\n  ")}` : `${f}: OK`);
    if (warnings.length) console.log(`${f}: ${warnings.length} warning(s) to review\n  ${warnings.join("\n  ")}`);
  }
  if (total) process.exit(1);
}
