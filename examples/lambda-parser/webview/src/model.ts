import { VNode } from "snabbdom";
import {
  CreatingOnDrag,
  RectangularPort,
  RenderingContext,
  SGraphImpl,
  SGraphView,
  CircularNode,
  SRoutableElementImpl,
} from "sprotty";
import {
  Action,
  CreateElementAction,
  SEdge
} from "sprotty-protocol";

export class Graph extends SGraphImpl {
  constructor() {
    super();
  }
}
export class GraphView extends SGraphView {
  override render(
    model: Readonly<SGraphImpl>,
    context: RenderingContext
  ): VNode {
    return super.render(model, context);
  }
}


export class LambdaNode extends CircularNode {
  override canConnect(routable: SRoutableElementImpl, role: string) {
    return true;
  }
}

export class CreateTransitionPort
  extends RectangularPort
  implements CreatingOnDrag
{
  createAction(id: string): Action {
    const edge: SEdge = {
      id,
      type: "edge",
      sourceId: this.parent.id,
      targetId: this.id,
    };
    return CreateElementAction.create(edge, { containerId: this.root.id });
  }
}
