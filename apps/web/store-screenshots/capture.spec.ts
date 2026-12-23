import { fileURLToPath } from "node:url";
import { expect, type Page, test } from "@playwright/test";
import { copy } from "@/copy/copy";
import { documentFromMatrix } from "@/core/document";
import { samplePeopleMatrix } from "@/core/sample-data";
import type { CellValue, ExpectedColumnType } from "@/core/types";
import {
	CURRENT_VERSION,
	LIBRARY_KEY,
	LIBRARY_VERSION,
	tableKey,
} from "@/persistence/schema";
import { getView } from "@/views/registry";
import type { ViewId } from "@/views/types";
import {
	type StoreScreenshotName,
	screenshotPath,
	storeScreenshots,
} from "@/web-manifest";
import {
	applyLayout,
	createDefaultWorkspace,
	type LayoutId,
} from "@/workspace/layout";

// Draws each picture `storeScreenshots` names from the built app (#628), with
// the project's synthetic people only. Run it after a visible change:
// `pnpm -C apps/web store-screenshots`, then look at every file before
// committing it.

interface SeededTable {
	readonly name: string;
	readonly matrix: CellValue[][];
	readonly expectedTypes?: readonly ExpectedColumnType[];
	readonly layout: LayoutId;
	readonly views: readonly ViewId[];
}

interface Scene {
	readonly tables: readonly SeededTable[];
	// A cell of the active table to select, as [row, column] of the body.
	readonly select?: readonly [number, number];
	readonly openMenu?: boolean;
}

const people = samplePeopleMatrix();
// The roster declares its age column a number; the table says so too.
const team: Omit<SeededTable, "layout" | "views"> = {
	name: "Team",
	matrix: people,
	expectedTypes: ["text", "text", "text", "number"],
};
const otherTables: readonly SeededTable[] = [
	{
		name: "Cities",
		matrix: people.map(([name, city]) => [city ?? "", name ?? ""]),
		layout: "single",
		views: ["grid"],
	},
	{
		name: "Roles",
		matrix: people.map(([name, , role]) => [role ?? "", name ?? ""]),
		layout: "single",
		views: ["grid"],
	},
];

const scenes: Record<StoreScreenshotName, Scene> = {
	"grid-and-markdown": {
		tables: [{ ...team, layout: "columns", views: ["grid", "markdown"] }],
		select: [1, 1],
	},
	"four-views": {
		tables: [
			{ ...team, layout: "quad", views: ["grid", "csv", "json", "records"] },
		],
		select: [1, 1],
	},
	"html-and-preview": {
		tables: [
			{
				...team,
				layout: "right-split",
				views: ["grid", "html", "html-preview"],
			},
		],
	},
	"table-library": {
		tables: [
			{ ...team, layout: "columns", views: ["grid", "markdown"] },
			...otherTables,
		],
		openMenu: true,
	},
};

// The stored payloads the app reads on start, written before the first
// navigation. The first table is the active one.
async function seed(page: Page, tables: readonly SeededTable[]): Promise<void> {
	const entries = tables.map((table, index) => {
		const panes = applyLayout(table.layout).map((pane, paneIndex) => ({
			...pane,
			view: table.views[paneIndex] ?? "grid",
		}));
		const workspace = {
			...createDefaultWorkspace(),
			layout: table.layout,
			panes,
			activePaneId: panes[0]?.id ?? "",
		};
		const id = `store-table-${index + 1}`;
		return {
			id,
			mark: index + 1,
			key: tableKey(id),
			payload: JSON.stringify({
				version: CURRENT_VERSION,
				name: table.name,
				document: documentFromMatrix(table.matrix, {
					headerRow: true,
					expectedTypes: table.expectedTypes,
				}),
				workspace,
				draft: null,
			}),
		};
	});
	await page.addInitScript(
		({ libraryKey, index, entries }) => {
			if (localStorage.getItem(libraryKey) !== null) return;
			localStorage.setItem(libraryKey, JSON.stringify(index));
			for (const entry of entries)
				localStorage.setItem(entry.key, entry.payload);
		},
		{
			libraryKey: LIBRARY_KEY,
			index: {
				version: LIBRARY_VERSION,
				tables: entries.map(({ id, mark }) => ({ id, mark })),
				activeId: entries[0]?.id ?? null,
			},
			entries: entries.map(({ key, payload }) => ({ key, payload })),
		},
	);
}

for (const { name } of storeScreenshots) {
	test(name, async ({ page }) => {
		const scene = scenes[name];
		await seed(page, scene.tables);
		await page.goto("/");

		const views = scene.tables[0]?.views ?? [];
		for (const view of views) {
			const pane = page.getByRole("region", {
				name: copy.workspace.pane(getView(view).label),
			});
			await expect(pane).toBeVisible();
			if (getView(view).kind === "source")
				await expect(pane.locator(".cm-content").first()).toBeVisible();
		}
		if (scene.select) {
			const [row, column] = scene.select;
			await page.locator(`[data-cell="${row}:${column}"]`).click();
		}
		if (scene.openMenu) {
			await page
				.getByRole("button", { name: copy.actions.openAppMenu })
				.click();
			await expect(page.getByRole("menu")).toBeVisible();
		}
		await page.mouse.move(0, 0);
		await page.evaluate(() => document.fonts.ready);

		await page.screenshot({
			path: fileURLToPath(
				new URL(`../public/${screenshotPath(name)}`, import.meta.url),
			),
			animations: "disabled",
			caret: "hide",
		});
	});
}
