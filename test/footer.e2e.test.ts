// Runs real, interactive pi in tmux on a made-up session, with a clean profile and no login.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, expect, it } from "vitest";

/** This repo's pi, or another installed one: PI_TEST_BIN="$(which -a pi | tail -1)" npm test */
const PI = process.env.PI_TEST_BIN ?? resolve(import.meta.dirname, "../node_modules/.bin/pi");
const EXTENSION = resolve(import.meta.dirname, "../index.ts");
const WIDTH = 130;
const TOTALS = "↑432 ↓147k R21M W501k ";
const root = realpathSync(mkdtempSync(join(tmpdir(), "pi-hide-token-totals-")));
const tmux = (...args: string[]) => execFileSync("tmux", args, { encoding: "utf8" });
const started: string[] = [];
afterAll(() => {
	for (const name of started) tmux("kill-session", "-t", name);
	rmSync(root, { recursive: true, force: true });
});

function start(label: string, ...flags: string[]) {
	const cwd = join(root, "work");
	const profile = join(root, `profile-${label}`);
	for (const dir of [cwd, profile]) mkdirSync(dir, { recursive: true });
	const timestamp = "2026-01-01T00:00:00.000Z";
	const usage = { input: 432, output: 147_000, cacheRead: 21_000_000, cacheWrite: 501_000, totalTokens: 287_000, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 11.247 } };
	const session = join(root, `${label}.jsonl`);
	const entries = [
		{ type: "session", version: 3, id: `footer-${label}`, timestamp, cwd },
		{ type: "message", id: "a1", parentId: null, timestamp, message: { role: "user", content: "hi", timestamp: 1 } },
		{ type: "message", id: "a2", parentId: "a1", timestamp, message: { role: "assistant", content: [{ type: "text", text: "hello" }], api: "anthropic-messages", provider: "anthropic", model: "claude-opus-5-6", usage, stopReason: "stop", timestamp: 2 } },
	];
	writeFileSync(session, entries.map((entry) => `${JSON.stringify(entry)}\n`).join(""));
	const name = `pi-hide-token-totals-${process.pid}-${label}`;
	tmux("new-session", "-d", "-s", name, "-x", String(WIDTH), "-y", "60", "-c", cwd, "env", `PI_CODING_AGENT_DIR=${profile}`, PI, "--no-context-files", "--no-skills", ...flags, "--session", session);
	started.push(name);
	return name;
}

async function screenWith(name: string, text: string) {
	for (let waited = 0; waited < 60_000; waited += 250) {
		const lines = tmux("capture-pane", "-p", "-t", name).split("\n");
		if (lines.some((line) => line.includes(text))) return lines;
		await new Promise((done) => setTimeout(done, 250));
	}
	throw new Error(`"${text}" did not appear within 60 s:\n${tmux("capture-pane", "-p", "-t", name)}`);
}
const stats = async (name: string) => (await screenWith(name, "CH97.7%")).findLast((line) => line.includes("CH97.7%"))!;

it("real pi shows its own footer without the four totals, also after /reload", { timeout: 200_000 }, async () => {
	const stock = await stats(start("stock"));
	const name = start("extension", "-e", EXTENSION);
	const ours = await stats(name);
	expect(stock.startsWith(TOTALS)).toBe(true);
	const [, left, model] = stock.slice(TOTALS.length).match(/^(.*?\(auto\)) +(.*)$/)!;
	expect(ours).toBe(left + model.padStart(WIDTH - left.length));

	tmux("send-keys", "-t", name, "/reload");
	await screenWith(name, "/reload");
	await new Promise((done) => setTimeout(done, 1000));
	tmux("send-keys", "-t", name, "Enter");
	await screenWith(name, "Reloaded");
	expect(await stats(name)).toBe(ours);
	console.log(`stock: ${stock}\nours:  ${ours}`);
});
