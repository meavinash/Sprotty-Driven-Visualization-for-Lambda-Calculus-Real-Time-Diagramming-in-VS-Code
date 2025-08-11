import "reflect-metadata";
import "sprotty-vscode-webview/css/sprotty-vscode.css";

import { Container } from "inversify";
import { configureModelElement, TYPES } from "sprotty";
import {
  SprottyDiagramIdentifier,
  VscodeDiagramServer,
  VscodeDiagramWidget,
} from "sprotty-vscode-webview";
import { SprottyLspEditStarter } from "sprotty-vscode-webview/lib/lsp/editing";
import { createLambdaDiagramContainer } from "./di.config";
import { PaletteButtonView } from "./html-views";
import { PaletteButton } from "sprotty-vscode-webview/lib/lsp/editing";
import { DiagramWidget } from "./widget";
import { PopupButtonListener } from "./toolbar/listerners/popup";
import { DiagramServer } from "./DiagramServer";

export class LambdaSprottyStarter extends SprottyLspEditStarter {
  protected override createContainer(
    diagramIdentifier: SprottyDiagramIdentifier
  ) {
    return createLambdaDiagramContainer(diagramIdentifier.clientId);
  }

  protected override addVscodeBindings(
    container: Container,
    diagramIdentifier: SprottyDiagramIdentifier
  ): void {
    super.addVscodeBindings(container, diagramIdentifier);
    container.rebind(VscodeDiagramWidget).to(DiagramWidget).inSingletonScope();
    container.rebind(VscodeDiagramServer).to(DiagramServer);
    container.bind(TYPES.MouseListener).to(PopupButtonListener);

    configureModelElement(
      container,
      "button:create",
      PaletteButton,
      PaletteButtonView
    );
  }
  override start(): void {
    super.start();
  }
}

new LambdaSprottyStarter().start();
