// Questions' explainDiagram (Mermaid drawn under the explanation after checking): kept by
// parsing, accepted by canonical (signed) authoring, and checked by tests/check-course.mts.
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { emptyCourse, exportCourseSnapshot, normalizeCourse } from "../src/lib/course.ts";
import { normalizeBank } from "../src/lib/validate.ts";
import { canonicalAuthoringFromCourse, validateCanonicalAuthoring } from "../src/lib/canonicalAuthoring.ts";
import { reviewBaseline } from "../src/lib/reviewSnapshot.ts";
import { checkCourse } from "./check-course.mts";

const GOOD = "flowchart TD\n  accTitle: Argument map\n  accDescr: Two premises support the conclusion.\n  P1[Premise 1] --> C[Conclusion]\n  P2[Premise 2] --> C";
const bankWith = (explainDiagram?: string) => ({
  format: "examiner-bank",
  version: 1,
  id: "main",
  title: "Bank",
  sections: [],
  exam: { questionCount: 1, timeLimitMinutes: 10, passingPercent: 70 },
  questions: [{ id: "q1", topic: "Arguments", stem: "Which is the conclusion?", choices: ["A", "B"], answer: [0], explanation: "A is supported.", ...(explainDiagram === undefined ? {} : { explainDiagram }) }],
});

// Parsing keeps it (trimmed); blank drops it.
assert.equal(normalizeBank(bankWith(`\n  ${GOOD}  \n`)).questions[0].explainDiagram, GOOD);
assert.equal("explainDiagram" in normalizeBank(bankWith("   ")).questions[0], false);
assert.equal("explainDiagram" in normalizeBank(bankWith()).questions[0], false);

// Canonical authoring accepts a string, rejects other types; course snapshots keep it.
const course = { ...emptyCourse("Diagram course"), banks: [bankWith(GOOD)] };
const payload = canonicalAuthoringFromCourse(JSON.parse(exportCourseSnapshot(normalizeCourse(course))));
assert.equal((payload.course.banks[0].questions[0] as { explainDiagram?: string }).explainDiagram, GOOD);
assert.deepEqual(validateCanonicalAuthoring(payload), []);
const bad = structuredClone(payload) as any;
bad.course.banks[0].questions[0].explainDiagram = 42;
assert.ok(validateCanonicalAuthoring(bad).some((e) => e.includes("explainDiagram")), "non-string explainDiagram rejected");

// Review snapshots hash it with the explanation (key side), not the question prompt.
const snap = await reviewBaseline(normalizeCourse(course));
const plain = await reviewBaseline(normalizeCourse({ ...course, banks: [bankWith()] }));
const hash = (s: typeof snap, kind: string) => s.entries.find((e) => JSON.parse(e.key)[0] === kind)!.hash;
assert.equal(hash(snap, "Question"), hash(plain, "Question"));
assert.notEqual(hash(snap, "Explanation"), hash(plain, "Explanation"));

// Checker: good diagram passes; missing accTitle, bad syntax and fences are reported.
const dir = mkdtempSync(join(tmpdir(), "explain-diagram-"));
async function problems(src: string): Promise<string[]> {
  const file = join(dir, `c${Math.random().toString(36).slice(2)}.json`);
  writeFileSync(file, JSON.stringify({ ...course, banks: [bankWith(src)] }));
  return (await checkCourse(file, { runs: 1 })).filter((p) => p.includes("explainDiagram"));
}
assert.deepEqual(await problems(GOOD), []);
assert.ok((await problems(GOOD.replace(/\n\s*accTitle:.*$/m, ""))).some((p) => p.includes("accTitle")), "missing accTitle flagged");
assert.ok((await problems(GOOD + "\n  C --> --> ((")).some((p) => p.includes("mermaid error")), "bad syntax flagged");
assert.ok((await problems("```mermaid\n" + GOOD + "\n```")).some((p) => p.includes("fences")), "fences flagged");

console.log("explain-diagram tests passed");
