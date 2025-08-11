/** @jsx svg */
import { inject, injectable } from "inversify";
import { VNode } from "snabbdom";
import {
  RenderingContext,
  SEdgeImpl,
  SPortImpl,
  svg,
  IView,
  SGraphImpl,
  PolylineEdgeView
} from "sprotty";
import { Point, toDegrees } from "sprotty-protocol";
import { GraphView } from "./model";
import { DiagramState } from "./states";

export const CLEAR_TAG = "--CLEAR";

@injectable()
export class ExtendedGraphView extends GraphView {
  @inject(DiagramState)
  protected readonly diagramState: DiagramState;

  private lastExpression = "";

  override render(
    model: Readonly<SGraphImpl>,
    context: RenderingContext
  ): VNode {
    let code = (model.children[0] as any).expressionText;
    const hasClearTag = code.includes(CLEAR_TAG);

    if (hasClearTag) {
      code = code.replace(CLEAR_TAG, "");
    }

    // Add class for beta-reducible expressions
    if ((model.children[0] as any).isReducible) {
      model.children[0].cssClasses = ["reducible"];
    }

    if (
      this.lastExpression !== code &&
      this.diagramState.getCurrentState()?.reducedExpression !== code
    ) {
      this.diagramState.addNewExpression(document, code, null, 0, hasClearTag);
      this.lastExpression = code;
    }

    return super.render(model, context);
  }
}

@injectable()
export class InvisibleNode implements IView {
  render(model: SPortImpl, context: RenderingContext): VNode {
    return <g />;
  }
}

@injectable()
export class PolylineArrowEdgeView extends PolylineEdgeView {
  protected override renderAdditionals(
    edge: SEdgeImpl,
    segments: Point[],
    context: RenderingContext
  ): VNode[] {
    const p1 = segments[segments.length - 2];
    const p2 = segments[segments.length - 1];
    return [
      <path
        class-sprotty-edge-arrow={true}
        d="M 6,-3 L 0,0 L 6,3 Z"
        transform={`rotate(${this.angle(p2, p1)} ${p2.x} ${p2.y}) translate(${
          p2.x
        } ${p2.y})`}
      />,
    ];
  }

  angle(x0: Point, x1: Point): number {
    return toDegrees(Math.atan2(x1.y - x0.y, x1.x - x0.x));
  }
}

@injectable()
export class TriangleButtonView implements IView {
  render(model: SPortImpl, context: RenderingContext): VNode {
    return <path class-sprotty-button={true} d="M 0,0 L 8,4 L 0,8 Z" />;
  }
}
export type LambdaTreeNode =
  | {
      type: "variable";
      value: string;
      isReducible?: boolean;
    }
  | {
      type: "abstraction";
      symbol: "λ";
      parameter: string;
      body: LambdaTreeNode;
      isReducible?: boolean;
      isBetaReduction?: boolean;
    }
  | {
      type: "application";
      symbol: "@";
      left: LambdaTreeNode;
      right: LambdaTreeNode;
      isReducible?: boolean;
      isBetaReduction?: boolean;
    };
