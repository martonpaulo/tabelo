import { describe, expect, it } from "vitest";
import { product } from "./copy/product";
import { BUG_FORM_TEMPLATE, reportBugUrl } from "./report-bug";

describe("reportBugUrl", () => {
	const system =
		"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/141.0.0.0 Safari/537.36";
	const url = new URL(reportBugUrl(system));

	it("opens the new-issue page of this repository", () => {
		expect(`${url.origin}${url.pathname}`).toBe(
			`${product.repositoryUrl}/issues/new`,
		);
	});

	it("opens the shared bug form", () => {
		expect(url.searchParams.get("template")).toBe(BUG_FORM_TEMPLATE);
	});

	it("prefills the product's title prefix and the system field", () => {
		expect(url.searchParams.get("title")?.startsWith(product.name)).toBe(true);
		expect(url.searchParams.get("system")).toBe(system);
	});

	it("fills only the shared fields it knows", () => {
		expect([...url.searchParams.keys()].sort()).toEqual([
			"system",
			"template",
			"title",
		]);
	});
});
