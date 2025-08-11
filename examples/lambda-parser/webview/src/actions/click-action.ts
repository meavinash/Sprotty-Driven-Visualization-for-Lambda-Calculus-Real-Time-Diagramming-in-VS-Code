export interface ClickNotationAction {
  kind: typeof ClickAction.KIND;
  state: any;
}
export namespace ClickAction {
  export const KIND = "click";

  export function create(state: any): ClickNotationAction {
    return {
      kind: KIND,
      state,
    };
  }
}
