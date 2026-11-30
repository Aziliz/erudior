import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import MathText from "./MathText";
import { marked } from "marked";
import DOMPurify from "dompurify";
import type { GlossaryEntry } from "../lib/types";
import { protectMath } from "../lib/math";
import { protectFigures } from "../lib/figure";
import { protectDiagrams } from "../lib/diagram";
import { protectExamples, revealExample } from "../lib/examples";
import { protectManipulatives, type ManipSpec } from "../lib/manip";
import { LessonManipulative } from "./Manipulative";
import { handlePhonicsClick, hydratePhonics, protectPhonics } from "../lib/phonics";
import { elementItem, markReadUnits, READ_LANG, readUnits, sectionUnits, type AudioLib } from "../lib/readAloud";
import { canSpeak, onVoices, speaker } from "../lib/speech";
import { assignTarget, protectAssignments, type BlockLink, type LinkInfo } from "../lib/work";
import { mediaClick, prepareMedia, protectMedia, releaseMedia } from "../lib/dialogue";
import { saveBlob } from "../lib/storage";
import { protectLessonBlocks } from "../lib/lessonBlocks";
import { hydrateTimelines } from "../lib/timeline";
import { protectCode } from "../lib/code";
import { rubyHtml } from "../lib/kana";
import { copyTranscriptCommand, renderCommandTranscript } from "../lib/commandTranscript";
import { scanLessonFences } from "../lib/lessonFences";
import { loadKanjiStrokes, needsKanjiStrokes } from "../lib/kanjiLoad";
import { loadHanziStrokes, needsHanziStrokes, tracedHanzi } from "../lib/hanziLoad";
import type { TraceScript } from "../lib/handwriting";
import type { PronScheme } from "../lib/types";
import { protectPron, pronInlineHtml, type PronContext } from "../lib/pronBlocks";
import { setScheme } from "../lib/pronunciation";
import { hasGreek } from "../lib/greek";

marked.setOptions({ gfm: true, breaks: false });

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** [[term]] / [[term|shown]] → a button that opens the glossary entry. */
function linkTerms(md: string): string {
  return md.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, term: string, shown?: string) => {
    const t = term.trim();
    return `<button type="button" class="gloss" data-term="${escapeHtml(t)}">${escapeHtml((shown ?? t).trim())}</button>`;
  });
}

export function findTerm(glossary: GlossaryEntry[], term: string): GlossaryEntry | undefined {
  // Exact spelling first, so symbols that differ only in case (N newton, n refractive index;
  // H henry, h Planck's constant) find the right entry; then ignore case.
  const exact = glossary.find((g) => g.term === term || g.aliases?.includes(term));
  if (exact) return exact;
  const t = term.toLowerCase();
  return glossary.find(
    (g) => g.term.toLowerCase() === t || g.aliases?.some((a) => a.toLowerCase() === t),
  );
}

// Chinese and Japanese have no spaces between words, so a line break inside a paragraph
// (a soft break, which HTML shows as a space) joins the lines directly when both sides are
// CJK text or furigana.
const CJK = "\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff01-\uff60";
const CJK_BREAK = new RegExp(`([${CJK}]|</ruby>|</span>)\n(?=[${CJK}]|<ruby[ >]|<span class="pa")`, "g");
export function joinCjkBreaks(html: string): string {
  return html.replace(CJK_BREAK, "$1");
}

/**
 * `script` "zh": a Chinese course, whose ```trace blocks trace Han characters as hanzi.
 * `pron`: the course language and its pronunciation schemes, for ```pron blocks and {pron=…} marks.
 */
export function renderMarkdown(md: string, scope?: Record<string, number>, assign?: (l: BlockLink) => LinkInfo | undefined, script?: TraceScript, pron?: PronContext, legacyConsole = false): string {
  // Shield ordinary fences before *any* interactive parser. A literal tutorial
  // containing nested widget fences must remain code, including longer/tilde
  // fences that the legacy widget regular expressions do not understand.
  let token = "ERUDIORINERTFENCE";
  while (md.includes(token)) token += "X";
  const inert: string[] = [];
  const fences = scanLessonFences(md).filter(fence => !fence.interactive || fence.kind === "code");
  for (const fence of fences.reverse()) {
    const original = md.slice(fence.start, fence.end);
    const code = fence.interactive ? protectCode(original) : undefined;
    const transcript = fence.closed && (fence.kind === "console" || legacyConsole && fence.kind === "text") && !fence.info ? renderCommandTranscript(fence.body) : undefined;
    const rendered = transcript ?? (code ? code.restore(code.text) : marked.parse(original, { async: false }) as string);
    const index = inert.push(DOMPurify.sanitize(rendered)) - 1;
    md = md.slice(0, fence.start) + `\n\n${token}${index}END\n\n` + md.slice(fence.end);
  }
  const restoreInert = (html: string) => html.replace(new RegExp(`<p>${token}(\\d+)END</p>|${token}(\\d+)END`, "g"),
    (_match, paragraph, inline) => inert[Number(paragraph ?? inline)]);
  // Assignment links (```assignment blocks) become cards with an Open button.
  const assigns = protectAssignments(md, assign);
  md = assigns.text;
  // Pronunciation-specific text (```pron <scheme>): each body through this same pipeline.
  const prons = protectPron(md, (body) => renderMarkdown(body, scope, assign, script, pron, legacyConsole), pron ?? {});
  md = prons.text;
  const sub = (field: string) => renderMarkdown(field, scope, undefined, undefined, pron);
  // Figures (```plot / ```figure blocks) and math are rendered separately and slotted
  // back in after Markdown, so Markdown never mangles their contents.
  // Worked examples (```example blocks): each field goes through this same pipeline.
  // Phonics blocks (```sounds, ```blend, ```trace) are finished HTML built from escaped text.
  const phonics = protectPhonics(md, script);
  const examples = protectExamples(phonics.text, sub);
  // Dialogues and speaking practice (```dialogue / ```speak): lines rendered the same way.
  const media = protectMedia(examples.text, sub);
  md = media.text;
  // Manipulatives (```manipulative blocks): a static picture here; the component mounts controls.
  const manips = protectManipulatives(md);
  md = manips.text;
  // Maps, timelines and simulations: same idea (their short text fields use this pipeline too).
  const blocks = protectLessonBlocks(md, sub);
  md = blocks.text;
  const diags = protectDiagrams(md);
  const figs = protectFigures(diags.text, scope);
  // Code (```code blocks, other fences, `spans`) is set aside before math, since code is never math.
  const code = protectCode(figs.text);
  const math = protectMath(code.text);
  // Furigana ({漢字|かんじ} → <ruby>) runs after code and math are set aside, so braces there stay.
  const parsed = marked.parse(linkTerms(rubyHtml(math.text)), { async: false }) as string;
  const html = diags.restore(code.restore(math.restore(figs.restore(joinCjkBreaks(pron ? pronInlineHtml(parsed, pron) : parsed)))));
  // An empty corner header cell is announced as a blank header; make it a plain cell.
  const tidy = html.replace(/<th([^>]*)>\s*<\/th>/g, "<td$1></td>");
  const clean = DOMPurify.sanitize(tidy, {
    ADD_TAGS: ["marker", "clipPath"],
    ADD_ATTR: ["data-term", "type", "marker-end", "marker-start", "clip-path", "refX", "refY", "orient", "markerWidth", "markerHeight"],
  });
  return restoreInert(prons.restore(blocks.restore(phonics.restore(assigns.restore(examples.restore(media.restore(manips.restore(mathHeaders(clean)))))))));
}

/** A table header holding only math gets plain text for screen readers too (KaTeX's MathML
 * alone doesn't count as header text for every screen reader). */
function mathHeaders(html: string): string {
  if (!html.includes("<th") || !html.includes("katex") || typeof document === "undefined") return html;
  const t = document.createElement("template");
  t.innerHTML = html;
  let changed = false;
  for (const th of t.content.querySelectorAll("th")) {
    if (!th.querySelector(".katex")) continue;
    const rest = th.cloneNode(true) as HTMLElement;
    rest.querySelectorAll(".katex").forEach((k) => k.remove());
    if (rest.textContent?.trim()) continue;
    const tex = [...th.querySelectorAll(".katex")]
      .map((k) => (k.querySelector("annotation")?.textContent || k.querySelector(".katex-html")?.textContent || "").trim())
      .join(" ");
    const sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = tex;
    th.append(sr);
    changed = true;
  }
  return changed ? t.innerHTML : html;
}

/**
 * Course italics mark the target language (lang="de", "la", "grc"…). Refined by script where the
 * course language says which: in a Greek course, italics in Latin letters are a transliteration
 * (grc-Latn); in a Latin course, italics in Greek letters are Greek (grc).
 */
export function emLang(code: string, text: string): string {
  const base = code.split("-")[0];
  if (base === "grc" && !hasGreek(text) && /[A-Za-z]/.test(text)) return "grc-Latn";
  if (base === "la" && hasGreek(text) && !/[A-Za-z]/.test(text)) return "grc";
  return code;
}

/** Add lang="…" to <em>, blockquotes and dialogue/speech text (see emLang). */
export function markEmphasis(html: string, code: string): string {
  const refine = code === "grc" || code.startsWith("grc-") || code === "la" || code.startsWith("la-");
  const withEm = refine
    ? html.replace(/<em>([\s\S]*?)<\/em>/g, (_m, inner: string) => `<em lang="${emLang(code, inner.replace(/<[^>]*>/g, ""))}">${inner}</em>`)
    : html.replace(/<em>/g, `<em lang="${code}">`);
  return withEm
    .replace(/<blockquote>/g, `<blockquote lang="${code}">`)
    .replace(/<p class="(dlg-text|spk-text)">/g, `<p class="$1" lang="${code}">`);
}

/** Section headings that get their own color (every math/science lesson ends with these). */
const SECTION_KINDS: [RegExp, string][] = [
  [/^key points$|^quick review$|^summary$|^in short$/i, "sec-key"],
  [/^common mistakes$|^watch out$|^pitfalls$/i, "sec-mistakes"],
];
const CALLOUTS: [RegExp, string][] = [
  [/^(exam tip|tip|strategy|remember|hint)\b/i, "callout-tip"],
  [/^(warning|caution|watch out|careful|note)\b/i, "callout-warn"],
];

/**
 * Lessons get color for structure (website and app alike): "Key points" and "Common mistakes"
 * sections, worked examples, tips and named rules or theorems each get a tinted box, so a long
 * lesson isn't a wall of the same gray. Dialogue and reading texts in language courses stay plain.
 */
export function decorateLesson(html: string, opts: { foreign?: boolean } = {}): string {
  if (typeof document === "undefined" || (!html.includes("<h2") && !html.includes("<h3") && !html.includes("<blockquote"))) return html;
  const root = document.createElement("div");
  root.innerHTML = html;
  // Wrap "## Key points" / "## Common mistakes" sections and "### Example …" blocks.
  const wrap = (head: Element, cls: string, stop: (el: Element) => boolean) => {
    const box = document.createElement("section");
    box.className = `lesson-box ${cls}`;
    head.before(box);
    let el: Element | null = head;
    while (el && (el === head || !stop(el))) {
      const next: Element | null = el.nextElementSibling;
      box.append(el);
      el = next;
    }
  };
  for (const h of [...root.querySelectorAll(":scope > h2")]) {
    const kind = SECTION_KINDS.find(([re]) => re.test(h.textContent?.trim() ?? ""))?.[1];
    if (kind) wrap(h, kind, (el) => /^H[12]$/.test(el.tagName));
  }
  for (const h of [...root.querySelectorAll(":scope > h3, :scope > h4")]) {
    if (/^(worked )?example\b/i.test(h.textContent?.trim() ?? "")) wrap(h, "sec-example", (el) => /^H[1-4]$/.test(el.tagName) || el.tagName === "SECTION");
  }
  if (!opts.foreign)
    for (const q of [...root.querySelectorAll("blockquote")]) {
      const lead = q.firstElementChild?.firstElementChild;
      if (!lead || lead.tagName !== "STRONG" || q.firstElementChild?.firstChild !== lead) continue;
      const label = lead.textContent?.trim() ?? "";
      q.classList.add(CALLOUTS.find(([re]) => re.test(label))?.[1] ?? "callout-rule");
    }
  return root.innerHTML;
}

interface Pop {
  entry?: GlossaryEntry;
  term: string;
  x: number;
  y: number;
}

export default function Markdown({
  source,
  glossary = [],
  className = "prose",
  scope,
  foreignLang,
  read,
  assignments,
  ttsLang,
  notes,
  html: prerendered,
  legacyConsole = false,
  decorate = true,
  pron,
}: {
  /** Latin and Greek courses: the pronunciation schemes (```pron blocks name them). */
  pron?: PronScheme[];
  source: string;
  legacyConsole?: boolean;
  /**
   * Read-aloud: marks each paragraph, heading, list item, table and equation as something a
   * reader can read (data-ra), and with `buttons` adds a read button to each. `lib` is the
   * course's recorded audio (it also gives phonics blocks their sounds).
   */
  read?: { lib?: AudioLib; buttons?: boolean };
  /** Lessons: what the ```assignment cards show, and what Open does. Keep the object stable (memoize it). */
  assignments?: { info: (l: BlockLink) => LinkInfo | undefined; open: (l: BlockLink) => void };
  /** `source` is already sanitized HTML from renderMarkdown (the reader's line-numbered verse). */
  html?: boolean;
  /** Color "Key points", examples and tips (lessons); off for texts in the reader. */
  decorate?: boolean;
  /** Voice for read-aloud in dialogue and speaking blocks (e.g. "de-DE"); default foreignLang. */
  ttsLang?: string;
  /** Footnotes in the text (lib/reader.ts footnotes): note buttons open them. */
  notes?: { id: string; n: number; text: string }[];
  /** Language courses: italic text is the target language (authoring convention), so mark it
   * with lang="…" for screen readers and the browser's hyphenation (WCAG 3.1.2). */
  foreignLang?: string;
  glossary?: GlossaryEntry[];
  className?: string;
  /** Values for expressions inside figures (drills). */
  scope?: Record<string, number>;
}) {
  const marking = !!read;
  // Kanji tracing strokes load on first use (their own chunk); the lesson redraws when they arrive.
  // Chinese courses trace Han characters as hanzi, with their own strokes (also loaded on first use).
  const script: TraceScript = foreignLang === "zh" ? "zh" : undefined;
  const needKanji = !prerendered && (script === "zh" ? needsHanziStrokes(source) : needsKanjiStrokes(source));
  // Hanzi come in chunks (by HSK band): load the ones that hold this lesson's characters.
  const hanzi = needKanji && script === "zh" ? tracedHanzi(source).join("") : "";
  const [kanjiReady, setKanjiReady] = useState(0);
  useEffect(() => {
    if (!needKanji) return;
    let alive = true;
    (script === "zh" ? loadHanziStrokes(hanzi) : loadKanjiStrokes()).then(
      () => alive && setKanjiReady((n) => n + 1),
      (e) => console.error(`${script === "zh" ? "Hanzi" : "Kanji"} strokes didn't load`, e),
    );
    return () => {
      alive = false;
    };
  }, [needKanji, script, hanzi]);
  const readButtons = !!read?.buttons;
  const html = useMemo(() => {
    const plain = prerendered ? source : renderMarkdown(source, scope, assignments?.info, script, { lang: foreignLang, schemes: pron }, legacyConsole);
    const decorated = decorate && className.includes("prose") ? decorateLesson(plain, { foreign: !!foreignLang }) : plain;
    const out = marking ? markReadUnits(decorated, readButtons) : decorated;
    if (!foreignLang) return out;
    const code = foreignLang.replace(/[^A-Za-z-]/g, "");
    // Dialogues and reading texts are blockquotes in the target language, too.
    return markEmphasis(out, code);
    // kanjiReady: not read here, but the kanji pads need redrawing once the strokes have loaded.
  }, [source, scope, foreignLang, script, className, marking, readButtons, assignments, prerendered, legacyConsole, decorate, kanjiReady, pron]);
  const [pop, setPop] = useState<Pop | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // Manipulative blocks get their controls here, rendered into each block's box.
  const [manips, setManips] = useState<{ el: HTMLElement; spec: ManipSpec }[]>([]);
  useLayoutEffect(() => {
    const found: { el: HTMLElement; spec: ManipSpec }[] = [];
    body.current?.querySelectorAll<HTMLElement>("figure.manip[data-manip]").forEach((el) => {
      try {
        found.push({ el, spec: JSON.parse(el.dataset.manip ?? "") as ManipSpec });
        el.querySelector(".manip-static")?.setAttribute("hidden", "");
      } catch {
        // Keep the static picture.
      }
    });
    setManips(found);
  }, [html]);

  // Wide display math scrolls sideways in its box; such a box must be reachable by keyboard.
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const mark = () =>
      el.querySelectorAll<HTMLElement>(".math-display").forEach((m) => {
        if (m.scrollWidth > m.clientWidth + 1) {
          m.tabIndex = 0;
          m.setAttribute("role", "group");
          m.setAttribute("aria-label", "Equation (scroll sideways to see all of it)");
        } else if (m.hasAttribute("tabindex")) {
          m.removeAttribute("tabindex");
          m.removeAttribute("role");
          m.removeAttribute("aria-label");
        }
      });
    mark();
    // Equations widen once KaTeX's fonts load, and when the column changes width.
    let alive = true;
    document.fonts?.ready.then(() => alive && mark());
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => mark());
    ro?.observe(el);
    window.addEventListener("resize", mark);
    return () => {
      alive = false;
      ro?.disconnect();
      window.removeEventListener("resize", mark);
    };
  }, [html]);

  // Mermaid diagrams: drawn after render, and redrawn in the new colors when the theme changes.
  useEffect(() => {
    const el = body.current;
    if (!el || !el.querySelector("figure.diagram")) return;
    let alive = true;
    const draw = () => {
      if (alive) import("../lib/mermaidRender").then((m) => (alive ? m.renderDiagrams(el) : undefined));
    };
    draw();
    const obs = new MutationObserver(draw);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener?.("change", draw);
    return () => {
      alive = false;
      obs.disconnect();
      mq?.removeEventListener?.("change", draw);
    };
  }, [html]);

  // Runnable code blocks: the editor and Run button load only when a block is on the page.
  useEffect(() => {
    const el = body.current;
    if (!el || !el.querySelector("figure.code-block")) return;
    let undo: (() => void) | undefined;
    let alive = true;
    import("../lib/codeBlocks").then((m) => {
      if (alive) undo = m.mountCodeBlocks(el);
    });
    return () => {
      alive = false;
      undo?.();
    };
  }, [html]);

  // Timelines become horizontal and zoomable when there's room; maps and simulations mount
  // their interactive parts (loaded only when a lesson has one).
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const undoTimelines = el.querySelector("figure.tl") ? hydrateTimelines(el) : null;
    let alive = true;
    let unmount: (() => void) | null = null;
    if (el.querySelector("figure.geo-map, figure.sim"))
      import("./LessonWidgets").then((m) => {
        if (alive) unmount = m.mountWidgets(el);
      });
    return () => {
      alive = false;
      undoTimelines?.();
      unmount?.();
    };
  }, [html]);

  // Read buttons and phonics sounds: hidden where nothing can be heard (no voice, no
  // recording), shown again if voices load later; the button being read is marked.
  const lib = read?.lib;
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const update = () => {
      const tts = canSpeak(READ_LANG);
      for (const b of el.querySelectorAll<HTMLButtonElement>("button.ra-btn")) {
        const unit = el.querySelector<HTMLElement>(`[data-ra="${b.dataset.raBtn}"]`);
        b.hidden = !tts && !(unit && elementItem(unit, lib).clip);
      }
      hydratePhonics(el, { lib, lang: READ_LANG });
    };
    update();
    const offVoices = onVoices(update);
    const offSpeaker = speaker.subscribe(() => {
      const st = speaker.getState();
      for (const b of el.querySelectorAll<HTMLButtonElement>("button.ra-btn"))
        b.classList.toggle("is-playing", st.status !== "idle" && st.owner === `ra-${b.dataset.raBtn}`);
    });
    return () => {
      offVoices();
      offSpeaker();
    };
  }, [html, lib]);

  // Dialogue and speaking blocks: hide recording where it can't work; when the text changes or
  // the page closes, stop the sound and drop the student's recordings (they're never kept).
  useEffect(() => {
    const el = body.current;
    if (!el || !el.querySelector(".dlg, .spk")) return;
    prepareMedia(el);
    return () => releaseMedia(el);
  }, [html]);

  function readButton(btn: HTMLElement) {
    const root = body.current;
    const id = btn.dataset.raBtn;
    const unit = root?.querySelector<HTMLElement>(`[data-ra="${id}"]`);
    if (!root || !unit) return;
    const owner = `ra-${id}`;
    const st = speaker.getState();
    if (st.owner === owner && st.status !== "idle") return speaker.stop();
    const units = btn.dataset.raScope === "section" ? sectionUnits(readUnits(root), unit) : [unit];
    speaker.play(
      units.map((u) => elementItem(u, lib)),
      { lang: READ_LANG, owner, scroll: units.length > 1 },
    );
  }

  function onClick(e: React.MouseEvent) {
    const target = e.target as Element;
    const copy = target.closest<HTMLButtonElement>("button.command-copy");
    if (copy) { void copyTranscriptCommand(copy); return; }
    const rb = target.closest<HTMLElement>("button.ra-btn");
    if (rb) return readButton(rb);
    // "Switch to …" in a hidden ```pron block's note.
    const ps = target.closest<HTMLElement>("button.pron-switch");
    if (ps?.dataset.pronSet && ps.dataset.pronLang) return setScheme(ps.dataset.pronLang, ps.dataset.pronSet);
    if (handlePhonicsClick(target, { lib, lang: READ_LANG })) return;
    if (revealExample(target)) return;
    if (
      mediaClick(target, {
        lang: ttsLang ?? foreignLang,
        save: (r, name) => saveBlob(r.blob, name, "Recording", name.split(".").pop() ?? "webm"),
      })
    )
      return;
    const link = assignTarget(target);
    if (link) {
      assignments?.open(link);
      return;
    }
    const fn = (e.target as HTMLElement).closest<HTMLElement>("button.fn-ref");
    const el = fn ?? (e.target as HTMLElement).closest<HTMLElement>("button.gloss");
    if (!el) return;
    const note = fn ? notes?.find((n) => n.id === fn.dataset.fn) : undefined;
    const term = fn ? `Note ${note?.n ?? ""}` : (el.dataset.term ?? "");
    const box = el.getBoundingClientRect();
    const host = ref.current!.getBoundingClientRect();
    setPop({
      term,
      entry: fn ? (note ? { term, definition: note.text } : undefined) : findTerm(glossary, term),
      x: Math.min(box.left - host.left, host.width - 340),
      y: box.bottom - host.top + 6,
    });
  }

  return (
    <div className="md-host" ref={ref}>
      <div ref={body} className={className} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
      {manips.map((m, i) => createPortal(<LessonManipulative spec={m.spec} />, m.el, `manip-${i}-${html.length}`))}
      {pop && (
        <>
          <div className="pop-scrim" onClick={() => setPop(null)} />
          <div className="gloss-pop" style={{ left: Math.max(0, pop.x), top: pop.y }} role="dialog" aria-label={pop.term}>
            <div className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
              <strong>{pop.entry?.term ?? pop.term}</strong>
              <button className="btn ghost sm" onClick={() => setPop(null)} aria-label="Close">
                ✕
              </button>
            </div>
            <p>{pop.entry ? <MathText text={pop.entry.definition} /> : "This term isn't in the glossary yet."}</p>
          </div>
        </>
      )}
    </div>
  );
}
