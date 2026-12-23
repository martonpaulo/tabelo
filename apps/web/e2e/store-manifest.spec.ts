import type { APIRequestContext } from "@playwright/test";
import { expect, test } from "./fixtures";

// #628: the manifest the browser installs from, and a store package is made
// from, as the built site serves it, icons included.

interface ManifestImage {
	readonly src: string;
	readonly sizes?: string;
	readonly type?: string;
	readonly purpose?: string;
}

// The width and height a served PNG declares in its header chunk.
async function servedPngSize(
	request: APIRequestContext,
	url: string,
): Promise<string> {
	const response = await request.get(url);
	expect(response.ok(), url).toBe(true);
	const bytes = await response.body();
	expect(bytes.subarray(1, 4).toString("latin1"), url).toBe("PNG");
	return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
}

test("the manifest serves every image at the size it declares", async ({
	page,
	request,
}) => {
	await page.goto("/");
	const href = await page.locator('link[rel="manifest"]').getAttribute("href");
	const manifestUrl = new URL(href ?? "", page.url());
	const manifest = (await (await request.get(manifestUrl.href)).json()) as {
		id?: unknown;
		icons: ManifestImage[];
		screenshots: ManifestImage[];
	};
	// The identity is stated, not left for each browser to compute.
	expect(typeof manifest.id).toBe("string");

	// A square PNG of 512 pixels for any use, which PWABuilder builds the
	// Windows images from, and a maskable one.
	const icons = manifest.icons.filter((icon) => icon.type === "image/png");
	expect(
		icons.some(
			(icon) =>
				icon.sizes === "512x512" && (icon.purpose ?? "any").includes("any"),
		),
	).toBe(true);
	expect(icons.some((icon) => icon.purpose?.includes("maskable"))).toBe(true);

	expect(manifest.screenshots.length).toBeGreaterThan(0);
	for (const image of [...manifest.icons, ...manifest.screenshots]) {
		if (image.type !== "image/png") continue;
		const url = new URL(image.src, manifestUrl).href;
		expect(await servedPngSize(request, url), url).toBe(image.sizes);
	}
});

// Chromium reports the identity it keeps for the installed app. On the build
// before #628, whose manifest had no `id`, it reported the start URL (measured
// on 985a410 with Chromium 161). The explicit `id` must keep exactly that.
test("Chromium keeps the identity installed copies already have", async ({
	page,
	baseURL,
}) => {
	await page.goto("/");
	const session = await page.context().newCDPSession(page);
	const { manifest } = (await session.send("Page.getAppManifest", {})) as {
		manifest?: { id?: string; startUrl?: string };
	};
	const startUrl = new URL(new URL(baseURL ?? "").pathname, baseURL).href;
	expect(manifest?.startUrl).toBe(startUrl);
	expect(manifest?.id).toBe(startUrl);
});
