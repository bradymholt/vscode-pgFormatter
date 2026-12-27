// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from "vscode";
import { setupOutputHandler, addToOutput } from "./outputHandler";
import { formatSql, IOptions, CaseOptionEnum } from "psqlformat";
import { substituteVariables } from "./configUtilities";

function fullDocumentRange(document: vscode.TextDocument): vscode.Range {
  const lastLineId = document.lineCount - 1;
  return new vscode.Range(0, 0, lastLineId, document.lineAt(lastLineId).text.length);
}

export { WorkspaceConfiguration, FormattingOptions } from "vscode";

export function getFormattedText(
  text: string,
  config: vscode.WorkspaceConfiguration,
  options: vscode.FormattingOptions
): string | undefined {
  try {
    const formattingOptions: IOptions = <any>Object.assign({}, config);

    // maxLength support has been removed and the following prevents
    // old settings from using it
    formattingOptions.maxLength = undefined;

    // Convert option strings to enums
    if (config.functionCase != null) {
      formattingOptions.functionCase = CaseOptionEnum[<keyof typeof CaseOptionEnum>config.functionCase];
    }
    if (config.keywordCase != null) {
      formattingOptions.keywordCase = CaseOptionEnum[<keyof typeof CaseOptionEnum>config.keywordCase];
    }
    if (config.typeCase != null) {
      formattingOptions.typeCase = CaseOptionEnum[<keyof typeof CaseOptionEnum>config.typeCase];
    }

    if (!formattingOptions.spaces) {
      if (options.tabSize) {
        // If spaces config not specified, use the FormattingOptions value from VSCode workspace
        formattingOptions.spaces = Number(options.tabSize);
      }

      if (formattingOptions.tabs === undefined) {
        // Neither spaces nor tabs option is configured; use insertSpaces to determine if we want to use tabs
        formattingOptions.tabs = options.insertSpaces === false;
      }
    }

    if (config.perlBinPath != null) {
      formattingOptions.perlBinPath = substituteVariables(config.perlBinPath);
    }
    if (config.pgFormatterPath != null) {
      formattingOptions.pgFormatterPath = substituteVariables(config.pgFormatterPath);
    }
    if (config.extraFunction != null) {
      formattingOptions.extraFunction = substituteVariables(config.extraFunction);
    }
    if (config.configFile != null) {
      formattingOptions.configFile = substituteVariables(config.configFile);
    }

    addToOutput(`Formatting with options ${JSON.stringify(formattingOptions)}:`);
    const formatted = formatSql(text, formattingOptions);
    return formatted;
  } catch (err) {
    addToOutput(`ERROR: ${err}`);
  }
}

// this method is called when your extension is activated
// your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
  const selector = [{ language: "sql" }, { language: "pgsql" }, { language: "postgres" }];
  context.subscriptions.push(
    vscode.languages.registerDocumentFormattingEditProvider(selector, { provideDocumentFormattingEdits }),
    vscode.languages.registerDocumentRangeFormattingEditProvider(selector, { provideDocumentRangeFormattingEdits }),
    setupOutputHandler()
  );
}

export async function provideDocumentFormattingEdits(
  document: vscode.TextDocument,
  options: vscode.FormattingOptions,
  _token: vscode.CancellationToken
): Promise<vscode.TextEdit[]> {
  return formatEdits(document, options);
}

export function provideDocumentRangeFormattingEdits(
  document: vscode.TextDocument,
  range: vscode.Range,
  options: vscode.FormattingOptions
): vscode.TextEdit[] {
  return formatEdits(document, options, range);
}

function formatEdits(
  document: vscode.TextDocument,
  options: vscode.FormattingOptions,
  range?: vscode.Range
): vscode.TextEdit[] {
  if (!document.lineCount || document.lineAt(0).text.includes("pgFormatter-ignore")) {
    return [];
  }

  const text = document.getText(range);
  if (range && !text.trim()) {
    return [];
  }
  const config = vscode.workspace.getConfiguration("pgFormatter", document.uri);
  const formatted = getFormattedText(text, config, options);
  if (!formatted?.trim()) {
    return [];
  }
  if (!range) {
    return [vscode.TextEdit.replace(fullDocumentRange(document), formatted)];
  }

  // pg_format emits trailing newlines for a file. Keep the selection's
  // original boundary whitespace so adjacent SQL stays separated.
  const replacement = text.slice(0, text.length - text.trimStart().length)
    + formatted.trim() + text.slice(text.trimEnd().length);
  return [vscode.TextEdit.replace(range, replacement)];
}

// this method is called when your extension is deactivated
export function deactivate() {}
