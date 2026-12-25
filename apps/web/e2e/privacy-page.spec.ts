import type { Page } from "@playwright/test";
import { copy } from "@/copy/copy";
import { product } from "@/copy/product";
import { expect, test } from "./fixtures";
import { TabeloPage } from "./helpers";

// #628: the public privacy page is a document of its own at `/privacy/`, not a
// path the application normalizes away, and it opens without a connection.

function privacyHeading(page: Page) {
	return page.getByRole("heading", { level: 1, name: product.privacy.title });
}

test("the privacy page is a static document that links back", async ({
	page,
	request,
	baseURL,
}) => {
	const base = new URL(baseURL ?? "").pathname;
	const response = await request.get(`${base}privacy/`);
	expect(response.status()).toBe(200);
	expect(response.headers()["content-type"]).toContain("text/html");
	expect(await response.text()).not.toContain("<script");

	await page.goto(`${base}privacy/`);
	await expect(privacyHeading(page)).toBeVisible();
	// The application would have replaced a deep path with its own.
	expect(new URL(page.url()).pathname).toBe(`${base}privacy/`);
	await page.getByRole("link", { name: product.privacy.back }).click();
	await expect(page).toHaveURL(new URL(base, baseURL).href);
});

test("the welcome surface and the app menu link the privacy page", async ({
	page,
	baseURL,
}) => {
	const privacy = `${new URL(baseURL ?? "").pathname}privacy/`;
	await page.goto("/");
	const welcome = page.getByRole("region", { name: copy.empty.title });
	await expect(
		welcome.getByRole("link", { name: copy.empty.privacy }),
	).toHaveAttribute("href", privacy);

	const tabelo = new TabeloPage(page);
	await tabelo.dismissWelcome();
	const menu = await tabelo.openAppMenu();
	await expect(
		menu.getByRole("menuitem", { name: copy.actions.privacy }),
	).toHaveAttribute("href", privacy);
});

test("the privacy page and the application open offline", async ({
	page,
	context,
	baseURL,
}) => {
	const base = new URL(baseURL ?? "").pathname;
	await page.goto("/");
	await page.getByRole("region", { name: copy.empty.title }).waitFor();
	// The worker caches the site on install. With prompt registration it does
	// not take over the page that installed it, only the next load.
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
	});
	await page.reload();
	await expect
		.poll(() =>
			page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
		)
		.toBe(true);

	await context.setOffline(true);
	await page.goto(`${base}privacy/`);
	await expect(privacyHeading(page)).toBeVisible();
	await page.goto(base);
	await expect(
		page.getByRole("region", { name: copy.empty.title }),
	).toBeVisible();
	await context.setOffline(false);
});
