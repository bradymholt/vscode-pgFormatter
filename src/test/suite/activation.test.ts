import * as assert from "assert";
import { mkdtempSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import * as vscode from "vscode";

suite("Activation", () => {
  test("formats a .sql file opened from disk", async () => {
    const path = join(mkdtempSync(join(tmpdir(), "pgformatter-")), "query.sql");
    writeFileSync(path, "select id from people");
    const document = await vscode.workspace.openTextDocument(path);
    const extension = vscode.extensions.getExtension("bradymholt.pgformatter")!;
    for (let i = 0; i < 50 && !extension.isActive; i++) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    const edits = await vscode.commands.executeCommand<vscode.TextEdit[]>(
      "vscode.executeFormatDocumentProvider",
      document.uri,
      { tabSize: 4, insertSpaces: true }
    );

    assert.strictEqual(document.languageId, "sql");
    assert.ok(edits?.length);
  });
});
