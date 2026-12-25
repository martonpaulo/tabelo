import { describe, expect, it } from "vitest";
import { product } from "./copy/product";
import {
	createBuildFile,
	createNotFoundPage,
	createPrivacyDocument,
	createProductMetadata,
	createSecurityTxt,
	createStaticIntro,
	privacyPagePath,
} from "./product-metadata";

describe("createProductMetadata", () => {
	it("emits sharing metadata and the deployment URL for a root build with an origin", () => {
		const metadata = createProductMetadata({
			basePath: "/",
			siteOrigin: "https://table.martonpaulo.com",
		});

		expect(metadata).toMatch(/<meta property="og:title" content="[^"]+" \/>/);
		expect(metadata).toMatch(
			/<meta property="og:description" content="[^"]+" \/>/,
		);
		expect(metadata).toMatch(/<meta property="og:type" content="[^"]+" \/>/);
		expect(metadata).toMatch(/<meta name="twitter:card" content="[^"]+" \/>/);
		expect(metadata).toContain(
			'<meta property="og:url" content="https://table.martonpaulo.com/" />',
		);
		expect(metadata).toContain(
			'<meta property="og:image" content="https://table.martonpaulo.com/social-card.jpg" />',
		);
		expect(metadata).toContain(
			'<meta name="twitter:image" content="https://table.martonpaulo.com/social-card.jpg" />',
		);
		expect(metadata).toContain(
			'<meta property="og:site_name" content="Tabelo" />',
		);
		expect(metadata).toContain(
			'<link rel="canonical" href="https://table.martonpaulo.com/" />',
		);
	});

	it("resolves the deployment URL against a subpath base", () => {
		const metadata = createProductMetadata({
			basePath: "/preview/",
			siteOrigin: "https://table.martonpaulo.com",
		});

		expect(metadata).toContain(
			'<link rel="canonical" href="https://table.martonpaulo.com/preview/" />',
		);
		expect(metadata).toContain(
			'<meta property="og:image" content="https://table.martonpaulo.com/preview/social-card.jpg" />',
		);
	});

	it("describes the product as a free application for search engines", () => {
		const metadata = createProductMetadata({
			basePath: "/",
			siteOrigin: "https://table.martonpaulo.com",
		});

		const jsonLd = metadata.match(
			/<script type="application\/ld\+json">(.*?)<\/script>/s,
		);
		expect(jsonLd).not.toBeNull();
		const node = JSON.parse((jsonLd as RegExpMatchArray)[1] as string);
		expect(node["@type"]).toBe("SoftwareApplication");
		expect(node.url).toBe("https://table.martonpaulo.com/");
		expect(node.image).toBe("https://table.martonpaulo.com/social-card.jpg");
		expect(node.offers.price).toBe("0");
	});

	it("names the site for search results with a WebSite node", () => {
		const metadata = createProductMetadata({
			basePath: "/",
			siteOrigin: "https://table.martonpaulo.com",
		});

		const nodes = [
			...metadata.matchAll(
				/<script type="application\/ld\+json">(.*?)<\/script>/gs,
			),
		].map((match) => JSON.parse(match[1] as string));
		const website = nodes.find((node) => node["@type"] === "WebSite");
		expect(website).toEqual({
			"@context": "https://schema.org",
			"@type": "WebSite",
			name: "Tabelo",
			url: "https://table.martonpaulo.com/",
		});
	});

	it("omits URL-bearing metadata from a build without a site origin", () => {
		const metadata = createProductMetadata({ basePath: "/" });

		expect(metadata).not.toContain("og:url");
		expect(metadata).not.toContain("ld+json");
		expect(metadata).not.toContain("og:image");
		expect(metadata).not.toContain('rel="canonical"');
		expect(metadata).not.toContain("table.martonpaulo.com");
	});

	it("stamps the built commit only when the build names one", () => {
		const sha = "0123456789abcdef0123456789abcdef01234567";
		expect(createProductMetadata({ basePath: "/", buildSha: sha })).toContain(
			`<meta name="build" content="${sha}" />`,
		);
		expect(createProductMetadata({ basePath: "/" })).not.toContain(
			'name="build"',
		);
	});
});

// #586: the copy of index.html that Pages serves with a 404 status.
describe("createNotFoundPage", () => {
	const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    ${createProductMetadata({
			basePath: "/",
			siteOrigin: "https://table.martonpaulo.com",
		})}
  </head>
  <body></body>
</html>`;

	it("asks search engines not to index it", () => {
		expect(createNotFoundPage(indexHtml)).toMatch(
			/<meta name="robots" content="noindex" \/>\s*<\/head>/,
		);
	});

	it("claims neither a canonical address nor the home page's URL", () => {
		const page = createNotFoundPage(indexHtml);
		expect(page).not.toContain('rel="canonical"');
		expect(page).not.toContain("og:url");
		expect(page).toContain("og:title");
	});

	it("refuses a document with no head to add noindex to", () => {
		expect(() => createNotFoundPage("<html></html>")).toThrow("</head>");
	});
});

// #362: what a crawler without JavaScript reads, built from the product copy.
describe("createStaticIntro", () => {
	it("names the product, credits the author, and links the repository", () => {
		const intro = createStaticIntro("/");
		expect(intro.match(/<h1\b/g)).toHaveLength(1);
		expect(intro).toContain(`href="${product.author.url}"`);
		expect(intro).toContain(`href="${product.repositoryUrl}"`);
	});

	it("escapes the copy it is built from", () => {
		expect(createStaticIntro("/")).not.toMatch(/<(?!\/?(?:main|h1|p|a)\b)/);
	});

	it("links the privacy page under the base the build is made for", () => {
		expect(createStaticIntro("/")).toContain('href="/privacy/"');
		expect(createStaticIntro("/tabelo/")).toContain('href="/tabelo/privacy/"');
	});
});

// #628: the public privacy page, made from the finished index.html.
describe("createPrivacyDocument", () => {
	const built = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#111111" />
    <meta name="description" content="the shell" />
    ${createProductMetadata({ basePath: "/", siteOrigin: "https://table.martonpaulo.com" })}
    <link rel="preload" href="/logo.svg" as="image" type="image/svg+xml" />
    <title>the shell</title>
    <script type="module" crossorigin src="/assets/index-abc.js"></script>
    <link rel="modulepreload" crossorigin href="/assets/react-abc.js">
    <link rel="stylesheet" crossorigin href="/assets/index-abc.css">
  <link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon-180x180.png"></head>
  <body><div id="app"></div></body>
</html>`;

	it("shares the shell's stylesheet, policy, icons and manifest", () => {
		const page = createPrivacyDocument(built, "/");
		for (const tag of [
			'<meta charset="UTF-8" />',
			'<meta http-equiv="Content-Security-Policy"',
			'<meta name="viewport"',
			'<meta name="theme-color"',
			'<link rel="stylesheet" crossorigin href="/assets/index-abc.css">',
			'<link rel="manifest"',
			'<link rel="icon"',
			'<link rel="apple-touch-icon"',
		])
			expect(page).toContain(tag);
	});

	it("loads no script and claims none of the application's metadata", () => {
		const page = createPrivacyDocument(built, "/");
		expect(page).not.toContain("<script");
		expect(page).not.toContain("modulepreload");
		expect(page).not.toContain('rel="preload"');
		expect(page).not.toContain("og:");
		expect(page).not.toContain('rel="canonical"');
		expect(page).not.toContain('id="app"');
		expect(page.match(/<title>/g)).toHaveLength(1);
		expect(page.match(/<meta name="description"/g)).toHaveLength(1);
		expect(page.match(/<h1\b/g)).toHaveLength(1);
	});

	it("links back to the application under its base", () => {
		expect(createPrivacyDocument(built, "/tabelo/")).toContain(
			'href="/tabelo/"',
		);
		expect(privacyPagePath("/tabelo/")).toBe("/tabelo/privacy/");
	});

	it("refuses a shell with no stylesheet to share", () => {
		expect(() =>
			createPrivacyDocument("<html><head></head></html>", "/"),
		).toThrow("stylesheet");
	});

	it("escapes the copy it is built from", () => {
		const body = createPrivacyDocument(built, "/").split("<body>")[1] ?? "";
		expect(body).not.toMatch(
			/<(?!\/?(?:main|section|h1|h2|ul|li|p|a|body|html)\b)/,
		);
	});
});

// #618: the shared site files.
describe("createBuildFile", () => {
	it("writes the full commit on one line", () => {
		const sha = "0123456789abcdef0123456789abcdef01234567";
		expect(createBuildFile(sha)).toBe(`${sha}\n`);
	});

	it("refuses a value that is not a full commit", () => {
		expect(() => createBuildFile("0123456")).toThrow();
		expect(() => createBuildFile("main")).toThrow();
	});
});

describe("createSecurityTxt", () => {
	const builtAt = new Date("2026-12-25T12:00:00Z");
	const fields = (text: string) =>
		new Map(
			text
				.trim()
				.split("\n")
				.map((line) => line.split(": ") as [string, string]),
		);

	it("names a contact, a policy and an expiry under a year ahead", () => {
		const text = fields(createSecurityTxt(builtAt));
		expect(text.get("Contact")).toMatch(/^(mailto:|https:\/\/)/);
		expect(text.get("Policy")).toMatch(/^https:\/\//);
		const expires = Date.parse(text.get("Expires") ?? "");
		expect(expires).toBeGreaterThan(builtAt.getTime());
		const oneYear = new Date("2027-12-25T12:00:00Z").getTime();
		expect(expires).toBeLessThan(oneYear);
		expect(text.has("Canonical")).toBe(false);
	});

	it("names its canonical address when the build knows its origin", () => {
		const text = fields(
			createSecurityTxt(builtAt, "https://table.martonpaulo.com"),
		);
		expect(text.get("Canonical")).toBe(
			"https://table.martonpaulo.com/.well-known/security.txt",
		);
	});
});
