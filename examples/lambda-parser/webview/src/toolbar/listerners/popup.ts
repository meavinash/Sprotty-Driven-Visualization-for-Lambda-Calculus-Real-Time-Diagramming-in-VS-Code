import { MouseListener } from "sprotty";
import { Action, SModelElement } from "sprotty-protocol";

export class PopupButtonListener extends MouseListener {
  override mouseDown(
    target: SModelElement,
    event: MouseEvent
  ): (Action | Promise<Action>)[] {
    const actions: Action[] = [];

    return actions;
  }
}
