import * as path from "path";
import {
  SprottyDiagramIdentifier,
  WebviewContainer,
  WebviewEndpoint,
  createFileUri,
  createWebviewHtml as doCreateWebviewHtml,
  registerDefaultCommands,
  registerLspEditCommands,
  registerTextEditorSync,
} from "sprotty-vscode";
import {
  LspSprottyEditorProvider,
  LspSprottyViewProvider,
  LspWebviewEndpoint,
  LspWebviewPanelManager,
} from "sprotty-vscode/lib/lsp";
import {
  addLspLabelEditActionHandler,
  addWorkspaceEditActionHandler,
} from "sprotty-vscode/lib/lsp/editing";
import * as vscode from "vscode";
import {
  LanguageClient,
  LanguageClientOptions,
  ServerOptions,
  TransportKind,
} from "vscode-languageclient/node";
import { Messenger } from "vscode-messenger";

let languageClient: LanguageClient;

export function activate(context: vscode.ExtensionContext) {
  const diagramMode = process.env.DIAGRAM_MODE || "panel";
  if (!["panel", "editor", "view"].includes(diagramMode)) {
    throw new Error(
      "The environment variable 'DIAGRAM_MODE' must be set to 'panel', 'editor' or 'view'."
    );
  }

  languageClient = createLanguageClient(context);
  const extensionPath = context.extensionUri.fsPath;
  const localResourceRoots = [createFileUri(extensionPath, "pack", "diagram")];
  const createWebviewHtml = (
    identifier: SprottyDiagramIdentifier,
    container: WebviewContainer
  ) =>
    doCreateWebviewHtml(identifier, container, {
      scriptUri: createFileUri(extensionPath, "pack", "diagram", "main.js"),
      cssUri: createFileUri(extensionPath, "pack", "diagram", "main.css"),
    });
  const configureEndpoint = (endpoint: WebviewEndpoint) => {
    addWorkspaceEditActionHandler(endpoint as LspWebviewEndpoint);
    addLspLabelEditActionHandler(endpoint as LspWebviewEndpoint);
  };

  if (diagramMode === "panel") {
    const webviewPanelManager = new LspWebviewPanelManager({
      extensionUri: context.extensionUri,
      defaultDiagramType: "lambda",
      languageClient,
      supportedFileExtensions: [".lambda"],
      localResourceRoots,
      createWebviewHtml,
      configureEndpoint,
    });
    registerDefaultCommands(webviewPanelManager, context, {
      extensionPrefix: "lambda",
    });
    registerLspEditCommands(webviewPanelManager, context, {
      extensionPrefix: "lambda",
    });
  }

  if (diagramMode === "editor") {
    const webviewEditorProvider = new LspSprottyEditorProvider({
      extensionUri: context.extensionUri,
      viewType: "lambda",
      languageClient,
      supportedFileExtensions: [".lambda"],
      localResourceRoots,
      createWebviewHtml,
      configureEndpoint,
    });
    context.subscriptions.push(
      vscode.window.registerCustomEditorProvider(
        "lambda",
        webviewEditorProvider,
        {
          webviewOptions: { retainContextWhenHidden: true },
        }
      )
    );

    registerDefaultCommands(webviewEditorProvider, context, {
      extensionPrefix: "lambda",
    });
    registerLspEditCommands(webviewEditorProvider, context, {
      extensionPrefix: "lambda",
    });
  }

  if (diagramMode === "view") {
    const webviewViewProvider = new LspSprottyViewProvider({
      extensionUri: context.extensionUri,
      viewType: "lambda",
      languageClient,
      supportedFileExtensions: [".lambda"],
      openActiveEditor: true,
      messenger: new Messenger({ ignoreHiddenViews: false }),
      localResourceRoots,
      createWebviewHtml,
    });
    context.subscriptions.push(
      vscode.window.registerWebviewViewProvider("lambda", webviewViewProvider, {
        webviewOptions: { retainContextWhenHidden: true },
      })
    );
    registerDefaultCommands(webviewViewProvider, context, {
      extensionPrefix: "lambda",
    });
    registerTextEditorSync(webviewViewProvider, context);
  }
}

function createLanguageClient(
  context: vscode.ExtensionContext
): LanguageClient {
  const serverModule = context.asAbsolutePath(
    path.join("pack", "language-server", "src", "main.cjs")
  );
  const debugOptions = {
    execArgv: [
      "--nolazy",
      `--inspect${process.env.DEBUG_BREAK ? "-brk" : ""}=${
        process.env.DEBUG_SOCKET || "6009"
      }`,
    ],
  };

  const serverOptions: ServerOptions = {
    run: { module: serverModule, transport: TransportKind.ipc },
    debug: {
      module: serverModule,
      transport: TransportKind.ipc,
      options: debugOptions,
    },
  };

  const fileSystemWatcher =
    vscode.workspace.createFileSystemWatcher("**/*.lambda");
  context.subscriptions.push(fileSystemWatcher);

  const clientOptions: LanguageClientOptions = {
    documentSelector: [{ scheme: "file", language: "lambda" }],
    synchronize: {
      fileEvents: fileSystemWatcher,
    },
  };

  const languageClient = new LanguageClient(
    "lambda",
    "Lambda",
    serverOptions,
    clientOptions
  );

  languageClient.start();
  return languageClient;
}

export async function deactivate(): Promise<void> {
  if (languageClient) {
    await languageClient.stop();
  }
}
