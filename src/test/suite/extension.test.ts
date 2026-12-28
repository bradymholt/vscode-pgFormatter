import * as extension from "../../extension";
import * as assert from 'assert';

// You can import and use all API from the 'vscode' module
// as well as import your extension to test it
import * as vscode from 'vscode';

import { mockupDocument } from "../util";
import { substituteVariables } from "../../configUtilities";
// import * as myExtension from '../../extension';

suite("Extension Tests", () => {
  test("preserves whitespace at both ends of the selection", () => {
    const document = mockupDocument("  select 1;\n");
    const range = new vscode.Range(0, 0, 1, 0);
    const edits = extension.provideDocumentRangeFormattingEdits(document, range, { tabSize: 2, insertSpaces: true });
    assert.strictEqual(edits.length, 1);
    assert.ok(edits[0].range.isEqual(range));
    assert.strictEqual(edits[0].newText.replace(/\r\n/g, "\n"), "  SELECT\n  1;\n");
  });

  test("skips ignored files and whitespace-only selections", () => {
    const options = { tabSize: 2, insertSpaces: true };
    for (const content of ["-- pgFormatter-ignore\nselect 1;", "   "]) {
      const document = mockupDocument(content);
      const range = new vscode.Range(0, 0, 0, 3);
      assert.deepStrictEqual(extension.provideDocumentRangeFormattingEdits(document, range, options), []);
    }
  });

  test("Formatting SQL", () => {
    const output = extension.getFormattedText(
      "select id, first_name from people",
      <extension.WorkspaceConfiguration>{},
      <extension.FormattingOptions>{}
    );
    assert.strictEqual(
      output,
      `\
SELECT
    id,
    first_name
FROM
    people
`
    );
  });

  test("size", () => {
    const output = extension.getFormattedText(
      "select id, first_name from people",
      <any>{ spaces: 3 },
      <extension.FormattingOptions>{ tabSize: 8 }
    );
    assert.strictEqual(
      output,
      `\
SELECT
   id,
   first_name
FROM
   people
`
    );
  });

  test("maxLength", () => {
    const output = extension.getFormattedText(
      `-- This is a really long comment that we do not expect to be truncated`,
      <extension.WorkspaceConfiguration>(<any>{ maxLength: 80 }),
      <extension.FormattingOptions>{}
    );
    assert.strictEqual(
      output,
      `-- This is a really long comment that we do not expect to be truncated
`
    );
  });

  test("tabSize from VSCode workspace", () => {
    const output = extension.getFormattedText(
      "select id, first_name from people",
      <extension.WorkspaceConfiguration>{},
      <extension.FormattingOptions>{ tabSize: 8 }
    );
    assert.strictEqual(
      output,
      `\
SELECT
        id,
        first_name
FROM
        people
`
    );
  });

  test("insertSpaces: true from VSCode workspace", () => {
    const output = extension.getFormattedText(
      "select id, first_name from people",
      <extension.WorkspaceConfiguration>{},
      <extension.FormattingOptions>{ insertSpaces: true }
    );
    assert.strictEqual(
      output,
      `\
SELECT
    id,
    first_name
FROM
    people
`
    );
  });

  test("insertSpaces: false from VSCode workspace", () => {
    const output = extension.getFormattedText(
      "select id, first_name from people",
      <extension.WorkspaceConfiguration>{},
      <extension.FormattingOptions>{ insertSpaces: false }
    );
    assert.strictEqual(
      output,
      `\
SELECT
\tid,
\tfirst_name
FROM
\tpeople
`
    );
  });

  test("ignoring a file", async () => {
    const document = mockupDocument(`\
-- pgFormatter-ignore

select id, first_name from people
`);
    const edits = await extension.provideDocumentFormattingEdits(
      document,
      <extension.FormattingOptions>{ tabSize: 8 },
      new vscode.CancellationTokenSource().token
    );

    assert.strictEqual(edits.length, 0);
  });

  test("formatting without an active editor", async () => {
    assert.strictEqual(vscode.window.activeTextEditor, undefined);
    const edits = await extension.provideDocumentFormattingEdits(
      mockupDocument("select id from people"),
      <extension.FormattingOptions>{ tabSize: 4 },
      new vscode.CancellationTokenSource().token
    );

    assert.strictEqual(edits.length, 1);
  });

  test("leaves editor variables unresolved without an active editor", () => {
    assert.strictEqual(substituteVariables("${workspaceFolder}/pg_format"), "${workspaceFolder}/pg_format");
  });
});
