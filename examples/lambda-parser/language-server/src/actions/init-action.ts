// actions/init-action.ts
import { Action } from "sprotty-protocol";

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
