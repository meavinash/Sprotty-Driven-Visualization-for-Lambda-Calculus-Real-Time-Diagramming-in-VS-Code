export interface ClickNotationAction {
  kind: typeof ClickNotationAction.KIND;
  notation: string;
}
export namespace ClickNotationAction {
  export const KIND = "clickNotation";

  export function create(notation: string): ClickNotationAction {
    return {
      kind: KIND,
      notation,
    };
  }
}
