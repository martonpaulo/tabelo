import {
	defineConfig,
	minimal2023Preset,
} from "@vite-pwa/assets-generator/config";

// One source for every derivative: the mark the floating trigger shows. Ordinary
// icons keep its transparent exterior; the maskable and Apple outputs, whose
// platforms composite transparency onto a colour of their own choosing, sit on
// the mark's own amber instead, so the plate runs to the edge. The maskable
// padding keeps the whole mark inside the 80% safe zone; the Apple icon is only
// rounded by its platform, so it needs none. See docs/design-system.md section
// 6, Icons (#632).
const PLATE = "#f5a524";
const MASKABLE_PADDING = 0.15;
const preset = {
	...minimal2023Preset,
	maskable: {
		...minimal2023Preset.maskable,
		padding: MASKABLE_PADDING,
		resizeOptions: { background: PLATE },
	},
	apple: {
		...minimal2023Preset.apple,
		padding: 0,
		resizeOptions: { background: PLATE },
	},
};

export default defineConfig({
	headLinkOptions: {
		preset: "2023",
	},
	preset,
	images: ["public/logo.svg"],
});
