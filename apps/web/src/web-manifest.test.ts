import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
	createWebManifest,
	SCREENSHOT_HEIGHT,
	SCREENSHOT_WIDTH,
	screenshotPath,
	storeScreenshots,
} from "./web-manifest";

const ORIGIN = "https://table.martonpaulo.com";
const publicDir = new URL("../public/", import.meta.url);

// The image reader the icon generator itself draws with.
const sharp = createRequire(
	createRequire(import.meta.url).resolve("@vite-pwa/assets-generator/config"),
)("sharp");

// The width and height a PNG file declares in its header chunk.
function pngSize(path: string): { width: number; height: number } {
	const bytes = readFileSync(new URL(path, publicDir));
	const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
	expect([...bytes.subarray(0, 8)]).toEqual(signature);
	return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

// The identity a browser gives the app, by the W3C "process the id member"
// steps (https://www.w3.org/TR/appmanifest/#id-member): the start URL when
// `id` is absent or unusable, otherwise `id` parsed against the start URL's
// origin, same origin only, without its fragment.
function identity(startUrl: URL, id: unknown): string {
	if (typeof id !== "string" || id === "") return startUrl.href;
	let parsed: URL;
	try {
		parsed = new URL(id, startUrl.origin);
	} catch {
		return startUrl.href;
	}
	if (parsed.origin !== startUrl.origin) return startUrl.href;
	parsed.hash = "";
	return parsed.href;
}

describe("the web app manifest", () => {
	// Before #628 the manifest had no `id`, so every installed copy carries the
	// start URL as its identity. Adding `id` must resolve to that same URL, or
	// browsers and the store package would treat Tabelo as a second app.
	// Checked at the root the site is served from and at a subpath build.
	it.each(["/", "/tabelo/"])(
		"keeps the identity installed copies already have, at base %s",
		(base) => {
			const manifest = createWebManifest(base);
			const manifestUrl = new URL(`${base}manifest.webmanifest`, ORIGIN);
			const startUrl = new URL(manifest.start_url ?? "", manifestUrl);
			const before = identity(startUrl, undefined);
			expect(identity(startUrl, manifest.id)).toBe(before);
			expect(before).toBe(new URL(base, ORIGIN).href);
		},
	);

	// What a store package and listing read from the manifest: PWABuilder's
	// required and recommended members and the W3C members the listing uses.
	// The icons are added by the PWA plugin from pwa-assets.config.ts and are
	// checked below as files.
	it("has every member the store package and listing read", () => {
		const manifest = createWebManifest("/");
		for (const member of [
			"id",
			"name",
			"short_name",
			"description",
			"start_url",
			"scope",
			"display",
			"orientation",
			"lang",
			"dir",
			"theme_color",
			"background_color",
		] as const) {
			expect(manifest[member], member).toBeTruthy();
		}
		expect(manifest.display).toBe("standalone");
		expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
		expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i);
		expect(manifest.categories?.length).toBeGreaterThan(0);
		expect(manifest.screenshots?.length).toBe(storeScreenshots.length);
		for (const screenshot of manifest.screenshots ?? []) {
			expect(screenshot.label).toBeTruthy();
			expect(screenshot.form_factor).toBe("wide");
			expect(screenshot.type).toBe("image/png");
		}
	});

	it("declares each screenshot at the size of its file", () => {
		const manifest = createWebManifest("/");
		for (const { name } of storeScreenshots) {
			const src = screenshotPath(name);
			const declared = manifest.screenshots?.find(
				(screenshot) => screenshot.src === src,
			);
			expect(declared?.sizes).toBe(`${SCREENSHOT_WIDTH}x${SCREENSHOT_HEIGHT}`);
			expect(pngSize(src)).toEqual({
				width: SCREENSHOT_WIDTH,
				height: SCREENSHOT_HEIGHT,
			});
		}
	});

	// The Microsoft Store's desktop minimum, from its screenshot rules.
	it("meets the store's minimum screenshot size", () => {
		expect(SCREENSHOT_WIDTH).toBeGreaterThanOrEqual(1366);
		expect(SCREENSHOT_HEIGHT).toBeGreaterThanOrEqual(768);
	});

	// PWABuilder builds every Windows image from one square PNG of 512 pixels
	// or more, and the maskable one is what an installed icon may crop.
	it("ships the 512-pixel PNG icons the package is built from", () => {
		expect(pngSize("pwa-512x512.png")).toEqual({ width: 512, height: 512 });
		expect(pngSize("maskable-icon-512x512.png")).toEqual({
			width: 512,
			height: 512,
		});
	});

	// Apple and Android cut these two to their own shape and fill transparency
	// with their own colour, so the amber plate must reach every edge, opaque,
	// with nothing but plate outside the area each platform promises to show:
	// the maskable safe zone is a circle of 80% of the width
	// (https://www.w3.org/TR/appmanifest/#icon-masks) (#632).
	it.each([
		["maskable-icon-512x512.png", 0.4],
		["apple-touch-icon-180x180.png", 0.47],
	])("fills %s with the plate outside its safe area", async (path, reach) => {
		const { data, info } = await sharp(fileURLToPath(new URL(path, publicDir)))
			.ensureAlpha()
			.raw()
			.toBuffer({ resolveWithObject: true });
		const outside = new Set<string>();
		for (let y = 0; y < info.height; y++) {
			for (let x = 0; x < info.width; x++) {
				const dx = x + 0.5 - info.width / 2;
				const dy = y + 0.5 - info.height / 2;
				if (Math.hypot(dx, dy) <= reach * info.width) continue;
				const at = (y * info.width + x) * 4;
				outside.add([...data.subarray(at, at + 4)].join(" "));
			}
		}
		expect([...outside]).toEqual(["245 165 36 255"]);
	});
});
