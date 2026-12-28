// Hides the four token totals (↑ input, ↓ output, R cache read, W cache write) in pi's footer.
// pi still draws its own footer; this only cuts them out of the finished stats line. setFooter() would
// mean redrawing the whole footer and falling behind pi's. See docs/decisions.md.

import { type ExtensionAPI, FooterComponent } from "@earendil-works/pi-coding-agent";
import { visibleWidth } from "@earendil-works/pi-tui";

/** The totals at the start of the stats line, after any colour codes: "↑432 ↓147k R21M W501k ". */
const TOTALS = /^((?:\x1b\[[0-9;]*m)*)((?:[↑↓RW][\d.]+[kM]? )+)/;

export default function (pi: ExtensionAPI) {
	const footer = FooterComponent?.prototype;
	const draw = footer?.render;
	if (typeof draw !== "function") {
		// Not a throw: pi refuses to start when an extension fails to load.
		pi.on("session_start", (_event, ctx) =>
			ctx.ui.notify("pi-hide-token-totals: this pi version draws its footer differently, so the token totals stay visible. The extension needs an update.", "error"),
		);
		return;
	}
	// After a /reload this wraps the previous wrap, which leaves nothing to cut.
	footer.render = function (width) {
		const lines = draw.call(this, width);
		const totals = lines[1]?.match(TOTALS)?.[2];
		if (!totals) return lines;
		// Draw the line wider by what goes, so the model name stays at the right edge.
		const wide = draw.call(this, width + visibleWidth(totals))[1] ?? lines[1];
		return [lines[0], wide.replace(TOTALS, "$1"), ...lines.slice(2)];
	};
}
