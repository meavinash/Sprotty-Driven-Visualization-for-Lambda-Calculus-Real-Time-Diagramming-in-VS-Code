import { ActionHandlerRegistry } from "sprotty";
import { Action } from "sprotty-protocol";
import { VscodeLspEditDiagramServer } from "sprotty-vscode-webview/lib/lsp/editing";
import { ClickAction } from "./actions/click-action";
import { injectable } from "inversify";

@injectable()
export class DiagramServer extends VscodeLspEditDiagramServer {
  override initialize(registry: ActionHandlerRegistry): void {
    super.initialize(registry);
    registry.register(ClickAction.KIND, this);
  }

  override handle(action: Action): void {
    if (action.kind === ClickAction.KIND) {
      this.forwardToServer(action);
      return;
    } else {
      super.handle(action);
    }
  }
}
