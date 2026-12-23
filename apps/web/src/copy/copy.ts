import { modShortcut } from "@tabelo/ui/lib/platform";
import {
	type ShortcutKeyLabels,
	spokenShortcut,
} from "@tabelo/ui/lib/shortcut";
import type { CopyScope } from "@/clipboard/serialize";
import { product } from "@/copy/product";
import { cellText, type TypedValueType } from "@/core/cell-value";
import { columnLetter } from "@/core/column-letter";
import { EMPTY_VALUE_PLACEHOLDER } from "@/core/empty-value";
import { isTextContent } from "@/core/inline-content";
import type { SortDirection } from "@/core/operations";
import type { FillSeriesRefusal } from "@/core/series";
import type { TableShapeLimitError } from "@/core/table-limits";
import type {
	CellValue,
	CellValueType,
	ExpectedColumnType,
} from "@/core/types";
import type {
	EscapeMatch,
	OutputOptionId,
	ParseIssue,
	PreconditionFailure,
} from "@/formats/types";
import type { ImportError } from "@/import/prepare";
import type { PanePositionId, SplitEdge } from "@/workspace/layout";

// The two sort directions, as each expected type reads them. A boolean column
// sorts false before true, as the comparison orders them.
const sortLabels: Record<
	ExpectedColumnType | "none",
	Record<SortDirection, string>
> = {
	text: { ascending: "Sort A → Z", descending: "Sort Z → A" },
	number: { ascending: "Sort 1 → 9", descending: "Sort 9 → 1" },
	boolean: {
		ascending: "Sort false → true",
		descending: "Sort true → false",
	},
	none: { ascending: "Sort ascending", descending: "Sort descending" },
};

// Every user-visible string lives here. One place to keep the voice
// consistent, and the seam a locale would plug into if Tabelo ever ships one.
// Keep the tone plain and calm: say what happened, not how clever the app is.

// A size-limit refusal (#418), said the same way by the import notice and a
// source pane: the shape it would have made, then what to remove.
function overLimit(error: TableShapeLimitError): string {
	const unit =
		error.code === "too-many-rows"
			? "rows"
			: error.code === "too-many-columns"
				? "columns"
				: "cells";
	return `${error.actual} ${unit}, over the ${error.limit} limit.`;
}

const reduceTable: Record<TableShapeLimitError["code"], string> = {
	"too-many-rows": "Remove rows",
	"too-many-columns": "Remove columns",
	"too-many-cells": "Reduce the table",
};

// Named once because it is both the visible label of the recovery command and
// the opening of the accessible name that says which refusal it belongs to.
// The command selects the offending cell, so it is named for where it goes.
const GO_TO_CELL = "Go to cell";

// Menu names that open with the command family and end with what it acts on.
// Each is named once so the family and its per-target names cannot drift.
const PANE_ACTIONS = "Pane actions";
const ROW_ACTIONS = "Row actions";
const COLUMN_ACTIONS = "Column actions";
const CELL_ACTIONS = "Cell actions";
const SELECT_ROW = "Select row";
const SELECT_COLUMN = "Select column";

// What follows a column's letter in the names built on it: what its header
// says and the type it expects. The letter is the index strip's visible label,
// so each of those names carries it (WCAG 2.5.3, Label in Name), and an empty
// header adds nothing beyond it.
function columnDescription(header: string, type: ExpectedColumnType): string {
	const expected = `expected type ${expectedColumnTypeLabels[type].toLowerCase()}`;
	return header.trim() === "" ? expected : `${header}, ${expected}`;
}

// A cell by what the grid shows: its row number and column letter.
function cellPosition(row: number, column: number): string {
	return `Row ${row + 2}, column ${columnLetter(column)}`;
}

// Parser reasons that only say the text can't be read yet. Under an import
// heading that already says so, they add nothing but a word for typing.
const restatesImportHeading: ReadonlySet<ParseIssue["code"]> = new Set([
	"empty-source",
	"json-invalid",
	"delimited-parse-error",
]);

// One name for source wrapping wherever it is chosen: the global default in
// Settings and a pane's own choice in its menu.
const WRAP_LINES = "Wrap lines";

// Every word a shortcut legend speaks or prints. `@tabelo/ui/lib/shortcut`
// owns the tokenizer and the glyphs; the words are copy and live here. Named
// before `copy` because a hint below speaks a chord through it, and exposed as
// `copy.keys` for the provider at the application root.
const KEYS: ShortcutKeyLabels = {
	spoken: {
		command: "Command",
		control: "Control",
		option: "Option",
		alt: "Alt",
		shift: "Shift",
		backspace: "Backspace",
		enter: "Enter",
		escape: "Escape",
		tab: "Tab",
		space: "Space",
		upArrow: "Up arrow",
		downArrow: "Down arrow",
		leftArrow: "Left arrow",
		rightArrow: "Right arrow",
		plus: "Plus",
		minus: "Minus",
	},
	// What a Windows or Linux keyboard prints on the key.
	printed: {
		control: "Ctrl",
		alt: "Alt",
		shift: "Shift",
		backspace: "Backspace",
		enter: "Enter",
		escape: "Esc",
		tab: "Tab",
		space: "Space",
	},
	spokenJoiner: " plus ",
};

// A file ending as a reader sees it, with its leading dot.
function fileExtension(extension: string): string {
	return `.${extension}`;
}

// Every way a picked file turns out not to be a backup reads the same.
const NOT_A_BACKUP = "That file isn't a Tabelo backup. Nothing was restored.";

function plural(count: number, one: string, many: string): string {
	return `${count} ${count === 1 ? one : many}`;
}

// A cell value shown the way a person could tell values apart: text in
// quotes, so an empty cell reads as "" and the number 35 is not taken for the
// text "35"; null, numbers, and booleans as they are.
function shownValue(value: CellValue): string {
	return isTextContent(value) ? JSON.stringify(cellText(value)) : String(value);
}

// What an escape sequence resolves to, named rather than shown: the character
// is the one thing the source view cannot draw there, which is why the sequence
// exists at all.
const escapeTargetNames: Record<string, string> = {
	" ": "a space",
	"\t": "a tab",
	"\n": "a line break",
	"|": "a pipe",
	"\\": "a backslash",
	"&": "an ampersand",
	"\u00a0": "a non-breaking space",
};

function escapeTarget(decoded: string): string {
	// A protected spelling restores text the format would otherwise have read as
	// its own notation.
	if (decoded.length > 1) return `the literal text ${decoded}`;
	const named = escapeTargetNames[decoded];
	if (named) return named;
	const codePoint = decoded.codePointAt(0);
	// Whitespace with no everyday name: say exactly which character it is, in
	// the notation anyone can look up.
	return codePoint === undefined
		? "nothing"
		: `the character U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`;
}

const cellTypeLabels = {
	// A string is called text wherever a person reads it (CONTEXT.md).
	string: "Text",
	number: "Number",
	boolean: "Boolean",
	null: "Null",
} as const satisfies Record<CellValueType, string>;

const expectedColumnTypeLabels = {
	text: "Text",
	number: "Number",
	boolean: "Boolean",
} as const satisfies Record<ExpectedColumnType, string>;

const views = {
	grid: {
		label: "Visual Table",
		description: "Cells you edit directly",
	},
	markdown: {
		label: "Markdown",
		description: "For READMEs and docs, alignment included",
	},
	csv: {
		label: "CSV",
		description: "Comma-separated, for data tools",
	},
	tsv: {
		label: "TSV",
		description: "Tab-separated, pastes into spreadsheets",
	},
	html: {
		label: "HTML Source",
		description: "A table element for web pages",
	},
	jira: {
		label: "Jira",
		description: "Jira wiki table syntax",
	},
	json: {
		label: "JSON",
		description: "An array of objects keyed by column name",
	},
	records: {
		label: "Records",
		description: "One titled bullet list per row",
	},
	"html-preview": {
		label: "Rendered Preview",
		description: "A formatted table for Word, Google Docs, Slack, and email",
	},
} as const;

function joinedPositions(values: readonly string[]): string {
	if (values.length <= 1) return values[0] ?? "";
	if (values.length === 2) return `${values[0]} and ${values[1]}`;
	return `${values.slice(0, -1).join(", ")}, and ${values.at(-1)}`;
}

// What formatting cannot reach, named in the plural a sentence about them
// needs. The labels stay the cell type names a person picks from, so the
// notice points at the same words the type choice shows.
const typedValueNouns = {
	number: "numbers",
	boolean: "booleans",
	null: "null values",
} as const satisfies Record<TypedValueType, string>;

function typedValues(types: readonly TypedValueType[]): string {
	return joinedPositions(types.map((type) => typedValueNouns[type]));
}

// Formats offered as a choice between them: "JSON", "Markdown or HTML Source".
function alternativeFormats(labels: readonly string[]): string {
	if (labels.length <= 2) return labels.join(" or ");
	return `${labels.slice(0, -1).join(", ")}, or ${labels.at(-1)}`;
}

function capitalized(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

function preconditionMessage(failure: PreconditionFailure): string {
	const columns = failure.columns?.map(columnLetter) ?? [];
	const columnSubject = columns.length
		? `${columns.length === 1 ? "column" : "columns"} ${joinedPositions(columns)}`
		: "the affected columns";

	switch (failure.code) {
		case "json-duplicate-header":
			return `JSON uses every header as a unique object key. Rename ${columnSubject} so no keys repeat.`;
		case "json-numeric-header":
			return `JSON reorders object keys written as whole numbers before other keys. Rename ${columnSubject} to preserve the table's column order.`;
		case "records-empty-first-header":
			return `Records titles every record with the first column's header. Name ${columnSubject} to use this view.`;
		case "records-duplicate-header":
			return `Records matches each bullet back to a column by its header. Rename ${columnSubject} so no headers repeat.`;
		default:
			break;
	}

	const rowSubject = failure.rows?.length
		? `${failure.rows.length === 1 ? "row" : "rows"} ${joinedPositions(failure.rows.map((index) => String(index + 2)))}`
		: "the affected rows";

	switch (failure.code) {
		case "records-empty-first-column":
			return `Records titles every record with the first column's value. Fill in ${rowSubject} to use this view.`;
		case "records-duplicate-first-column":
			return `Records titles every record with the first column's value. Make ${rowSubject} unique to use this view.`;
		default:
			break;
	}

	const locations: string[] = [];
	if (columns.length) {
		locations.push(
			`${columns.length === 1 ? "column" : "columns"} ${joinedPositions(columns)}`,
		);
	}
	if (failure.rows?.length) {
		const rows = failure.rows.map((index) => String(index + 2));
		locations.push(
			`${rows.length === 1 ? "row" : "rows"} ${joinedPositions(rows)}`,
		);
	}
	const subject = locations.length ? ` ${joinedPositions(locations)}` : "";
	return `This view can't represent${subject}. Correct the table to use this view.`;
}

export const copy = {
	agent: {
		connect: "Connect AI",
		// The menu command that opens the dialog above: a command that asks for
		// more before it acts ends in an ellipsis (#576).
		connectCommand: "Connect AI…",
		connectAction: "Connect",
		connected: "AI connected",
		paused: "AI paused",
		connecting: "Connecting…",
		pause: "Pause edits",
		resume: "Resume edits",
		disconnect: "Disconnect",
		descriptor: "Connection code",
		description: "Ask your AI to connect to Tabelo, then paste its code.",
		setupTitle: "First-time setup",
		// The Claude apps the local connector is set up for (#503, #536). Both
		// start the same local MCP connector; only how it is registered, and
		// how the app picks it up, differ. Claude is the only supported agent.
		setupClient: "AI app",
		setupClients: {
			claudeCode: {
				label: "Claude Code",
				requirements:
					"Run once in a terminal. Requires Git, Node.js 24+, pnpm and Claude Code. Tabelo stays online.",
				commands: `git clone ${product.repositoryUrl}.git\ncd tabelo\npnpm install\nclaude mcp add --scope user tabelo -- "$(node -p process.execPath)" "$PWD/apps/agent-bridge/src/index.ts"`,
				config: null,
				pair: "Start a new Claude Code session, then ask it to connect to Tabelo.",
			},
			claudeDesktop: {
				label: "Claude Desktop",
				requirements:
					"Run once in a terminal. Requires Git, Node.js 24+, pnpm and Claude Desktop. Tabelo stays online. The last two commands print the paths for the configuration.",
				commands: `git clone ${product.repositoryUrl}.git\ncd tabelo\npnpm install\nnode -p process.execPath\necho "$PWD/apps/agent-bridge/src/index.ts"`,
				config: `{\n  "mcpServers": {\n    "tabelo": {\n      "command": "/absolute/path/to/node",\n      "args": ["/absolute/path/to/tabelo/apps/agent-bridge/src/index.ts"]\n    }\n  }\n}`,
				pair: "Add the entry above to claude_desktop_config.json, replacing the two paths with the ones the last two commands printed. Restart Claude Desktop, then ask it to connect to Tabelo.",
			},
		},
		setupConfig: "Claude Desktop configuration",
		setupExisting:
			"Already installed? Skip the first three commands and run the rest from your Tabelo folder.",
		copyCommands: "Copy commands",
		commandsCopied: "Commands copied",
		copyCommandsFailed:
			"Couldn’t copy. Select the commands and copy them manually.",
		disclosure:
			"Your AI can read, edit, create and rename tables in this browser. Data may be shared with its provider.",
		connectedDescription:
			"Your AI is connected to this table library. Undo pauses its edits. You can disconnect at any time.",
		invalidDescriptor:
			"Paste the complete connection code from your AI, including the port and colon.",
		connectionFailed:
			"Couldn’t connect. Check that the local connector is running, request a fresh code, and allow local network access in your browser.",
		invalidResponse:
			"The connector sent an unsupported message. Disconnect and check that Tabelo and the connector are up to date.",
		sessionEnded:
			"The AI connection ended. Connect again to share the current table.",
		uncertain:
			"The connection ended before the result could be confirmed. Check the table before repeating the request.",
		tableUpdated: "Your AI updated the table.",
		libraryUpdated: "Your AI updated the table library.",
		workspaceUpdated: "Your AI updated the views.",
		conflict: "Your edits were kept. Your AI needs to read the table again.",
	},
	app: product,

	views,

	// The app menu's three section titles, in the order the menu reads: the
	// tables this browser holds, the one the workspace is showing, and the
	// workspace around it (owner, 2026-09-20).
	menuSections: {
		tables: "Tables",
		workspace: "Workspace",
	},

	// The app menu's footer line: what the product is and who owns it, on one
	// line beside the link to its source (owner, 2026-09-20).
	menuFooter: `${product.name} · ${product.copyright}`,

	cellTypes: {
		real: cellTypeLabels,
		expected: expectedColumnTypeLabels,
	},

	layouts: {
		single: { label: "One pane", description: "One view at a time" },
		columns: { label: "Two columns", description: "Side by side" },
		rows: { label: "Two rows", description: "Stacked" },
		"left-split": {
			label: "Split left",
			description: "Two stacked on the left, one tall on the right",
		},
		"right-split": {
			label: "Split right",
			description: "One tall on the left, two stacked on the right",
		},
		"top-split": {
			label: "Split top",
			description: "Two across the top, one wide below",
		},
		"bottom-split": {
			label: "Split bottom",
			description: "One wide on top, two across the bottom",
		},
		quad: { label: "Four panes", description: "All four views at once" },
	},

	panePositions: {
		full: "Full workspace",
		"top-full-width": "Top, full width",
		"bottom-full-width": "Bottom, full width",
		"left-full-height": "Left, full height",
		"right-full-height": "Right, full height",
		"top-left": "Top left",
		"top-right": "Top right",
		"bottom-left": "Bottom left",
		"bottom-right": "Bottom right",
	} satisfies Record<PanePositionId, string>,

	deleteTable: {
		// Named, because the table it deletes need not be the one on screen
		// (#554).
		title: (name: string) => `Delete ${name}?`,
		description:
			"Its rows, columns and views are deleted from this browser. This can't be undone.",
		confirm: "Delete table",
	},

	// A file of every table, kept outside the browser (#430).
	backup: {
		label: "Backup",
		description:
			"One file with every table in this browser. Restoring adds its tables beside the ones here and never replaces any. Settings are not included.",
		download: "Download backup",
		restore: "Restore backup",
		downloaded: (tables: number, skipped: number) =>
			skipped === 0
				? `Backup of ${plural(tables, "table", "tables")} downloaded.`
				: `Backup of ${plural(tables, "table", "tables")} downloaded. ${plural(skipped, "table", "tables")} that can't be read here were left out.`,
		restored: (tables: number) =>
			`${plural(tables, "table", "tables")} restored beside your tables.`,
		empty: "There is no table to back up.",
		failure: {
			"invalid-json": NOT_A_BACKUP,
			"not-a-backup": NOT_A_BACKUP,
			"future-version":
				"That backup comes from a newer version of Tabelo, so this one can't read it. Nothing was restored.",
			"invalid-table":
				"A table in that backup is damaged, so nothing was restored.",
			empty: "That backup holds no table. Nothing was restored.",
			"too-large":
				"That file is too large to be a backup this browser can keep.",
			"not-utf8": NOT_A_BACKUP,
			quota:
				"This browser has no room for those tables. Nothing was restored; free space by deleting tables you no longer need.",
			unavailable:
				"This browser isn't letting Tabelo save right now. Nothing was restored.",
			blocked:
				"Tabelo can't save until the storage problem shown on screen is resolved. Nothing was restored.",
		},
	},

	eraseEverything: {
		title: "Erase everything Tabelo stored?",
		description:
			"Every table, its layout, and your settings are deleted, and Tabelo starts as it did the first time. Nothing can be recovered.",
		confirm: product.eraseEverythingLabel,
	},

	// Asked when incoming JSON holds numbers a double cannot hold (#548).
	impreciseNumbers: {
		title: "Keep long numbers as text?",
		description: (key: string) =>
			`Some numbers, such as the one under "${key}", have more digits than a number can hold. As numbers they would be rounded; as text they keep every digit.`,
		asText: "Keep as text",
	},
	headerImport: {
		title: "Is row 1 a header row?",
		description: "Row 1 can hold column names or be the first data row.",
		asData: "Keep as data",
		asHeaders: "Use as header row",
		// The read-only corner of the incoming table under the question (#454).
		sample: "Incoming rows",
		rowNumber: (row: number) => `Row ${row}`,
		omitted: (rows: number, columns: number) => {
			const parts = [
				rows > 0 ? `${rows} more ${rows === 1 ? "row" : "rows"}` : null,
				columns > 0
					? `${columns} more ${columns === 1 ? "column" : "columns"}`
					: null,
			].filter((part) => part !== null);
			return `${parts.join(" and ")} not shown.`;
		},
	},

	appUpdate: {
		label: "Reload to update",
		description: "A new version is ready",
	},

	settings: {
		title: "Settings",
		command: "Settings…",
		description:
			"Choose how the Visual Table and every source view show your table. Your table doesn't change.",
		done: "Done",
		reset: "Reset to defaults",
		previewLabel: "Preview",
		preview: "Preview of a source view with the chosen settings",
		// In the preview's place when its code could not load (#422).
		previewUnavailable: "The preview couldn't load. Your settings still apply.",
		display: {
			label: "Source views",
		},
		visualTable: {
			label: views.grid.label,
		},
		booleanCheckboxes: {
			label: "Show true and false as checkboxes",
			description: "Click or press Space to switch a value",
		},
		wrap: {
			label: WRAP_LINES,
			description: "Long lines continue below instead of scrolling sideways",
		},
		spaceIndicators: {
			label: "Spaces",
			options: {
				none: { label: "Never", description: "Spaces aren't marked" },
				boundary: {
					label: "Around values",
					description: "Runs of spaces, and spaces at a value's edges",
				},
				trailing: {
					label: "At line ends",
					description: "Spaces at the end of a line",
				},
				all: { label: "Always", description: "Every space" },
			},
		},
		tabIndicators: {
			label: "Tabs",
			description: "An arrow where a tab separates values",
		},
		emptyValueIndicators: {
			label: "Empty values",
			description: "A word where a field holds nothing",
		},
		lineBreakIndicators: {
			label: "Line breaks",
			description: "A mark where a value continues on a new line",
		},
		lineBreakTags: {
			label: "Use <br> for line breaks in cells",
			description: "Markdown writes <br> instead of &#10;",
		},
		booleanMarks: {
			label: "Write true and false as checkmarks",
			description:
				"Markdown writes [x] and [ ], Jira (/) and (x), HTML checkboxes",
		},
		alignColumns: {
			label: "Align columns",
			description: "CSV, TSV, and Jira columns line up while lines don't wrap",
		},
		saveError:
			"Settings couldn't be saved. Allow browser storage or free some space, then try again.",
		// Shown while the stored settings are unreadable: a change applies, but
		// it is never what overwrites them.
		sessionOnly:
			"Your saved settings couldn't be read, so changes last until you close Tabelo. Replace saved settings to keep them.",
	},

	// One source pane's own answer to the four display settings (#276). Each
	// setting's first segment follows the default in Settings and names the
	// value it follows, so following and overriding read apart by name alone.
	paneDisplay: {
		command: "Display…",
		title: "Display",
		description: (label: string) =>
			`Choose how the ${label} pane shows its source. Default follows Settings; any other choice applies to this pane only.`,
		followDefault: (value: string) => `Default (${value})`,
		on: "On",
		off: "Off",
		useDefaults: "Use defaults",
		done: "Done",
	},

	workspace: {
		// The dialog is titled for what it holds; the command that opens it is a
		// verb like every other command.
		layout: "Layout",
		changeLayout: "Change layout…",
		layoutHint: "Choose how the open views are arranged",
		applyLayout: "Apply layout",
		changeView: "Change view",
		changeViewCommand: "Change view…",
		// A pane whose view failed while the rest of the app kept working. It
		// promises only what is true: the document and any pending draft live
		// in the store, not in the view that stopped.
		viewFailed:
			"This view ran into a problem and stopped. Your table and your unsaved text are safe.",
		reloadView: "Reload view",
		// A pane whose view's code never arrived, usually a dropped connection
		// (#419). Only loading the page again can fetch it, and that waits for
		// the session to be saved, so the promise holds.
		viewCodeUnavailable:
			"This view couldn't be loaded. Check your connection, then reload Tabelo. Your table and your unfinished edits are saved first.",
		reloadApp: "Reload Tabelo",
		changeViewHint: (label: string) =>
			`Choose the view shown in the ${label} pane`,
		movePane: "Move pane",
		movePaneCommand: "Move pane…",
		movePaneHint: (label: string) => `Choose where to move the ${label} pane`,
		moveDestination: "Pane position",
		destinationView: (label: string) => `Currently ${label}`,
		addView: "Add view",
		addViewCommand: "Add view…",
		closeView: "Close view",
		paneActions: PANE_ACTIONS,
		paneActionsFor: (label: string) => `${PANE_ACTIONS}: ${label}`,
		// A pane named by the view it shows, on screen and to assistive
		// technology alike.
		pane: (label: string) => `${label} pane`,
		readOnly: "Read-only",
		// The splitters move panes, not table columns or rows, so their names
		// say so while still telling the two directions apart.
		resizeColumns: "Resize side-by-side panes",
		resizeRows: "Resize stacked panes",
		zoom: (percent: number) => `Zoom ${percent}%`,
		zoomPercent: (percent: number) => `${percent}%`,
		zoomLabel: "Zoom",
		tableSize: (columns: number, rows: number) =>
			`${columns} ${columns === 1 ? "column" : "columns"} · ${rows} ${rows === 1 ? "row" : "rows"}`,
		zoomOut: "Zoom out",
		zoomIn: "Zoom in",
		resetZoom: "Reset zoom",
		// The item shows the current zoom, so its name carries it too (WCAG
		// 2.5.3, Label in Name).
		resetZoomFrom: (percent: string) => `Reset zoom, ${percent}`,
		wrapSource: WRAP_LINES,
		wrapAllColumns: "Wrap all columns",
		fitToPaneWidth: "Fit to pane width",
		fitColumnsToContent: "Fit columns to content",
		// The checked escape mode for a format's structural assistance (#297),
		// called smart editing wherever a person reads it (CONTEXT.md).
		structuralAssistance: "Smart editing",
		// Both halves of one piece of feedback: the pane header shows this and
		// the polite live region speaks it. How many occurrences the user has
		// gathered, out of how many the source holds.
		occurrencesSelected: (selected: number, total: number) =>
			`${selected} of ${total} ${total === 1 ? "match" : "matches"} selected`,
		// The pane header's passive status while this pane's text does not parse
		// and every other view still shows the last valid table (#557).
		draftNotSynced: "Not synced: unfinished edits",
	},

	find: {
		// The bar's own accessible name, and the label of the command that opens
		// it. One value, so the menu item and the surface it reveals cannot drift
		// apart.
		title: "Find and replace",
		// The same, for a read-only pane, whose bar finds and cannot replace.
		titleReadOnly: "Find",
		// Each field's label and its placeholder are the same word: the bar is
		// one dense row docked at the foot of its pane, so a visible label
		// beside every control would cost the width the field exists to have.
		query: "Find",
		replacement: "Replace with",
		matchCase: "Match case",
		// Replacing costs a second row, so it is asked for rather than assumed.
		showReplace: "Show replace",
		hideReplace: "Hide replace",
		selectAll: "Select every matching cell",
		// A source pane selects the matched text itself, not the cells behind
		// it, so its command says so (#429).
		selectAllText: "Select every match in the text",
		selectedText: (count: number) =>
			`${count} ${count === 1 ? "match" : "matches"} selected`,
		previous: "Previous match",
		next: "Next match",
		replace: "Replace match",
		replaceAll: "Replace every match",
		close: "Close find",
		// The count reads compactly on screen and in full when it is spoken. The
		// same number either way: one is a legend beside the controls, the other
		// is a sentence with no controls around it to give it context.
		count: (index: number, total: number) => `${index}/${total}`,
		position: (index: number, total: number) =>
			`${index} of ${total} ${total === 1 ? "match" : "matches"}`,
		// A source pane's caret can stand away from every match: the user
		// clicked elsewhere in the text. The total still holds, and there is no
		// position to claim.
		countUnplaced: (total: number) => `?/${total}`,
		positionUnplaced: (total: number) =>
			`${total} ${total === 1 ? "match" : "matches"}`,
		noMatches: "No matches",
		replaced: (count: number) =>
			`${count} ${count === 1 ? "match" : "matches"} replaced.`,
		nothingReplaced: "Nothing was replaced.",
	},

	disabled: {
		viewAlreadyOpen: (label: string) =>
			`${label} is already open in another pane.`,
		chooseAvailableView: "Choose an available view first.",
		layoutAlreadyApplied: "This layout is already applied.",
		layoutOnlyArrangement:
			"This number of views has only one arrangement. Add or close a view to change it.",
		viewAlreadyShown: "This view is already shown in this pane.",
		zoomMinimum: "Zoom is already at 50%.",
		zoomDefault: "Zoom is already at 100%.",
		paneDisplayFollowsDefaults: "This pane already follows every default.",
		zoomMaximum: "Zoom is already at 200%.",
		closeOnlyView: "At least one view must stay open.",
		moveOnlyView: "Add another view before moving this pane.",
		chooseMoveDestination: "Choose an available pane position first.",
		addViewMaximum: "Four views is the maximum. Close one to add another.",
		addViewNarrow: "A narrow window holds two views. Widen it to add another.",
		undo: "Nothing to undo.",
		redo: "Nothing to redo.",
		// Transposing swaps rows for columns, so a table inside every import
		// limit can come out beyond one. The reason names the shape it would make.
		transposeLimit: (error: ImportError) => {
			switch (error.code) {
				case "too-many-rows":
					return `Transposing would make ${error.actual} rows, over the ${error.limit} limit. Remove columns first.`;
				case "too-many-columns":
					return `Transposing would make ${error.actual} columns, over the ${error.limit} limit. Remove rows first.`;
				case "too-many-cells":
					return `Transposing would make ${error.actual} cells, over the ${error.limit} limit. Reduce the table first.`;
				default:
					return "This table can't be transposed.";
			}
		},
		// Insert and Duplicate at the size limit (#489). The reason names the
		// shape the command would make, as Transpose's does.
		growthLimit: (error: ImportError) => {
			switch (error.code) {
				case "too-many-rows":
					return `This would make ${error.actual} rows, over the ${error.limit} limit. Delete rows first.`;
				case "too-many-columns":
					return `This would make ${error.actual} columns, over the ${error.limit} limit. Delete columns first.`;
				case "too-many-cells":
					return `This would make ${error.actual} cells, over the ${error.limit} limit. Reduce the table first.`;
				default:
					return "The table can't grow any further.";
			}
		},
		noEmptyRowsOrColumns: "There are no blank rows or columns.",
		// An entirely empty table is left alone rather than reduced to nothing.
		tableHasNoContent: "The table has no content yet.",
		sourceNothingSelected: "Select some text first.",
		sourceReadOnly: "This view is read-only.",
		// A structural command in a source pane acts on the table row under the
		// caret, so text the table has not read back names no row (#255).
		sourceRowUnparsed: "Fix the text so it reads as a table first.",
		sourceRowOutside: "Put the caret in a table row first.",
		sourceCellOutside: "Put the caret in a table cell first.",
		// A copy keeps its column's header, and some formats key on headers.
		sourceDuplicateUnrepresentable:
			"This format needs every header to be unique, and a copy would repeat this one.",
		fitWrappedColumn: "Turn off Wrap text to fit this column.",
		columnAlreadyFitted: "This column already fits its content.",
		columnFitUnavailable: "This column can't be measured right now.",
		firstRow: "The selected row is already first.",
		lastRow: "The selected row is already last.",
		firstColumn: "The selected column is already first.",
		lastColumn: "The selected column is already last.",
		sortSingleRow: "Sorting needs at least two rows. Add a row first.",
		// A submenu whose rows are all disabled for different reasons (#497).
		// That happens only where the selection sits against several table edges
		// at once, and each row's remedy differs, so no one "how" sentence holds.
		submenuNothingApplies:
			"None of these commands applies to the current selection.",
		lastRemainingRow: "A table must keep at least one row.",
		lastRemainingColumn: "A table must keep at least one column.",
		headerRowRequired: "Every table keeps its header row.",
		// Inserting, moving, and pasting each need one place to act. A selection
		// holding several separate areas names several, so the action refuses
		// rather than picking one of them, and says how to make one: the modifier
		// click keeps areas separate even when they touch, which is exactly the
		// selection that lands a user here.
		singleAreaRequired:
			"Use Shift-click or drag to select one area instead of several.",
		singleCellRequired: "Select one data cell to change its type.",
		// The focus move stops at the same edges the arrow keys do, and says
		// which edge it is already sitting on rather than doing nothing.
		focusTopRow: "The focused cell is already in the top row.",
		focusLastRow: "The focused cell is already in the last row.",
		focusFirstColumn: "The focused cell is already in the first column.",
		focusLastColumn: "The focused cell is already in the last column.",
		noQuery: "Type something to find first.",
		// Both the step and the replace controls refuse for the same reason, so
		// they say the same thing rather than inventing two wordings for it.
		noMatchingCell: "No cell holds that text.",
		// The same refusal in a pane that searches its own text rather than cells.
		noMatchingText: "This view doesn't contain that text.",
		cellTypeConversion: (label: string) =>
			`This value can't be converted to ${label.toLowerCase()}.`,
		updateInProgress: "The update is already being applied.",
		// Formatting never converts a value (#306), so the reason names the step
		// that comes first.
		formatTypedValue: (types: readonly TypedValueType[], cells: number) =>
			`${capitalized(typedValues(types))} have no formatting. Change ${cells === 1 ? "the cell" : "the cells"} to ${cellTypeLabels.string} first.`,
		formatEmpty: "Type some text to format it.",
		formatUnavailable: "Inline code and images can't take this format.",
		linkSingleCell: "Select one cell to add a link.",
		imageSingleCell: "Select one cell to insert an image.",
		linkAroundImage: "A link can't contain an image. Select text only.",
		codecPrecondition: (failure: PreconditionFailure) =>
			preconditionMessage(failure),
	},

	source: {
		blocked: (failure: PreconditionFailure) => preconditionMessage(failure),
		// The placeholder standing where a source syntax holds an empty
		// field. Drawn in the annotation tone so it reads as an annotation rather
		// than as text the user typed. Defined in the core because Markdown's serializer
		// reserves room for it: see core/empty-value.ts.
		emptyValue: EMPTY_VALUE_PLACEHOLDER,
		// What a glyph drawn over an escape sequence stands for, said on hover.
		// The sequence is spelled out as the source writes it, so the reader can
		// match what the tooltip names against what the file holds.
		escapeSequence: (match: EscapeMatch) =>
			`${match.source} is an escape sequence for ${escapeTarget(match.decoded)}.`,
		issue: (issue: ParseIssue) => {
			let message: string;
			switch (issue.code) {
				case "empty-source":
					message = "Nothing to read yet.";
					break;
				case "markdown-table-incomplete":
					message =
						"A Markdown table needs a header row and a divider row below it.";
					break;
				case "markdown-divider-required":
					message = "The second line must be a divider like | --- | --- |.";
					break;
				case "markdown-divider-column-count":
					message = `The divider has ${issue.actual} columns but the header has ${issue.expected}.`;
					break;
				case "row-column-count":
					message = `Row ${issue.row} has ${issue.actual} ${issue.actual === 1 ? "cell" : "cells"}, the table has ${issue.expected} columns.`;
					break;
				case "jira-header-required":
					message =
						"A Jira table starts with a header row using || around each cell.";
					break;
				case "html-unavailable":
					message = "HTML can't be read in this environment.";
					break;
				case "html-table-required":
					message =
						"No <table> found yet. A table needs rows of <th> or <td> cells.";
					break;
				case "html-formatting-unsupported":
					message = `<${issue.tag}> formatting isn't supported, so its text is kept without it.`;
					break;
				case "html-linked-image-unsupported":
					message =
						"A link can't hold an image, so the image is kept without its link.";
					break;
				case "html-image-alt-required":
					message =
						'Every <img> needs alt text. Add an alt="..." that describes the image.';
					break;
				case "html-embedded-content-unsupported":
					message = `<${issue.tag}> can't be kept in a cell. Remove it or replace it with text.`;
					break;
				case "html-merged-cells-unsupported":
					message = `Row ${issue.row} has merged cells (rowspan or colspan), which a table here can't hold. Unmerge them, or repeat the value in each cell, and try again.`;
					break;
				case "table-too-large":
					message = `${overLimit(issue.exceeded)} ${reduceTable[issue.exceeded.code]} to update the table.`;
					break;
				case "json-invalid":
					message = "This isn't valid JSON yet.";
					break;
				case "json-rows-required":
					message = "JSON must be a non-empty array of rows.";
					break;
				case "json-row-object-required":
					message = "Each JSON row must be an object of column values.";
					break;
				case "json-header-required":
					message = "At least one JSON row must name a column.";
					break;
				case "json-scalar-cells-required":
					message =
						"Every JSON cell must be a string, number, boolean, or null.";
					break;
				case "json-number-not-finite":
					message = `The number under "${issue.key}" is too large to keep. Put it in quotes to keep it as text, or write a smaller number.`;
					break;
				case "json-number-imprecise":
					message = `The number under "${issue.key}" has more digits than a number can hold, so it would be rounded. Put it in quotes to keep its digits as text.`;
					break;
				case "delimited-unclosed-quote":
					message = "A quoted field isn't closed.";
					break;
				case "delimited-invalid-quote":
					message = "A quoted field contains an unexpected quote.";
					break;
				case "delimited-delimiter-undetected":
					message = "The column separator couldn't be detected.";
					break;
				case "delimited-field-count":
					message = "This row has a different number of fields.";
					break;
				case "delimited-parse-error":
					message = "This text couldn't be read yet.";
					break;
				case "records-title-required":
					message = "Each record starts with a title line like Header: Value.";
					break;
				case "records-title-mismatch":
					message =
						"Every record's title must use the same first column header.";
					break;
				case "records-bullet-required":
					message =
						"Each line after the title must be a bullet like - Header: Value.";
					break;
				case "records-unknown-column":
					message =
						"This bullet's header doesn't match a column from the first record.";
					break;
			}
			return issue.line === undefined
				? message
				: `Line ${issue.line}: ${message}`;
		},
	},

	actions: {
		openAppMenu: "Tabelo menu",
		openAppMenuWithUpdate: "Tabelo menu, update available",
		github: product.sourceLabel,
		// Opens the prefilled bug form on GitHub (#606).
		reportBug: product.reportBugLabel,
		privacy: product.privacyLabel,
		dismiss: "Dismiss",
		undo: "Undo",
		redo: "Redo",
		transposeTable: "Transpose table",
		// "Remove", not "Delete": the menu it sits in also deletes the table,
		// and the two should not read alike. Two words, like the commands
		// around it, with the accessible name below opening with them and
		// saying what is removed (WCAG 2.5.3, Label in Name), and the tooltip
		// saying when there is nothing to remove (owner, 2026-09-20).
		deleteEmptyRowsAndColumns: "Remove blanks",
		deleteEmptyRowsAndColumnsDescription:
			"Remove blanks: blank rows and columns",
		insertRowsAbove: (count: number) =>
			`Insert ${count === 1 ? "row" : "rows"} above`,
		insertRowsBelow: (count: number) =>
			`Insert ${count === 1 ? "row" : "rows"} below`,
		insertColumnsLeft: (count: number) =>
			`Insert ${count === 1 ? "column" : "columns"} left`,
		insertColumnsRight: (count: number) =>
			`Insert ${count === 1 ? "column" : "columns"} right`,
		duplicateRows: (count: number) =>
			`Duplicate ${count === 1 ? "row" : "rows"}`,
		duplicateColumns: (count: number) =>
			`Duplicate ${count === 1 ? "column" : "columns"}`,
		deleteRows: (count: number) => `Delete ${count === 1 ? "row" : "rows"}`,
		deleteColumns: (count: number) =>
			`Delete ${count === 1 ? "column" : "columns"}`,
		clear: "Clear contents",
		moveUp: "Move up",
		moveDown: "Move down",
		moveLeft: "Move left",
		moveRight: "Move right",
		fill: "Fill",
		// The menu path that replaces the removed four-key focus chord. Named
		// for what it preserves, because that is the whole reason to reach for
		// it instead of an arrow key.
		moveFocus: "Move focus, keep selection",
		moveFocusUp: "Move focus up",
		moveFocusDown: "Move focus down",
		moveFocusLeft: "Move focus left",
		moveFocusRight: "Move focus right",
		fillUp: "Fill up",
		fillDown: "Fill down",
		fillLeft: "Fill left",
		fillRight: "Fill right",
		alignLeft: "Align left",
		alignCenter: "Align center",
		alignRight: "Align right",
		alignDefault: "No alignment",
		alignment: "Alignment",
		// Sorting reorders the table itself rather than the view, so the labels
		// say what the rows do and never suggest a sort that stays applied. Each
		// direction is named by the column's expected type (#470), which is
		// carried rather than read from the cells, and generically when no column
		// is resolved, such as a caret outside every cell.
		sortLabel: (direction: SortDirection, type?: ExpectedColumnType) =>
			sortLabels[type ?? "none"][direction],
		// The submenu holding both, in the grid's column menu and in a source
		// pane's, where it sorts by the column under the caret.
		sort: "Sort",
		expectedType: "Expected type",
		cellType: "Cell type",
		edit: "Edit",
		move: "Move",
		copy: "Copy",
		cut: "Cut",
		paste: "Paste",
		// Source-view text commands, offered by its context menu (#234).
		selectAllText: "Select all",
		selectNextOccurrence: "Select next match",
		rowActions: ROW_ACTIONS,
		rowActionsFor: (row: string) => `${ROW_ACTIONS}: ${row}`,
		columnActions: COLUMN_ACTIONS,
		columnActionsFor: (
			header: string,
			column: number,
			type: ExpectedColumnType,
		) =>
			`${COLUMN_ACTIONS}: Column ${columnLetter(column)}, ${columnDescription(header, type)}`,
		// The cell menu acts on the selection, so it is named for the cell the
		// selection's focus is on, as the row and column menus are named for
		// theirs.
		cellActionsFor: (row: number, column: number) =>
			`${CELL_ACTIONS}: ${cellPosition(row, column)}`,
		copySource: "Copy source",
		copyFormattedTable: "Copy formatted table",
		downloadTable: "Download table",
		copyTable: "Copy table",
		// The commands that open the two dialogs above (#576).
		downloadTableCommand: "Download table…",
		copyTableCommand: "Copy table…",
		openTable: "Open table",
		tableOptionsNamed: (name: string) => `Options for ${name}`,
		download: "Download",
		cancel: "Cancel",
		renameTable: "Rename table",
		renameTableCommand: "Rename table…",
		// Named for the table it acts on, because every row in the list carries
		// this command and the name is what tells them apart (owner, 2026-09-20).
		renameTableNamed: (name: string) => `Rename ${name}`,
		duplicateTable: "Duplicate table",
		importFile: "Import file",
		newTable: "New table",
		// Every table's row carries rename and delete, so both are named after
		// the table they act on and neither has a general form left to say
		// (owner, 2026-09-20).
		deleteTableNamed: (name: string) => `Delete ${name}`,
		selectRow: SELECT_ROW,
		selectColumn: SELECT_COLUMN,
		fitColumnToContent: "Fit column to content",
		setColumnWidth: "Set column width…",
		wrapColumnText: "Wrap text",
		// Offered on the first data row and the first data column only, which is
		// the axis each one pins, so the label says what it does rather than
		// which row or column it would reach from somewhere else.
		pinFirstRow: "Keep this row visible",
		pinFirstColumn: "Keep this column visible",
		editHeader: "Rename column",
		// The Visual Table's Format group (#306): five marks as one segmented
		// row of icons, each named in full, then the two commands that need a
		// dialog.
		format: "Format",
		bold: "Bold",
		italic: "Italic",
		underline: "Underline",
		strikethrough: "Strikethrough",
		code: "Inline code",
		link: "Link…",
		image: "Image…",
		// The command that sits beside a choice its codec has refused. The
		// refusal already says what is wrong; this takes the user to the cell.
		goToCell: GO_TO_CELL,
	},

	typedEditing: {
		choiceTitle: "Choose how to store this value",
		choiceDescription: (
			type: ExpectedColumnType,
			input: string,
			converted: string,
		) =>
			`${JSON.stringify(input)} is valid ${expectedColumnTypeLabels[type].toLowerCase()} input and converts to ${JSON.stringify(converted)}. Keep it as text to store exactly what you typed.`,
		invalidTitle: "Value doesn't match the expected type",
		invalidDescription: (type: ExpectedColumnType, input: string) =>
			`${JSON.stringify(input)} isn't a valid ${expectedColumnTypeLabels[type].toLowerCase()}. Keep editing it or keep it as text.`,
		keepEditing: "Keep editing",
		keepAsText: "Keep as text",
		convertTo: (type: ExpectedColumnType) =>
			`Convert to ${expectedColumnTypeLabels[type].toLowerCase()}`,
	},

	tableName: {
		label: "Table name",
		description: "Used for downloads and the browser tab",
		confirm: "Rename",
		empty: "Enter a table name.",
		tooLong: "Use 120 characters or fewer.",
		unchanged: "Enter a different table name.",
		duplicate: "Another table already has this name.",
		saveError:
			"The table name couldn't be saved. Allow browser storage or free some space, then try again.",
	},

	// Confirming a Cell type change that replaces a value (#371). Values are
	// shown by shownValue, so the reader can tell text from other types.
	cellTypeChange: {
		title: (label: string) => `Change this cell to ${label.toLowerCase()}?`,
		fillsEmpty: (after: CellValue) =>
			`The empty cell becomes ${shownValue(after)}.`,
		losesOriginal: (
			before: CellValue,
			after: CellValue,
			back: CellValue | null,
		) =>
			back === null
				? `${shownValue(before)} becomes ${shownValue(after)}. Changing the type back can't bring ${shownValue(before)} back.`
				: `${shownValue(before)} becomes ${shownValue(after)}. Changing the type back gives ${shownValue(back)}, not ${shownValue(before)}.`,
		confirm: "Change type",
	},

	// Changing a column's expected type converts its cells (#392). When some
	// cells can't reach the new type without losing their value, it asks first
	// and says how many; the rest convert.
	columnTypeChange: {
		title: (label: string) =>
			`Change the expected type to ${label.toLowerCase()}?`,
		description: (count: number, label: string) =>
			count === 1
				? `1 cell can't become ${label.toLowerCase()} without losing its value. It keeps its value and type, and every other cell converts.`
				: `${count} cells can't become ${label.toLowerCase()} without losing their value. They keep their value and type, and every other cell converts.`,
		confirm: "Convert the rest",
	},

	// Transposing moves the first column into the header row, which holds text
	// only. When that column holds numbers, true/false values, or nulls, it
	// asks first and says how many (#235).
	transposeTypedValues: {
		title: "Transpose the table?",
		description: (count: number) =>
			count === 1
				? "1 value in the first column will become text, because the header row holds text only."
				: `${count} values in the first column will become text, because the header row holds text only.`,
		confirm: "Transpose anyway",
	},

	// Typing a column's exact width (#370). Widths are rem, the unit the width
	// announcements already speak, so the number here and the one read out
	// after a keyboard resize are the same number.
	columnWidth: {
		dialogTitle: (column: string) => `Column ${column} width`,
		description: (min: number, max: number, fallback: number) =>
			`A width from ${min} to ${max} rem. The default is ${fallback} rem.`,
		label: "Width in rem",
		// Both the note under the field and the reason Use default is off.
		atDefault: "This column already has the default width.",
		useDefault: "Use default",
		confirm: "Set width",
		unchanged: "Enter a different width.",
		notANumber: "Enter a number, for example 12.",
		tooSmall: (min: number) => `Use ${min} rem or more.`,
		tooLarge: (max: number) => `Use ${max} rem or less.`,
	},

	// The link and image dialogs of the Visual Table (#306). An address is kept
	// exactly as typed; the hints say which ones open or load.
	link: {
		addTitle: "Add link",
		editTitle: "Edit link",
		text: "Text",
		address: "Address",
		addressHint: "https, http, or mailto: addresses open.",
		remove: "Remove link",
		confirm: "Save",
		textRequired: "Enter the text to show.",
		addressRequired: "Enter an address.",
		unchanged: "Change the text or the address first.",
	},

	image: {
		addTitle: "Add image",
		editTitle: "Edit image",
		address: "Address",
		addressHint: "Only https images load.",
		alt: "Alternative text",
		altHint: "Describes the image for anyone who can't see it.",
		insert: "Insert",
		save: "Save",
		remove: "Remove image",
		addressRequired: "Enter an address.",
		altRequired: "Describe the image.",
		unchanged: "Change the address or the alternative text first.",
	},

	addView: {
		title: "Add view",
		// Says where the pane will land, because the control that opened this is
		// on one particular edge and the answer differs per edge.
		hint: (edge: SplitEdge, paneLabel: string) =>
			edge === "bottom"
				? `The new view opens below the ${paneLabel}`
				: `The new view opens to the right of the ${paneLabel}`,
		view: "View",
	},

	download: {
		savesAs: (filename: string) => `Saves as ${filename}`,
		copiesAs: (format: string) => `Copies the table as ${format}`,
		copyAsFormat: (format: string) => `Copy as ${format}`,
		fileExtension,
		downloadAs: (extension: string) => `Download ${fileExtension(extension)}`,
		format: "File format",
		// Copy table writes no file, so its chooser names the group without the
		// word and shows no extension (owner, #581).
		copyFormat: "Format",
		options: "Options",
		// Output-only choices, listed by the id the codec declares.
		option: (id: OutputOptionId) =>
			id === "includeFirstColumnName"
				? "Include column name in titles"
				: "Include empty values",
		optionHint: (id: OutputOptionId) =>
			id === "includeFirstColumnName"
				? 'Each record title starts with it, like "Name: Ingrid"'
				: "A field with no value prints an empty bullet instead of being left out",
		invalidDraft:
			"Your unfinished edits aren't valid yet. The download uses the last valid table.",
		copyDraft: "Copy source",
		// Said before a file in a format that cannot spell inline structure is
		// written, when the table holds some (#306).
		plainProjection:
			"This format doesn't keep formatting. Link addresses are left out, and images become their alt text.",
		// The other losses the chooser discloses (#431), each naming only what
		// the table holds and, when a format keeps it, which one to choose.
		// Nothing here says a format keeps more than the one property named.
		typedValuesLost: (
			types: readonly TypedValueType[],
			alternatives: readonly string[],
		) =>
			alternatives.length > 0
				? `This format doesn't keep the types of ${typedValues(types)}. Choose ${alternativeFormats(alternatives)} to keep them.`
				: `This format doesn't keep the types of ${typedValues(types)}.`,
		alignmentLost: (alternatives: readonly string[]) =>
			alternatives.length > 0
				? `This format doesn't keep column alignment. Choose ${alternativeFormats(alternatives)} to keep it.`
				: "This format doesn't keep column alignment.",
	},

	empty: {
		newTableTitle: "New table",
		// The surface is named by the product, which is what it introduces.
		title: product.name,
		// Said once, on first sight: what the product is, who made it, and where
		// its source lives (#362). The same words reach the HTML shell at build
		// time, so a reader without JavaScript and a search engine see them too.
		intro: `${product.description}.`,
		credit: product.creditLabel,
		source: product.sourceLabel,
		privacy: product.privacyLabel,
		emptyAction: "Start with an empty table",
		emptyDetail: (columns: number) => `${columns} columns, ready to type`,
		pasteAction: "Paste a table",
		pasteDetail: "From a spreadsheet, web page, or text editor",
		importDetail: (extensions: readonly string[]) =>
			extensions.map(fileExtension).join(", "),
		previewTitle: "No rows yet",
		previewBody: "Add a row to see the formatted table here",
	},

	status: {
		// The state a choice carries beside its label when it can't be chosen.
		inUse: "In use",
		// A dialog whose code never arrived, usually a dropped connection on a
		// first visit (#559). Only loading the page again can fetch it.
		dialogUnavailable:
			"This window couldn't be loaded. Check your connection, then reload Tabelo.",
		// Fit columns to pane width (#404), which measures the pane as it runs.
		fitColumnsUnavailable: "The pane couldn't be measured.",
		fitColumnsUnchanged: "The columns already fit the pane.",
		// Fit columns to content (#467).
		fitContentUnchanged: "The columns already fit their content.",
		// Said once the library reaches the size where one menu stops being
		// comfortable to read (#403). Nothing is refused: storage holds far more.
		largeLibrary: "You have 10 tables or more. The list now scrolls.",
		// The mark on the table the workspace is showing, beside a check the
		// colour is not the only cue for (owner, 2026-09-20).
		openTable: "Open",
		tableCreated: (name: string) => `${name} created.`,
		tableOpened: (name: string) => `${name} opened.`,
		tableDeleted: (name: string) => `${name} deleted.`,
		unavailable: "Unavailable",
		columnWidth: (column: string, rem: number) =>
			`Column ${column} width ${Number.parseFloat(rem.toFixed(2))} rem.`,
		columnWidthMinimum: (column: string) =>
			`Column ${column} is already at its minimum width.`,
		columnWidthMaximum: (column: string) =>
			`Column ${column} is already at its maximum width.`,
		cellsFilled: (count: number) =>
			`${count} ${count === 1 ? "cell" : "cells"} filled.`,
		// Spoken after typing over several selected cells, which writes the value
		// into every one of them while only the edited cell shows it happen.
		cellsSet: (count: number) =>
			`${count} ${count === 1 ? "cell" : "cells"} set.`,
		seriesFilled: (count: number) =>
			`${count} ${count === 1 ? "cell" : "cells"} continued as a series.`,
		rowsSorted: (count: number) =>
			`${count} ${count === 1 ? "row" : "rows"} sorted.`,
		// A table already in that order was sorted, and nothing moved. Saying so
		// is the difference between a quiet success and a command that looks
		// broken.
		rowsAlreadySorted: "The rows are already in this order.",
		loading: "Loading…",
		// Shown while a saved table's views load at startup (#420).
		restoringTable: "Loading your table…",
		// Spoken after a Format command, since a mark changes nothing a screen
		// reader would otherwise announce.
		formatApplied: (format: string, on: boolean) =>
			on ? `${format} applied.` : `${format} removed.`,
		linkNotOpened:
			"This address doesn't open from Tabelo. Only web and email addresses do.",
		noLinkHere: "There's no link here to open.",
	},

	notices: {
		// A mark applied over a selection that also held typed values: the text
		// was formatted, and this says what was left and how to reach it.
		formatSkipped: (types: readonly TypedValueType[], cells: number) =>
			`Skipped ${plural(cells, "cell", "cells")}: ${typedValues(types)} have no formatting. Change ${cells === 1 ? "it" : "them"} to ${cellTypeLabels.string} first.`,
		// Whole-table commands report in a notice rather than the status line,
		// because the notice is also where their Undo is offered (#235).
		tableTransposed: "Table transposed",
		// A table edit replaced a source pane's text that did not parse yet. The
		// text is kept in history, and the notice's Undo brings it back (#557).
		draftReplaced: (view: string) =>
			`Unfinished ${view} edits were replaced. Undo brings them back.`,
		// Said after Duplicate table, which opens the copy: the name tells the
		// reader which table the workspace now shows.
		tableDuplicated: (source: string, name: string) =>
			`${name} created from ${source}.`,
		tableNotDuplicated: (source: string) =>
			`${source} couldn't be read, so it wasn't duplicated.`,
		emptyRowsAndColumnsDeleted: (rows: number, columns: number) => {
			const parts = [
				rows > 0 ? `${rows} blank ${rows === 1 ? "row" : "rows"}` : "",
				columns > 0
					? `${columns} blank ${columns === 1 ? "column" : "columns"}`
					: "",
			].filter((part) => part !== "");
			return `${parts.join(" and ")} removed`;
		},
		pendingPaneAction: (kind: "view" | "close") =>
			kind === "close"
				? "These edits aren't valid yet. Fix them, or discard them to close the view."
				: "These edits aren't valid yet. Fix them, or discard them to change views.",
		discardPaneAction: (kind: "view" | "close") =>
			kind === "close" ? "Discard and close" : "Discard and change",
		// The message says what went wrong and what to do; the detail line
		// says what did not happen, the same for every refusal.
		importError: (error: ImportError): string => {
			switch (error.code) {
				case "invalid-format": {
					// The first reason the parser gave says what to change. A file
					// is not being typed, so a reason that only says the text is
					// not valid yet repeats the heading: it gives way to where the
					// problem starts, when the parser knows (#575).
					const [first] = error.issues;
					const heading = `Not valid ${views[error.format].label}.`;
					if (!first) return heading;
					if (restatesImportHeading.has(first.code)) {
						return first.line === undefined
							? heading
							: `${heading} The problem starts on line ${first.line}.`;
					}
					return `${heading} ${copy.source.issue(first)}`;
				}
				case "too-many-rows":
				case "too-many-columns":
				case "too-many-cells":
					return `${overLimit(error)} ${reduceTable[error.code]} and try again.`;
				case "payload-too-large":
					return "Over the 1 MB limit. Use less data and try again.";
				case "not-utf8":
					return "This file isn't UTF-8. Save it as UTF-8 and try again.";
				case "empty":
					return "Nothing to import.";
			}
		},
		importUnchanged: "Your table is unchanged.",
		// A read that kept the text and left something behind (#306). The
		// detail line is each reason the parser gave, said once.
		importWarnings: "Imported with changes.",
		copied: (scope: CopyScope) =>
			scope === "source"
				? "Source copied"
				: scope === "preview"
					? "Formatted table copied"
					: scope === "format"
						? "Table copied"
						: "Copied",
		// A menu Cut whose target changed while the clipboard write was pending
		// copies and removes nothing (#409); saying only "Copied" read as a
		// finished cut (#486).
		cutCancelled: (scope: "selection" | "source") =>
			scope === "source"
				? "Copied, but nothing was cut: the text changed first. Cut again to remove it."
				: "Copied, but nothing was cut: the table changed first. Cut again to remove it.",
		// Tabelo cannot grant itself clipboard permission, so the recovery is
		// always the keyboard. It stays available because a trusted key press
		// never needs the permission the button does.
		// The app knows which keyboard the user has, so it names one key rather
		// than offering both spellings of the same shortcut.
		clipboardReadFailed: `Paste was blocked. Use ${modShortcut("V")} instead.`,
		clipboardWriteFailed: (scope: CopyScope) =>
			scope === "source"
				? `Copy was blocked. Select the text and use ${modShortcut("C")}.`
				: scope === "preview"
					? `Copy was blocked. Select the table and use ${modShortcut("C")}.`
					: // A format copy is document-level, so there may be no pane showing
						// the text the user asked for. The recovery has to name the pane
						// first, rather than telling them to select something absent.
						scope === "format"
						? `Copy was blocked. Open the format in a pane and use ${modShortcut("C")}.`
						: `Copy was blocked. Select the cells and use ${modShortcut("C")}.`,
		clipboardEmpty: "Nothing on the clipboard",
		storageUnavailable:
			"Browser storage is unavailable. Download a copy before closing.",
		storageQuota: "Browser storage is full. Download a copy before closing.",
		// One sentence per reason, because "saved by a newer Tabelo" and
		// "damaged" set opposite expectations: only the first means the data is
		// probably intact. Each also says what the download is, since the file
		// is the saved data as it was found and cannot be imported as a table.
		// Three reasons rather than four since the historical schemas went
		// (owner, 2026-09-20): nothing is carried forward any more.
		savedTableUnreadable: {
			"future-version":
				"This table was saved by a newer version and can't be opened here. The saved data is untouched.",
			"current-schema-invalid":
				"The saved table is damaged and couldn't be opened. The saved data is untouched.",
			"invalid-json":
				"The saved table is damaged and couldn't be read. The saved data is untouched.",
		},
		savedLibraryUnreadable: {
			"future-version":
				"Your table library was saved by a newer version and can't be opened here. The index and table data are untouched.",
			"current-schema-invalid":
				"The saved table library is damaged. The index and table data are untouched.",
			"invalid-json":
				"The saved table library couldn't be read. The index and table data are untouched.",
		},
		recoveryFileNote:
			"Download original saves that data exactly as found, for recovery by hand. It isn't a table to import.",
		// The same reasons for the Settings payload. Nothing in the table is
		// at risk, so each says what is in use instead.
		savedSettingsUnreadable: {
			"future-version":
				"Your settings were saved by a newer version and can't be read here. Defaults are in use, and the saved settings are untouched.",
			"current-schema-invalid":
				"The saved settings are damaged and couldn't be read. Defaults are in use, and the saved settings are untouched.",
			"invalid-json":
				"The saved settings are damaged and couldn't be read. Defaults are in use, and the saved settings are untouched.",
		},
		settingsRecoveryFileNote:
			"Download original saves them exactly as found. Changes last until you close Tabelo unless you replace them.",
		replaceSavedSettings: "Replace saved settings",
		replacedSavedSettings: "Saved settings replaced. The original was kept.",
		storageRecoveryUnavailable: "No recovery copy: storage is unavailable.",
		storageRecoveryQuota: "No recovery copy: storage is full.",
		// The fill already happened and the table is correct as it stands. This
		// offers the other reading of the same selection; it never says the
		// repeat was a mistake.
		// A formatted table open in a view that shows it as text (#306).
		plainProjection: (views: readonly string[]) =>
			`${joinedPositions(views)} ${views.length === 1 ? "shows" : "show"} formatting, links, and images as plain text.`,
		plainProjectionDetail:
			"Editing a cell there removes its formatting. Cells you don't change keep theirs.",
		fillSeriesOffer:
			"The selected numbers were repeated. Continue them as a series?",
		fillSeries: "Continue series",
		keepCopiedValues: "Keep repeated",
		fillSeriesUnavailable: (refusal: FillSeriesRefusal) => {
			switch (refusal) {
				case "stale":
				case "nothing-to-extend":
					return "The table has changed. Fill again to continue the numbers.";
				case "not-representable":
					return "The series would run past the numbers this table can hold.";
				case "expected-type":
					return "These cells expect true or false, not numbers.";
				default:
					return "These cells can no longer continue as a series.";
			}
		},
		downloadCopy: "Download a copy",
		// Another tab saved this table or the library (#543). Saving here
		// stopped, so nothing this tab still holds overwrites the newer copy.
		changedInAnotherTab:
			"This table changed in another tab, so changes here are no longer saved. Download a copy to keep them, then reload.",
		reloadLatest: "Reload",
		downloadOriginal: "Download original",
		replaceSavedData: "Replace saved data",
		replacedSavedData: "Saved data replaced. The original was kept.",
		updateCheckFailed: "Couldn't check for an update. Try again later.",
		updateFailed: "Couldn't update. Reload and try again.",
		// Reload Tabelo refuses to leave the page while the session can't be
		// stored, since the reload would lose it (#419).
		reloadBlocked:
			"Couldn't reload, because your table couldn't be saved first. It stays open here.",
	},

	a11y: {
		opensInNewTab: "(opens in a new tab)",
		// A link in the grid is not a tab stop, so it says how it opens (#306).
		gridLinkOpens: `${spokenShortcut("Mod", KEYS)} click to open`,
		grid: "Table editor",
		workspace: "Workspace",
		notices: "Notices",
		headerRow: "Row 1",
		paneInteractHint: "Press Enter to interact, Escape to exit.",
		enteredPane: "Entered pane. Press Escape to exit.",
		paneAdded: (label: string) => `${label} pane added`,
		// Which pane, and which way. Four controls all called "Add view" would
		// name nothing: the direction is the whole content of the choice. It
		// opens with the band's visible words, so the name contains the label.
		addViewAt: (edge: SplitEdge, paneLabel: string) =>
			edge === "bottom"
				? `Add view below the ${paneLabel}`
				: `Add view to the right of the ${paneLabel}`,
		rowNumber: (index: number) => `Row ${index + 2}`,
		// The visible number is part of the name, as it is for every data row
		// (WCAG 2.5.3, Label in Name).
		selectHeaderRow: `${SELECT_ROW}: Header row 1`,
		selectRowNamed: (row: string) => `${SELECT_ROW}: ${row}`,
		// Opens with the letter the control shows (WCAG 2.5.3, Label in Name).
		selectColumnNamed: (
			header: string,
			column: number,
			type: ExpectedColumnType,
		) =>
			`${SELECT_COLUMN} ${columnLetter(column)}: ${columnDescription(header, type)}`,
		columnLetter,
		// Header cells name themselves after what they contain, because that name
		// is what a screen reader reads out as the context for every cell beneath
		// or beside them. A column with an empty header falls back to its letter
		// from the index strip, so the announcement is never silent without
		// inventing content that would serialize into the document.
		columnHeader: (header: string, column: number) =>
			header.trim() === "" ? columnLetter(column) : header,
		// Read after a cell value it qualifies, so it opens with its own comma
		// and stays lowercase.
		cellTypeQualifier: (type: CellValueType) =>
			`, type ${cellTypeLabels[type].toLowerCase()}`,
		expectedColumnType: (type: ExpectedColumnType) =>
			`Expected type ${expectedColumnTypeLabels[type].toLowerCase()}`,
		// A boolean cell's checkbox (#483). Its state says only checked or
		// not, so its name says which column it answers for, as the header
		// names it. The row is left to the table's own structure, which
		// already conveys position, as for every other cell (#498).
		booleanCell: (header: string, column: number) =>
			header.trim() === "" ? columnLetter(column) : header,
		// The editor that opens inside a cell is a control, not a cell, so it
		// names itself by position rather than borrowing the cell's value.
		// Columns go by the letters of the index strip, as everywhere else.
		cellEditor: (row: number, column: number) => cellPosition(row, column),
		cellEditorWithType: (row: number, column: number, type: CellValueType) =>
			`${cellPosition(row, column)}, type ${cellTypeLabels[type].toLowerCase()}`,
		headerEditor: (header: string, column: number) =>
			`Rename ${header.trim() === "" ? `column ${columnLetter(column)}` : header}`,
		// A list can refuse more than one choice at a time, and every recovery
		// command in it reads "Go to cell". The refused choice is what tells them
		// apart, so it ends the accessible name while the visible label opens it.
		goToCellFor: (label: string) => `${GO_TO_CELL} for ${label}`,
		sourceEditor: (format: string) => `${format} source`,
		preview: "Formatted table",
		// Said about content in a cell rather than shown beside it, so the text a
		// reader sees, searches, and copies stays the cell's own (#306).
		inertLink:
			"Not opened from Tabelo. Only web and email addresses open as links.",
		imageNotShown:
			"Image not shown. Only https images load, and this one didn't.",
		blockedView: "Why this view is unavailable",
		failedView: "Why this view stopped",
		selectionSummary: (rows: number, columns: number) =>
			rows === 1 && columns === 1
				? "1 cell selected"
				: `${plural(rows, "row", "rows")} by ${plural(columns, "column", "columns")} selected`,
		// A selection holding several separate areas has no single extent to
		// read out, so the summary states the total instead: how many columns,
		// how many rows, or how many areas when the areas are not one shape.
		multiSelectionSummary: (
			scope: "row" | "column" | "area",
			total: number,
		): string => {
			const noun =
				scope === "column" ? "column" : scope === "row" ? "row" : "area";
			return `${total} ${noun}${total === 1 ? "" : "s"} selected`;
		},
		fillHandle: "Fill selected cells",
		// Spoken, so the chord is named the way the user's keyboard names it.
		fillHandleHint: `Drag to repeat the selection, or press ${spokenShortcut("Mod+Alt", KEYS)} with an arrow key.`,
	},

	keys: KEYS,

	shortcuts: {
		find: "Mod+F",
		undo: "Mod+Z",
		redo: "Mod+Shift+Z",
		// The four insert actions form one symmetric family: the modifier picks
		// the axis, Mod for rows and Alt for columns, and Shift chooses the
		// preceding side. Every one stays inside the three-key limit that
		// docs/design-system/9-accessibility.md sets for the whole product.
		addRowBelow: "Mod+Enter",
		addRowAbove: "Mod+Shift+Enter",
		addColumnRight: "Alt+Enter",
		addColumnLeft: "Alt+Shift+Enter",
		edit: "Enter",
		clear: "Backspace",
		deleteStructure: "Mod+Backspace",
		copy: "Mod+C",
		cut: "Mod+X",
		paste: "Mod+V",
		selectAll: "Mod+A",
		selectNextOccurrence: "Mod+D",
		// Alt keeps these clear of Mod+plus, Mod+minus, and Mod+0, which belong to
		// the browser and stay the way to scale the whole interface.
		zoomOut: "Mod+Alt+-",
		resetZoom: "Mod+Alt+0",
		zoomIn: "Mod+Alt++",
		editHeader: "F2",
		// Named arrow keys rather than bare glyphs: the legend renders the same
		// arrow either way, and only the named form carries a spoken label.
		fillUp: "Mod+Alt+ArrowUp",
		fillDown: "Mod+Alt+ArrowDown",
		fillLeft: "Mod+Alt+ArrowLeft",
		fillRight: "Mod+Alt+ArrowRight",
		// The grid has reordered rows and columns on Alt+arrow since it grew a
		// keyboard path at all. These legends advertise that binding; they do
		// not add a second one.
		moveUp: "Alt+ArrowUp",
		moveDown: "Alt+ArrowDown",
		moveLeft: "Alt+ArrowLeft",
		moveRight: "Alt+ArrowRight",
		// Inline formatting in the Visual Table (#306).
		bold: "Mod+B",
		italic: "Mod+I",
		underline: "Mod+U",
		strikethrough: "Mod+Shift+S",
		code: "Mod+Shift+M",
		link: "Mod+K",
		// While a cell is being edited: opens the link at the caret.
		openLink: "Mod+Enter",
	},
} as const;
