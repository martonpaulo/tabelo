import type { ManifestOptions } from "vite-plugin-pwa";
import { product } from "./copy/product";
import { THEME_COLOR } from "./preferences/contract";

// The pictures the install dialog and a store listing show (#628). Each is a
// file in `public/screenshots/`, drawn from the built app by
// `pnpm -C apps/web store-screenshots`, which reads this list for the names.
// 1920x1080 meets the Microsoft Store's desktop minimum of 1366x768
// (https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images)
// and Chromium's rule that a wide screenshot is wider than it is tall.
export const SCREENSHOT_WIDTH = 1920;
export const SCREENSHOT_HEIGHT = 1080;

export const storeScreenshots = [
	{
		name: "grid-and-markdown",
		label: product.screenshotLabels.gridAndMarkdown,
	},
	{ name: "four-views", label: product.screenshotLabels.fourViews },
	{ name: "html-and-preview", label: product.screenshotLabels.htmlAndPreview },
	{ name: "table-library", label: product.screenshotLabels.tableLibrary },
] as const;

export type StoreScreenshotName = (typeof storeScreenshots)[number]["name"];

export function screenshotPath(name: StoreScreenshotName): string {
	return `screenshots/${name}.png`;
}

// Names from the W3C list the manifest specification points to
// (https://github.com/w3c/manifest/wiki/Categories). The store's own category
// is chosen in Partner Center and is not read from here.
const CATEGORIES = ["productivity", "utilities"];

// Everything the web app manifest says except the icons, which
// `pwa-assets.config.ts` owns and the plugin adds.
//
// `id` is the identity a browser keeps for an installed copy. Before #628 the
// manifest had none, and then the identity is the start URL itself
// (https://www.w3.org/TR/appmanifest/#id-member, "Set manifest["id"] to
// manifest["start_url"]"). An explicit `id` is resolved against the start
// URL's origin, so the base path, which is the start URL, resolves to exactly
// the identity every installed copy already has. Any other value would make
// browsers treat the next manifest as a second, separate app.
export function createWebManifest(base: string): Partial<ManifestOptions> {
	return {
		id: base,
		name: product.name,
		short_name: product.name,
		description: product.description,
		// The installed application and its splash wear the only palette the
		// product has.
		theme_color: THEME_COLOR,
		background_color: THEME_COLOR,
		start_url: base,
		scope: base,
		display: "standalone",
		// Stated rather than left to the default, which it equals: PWABuilder
		// lists a missing orientation among its recommendations.
		orientation: "any",
		lang: "en",
		dir: "ltr",
		categories: CATEGORIES,
		screenshots: storeScreenshots.map(({ name, label }) => ({
			src: screenshotPath(name),
			sizes: `${SCREENSHOT_WIDTH}x${SCREENSHOT_HEIGHT}`,
			type: "image/png",
			form_factor: "wide",
			label,
		})),
	};
}
