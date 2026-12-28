// Draws pi's real footer with and without the extension and compares the two.
import { FooterComponent, initTheme } from "@earendil-works/pi-coding-agent";
import { visibleWidth } from "@earendil-works/pi-tui";
import { stripVTControlCharacters } from "node:util";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import hideTokenTotals from "../index";

const stock = FooterComponent.prototype.render;
beforeAll(() => initTheme("dark"));
afterEach(() => {
	FooterComponent.prototype.render = stock;
});

const usage = { input: 432, output: 147_000, cacheRead: 21_000_000, cacheWrite: 501_000, totalTokens: 0, cost: { total: 11.247 } };
const none = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { total: 0 } };

function footer(tokens: typeof usage = usage, percent = 28.7) {
	const model = { id: "claude-opus-5-6", provider: "anthropic", contextWindow: 1_000_000, reasoning: true };
	const entries = [{ type: "message", message: { role: "assistant", usage: tokens } }];
	const session = {
		state: { model, thinkingLevel: "high" },
		model,
		modelRuntime: { isUsingSubscription: () => true },
		getContextUsage: () => ({ percent, contextWindow: 1_000_000 }),
		sessionManager: {
			getEntries: () => entries,
			getEntryCount: () => entries.length,
			getSessionId: () => "s",
			getLeafId: () => "l",
			getCwd: () => "/work/project",
			getSessionName: () => "my session",
		},
	};
	const data = { getGitBranch: () => "main", getAvailableProviderCount: () => 2, getExtensionStatuses: () => new Map([["x", "other extension"]]) };
	return new FooterComponent(session as never, data as never);
}

function load() {
	const handlers: ((event: unknown, ctx: unknown) => void)[] = [];
	hideTokenTotals({ on: (_name: string, handler: (typeof handlers)[number]) => handlers.push(handler) } as never);
	return handlers;
}

const plain = (lines: string[]) => lines.map(stripVTControlCharacters);
const TOTALS = "↑432 ↓147k R21M W501k ";

describe("the footer with the extension", () => {
	it("loses only the four totals; the model name stays at the right edge", () => {
		const before = plain(footer().render(120));
		load();
		const after = plain(footer().render(120));
		expect(before[1].startsWith(`${TOTALS}CH97.7% $11.247 (sub) 28.7%/1.0M (auto) `)).toBe(true);
		expect(after[1].startsWith("CH97.7% $11.247 (sub) 28.7%/1.0M (auto) ")).toBe(true);
		expect(after[1].endsWith(" (anthropic) claude-opus-5-6 • high")).toBe(true);
		expect(visibleWidth(after[1])).toBe(120);
		expect([after[0], ...after.slice(2)]).toEqual([before[0], ...before.slice(2)]);
	});

	it("draws no line wider than the window, at any width", () => {
		load();
		for (let width = 1; width <= 250; width++) {
			for (const line of footer().render(width)) expect(visibleWidth(line), `at ${width} columns`).toBeLessThanOrEqual(width);
		}
	});

	it("keeps pi's colours, such as the red context usage of a nearly full window", () => {
		const red = /\x1b\[[0-9;]*m95\.0%\/1\.0M \(auto\)/;
		const before = footer(usage, 95).render(120)[1].match(red)?.[0];
		load();
		expect(before).toBeDefined();
		expect(footer(usage, 95).render(120)[1]).toContain(before);
	});

	it("is pi's own footer before the first reply", () => {
		const before = footer(none).render(120);
		load();
		expect(footer(none).render(120)).toEqual(before);
	});

	it("stays the same when /reload loads it again", () => {
		load();
		const once = footer().render(120);
		load();
		expect(footer().render(120)).toEqual(once);
	});
});

describe("when a pi update changes the footer", () => {
	it("leaves a footer without a stats line alone", () => {
		FooterComponent.prototype.render = () => ["only one line"];
		load();
		expect(footer().render(120)).toEqual(["only one line"]);
	});

	it("leaves totals in a new format visible", () => {
		FooterComponent.prototype.render = () => ["~", "in 432 out 147k"];
		load();
		expect(footer().render(120)).toEqual(["~", "in 432 out 147k"]);
	});

	it("shows an error instead of stopping pi when the footer cannot be hooked", () => {
		FooterComponent.prototype.render = undefined as never;
		const notify = vi.fn();
		for (const handler of load()) handler({}, { ui: { notify } });
		expect(notify).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("needs an update"), "error");
	});
});
