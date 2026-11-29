import { copy } from "@/copy/copy";
import { TABLE_LIMITS } from "@/core/table-limits";
import { IMPORT_LIMITS } from "@/import/prepare";
import { getView } from "@/views/registry";
import type { ViewId } from "@/views/types";
import { expect, test } from "./fixtures";
import type { TabeloPage } from "./helpers";

test("a malformed named file preserves the current table", async ({
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "keep me");
	await tabelo.importFile(
		"broken.csv",
		'Name,Note\nIngrid,"unterminated',
		"text/csv",
	);

	await expect(tabelo.cell(1, 1)).toHaveText("keep me");
	// The refusal is reported as a failure. Its wording is editorial and is
	// deliberately not asserted here.
	await expect(tabelo.notice("error")).toBeVisible();
});

// #547: a file in a legacy code page is refused rather than read with its
// accented letters replaced. These are the Latin-1 bytes of a name column
// holding an accented name.
test("a file that is not UTF-8 preserves the current table", async ({
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "keep me");
	await tabelo.importFile(
		"legacy.csv",
		new Uint8Array([
			0x4e, 0x61, 0x6d, 0x65, 0x0a, 0x4a, 0x6f, 0x73, 0xe9, 0x0a,
		]),
		"text/csv",
	);

	await expect(tabelo.notice("error")).toBeVisible();
	await expect(tabelo.cell(1, 1)).toHaveText("keep me");
});

test("a typed JSON import preserves native scalars through an edit and projection", async ({
	tabelo,
}) => {
	await tabelo.importFile(
		"typed.json",
		'[{"qty":1,"ok":true,"note":null,"name":"x","code":"007"}]',
		"application/json",
	);

	await expect(tabelo.cell(1, 1).locator("[data-cell-value]")).toContainText(
		"1",
	);
	// A boolean is drawn as a checked checkbox in the grid (#483).
	await expect(tabelo.cell(1, 2).getByRole("checkbox")).toHaveAttribute(
		"aria-checked",
		"true",
	);
	await expect(tabelo.cell(1, 3)).toHaveAccessibleName(/null/i);
	await expect(tabelo.cell(1, 5)).toHaveText("007");
	await tabelo.editCell(1, 4, "edited");
	// The import already opened JSON beside the grid, so the pane is in place.
	await expect(tabelo.pane("json")).toBeVisible();

	const source = tabelo.source("json");
	await expect(source).toContainText('"qty": 1');
	await expect(source).toContainText('"ok": true');
	await expect(source).toContainText('"note": null');
	await expect(source).toContainText('"name": "edited"');
	await expect(source).toContainText('"code": "007"');
});

test("a JSON file with nested cells preserves the current table", async ({
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "keep me");
	await tabelo.importFile(
		"nested.json",
		'[{"person":{"name":"Ingrid"}}]',
		"application/json",
	);

	await expect(tabelo.cell(1, 1)).toHaveText("keep me");
	await expect(tabelo.notice("error")).toBeVisible();
});

// #548: a JSON number a double cannot hold is never rounded silently. The
// import asks, Cancel keeps the table, and Keep as text keeps every digit.
const LONG_NUMBER = '[{"name":"Ingrid","id":12345678901234567890}]';

test("a JSON import with a number that would round asks first", async ({
	page,
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "keep me");
	await tabelo.importFile("long.json", LONG_NUMBER, "application/json");

	const question = page.getByRole("dialog");
	await expect(question).toBeVisible();
	await question.getByRole("button", { name: copy.actions.cancel }).click();
	await expect(question).toBeHidden();
	await expect(tabelo.cell(1, 1)).toHaveText("keep me");

	await tabelo.importFile("long.json", LONG_NUMBER, "application/json");
	await page
		.getByRole("dialog")
		.getByRole("button", { name: copy.impreciseNumbers.asText })
		.click();
	await expect(tabelo.cell(1, 2)).toHaveText("12345678901234567890");
});

// #415: a merged cell would move every later value under the wrong header,
// so a rich paste or an HTML file holding one is refused, never read as the
// shifted plain text beside it.
const MERGED = [
	"<table><tr><th>Name</th><th>City</th><th>Age</th></tr>",
	'<tr><td rowspan="2">Ingrid</td><td>Rio</td><td>31</td></tr>',
	"<tr><td>Madrid</td><td>29</td></tr></table>",
].join("");

test("a rich paste with merged cells preserves the current table", async ({
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "keep me");
	await tabelo.paste("Name\tCity\tAge\nIngrid\tRio\t31\nMadrid\t29", MERGED);

	await expect(tabelo.cell(1, 1)).toHaveText("keep me");
	await expect(tabelo.notice("error")).toBeVisible();
});

test("an HTML file with merged cells preserves the current table", async ({
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "keep me");
	await tabelo.importFile("merged.html", MERGED, "text/html");

	await expect(tabelo.cell(1, 1)).toHaveText("keep me");
	await expect(tabelo.notice("error")).toBeVisible();
});

test("an oversized paste is rejected without changing the table", async ({
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "keep me");
	const oversized = Array.from({ length: 501 }, (_, index) => `${index}`).join(
		"\n",
	);
	await tabelo.paste(oversized);

	await expect(tabelo.cell(1, 1)).toHaveText("keep me");
	await expect(tabelo.notice("error")).toBeVisible();
});

// The cell limit's edge (#545). An undecided header counts as data, so a
// paste of rows x columns lines is judged as exactly that many cells.
function tabSeparated(rows: number, columns: number): string {
	return Array.from({ length: rows }, (_, row) =>
		Array.from({ length: columns }, (_, column) => `r${row}c${column}`).join(
			"\t",
		),
	).join("\n");
}

test("a paste of exactly the cell limit is imported", async ({ tabelo }) => {
	const columns = 100;
	const rows = TABLE_LIMITS.cells / columns;
	await tabelo.paste(tabSeparated(rows, columns), undefined, false);

	await expect(tabelo.cell(rows, columns)).toHaveText(
		`r${rows - 1}c${columns - 1}`,
	);
	await expect(tabelo.notice("error")).toHaveCount(0);
});

test("a paste one row over the cell limit is refused with its message", async ({
	tabelo,
}) => {
	const columns = 100;
	const rows = TABLE_LIMITS.cells / columns + 1;
	await tabelo.editCell(1, 1, "keep me");
	await tabelo.paste(tabSeparated(rows, columns), undefined, null);

	await expect(tabelo.notice("error")).toContainText(
		`${rows * columns} cells, over the ${TABLE_LIMITS.cells} limit.`,
	);
	await expect(tabelo.notice("error")).toContainText(
		copy.notices.importUnchanged,
	);
	await expect(tabelo.cell(1, 1)).toHaveText("keep me");
});

test("an oversized named file uses the same rejection policy", async ({
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "keep me");
	const oversized = Array.from(
		{ length: 501 },
		(_, index) => `${index},value`,
	).join("\n");
	await tabelo.importFile("oversized.csv", oversized, "text/csv");

	await expect(tabelo.cell(1, 1)).toHaveText("keep me");
	await expect(tabelo.notice("error")).toBeVisible();
});

test("an oversized file is rejected before its contents are read", async ({
	page,
	tabelo,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(window, "__fileTextReads", {
			value: 0,
			writable: true,
		});
		const original = File.prototype.text;
		File.prototype.text = function () {
			(window as unknown as { __fileTextReads: number }).__fileTextReads += 1;
			return original.call(this);
		};
	});
	await page.reload();
	await tabelo.dismissWelcome();
	await tabelo.editCell(1, 1, "keep me");

	await tabelo.importFile(
		"oversized.csv",
		"x".repeat(IMPORT_LIMITS.payloadBytes + 1),
		"text/csv",
	);

	await expect(tabelo.cell(1, 1)).toHaveText("keep me");
	await expect(tabelo.notice("error")).toBeVisible();
	expect(
		await page.evaluate(
			() => (window as unknown as { __fileTextReads: number }).__fileTextReads,
		),
	).toBe(0);
});

test("repeated paste is rejected when the resulting table exceeds the limit", async ({
	tabelo,
}) => {
	const atLimit = Array.from({ length: IMPORT_LIMITS.rows }, (_, index) =>
		String(index),
	).join("\n");
	await tabelo.paste(atLimit, undefined, false);
	await tabelo.cell(IMPORT_LIMITS.rows, 1).click();

	await tabelo.paste("keep\nrefuse");

	await expect(tabelo.cell(IMPORT_LIMITS.rows, 1)).toHaveText(
		String(IMPORT_LIMITS.rows - 1),
	);
	await expect(tabelo.notice("error")).toBeVisible();
	await expect(tabelo.cell(IMPORT_LIMITS.rows + 1, 1)).toHaveCount(0);
});

// Inserting is held to the same limit as importing (#418): at the row limit,
// the insert commands are disabled with a written reason in the grid and the
// source menus (#489), and the shortcut is still refused with a notice. The
// table keeps its shape.
test("inserting a row at the row limit is disabled in the menus and refused by the shortcut", async ({
	page,
	tabelo,
}) => {
	const atLimit = Array.from({ length: IMPORT_LIMITS.rows }, (_, index) =>
		String(index),
	).join("\n");
	await tabelo.paste(atLimit, undefined, false);

	// The row menu numbers the header row 1, so the last data row is one more
	// than the limit.
	const menu = await tabelo.openRowMenu(IMPORT_LIMITS.rows + 1);
	const insert = menu.getByRole("menuitem", {
		name: copy.actions.insertRowsBelow(1),
	});
	await expect(insert).toHaveAttribute("aria-disabled", "true");
	await expect(insert).toHaveAccessibleDescription(/\S/);
	await page.keyboard.press("Escape");
	await expect(menu).toBeHidden();

	const editor = tabelo.source("markdown");
	await editor.click({ button: "right" });
	const sourceMenu = page.getByRole("menu");
	const sourceInsert = sourceMenu.getByRole("menuitem", {
		name: copy.actions.insertRowsBelow(1),
	});
	await expect(sourceInsert).toHaveAttribute("aria-disabled", "true");
	await expect(sourceInsert).toHaveAccessibleDescription(/\S/);
	await page.keyboard.press("Escape");
	await expect(sourceMenu).toBeHidden();

	await tabelo.cell(IMPORT_LIMITS.rows, 1).click();
	await page.keyboard.press("ControlOrMeta+Enter");
	await expect(tabelo.notice("error")).toBeVisible();
	await expect(tabelo.cell(IMPORT_LIMITS.rows, 1)).toHaveText(
		String(IMPORT_LIMITS.rows - 1),
	);
	await expect(tabelo.cell(IMPORT_LIMITS.rows + 1, 1)).toHaveCount(0);
});

// Below the limit the same command stays available (#489).
test("inserting a row below the row limit stays enabled", async ({
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "Ingrid");
	const menu = await tabelo.openRowMenu(2);
	await expect(
		menu.getByRole("menuitem", { name: copy.actions.insertRowsBelow(1) }),
	).not.toHaveAttribute("aria-disabled", "true");
});

test("cancelling the file picker leaves the current table unchanged", async ({
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "keep me");
	await tabelo.cancelFileImport();

	await expect(tabelo.cell(1, 1)).toHaveText("keep me");
});

// The first content a session receives decides what the workspace opens as:
// the format it arrived in, beside the visual table it became. Reading order
// is the assertion rather than geometry, so it holds at every width.

async function paneLabels(tabelo: TabeloPage): Promise<(string | null)[]> {
	return tabelo
		.panes()
		.evaluateAll((panes) =>
			panes.map((pane) => pane.getAttribute("aria-label")),
		);
}

function paneLabel(view: ViewId): string {
	return copy.workspace.pane(getView(view).label);
}

test("a first Jira paste opens the Jira source before the grid", async ({
	tabelo,
}) => {
	await tabelo.paste("||Name||City||\n|Ingrid|Rio|");

	expect(await paneLabels(tabelo)).toEqual([
		paneLabel("jira"),
		paneLabel("grid"),
	]);
	await expect(tabelo.source("jira")).toContainText("Ingrid");
	await expect(tabelo.cell(1, 1)).toHaveText("Ingrid");
});

test("a first CSV import opens the CSV source once the header is answered", async ({
	page,
	tabelo,
}) => {
	await tabelo.importFile("people.csv", "Name,City\nIngrid,Rio", "text/csv");

	// Nothing moves while the question is open, which the store contract covers:
	// the document does not exist until it is answered.
	await page
		.getByRole("dialog", { name: copy.headerImport.title })
		.getByRole("button", { name: copy.headerImport.asHeaders })
		.click();

	expect(await paneLabels(tabelo)).toEqual([
		paneLabel("csv"),
		paneLabel("grid"),
	]);
	await expect(tabelo.header(1)).toHaveText("Name");
});

test("a spreadsheet paste opens the TSV source and focuses the table", async ({
	page,
	tabelo,
}) => {
	// A genuine first visit, where the welcome surface owns focus.
	await tabelo.runAppCommand("newTable");
	const welcome = tabelo.welcome;
	await expect(welcome).toBeVisible();

	await page.evaluate(() => {
		const data = new DataTransfer();
		data.setData("text/plain", "Name\tCity\nIngrid\tRio");
		const event = new Event("paste", { bubbles: true, cancelable: true });
		Object.defineProperty(event, "clipboardData", { value: data });
		window.dispatchEvent(event);
	});
	await page
		.getByRole("dialog", { name: copy.headerImport.title })
		.getByRole("button", { name: copy.headerImport.asHeaders })
		.click();

	expect(await paneLabels(tabelo)).toEqual([
		paneLabel("tsv"),
		paneLabel("grid"),
	]);
	// The surface that owned focus is gone, so focus is placed rather than lost,
	// inside the table where the next key is a grid key (#350).
	await expect(tabelo.cell(1, 1)).toBeFocused();
});

test("a paste from inside the grid keeps the table reachable", async ({
	page,
	tabelo,
}) => {
	// The arrangement mounts the grid in the other pane, so the cell that was
	// focused is gone. Focus is placed inside the table it moved into rather
	// than dropped to the document, so the keyboard drives the table at once,
	// with no Enter to get back in (#350).
	await tabelo.cell(1, 1).click();
	await expect(tabelo.cell(1, 1)).toBeFocused();

	await tabelo.paste("||Name||City||\n|Ingrid|Rio|");

	expect(await paneLabels(tabelo)).toEqual([
		paneLabel("jira"),
		paneLabel("grid"),
	]);
	await expect(tabelo.cell(1, 1)).toBeFocused();
	await page.keyboard.press("ArrowRight");
	await expect(tabelo.cell(1, 2)).toBeFocused();
});

test("plain text keeps the default arrangement", async ({ tabelo }) => {
	// No format claims it, so there is no source view to open beside the table.
	await tabelo.paste("Ingrid\nPaulo", undefined, false);

	expect(await paneLabels(tabelo)).toEqual([
		paneLabel("grid"),
		paneLabel("markdown"),
	]);
	await expect(tabelo.cell(1, 1)).toHaveText("Ingrid");
});

test("a paste into an existing table leaves the arrangement alone", async ({
	tabelo,
}) => {
	await tabelo.editCell(1, 1, "keep me");
	await tabelo.cell(1, 1).click();

	await tabelo.paste("||Name||City||\n|Ingrid|Rio|");

	expect(await paneLabels(tabelo)).toEqual([
		paneLabel("grid"),
		paneLabel("markdown"),
	]);
});

test("the opening arrangement is saved like any other", async ({
	page,
	tabelo,
}) => {
	await tabelo.paste("||Name||City||\n|Ingrid|Rio|");
	expect(await paneLabels(tabelo)).toEqual([
		paneLabel("jira"),
		paneLabel("grid"),
	]);

	await page.reload();
	await tabelo.workspace.waitFor({ state: "visible" });

	expect(await paneLabels(tabelo)).toEqual([
		paneLabel("jira"),
		paneLabel("grid"),
	]);
});
