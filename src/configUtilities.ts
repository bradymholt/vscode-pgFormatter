import * as vscode from "vscode";
import { basename, dirname, extname, relative, sep } from "path";

export function substituteVariables(value: string): string {
  value = replaceVariable(value, "workspaceFolder", getWorkspaceFolder);
  value = replaceVariable(value, "workspaceFolderBasename", () => mapDefined(getWorkspaceFolder(), basename));
  value = replaceVariable(value, "file", getFile);
  value = replaceVariable(value, "relativeFile", getRelativeFile);
  value = replaceVariable(value, "relativeFileDirname", () => mapDefined(getRelativeFile(), dirname));
  value = replaceVariable(value, "fileBasename", () => mapDefined(getFile(), (f) => basename(f)));
  value = replaceVariable(value, "fileBasenameNoExtension", () => mapDefined(getFile(), (f) => basename(f, extname(f))));
  value = replaceVariable(value, "fileDirname", () => mapDefined(getFile(), dirname));
  value = replaceVariable(value, "fileExtname", () => mapDefined(getFile(), extname));
  value = replaceVariable(value, "cwd", () => process.cwd());
  value = replaceVariable(value, "lineNumber", () => {
    const lineNumber = getLineNumber();
    return lineNumber && parseInt(lineNumber) ? lineNumber : undefined;
  });
  value = replaceVariable(value, "selectedText", () => getSelection()?.join() || undefined);
  value = replaceVariable(value, "execPath", () => process.execPath);
  value = replaceVariable(value, "pathSeparator", () => sep);
  return value;
}

function replaceVariable(value: string, name: string, resolve: () => string | undefined): string {
  const token = `\${${name}}`;
  if (!value?.includes(token)) {
    return value;
  }

  const resolved = resolve();
  return resolved === undefined ? value : value.replaceAll(token, () => resolved);
}

function mapDefined(value: string | undefined, fn: (value: string) => string): string | undefined {
  return value === undefined ? undefined : fn(value);
}

function getFile(): string | undefined {
  const editor = vscode.window.activeTextEditor;

  if (!editor) {
    vscode.window.showWarningMessage("No open editors");
    return undefined;
  }

  return editor.document.uri.fsPath;
}

function getRelativeFile(): string | undefined {
  const workspaceFolder = getWorkspaceFolder();
  const file = getFile();

  return workspaceFolder === undefined || file === undefined ? undefined : relative(workspaceFolder, file);
}

function getLineNumber(): string | undefined {
  const editor = vscode.window.activeTextEditor;

  if (!editor) {
    vscode.window.showWarningMessage("No open editors");
    return undefined;
  }

  return String(editor.selection.active.line);
}

function getSelection(): string[] | undefined {
  const editor = vscode.window.activeTextEditor;

  return editor?.selections.map((selection) => editor.document.getText(selection));
}

function getWorkspaceFolder(): string | undefined {
  const editor = vscode.window.activeTextEditor;

  if (!editor) {
    vscode.window.showWarningMessage("No open editors");
    return undefined;
  }

  const fsPath = vscode.workspace.getWorkspaceFolder(editor.document.uri)?.uri.fsPath;

  if (!fsPath) {
    vscode.window.showWarningMessage("No open workspaces");
    return undefined;
  }

  return fsPath;
}
