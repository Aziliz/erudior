# Erudior: handoff

Refreshed 2026-11-04 (app v0.25.0). Read this first in a new chat. Sections below "Current state" are a running log, newest features first; older numbered versions are kept for history.

Jon prefers terse answers and wants clarifying questions asked rather than assumptions made.

## Current state (2026-11-03)

- **What it is:** Erudior (formerly Examiner) — a free study platform. Goal: a free K–12 homeschool app (Jon controls core courses) plus professional exam prep (Colorado real estate). Website erudior.com (marketing, download, roadmap), web app app.erudior.com (account-free public learning), desktop app (Windows .exe/.msi, macOS .dmg + Homebrew, Linux .deb/.rpm/AppImage; in-app auto-updates on) and an Android preview APK (GitHub release `android-preview`). Stays on 0.x until ready for homeschool families and teachers.
- **Repos:** app/engine/site/worker **Aziliz/erudior** (public; renamed from Aziliz/examiner 2026-10-26 — never create a repo named examiner). Course sources **Aziliz/erudior-courses** (private). Clone both side by side (`../erudior` from the courses repo); see erudior-courses `README.md` for the work loop (`content/math/build.py`, `build_course.py`, `check-module.sh`, `scripts/sync-to-app.sh`).
- **Where the newest status lives:** `docs/MASTER_ROADMAP.md` (Done/In-progress capabilities with PRs, CI runs and live checks, newest at top), `WORK_SESSION_HANDOFF.md` (Oct 28 overnight session), per-feature docs in `docs/` (ACCOUNT_*, ADMIN_CONTENT_STUDIO, ANDROID_*, CLASSROOM_WORKFLOWS, PARENT_PLANNING, ACADEMIC_RECORDS, STUDENT_WORKSPACE, APP_SIDEBAR, RELEASE_LANES, LANGUAGE_PROFICIENCY_TRACKS, …).
- **Done since v0.24.0 (Oct 26 – Nov 3, ~400 commits, PRs #55–#132):** canonical content model + signed release integrity; spreadsheet, document, transaction, branching, scientific and advanced-assessment engines; competency graph and diagnostics; interactive presentations, learning games and live-room modes; interop (CASE/QTI/LTI/Common Cartridge scaffolding); learner privacy and credential integrity; community creator parity with official courses (modules, controls, audio/reader/assignment authoring, spreadsheet workflows, author guide, K demo); public learning access (account-free, optional guest progress); offline course sharing; course and pathway progress (Math foundations, German A1–B1 pathways); student workspace/notebook; local academic records; parent homeschool planning; parent PIN + child switching (shared-device isolation); classroom/teacher workflows (groups, peer feedback, conferences, notices); logo navigation sidebar; Android preview pipeline.
- **In progress:** accounts (private OIDC/PostgreSQL foundation in `account-service/`, not deployed; public learning stays account-free); Teacher Content Studio (PR #131) is marked complete in docs/MASTER_ROADMAP.md.
- **Courses shipping:** 15 math/science (Pre-algebra → University Physics II), Biology, German A1/A2/B1, Japanese: Hiragana and Katakana, Japanese N5, Colorado Real Estate Broker (revision 15+). Every school course has honors lessons, pictures and the new question kinds. Roadmap next: Chemistry, English 9–12, histories, Government; K–8; Spanish; **Japanese JLPT N5–N1** (listed in `src/lib/roadmap.ts`, `docs/LANGUAGE_PROFICIENCY_TRACKS.md`).
- **Japanese (2026-11-04):** engine support (#134), kana tracing (#136), kana course (#143) and N5 (see "Japanese" below). Next on the track: N4.
- **Van Ed:** Jon is still taking the Van Ed Colorado pre-license course; the text comparison stalled at gated knowledge checks (details under "Content pipeline").

## Roadmap gaps and College Core (2026-11-09, branch roadmap/k12-gaps)

- **Roadmap (`src/lib/roadmap.ts`):** pre-K, K–5 Spanish/German/Latin, geography and state history, more K–8 language arts/social studies/science, HS electives (English, social studies, science, arts, logic, driver ed), all 39 AP courses, test prep (PSAT/SAT/ACT/CLEP/GED), career and technical education, ASL, Ancient Greek, Latin I–IV, Modern Hebrew, and a public college core (`college-*` groups; `PUBLIC_ROADMAP` now includes `prek` and `college-`). Titles must stay unique: availability matches catalog titles.
- **Jon's decisions:** college programs are general learning guides structured like a college program, not degrees; no credits or AA/AS. Every core course is a full course that also prepares for its CLEP exam where one exists. Base is Colorado's GT Pathways; each area's minimum is the strictest state requirement for that area (all 50 states + DC checked; notes and sources in `src/lib/collegeCoreProgram.ts`). Only World Religions for religion.
- **Engine:** study programs gained `pools` ("choose at least N" areas, optional `requirements` such as ≥1 arts and ≥1 literature, `theme` areas met by courses counted elsewhere, `defaults`) and `courseOutlines` (`studyPrograms.ts`: `programCourseIds`, `poolStatus`, `programPoolProblems`; `matchingProgram` accepts any selection from the program's courses). `StudyProgramCard` shows areas and per-area progress; the pathway editor offers every course in a followed program's areas.
- **College Core program:** 16 areas, 25-course minimum (themes shared), 72 courses to choose from incl. existing catalog math/physics/German. Tests: `tests/study-programs.test.mts`; browser: `scripts/college-core-browser.mjs` (`CHROMIUM_PATH=/usr/bin/google-chrome` here). `scripts/study-programs-browser.mjs` now scopes its follow click to the J.D. program.
- **College majors (2026-11-10):** 37 major programs (`major-*`) in `src/lib/majors{Science,Engineering,Social,HumanitiesArts,BusinessHealth}.ts`, built with `majorProgram` (notice: independent study, not a degree; no credits). Majors are staged like CS/EE, never include College Core, and reuse existing outlines by reference (`coreOutline`, `findOutline`, exported shared constants) — never redefine a course id. A major is skipped when over half its major-level courses already exist elsewhere: Biochemistry, Psychology (licensure program), Computer Engineering, Information Systems, Education, Astronomy (in Physics), International Relations (in Political Science), Classics, foreign-language majors, Management/Entrepreneurship (in Business Administration), Religious Studies (no religion courses), Studio Art (hands-on). Every program now sets `category`; new course titles must not equal a roadmap title or the roadmap course takes the college outline.
- **Roadmap outlines (2026-11-09):** every planned public roadmap course has an `outline` (modules, outcomes, capstone), shown collapsed on erudior.com/roadmap. Sources in order: a program's outline with the same title (College Core etc.), then `src/lib/roadmapOutlines/{k8,hs,electives}.ts` keyed by title, then `languageOutline` for modern-language levels (six shared proficiency bands mapped from CEFR/ACTFL/JLPT/HSK/TOPIK, plus script, tone, kanji/character and exam-format modules). `tests/public-roadmap.test.mts` fails if a planned course lacks one or an outline key matches no course. Roadmap section headings now use a darker gold in light mode (`--roadmap-gold`) for contrast.
- **License programs (2026-11-09):** 45 more staged programs in `healthPrograms.ts` (17), `tradePrograms.ts` (11), `professionalPrograms.ts` (17: business/law, engineering/education, public safety/IT), built with `programBuilder.ts`. Jon's rules: theory only (hands-on hours/skills happen at the real school, said in each notice); state-specific licenses are national theory plus a closing "check your state's board" note (`STATE_NOTE`). Shared outlines: `health-*` A&P/micro/terminology/pharmacology (Pre-Med now uses the shared A&P I/II), cosmetology courses (`cosmetologyOutline`) in barbering/esthetics/nails, `biz-*` accounting/tax/investments. Sources are exam owners' home pages (not deep links). 52 programs total, grouped by `programCategory` into collapsible categories on /programs, Library and Courses.
- **Programs (2026-11-09):** College Core is its own program; each major/trade is its own program (no core inside). Added Pre-Med (`pre-med`, ends with MCAT prep) → Medical School Preparation (`medical-school-preparation`, foundations, organ systems, Step 1), Computer Science, Electrical Engineering (math/physics stage reuses catalog courses via `catalogOutlines.ts`), Cosmetology Theory (theory only; hands-on hours at a licensed school). J.D. unchanged. Each course's `assignment` is its capstone (card label "Capstone"). Courses shared between programs reuse one outline object (`coreOutline`, `catalogOutlines.ts`); the test enforces it. No FE exam course in EE yet (ask Jon). Programs aren't on the roadmap page; they show on /programs and in the app.

## Japanese (2026-11-04)

- Jon's decisions: a separate kana course ("Japanese: Hiragana and Katakana", `lang-japanese-kana`) with N5 locked behind it (`requires`); built-in romaji → kana typing; furigana with a learner on/off switch; stroke tracing for kana only (stroke data drawn from scratch, no KanjiVG); romaji only in the kana course; the device's ja-JP voice (no bundled clips). N5: ~30 lessons in 6 modules, kanji as notecards plus inside words, furigana always (toggle), spaces after particles in modules 1–2 only.
- **Engine (#134):** `src/lib/kana.ts` (`romajiToKana`: Hepburn + wāpuro, nn/n' rules — "konnichiha" → こんにちは, "kinnen" → きんねん so use n' before a vowel/y; CAPITALS → katakana; `-` → ー; furigana `{漢字|かんじ}` helpers `rubyHtml`/`stripRuby`/`autoRuby`; `normJa`; `kanaRomaji`), `src/lib/ime.ts` registry (`ja`), `components/Ruby.tsx` (`RubyText`, `FuriganaToggle`, `html.furigana-off`), `checkRecallJa` in vocab.ts, text blanks in QuestionBody take an `ime`. Checker rules for Japanese vocab/ruby. Docs: COURSE_FORMAT.md "Japanese". Demo `samples/demo-japanese.json`; walkthrough `scripts/japanese-walkthrough.mjs` (also traces ね). Tests `tests/japanese.test.mts`.
- **Kana tracing (#136):** `src/lib/kanaStrokes.ts` (46+46 basic kana in a 0–100 square, school stroke order; voiced forms add ゛/゜ last; small kana not traceable), cubic `C` command in handwriting.ts, square pad with dashed cross in phonics.ts, "hiragana ne" names; finished kana spoken in Japanese only. Workflows community.yml/courses.yml track kana.ts and kanaStrokes.ts (release-lanes test).
- **Courses repo:** build.py passes question `audio` (listening in the course voice) and rejects vocab meanings with unbalanced parentheses (YAML split unquoted `[a (b, c)]`; this had broken 28 German cards — fixed as German A1 r4, A2 r3, B1 r3, app #144). `check-module.sh` runs the checker from the app repo (`ERUDIOR_APP`, default ../erudior) and includes `cards-mN.yaml`.
- **Kana course** (`content/languages/japanese-kana`, r1, app #143): 3 modules (hiragana, katakana, using kana) + honors (history, typing, handwriting): 18 lessons, 339 questions, 286 vocab (every kana as a meaning-only card, ~60 first words), tracing in every kana lesson. PROGRESS.md is the writing brief; REVIEW-*.md the independent reviews.
- **N5** (`content/languages/japanese-n5`, r1): 30 core + 12 honors lessons, 744 questions, 800 words (+286 carried), 102 kanji notecards (course kanji list in PROGRESS.md and references/kanji-list.md), reading list. Six writers, six independent reviews (REVIEW-m1…m6.md). Open style points: words with partly-listed kanji are mixed (なつやすみ vs なつ{休|やす}み, 本だな); some common words (きょう, いま, まえに) are kana in some modules and kanji in others; kana-course verbs (たべる…) are carried as kana-only vocab.
- **Repo drift / CI:** the courses repo's Actions don't start (GitHub billing: "recent account payments have failed or your spending limit needs to be increased"), so checks were run locally (full build, samples current, checker on all). The courses repo lacks the law/LSAT courses that are in the app (and its lsat-180-mastery build is stale), so a full `sync-to-app.sh` would delete them: sync single courses by hand until that's fixed.

## Languages round 2 (2026-11-09)

- Jon: work on all Japanese and German courses — new levels two at a time in parallel (one per language: N4+B2 → N3+C1 → N2+C2 → N1), same writer/reviewer process, plus engine features and retrofits of existing courses.
- **Engine (merged):** kanji tracing (#165, KanjiVG CC BY-SA 3.0, all jōyō kanji, lazy chunk), sentence builder `type: build` (#166; #171: sentence-start letter case-insensitive, tiles in mid-sentence case, alternatives in `accept`), pitch accent (#168: vocab `pitch`, markup `{橋|はし:2}` / `[はし:0]`, on/off switch), conjugation drills (#170: vocab `conj`, German `forms`, course `language.conjugation`; #171: per-word `noForms`). Docs in COURSE_FORMAT.md / BANK_FORMAT.md.
- **Courses merged into the app:** German B2 (new) and A1 r5, A2 r4, B1 r4 (#172); Japanese N4 (new), kana r2, N5 r2 (#173); German C1 (#175); Japanese N3 plus the Markdown fix that joins soft line breaks inside Japanese/Chinese text (#176); German C2, Japanese N2, German A2 r5 / B1 r5 / B2 r2 / C1 r2 (#178); Japanese N1 (#183, which also gives vocab its own validator limit `CANONICAL_LIMITS.vocab` = 40,000, since N1 with carried words has 10,021). Not live until GitHub Actions runs again (account billing blocks every job since 2026-11-09; the private courses repo too). Checks run locally meanwhile (`npm test`; `diagnostics-ui.test.mts` is flaky on main).
- **Courses repo:** all released sources merged to main (courses PRs #24, #25, #27, #28). build.py requires string ids (an unquoted `id: on` read as `true` slipped into N1 once). build.py also rejects single-answer questions with more choices than course.yaml `maxChoices` (default 4; lsat-180 sets 5) — catches unquoted commas splitting a choice. build.py accepts build questions, pitch/conj/forms/noForms, rejects unbalanced parentheses in meanings and non-text topics. `check-module.sh` skips drill forms unlocked in other modules. `content/languages/check-words.py` checks outline word lists against PRIOR-WORDS.tsv.
- **Process per level:** outline (PROGRESS.md/RESEARCH.md/course.yaml/PRIOR-WORDS.tsv) → one writer per module → full build, fix cross-module duplicate ids → independent reviewer per module (+ pitch reviewer for Japanese) writing REVIEW-*.md → fix open items → copy JSON + catalog entry into the app, sitemap, `npm test`, PR, merge via `gh api` REST.
- **Verifying quotations/statutes:** shell can't reach gesetze-im-internet.de, Aozora, Gutenberg etc. (proxy 403) and WebFetch quotes ≤125 chars, so reviewers verify in ≤110-char segments ("does the page contain exactly …? yes/no"). C1's 20 statute quotations verified this way (german-c1/REVIEW-statutes.md).
- **Open follow-ups:** C2 lesson 20h1 Ball's *Karawane* first line not checked against the 1920 Dada Almanach scan (Iowa, image only); Gryphius sonnet lines 2–14 edition (1658 vs 1663); N2 「雨ニモマケズ」 and 夢十夜 not compared with Aozora (other transcriptions used); C1 lesson 29 / C2 lesson 23 if the LkSG amendment or the Elementarversicherung law passes; C1 25h1 if the EU Digital Omnibus changes GDPR Art. 33; uncertain pitch values in japanese-n4/n3/n2/n1 REVIEW-pitch.md; N1 quotations not compared with Aozora (blocked): 羅生門 last line, 高瀬舟 opening, comma after 必ず in 走れメロス, たけくらべ ruby おおもん; N1 15h2 says the Constitution has never been amended (as of 2026) — recheck if the 2027 amendment initiative proceeds; Deutschlandfunk "Essay und Diskurs" after the 30 Nov 2026 schedule change.
- **Done:** the round is complete — Japanese kana, N5–N1 and German A1–C2 are all released. Japanese N1: 42 lessons, 744 questions, 4,026 new words (~10,000 in all), 960 new kanji (~2,000 in all, 32 per core lesson). Its 2025 penal reform is reflected (懲役/禁錮 → 拘禁刑).

## CISSP (Not Official Training) (2026-12-09)

- Course `cissp`, revision 1, released (courses PR #62, app PR #258). Sources: courses repo `content/math/cissp` (PROGRESS.md brief and status, RESEARCH.md, SCOPE.md with the AGENTS.md .edu/official comparison and skill map, NOTES-mN, REVIEW-mN, FIXES.md, `balance.py`).
- Jon's decisions: follow the April 15, 2027 outline (notes where 2024 differs); full prep; practice exam 150 q / 180 min / 70% (not a conversion of 700/1000), domain-weighted and mixed; math drills, case studies, graded writing; title "(Not Official Training)" + ISC2 marks disclaimer; subject "Information technology" (new app subject; the Red Hat courses moved there from "Other").
- Size: 10 modules (orientation, D1–D8, final review), 52 lessons, 925 questions, 42 drills, 348 cards, 999 glossary terms, 9 reference sheets, 8 rubric-scored writing tasks (one per domain), 20 case studies. Order 140.5.
- Process: planner → one writer per module → independent blind-solving reviewer per module (all keys held except 4 in M5: 3012 TACACS+, 3355, 3201, 3312) → course-wide fix pass (balance incl. key-shortest cue, recall-only topics given worked examples and applied items, cross-module wording) → M0/M9 review.
- Engine added for it: shared course.yaml `exam:` (`questionCount`, `timeLimitMinutes`, `passingPercent`, `sectionQuotas` by module id, `mix`) in courses PR #61; `exam.mix` (quotas honored, sections shuffled together, one clock) and the "Information technology" subject in app PR #257. `check-module.sh` keeps only `passingPercent` when building one module.
- Conventions settled: exam view and standard both taught where they differ (TACACS+ "encrypts the body" vs RFC 8907 obfuscation, RFC 9887 TLS; log evidence as business records vs not hearsay; power-problem names); canon precedence is a convention, not in the Code; PCI DSS "not a federal law" (Nevada NRS 603A.215); TLS 1.3 = RFC 8446, now RFC 9846; NIST SP 800-88 Rev. 2 sanitization; case stems plain "Case A (Domain N): …".
- **Open:** ISC2's 2027 outline PDF couldn't be fetched (edge.sitecorecloud.io blocked; isc2.org copy stale). Every dependent bullet, lesson and question id is in NOTES-mN "2027 outline: bullets to verify"; lesson 01 tells learners the course hasn't been checked against the PDF. Jon chose to release now and verify in r2 (he can attach the PDF). Also unchecked: SP 800-88r2 Fig. 1 and certificate fields (q1310), SOC carve-out/bridge-letter practice, ISO 27001 three-year cycle (hedged). Glossary is large (999 terms vs 350–450 planned). M4 Bluetooth attacks/PDUs and M9 non-choice share (16%) left as is.

## Professional courses marked not official training (2026-12-08)

- Jon: "update all professional courses and note they're not official training" → note only (no content review), title + disclaimer, certification exam prep + law courses.
- Titles end "(Not Official Training)": Colorado Real Estate Broker r19, LSAT 180 Mastery r3, Zero to RHCSA r11, RHCE Ansible r7, RHCE Enterprise Linux / OpenShift / Cloud-native r5, Intro to the U.S. Legal System, Case Reading, Legal Writing I–II, Contracts I–II r2 (CCIM/ALC/ARM/CPM already had it). Disclaimers start "Not official training." (Red Hat ones already said it). App PR #254, courses PR #60.
- Old title slugs are catalog `aliases`, so old addresses still work. `jdProgram.ts` outline titles are unchanged (they match by course id).
- Colorado's spreadsheet approval (`samples/reviews/colorado-broker.json`) is renewed for r19 with reviewer "Claude … at Jon's direction" (Jon's choice); Jon's r18 record is kept under `previous`. Any Colorado content change needs a new approval record.
- Source drift: only lsat-180, case-reading and us-legal-system rebuild from the courses repo. Colorado (`build_course.py`, revision 16 vs app 19) and `content/linux/rhce-ansible-alma10.json` got the title/disclaimer text but lag the app; the other RHCE/RHCSA/law courses exist only in the app repo.
- Jon plans to take the LSAT in February 2027 (Feb 12–13; registration closes Dec 29, 2026); no compressed plan wanted.

## LSAT 180 Mastery revision 5: visuals (2026-12-08)

- Jon: "go through each section and add more visual displays" → argument maps, logic-chain diagrams, comparison tables and annotated stimuli in all 65 lessons (139 Mermaid diagrams), plus quiz diagrams after checking. App PR #256 added question `explainDiagram` (bare Mermaid with accTitle/accDescr, shown under the explanation only after Check and in results review; checker parses it); courses build.py passes it through. 428 questions have one (m05 pruned to 26 by its reviewer; removed blocks saved in the session only).
- Eight writers (VISUALS-*.md) and eight independent reviewers (REVIEW-VISUALS-*.md) in courses `content/math/lsat-180`; no stem, choice, key or explanation changed. `scripts/parse-mermaid.mts` (untracked helper) parses Mermaid from stdin JSON.
- Open: look at subgraph and two-way-edge diagrams (lessons 26, 33–41) and whole-structure "answer" notes in the app; lesson 44 "about 25 / 27" and lesson 49 "ten minutes longer" texts are not in exam-format.md (FACTS-V2 explains the latter).
- Desktop v0.25.13 (2026-12-09): ships `explainDiagram` and fixes the course-update banner (#260: only the first queued update was ever shown, so a course page showed nothing when another course's update was queued first). Desktop builds have pulled courses from the GitHub feed since v0.25.7. v0.25.12 never published (macOS regression flake in objective-review-ui); v0.25.13's post-release `windows-course-catalog.ps1` check failed on a null UI element name (script robustness, line 22), not the release.
- Jon's Lesson 2 quiz: 18/20; both misses picked the main conclusion/objection where the intermediate conclusion was asked.

## LSAT 180 Mastery revision 4: drill sets (2026-12-08)

- Jon took PrepTest 140 (Dec 8, timed): scaled 139. Weakest: inference 2/11, parallel/matching 1/6, assumptions 4/13, flaws 5/11, conclusions 3/7, paradoxes 2/5, science RC passage 1/8; second half of LR sections 8/38. Goal 165–175 (scholarships). Next checkpoint: PrepTest 141 after modules 3–4.
- Jon: "target my weak areas, and add drill sets" → seven honors lessons (optional; not in module quizzes) with 108 five-choice questions, mostly Level 3–4: assumptions (M04), flaws and conclusions/disputes/paradoxes (M06), inference and parallel (M07), science reading, three passages (M09), late-section mixed (M10). Each opens with a method/timing note and names the trap in every wrong answer. Sources `content/math/lsat-180/lessons/*h*-drill-*.md`, `questions/drill-*.yaml`; independent blind re-solves in `REVIEW-DRILL-*.md` (no keys changed).
- Answer positions: writers fell into a repeating 2,0,4,1,3 cycle; reshuffled. Lesson front matter needs quoted topics (`topics: ["Drill: X"]`).
- Counts: 65 lessons (58 core + 7 honors), 820 questions, 362 cards. `tests/study-programs.test.mts` asserts the question count (now 820): update it with any question change.
- App release: the courses catalog entry lacks the app-side `aliases`; keep them when copying the entry.

## LSAT 180 Mastery revision 2 (2026-12-08)

- Course `lsat-180-mastery`, revision 2. Jon is studying for the LSAT with it. Full verification pass: 12 module reviews, a test-fact review against lsac.org, a reference cleanup, and blind re-solves of M05/M06/M09. Sources in courses `content/math/lsat-180` (`REVIEW-V2-M01..M12.md`, `FACTS-V2.md`, PROGRESS "Revision 2"). Courses PR #59, app PR #251.
- All 712 keys confirmed; none changed. Fixed: lesson 43's leave-a-blank advice (no wrong-answer penalty); answer-length and absolute-word cues in every module and the manual baseline; nine M06 items that repeated lesson examples; flawed explanations (M04 q-40/41, M06 q-13, M08 q-22).
- Test facts (as of 2026-12-08, `references/exam-format.md` is the single fact sheet): four 35-minute sections through June 2027; from August 2027 RC first (52 min, 6 passages, 4 scored) then two LR (45 min, 32 q, 25 scored), two 10-minute breaks; in-person testing required since August 2026 with listed remote exceptions; Argumentative Writing remote, unscored, required for score release, Windows/Mac + Chrome only. LSAC's own "10 minutes longer" total conflicts with its section+break figures (12); the course states the figures.
- Cards 352 → 362 (10 dated fact cards); `tests/study-programs.test.mts` asserts the card count, so update it with any card change.
- Follow-ups: recheck the dated facts before each test cycle; LSAC's general FAQ is stale (remote choice); the extra 5-minute breaks for 100%+ time come only from that FAQ.

## Real-estate designation courses (2026-12-07)

- Jon (just licensed as a Colorado broker): "create training courses for ccim, alc, arm, and cpm". Decisions:
  - Titles are the designation name plus "(Not Official Training)".
  - ARM and CPM are separate courses; CPM `requires` ARM.
  - National content with Colorado notes.
  - Graded capstone writing task in each course.
  - ® on marks.
- **Courses (released r1; courses PRs #57 and #58 (schema fixes), app PR below):**

  | Course | Order | Lessons | Questions | Drills |
  |---|---|---|---|---|
  | CCIM (`re-ccim`) | 0.1 | 35 | 482 | 88 |
  | ALC (`re-alc`) | 0.2 | 33 | 455 | 76 |
  | ARM (`re-arm`) | 0.3 | 32 | 446 | 51 |
  | CPM (`re-cpm`) | 0.4 | 31 | 428 | 62 |

  - Sources in courses repo `content/math/realestate-*` (PROGRESS, RESEARCH, NOTES-mN, REVIEW-mN, FIXES, SCOPE). SCOPE.md has the AGENTS.md .edu/official comparison and skill map.
  - Disclaimers name the mark owners: CCIM® is NAR's, licensed to the CCIM Institute; ALC® is a collective membership mark of the REALTORS® Land Institute; ARM®/CPM® are IREM's.
- **Conventions:** reserves above NOI (CCIM); ARM daily rent = monthly × 12 ÷ 365 (move-in proration follows the lease's actual days); loss to lease counts occupied units only; buyer owns the closing day in prorations; each course may define terms another course defines (courses ship separately).
- **Shared tooling:** `content/math/check-module.sh` now copies the module's `writing-mN.yaml` and `rubrics*.yaml`.
- **Open follow-ups:**
  - Live-source checks the agents couldn't reach: CBS4 section numbers and Commission Rule 7.1 (current text); HB24-1098's enacted text (relocation assistance); HB26-1013's fee rule vs the 2%-or-$10 billing limit; HB26-1045/HB26-1224 referendum status; Energize Denver's threshold; FAMLI 2027 rate.
  - Only one rubric-scored task per course. The fix passes suggest more: a deposit statement and an accommodation reply (ARM), a 1031 timeline memo (ALC), a lease-vs-own letter (CCIM), an operating task (CPM).
  - Grader check figures live only in each course's NOTES-m6.md (no grader view in the app).
  - Possible app bug: typing `0` for a whole-dollar answer of 0 may be marked wrong (reported by an ALC writer, not reproduced).
  - Drill engine can't print text chosen by a calculation (pass/fail words; binding-test names).
  - CPM PROGRESS.md still says not to redefine ARM terms (superseded by the glossary decision above).

## Chinese (2026-11-17; HSK 4–6 2026-11-20; HSK 7–9 2026-11-30)

- Jon: "start working on chinese". Decisions: a pinyin-and-tones course + HSK 1–3; all four engine features plus a switchable script; sized to the **new HSK exam syllabus** (in force July 2026: 300 / 500 / 1,000 words and 246 / 371 / 655 characters, cumulative — the 2021 standard GF 0025-2021 only for topics); traditional = **Taiwan character forms, mainland vocabulary** (OpenCC `s2tw` + overrides; 台 stays 台); tracing = Make Me a Hanzi (Arphic Public License; licence and change notice in public/third-party-licenses.txt), mainland stroke order in both scripts; pinyin in citation tones except 一/不 shown changed; **character sections stay simplified (no-convert) with each traditional form beside it**; cards and tracing follow the learner's script.
- **Engine (merged):** #188 pinyin ruby `{汉字|hàn zì}` (spaces between syllables), Pinyin and Tone colours switches; #189 pinyin typing (`ime: zh`, ni3hao3 → nǐhǎo, v → ü) and tone-aware grading; #190 hanzi tracing (lazy chunk, HSK 1–3 in both scripts); #192 `type: tone` questions + `language.tones` generated practice (no-voice fallback "from memory"; Cantonese voices never used for Mandarin); #193 Simplified/Traditional switch (`language.traditional` table, `{=…=}` no-convert, `{+…+}` always-traditional, vocab `trad`, card `trad: {front, back}`, trace `trad=`, answers in either script; checker compares with OpenCC via opencc-js); #194/#195 follow-ups (third-tone runs accept every natural grouping, erhua typing, trace `trad=`). The release PR also makes the checker reject markup in listening `audio.text`.
- **Courses (released):** Chinese: Pinyin and Tones (18 lessons, 341 questions), HSK 1 (42, 797), HSK 2 (42, 801), HSK 3 (42, 746; r2). Sources in courses repo `content/languages/chinese-*`; shared scripts, lexicon, cast (`chinese-scripts/CAST.md`) and overrides in `chinese-scripts/`. Build needs `pip install opencc==1.4.2`. Overrides: shared `chinese-scripts/traditional.yaml`, earlier courses' files, the course's `traditional.yaml` and per-module `traditional-*.yaml` (`words`/`alone`/`chars`/`forms`/`ok`).
- **HSK 4–6 (released r1, 2026-11-20):** Jon: "Keep working" → "Chinese HSK 4–6", same process (outline, one writer per module, independent reviewer per module, one fix pass per course, cast pass). HSK 4 (42 lessons, 834 questions, 1,000 words), HSK 5 (42, 749, 1,600), HSK 6 (42, 749, 1,800); catalog orders 134–136. Each course folder has FIXES.md (fix-pass log); cross-course conflicts went to `chinese-scripts/CAST-CONFLICTS-456.md` and were settled in CAST.md. Calls Jon made: **帳 for 账** in traditional everywhere (shared `chars: 账: 帳`; 帳戶 帳號 帳單 結帳) — HSK 3 went to **r2** for it (結帳, and 一個中 no longer 一箇中); pinyin/HSK 1/HSK 2 displays were unchanged so they stay r1 (their committed JSON tables are older than the shared overrides; rebuild them only with a revision bump if text changes). HSK 4's bank readings were lengthened to spec (30 passages, 90 questions). **Wang Fang is born 2002** (horse, HSK 1 10h1), ~4 years older than Li Ming (dog, 2006); no lesson states her age. Engine fixes in the release: more single characters in `RISKY_SINGLE` (src/lib/tones.ts), and `{+…+}` inside `{=…=}` now converts. Pinyin conventions settled: 不/一 sandhi (not ordinals, dates, digit-by-digit numbers, final 一), 同一 tóng yī, 嗯 èn (note: also ǹg), 扎 zā, 下载 xià zǎi (note: xià zài also heard), 电子 diàn zǐ.
- **HSK 4–6 open follow-ups:** CTI sample papers for the HSK 4–6 formats (HSK 4's rests on two secondary reports); device voices on 待/啊/嗯 and the classical poems; Lu Xun's 希望本是 vs 希望是本 against the 2005 《鲁迅全集》 vol. 1 (HSK 6); `chars.tsv` files 虎 under 虎 (dictionaries: 虍); `diagnostics-ui.test.mts` failed once in a full `npm test` and passed on rerun (flaky, not Chinese).
- **HSK 7–9 (released r1, 2026-11-30):** Jon: "work on the next 3" → "Chinese HSK 7, 8, 9", "Even thirds by frequency"; "finish 7, 8, 9". Same process (outline, 18 writers, 18 independent reviews, fix pass per course, cast pass). HSK 7 (42 lessons, 750 questions, 1,871 words, 385 characters), HSK 8 (42, 753, 1,871, 342), HSK 9 (42, 798, 1,858, 421; completes the syllabus at 11,000 words / 3,088 characters, ends with a full practice paper and the story's epilogue); catalog orders 137–139; courses PRs #55, #56. The 7–9 band is split by wordfreq 3.1.1 whole-word frequency (`chinese-scripts/split789.py`, reproducible; idioms split separately, 150 per course). Exam: one paper, 98 items, ~210 min, five parts (pass marks and some timings unpublished; lessons hedge). Honors are classical Chinese and pre-1931 modern texts. Story runs 2032–2035 (wedding Sat 16 Oct 2032; 外公 dies 2033; baby 悦悦 born 8 Oct 2034; Anna level 9 in Jan 2035); CAST.md has one line per module; renames and settled facts in `chinese-scripts/CAST-FIXES-789.md`. App #209 (Jon's call): writing length counts Han characters/kana in Chinese and Japanese courses, labelled "characters"; recordings up to 3 minutes. Calls made in the passes: Wang Fang's 爷爷 died before the story (tea ceremony serves 奶奶, 外公, 外婆); dictation items accept characters only; Taiwan MOE forms 回歸, 頒布, 鍥而不舍; 一 as a final digit keeps yī (三十一万 sān shí yī wàn), as a coefficient takes sandhi (一百 yì bǎi); 倾倒 "dump" qīng dào; HSK 5's `chars: 签: 簽` carries forward, so every 籤 word in later courses needs a `words` override (qian-slip warning is known). `zh_script.unconfirmed` got a pre-filter (identical output; course builds ~40 min → minutes). Earlier courses' single-character `ok` entries hide later errors (e.g. 里/裡): each 7–9 fix pass rebuilt with them ignored and checked every flagged run.
- **HSK 7–9 open follow-ups:** some classical passages rest on one transcription (HSK 7 10h1 Jin Shengtan text, HSK 8 15h2 齐民要术 excerpt, HSK 9 10h1 范进中举 and 10h2 离骚 lines 2–3); CTI sample paper for the 7–9 format; lexicon readings 勤快 qín kuai and 木匠 mù jiang per 现代汉语词典 (left as the syllabus gives them); CHARS.tsv shows neutral-tone readings for some characters taken from words (蝇 ying, 狸 li, 丹 dan); HSK 9 m5 build questions have 12–15 tiles (PROGRESS wants 16+); surname exemptions (陈, 高, 林, 刘 and generic 小X names) left as the released courses use them; move HSK 5's 签 rule into the shared file to end per-course 籤 overrides; `diagnostics-ui.test.mts` is still flaky.
- **Open follow-ups:** check the new HSK 1–3 exam formats against CTI's official sample papers in a browser (pass marks unpublished; sources conflicted on HSK 2's writing part — the lessons follow the reports of a writing part); how real Windows/Apple/Google voices read the single characters and tone pairs (e.g. 吴 靶 婆 墨, 小老虎, 哪儿); the lexicon (`chinese-scripts/lexicon.tsv`) was built from the syllabus read via web fetch — tick it against the PDF; Make Me a Hanzi draws 禮 with 17 strokes (standard 18).

## Spanish and French (2026-11-17)

- Jon: Spanish (Latin American, Mexico-based) and French (France), A1–C2; every module written by one agent and reviewed by another; "fix everything, you make the calls, merge into main and release".
- **Courses (released r1):** Spanish A1–C2 (40–42 lessons each, 520–558 questions) and French A1–C2 (40–42 lessons, 663–790 questions); catalog orders 110–114.5 and 115–119.5. C1 and C2 have graded writing (`writing-*.yaml`, `rubrics-*.yaml`, read by `content/math/build.py`). Sources: courses repo `content/languages/spanish-*`, `french-*` (PROGRESS, RESEARCH, NOTES, REVIEW per module).
- **Engine:** Romance conjugation drills (`src/lib/conjugationRomance.ts`): all indicative, subjunctive and compound forms from B2 (Spanish 15 forms, never vosotros; French 11, passé simple recognition only); aspirated-h list; recognition-only words (`directions` without `recall`) are never drilled; Spanish verbs whose stems the rules can't derive (-güir, *aunar*, *reunir*, *prohibir*…) must supply tables.
- **Calls made at release:** verlan (*ouf*, *relou*) recognition-only; A2 16h3 h38 is multiple choice; *entre más* stays recognition; the French C1 compte rendu keeps 90–130 words; Spanish C1 lesson 01 keeps three short texts; Clemente and the "$" (peso) toll icon stay; French C2 09's invented judgment dropped its receipts claim so *en dernier ressort* is safe.
- **Open follow-ups:** native-speaker reads (lists in each NOTES file); DELE C1/C2 2024 guides and FEI's DALF pages in a browser (examenes.cervantes.es now redirects to cervantes.org, off the fetch allowlist; lessons hedge every exam fact); dictionary entries that couldn't be fetched (DLE, DPD, DEM, Le Robert, DDF, Usito), listed per module; a clinician's read of Spanish C2 16's note and leaflet; the Mauritius Kreol select committee (French C2 16h2) when it reports.

## Latin and Greek engine (2026-11-21, branch classical/typing)

- Jon's decisions: courses repo `content/languages/CLASSICAL.md`. Codes `la`, `grc`; two pronunciations per language with a learner switch; diacritics optional in answers; Beta Code typing; dict entries.
- **Engine:** `src/lib/greek.ts` (Beta Code → polytonic, `ime: "grc"`, final sigma by position, monotonic), `classical.ts` (diacritic-optional compare + "With macrons: …" notes), `classicalSpeech.ts` (Latin restored/ecclesiastical respelling and Greek restored transliteration for an Italian voice), `pronunciation.ts` (per-language scheme, voice routing in speech.ts, per-scheme clips `audio.srcs`, the CSS rule for ```pron blocks), `pronBlocks.ts` (```pron <scheme> / `{pron=x}…{/pron}`), `classicalCheck.ts` (checker rules), `components/CharKeys.tsx` (Greek mark buttons). Vocab `dict`/`gender`; question `lang` (set on every question of a la/grc course by `withAnswerLang`); `language.pronunciations`. Greek fonts: Noto Serif/Sans Greek subsets first in the stacks (unicode-range). Docs: COURSE_FORMAT.md "Latin and Greek". Demo `samples/demo-classical.json`; walkthrough `scripts/classical-walkthrough.mjs`; tests `tests/classical.test.mts`.
- Inflection drills are a separate branch (`classical/inflection`); drill answers go through `checkRecall`, so they get the diacritic rules.

## Latin and Ancient Greek courses (2026-11-30)

- Jon: Latin I–IV and Ancient Greek I–III, both pronunciations (learner picks), diacritics shown but optional in answers, Beta Code typing; one writer then a separate reviewer per module; release when all levels are done. Merged (#207 app; courses #39/#53/#54) and **released r1**: catalog orders 140–143 (Latin), 145–147 (Greek).
- **Courses:** Latin I (pronunciation, five declensions, present system), II (perfect system, participles, subjunctive; adapted readings), III (authentic prose: Nepos, Caesar, Cicero, Pliny, Livy, Sallust, Seneca, Suetonius, Tacitus; Petronius, Einhard, More), IV (Vergil Eclogues/Georgics/Aeneid incl. every AP line, Catullus, Ovid, Horace, Martial; Lucretius, hymns, Carmina Burana, Owen; scansion checked by `latin-4/check-scansion.py`). Greek I–II (Attic grammar, adapted readings), III (Xenophon, Lysias, Plato, Herodotus, Odyssey, Iliad; Antigone, Clouds, Hesiod). Sources: courses repo `content/languages/latin-*`, `greek-*` (PROGRESS, RESEARCH, NOTES-*, REVIEW-* per module; `CLASSICAL.md` decisions).
- **Engine:** Latin/Greek inflection drills (`conjugationLatin.ts`, `conjugationGreek.ts`, `conjugationClassical.ts`): classes and form ids in COURSE_FORMAT.md; root aorists under `omega`; compound aorists from the unaugmented stem; `forms.prefix`; deponent future imperatives optional. `imageAssets.ts` now allows `startOffset` (textPath).
- **Calls made:** extra accepted meanings may equal another word's first meaning (only the first meaning is a prompt); periphrastic Greek 3rd plural perfect middle drilled as in Greek I; authentic passages print the edition's quotation marks; Latin III–IV passages unmacronized after module 2 (Latin IV keeps them in module 1 for meter); Martial quoted from the Latin Library text.
- **Build fixes found on the way:** `content/math/build.py` now rejects YAML choices read as mappings (unquoted ": ") and rubric levels split by commas; this fixed 19 live questions in Biology, Chinese HSK 1/2/4, French B1, German C1/C2 and Japanese N2.
- **Warning:** the courses repo's `scripts/sync-to-app.sh` would now revert app-side course changes (the auto-* courses, French A1, German B2, Japanese Kana, RHCSA, Colorado were changed directly in the app repo). The classical release copied only its 7 files and catalog entries; port those app-side changes back to the courses repo before using the sync script again.
- **Open follow-ups (for a human, details in REVIEW files):** printed-page checks the proxy blocked (Lamb's Lysias, Burnet's Apology layout, Holder-Egger's Einhard, Lupton's More, Ihm's Suetonius Aug. 87.2, Teubner Livy italics, Peterson's Verrines, Greenough's Vergil 4.313/12.793, Merrill's Catullus 3.7, Magnus Met. 1.546–547, Odyssey 12.185 ὄπ’); spot-check new Vergil translations against Fairclough's Loeb; editions of the online Pliny, Lucretius, Martial and medieval texts are unnamed; possible engine follow-ups: dual, perfect subjunctive/optative and verbal adjectives for Greek III drills; `prefix: δι` mis-handles διηγέομαι (workaround `δια`).

## What it was (history)

Started 2026-10-12 as "Examiner", a VCE-like desktop exam simulator (Tauri 2 + React 19 + TypeScript + Vite) with the Colorado broker course. App id now `com.erudior.app`. A CCNA course was once mentioned; not planned now.

## Course sources are private (2026-10-26)
- Course sources (content/math, content/languages, the Colorado course parts, quizzes, refs, build.py, build_course.py, check-module.sh, AUTHORING/ROUND2 briefs, NOTES/REVIEW files, research) moved to the **private repo Aziliz/erudior-courses** (cloned at /home/claude/erudior-courses). Paths inside it are unchanged (`content/...`, built files in its `samples/`, committed so card ids stay stable). Its CI ("Check courses") checks out this public repo as `app/`, builds every course, fails if `samples/` isn't committed current, and runs `tests/check-course.mts` on everything.
- Work loop: edit and build in the course repo (`python3 content/math/build.py`, `python3 content/build_course.py`, `content/math/check-module.sh` finds this repo via `ERUDIOR_APP`, `../erudior` or `./app`), then `scripts/sync-to-app.sh` copies `samples/math`, `samples/languages`, the Colorado JSON and `catalog.json` here and regenerates `public/sitemap.xml` (`scripts/sitemap.mjs`, also run in the site deploy). Commit both repos; this repo's deploy signs and publishes the courses as before.
- Still here: `content/states` (state rules) and `content/math-sampler` (drill demo). Older notes below that mention `content/...` course paths now mean the course repo. The sources remain in this public repo's git history.

## Project files (claude.ai project "Erudior")

| File | Contents |
|---|---|
| `claude/HANDOFF.md` | This doc (same as `HANDOFF.md` in Aziliz/erudior) |

Attach Aziliz/erudior (and Aziliz/erudior-courses for course work) to a chat with push access; the Claude GitHub App is installed on the Aziliz org.

## Features as of v0.3.0 (history; everything below still exists, much extended)

- **Library:** organized by course; standalone question banks are still supported.
- **Import and export:** courses and banks are plain JSON. Formats are in `docs/COURSE_FORMAT.md` and `docs/BANK_FORMAT.md`.
- **Course tabs:** Today (planner), Lessons, Questions, Notecards, Math drills, Glossary, Quick reference.
- **Study planner:**
  - Takes an exam date, study days per week and new cards per day.
  - Builds a daily checklist of lessons, card reviews, practice, drills and full exams in the review phase.
  - Shows a streak and a readiness estimate.
- **Lessons:** Markdown, sanitized through `marked` and `DOMPurify`.
  - `[[term]]` links open glossary pop-ups.
  - Completion is tracked, and each lesson has "practice this" and "flip related cards" links.
- **Timed exams:**
  - A random draw with per-section quotas, auto-submit, and an answer-sheet navigator.
  - **Split timers:** each section runs on its own clock, and a finished section is locked.
  - **Per-section pass marks:** an exam passes only if every section passes.
  - Flags and notes; results broken down by section and topic.
- **Practice mode:**
  - Shows the answer and explanation as you go.
  - Filters: all, unseen, last missed, under 70%, flagged; also by topic or section.
- **Resume:** exams and practice autosave to `session.json`; a banner offers Resume or Discard. The clock pauses while the exam screen is closed.
- **Notecards:**
  - Simplified SM-2 spaced repetition (Again/Hard/Good/Easy) with a limit on new cards per day, plus a cram mode that doesn't change the schedule.
  - Decks can be edited in the app.
  - An automatic "Missed questions" deck is built at runtime from questions you've gotten wrong.
- **Math drills:** JSON templates with random variables, labeled choices and calculated fields.
  - A safe arithmetic evaluator (`src/lib/expr.ts`); the content security policy blocks `eval`.
  - Answers are checked within a tolerance, and each problem shows a worked solution.
- **Glossary and quick reference:** a searchable glossary and printable sheets.
- **Search:** Ctrl+K searches lessons, glossary, reference sheets, questions and cards.
- **Editors:** a question bank editor, a course editor (details, modules, lessons, glossary, reference sheets, drill JSON with a live sample), and a deck editor.
- **Progress page:** history, score trend, weakest topics, backup and restore (one JSON file), and a "Check for updates" link.
- **Course updates:** each course has a `revision` number. A newer bundled revision is offered in-app and keeps progress, because progress is keyed by ids.
- **App updates:** see Releases.
- **Theme:** light, dark or system. The answer-sheet design uses Public Sans and Source Serif 4, bundled via `fontsource`.

## Live hosting and web addresses (2026-10-24)

- Live: app.erudior.com (Pages project `erudior`), courses.erudior.com/v1/ (R2 `erudior-courses`, CORS GET/HEAD *), api.erudior.com (Worker `erudior-community`, D1 `erudior-community` e29b2c3f-3867-41a9-bba7-aa86a3463c39, private R2 `erudior-community`). Cloudflare account 262dfbe98a9322b1f31a693ba1ed5ef3.
- GitHub Aziliz/erudior is **public** (Jon's choice: private repo was out of free Actions minutes). Secrets: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, COURSE_SIGNING_KEY, GOOGLE_CLIENT_SECRET, OAUTH_GITHUB_CLIENT_SECRET. Variables: COURSES_URL, R2_BUCKET, PAGES_PROJECT, COMMUNITY_API, D1_DATABASE_ID, ADMIN_EMAILS, GOOGLE_CLIENT_ID, OAUTH_GITHUB_CLIENT_ID.
- Production signing public key in `src/lib/courseKeys.ts`; Jon holds the secret key (password manager).
- Google sign-in: Cloud project `erudior`, External, still in Testing mode. GitHub OAuth app "Erudior" (Aziliz).
- Calculator history: a History list under the keypad (all kinds), kept across screens and the Calculate/Graph tabs while open, cleared on close (module-level `openHistory`).
- Calculator (`components/Calculator.tsx`, `lib/calcKind.ts`): docked left in Runner, DrillRunner, LessonView (toggle tab on the left edge, open state in localStorage `erudior.calculator`, `html.calc-open` shifts `.shell`). Math defaults to graphing. Other courses start with the dock hidden. Learners can toggle the dock on the course page. The authored calculator type applies whenever shown, and an explicit `none` disables it. Uses lib/expr.ts with implicit multiplication; DEG mode rewrites trig names to sind etc. Tests: tests/calculator.test.mts.
- Color: `decorateLesson` in Markdown.tsx wraps "## Key points"/"## Common mistakes" sections and "### Example …" blocks in `.lesson-box` and classes blockquotes (callout-tip/-warn/-rule; not in language courses). Subject colors `--subj`/`--subj-soft` from `html[data-subject]` (App effect, `subjectKey` in taxonomy.ts) and `.catalog-card[data-subject]`. Themes: system/light/dark/sepia/dim/contrast (data-theme; system dark media query now only applies with no data-theme). Display math `.math-display` panel; inline math wrapped in `.math-inline` (lib/math.ts).
- **erudior.com vs app.erudior.com (v0.24.0):** one build, same Pages project; `src/lib/site.ts` `IS_SITE` (host erudior.com / www, or `?site` locally, `?app` to leave) renders `src/Site.tsx` (home `pages/Home.tsx` = desktop-app features with screenshots in `public/shots/`, and `pages/DownloadPage.tsx` = installers from the GitHub releases API with SHA-256 digests, install steps, FAQ, earlier versions). Any other path on erudior.com redirects to app.erudior.com. The app: `/` = library (Courses), `/download` redirects to erudior.com/download, logo → erudior.com. Screenshots: `scripts/site-shots.mjs` (seeds a made-up family/class; needs worker dev + two vite servers, see header; `VITE_AS_DESKTOP=1` makes the browser build look like the desktop app).
- **Admin:** hidden `/admin` (view `review`, `pages/ReviewQueue.tsx`, no links anywhere): every community course with a Reviewed / Not reviewed switch (API `GET /review/all`), waiting queue, reports, taken down, people (admins).
- **Auto-updates on (v0.24.0):** `UPDATES_ENABLED = true`; new updater key (public in tauri.conf.json, private as GitHub secret TAURI_SIGNING_PRIVATE_KEY, no password; Jon keeps a copy); `createUpdaterArtifacts`, `includeUpdaterJson: true`; macOS reports install kind "macos". v0.23.0 installs had updates off, so they update by hand once. v0.24.0 shipped without a macOS entry in latest.json (bundles were only dmg); release.yml now builds `app,dmg`, so macOS auto-updates start with the next release (Homebrew installs update via brew meanwhile).
- Website pages (v0.23.0, superseded by the split above): `/` home (`pages/Home.tsx`), `/courses` library, `/community` (`pages/CommunityPage.tsx`: community catalog with subject/level/type filters and the Create a course button; the top-bar Create button is gone), `/download` (`pages/DownloadPage.tsx`: reads `api.github.com/repos/Aziliz/erudior/releases/latest`, matches assets by extension, highlights the visitor's OS, shows the brew command). The Erudior logo goes home. Desktop app: no home/download; Community tab only when there is no homeschool family.
- Labels (`src/lib/taxonomy.ts`): levels Elementary School, Middle School, High School, College, Professional; types Course, Exam prep; ~28 subjects. Old labels (High school, Adult, A1…, old community subjects) are mapped on load; community courses have a `type` (doc field, D1 column `kind`, migration 0003). German courses are tagged High School, College and Professional.
- macOS: release workflow builds a universal .dmg (ad-hoc signed, not notarized) and also uploads it as `Erudior-macOS-universal.dmg`; tap repo Aziliz/homebrew-erudior has `Casks/erudior.rb` (version :latest, sha256 :no_check, clears quarantine in postflight) so `brew install --cask aziliz/erudior/erudior` always gets the latest release. Pushes to the tap aren't allowed from Claude sessions (edit it on github.com). Releases now publish (not draft) on a `v*` tag.
- Website addresses (`src/lib/routes.ts`, wired in App.tsx; website only, not the desktop app): `/` library, `/<course-title-slug>` course or catalog overview (course id also accepted, then rewritten), `/<course>/<tab>`, `/<course>/lessons/<lessonId>`, `/<course>/reference/<id>`, `/progress`, `/search?q=`, `/create`, `/review`, `/live`. Tab switches and overview→course replace the history entry; other screens push one. Activities (practice, results, cards, drills) get an address but reopen the course on reload/back. Pages serves index.html for unknown paths (no 404.html).

## Question types, pictures, diagrams, honors (v0.22.0)

- **Question kinds** (`src/lib/questions.ts`): choice (single or select-all), `text` (fill in the blank: `___` blanks, `accept` lists, normalized matching), `match`, `label` (image + percent `markers`), `order`. Every kind keeps `choices`/`answer`; answers are `Chosen = (number|string)[]`. All scored all-or-nothing; reviews mark each part. UI: `src/components/QuestionBody.tsx` (Runner + Results), bank editor `src/components/QuestionKindEditor.tsx` (all kinds, picture upload, click-to-place markers). Live rooms use choice questions without pictures only. Community courses have every kind (see Community parity).
- **Pictures:** any question can have `image {src, alt, caption?}`. Bundled courses keep SVGs in `<course>/images/`; build.py embeds them as data URLs (lessons `![alt](images/x.svg)` and questions); 400 KB cap; SVG safety check. `scripts/preview-figure.mjs` renders an SVG (with label markers) or a `.mmd` diagram to PNG for checking.
- **Mermaid:** ```mermaid blocks in lessons/reference sheets (`src/lib/diagram.ts` placeholder, `src/lib/mermaidRender.ts` lazy-loads mermaid 11.17.2, theme colors from CSS vars, redraws on theme change, min 70% scale then scrolls). accTitle/accDescr required (build + checker; checker parses with mermaid under jsdom).
- **Honors:** `honors: true` on lessons or modules (`isHonorsLesson`, `coreLessons`, `moduleCoreLessons` in course.ts). Optional: not needed for module/course completion, excluded from module quizzes, grades (via catalog `honorsLessonIds/honorsModuleIds`), full exams and default practice (opt-in checkbox); study time still counts. Catalog counts core `lessons` and `honors` separately. Jon: every school course gets honors lessons (professional courses don't); "more is better as long as it's accurate"; no transcript designation.
- Tests: `tests/questions.test.mts`; walkthrough `scripts/questions-walkthrough.mjs` with fixture `tests/fixtures/math/demo` (build it with build.py; serve on 5182).

## Biology course (v0.21.0)

- First K–12 core course: `content/math/biology` (id `science-biology`, catalog order 16, Science, High school, one credit). 10 modules, 40 lessons, 458 questions, 72 drills, 296 cards, 313 terms, 4 reference sheets (lab math, cell energy, genetics incl. codon table, evolution/ecology). Scope: NGSS HS-LS1–4 and Texas TEKS Biology (RESEARCH.md).
- Process (reuse for the next courses): outline in PROGRESS.md → writer brief WRITERS.md → six writers in parallel, each owning its modules' files (glossary-mN.yaml / cards-mN.yaml split files) and checking with the new `content/math/check-module.sh <course> mN` (builds one module alone into samples/math-drafts) → five independent reviewers (REVIEWERS.md; REVIEW-mN.md with sources) → editor merges: glossary duplicates, reference sheets, full build + checker + axe on lessons, `released: true`.
- Sequence drills (transcription/translation/mutations) are numbered multiple choice (answers must be numbers). Lesson 9 keeps an honors-level water potential extension (Jon may drop it).
- **Revision 2 (v0.22.0):** 34 honors lessons (2–3 per module plus honors modules bio-h1–h3), pictures/diagrams in every lesson, the new question types. Now 74 lessons, 1,149 questions, 142 drills, 645 cards, 740 terms; 167 SVGs, 69 Mermaid diagrams; course file ≈4.3 MB (embedded SVGs). Process: WRITERS-2.md → 13 writers → REVIEWERS-2.md → 13 reviewers → editor merge. `scripts/course-audit.mjs "Biology" light|dark width` checks every lesson (axe, overflow, pictures load, diagrams draw) and samples quiz questions.
- Next courses on the roadmap: Chemistry, English 9–12, World and US History, Government.

## Live room (v0.20.0)

- Jon: hosts are parents/teachers in the desktop app with no account; host chooses untimed (host reveals, 1 point per right answer) or timed (countdown, right answers score 500 + up to 500 for speed); students see only their own result and class totals, never names.
- Server: `worker/src/live.ts`, Durable Object `LiveRoom` (binding `LIVE`, `new_sqlite_classes` migration in wrangler.toml), all state in memory. `POST /live/rooms` → `{code, token, joinUrl}` (6-char code, host token hashed; 30 rooms/hour per daily-salted IP hash in D1 table `live_rooms`, migration 0002). `GET /live/rooms/<code>/ws?role=host&token=…` or `?role=player[&player=<id>]` (WebSocket). Host messages: setup (title, questions ≤100, timed, seconds 5–120), show, reveal, end, remove, close; players: join (nickname ≤20, unique per room), answer (first answer counts). Reveal happens early when every connected player answered, or at the deadline. Players never get the answer before the reveal; reveal gives counts per choice, how many right, their own answer. Rooms close 10 min after the host leaves, after 4 h, or when the host closes; players can reconnect with their id.
- App: `lib/live.ts` (open room, reconnecting socket), Parent/Teacher area → Live room (`pages/LiveHost.tsx`: pick a course's random questions or a lesson/module quiz, pace, open; big code; players with Remove; question, answer counts, reveal/next/finish; summary per question and scores on the host's screen only). Players: Library → "Join a live room" or `/?live=CODE` (`pages/LivePlay.tsx`). Needs `VITE_COMMUNITY_API`; desktop CSP allows `wss://api.erudior.com`.
- Tests: `worker/test/live.test.mjs` (protocol: host token, setup, duplicate nicknames, no answer leak, early reveal, multi-answer, reconnect, timed scoring + auto reveal, remove, close); `scripts/live-walkthrough.mjs` (host + two students), clean light/dark 1280 and 320.

## Classroom mode (v0.19.0, desktop app)

- Jon: both ways of working — students on the teacher's computer (pick their name) and on their own device (class file in, hand-in file out).
- Setup (top bar "Homeschool or classroom") asks Homeschool or Classroom. Classroom = `family.json` with `mode: "classroom"` and `classes: ClassInfo[]` (name, roster of student ids, assignments with optional due dates, `freeChoice`, a 32-byte secret, last hand-in per student). Students start with fresh progress (whatever was on the computer stays as the base progress.json). No state rules, attendance, minutes or reminders in this mode; labels say Teacher.
- Teacher area tabs: Overview (per class: students, assigned, finished, past due, next due), Classes (rename, assign courses + due dates, free choice, roster add/remove/move, "Save class file"), Gradebook (students × assigned courses: grade + lessons + past due; CSV), Hand-ins (import), Grades and Reports (report card, portfolio) and Students and Settings from homeschool.
- Students on the teacher's computer: "Who's learning?" grouped by class; Library shows "Assigned in <class>" with due dates; other catalog courses locked unless the class allows free choice.
- Own device (`lib/classroom.ts`, `components/ClassViews.tsx`): any install without a family (desktop or app.erudior.com) shows "Join a class" → open the class file → pick your name (stored in state file `classes`). The class's assignments show with due dates; "Hand in work" saves `erudior-handin` JSON with the student's attempts, lessons, modules and drills for the assigned courses, HMAC-SHA256 with the class secret over a stable JSON form. Teacher import checks class, roster and HMAC, then merges (attempts by id, earliest completion dates, larger drill tallies, enrolls the courses; installs missing catalog courses). The secret is in the class file, so this stops mix-ups and casual edits, not a determined student (said in the code comment).
- Fixed along the way: under 900px the exam/quiz answer sheet (with Finish quiz / End session) was hidden; it now sits under the question.
- Tests: `tests/classroom.test.mts` (in npm test); `scripts/classroom-walkthrough.mjs` (teacher + a second browser as the student's device: setup, assign with due date, class file, shared-computer quiz, join, hand-in, tampered file refused, gradebook, CSV, reports), clean light/dark 1280 and 320.

## Adaptive engine (after v0.24.0)
- `src/lib/mastery.ts`. Per-topic mastery within one bank or course: a recency-weighted score over answers in saved attempts (newest first, decay 0.85, 30 kept, a 50% prior worth 1.5 answers). It falls back to per-question totals and drill totals when no attempt history exists. `confidence = 1 - e^(-n/6)`. `topicPriority`: weak > unmeasured > strong, with a 0.15 floor so strong topics still come up. `isWeak` is mastery < 70% with confidence >= 0.3.
- Smart practice: `PracticeFilter "smart"`, the default "Smart mix" on the bank page.
  - `adaptiveOrder` picks a topic by priority (each pick shrinks that topic's share by 0.7×), then a question by `questionWeight` (unseen and recently missed first).
  - The session carries `adaptive.reserve` (60 spare ids), which is saved and resumed with the run.
  - In Runner, `adaptAfterCheck` runs after each checked answer. A miss puts another question on that topic two places ahead, in place of an upcoming one on a stronger topic; one topic is capped at 30% of the session. Three right in a row on a strong topic (≥80%) swaps an upcoming question on it for the weakest topic that still has spare questions.
  - The session length never changes, and a quiet line under the explanation says what changed.
- Exams and lesson/module quizzes never adapt.
- Elsewhere:
  - The planner's practice task says which weak topics it's aiming at; Today's practice button starts smart practice.
  - New notecards on weak topics are introduced first.
  - Drill sets weight drill types by topic priority and how often the drill is missed.
- Results ("What to study next"):
  - Shown after exams and practice sessions with at least 5 answers.
  - `focusAreas` blends this attempt's per-topic score (pulled toward 75%, so one miss isn't a pattern) with mastery from answers outside this attempt.
  - Lists up to 5 topics with links to lessons covering each, plus "Practice these topics" (smart practice on them).
- Tests: `tests/mastery.test.mts` (in npm test).

## Memory aids (after v0.24.0)
- **Spaced question reviews** (`lib/review.ts`):
  - `QuestionStat` gains `streak`, `due` and `rightDay`, set in `finishSession` via `nextReview`.
  - A right answer on a new day advances the streak, with gaps of 1, 3, 7, 21 and 60 days. "Unsure" uses one gap shorter. A guess, or a second right answer on the same day, doesn't advance it. A miss resets it and the question is due tomorrow.
  - A question counts as learned at streak 3 and not due.
  - In `mastery.ts`, `questionWeight` gives due questions +1.5 and learned questions 0.05. A topic can't be strong (≥80%) until it has right answers on 3 separate days. A right guess counts 0.5 in history.
  - Bank page: a "Due for review (n)" filter and a "learned" count.
- **Confidence:**
  - Optional Sure/Unsure/Guess buttons appear once an answer is chosen, in practice and quizzes. Not in exams or warm-ups.
  - Stored in `RunState.confidence` and on `AnswerRecord.confidence`.
  - A sure-but-wrong answer gets an extra feedback line; Results gets a "Sure but wrong" filter.
  - Guesses are also passed to `adaptAfterCheck`, so a run of right guesses doesn't trigger a swap.
- **Warm-up before a lesson:**
  - `pretestQuestions` and `startPretest`; LessonView shows it once per lesson, before the lesson is done (`progress.pretests`).
  - Session `kind: "pretest"`. These sessions change no stats or history (`finishSession` returns early) and go straight back to the lesson.
  - Warm-up questions come from outside the lesson's own quiz first, then from its quiz (Jon chose this so every lesson gets one; classic pretesting).
- **Study habits** (`progress.study`, set by checkboxes on the bank page):
  - Explain-first is on by default: after checking, an optional "explain it in your own words" box; Enter or the button shows the explanation.
  - Recall-first is off by default: choices stay covered until "Show choices", Enter or Space.
- **Interleaving:** `interleave()` on the smart practice order and on drill sets.
- **Weekly review:**
  - `weeklyReview`/`WEEKLY_COUNT` in the planner: 15 smart questions on the topics of every finished lesson.
  - Due 7 days after the last one; needs 3 finished lessons and 10 questions.
  - Session/attempt `kind: "weekly"`. It's a plan task, and a card on Today when there's no plan.
- **Spacing nudge:** `spacingNudge` shows on Today when the last 14 days of study happened on 2 days or fewer.
- **FSRS-5 notecards** (`srs.ts`): default weights, 90% retention, 365-day cap. `CardState` gains `stability` and `difficulty`. Old SM-2 cards are converted the next time they're rated (stability from ivl, difficulty from ease); due dates are never rewritten. Tests: `tests/fsrs.test.mts`.
- **Worked examples:**
  - A lesson Markdown block (see "Worked examples" in docs/COURSE_FORMAT.md); `fade=N` hides the last N steps for the student to try.
  - Parser and renderer in `src/lib/examples.ts`; checked by `tests/check-course.mts`; tests in `tests/examples.test.mts`.
  - No course uses it yet.
- **Math manipulatives** (roadmap ENGINE item, now done):
  - Six models: ten-frame counters (1–2 frames, 1–2 colors), base-ten blocks (1–4 places, break/trade), number line (fractions via `step: 1/4`, hop buttons, arcs), fraction bars (≤4 bars, ≤12 parts, cut in half, comparison), analog clock (geared hour hand), US coins (penny to dollar coin, plain labeled circles).
  - Lessons: ```` ```manipulative <kind> ```` block, `key: value` lines or JSON (docs/COURSE_FORMAT.md "Math manipulatives"). `protectManipulatives` renders a static SVG + description inside `figure.manip[data-manip]`; Markdown.tsx portals `LessonManipulative` into it (state not saved).
  - Questions: `type: "model"` with `model` (spec) and `target` (docs/BANK_FORMAT.md "Model questions"). `Chosen` = the model state (numbers; meaning per kind in `startState`); unanswered until changed; `isCorrect` → `manipCorrect`. Review shows the learner's model, the answer in words and a picture of one right model (`solution`).
  - Pure logic + SVG strings in `src/lib/manip.ts` (worker bundles it via communityFormat); controls in `src/components/Manipulative.tsx` (buttons with `aria-disabled`, number line and clock are `role=slider`, `aria-live` description). Runner and CardsRunner ignore their shortcut keys inside `.mp`.
  - Editors: `src/components/ManipEditor.tsx` (`ModelFields`: set the right answer by changing the model; `ModelStartFields`). Bank editor and community questions use it; community lessons have a "Math model to play with" block (`{type: "manipulative", spec}`, written as a JSON-bodied block).
  - Checker: block problems, question spec/target problems, own answer accepted, start not already right. Tests: `tests/manip.test.mts` (logic + keyboard-only DOM test). Demo: `samples/manipulatives-demo.json` (2 lessons, 11 questions; Import it); walkthrough `scripts/manip-walkthrough.mjs` (clean light/dark, 1280/320).
- **Card pictures:** `![alt](images/x.svg)` on notecards. The courses repo's build.py now embeds them; display height is capped.

## Read-aloud, phonics and handwriting (early readers, after v0.24.0)
- **Speech** (`lib/speech.ts`): `speaker`, one app-wide queue of `SayItem`s (text or a recorded `clip`, optional `el` highlighted with `.ra-now`, `pause` before it). Text is spoken a sentence at a time (Chrome cuts long utterances); pause = cancel and restart the current item on resume (speechSynthesis.pause is unreliable); watchdog when an engine never fires onend; a failed clip falls back to TTS; no voice = finishes silently. `owner` tells each control whether the current reading is theirs. Old `speak()` still used by vocabulary.
- **What to say** (`lib/readAloud.ts`): `texToSpeech` (KaTeX annotation TeX → words; small fractions "3 fourths"), `mathTextSpeech` for $…$ strings, `speechText(el)` (alt text, table cells, skips hidden/aria-hidden/read buttons), `markReadUnits` (data-ra on p/li/h*/table/.math-display/figure; with buttons: a speaker button at the start of paragraphs, "Read this part" under headings), `sectionUnits`.
- **Audio library**: course `audio` {key: data:audio URL | `say:text`}; keys are the words as read (normalized by `clipKey`) or names like `sound:m`. `resolveAudio`/`sayItem`. CSP gained `media-src 'self' data:`.
- **Course `readAloud: true`**: LessonView big "Read the lesson to me" (`components/ReadAloud.tsx` `ReadAloudBar`; every lesson has a small "Read aloud"), per-unit buttons, `.ra-course` larger text; Runner: "Read to me" on the stem (small speaker on every course), speaker per choice/match/order item (`QuestionBody` `read` prop), auto-read of each new question and the feedback (`study.autoRead`, toggle in the runner bar and on BankHome); confidence/explain-first/recall-first are off for these courses. Buttons hide with no voice (unless a recording exists).
- **Phonics** (`lib/phonics.ts`): lesson blocks ```sounds (tiles: sound + word), ```blend (tap each unit to reveal the next, then blend → word), ```trace; built before Markdown like ```example, wired by click delegation + `hydratePhonics` in Markdown.tsx. Questions: `listen` (big Listen button) and `blend` (tiles, word not said) via `PhonicsPrompt`; graded as normal choice questions. Chosen as blocks (not question types) because they're practice, not scored, and a trace question type would need canvas support in reviews, live rooms, community and editors.
- **Handwriting** (`lib/handwriting.ts`): 52 manuscript letters as stroke commands (M/L/E arc/D dot; y 0 top, 50 mid, 100 base, 150 tail). `checkStroke`: start within 2.2×tol of the number, ≥70% of the tracing within 1.25×tol, ≥75% of the guide covered and its end reached, forward along the guide (closed loops unwrapped); partial = on path, keep going. Tolerance loose 18 / normal 13 / tight 9 units. Pads are SVG with pointer events (`touch-action: none`), one stroke checked per pen lift, spoken feedback.
- Demo: `samples/early-readers-demo.json` (import it). Tests: `tests/readaloud.test.mts`, `tests/phonics.test.mts`. Checker validates blocks, `audio` values, `blend` questions.
- Not done: community courses can't use these yet (communityFormat); Results/review screens and live rooms don't play `listen`/`blend`; no word-by-word highlighting (onboundary is unreliable); no real phoneme recordings yet (the demo uses `say:` stand-ins and one chime clip).

## Student work: writing, labs, activity logs (after v0.24.0)
- Format (docs/COURSE_FORMAT.md "Student work"): course `rubrics`, `writing` (essay/short, prompt, `words` target, rubric, `selfCheck`), `labs` (`adult`, `safety`, materials, steps with `adult` steps, data `tables`, observation/conclusion `questions`, `photos`, rubric), `activityLog` (types, `weeklyMinutes`/`weeklyDays`, `uploads`). Lessons link with ```` ```assignment ```` blocks (`writing: id`, `lab: id`, `log`) → cards with status + Open (`protectAssignments` in Markdown.tsx, info/open from `useAssignmentLinks`). Course tab **Assignments** (`work`, `/<course>/work`); screen `View {name:"work"}` at `/<course>/work/<id>` (study timer counts it).
- Student data in progress: `work[course/item]` (text, lab checks/tables/answers, photo refs, `self` rubric picks, `submitted`, `rounds`) and `logs[]`. Photos/files go in the documents store (`documents/<fileId>.json`, IndexedDB on the web), images shrunk to 1600 px JPEG; only refs in progress. Autosave ~0.8 s after typing and on leaving.
- Status: draft → submitted → reviewed, or revise (sent back; first edit reopens it, feedback stays visible) → submitted again. "Keep working on it" takes back an unreviewed hand-in.
- Reviews are the adult's: `records.reviews[course/item]` (levels, notes, comment, points/percent, `revise`). Parent/Teacher area → **Student work** (both modes): waiting / graded / in progress, rubric radio cards with the student's self-check marked, live score, "Ask for another draft"; activity-log totals per course and by subject. A final review writes ParentGrade `work-<course>-<item>` → course grade's parent part.
- Hours: homeschool (not classroom) log entries add minutes to `records.time[date][courseId]` via `adjustLogged` (timer.ts write queue; `credited` on the entry; delete takes them back), so attendance, hours by subject and reports need no changes.
- Who reviews: family → Parent/Teacher on the same computer; no family but a joined class assigning the course → Teacher via the hand-in file (now carries `work`, `logs` and `files` base64, all under the HMAC; teacher import `putFile`s them; newer `updated` wins per piece); otherwise (website alone, app without family) "Mark as finished" + Print, with a note that work stays on the device. Family backup and the plain backup include work files.
- Portfolio: `PortfolioWork` (components/WorkParts.tsx) under each course: handed-in writing/labs with grade, rubric table, comment, photos; log totals and pictures.
- Demo: `samples/demo-student-work.json` (import from the Library). Checker: `workProblems` in tests/check-course.mts. Tests: `tests/work.test.mts`; browser: `scripts/work-walkthrough.mjs web|home` (see its header), clean light 1280 and dark 320 in both.
- Not done: the grade/feedback doesn't travel back to a student's own device (class files carry no reviews); no in-app playback of audio/video log uploads (Save a copy; CSP unchanged); course editor and community format don't edit these fields yet; activity logs aren't part of the planner's Today list or streak.

## Built-in reader (after v0.24.0)
- Course `texts` (docs/COURSE_FORMAT.md "Reader texts"): id, title, author, date, kind prose/poem/play/document, lang, subject, about, source, lineNumbers, text-level glossary, sections {id, title, body, questions}. Parsed in `lib/reader.ts` (`normalizeTexts`, `footnotes`, `verseLines`/`renderVerse`, `textProblems`); screen `pages/Reader.tsx`, view `{ name: "read", courseId, textId }`, web address `/<course>/read/<textId>`.
- Texts stay inside the course file (one signed offline file); only the open section renders. Jon may want per-book files later; a big library can be its own course meanwhile.
- The course tab "Reading list" is now **Reading**: Library (in-app texts with progress) above the old reading list ("More to read").
- Progress `reading["courseId/textId"]` = {section, at (block at the top of the screen), seconds, read{section: date}, finished, last}; `DayActivity.readingSec` (a minute keeps the streak). Time: `ActiveClock` (lib/timer.ts, now takes an idle limit; 4 min here) while visible and active or read-aloud is playing; saved every 30 s and on leaving. Homeschool: the "read" view counts in `useStudyTimer` like other study screens; finishing every section adds a `BookEntry` (new optional `minutes`, `textKey`) through `logBook` (later re-reads update minutes only); reading log and reports show the minutes. `updateRecords` in timer.ts queues all records writes.
- Read aloud: `speakAsync` (speech.ts) paragraph by paragraph from the first one on screen, highlighted. Footnote markers open in the glossary pop-up (Markdown `notes` prop) and are listed under the section. Reading questions: `startReadingQuestions` (session `reading` ref) → practice → back to the text.
- Demo: `samples/demo-reader.json` (import it): an original story with footnotes and questions, a poem, a play scene and an invented 1820s-style letter, all labeled as sample texts. Tests: `tests/reader.test.mts`; browser: `scripts/reader-walkthrough.mjs` (covers both features; clean light/dark at 1280 and 320).

## Listening and speaking (after v0.24.0)
- Sound = a recorded clip (`data:audio/…;base64`, `lib/audio.ts` `isAudioSrc`, 400 KB cap in the checker) or the device's voice. One sound at a time (`playClip`/`playElement`/`stopAudio`).
- Vocab `audio` (🔊 and the recall-card playback use it). Question `audio` {src?, text, lang?} (lib/questions.ts; course voice filled in by normalizeCourse): `QuestionAudio` in Runner/Results with Listen / Listen slowly, transcript after checking; live rooms skip audio questions.
- Lesson blocks ```` ```dialogue ```` and ```` ```speak ```` (`lib/dialogue.ts`, wired like worked examples: parsed before Markdown, static HTML, `mediaClick` via Markdown's click handler, `prepareMedia`/`releaseMedia` in an effect). Dialogue: play a line / Play all / Hide the words / Translations. Speak: Listen, Slower, Record (MediaRecorder via `lib/recorder.ts`, 30 s cap), Your recording, Compare, Keep a copy (`saveBlob` in storage.ts → file the student picks), Delete. Jon chose record-and-compare: no scoring. Recordings are blob: URLs in memory, revoked on re-record/delete/leaving; nothing uploaded.
- Desktop permissions: CSP adds `media-src data: blob:` (nothing else). `lib.rs` `on_permission_request` allows the microphone only for the app's own pages (tauri://localhost, http(s)://tauri.localhost, localhost in debug builds); everything else keeps the web view default. Linux: WebKitGTK has media streams off by default, so setup turns `enable-media-stream` on (`webkit2gtk` dependency, Linux only) and the handler is needed because WebKitGTK denies unhandled requests. macOS: `src-tauri/Info.plist` (NSMicrophoneUsageDescription, merged by Tauri) and `Entitlements.plist` (audio-input, for the hardened runtime). Windows: WebView2 still respects Windows' microphone privacy setting. Only built and checked on Linux (`cargo check`); not yet tried in a real Windows/macOS/Linux build: check recording on each before release. Unverified: whether WKWebView treats the tauri:// page as a secure context for getUserMedia (and from which macOS version), and whether the distro's WebKitGTK/GStreamer provides MediaRecorder (without it the Record button hides itself with a note; a refused or missing microphone shows a plain message).
- Demo: `samples/demo-listening.json` (German: dialogue, speak block, four listening/dictation questions, words with clips; clips made with espeak-ng). Tests: `tests/listening.test.mts`. Community courses don't have these blocks yet (their editor drops code fences).

## Maps, timelines and simulations (after v0.24.0)
- Lesson blocks ```` ```map ````, ```` ```timeline ````, ```` ```sim <kind> ```` (syntax in docs/COURSE_FORMAT.md). Same pattern as worked examples: `lib/lessonBlocks.ts` swaps them for placeholders before Markdown and puts back static HTML (title, key/list, caption: readable without JS, in print, prerendered). Markdown.tsx then hydrates timelines (`hydrateTimelines` in lib/timeline.ts, plain DOM) and lazy-loads `components/LessonWidgets.tsx`, which mounts React roots for maps (`GeoMap.tsx`) and sims (`SimView.tsx`) into the placeholders.
- **Maps:** d3-geo + topojson-client; base maps from npm `world-atlas` (Natural Earth 110m countries) and `us-atlas` (Census states 10m), both ISC/public domain, each a lazy chunk of ~40 KB gzipped (GeoMap chunk with d3-geo ~45 KB raw). `lib/mapGeo.ts` builds projected paths (Equal Earth / Albers USA / Mercator / plain), fits the view, finds missing names; also runs in Node for the checker. Course-supplied GeoJSON (rewound if wound "inside out") or SVG (only shape geometry read by regex: no markup injected). Names: `lib/mapNames.ts` (Natural Earth renames, aliases, USPS codes; sync, used for grading). One Tab stop per map, arrow keys move spatially, names on hover/focus (never in questions before checking), +/− zoom, drag-pan when zoomed.
- **Timelines:** BCE as astronomical years (44 BCE = −43), month/day fractions, centuries, decades, "million years ago". List by default; ≥520 px wide becomes horizontal with zoom and lanes measured so labels never overlap (labels near the right end hang left).
- **Sims:** `lib/sims.ts` (kinds, settings, parse, static HTML), `lib/simModels.ts` (projectile, pendulum RK4, circuit series/parallel, ideal gas, logistic and Lotka–Volterra; tested), `SimView.tsx` (sliders, Play/Pause/Step/Reset, readouts, SVG picture and graph, aria-live summary on pause/end/step/change). Reduced motion: Play → Run (jumps ahead), circuit/gas pictures still.
- **Question kinds:** `map` (`map` spec + `targets` = click the place(s), answer stored as names; or `marks` = numbered places with drop-downs, like label; list alternative behind "Choose from a list instead"), `timeline` (`slots` dates + choices/answer like label, optional `timeline` periods; `components/TimelineStrip.tsx`), `order` gains optional `dates`. Bank editor writes all three. Not in community courses or live rooms (choice only there).
- Checker: block problems, map names looked up on the base map, order/slot dates oldest first, own answers accepted. Tests `tests/widgets.test.mts` (in npm test). Demo course `samples/demo-maps-timelines-sims.json` from `scripts/build-demo-widgets.py` (not bundled; import it). Walkthrough `scripts/widgets-walkthrough.mjs` (axe + overflow, light/dark, 1280/320, `REDUCED=1`): clean.
- No CSP change: map data and widgets are same-origin JS chunks.

## Code exercises (after v0.24.0)
- Jon: Python and JavaScript, chosen per block/exercise. Format in docs/COURSE_FORMAT.md "Code exercises"; demo `samples/demo-code-course.json` (not bundled; import it; built by hand, 1 lesson with 4 ```code blocks + 2 Python and 2 JS exercises as its quiz).
- Lessons: ```` ```code python|js [readonly] ```` (optional `--- input ---` lines prefill typed input). `lib/code.ts` parses and renders static HTML (`protectCode`, which also keeps other fences and `code spans` out of math; all 19k existing lesson/sheet/card texts render byte-identical); `lib/codeBlocks.ts` (lazy, from Markdown.tsx) mounts editor + Run + output; edits kept as drafts (`lib/codeDrafts.ts`, localStorage per student, 200 max).
- Questions: `type: "code"` + `code {language, starter, solution, function, tests[{args, expect | stdin, stdout, call, hidden, name, tolerance}], hints, timeLimit}`. Answer is `[code, stamp]`; `makeStamp`/`readStamp` ("pass|fail:<hash of code>:p/t"), so `isAnswered`/`isCorrect` stay synchronous and resume/results/mastery/adaptive work unchanged. Run tests stamps; editing clears; Check answer hands in. Fits the Runner (no separate runner): works in practice, quizzes and timed exams (exams hide hints/solution); warm-ups and the missed-questions deck skip code questions. UI `components/CodeExercise.tsx` (per-test pass/fail, expected vs got, output diff, hidden-test count, friendly errors with tips, hints one at a time, model solution after success or on request after checking), `components/CodeEditor.tsx`. Bank editor has a "Code exercise" kind (tests as JSON). Runner ignores its shortcut keys inside `.code-ex`.
- Editor `lib/codeEditor.ts`: CodeMirror 6 (pinned @codemirror/* + @lezer/highlight/javascript), lazy chunk ≈96 KB gz + the language grammar on demand; colors from theme tokens; Tab indents, Esc then Tab leaves (said under each editor); line wrapping; error line marked.
- Running (`lib/codeRun.ts`): JS in a fresh module Web Worker per run (`code.jsworker.ts`; harness `lib/codeJs.ts`: console capture, input()/prompt() from stdin, AsyncFunction so top-level await works, line numbers via sourceURL + probe offset, syntax-error line via @lezer/javascript). Python: one Pyodide worker (`code.pyworker.ts`) loaded on first use (exercise open or first Run) with "Loading Python (one-time download, about 6 MB)…"; harness `PY_HARNESS` in code.ts (fresh namespace per test, sys.stdin from test, traceback trimmed to `<your code>` frames). Both workers delete IndexedDB, caches, fetch/XHR/WebSocket, navigator, Worker, BroadcastChannel, postMessage etc. before student code runs (they share the app's origin); Python also blocks `import js`. Timeouts per test (default 5 s): JS worker terminated; Python uses an interrupt buffer when cross-origin isolated (never, today), else worker terminated and Python reloads ("Restarting Python…") next run.
- Pyodide 314.0.7 from `https://cdn.jsdelivr.net/npm/pyodide@314.0.7/` for website and desktop (`VITE_PYODIDE_URL` overrides). Not bundled: 13 MB unpacked on every installer/deploy for a rarely used feature; cached after first use, so offline desktop use of Python needs one online run first. Desktop CSP adds `script-src 'wasm-unsafe-eval' <that URL>`, `connect-src <that URL>`, `worker-src 'self'` (no unsafe-eval). Tauri sends its CSP header only on HTML, so the workers run without a page policy; the additions cover webviews that apply it anyway. **Needs a check in the real desktop builds** (WebKitGTK/WebView2/WKWebView: module workers from tauri://, Pyodide download) — not testable here.
- Checker (`tests/check-course.mts`): exercise model solutions must pass all tests, starter must not pass all; code blocks must compile. JS in a Node worker thread with the app harness, Python via system python3 with `PY_HARNESS` (skipped without python3) — `tests/code-node.mts`.
- Tests: `tests/code.test.mts` (in npm test); walkthrough `scripts/code-walkthrough.mjs` (build + `vite preview --port 5191`; `PYODIDE_DIR=<pyodide npm package dir>` serves Pyodide locally): lesson blocks, keyboard, all 4 exercises incl. endless loops in both languages, results; clean light/dark at 1280/320; sepia/dim only show the themes' existing AAA misses (.pill, headings; dim's --bad on surface is 6.7:1).

## Engine follow-ups (after the roadmap engine items)
- Every roadmap engine item is built (built in parallel, then merged). Demo courses to import: samples/early-readers-demo.json, manipulatives-demo.json, demo-student-work.json, demo-reader.json, demo-listening.json, demo-maps-timelines-sims.json, demo-code-course.json. No real course uses the new blocks yet.
- Walkthrough scripts (Playwright against `vite preview`): scripts/manip-, work-, reader-, widgets-, code-walkthrough.mjs. All pass on the merged app. code-walkthrough needs `PYODIDE_DIR` (npm i pyodide@314.0.7 somewhere).
- Not yet tried in real desktop builds (Windows, macOS, Linux):
  - Microphone recording; macOS Info.plist and Entitlements are new.
  - Module workers.
  - The Pyodide download from jsDelivr.
- Two audio ideas exist side by side:
  - Course `audio` library (read-aloud and phonics, keyed by text or `sound:x`).
  - Per-item `audio` (vocab words; question `audio: {src, text, lang}` for listening). Questions also have `listen`/`blend` for early readers.
  - Unify them later if it gets confusing.
- Community courses, live rooms and the course editor don't support the new blocks or question types (model, map, timeline, code) yet.
- Terms.tsx: the privacy text now says Python downloads from jsDelivr (which sees the visitor's IP), and the licenses page lists Pyodide. TERMS_UPDATED was not bumped; Jon should look at the wording.

## Published courses are read-only in the app (after v0.24.0)
- `isPublishedCourse` (lib/catalog.ts): catalog (Erudior) courses and community courses. The course page hides Edit course, Add question bank, New deck and deck Edit; the bank page hides Edit questions and Delete; App sends old `courseEdit`/`deckEdit`/`editor` addresses for them to the course or bank page; importing a file with a published course's id makes a separate "(copy)" instead of replacing it. Erudior's courses change only through their sources (content/) and the publish pipeline; community courses only in the website editor. Personal notes/flags and progress are unaffected.

## Roadmap page (after v0.24.0)
- erudior.com/roadmap (`pages/Roadmap.tsx`, data in `lib/roadmap.ts`): the v1.0 course map from the claude.ai "Erudior: Free Homeschool Roadmap" doc (K–8 math, language arts, science, social studies per grade; art/music/health/PE per band; high school courses) plus `ENGINE`, the lesson-engine work Jon wants for v1.0 (read-aloud, manipulatives, phonics/handwriting, writing with rubrics, reader, maps/timelines, labs, listening/speaking, code exercises, activity logs). Availability comes from the catalog by title (`catalog` field maps Math 8 → Pre-algebra), so it updates as courses ship. Linked from the site menu, footer and the home page notice; in the sitemap and prerendered.

## Search engines (after v0.24.0)
- `src/lib/seo.ts` `setSeo` sets title, description, canonical, Open Graph and JSON-LD at runtime: Site.tsx (home: Organization, WebSite, SoftwareApplication, ItemList of courses; download; legal pages) and App.tsx (catalog course overview = schema.org Course at app.erudior.com/<slug>; library and community indexable; personal screens `noindex`; app legal pages canonical to erudior.com). `index.html` has defaults, icons (`public/favicon.svg`, `apple-touch-icon.png`), `og-image.png` (1200×630) and `<noscript>` text.
- Prerendering: `scripts/prerender.mjs` (after `npm run build`, website deploy only) renders erudior.com pages into `dist/__site/` and the app library + every catalog overview into `dist/__app/` (Playwright, real host names routed to `vite preview`). `functions/_middleware.js` (Pages Function) serves those snapshots by host for page addresses; the app then starts normally. CI step "Prerender public pages" (continue-on-error).
- `main.tsx` loads Site or App as separate chunks (erudior.com no longer downloads the whole app).
- Site home lists every course with links to its overview. `public/robots.txt` (disallows /__site/ and /__app/) and `public/sitemap.xml` (regenerated by build.py `write_sitemap`). Jon: verify erudior.com as a Domain property in Google Search Console (DNS TXT in Cloudflare), submit https://erudior.com/sitemap.xml; Bing Webmaster Tools can import it.

## Terms of Use, privacy and disclaimers (after v0.24.0)
- `src/components/Terms.tsx`: `TermsOfUse`, `PrivacyPolicy`, `ThirdPartyLicenses`, `LegalView`, `GENERAL_DISCLAIMER`, `LEGAL_EMAIL` (legal@erudior.com — Jon must create it), `TERMS_UPDATED`. Site: erudior.com/terms, /privacy, /licenses (footer links + disclaimer line). App: View `{ name: "legal", page }` at /terms, /privacy, /licenses (Library footer, Progress page, community terms). Names "Erudior" until Erudior SBC/PBC is registered; Colorado law. Not reviewed by a lawyer.
- `public/third-party-licenses.txt` from `node scripts/third-party-licenses.mjs` (JS production deps with license files; Rust crates from `cargo metadata` with one copy of each license text). Rerun after dependency changes.
- Course `disclaimer` field (course.yaml → build.py, build_course.py; normalizeCourse; catalog entry) shows on the Overview and course page: Colorado (revision 15: not professional advice, not an approved pre-licensing course), AP Statistics (revision 5: College Board trademark notice).
- Transcript note: credits are awarded by the home school; Erudior doesn't grant credit or accreditation.
- Community terms v2 (worker `TERMS_VERSION = 2`, migration 0004): published courses are assigned to Erudior; factual subjects only (no fan wikis, game guides/theories, fictional lore — removed); owner + editors (added by sign-in email, `course_editors`) + admins can change/publish; only owner/admin delete or manage editors; if the owner's `last_seen_at` is over 365 days old any author can take over (`POST /drafts/:id/claim`; old owner becomes an editor; catalog entries carry `claimable`). Users who accepted v1 must re-accept (`/me` → `termsChanged`). Editors panel on the editor's Publish tab; "Take over" button in the community catalog. API tests cover editors and takeover (`/auth/dev?away=400` backdates last seen).

## Round 2 for every school course (after v0.24.0)
- Every school course (15 math/science, Biology fixes, German A1–B1) got honors lessons, pictures and diagrams in every lesson and the new question kinds. Brief: `content/ROUND2.md`; writers' notes `NOTES2-<mod>.md`; reviews `REVIEW2-<mod>.md` (169 reviews: 101 answer-key, 381 factual, 417 picture, 451 other fixes). Three gap lessons were added afterwards as `r3` files: prealgebra 35h4 (scaling area/volume), diffeq 37h3 (Lyapunov), multivariable 38h3 (vector potentials/Helmholtz).
- Course revisions bumped with changelogs (math/science 4, Biology 3, German A1 3, A2/B1 2). All 182 modules pass `check-module.sh`; every course passes `tests/check-course.mts`; card, question and lesson ids from the previous release are all kept.
- Engine changes from the reviews:
  - Drills: numbers filled inside `$…$` use `{,}` for thousands; `sigN` keeps trailing zeros; a filled coefficient of 1/−1 directly before a letter prints as x/−x (default format, inside math, not after ^ _ { or a digit); bare numbers in `calc` work. 52 drills got `dpN`/`money` formats matching the rounding their prompt asks for (before, a student who rounded as asked could be marked wrong).
  - Text questions: optional `lowestTerms: true` (a reducible typed fraction is wrong); also in community courses (editor checkbox).
  - Figures (`lib/figure.ts`): grid/tick values from whole counts (no float drift); vector fields cap outlier arrows at the 95th percentile when the max is >3×; `yAxisAt: "left"` / `xAxisAt: "bottom"`; when every bar has a label the x numbers are hidden, and a bar chart's x title goes under the axis; curve, point and segment labels are placed by a small scorer (`Placer`) that avoids curve samples, axes, tick text and other labels; labels and tick numbers have a surface-colored halo and tick numbers draw over curves. Hand-placed `labels` never move.
  - Glossary pop-ups match exact spelling before ignoring case (N newton vs n refractive index).
- `scripts/preview-plots.mjs <lesson.md> <outdir>` renders a lesson's plots to PNG with the app's code; scripts now load Playwright's CJS build (`PLAYWRIGHT_MODULE=/opt/npm-tools/node_modules/playwright/index.js` in this container).
- Open questions for Jon: German B1 teaches Onkel/Tante/Cousin/Enkel/Leute (move to A1/A2?); A2 has only die Erwachsene/die Jugendliche (masculine forms are in B1); 'Allerdings!' stress unconfirmed.

## Community parity (after v0.24.0)
- Create a course can do everything official courses do. Format (`communityFormat.ts`, still version 1, all new fields optional so old drafts load): `calculator` (basic/scientific/graphing/none; missing = by subject via `taxonomy.calculatorForSubject`, which `calcKind` also uses; Course.calculator "none" hides the calculator), `exam` (questionCount, minutes, passingPercent), `modules` (title, honors, `quiz` of questions), lesson `module`/`honors`/`minutes`/`drills`/`refs`, questions of every kind (`kind` choice/text/match/label/order, `accept`, `caseSensitive`, `left`, `markers`, `imageId`/`imageAlt`), new blocks (heading `level` 3, `callout` tip/warning/rule, `example`, `math`, `figure` = official figure JSON, `diagram` = Mermaid with title/description; `%%{` and `click` lines stripped), `glossary`, `references`, `drills` (official Drill format, checked with `drillError` on publish, worker too), `language`, `vocab`, `readingList`.
- Editor: tabs About (calculator, practice exam), Modules, Lessons (Lesson settings, all blocks, live figure drawing), Notecards, Glossary, Reference sheets, Drills (form + Try it + Edit as JSON), Language and reading, Publish. Files: `pages/CommunityEditor.tsx`, `CommunityTabs.tsx`, `CommunityQuestion.tsx`.
- `splitMath` moved to `lib/mathSplit.ts` (no KaTeX) so the worker can use it. Installs embed question pictures too (`imageIds`).
- Tests: community.test.mts covers the full doc; `scripts/community-walkthrough.mjs` updated for the Community page and /admin and exercises the new tabs (clean light 1280, dark 320).

## Community courses (v0.18.0)

- Jon's choices: Cloudflare Workers + D1/R2; Google + GitHub sign-in; authors 18+ (checkbox attestation + terms); blocks: text, lists, headings, images, multiple-choice questions, notecard decks; courses go live tagged **Not reviewed**, a reviewer marks a version **Reviewed**; Jon reviews and can grant a Reviewer role to others.
- **API** `worker/` (api.erudior.com): `src/index.ts` (routes listed at the top), `migrations/0001_init.sql` (users, sessions, courses, images, reports, review_log), `wrangler.toml` (env `dev` = localhost with `/auth/dev` sign-in). Sessions are random tokens in an HttpOnly SameSite=Lax cookie (hash in D1). Signed-in writes require an allowed Origin. Public: catalog, published course, images (served with nosniff and a CSP), reports (rate-limited by a daily-salted IP hash). Publishing writes `courses/<id>.v<n>.json` to R2; a new version resets the tag to Not reviewed. Reviewers: mark reviewed / not reviewed, take down (note required; author sees it; can't republish), restore, close reports. Admins: roles and bans (`ADMIN_EMAILS` become admins on sign-in).
- **Format** `src/lib/communityFormat.ts` (shared by worker and app): `checkDoc` (draft vs publish checks, size limits), `safeMd` (escapes HTML outside math, drops code fences, keeps [[glossary]] links, http(s) links only), `toCourse` → app course `community-<id>` with lesson quizzes in one bank, decks, `community` metadata (id, version, review, author).
- **App** (`lib/community.ts`, `VITE_COMMUNITY_API`): Library → Community courses (search, subject, Reviewed only, tags, Report, Update when version or tag changes); installs embed images as data URLs (works offline); course page shows author, tag and "Report this course". Community courses are never assignable, never on reports, and their study time isn't tracked. Web build only: Create (sign-in, terms, your courses, display name), block editor (`pages/CommunityEditor.tsx`: About, Lessons with blocks + preview, Notecards, Publish; autosaves), Review queue (`pages/ReviewQueue.tsx`, People for admins).
- Deploy: `.github/workflows/community.yml` (idle until `COMMUNITY_API` + `D1_DATABASE_ID`); site and release workflows pass `VITE_COMMUNITY_API`; CSP allows api.erudior.com. Setup steps in docs/HOSTING.md.
- Tests: `tests/community.test.mts` (in npm test); `worker/test/api.test.mjs` against `npm run dev` in worker/; `scripts/community-walkthrough.mjs` (write → publish → Library → start → report → review → update), clean in light/dark and at 320px.
- Lawyer questions still open (roadmap): terms text in CreateHome is a plain-language draft.

## Renamed to Erudior (v0.17.0)

- App name Erudior, identifier `com.erudior.app`, Cargo package `erudior` (lib `erudior_lib`), npm name `erudior`. The GitHub repo is still `Aziliz/erudior` (the updater endpoint and release links point there).
- Data folder: `~/.local/share/com.erudior.app/` and `%APPDATA%\com.erudior.app\`. On the first start `move_old_data` (lib.rs) copies top-level JSON files and `courses/`, `banks/`, `documents/` from the old `com.aziliz.erudior` folder (left in place) and writes `.moved-from-erudior`; it skips if the new folder already has progress.json or family.json. Display settings and the cached catalog (localStorage) don't carry over; they rebuild.
- Domains (Jon): web app `app.erudior.com` (Pages project `erudior`), course packages `courses.erudior.com/v1/` (R2 bucket `erudior-courses`). docs/HOSTING.md, CSP and env docs updated; the old azilizlabs hosts never went live and are dropped.
- Internal format strings (`erudior-course`, `erudior-bank`, `erudior-backup`, `erudior-family`, `erudior-records`, `erudior-catalog`, `erudior-states`) and localStorage/IndexedDB keys (`erudior.*`) are unchanged on purpose so existing files keep working.
- Course `author` is now "Erudior" (rebuilt; revisions not bumped, only that field and one precalculus sentence changed).
- The claude.ai roadmap doc still says Erudior in its title.

## More records (v0.17.0)

- **Documents** (Parent area → Documents, `lib/documents.ts`): attach files (≤15 MB; notice of intent, letters, test reports, immunization/exemption, IHIP…) per student, optionally to every student at once. Files stored once as base64 JSON in `documents/<fileId>.json` (new collection kind; `load_item`, `write_base64_file` Rust commands); deleted when no student refers to them; "Save a copy" exports. Included in the encrypted backup (`files`). Listed as "Documents on file" in the progress report and portfolio.
- **Reading log and activities** (Parent area → Reading and activities): books (title, author, finished date, subject, note) and activities (PE/sports, extracurricular, volunteer, work, other; role, dates, hours). Reading log prints in the portfolio and progress reports; activities in those and on the transcript ("Activities and service").
- Dark theme `--ink-3` raised to #b3beb9 so faint text on flagged rows meets 7:1.

## Homeschool records (v0.16.0)

- **Grades** (`lib/grades.ts`; Parent area → Grades): course percent = weighted mean of best score per lesson quiz, best per module test, best full exam, and work the parent graded (default weights 25/35/25/15, editable; parts with no scores are skipped). Parent can set the percent with a reason (printed). Letters A–F with +/- (plus = top 30% of a band, minus = bottom 30%); cutoffs default 90/80/70/60 and can only be made stricter (`cutoffProblem`), per Jon. GPA 4.0 (A+ = 4.0); weighted adds 0.5 Honors, 1.0 AP/dual credit on passing grades. Credits default 1.0 for high school, college and language-level catalog courses, else 0; editable per course with level, grade level, comment.
- **Placement by school year** (`lib/reports.ts`): a course belongs to the year it was finished (last lesson or passing full exam), else the year it was last worked on; the parent can pin it. Past years use the family's start day.
- Also on Grades: courses taken elsewhere (transcript), standardized tests/evaluations.
- **Reports** (Parent area → Reports, `components/ReportDocs.tsx`): report card (per year), high school transcript (credits ≥ 9th grade or any finished credit course, outside courses, yearly and cumulative GPA, credits by subject, DOB/graduation if set on Students), state progress report (whole year or quarters: attendance calendars, days/hours vs state minimum, hours by subject, material covered = lessons finished + tests per course by subject, other learning, grades to date, parent's evaluation per subject, tests; titled "Quarterly report" for NY quarters), portfolio (materials, lesson log, best module test/exam per module with questions and answers, photos of paper work). Every report has the school letterhead (Settings → Home school), a signature line for the administrator and an accuracy statement.
- **Output:** "Print or save as PDF" uses the system print dialog (print CSS shows only the report); "Save as web page" writes a standalone .html with the report's styles. Check window.print() in the Linux and Windows builds before relying on it.
- Photos: `portfolio-<id>.json`, shrunk to 1600 px JPEG; in the encrypted backup.
- Tests: `tests/records.test.mts`; the walkthrough now covers grading scale, a parent grade, comment, test result, every report, print view, web-page save and a photo.

## Homeschool (v0.15.0, desktop app only)

- Turned on in the desktop app (`HOMESCHOOL` in src/lib/family.ts; `VITE_HOMESCHOOL=1` turns it on in a browser for testing). The web build stays free learning with no family features.
- **Setup** (top bar → Homeschool, `pages/FamilySetup.tsx`): state, route (home-education law or another listed route), school year, minutes that make a school day (default from the state's rules), students (name, grade K–12), parent password (8+), optional PIN (4–8 digits). Shows a one-time recovery code. Progress already on the computer becomes the first student's; courses already installed go on that student's list.
- **Students:** each has `progress-<id>.json`, `session-<id>.json`, `records-<id>.json`; course files stay shared. `Progress.enrolled` is the student's In-progress list; removing a course only takes it off that list. With 2+ students the app opens on "Who's learning?" (`WhoPage`).
- **Parent lock** (`ParentGate`): PBKDF2-SHA-256 hashes (310k iterations) in family.json; 5 free wrong tries, then a lock that doubles from 1 minute up to an hour; reset with the recovery code (turns off the PIN, issues a new code). The area locks again whenever you leave it. It's a lock against students, not encryption of the data on disk.
- **Assignments:** ordered per student with a subject; in each subject the first unfinished course is current and the rest say "Starts after …". "May also start courses that aren't assigned" (on by default) controls whether other catalog courses are locked. Finished = every lesson done or full practice exam passed (`courseFinished` in catalog.ts).
- **Time and attendance** (`lib/timer.ts`, `lib/records.ts`): study screens (lessons, exams/practice, cards, drills, vocabulary, reference) count time while the window is visible and there was input in the last 3 minutes; saved about once a minute and when the screen closes. Parents add offline time (date, minutes, subject, note). Days at or over the daily minimum are "Proposed"; the parent confirms (one button) or marks days school / not-school. CSV export of the year.
- **Dashboard** (Parent area → Overview): per student, school days and hours against the state minimum for their grade, pace vs the share of the year gone, hours by subject; "Coming up" reminders (next 45 days + overdue) with Done, plus custom reminders.
- **Reminders** come from the state rules: yearly notice deadline (fixed date, or days before/after the school-year start), one-time notice, other reports (e.g. NY IHIP, PA evaluator, VA results), testing years by grade, yearly assessments. None when the family uses another route.
- **State rules data:** `content/states/states.yaml` (51 jurisdictions: the roadmap's State rules table + sources + machine-readable `rules`), `python3 content/states/build.py` checks it and writes samples/states.json. Every build bundles it; `courses:publish` also publishes `states.<checked-date>.json` in the signed catalog and download builds pick up a newer one (`lib/states.ts`). Unsettled points are flagged per state (KY, KS, DE, ND, MA, CT, NH, RI, WA; ages for SD/TN/UT).
- **Backup** (Parent area → Settings and backup): one file with family, every student's progress and records, courses and banks, AES-256-GCM with a PBKDF2 key (600k) from a passphrase (`lib/backup.ts`). The old plain backup on the Progress page is hidden once a family exists.
- **New school year** button moves the dates forward a year and every student up a grade.
- Tests: `tests/homeschool.test.mts` (in `npm test`); browser: `VITE_HOMESCHOOL=1 npx vite --port 5181` then `node scripts/homeschool-walkthrough.mjs [light|dark] [width] [shots dir]` (setup → study time → PIN → attendance → CSV → assignments → backup → second student, with axe on every new screen). Clean in light/dark at 1280 and at 320px for v0.15.0.

## Course hosting (v0.14.0)

- Plan: the website (erudior.azilizlabs.com, Cloudflare Pages) is free learning; the desktop app is for homeschool families and schools. Both download courses from erudior-courses.azilizlabs.com/v1/ (Cloudflare R2).
- `npm run courses:publish` writes dist-courses/v1: catalog.json (with each file's SHA-256), catalog.json.sig (Ed25519) and immutable `<id>.r<rev>.json` files. The app trusts keys in src/lib/courseKeys.ts (src/lib/courseSource.ts, courseSign.ts), caches the last good catalog for offline use.
- Builds without VITE_COURSES_URL bundle courses as before; with it, no course ships in the build (web build 2.4 MB instead of 16 MB).
- Setup steps (signing key, R2, Pages, token, GitHub secrets/variables) are in docs/HOSTING.md; the "Publish website and courses" workflow stays idle until the COURSES_URL variable is set. `npm run dev:remote` tests the download path locally with a dev key.
- Roadmap doc: claude.ai artifact "Erudior: Free Homeschool Roadmap" (with a State rules tab for all 50 states + DC).

## Layout and accessibility (v0.13.0)

- Pages span 95% of the window (2.5% each side, at least 12px): `--page-width` in styles.css. No fixed-pixel content widths; inline `maxWidth` is only used for small form fields.
- Display menu (top bar): theme, reading width (Full, or Comfortable = 80 characters, for WCAG 1.4.8) and text size (100/115/130%; all font sizes are rem). Stored in localStorage.
- Target: WCAG 2.2 AA, plus AAA where practical: text colors meet 7:1 in light and dark (tokens --ink-2/3, --accent, --ok, --bad, --flag, --study), form-control borders 3:1 (--field), 3px focus outline, skip link, live-region toasts, 28px glossary jump targets, lang="de" on target-language italics and blockquotes in language lessons, no nested interactive controls (catalog cards use a stretched title button), every screen has an h1, no horizontal scrolling at 320px.
- `node scripts/a11y-audit.mjs [light|dark] [width]` runs axe-core over the main screens and reports any overflow; it was clean in light and dark at 1280px and at 320px when v0.13.0 shipped. Automated checks can't judge everything (e.g. screen-reader flow, meaningful alt text); test with NVDA/VoiceOver before claiming full conformance.

## Language courses

- One course per proficiency level (German A1, A2, …), sources in `content/languages/<folder>/`, built by `content/math/build.py` (it covers both areas) to `samples/languages/`. Guide: `content/languages/AUTHORING.md`; `content/languages/check-module.sh <course> mN` builds one module alone.
- Course JSON adds `language` (code, name, tts voice, character keys, ime, level, vocabTarget), `vocab` (term, meanings, pos, plural, example…; nouns carry der/die/das) and `readingList`.
- Vocabulary replaces notecards for language courses (other courses keep notecards). Each word has two typed cards (word → English, English → word). Stages Novice → Beginner → Advanced → Expert, 5 right in a row each; a miss resets the count within the stage; after Expert the card is retired. One counted answer per card per day; misses come back later in the session uncounted; extra practice never changes state. Words unlock when their lesson is complete. Progress key `vocab["courseId/itemId/dir"]`.
- Checking: English meanings are lenient (any listed meaning, ignores to/a/the and parentheses, one or two typos on longer words). German recall is exact except capitalization (accepted with a note); a missing article or ae/oe/ue/ss for umlauts asks again without penalty; a wrong article is wrong.
- Levels build on each other (v0.11.0): `requires:` in course.yaml locks a course in the catalog until every lesson of the required course is complete or its full practice exam is passed. The builder copies the required course's words into the later one (tagged `from`) and rejects new words that repeat them. Progress keys are per language (`de:word/dir`), so levels carry over; old per-course keys migrate at startup. Carried words whose lessons are done join at once; others (exam skippers) join 20 a day.
- German A2 (v0.11.0): 24 lessons, 292 questions, 667 new words + 717 from A1 = 1,384, 14 readings; reviewed module by module against DWDS/Duden and the Goethe A2 rules.
- German B1 (v0.12.0): 30 lessons, 367 questions, 1,020 new words + 1,384 from A1/A2 = 2,404, 14 readings; locked until A2 is done; reviewed module by module. Review sessions are capped at 100 cards (in-progress cards first). `content/languages/prior-words.py <folder>` writes PRIOR-WORDS.tsv for writers of the next level.
- Character buttons insert at the cursor; 🔊 uses the device's voices and hides when none exists for the language.
- German A1 (v0.10.0): 24 lessons, 300 questions, 717 words, 11 readings; written per module, then independently reviewed against DWDS/Duden and the Goethe A1 exam rules. Notes in `content/languages/german-a1/PROGRESS.md` and `RESEARCH.md`. 

## Code map

| Path | Role |
|---|---|
| `src-tauri/src/lib.rs` | Rust commands described in Storage below, plus `install_kind` |
| `src/App.tsx` | View router, the app API passed to pages, startup seeding, resume, course-update and app-update banners, top-bar search |
| `src/lib/types.ts` | All data types: Bank, Question, Course, Lesson, Deck, Card, Drill, Progress, etc. |
| `src/lib/validate.ts` | Bank parsing and normalizing, warnings, serializing |
| `src/lib/questions.ts`, `src/components/QuestionBody.tsx`, `QuestionKindEditor.tsx` | Question kinds: grading, answer UI, editor |
| `src/lib/diagram.ts`, `mermaidRender.ts` | Mermaid diagrams in Markdown |
| `src/lib/course.ts` | Course parsing and normalizing. Banks inside a course get the runtime id `${courseId}__${localId}`. |
| `src/lib/storage.ts` | Tauri invoke calls, with a localStorage fallback when the UI runs in a plain browser; backup and restore; the session file |
| `src/lib/session.ts` | Drawing exam questions, timed blocks, practice pools, scoring, `finishSession`, `attemptPassed`, saving and restoring a run, `defaultExamOptions` |
| `src/lib/srs.ts` | Spaced repetition scheduling, queues, `missedDeck` and `studyDecks` |
| `src/lib/review.ts` | Spaced reviews for practice questions (streak, due, learned) and `Confidence` |
| `src/lib/examples.ts` | Worked-example lesson blocks (parse, check, render, reveal) |
| `src/lib/manip.ts`, `src/components/Manipulative.tsx`, `ManipEditor.tsx` | Math manipulatives: specs, state, moves, checking, words, SVG; interactive controls; editor fields |

| `src/lib/work.ts`; `src/pages/WorkView.tsx`, `WorkTab.tsx`, `StudentWork.tsx`; `src/components/WorkParts.tsx` | Student work: writing with rubrics, labs, activity logs (format, status, reviews → grades, hand-in merge); student screens; Assignments tab + log; Parent/Teacher review tab; shared rubric/photo/portfolio parts |

| `src/lib/lessonBlocks.ts`, `blockUtil.ts` | Map/timeline/sim lesson blocks: placeholders and static HTML; shared field reader |
| `src/lib/mapSpec.ts`, `mapNames.ts`, `mapGeo.ts`; `src/components/GeoMap.tsx` | Maps: block syntax, place names/aliases, geometry (d3-geo, lazy base maps), interactive map + map questions |
| `src/lib/timeline.ts`; `src/components/TimelineStrip.tsx` | Timelines: dates (BCE…), block, horizontal layout; strip for timeline questions |
| `src/lib/sims.ts`, `simModels.ts`; `src/components/SimView.tsx`, `LessonWidgets.tsx` | Simulations: kinds/settings, physics models, screen; lazy mounting of maps and sims in lessons |

| `src/lib/code.ts`, `codeJs.ts`, `codeRun.ts`, `code.jsworker.ts`, `code.pyworker.ts`, `codeEditor.ts`, `codeBlocks.ts`, `codeDrafts.ts`; `src/components/CodeExercise.tsx`, `CodeEditor.tsx`; `tests/code-node.mts` | Code exercises: format/judging/stamp/```code blocks + Python harness, JS harness, workers and timeouts, CodeMirror editor, lesson playgrounds, drafts; exercise UI; Node runner for the checker |
| `src/lib/mastery.ts` | Adaptive engine: topic mastery, smart practice order, in-session swaps, focus areas after an exam |
| `src/lib/planner.ts` | Activity log, streak, course numbers, readiness, `planToday` |
| `src/lib/drills.ts`, `src/lib/expr.ts` | The drill engine |
| `src/lib/updates.ts` | The updater wrapper (`UPDATES_ENABLED`) |
| `src/lib/vocab.ts` | Language vocabulary reviews: unlocking, due cards, stage ladder (`applyAnswer`), typed-answer checking (`checkMeaning`, `checkRecall`) |
| `src/lib/speech.ts`, `src/lib/ime.ts` | Device text-to-speech and the app-wide read-aloud queue (`speaker`); input-converter registry for non-Roman scripts (empty until Japanese/Chinese) |
| `src/lib/readAloud.ts`, `src/components/ReadAloud.tsx` | Read-aloud: math to words, page text to words, audio library, lesson read units; SayButton, ReadAloudBar, PhonicsPrompt |
| `src/lib/phonics.ts`, `src/lib/handwriting.ts` | Phonics lesson blocks (sounds, blend, trace) and tracing pads; letter stroke data and the tracing check |

| `src/lib/speech.ts`, `src/lib/ime.ts` | Device text-to-speech; input-converter registry for non-Roman scripts (empty until Japanese/Chinese) |
| `src/lib/reader.ts`, `src/pages/Reader.tsx` | Built-in reader: course `texts`, footnotes, line-numbered verse, place and reading time, checks; the reader screen |
| `src/lib/audio.ts`, `src/lib/dialogue.ts`, `src/lib/recorder.ts` | Listening and speaking: clips with a voice fallback; ```dialogue / ```speak lesson blocks; microphone recording |
| `src/pages/VocabRunner.tsx`, `src/pages/VocabTabs.tsx` | Vocabulary review/practice screen; Vocabulary and Reading list tabs |
| `worker/src/live.ts`; `src/lib/live.ts`; `src/pages/LiveHost.tsx`, `LivePlay.tsx` | Live room: Durable Object, client socket, host tab, join/play screen |
| `src/lib/classroom.ts`; `src/pages/TeacherTabs.tsx`; `src/components/ClassViews.tsx` | Classroom mode: class file / hand-in / merge; teacher tabs; Library class sections |
| `worker/`; `src/lib/communityFormat.ts`, `community.ts`; `src/pages/CreateHome.tsx`, `CommunityEditor.tsx`, `ReviewQueue.tsx`; `src/components/CommunityCatalog.tsx` | Community courses: API, format/converter, client, editor, review, Library section |
| `src/lib/grades.ts`, `reports.ts`, `portfolio.ts`; `src/pages/ParentRecords.tsx`; `src/components/ReportDocs.tsx` | Homeschool records: grades/GPA, report data, photos; Grades and Reports tabs; printable documents |
| `src/lib/family.ts`, `records.ts`, `states.ts`, `timer.ts`, `backup.ts` | Homeschool: family/students/parent lock, records + attendance + reminders, state rules, active study timer, encrypted backup |
| `src/pages/FamilySetup.tsx`, `WhoPage.tsx`, `ParentGate.tsx`, `ParentArea.tsx` | Homeschool screens |
| `src/pages/*` | Library, CourseHome (all the tabs), LessonView, Runner (exams and practice), Results, BankHome, Editor (banks), CourseEditor, DeckEditor, CardsRunner, DrillRunner, RefView, ProgressPage, SearchPage |
| `content/` | Course sources and `build_course.py`, described in the next section |

## Content pipeline (Colorado course)

`python3 content/build_course.py` turns these sources into `samples/colorado-broker-course.json`:

- `content/parts/n1–n4.json` and `content/parts/s1–s4.json`: lessons, questions, cards and glossary
- `content/refs/*.md`: the reference sheets
- `content/drills.json`: the drill templates

**Counts:** 8 modules and 48 lessons, each with a 10-question end-of-lesson quiz (`content/lesson-quizzes.json` plus quiz-fill parts `f1`–`f4`). The bank has 458 questions: 219 national and 239 state. 590 cards, 448 glossary terms, 25 drills. App v0.4.0.

| Module | Topic |
|---|---|
| n1 | Property |
| n2 | Money and math |
| n3 | Contracts and disclosures |
| n4 | Agency, fair housing and management |
| s1 | Colorado license law |
| s2 | Colorado relationships and trust accounts |
| s3 | Colorado contracts and forms |
| s4 | Colorado closings and special topics |

There are also 453 cards in 8 decks, 365 glossary terms, 7 reference sheets and 22 drills.

**Exam config mirrors PSI:**
- 154 questions per exam: 80 national and 74 state.
- National portion: 120 minutes, 75% to pass (60 of 80).
- State portion: 110 minutes, 71.6% to pass (53 of 74).
- **Gap lessons (2026-10-17, v0.9.1):** 39 new lessons across all 15 courses closing the common coverage gaps found by the source check, plus questions/drills for the short sections it added; each course's additions independently reviewed (see PROGRESS.md "Gap lessons"). Math/science totals now 568 lessons, 6605 questions, 1404 drills. Engine: no negative zero in formatted numbers; thousands separators inside $…$ render tight; tiny answers (|x| < 1e-3) without explicit tolerance compare relatively.
- **Source verification (2026-10-17):** all 15 math/science courses checked against .edu and university-run open textbooks (OpenStax, LibreTexts, Paul's Notes, MIT OCW, Penn State STAT), College Board CEDs and NIST CODATA 2022: facts/formulas, topic coverage, answer-key spot checks. No answer keys were wrong; ~120 fixes (missing hypotheses, definitions, constants, conventions stated) and short coverage sections. Each course has `VERIFY.md` (sources, fixes, conventions, remaining gaps). AP Statistics follows the 2019 framework; topics dropped by the 2026–27 framework carry "AP exam scope" notes. New short sections mostly have no questions/drills yet.
- **Course catalog (v0.9.0):** bundled courses are no longer installed on first run. `samples/catalog.json` (written by `content/math/build.py` `write_manifest()`, also called from `content/build_course.py`; metadata from course.yaml `order/subject/level/type` and `content/catalog-extra.json` for the Colorado course) lists every shipped course with counts. Library: "In progress" = courses added/started (stored); "Course catalog" below with search plus Subject/Level/Type chip filters (remembered per browser). Start course loads just that course's chunk (`src/lib/catalog.ts`, Vite import.meta.glob) and stores it. Removing a catalog course from a course page keeps its progress. One-time migration (`progress.catalogV1`): installed catalog courses with no activity are removed. New courses for other subjects: add a catalog entry (subject/level/type) and they get filters automatically.
- **Web/browser storage (v0.8.1):** outside Tauri, courses, banks, progress and the session live in IndexedDB (`src/lib/webstore.ts`), not localStorage (5 MB quota overflowed with 16 bundled courses: QuotaExceededError). Old localStorage data is moved over on first open.
- **App v0.8.0: bundled math and science courses (all released).** Sources in `content/math/<course>/` (see `content/math/AUTHORING.md`), built by `python3 content/math/build.py [course]`. Only courses with `released: true` in course.yaml build into `samples/math/` and ship (listed in `samples/catalog.json` by `order`); drafts build into `samples/math-drafts/` (git-ignored). Jon asked for each course to be finished one at a time, in the order Pre-algebra, Algebra 1, Algebra 2 (College Algebra skipped: Precalculus covers it), Geometry, Trigonometry, Precalculus, Calculus, Multivariable, Diff Eq, Linear Algebra, Statistics (split into AP Statistics and a calculus-based Probability & Statistics course, Jon's choice), Physics (split into algebra-based Physics, University Physics I and II). Each course gets an independent review (every question re-solved, drills generated and recomputed) recorded in its PROGRESS.md before release. Released: Pre-algebra (36 lessons, 400 questions, 87 drills), Algebra 1 (32 lessons, 379 questions, 80 drills), Algebra 2 (26 lessons, 298 questions, 71 drills; ends with intro probability/normal distribution and unit circle/trig graphs). Geometry (38 lessons, 425 questions, 93 drills), Trigonometry (38 lessons, 430 questions, 88 drills), Precalculus (40 lessons, 481 questions, 95 drills), Calculus (44 lessons, 480 questions, 90 drills), Multivariable Calculus (37 lessons, 425 questions, 72 drills), Differential Equations (38 lessons, 423 questions, 78 drills), Linear Algebra (38 lessons, 447 questions, 78 drills), AP Statistics (38 lessons, 410 questions, 79 drills), Probability and Statistics (34 lessons, 422 questions, 96 drills), Physics, algebra-based (46 lessons, 517 questions, 133 drills), University Physics I (28 lessons, 294 questions, 80 drills), University Physics II (18 lessons, 187 questions, 53 drills). All 15 planned courses are released. Typing exactly the shown (rounded) answer is always accepted (`shownValue` in src/lib/answers.ts). Known engine limit: factoring drills also accept the expanded form (expression answers are checked by value, not form).
- **App v0.7.0: math engine.** Drills support trig/logs/constants/logic, drill functions (`funcs`) with numerical `deriv`/`integ`/`solve`/`limit`/`extremum`/`sum`, `where` re-roll rules, multi-part `answers` (number, exact fraction, expression checked by sampling, units, sig figs, sci), typed math input with a KaTeX preview, KaTeX math everywhere (`src/lib/math.ts`; inline `$` uses Pandoc rules so prices stay text, verified 0 false hits on the real estate course), and SVG graphs/diagrams (`src/lib/figure.ts`) in drills (`figure`) and lessons (```plot/```shape blocks). `samples/math-sampler-course.json` (built by `content/math-sampler/build.py`, not bundled) demos it. `npm test` runs `tests/` and CI runs it before building. Not done yet: answering by clicking on a graph.
- **App v0.6.2, course `revision` 13.**
  - Lesson page: lesson text, an End-of-lesson quiz panel (launches the quiz as its own screen; Jon tried an inline quiz in v0.6.0 and asked to revert it), then an orange Study tools box with the topic notecards plus the lesson's math drills and quick-reference sheets (`content/lesson-links.json`).
  - Lessons tab: a quiz chip per lesson (size, best score, passed) that starts the quiz; a "Module N quiz" row per module that unlocks when all its lessons are complete. Quiz recording lives in `src/lib/quiz.ts`.
  - Quizzes come from coverage maps in `content/quizzes/*.json`: lesson quizzes sized to each lesson's teaching points (9–29), module quizzes 36–51, 70% to pass. Module completion is `progress.modulesDone`.
  - 809 questions (414 national, 395 state). Glossary 937 entries; bolded lesson terms link to it; abbreviations come from `content/abbreviations.json`.

**How it was made:**
- Eight writer agents worked from `content/SPEC.md`, and independent fact-checkers then reviewed them using `content/REVIEW.md`.
- Colorado facts were checked against C.R.S. and Commission rules (4 CCR 725-1 on law.cornell.edu), dre.colorado.gov, and the 2026 Commission-approved forms.
- Choices were rebalanced so the correct answer is rarely the longest one. Before the rebalance, the longest choice was correct about 65% of the time on the state questions.

**Still open on content:**
- **Van Ed pass partly done (2026-10-12).** Gap-fill at the outline level is done: Claude read the course outlines of the six Van Ed content courses (Law & Practice, Contracts & Regulations, Closings, Legal Issues, Record Keeping & Trust Accounts, Practical Applications) and added parts `g1`–`g5` (10 lessons, 100 questions, 3 drills), each written and then independently fact-checked per SPEC/REVIEW. Jon dropped the 250 cap. **Text comparison started 2026-10-12, stalled:** Van Ed's player is strictly sequential and every subsection ends in a Knowledge Check that gates Next and the outline. Claude read Law & Practice up to the first check (Lesson 1, Nature & Description). Claude's permission system blocks it from submitting quiz answers on Jon's account, so Jon must take each check (and every graded Lesson Assessment) himself before Claude can read further. One conflict found so far: Van Ed keys method of attachment as the most important fixture test; the course keeps intention (the legal view) and now notes Van Ed's framing. The Van Ed free trial expires Fri Oct 16, 2026. The Orientation course needs Jon to tick the name/ID acknowledgment himself.
- **Colorado half audited against the 2026 CREM (2026-10-13).** Van Ed's Colorado courses are mostly assigned CREM reading, so the state parts (s1–s4, g3–g5, f3, f4) and refs 03–05 were checked against CREM Ch 1–5, current rules on LII and statute text. Logs: `content/research/audit-*.md`. Biggest fix: security-deposit return is 30 days (≤60 by lease) since HB25-1249 (Jan 1, 2026). National half (n1–n4, g1, g2, f1, f2, drills, refs 01/02/06/07) also audited 2026-10-13 against federal sources and the PSI bulletin (2598, updated 10/1/2023; exam numbers match). Logs: `content/research/audit-national-*.md`. **Follow-ups not yet done:** rules effective 01/30/2026 (new "Client" definition, Rule 6.27 informed consent before disclosing confidential info, expanded 6.17); Annual Commission Update due by June 30 each year starting 2027; CP-29 and CP-31 repealed; SB26-054 lifts the post-closing occupancy deposit cap from Jan 1, 2027. CREM PDFs are WebFetch-only and truncate at ~116K chars per chapter; read later rules on LII.
- **New forms in 2027.** Commission forms revised for mandatory use on January 1, 2027 were published August 4, 2026. The contracts lesson flags them. Re-check against the new forms once they're in use.
- **Weakly sourced facts, flagged by reviewers:**
  - Net listings: the only source is the 2007 Real Estate Manual.
  - The 2024 for-cause eviction law (HB24-1098): details come from secondary sources.
  - The well-form timing in the contract versus the statute.
  - Who customarily pays the documentary fee: this is not asserted anywhere.

## Van Ed refinement brief

This answers the questions a new chat would ask before starting the Van Ed pass. Jon confirmed these on 2026-10-12.

**1. What exists and where it is**
- **The material** is the "Colorado Real Estate Broker" course: sources in Aziliz/erudior-courses, built file `samples/colorado-broker-course.json` (synced into the app repo).
- **Edit the sources, not the built file.** The sources are in `content/` (`content/parts/n1–n4.json` national, `content/parts/s1–s4.json` Colorado, `content/refs/*.md`, `content/drills.json`). Rebuild with `python3 content/build_course.py`.
- **Earlier research** checked every Colorado fact against primary sources: C.R.S. Title 12 Article 10 and others, Commission rules 4 CCR 725-1, the dre.colorado.gov pages and 2026 Commission forms, and the PSI candidate bulletin.
  - The bulletin gives the exam structure: national 80 questions / 120 min / 60 to pass; state 74 / 110 / 53 to pass. It also gives the outline weights the bank follows.
  - Notes with URLs are in `content/research/` and `claude/research-notes.md`.
  - Fact-check change logs are summarized under "Content pipeline" above.
- **Van Ed itself:** Jon's course provider for the 168-hour Colorado pre-license program (vaned.com). The course needs Jon's login. He signs in himself in a browser that Claude controls: the desktop app's built-in browser or Claude in Chrome. That needs the chat linked to his computer. Never ask him to paste credentials into chat.

**2. What "refine" means: both**
- **Check:** compare existing lessons, questions, cards and glossary against the Van Ed lessons. Fix anything that conflicts, after checking which source is right against the statute, rule or current form. Adjust terminology and emphasis to match what Van Ed teaches.
- **Fill gaps:** add new lessons, questions and cards for topics Van Ed covers that the course doesn't.

**3. Scope: all modules**
- That means all 8 modules, national (n1–n4) and Colorado (s1–s4).

**4. Where it ends up and copyright**
- **The app repo is public; course sources are in the private Aziliz/erudior-courses.** The Colorado sources moved there (`content/parts`, `quizzes`, `refs`, `build_course.py`).
- **Write original material regardless.** Van Ed's lessons and quizzes are copyrighted, so use them to learn what to cover and how much weight to give it, then write original questions and explanations from the underlying concepts. Never copy or closely paraphrase their text or reuse their quiz questions.
- **Keep the existing standards** in `content/SPEC.md` and `content/REVIEW.md`:
  - verify Colorado facts against primary sources
  - one best answer per question
  - the correct answer must not be the longest choice in more than about 30% of questions
  - stable ids, because progress is keyed on them
  - every `[[link]]` must resolve to a glossary term
- **Bank size:** Jon dropped the 250 cap on 2026-10-12; the bank can grow. Timed exams still draw 80/74.
- **Ship changes as a new course revision.** Bump `"revision"` in `content/build_course.py` and write a `changelog`, so existing installs are offered the update in-app.

## Storage (per-user app data)

Data lives in `~/.local/share/com.erudior.app/` (Linux), `%APPDATA%\com.erudior.app\` (Windows) and the macOS equivalent; first start copies data from the old `com.aziliz.examiner` folder. The web app uses IndexedDB (`src/lib/webstore.ts`).
- `courses/<id>.json`, `banks/<id>.json`, `documents/<fileId>.json`
- `progress.json`, `session.json`; homeschool/classroom: `family.json` and per student `progress-<id>.json`, `session-<id>.json`, `records-<id>.json`, `portfolio-<id>.json`, plus newer per-learner stores (workspace, planning, academic records, classroom submissions) described in their docs.
- Internal format strings (`examiner-course`, `examiner-bank`, …) are unchanged on purpose so old files load.

## Releases

- Repo is **public** (Jon's choice for free Actions minutes). `.github/workflows/release.yml`: a `v*` tag builds and **publishes** Windows (.exe/.msi), macOS universal .dmg (+ app bundle for updates; ad-hoc signed, not notarized), Linux .deb/.rpm/AppImage, signed updater artifacts and `latest.json`.
- In-app auto-updates are **on** (`UPDATES_ENABLED = true`); the updater key's private half is the GitHub secret `TAURI_SIGNING_PRIVATE_KEY` (Jon keeps a copy). .deb/.rpm installs get a notice; others self-update.
- Homebrew: tap Aziliz/homebrew-erudior (`brew install --cask aziliz/erudior/erudior`); edit it on github.com (Claude sessions can't push there).
- Android preview: `Android APK (development)` workflow with `publish_preview` → release `android-preview` (see `docs/ANDROID_DOWNLOAD.md`).
- Website + signed courses publish from the "Publish website and courses" workflow (Cloudflare Pages + R2 courses.erudior.com).
- Bump versions in `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`.

## Building

```bash
npm install
npm run tauri dev
npx tauri build --bundles deb,rpm,appimage   # Linux
```

Fedora prerequisites: `webkit2gtk4.1-devel openssl-devel curl wget file libappindicator-gtk3-devel librsvg2-devel rpm-build` and the `c-development` group.

To test the UI without Tauri, run `npm run build && npx vite preview`; data then goes to localStorage. Playwright with Chromium works for headless walkthroughs.

## Version history

- **v0.25.0 (package version; next release):** everything in "Current state" since v0.24.0 that ships in the app.

- **Never above v1.0** (Jon): stay on 0.x until Erudior is ready to support homeschooling families and teachers. The website says it's an early version not to be used in place of homeschool or school yet (home page and Download page).

- **v0.24.0:** erudior.com public site (desktop app features with screenshots, download guide with checksums and FAQ), app.erudior.com starts on Courses, hidden /admin for review tags, calculator (basic/scientific/graphing), lesson colors, subject colors, sepia/dim/high-contrast themes, formula panels, in-app updates on (Windows, macOS, AppImage).
- **v0.23.0:** website home page (/), Courses (/courses), Community page with Create inside, Download page; five levels (Elementary School … Professional) and two types (Course, Exam prep); macOS universal .dmg and Homebrew tap; releases publish automatically.
- **v0.22.0:** question types (text, match, label, order), pictures in questions, Mermaid diagrams, honors lessons/modules; Biology revision 2.
- **v0.1.0:** the exam simulator: banks, timed and practice modes, editor, progress.
- **v0.2.0:** courses, lessons, notecards, drills, glossary, reference sheets, planner, per-section pass marks, and the bundled Colorado course.
- **v0.3.0:**
  - resume and split timers
  - the missed-questions deck
  - persistent flags and notes, and lesson links
  - search
  - backup and restore
  - course updates and app auto-update

## Possible next steps

- Honors for the other school courses (math, physics, statistics, languages as appropriate; not the professional Colorado course), same process as Biology round 2. Then new courses.
- Roadmap phases 1–4 are built; Biology is the first K-12 course. Next: more courses (Chemistry, English 9–12, histories, Government) and going live (docs/HOSTING.md). Ask Jon first.
- Jon's hosting setup (docs/HOSTING.md) now uses erudior.com.

- The Van Ed refinement pass.
- A CCNA course pack. The drill engine can't do subnetting yet: it may need bitwise operators or a custom drill type.
- Windows code signing to clear the SmartScreen warning.
