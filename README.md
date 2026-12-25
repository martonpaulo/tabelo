<!-- header:start: written by readme_header.py from product.json; never edit by hand -->

<div align="center">

<img src="apps/web/public/social-card.jpg" width="100%" alt="Tabelo: edit one table in every view. The JSON, Markdown and Table panes of one table of cities, with the same cell, Lisbon, lit in all three.">

# Tabelo

Edit one table visually or as Markdown, CSV or JSON, always in sync and entirely in your browser: no account, no server, no upload.

<a href="https://table.martonpaulo.com/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/header/open-in-your-browser-dark.svg"><img src="docs/readme/header/open-in-your-browser-light.svg" height="66" align="middle" alt="Open in your Browser"></picture></a>

<a href="https://github.com/martonpaulo/tabelo#readme"><img src="https://img.shields.io/badge/works%20with-Chromium-1e3c68?style=flat&amp;labelColor=30363d" height="20" alt="works with Chromium"></a>

<a href="https://github.com/martonpaulo/tabelo/actions/workflows/validate.yml"><img src="https://img.shields.io/github/actions/workflow/status/martonpaulo/tabelo/validate.yml?branch=main&amp;style=flat&amp;labelColor=30363d&amp;label=validate" height="20" alt="validate"></a>
<a href="https://github.com/martonpaulo/tabelo/actions/workflows/deploy.yml"><img src="https://img.shields.io/github/actions/workflow/status/martonpaulo/tabelo/deploy.yml?branch=main&amp;style=flat&amp;labelColor=30363d&amp;label=deploy" height="20" alt="deploy"></a>

</div>

<!-- header:end -->

Tabelo is a table editor for the moments when a spreadsheet is **too much**, but hand-editing pipes
and commas is no fun either. Change a cell in the visual table and the Markdown updates. Fix the CSV
and the table updates. Open up to **four views at once** and they all stay in sync. Everything runs
in your browser: **no account, no server, no upload**.

**Tabelo** is the word for table in the [language Esperanto](https://www.youtube.com/watch?v=whGSkjXTPjU).
It exists because moving a table between a wiki, a ticket, a spreadsheet and a code review usually
means retyping it, and every retype is a chance to lose a line break, an alignment marker or a
leading zero. Here **one canonical document** backs every format, so a round trip through CSV or
Jira and back leaves the table exactly as it was.

---

<br />

## 🌱 Quick Start

Requires [Node.js](https://nodejs.org) 24+ and [pnpm](https://pnpm.io) 11+.

```bash
pnpm install
pnpm dev
```

Then open the URL it prints. Only CI pins the canonical port,
[http://localhost:3001](http://localhost:3001); every local checkout gets its own port derived from
its path, so several checkouts can run side by side without serving each other's build.

<br />

## External agent

An optional local MCP connection lets an agent edit the open table while you
keep working. See [setup and command conventions](docs/agent-integration.md).
No hosted backend or store registration is needed; the editor works without it.

## 🛠 Commands

| Command                 | What it does                                   |
| :---------------------- | :--------------------------------------------- |
| `pnpm validate`         | The full gate before a commit                  |
| `pnpm dev`              | Dev server                                     |
| `pnpm build`            | Production build                               |
| `pnpm test`             | Unit and property tests                        |
| `pnpm test:watch`       | Unit tests, re-running on change               |
| `pnpm test:unit`        | Unit tests only                                |
| `pnpm test:property`    | Property tests only                            |
| `pnpm bench`            | Benchmarks                                     |
| `pnpm test:e2e:install` | Install Chromium for browser tests             |
| `pnpm test:e2e`         | Browser tests in Chromium                      |
| `pnpm test:e2e:failed`  | Only the tests that failed last time           |
| `pnpm test:e2e:changed` | Only the specs affected by uncommitted changes |
| `pnpm test:e2e:ui`      | Playwright's watch and time-travel interface   |
| `pnpm test:e2e:serve`   | Build once and keep the preview server warm    |
| `pnpm check-types`      | TypeScript                                     |
| `pnpm lint`             | Biome check                                    |
| `pnpm check`            | Biome check, writing fixes                     |
| `pnpm check:dead-code`  | Knip, for unused files, exports and dependencies |

`pnpm test:e2e` builds and serves the app itself. `test:e2e:serve` is worth starting first when a fix
needs several `test:e2e:failed` rounds: the suite reuses that server and skips its boot. Each round
rebuilds first when a product file changed since the last build, and skips the build when only the
browser specs changed, so the warm server never tests an old build.

Property tests run 100 generated cases per invariant. A failure reports its `seed`, `path`, and
minimal counterexample. Replay it by temporarily passing the reported `{ seed, path }` beside
`numRuns` in that `test.prop` call, then run the focused spec. Keep the property after the fix. Add
the shrunk example as an ordinary regression test only when it communicates a distinct contract more
clearly than the property itself.

Chromium is the only browser the suite runs, locally and in CI, because it is the only browser Tabelo
supports. There is no second project to opt into and no cross-browser command to remember before
opening a pull request.

> [!TIP]
> Before you commit: `pnpm validate`, that is `pnpm check`, `pnpm check:dead-code`,
> `pnpm check-types` and `pnpm test`. The browser suite is not a local gate: CI runs it, and
> [running browser specs locally](docs/testing.md#running-browser-specs-locally) is the one rule
> for a focused run while iterating.

<br />

## 🔐 Secrets and variables

There is no application secret to configure: Tabelo has no backend, no API key and no account. Both
workflows use only the `GITHUB_TOKEN` that GitHub Actions provides on its own.

| Variable               | Where           | What it does                                                     |
| :--------------------- | :-------------- | :--------------------------------------------------------------- |
| `BASE_PATH`            | Build           | Public base path of the built site. Defaults to `/`; the deploy workflow sets it explicitly |
| `SITE_ORIGIN`          | Build           | Absolute origin used in the page metadata and social card tags    |
| `BUILD_SHA`            | Build           | Commit stamped into the page as `<meta name="build">`, which the deploy workflow reads back from the live site |
| `TABELO_DEV_PORT`      | Local dev       | Overrides the path-derived dev server port                        |
| `TABELO_PREVIEW_PORT`  | Local dev       | Overrides the path-derived preview server port                    |
| `TABELO_PWA_DEV`       | Local dev       | Enables the service worker in dev, for working on the worker itself |
| `TABELO_E2E_WORKERS`   | Browser tests   | Playwright worker count for a local run; `1` while another checkout runs its suite |
| `TABELO_E2E_CHROMIUM`  | Browser tests   | Path to a Chromium already on the machine, for one that cannot run `pnpm test:e2e:install` |
| `CI`                   | CI              | Set by GitHub Actions; pins the canonical ports and the Playwright retry policy |

---

<br />

## Here is the whole idea

These are not separate files. They are the same table:

**Grid**

| Name   |   Role    | Active |
| :----- | :-------: | -----: |
| Ingrid | Designer  |    Yes |
| Paulo  | Developer |     No |

**Markdown**: alignment and all

```markdown
| Name   |   Role    | Active |
| :----- | :-------: | -----: |
| Ingrid | Designer  |    Yes |
| Paulo  | Developer |     No |
```

**CSV**

```csv
Name,Role,Active
Ingrid,Designer,Yes
Paulo,Developer,No
```

**Jira**

```jira
||Name||Role||Active||
|Ingrid|Designer|Yes|
|Paulo|Developer|No|
```

**JSON**

```json
[
  {"Name": "Ingrid", "Role": "Designer", "Active": "Yes"},
  {"Name": "Paulo", "Role": "Developer", "Active": "No"}
]
```

**Records**: each row as a titled block of bullets

```text
Name: Ingrid
- Role: Designer
- Active: Yes

Name: Paulo
- Role: Developer
- Active: No
```

Go through CSV or Jira and back and those `:---:` alignment markers are still
there. Those formats cannot express alignment, so Tabelo quietly remembers it.

<br />

## What it does

- **Arrange the workspace.** One to four panes, with each view available only
  once. Open the floating Tabelo button for files, layouts, undo, redo, and the
  GitHub link.
- **Nine views.** Visual grid, Markdown, CSV, TSV, HTML source, Jira table
  syntax, JSON, Records, and a rendered preview. Every one stays in sync with
  the others.
- **Edit visually.** Cells, headers, rows, columns. Insert above, below, left,
  right. Delete, duplicate, reorder, resize, select ranges, clear. Right-click
  anything for the actions that apply to it.
- **Edit the source.** Markdown, CSV, TSV, HTML, Jira, JSON, and Records all
  have syntax highlighting. Errors get a red underline, warnings a yellow one;
  hover either to see the explanation.
- **Never lose a cell.** A value with a line break in it survives
  CSV → Markdown → CSV byte-exact. Markdown can't hold a raw newline, so Tabelo
  escapes it and unescapes it back. Same for pipes.
- **Type freely.** While your Markdown is half-written and invalid, the grid
  keeps showing your last working table instead of collapsing. The underline
  tells you what needs fixing.
- **Paste anything.** Spreadsheets, web tables, Markdown, CSV, TSV, Jira, JSON
  syntax, a plain column of text. Tabelo works out which it is.
- **Download anything.** Markdown, CSV, TSV, HTML, Jira, JSON, or Records, with
  the right extension and MIME type. Records also offers two file-only options:
  dropping the first column's name from the title, and dropping bullets with no
  value. Neither ever reaches the editable pane, since both throw away what the
  parser needs to read the file back.
- **Nothing to save.** Your tables stay in this browser's storage and come back
  when you return. The app menu lists them and switches between them, and
  **New table** adds one beside the others instead of replacing anything.
- **Works offline.** A service worker caches the app on your first visit. No
  install prompt and nothing to accept. When an update is ready, the Tabelo
  button marks it and offers a reload after saving the current table. A
  Microsoft Store listing of the same site is in preparation.

### What it deliberately doesn't do

No formulas, extra sheets, charts, macros, pivot tables, accounts, cloud sync,
collaboration, or analytics. Tabelo is happiest staying small.

<br />

## Keyboard

Both hands stay where they are.

| Keys                          | What happens                        |
| :---------------------------- | :----------------------------------- |
| Arrows                        | Move between cells                  |
| `Shift` + arrows              | Extend the selection                |
| `Enter` / `F2`                | Edit the focused cell               |
| Any character                 | Replace the cell and start typing   |
| `Enter` while editing         | Commit, move down                   |
| `Shift` `Enter` while editing | Line break inside the cell          |
| `Tab` / `Shift` `Tab`         | Next / previous cell                |
| `Alt` + arrows                | **Move the row or column itself**   |
| `Backspace`                   | Clear the selected cells            |
| `⌘` `Backspace`               | Delete the selected rows or columns |
| `⌘` `Enter`                   | Add a row below                     |
| `⌘` `A`                       | Select everything                   |
| `⌘` `Z` / `⌘` `⇧` `Z`         | Undo / redo                         |

Undo is layered: inside a source view it undoes your keystrokes, and once that
history runs out it keeps going through the table's own history. One timeline
underneath, native behaviour on top.

Every shortcut also has a menu entry, so nothing is reachable only by keyboard.

<br />

## A quick look under the hood

React 19, Vite, Tailwind v4, shadcn/ui on Base UI, CodeMirror 6 for source views
(lazily loaded), Papa Parse for delimited formats. Scaffolded with
[Better-T-Stack](https://www.better-t-stack.dev/). The grid is hand-built, with
no grid library, and there is no router: the one page is mounted directly.

One idea holds the whole thing up: **there is a single canonical table document,
and every format is a parser and serializer around it.** No text format is ever
the source of truth. That is what makes round trips safe.

Formats and views live in two small registries. Adding a format is a codec
file, its id and line in the codec registry, its id and entry in the view
registry, and its labels; it then becomes editable, downloadable, importable,
and pasteable everywhere at once. A format needing new highlighting also adds
one entry to the editor's language table
([ADR 0005](docs/adr/0005-view-and-codec-registries.md#consequences)).

The decisions worth reading before you change anything:

- [Derive every representation from one table document](docs/adr/0001-single-table-document-with-derived-text-drafts.md), and why a CRDT wouldn't have helped
- [Escape Markdown losslessly instead of flattening](docs/adr/0002-lossless-markdown-escaping.md)
- [Layer text-editor undo on top of a document timeline](docs/adr/0003-layered-undo.md)
- [Build an accessible DOM grid instead of adopting a spreadsheet component](docs/adr/0004-accessible-dom-grid-over-spreadsheet-component.md)
- [Describe formats and views in registries, not in the core](docs/adr/0005-view-and-codec-registries.md)
- [Offer preset workspace layouts instead of free slot assignment](docs/adr/0006-preset-workspace-layouts.md)
- [Mount the single page directly instead of routing to it](docs/adr/0007-no-router-for-a-single-page-application.md)
- [Carry a cell's type instead of deriving it from the text](docs/adr/0008-cells-carry-types-and-never-derive-them.md)
- [Keep one implementation language, and why WebAssembly lost the measurement](docs/adr/0009-one-implementation-language.md)
- [Ship one dark palette and no theme preference](docs/adr/0010-one-dark-palette.md)
- [Carry inline formatting as structure in the document](docs/adr/0011-structured-inline-content.md)

[`docs/design-system.md`](docs/design-system.md) is binding for anything visual,
[`CONTEXT.md`](CONTEXT.md) defines the vocabulary, and [`AGENTS.md`](AGENTS.md)
holds the working agreements.

<br />

## Privacy

Editing never sends your data anywhere. There is no backend, no account, and no
telemetry of any kind. Your tables live in `localStorage` on your machine. The
[privacy page](https://table.martonpaulo.com/privacy/) says what is stored, and
what goes over the network.
Clear your browser storage and they are gone: there is no copy anywhere else,
including with us.

The one exception is the optional [external agent](#external-agent), and only
after you pair it yourself. A paired agent on your computer reaches that tab's
tables, to read, create, open, rename and edit them but never delete one, and
it may send what it reads to its own model provider. Disconnect it from the
app menu at any time; until you pair one, nothing is shared.

An image in a cell is the other way the page reaches outside your machine. The
app loads each `https:` image from its own address whenever the table shows it,
so that image's host can see your IP address, the time and the image address,
as with any picture on a web page. The request carries no referrer and
nothing else from the table. Only `https:` images load at all:
[how inline content is stored and shown](docs/adr/0011-structured-inline-content.md).

---

<br />

## Limitations

- **Built for tables up to a few hundred rows.** There is no virtualization, on
  purpose. A table over 500 rows, 200 columns or 10,000 cells is refused with a
  message, and your table stays as it was, rather than freezing the tab.
- **Tabelo never guesses types.** It never coerces a number, never reformats a
  date, never strips a leading zero. What you typed is what is stored.
- **A line break inside a Markdown cell is written `&#10;`.** That is the price
  of not losing it: a table row is one line. Renderers read it as whitespace
  rather than as a visible break. Settings has **Use `<br>` for line breaks in
  cells** for renderers that draw `<br>` as a break, such as GitHub's; strict
  CommonMark renderers show `<br>` literally.
- **Chromium only.** Tabelo is developed, tested, and verified in Chrome and
  other Chromium-based browsers. It may well work elsewhere, but nothing is
  checked there, and a bug that only appears in another browser is not something
  this project fixes.
- **One table open at a time.** The browser keeps as many as you like, and
  every view shows the one that is open.
- **Reordering is keyboard and menu, not drag.** This was a choice: the keyboard
  path works for everyone, and drag-only reordering does not.
- **Layouts come from a preset list.** Eight arrangements of a 2×2 grid, not a
  free-form slot editor. That covers every rectangular tiling and keeps the
  control to one click.

<br />

## License

[MIT](LICENSE) © 2026 Marton Paulo.
