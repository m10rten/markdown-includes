const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const test = require("node:test");

const cli = join(__dirname, "../dist/cli/index.js");

function compile(config, ...flags) {
	const cwd = mkdtempSync(join(tmpdir(), "mdi-"));
	try {
		writeFileSync(join(cwd, "index.md"), "Hello <!-- comment -->");
		if (config) writeFileSync(join(cwd, "mdi.config.js"), `module.exports = ${JSON.stringify(config)}`);
		const stdout = execFileSync(process.execPath, [cli, "index.md", ...flags], { cwd, encoding: "utf8" });
		return { stdout, markdown: readFileSync(join(cwd, "out/index.md"), "utf8") };
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
}

test("uses noComments and debug from mdi.config.js when flags are absent", () => {
	const { markdown, stdout } = compile({ noComments: true, debug: true });
	assert.equal(markdown, "Hello\n");
	assert.match(stdout, /Starting compiler/);
});

test("explicit CLI flags override false values in the config file", () => {
	const { markdown, stdout } = compile({ noComments: false, debug: false }, "--no-comments", "--debug");
	assert.equal(markdown, "Hello\n");
	assert.match(stdout, /Starting compiler/);
});

test("keeps comments and disables debug logging by default", () => {
	const { markdown, stdout } = compile();
	assert.equal(markdown, "Hello <!-- comment -->\n");
	assert.doesNotMatch(stdout, /Starting compiler/);
});
