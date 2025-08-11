// actions/init-action.ts
import { Action } from "sprotty-protocol";
import { inject, injectable } from "inversify";
import { DiagramState } from "../states";

export interface InitDiagramAction extends Action {
  kind: typeof InitDiagramAction.KIND;
  expression: string;
}

export namespace InitDiagramAction {
  export const KIND = "initDiagram";
  export function create(expression: string): InitDiagramAction {
    return { kind: KIND, expression };
  }
}

@injectable()
export class InitDiagramActionHandler {
  @inject(DiagramState) private diagramState: DiagramState;

  handle(action: InitDiagramAction): void {
    console.log("called init action");
    this.diagramState.addNewExpression(
      document,
      action.expression,
      null,
      0,
      true
    );
  }
}
