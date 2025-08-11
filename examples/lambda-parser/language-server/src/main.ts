import { LangiumSharedServices, startLanguageServer } from "langium/lsp";
import { NodeFileSystem } from "langium/node";
import { addDiagramHandler } from "langium-sprotty";
import {
  createConnection,
  ProposedFeatures,
  Connection,
  TextDocuments,
  TextDocumentChangeEvent,
} from "vscode-languageserver/node.js";
import { TextDocument } from "vscode-languageserver-textdocument";
import { createLambdaServices } from "./lambda-module.js";
import { addClickHandler } from "./handlers/click-handler.js";
import { InitDiagramAction } from "./actions/init-action.js";

export const CLEAR_TAG = "--CLEAR";

const connection = createConnection(ProposedFeatures.all);
const { shared, lambda } = createLambdaServices({
  connection,
  ...NodeFileSystem,
});

function addCustomDocumentUpdateHandler(
  connection: Connection,
  services: LangiumSharedServices
): void {
  const documents: TextDocuments<TextDocument> =
    services.workspace.TextDocuments;

  documents.onDidChangeContent(
    (change: TextDocumentChangeEvent<TextDocument>) => {
      lambda.state.setExpression(`${change.document.getText()}${CLEAR_TAG}`);
      services.lsp.DocumentUpdateHandler.didChangeContent({
        document: change.document,
      });

      services.lsp.Connection?.sendNotification("diagram/update", {
        action: InitDiagramAction.create(change.document.getText()),
      });
    }
  );
}

startLanguageServer(shared);
addDiagramHandler(connection, shared);
addClickHandler(lambda);
addCustomDocumentUpdateHandler(connection, shared);
