import { product } from "./copy/product";

// The shared bug form of the owner's public repositories (martonpaulo/workbench#2406):
// GitHub fills a form field from the query parameter named as its `id`
// (https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue#creating-an-issue-from-a-url-query).
// Only what the product knows goes in, never personal data, and the reporter
// reviews the form before sending it. There is no `version`: Tabelo is
// unversioned, so the deployed site is always the current version.
export const BUG_FORM_TEMPLATE = "bug_report.yml";

// `system` is the browser's own description of itself, such as
// `navigator.userAgent`, passed in so this stays a pure function.
export function reportBugUrl(system: string): string {
	const query = new URLSearchParams({
		template: BUG_FORM_TEMPLATE,
		title: `${product.name}: `,
		system,
	});
	return `${product.repositoryUrl}/issues/new?${query.toString()}`;
}
