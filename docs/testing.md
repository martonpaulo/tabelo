# Testing

Canonical for what each automated test layer owns, how the suites are selected,
and the execution budgets that keep feedback useful. `AGENTS.md` remains
normative for required validation, test style, and repository process.

## Contents

- [Baseline](#baseline)
- [Execution budgets](#execution-budgets)
- [Suite ownership](#suite-ownership)
- [The axe regression net](#the-axe-regression-net)
- [Vitest projects](#vitest-projects)
- [Running browser specs locally](#running-browser-specs-locally)
- [CI selection](#ci-selection)

## Baseline

Measured on 2026-08-24 at `dd637ae`, before the configuration changes in
#282 and #302.

Local unit measurements used an Apple M1 with 8 GB RAM, macOS 26.5.2,
Node 24.18.0, pnpm 11.7.0, and no other Tabelo test process running:

| scope | files | tests | runner duration | wall time |
| --- | ---: | ---: | ---: | ---: |
| complete Vitest gate | 66 | 1,230 passed, 4 skipped | 5.32 s | 6.19 s |
| ordinary unit project | 63 | 1,186 passed, 4 skipped | 5.80 s | 6.63 s |
| property project | 3 | 44 passed | 4.83 s | 5.68 s |

The two focused project rows were measured concurrently after the split. They
prove the scopes and their individual cost, but their durations must not be
added to estimate the complete gate.

Recent GitHub-hosted runs put the complete Vitest gate at 13.99 to 14.97
seconds for the same 66 files. It is not a CI bottleneck. The browser suite is
the one that is. Its current counts, re-measured on 2026-11-15 at `a198606`
with `playwright test --list` over each selection (#566):

| selection | current count | shards at 250 per shard |
| --- | ---: | ---: |
| level 3 smoke | 3 | 1 |
| level 3 smoke and visual system | 27 | 1 |
| full suite | 838 in 80 files | 4 |

The job times below are dated history from 2026-08-24, when the full suite
held 412 to 419 tests. They were not re-measured with the current count:

| selection | count then | observed CI job time |
| --- | ---: | ---: |
| level 3 smoke | 1 | below the fixed runner setup cost |
| level 3 smoke and visual system | 22 | below the fixed runner setup cost |
| full suite, one shard | 412 to 419 | 6:24 to 8:12 |
| full suite, two shards | 206 per shard | 4:02 and 4:33 |

The hosted comparison uses the successful [single-shard pull request
run](https://github.com/martonpaulo/tabelo/actions/runs/32736124571) and the
[two-shard main run](https://github.com/martonpaulo/tabelo/actions/runs/32734145080).
The browser process started about 45 seconds after each shard job began, so the
figures include the fixed checkout, install, and browser-install cost.

## Execution budgets

The target is a browser shard job below five minutes, including its fixed setup
cost. `.github/workflows/validate.yml` owns one `TESTS_PER_SHARD` constant, currently
250. The Check job lists the selected Chromium tests, counts the JSON report,
and derives `ceil(test count / TESTS_PER_SHARD)`. The 838-test suite of
2026-11-15 produces four balanced shards of about 210 tests each, and a fifth
runner is not paid for until the suite exceeds 1,000 tests. The 2026-08-24
baseline of 419 tests produced two.

Playwright's `fullyParallel: true` is the balancing mechanism. It lets
Playwright distribute individual tests across shards, so a hand-maintained
domain-to-shard map would be less balanced and would drift whenever a spec
changes size.

Change the cap only after measuring comparable CI jobs. Include setup time in
the decision. A lower number is not an improvement when extra runners spend
more time installing than testing.

## Suite ownership

Use the narrowest seam that observes the behavior:

- Pure document rules, operations, parsing, serialization, validation,
  migrations, and deterministic state transitions belong in Vitest.
- Generated properties are for broad invariants with many meaningful input
  combinations, especially data preservation and codec round trips. They do
  not replace worked examples that explain a contract.
- A behavior that crosses the running interface belongs in Playwright. Do not
  duplicate pure logic there merely to increase the browser count.
- Benchmarks measure runtime and never assert a duration. They are instruments,
  not tests and not browser-triggering application changes.

Do not keep a weaker duplicate when a stronger seam already owns the contract.
In particular, do not assert literal copy, CSS class strings, generated IDs, or
thin re-exports in unit tests when a browser test observes the resulting
semantics or presentation. Combine assertions that share the same setup and
action, and keep one browser wiring example when a pure test exhaustively owns
the permutations.

The 2026-08-24 audit applied those rules without reducing generated coverage.
It removed 16 redundant Vitest cases and five duplicate Playwright scenarios.
The resulting gate has 64 Vitest files with 1,214 passing and four skipped
tests, plus 414 Chromium tests in 50 files. The 44 property tests are unchanged.

The detailed rules for stable seams, selectors, waits, synthetic data, and
required browser coverage stay in `AGENTS.md` rather than being copied here.

## The axe regression net

`apps/web/e2e/accessibility.spec.ts` runs `@axe-core/playwright` over seven
representative states: the first-visit surface, a focused grid, a focused source
editor, an open menu, an open dialog, a parse-error state, and the settings
dialog. The helper beside it, `apps/web/e2e/axe.ts`, owns the tag set and the
failure report.

What it is for: the ordinary WCAG violations nobody writes a bespoke test for.
Contrast, missing accessible names, invalid ARIA attribute combinations,
duplicate ids, orphaned labels. It is a net under the hand-written assertions,
never a replacement for them.

Three boundaries decide what a green run means:

- **The rule set is a standard, not an opinion.** `withTags` selects `wcag2a`,
  `wcag2aa`, `wcag21a`, and `wcag21aa`. The best-practice catalogue is not a
  gate. No blanket rule exclusion, subtree exclusion, or accepted-violation
  snapshot may be added; a genuine tool limitation isolates the exact rule and
  node and links reproducible evidence.
- **Seven states are a sample.** A state that is not in the list is unscanned,
  not proven clean. The source views other than Markdown share one editor owner
  and one set of capabilities, and the rendered preview has no editable or error
  state, so neither gets its own scan; their behavioural tests continue to own
  them.
- **Axe reaches roughly a third of real accessibility defects.** The keyboard,
  focus, live-region, and semantic tests stay load-bearing, in particular the
  Chromium-computed accessible descriptions in `disabled-reason.spec.ts`, which
  axe cannot see: an unassociated tooltip is valid markup and reaches no
  accessible description (#283).

All seven states pass. The scan was written red on purpose: four of them failed
`aria-required-children` on the grid, because the column index strip's
presentational row re-parented its buttons into the table. #327 fixed that by
moving the strip out of the table, and nothing here was suppressed to reach
green.

Measured on 2026-09-10 with one local worker on the machine described under
Baseline: seven Chromium tests, 0.77 s to 1.8 s each, 11.9 s wall including the
preview server. New `e2e/` paths already select the full browser suite and feed the
dynamic shard count, so CI needs no second job.

## Vitest projects

`pnpm test` remains the complete gate. Focused commands are:

```sh
pnpm test:unit
pnpm test:property
```

The `unit` project includes ordinary `*.test.ts` files and keeps Vitest's
five-second timeout. The `property` project includes exactly
`*.property.test.ts`, keeps `PROPERTY_RUNS = 100`, and has a finite 15-second
timeout. The separate budget covers the observed 7.747-second property under
host contention without weakening its generated cases or delaying every
ordinary unit failure.

One group in the `unit` project has its own 15-second budget: the draft size
limit cases in `sync/draft.test.ts`, which read every text format at the table
limit and one step past it. HTML, the slowest, measured 0.31 seconds alone and
0.88 seconds beside the whole unit suite with every processor busy, and once
passed five seconds on a loaded computer (#633). A test gets a budget of its
own only with such a measurement, never the whole project.

Property checks that are cheap enough to live in an ordinary test file stay in
the unit project. Move a file to the property project only when it represents a
broad invariant and measurements justify the larger budget.

## Running browser specs locally

`AGENTS.md` lists the browser commands and when a change needs them. This
section is the procedure for a focused run.

Do not run the Playwright suite locally as a gate. Push to `main`, let CI run the browser suite,
then read its result. A focused run while iterating, as below, is not a gate.

Pass a focused spec path or Playwright option directly after the root script.
Never add a standalone `--` after `pnpm test:e2e`: it ends option parsing and
can turn a focused command into the configured project matrix. Before a new
focused selection, list its resolved scope and confirm the files, projects,
and test count match the intent:

```sh
pnpm test:e2e e2e/import.spec.ts --list
```

Then run the focused spec, or one named behavior explicitly:

```sh
TABELO_E2E_WORKERS=1 pnpm test:e2e e2e/import.spec.ts
pnpm test:e2e e2e/import.spec.ts -g "<title>"
```

A machine that cannot run `pnpm test:e2e:install` uses a Chromium it already
has through `TABELO_E2E_CHROMIUM`. A Claude Code cloud session is one: its
network blocks `cdn.playwright.dev`, and its image ships a Chromium at
`/opt/pw-browsers/chromium` (verified with Playwright 1.65 on 2026-11-15):

```sh
TABELO_E2E_CHROMIUM=/opt/pw-browsers/chromium pnpm test:e2e e2e/import.spec.ts
```

A failed spec already carries the page's accessibility tree: Playwright 1.65
attaches `error-context` (`error-context.md` beside the screenshot under
`test-results/`, and an attachment in the HTML report CI merges), which holds
the error and the page's `ariaSnapshot()` as YAML. Read it first when a locator
finds nothing: it shows the roles and names the page really had, without
opening the trace. A passing spec gets none. Setting
`PLAYWRIGHT_NO_COPY_PROMPT` turns it off, so neither the configuration nor CI
sets it, and no fixture of our own repeats it (verified on 2026-11-28, #599).

If execution announces a materially larger test count than the intent,
interrupt it immediately and correct the command. Do not let a focused run
silently become a full gate.

Several worktrees share one machine. Set `TABELO_E2E_WORKERS=1` when another
checkout is running its own suite. Before a full browser gate, check whether
another worktree is already running Playwright; wait or keep one worker rather
than creating resource contention and unrelated timeout failures.

## CI selection

`scripts/classify-changes.sh` owns these rules for every event. CI uses it to
select browser coverage and Deploy uses it to decide whether the built site can
differ, so the two cannot disagree about a path.

Selection is risk-based. It is not a source-domain shortcut, and the
highest-risk changed path decides:

- Documentation and agent guidance need no browser run.
- Tests, fixtures, Vitest configuration, unit-test tooling, and non-shipping
  benchmark files stay within the Check job and need no browser run.
- Browser specs and their helpers run the full Chromium suite.
- Product identity and interface copy use the smoke selection. The global
  stylesheet adds the visual-system selection.
- All other application changes and unknown paths run the full suite.
- Workflow, pipeline script, and Playwright configuration changes run that
  same full suite. The dynamic cap determines their shard count like every
  other browser run.

Renames classify both the old and the new path, so moving a file cannot reduce
coverage, and mixed changes always use the highest applicable level.

Which files are classified depends on the event. A pull request is classified
by its own files. A push to `main` is classified by every file changed since
the last commit on `main` whose Validate run passed (only a pull request
cancels a superseded run, so that base always exists), so a push that cancelled
an unfinished run inherits that run's changes. A manual run, or a history the
compare API cannot answer, selects everything. The Check job counts the
selected tests and derives the shard matrix from the cap above, so every event
uses one mechanism.

On a push to `main`, CI and Pages deployment are skipped entirely when every
changed path matches the non-build path list owned by their workflows. **A pull
request has no such filter**, and deliberately so: `Check` is a required status
check, and GitHub does not report a path-filtered trigger as skipped. It leaves
the check expected and waiting, which would make a documentation-only pull
request unmergeable forever. Cost is controlled inside the job instead, so the
Check job always runs on a pull request.

Deploy publishes only when the built site can differ from the live one. It
compares the commit of the last successful Pages deployment with the new head
through the same script, so a change that touches only tests, specs, tooling,
or documentation builds nothing and deploys nothing, and a deploy that was
skipped or lost is carried by the next one that publishes. A Deploy triggered
by Validate also skips when `main` has already moved on to a commit that changes
the site, because Pages records the deployment against `main`'s head rather
than the commit it built; that newer commit's own Deploy publishes instead
(#463). A manual Deploy run always publishes.

A source-directory-to-spec map was rejected. Tabelo's format, state, and UI
boundaries converge in synchronization, import, clipboard, persistence, and
workspace flows, so a directory name is not evidence that unrelated browser
specs are safe to skip. Unmapped application work therefore continues to run
the full suite.

When the complete suite grows, improve its balance through the measured cap or
remove duplicate tests at their real seam. Do not create a manual domain shard
list to hide growth.
