import { defineConfig } from "@vscode/test-cli";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export default defineConfig({
  files: "out/test/**/*.test.js",
  mocha: { ui: "tdd", timeout: 20000 },
  // VS Code's IPC socket lives in the user-data dir and fails past ~103 chars, which deep checkouts exceed.
  launchArgs: ["--user-data-dir", mkdtempSync(join(tmpdir(), "pgformatter-test-"))],
});
