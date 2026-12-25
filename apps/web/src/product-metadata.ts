import { product } from "./copy/product";

type ProductMetadataOptions = {
	basePath: string;
	siteOrigin?: string;
	buildSha?: string;
};

// JSON inside a <script> block is not attribute content: escaping quotes there
// would corrupt it. Only "<" can end the block early, so that is what is hidden.
function escapeJsonLd(value: unknown): string {
	return JSON.stringify(value).replaceAll("<", "\\u003c");
}

function escapeHtmlAttribute(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

// What the page says before the application mounts: the product, what it is,
// who made it, and where its source lives. A crawler that does not run
// JavaScript reads this, and a visitor sees it for the moment before the app
// replaces it (#362). Built from the same product copy as the interface.
export function createStaticIntro(basePath: string): string {
	const heading = escapeHtmlAttribute(`${product.name}: ${product.tagline}`);
	const description = escapeHtmlAttribute(product.description);
	const author = escapeHtmlAttribute(product.author.name);
	const link = (href: string, label: string) =>
		`<a href="${escapeHtmlAttribute(href)}" class="text-foreground underline underline-offset-2">${escapeHtmlAttribute(label)}</a>`;
	return [
		`<main class="mx-auto max-w-xl p-6 text-muted-foreground text-sm leading-relaxed">`,
		`<h1 class="mb-2 font-semibold text-base text-foreground">${heading}</h1>`,
		`<p>${description}.</p>`,
		`<p class="mt-4 text-xs">${escapeHtmlAttribute(product.creditLabel)} ${link(product.author.url, author)} · ${link(product.repositoryUrl, product.sourceLabel)} · ${link(privacyPagePath(basePath), product.privacyLabel)}</p>`,
		"</main>",
	].join("");
}

// Where the privacy page is served: `privacy/index.html` beside the shell, at
// the shared site path `/privacy/` (#618), which GitHub Pages and Vite both
// answer, and which the address without its slash redirects to.
export function privacyPagePath(basePath: string): string {
	return `${basePath}privacy/`;
}

// The body of the public privacy page (#628), in the static introduction's
// look: the same column, type and link style, so the two documents Tabelo
// serves without its application read as one site. Built from the product
// copy at build time, so it needs no script and opens offline from the
// precache like the shell does. The page text is selectable, unlike the
// editor's chrome.
function createPrivacyPage(basePath: string): string {
	const { privacy } = product;
	const text = escapeHtmlAttribute;
	// Each link stands on its own line, so it gets the 1.5rem target the
	// welcome surface's links reach the same way (WCAG 2.5.8).
	const link = (href: string, label: string) =>
		`<a href="${text(href)}" class="inline-block py-1 text-foreground underline underline-offset-2">${text(label)}</a>`;
	const sections = privacy.sections.map((section) => {
		const parts = [
			`<h2 class="mb-2 font-semibold text-foreground">${text(section.heading)}</h2>`,
		];
		if ("items" in section)
			parts.push(
				`<ul class="list-disc space-y-1 pl-5">${section.items.map((item) => `<li>${text(item)}</li>`).join("")}</ul>`,
			);
		if ("paragraphs" in section)
			for (const paragraph of section.paragraphs)
				parts.push(`<p class="mt-2">${text(paragraph)}</p>`);
		if ("link" in section)
			parts.push(
				`<p class="mt-2">${link(section.link.href, section.link.label)}</p>`,
			);
		return `<section class="mt-6">${parts.join("")}</section>`;
	});
	return [
		`<main class="mx-auto max-w-xl select-text p-6 text-muted-foreground text-sm leading-relaxed">`,
		`<p class="mb-6 text-xs">${link(basePath, privacy.back)}</p>`,
		`<h1 class="mb-2 font-semibold text-base text-foreground">${text(privacy.title)}</h1>`,
		`<p>${text(privacy.intro)}</p>`,
		...sections,
		`<p class="mt-8 text-xs">${text(privacy.updated)}</p>`,
		"</main>",
	].join("");
}

// The head tags the privacy page shares with the shell: the charset, the
// Content-Security-Policy, the viewport, the theme colour, the stylesheet, the
// icons and the manifest. The shell's title, description, sharing metadata,
// scripts and preloads describe the application, so they stay out.
const SHARED_HEAD_TAG =
	/^<(?:meta (?:charset|http-equiv="Content-Security-Policy"|name="viewport"|name="theme-color")|link rel="(?:stylesheet|icon|apple-touch-icon|manifest)")/;

// The whole privacy page (#628), from the finished index.html. Reading the
// built head rather than restating it keeps the hashed stylesheet name and
// the policy in one place, and the page loads no script at all.
export function createPrivacyDocument(
	indexHtml: string,
	basePath: string,
): string {
	const head = indexHtml.slice(0, indexHtml.indexOf("</head>"));
	const shared = (head.match(/<(?:meta|link)\b[^>]*>/g) ?? []).filter((tag) =>
		SHARED_HEAD_TAG.test(tag),
	);
	if (!shared.some((tag) => tag.startsWith('<link rel="stylesheet"')))
		throw new Error("index.html has no stylesheet for the privacy page");
	const { privacy } = product;
	return [
		"<!doctype html>",
		'<html lang="en">',
		"<head>",
		...shared,
		`<meta name="description" content="${escapeHtmlAttribute(privacy.description)}" />`,
		`<title>${escapeHtmlAttribute(privacy.documentTitle)}</title>`,
		"</head>",
		`<body>${createPrivacyPage(basePath)}</body>`,
		"</html>",
		"",
	].join("\n");
}

export function createProductMetadata({
	basePath,
	siteOrigin,
	buildSha,
}: ProductMetadataOptions): string {
	const title = escapeHtmlAttribute(product.documentTitle);
	const description = escapeHtmlAttribute(product.description);
	const name = escapeHtmlAttribute(product.name);
	const tags = [
		`<meta property="og:title" content="${title}" />`,
		`<meta property="og:description" content="${description}" />`,
		`<meta property="og:type" content="${product.openGraphType}" />`,
		`<meta property="og:site_name" content="${name}" />`,
		`<meta property="og:locale" content="en_US" />`,
		`<meta name="twitter:card" content="${product.twitterCard}" />`,
		`<meta name="twitter:title" content="${title}" />`,
	];

	// Only the deploy workflow sets SITE_ORIGIN. Local builds have no public
	// deployment URL, so omitting URL metadata prevents them from advertising
	// the production site or localhost.
	if (siteOrigin) {
		const canonicalUrl = new URL(basePath, siteOrigin);
		// The 1200x630 card is what a link preview crops to; the PWA icon is square
		// and every platform letterboxes it.
		const imageUrl = new URL("social-card.jpg", canonicalUrl);
		const canonical = escapeHtmlAttribute(canonicalUrl.toString());
		const image = escapeHtmlAttribute(imageUrl.toString());
		tags.push(
			`<meta property="og:url" content="${canonical}" />`,
			`<meta property="og:image" content="${image}" />`,
			`<meta name="twitter:image" content="${image}" />`,
			`<meta property="og:image:width" content="1200" />`,
			`<meta property="og:image:height" content="630" />`,
			`<meta property="og:image:type" content="image/jpeg" />`,
			`<meta property="og:image:alt" content="${escapeHtmlAttribute(product.socialCardAlt)}" />`,
			`<link rel="canonical" href="${canonical}" />`,
			// One SoftwareApplication node: it is what a search engine reads to
			// show the product as an application rather than as a page.
			`<script type="application/ld+json">${escapeJsonLd({
				"@context": "https://schema.org",
				"@type": "SoftwareApplication",
				name: product.name,
				url: canonicalUrl.toString(),
				description: product.description,
				applicationCategory: "BusinessApplication",
				operatingSystem: "Any browser",
				image: imageUrl.toString(),
				isAccessibleForFree: true,
				offers: {
					"@type": "Offer",
					price: "0",
					priceCurrency: "EUR",
				},
				author: {
					"@type": "Person",
					name: product.author.name,
					url: product.author.url,
				},
			})}</script>`,
			// Google names the site in its results from a WebSite node on the home page;
			// without one it shows the bare hostname (#377).
			`<script type="application/ld+json">${escapeJsonLd({
				"@context": "https://schema.org",
				"@type": "WebSite",
				name: product.name,
				url: canonicalUrl.toString(),
			})}</script>`,
		);
	}

	// The deploy workflow stamps the commit it built, so its last step can read
	// the live page back and fail when Pages still serves another build (#586).
	if (buildSha) {
		tags.push(
			`<meta name="build" content="${escapeHtmlAttribute(buildSha)}" />`,
		);
	}

	return tags.join("\n    ");
}

const CANONICAL_LINK = /\s*<link rel="canonical"[^>]*>/g;
const OG_URL_META = /\s*<meta property="og:url"[^>]*>/g;

// GitHub Pages has no rewrite rule, so the built index.html also ships as
// 404.html: a deep link then loads the application, which normalizes the path
// to the canonical one before it mounts (docs/adr/0007). The copy answers with
// a 404 status, so it asks search engines not to index it and drops the tags
// that claim it is the home page (#586).
export function createNotFoundPage(indexHtml: string): string {
	if (!indexHtml.includes("</head>"))
		throw new Error("index.html has no </head> to add noindex before");
	return indexHtml
		.replace(CANONICAL_LINK, "")
		.replace(OG_URL_META, "")
		.replace("</head>", '<meta name="robots" content="noindex" /></head>');
}

// `/build.txt` (#618): the full commit the deploy built, one line, which the
// deploy's last step reads back from the live site (url-standard E3).
export function createBuildFile(buildSha: string): string {
	if (!/^[0-9a-f]{40}$/.test(buildSha))
		throw new Error(`BUILD_SHA is not a full commit SHA: ${buildSha}`);
	return `${buildSha}\n`;
}

// RFC 9116 asks for an expiry less than a year ahead; every deploy writes a
// new one, so the file stays current while the site is maintained.
const SECURITY_TXT_LIFETIME_DAYS = 364;
const DAY_MS = 24 * 60 * 60 * 1000;

// `/.well-known/security.txt` (#618, RFC 9116): where to report a
// vulnerability, until when this file holds, and the policy.
export function createSecurityTxt(builtAt: Date, siteOrigin?: string): string {
	const expires = new Date(
		builtAt.getTime() + SECURITY_TXT_LIFETIME_DAYS * DAY_MS,
	);
	const lines = [
		`Contact: ${product.securityContact}`,
		`Expires: ${expires.toISOString().replace(/\.\d{3}Z$/, "Z")}`,
		`Policy: ${product.securityPolicyUrl}`,
		"Preferred-Languages: en",
	];
	if (siteOrigin)
		lines.push(`Canonical: ${siteOrigin}/.well-known/security.txt`);
	return `${lines.join("\n")}\n`;
}
