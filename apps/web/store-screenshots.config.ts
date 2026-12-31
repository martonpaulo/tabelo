import { defineConfig } from "@playwright/test";
import suite, { launchOptions } from "./playwright.config";
import { SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "./src/web-manifest";

// Draws the pictures the web app manifest and the Microsoft Store listing use
// (#628) from the built app, in the browser suite's headless Chromium:
// `pnpm -C apps/web store-screenshots`. It shares the suite's build, preview
// server and browser choice, and is a separate configuration so that CI's
// suite never runs it: it writes into `public/`, it does not test anything.
const SCALE = 1.5;
const chromium = suite.projects?.[0]?.use ?? {};

export default defineConfig({
	...suite,
	testDir: "./store-screenshots",
	fullyParallel: false,
	workers: 1,
	retries: 0,
	maxFailures: 1,
	reporter: "list",
	outputDir: "test-results/store-screenshots",
	projects: [
		{
			name: "store-screenshots",
			use: {
				...chromium,
				launchOptions: launchOptions({ software: true }),
				// 1280x720 laid out at 1.5x is a 1920x1080 picture: the text is the
				// size a person reads, and the file meets the store's minimum.
				viewport: {
					width: SCREENSHOT_WIDTH / SCALE,
					height: SCREENSHOT_HEIGHT / SCALE,
				},
				deviceScaleFactor: SCALE,
			},
		},
	],
});
