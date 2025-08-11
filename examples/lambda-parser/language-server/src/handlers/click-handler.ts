

import type {
  DiagramServer,
  DiagramState,
  SModelElement,
  SModelIndex,
  SModelRoot,
} from "sprotty-protocol";
import type { LangiumSprottyServices } from "langium-sprotty";
import { SetModelAction } from "sprotty-protocol";
import { ClickAction } from "../action.js";
import { TextDocument } from "vscode-languageserver-textdocument";

interface DSWithIndex extends DiagramState {
  index?: SModelIndex;
}

export function addClickHandler(
  services: LangiumSprottyServices,
  customUpdateModel?: (
    element: SModelElement,
    request: ClickAction,
    state: DiagramState,
    services: LangiumSprottyServices
  ) => SModelRoot | undefined
): void {
  services.diagram.ServerActionHandlerRegistry.onAction(
    ClickAction.KIND,
    (request: ClickAction, state: DSWithIndex, server: DiagramServer) => {
      const { expression } = request.state;

      (services as any).state.setExpression(expression);

      // Generate the new model
      const diagramGenerator = services.diagram.DiagramGenerator;
      const newModel = diagramGenerator.generate({
        document: TextDocument.create(
          "synthetic://click-expression.lambda",
          "lambda",
          1,
          expression
        ),
      } as any);

      // Send the updated model back to the client
      return server.dispatch({
        kind: SetModelAction.KIND,
        newRoot: newModel,
      });
    }
  );
}
