import { LayoutOptions } from "elkjs";
import { DefaultLayoutConfigurator } from "sprotty-elk/lib/elk-layout.js";
import { SGraph, SModelIndex, SNode } from "sprotty-protocol";

export class LambdaLayoutConfigurator extends DefaultLayoutConfigurator {
  protected override graphOptions(
    sgraph: SGraph,
    index: SModelIndex
  ): LayoutOptions {
    return {
      "org.eclipse.elk.algorithm": "layered",
      "org.eclipse.elk.direction": "DOWN",
      "org.eclipse.elk.spacing.nodeNode": "40.0",
      "org.eclipse.elk.spacing.nodeNodeBetweenLayers": "40.0",
      "org.eclipse.elk.portConstraints": "FIXED_ORDER", // Stricter port ordering
      "org.eclipse.elk.layered.nodePlacement.strategy": "LINEAR_SEGMENTS",
      "org.eclipse.elk.layered.ordering.strategy": "NONE",
      "org.eclipse.elk.portAlignment.default": "CENTER",
      "org.eclipse.elk.hierarchyHandling": "INCLUDE_CHILDREN",
      "org.eclipse.elk.layered.mergeEdges": "false",
      "org.eclipse.elk.layered.spacing.edgeNodeBetweenLayers": "40.0",
    };
  }

  protected override nodeOptions(
    snode: SNode,
    index: SModelIndex
  ): LayoutOptions {
    return {
      "org.eclipse.elk.portConstraints": "FIXED_ORDER",
      "org.eclipse.elk.nodeLabels.placement": "INSIDE V_CENTER H_CENTER",
    };
  }
}
