// Product identity is build-time and runtime copy. Keeping it framework-free
// lets the HTML shell, manifest, and interface share one owner.
const author = {
	name: "Marton Paulo",
	url: "https://martonpaulo.com",
} as const;

const repositoryUrl = "https://github.com/martonpaulo/tabelo";

// Command names the privacy page mentions. The interface reads them from here
// too, so the page cannot name a command the menu calls something else.
const reportBugLabel = "Report a bug";
const eraseEverythingLabel = "Erase everything";

// The public privacy page at `/privacy/` (#628, #618), built into its own HTML file
// at build time. Every sentence describes what the code does today: storage
// is `persistence/` and `preferences/`, the only socket is `agent/`, the
// cache is the service worker's precache, and `scripts/conventions.py`
// refuses any other network or storage API. A change to one of those changes
// this text in the same commit.
const privacy = {
	title: "Privacy",
	documentTitle: "Privacy | Tabelo",
	description:
		"What Tabelo stores, where it keeps it, and what goes over the network",
	intro:
		"Tabelo has no account, no server of its own, no analytics and no cookies. What you type stays on your computer.",
	updated: "Last changed on 2026-12-23.",
	back: "Back to Tabelo",
	sections: [
		{
			heading: "What Tabelo stores",
			items: [
				"Your tables: their names, cells and columns, the views you arranged, and edits you have not finished.",
				"The list of your tables, and which one is open.",
				"Your settings.",
				"A copy of saved data that Tabelo could not read, so that it is not lost.",
			],
			paragraphs: [
				"All of it is in this browser's local storage for this site, on your computer. Each entry starts with “tabelo.”. Nothing is copied to a server.",
			],
		},
		{
			heading: "Offline use",
			paragraphs: [
				"On the first visit, the browser saves Tabelo's own files (its code, styles, font and logo) in its cache, so that Tabelo opens without a connection. That cache holds no table.",
			],
		},
		{
			heading: "What goes over the network",
			items: [
				"Your browser downloads Tabelo's files from table.martonpaulo.com, which GitHub Pages serves over HTTPS. As for any website, GitHub receives each request, with your IP address and your browser's description.",
				"Your browser checks the same site for a newer version of Tabelo. The check sends nothing about your tables.",
				"An image in a cell, given as an https address, is loaded from that address when it is shown. That server receives the request, but not the address of the page.",
				`Links open only when you select them. ${reportBugLabel} opens a form on GitHub that already holds your browser's description. Nothing is sent until you submit that form.`,
			],
			link: {
				label: "GitHub's privacy statement",
				href: "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement",
			},
		},
		{
			heading: "Files and the clipboard",
			paragraphs: [
				"Tabelo reads a file only when you choose one to import or to restore, and writes one only when you download a table or a backup. It reads the clipboard only when you paste, and writes to it only when you copy or cut.",
			],
		},
		{
			heading: "Connecting an AI",
			paragraphs: [
				"This is off until you turn it on. When you paste a connection code, Tabelo connects to a connector that runs on your own computer, at 127.0.0.1. The AI app that started the connector can then read, edit, create, open and rename the tables in this browser, but not delete them. That app may send what it reads to its provider, under the provider's terms.",
				"The connection code is kept in memory only. You can disconnect from the app menu at any time.",
			],
		},
		{
			heading: "Installed as an app",
			paragraphs: [
				"Installed as an app, Tabelo is this same site in its own window, so everything on this page applies. Its storage belongs to the browser that runs it.",
			],
		},
		{
			heading: "Deleting your data",
			paragraphs: [
				`Delete a table from the app menu. ${eraseEverythingLabel}, in Settings, removes every table and setting that Tabelo stored. Clearing this site's data in your browser does the same. There is no other copy, so nothing can be recovered afterwards.`,
			],
		},
		{
			heading: "Questions",
			paragraphs: [
				`Tabelo is made by ${author.name}. Ask a question or report a problem on GitHub.`,
			],
			link: {
				label: "Tabelo's issues on GitHub",
				href: `${repositoryUrl}/issues`,
			},
		},
	],
} as const;

export const product = {
	name: "Tabelo",
	tagline: "Edit one table in every view, always in sync",
	author,
	copyright: `© 2026 ${author.name}`,
	repositoryUrl,
	creditLabel: "Made by",
	sourceLabel: "View source on GitHub",
	// The shared title pattern of the owner's sites (#373, #618): ` | ` between parts,
	// the product first on its home page, and no owner name on a product site.
	// After the name comes the search phrase people type (#377).
	documentTitle: "Tabelo | Table editor for Markdown, CSV, JSON and more",
	// No closing period: the static intro appends its own sentence end.
	description:
		"Edit one table as a visual grid or as Markdown, CSV, TSV, HTML, Jira, JSON or Records, every view kept in sync, entirely in your browser",
	socialCardAlt:
		"Tabelo: edit one table in every view. The JSON, Markdown and Table panes of one table of cities, with the same cell, Lisbon, lit in all three.",
	openGraphType: "website",
	twitterCard: "summary_large_image",
	// What each picture in the web app manifest shows (#628), in its order.
	screenshotLabels: {
		gridAndMarkdown:
			"One table in the visual grid and as Markdown, side by side and in sync",
		fourViews: "The same table as a grid, CSV, JSON and Records at once",
		htmlAndPreview: "HTML source and a formatted preview beside the grid",
		tableLibrary: "Every table stays in this browser, listed in the app menu",
	},
	privacyLabel: "Privacy",
	// What `/.well-known/security.txt` names (RFC 9116, #618): the owner's
	// public address for this source, and the policy GitHub shows from
	// SECURITY.md.
	securityContact: "mailto:info+tabelo@martonpaulo.com",
	securityPolicyUrl: `${repositoryUrl}/security/policy`,
	reportBugLabel,
	eraseEverythingLabel,
	privacy,
} as const;

export const DEFAULT_TABLE_NAME = "Untitled table";
export function tableDocumentTitle(tableName: string): string {
	return `${tableName} | ${product.name}`;
}
