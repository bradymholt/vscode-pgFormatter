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

  test("formats just the selected SQL without adding a blank line", async () => {
    const document = await vscode.workspace.openTextDocument({
      language: "sql",
      content: "-- before\nselect id from people;\n-- after",
    });
    const range = document.lineAt(1).range;
    const edits = await vscode.commands.executeCommand<vscode.TextEdit[]>(
      "vscode.executeFormatRangeProvider",
      document.uri,
      range,
      { tabSize: 2, insertSpaces: true }
    );

    assert.ok(edits?.length);
    let result = document.getText();
    for (const edit of edits.sort((a, b) => b.range.start.compareTo(a.range.start))) {
      assert.ok(range.contains(edit.range));
      result = result.slice(0, document.offsetAt(edit.range.start)) + edit.newText
        + result.slice(document.offsetAt(edit.range.end));
    }
    assert.strictEqual(
      result.replace(/\r\n/g, "\n"),
      "-- before\nSELECT\n  id\nFROM\n  people;\n-- after"
    );
  });
});
