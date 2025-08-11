// click-action.ts
import { Action } from "sprotty-protocol";

export interface ClickAction extends Action {
  kind: "click";
  state: any;
}

export namespace ClickAction {
  export const KIND = "click";

  export function create(state: any): ClickAction {
    return {
      kind: KIND,
      state,
    };
  }
}
