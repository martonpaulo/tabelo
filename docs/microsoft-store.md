# Microsoft Store submission

Everything the owner needs to publish Tabelo in the Microsoft Store
([#628](https://github.com/martonpaulo/tabelo/issues/628)). Nothing is submitted yet. Only the owner
reserves the name, builds the package and submits. The store package is the same website: there is no
second codebase and no store-only feature, and the local agent connector is not submitted to any store
(owner, 2026-12-23). Microsoft's pages were read on 2026-12-23.

## Contents

- [Before you start](#before-you-start)
- [Your steps](#your-steps)
- [If the name is refused](#if-the-name-is-refused)
- [Package values](#package-values)
- [Store listing texts](#store-listing-texts)
- [Images](#images)
- [Properties](#properties)
- [Age rating answers](#age-rating-answers)
- [Privacy answers](#privacy-answers)
- [Permissions](#permissions)
- [Notes for certification](#notes-for-certification)
- [Check of the installed package on Windows](#check-of-the-installed-package-on-windows)
- [What the sources state](#what-the-sources-state)
- [Review risks](#review-risks)

## Before you start

- **The site must be deployed first.** The package is made from the published site, so the manifest
  fields, the screenshots and the privacy page of this change must be live at
  `https://table.martonpaulo.com/` before PWABuilder reads it.
- **The account.** A personal Microsoft account, not a work or school one
  ([Edge: publish a PWA](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store)).
  An individual account suits a hobby or personal project, and the current onboarding charges no
  registration fee ([Get started](https://learn.microsoft.com/en-us/windows/apps/publish/get-started)).
- **The name: waiting for Microsoft.** Partner Center refuses to reserve `Tabelo`: it says that the
  name is not available. The Store does not show who holds it, since a reservation can be invisible
  there ([Reserve your app name](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/reserve-your-apps-name)).
  The owner opened a support case on 2026-12-24, with no answer on 2026-12-29. The package, its check
  and the submission wait for the name; [If the name is refused](#if-the-name-is-refused) says what
  another name changes.
- **The Windows computer.** The owner's Windows 11 virtual machine, which has Edge and accepts a test
  install. No other Windows computer is needed.

## Your steps

Each step takes less than two minutes, except the package check on Windows.

1. **Done on 2026-12-23: the individual account is verified.** Open [storedeveloper.microsoft.com](https://storedeveloper.microsoft.com), select **Get started for
   free**, then **Individual developer**, sign in with your personal Microsoft account, pass the identity
   check (an official document and a selfie) and accept the agreement. Start only from this address:
   other paths lead to the older registration. Afterwards,
   [Partner Center](https://partner.microsoft.com/dashboard) is the console.
2. In **Workspaces**, select **Apps and games**, then **New product** > **MSIX or PWA app**. Type
   `Tabelo` and select **Reserve product name**.
3. Open **Product management** > **Product identity** and copy the three
   [package values](#package-values) into this file's blanks.
4. Open [PWABuilder](https://www.pwabuilder.com), type `https://table.martonpaulo.com/` and select
   **Start**. Confirm that the report shows no action item that blocks packaging. Write down what it
   shows (issue criterion 1).
5. Select **Package for stores**, then **Windows** > **Generate package**. Paste the three package
   values, keep the app name `Tabelo`, and download the zip.
6. On the Windows computer, unzip it, run `install.ps1`, and do the
   [check of the installed package](#check-of-the-installed-package-on-windows).
7. In Partner Center, select **Start your submission**.
8. **Pricing and availability**: base price **Free**, markets **all**, audience **Public**,
   discoverability **available and discoverable**, schedule **as soon as possible**.
9. **Properties**: the [category, links and declarations](#properties) below.
10. **Age ratings**: answer the questionnaire with the [answers below](#age-rating-answers).
11. **Packages**: upload the `.msixbundle` and the `.classic.appxbundle` from the zip, never the
    `.sideload.msix`. Under device families keep **Windows 10 Desktop** only.
12. **Store listings**: add **English** and paste the [texts](#store-listing-texts); upload the
    [screenshots](#images) in their order with their captions.
13. **Submission options**: paste the [notes for certification](#notes-for-certification).
14. Select **Submit for certification**.
15. Once it is public, add the store link to the README and the site (issue criterion 7). That is
    its own change.

## If the name is refused

The owner chooses another name, unique in the Store and with no marketing words
([Store Policies 10.1.1](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies)).
Recommended: use it for the Store product only, and keep `Tabelo` for the site, its address, its
manifest and the repository. These places take the reserved name:

1. Step 2, the name that Partner Center reserves.
2. Step 5, the app name that PWABuilder puts in the package.
3. The first sentence of the [description](#description), which then says that the app is Tabelo, so that
   a person who installs it recognizes the name on its first screen.

Nothing else in this file depends on the name.

## Package values

Partner Center shows them under **Product management** > **Product identity** after the name is
reserved. PWABuilder asks for all three. Leave them out of any issue or commit message; they are not
secret, but they are filled in only once the name is reserved.

| Value | Where PWABuilder asks for it | Value |
| :--- | :--- | :--- |
| Package ID | Windows package options | `<blank: fill in from Partner Center>` |
| Publisher ID | Windows package options | `<blank: fill in from Partner Center>` |
| Publisher display name | Windows package options | `<blank: fill in from Partner Center>` |

PWABuilder also asks for a package version. Tabelo has no product version, so this number is only the
package's: start at `1.0.1`, with `1.0.0` for the classic package, and raise it only when a new
package is needed, which is when the manifest's name, icons or handlers change. PWABuilder's rules:
three parts, not starting with zero, and a classic package lower than the modern one. So `1.0.0` cannot
be the modern version: the classic one would start with zero
([classic package](https://github.com/pwa-builder/pwabuilder-windows-chromium-docs/blob/master/classic-package.md)).
The number is never shown in the product.

## Store listing texts

The Store reads the name from the package. The description is plain text: no HTML and no address
([Store listing info](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/add-and-edit-store-listing-info)).

### Description

Required, up to 10,000 characters.

```text
Tabelo is a table editor for the moments when a spreadsheet is too much, and hand-editing pipes and commas is no fun either. Edit one table as a visual grid or as Markdown, CSV, TSV, HTML, Jira, JSON or Records. Change a cell in the grid and the Markdown follows; fix the CSV and the grid follows. Open up to four views at once, and they all stay in sync.

It needs no account, and after its first start it also works offline. Your tables stay on your computer.

WHAT IT DOES
- One table, nine views: the visual grid, Markdown, CSV, TSV, HTML source, a rendered preview, Jira, JSON and Records.
- Paste a table from a spreadsheet, a web page or any of these formats, and Tabelo reads it.
- Copy or download the table in any of these formats.
- Move, select and edit cells, and move whole rows and columns, from the keyboard.
- Undo works in every view.
- Keep several tables and switch between them from the app menu. Back them all up in one file.
- A round trip through any format and back keeps every character, line break and leading zero.

WHAT IT DOES NOT DO
No formulas, charts, extra sheets, accounts, cloud sync or analytics. Tabelo is a focused table editor, not a spreadsheet.

YOUR DATA
Tables are kept in local storage on your computer. Tabelo has no server of its own, no account, no analytics and no cookies. The privacy policy linked on this page gives the details.

Tabelo is free and open source, under the MIT license.
```

### Short description

Up to 1,000 characters, best under 270.

```text
Edit one table as a visual grid or as Markdown, CSV, TSV, HTML, Jira, JSON or Records. Every view stays in sync, it works offline, and your tables stay on your computer.
```

### Product features

Up to 20, each up to 200 characters, without bullets.

```text
Nine views of one table, kept in sync
Up to four views side by side
Paste from spreadsheets, web pages, Markdown, CSV, TSV, Jira and JSON
Copy or download in any of those formats
Line breaks, pipes and leading zeros survive every round trip
Full keyboard control, with undo in every view
A local library of tables, with backup and restore
Works offline, with no account
```

### Other fields

| Field | Value | Source |
| :--- | :--- | :--- |
| What's new in this version | Leave empty: it is the first submission. | [Store listing info](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/add-and-edit-store-listing-info) |
| Search terms (keywords) | `table editor`, `Markdown table`, `CSV editor`, `JSON table`, `Jira table`, `HTML table`, `TSV` | At most seven ([Store Policies 10.1.3](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies)); the character limit per term is not stated |
| Copyright and trademark info | `© 2026 Marton Paulo` | Not required ([Create an app submission](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/create-app-submission)) |
| Developed by | `Marton Paulo` | Not required (same page) |
| Additional license terms | Leave empty. The code is MIT. | Not required (same page) |
| Additional system requirements | Leave empty. | Optional ([Store listing info](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/add-and-edit-store-listing-info)) |
| Short title, sort title, voice title | Leave empty. | Optional (same page) |

## Images

`pnpm -C apps/web store-screenshots` draws the screenshots again from the built app, in headless
Chromium, with the synthetic people of `apps/web/src/core/sample-data.ts`. Run it after a visible
change and look at every file before committing it. Draw them on Linux: on a Mac the menu names the
shortcuts with Apple's key symbols, which a Windows listing must not show (#632). The same files are in the web app manifest, so
the browser's install dialog shows them too.

Desktop screenshots are PNG files of at least 1366x768, up to 10, with a caption of up to 200
characters; one is required and four are recommended
([Screenshots and images](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images)).

| Order | File | Size | Caption |
| :--- | :--- | :--- | :--- |
| 1 | `apps/web/public/screenshots/grid-and-markdown.png` | 1920x1080 | One table in the visual grid and as Markdown, side by side and in sync |
| 2 | `apps/web/public/screenshots/four-views.png` | 1920x1080 | The same table as a grid, CSV, JSON and Records at once |
| 3 | `apps/web/public/screenshots/html-and-preview.png` | 1920x1080 | HTML source and a formatted preview beside the grid |
| 4 | `apps/web/public/screenshots/table-library.png` | 1920x1080 | Every table stays in this browser, listed in the app menu |

The captions are the manifest's labels, owned by `apps/web/src/copy/product.ts`.

**Store logos.** The 1:1 app tile icon (300x300) is optional; without it the Store uses the image in
the package (same page). PWABuilder makes every Windows image from the 512x512 PNG icon
`apps/web/public/pwa-512x512.png`
([image recommendations](https://github.com/pwa-builder/pwabuilder-windows-chromium-docs/blob/master/image-recommendations.md)).
No poster art, box art, trailer or hero image is needed for an app that is not a game.

## Properties

| Field | Answer | Why |
| :--- | :--- | :--- |
| Category | **Productivity** | Microsoft's description: apps that help complete a task more efficiently, such as data viewing and sorting ([categories](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/categories-and-subcategories)). |
| Secondary category | **Developer tools**, subcategory **Utilities** | Optional. The main users keep tables in READMEs, docs and tickets (`docs/product.md`). |
| Privacy policy URL | `https://table.martonpaulo.com/privacy/` | See [privacy answers](#privacy-answers). |
| Website | `https://table.martonpaulo.com/` | Must be a page on your own site ([support info](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/support-info)). |
| Support contact info | `https://github.com/martonpaulo/tabelo/issues` | A URL or an email address; required only on Xbox (same page). |
| Phone and address | Leave empty. | Optional for individual developers (same page). |
| Display mode | Leave every box empty. | Those options are for games ([app properties](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/enter-app-properties)). |
| System requirements | Leave empty. | Tabelo needs no special hardware. |

**Product declarations**
([product declarations](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/product-declarations)):

| Declaration | Answer | Why |
| :--- | :--- | :--- |
| Purchases without Microsoft commerce | Unchecked | Tabelo sells nothing. |
| Tested to meet accessibility guidelines | Unchecked | Microsoft asks for checks with Narrator, Magnifier, High Contrast and its own tools. Tabelo's accessibility is tested in Chromium (`docs/testing.md`), not with those Windows tools. |
| Install to alternate drives | Checked (default) | Nothing depends on the drive. |
| Include data in OneDrive backups | Checked (default) | Owner's choice; the tables are the user's own. |
| Record and broadcast clips | Unchecked | Games only. |
| Pen and ink input | Unchecked | No ink feature. |
| Generative AI features | Unchecked | Tabelo generates nothing. The optional AI connection lets an AI app on the user's computer edit tables; that connector is not in the package. |

## Age rating answers

The questionnaire is the IARC one: the first question is the app's category, and the next ones depend
on it. Microsoft's page does not list the questions
([age ratings](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/age-ratings)),
so answer each one from these facts, which come from the code:

| Subject | Fact | Where it comes from |
| :--- | :--- | :--- |
| Category | An app, not a game: a utility or productivity tool. | `docs/product.md` |
| Violence, fear, sexual content, nudity, crude humour, language | None. The app ships no content; the user types the tables. | The product has no content of its own. |
| Drugs, alcohol, tobacco, gambling | None. | Same. |
| Users interact or exchange content with other users | No. There is no account, server or sharing between users. | `docs/product.md`, `scripts/conventions.py` `API_OWNERS` (no network API but the loopback agent socket) |
| Shares the user's location | No. | No geolocation API is used. |
| Digital purchases or advertising | No. | Same. |
| Unrestricted internet access, such as a browser | No. It opens a link from a cell only when the user selects it, in the default browser, and shows an `https` image a user put in a cell. | `apps/web/src/ui/inline/url-policy.ts` |
| Personal information collected or shared | Not by the app. See [privacy answers](#privacy-answers). | Same as the privacy page. |

If a question does not fit these facts, stop and write down the question: do not guess.

## Privacy answers

Microsoft asks whether the app "accesses, collects or transmits personal information". If yes, a
privacy policy URL is required; if no, it is optional, but Microsoft may still ask for one
([support info](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/support-info),
[Store Policies 10.5](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies)).

**Recommended answer: Yes, with the privacy policy URL.** The best reason against: Tabelo itself sends
nothing to its author or to any server of its own, so "No" can be argued. The reasons for "Yes":

- the tables a person types may hold personal information, and the app stores them (locally);
- with the optional AI connection, the AI app the person started may send table contents to its
  provider;
- "Report a bug" puts the browser's description in a GitHub form, sent only if the person submits it.

The answer is the owner's to give. Either way, enter the URL:

```text
https://table.martonpaulo.com/privacy
```

What the page says, and where each statement comes from:

| Statement | Code |
| :--- | :--- |
| Tables, the table list, settings and unreadable copies are in local storage, under keys that start with `tabelo.` | `apps/web/src/persistence/schema.ts`, `apps/web/src/preferences/contract.ts`, `apps/web/src/persistence/erase.ts` |
| The service worker caches the app's own files, no table | `apps/web/pwa-precache.ts` |
| No other network or storage API is reachable | `scripts/conventions.py` `API_OWNERS` |
| Images in cells load only from `https` addresses, without a referrer | `apps/web/src/ui/inline/url-policy.ts`, `apps/web/src/ui/inline/inline-content.tsx` |
| Report a bug passes the browser's description in the URL | `apps/web/src/report-bug.ts` |
| The clipboard is read on paste and written on copy or cut | `apps/web/src/platform/clipboard.ts` |
| The AI connection is a WebSocket to 127.0.0.1, opened only with a pasted code | `apps/web/src/agent/connection.ts`, `AGENTS.md` domain rules |
| Erase everything removes every `tabelo.` key | `apps/web/src/persistence/erase.ts` |

## Permissions

| Permission | Asked when | Why |
| :--- | :--- | :--- |
| Clipboard read | The first time a person pastes with a paste command | To read the table being pasted (`apps/web/src/platform/clipboard.ts`). |
| Local network access | Only when a person connects an AI | To reach the connector at 127.0.0.1 (`apps/web/src/agent/connection.ts`). |
| Storage | Never asked | Local storage needs no permission. |

The manifest declares no file, protocol or share handler, and the app asks for no camera, microphone,
location or notification.

The package itself: PWABuilder's packages may show a warning about restricted capabilities when they
are uploaded. PWABuilder says it can be ignored, and suggests this note for the **Restricted
capabilities** field
([publish a new app](https://github.com/pwa-builder/pwabuilder-windows-chromium-docs/blob/master/publish-new-app.md)):

```text
Needed for PWA Hosted App model, created by pwabuilder.com
```

Which capabilities the generated package declares is not stated on the pages read; read them on the
**Packages** page after the upload.

## Notes for certification

```text
No account or sign-in is needed. Tabelo opens on a welcome screen: select "Start with an empty table" or "Paste a table". For example, copy a range of cells from Excel and paste it into the grid; the Markdown pane beside it shows the same table and stays in sync while you edit either one. The Tabelo button at the bottom right opens the app menu with the list of tables and Settings. The optional "Connect AI" command needs a local helper that is not part of this package and is not needed to use the app. The packages were created by PWABuilder; the restricted capability is needed for the PWA hosted app model.
```

## Check of the installed package on Windows

Do it with the test install (`install.ps1` from the PWABuilder zip) and again once the Store version is
public. Note the Windows version, the Edge version and the date. Every row is a criterion of #628.

- [ ] **Opens offline.** Open Tabelo once with a connection and close it. Turn on airplane mode. Open
  Tabelo from Start: the welcome screen or your tables appear.
- [ ] **Keeps tables after a restart.** Make a table with two rows, for example `Ingrid, Rio` and
  `Paulo, Madrid`. Close Tabelo, restart Windows, open Tabelo: the table is there.
- [ ] **Copies and pastes with Excel.** Copy three cells by two rows in Excel and paste them into the
  grid: each value lands in its own cell. Copy the same range from Tabelo and paste it into Excel: each
  value lands in its own cell, and a number stays a number.
- [ ] **Imports and exports files.** Press Ctrl+O and open a CSV file: the table appears. Download the
  table as CSV and as Markdown and open both files: they hold the table. Download a backup, delete a
  table, restore the backup: the table is back.
- [ ] **Updates with the site.** After a deploy that changes something visible, open Tabelo: the
  Tabelo button shows a dot because an update is ready. Open the menu and apply the update: the
  change appears. No new package is needed
  for this ([Edge: publish a PWA](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store)).
- [ ] **Identity.** If Tabelo was installed from Edge before, write down whether Windows shows one
  Tabelo or two, and whether the tables in the installed app are the ones in Edge. Neither is stated
  on Microsoft's pages.
- [ ] **Privacy page.** Open `https://table.martonpaulo.com/privacy/` with no connection, after one
  visit with one: it opens.

## What the sources state

| Subject | What it says | Source |
| :--- | :--- | :--- |
| Account | A personal Microsoft account, enrolled in the Windows developer program. | [Edge: publish a PWA](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store) |
| Fee | The current onboarding charges no registration fee. | [Get started](https://learn.microsoft.com/en-us/windows/apps/publish/get-started) |
| Web app owner | A web app must be published by the owner of its domain. | [Store Policies 10.1.1](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies) |
| Name | Unique, no marketing words; it can be reserved up to three months before publishing. | [Store Policies 10.1.1](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies), [Reserve your app name](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/reserve-your-apps-name) |
| Manifest members the Store requires | Not stated. The Edge page says no code change is needed. PWABuilder requires `name`, `short_name`, `start_url` and `icons`, and recommends `id`, `description`, `display`, `screenshots`, colours and more. | [Edge: publish a PWA](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store), [PWABuilder manifest checks](https://github.com/pwa-builder/PWABuilder/blob/main/libraries/manifest-validation/src/mani-tests.ts) |
| `id` | Without it the identity is the start URL; with it, `id` is resolved against the start URL's origin. | [W3C manifest, `id` member](https://www.w3.org/TR/appmanifest/#id-member) |
| Package files | A zip with an `.msixbundle` and a `.classic.appxbundle`; upload both. | [Edge: publish a PWA](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store) |
| Review time | Up to three business days; the Edge page says usually 24 to 48 hours. | [Certification process](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/app-certification-process), [Edge: publish a PWA](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store) |
| Updates | Changes to the site's HTML, CSS, JavaScript and service worker reach users without a new package; a change to the manifest's name, icons or handlers needs a new package. | [Edge: publish a PWA](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store) |
| Age rating | IARC questionnaire; Microsoft shares the publisher name and email with IARC. | [Age ratings](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/age-ratings) |
| Privacy policy | Required if the app accesses, collects or transmits personal information. | [Support info](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/support-info) |

## Review risks

1. **The name.** Partner Center says that `Tabelo` is not available. See
   [If the name is refused](#if-the-name-is-refused).
2. **The privacy answer.** "No" with a policy URL is allowed, but Microsoft may still require one; the
   recommended "Yes" avoids that question.
3. **Dark screenshots.** Microsoft advises against very dark images because text may lie over the
   bottom third. Tabelo has one dark palette (ADR 0010), so its screenshots are dark; the key content
   is in the top two thirds.
4. **PWABuilder recommendations.** Its manifest checks will still list a few recommended members that
   are not set: an icon with `purpose` `any` (the icons come from `pwa-assets.config.ts` without one),
   `display_override` and `launch_handler`. None of them is required for a Windows package. Adding
   either of the last two would change how the installed app opens, which is a product change.
5. **The AI connection in the review.** A reviewer who selects "Connect AI" sees setup steps for a
   local helper that is not in the package. The notes for certification say so.
6. **First run.** Policy 10.1.1 asks that the value is clear on first run. The welcome screen says what
   Tabelo is and offers "Start with an empty table" and "Paste a table".
