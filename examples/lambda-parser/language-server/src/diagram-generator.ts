import { GeneratorContext, LangiumDiagramGenerator } from "langium-sprotty";
import { SModelRoot, SPort } from "sprotty-protocol";
import { LambdaServices } from "./lambda-module.js";
import { LambdaParser } from "./lambda-parser.js";

interface LayoutNode {
  id: string;
  text: string;
  children: LayoutNode[];
  boundVars: Set<string>;
  isBetaReduction?: boolean;
}

export class LambdaDiagramGenerator extends LangiumDiagramGenerator {
  private readonly nodeWidth = 38;
  private readonly nodeHeight = 38;
  private idCounter = 0;
  private parser: LambdaParser;
  private services: LambdaServices;

  constructor(services: LambdaServices) {
    super(services);
    this.services = services;
    this.parser = new LambdaParser();
  }

  protected generateRoot(args: GeneratorContext<any>): SModelRoot {
    const { document } = args;

    const expressionText =
      this.services.state.getExpression() || document.textDocument.getText();

    try {
      const lambdaTree = this.parser.parse(expressionText);

      console.log(this.parser.toString(lambdaTree));

      const layoutTree = this.createLayoutTree(
        lambdaTree,
        new Set<string>(),
        0
      );

      console.log({
        type: "graph",
        id: "root",
        children: this.generateElements(layoutTree, lambdaTree, expressionText),
      });

      return {
        type: "graph",
        id: "root",
        children: this.generateElements(layoutTree, lambdaTree, expressionText),
      };
    } catch (error) {
      console.error("Error parsing the expression:", error);
      return {
        type: "graph",
        id: "root",
        children: [{ type: "node", id: "error", children: [] }],
      };
    }
  }

  private createLayoutTree(
    node: LambdaTreeNode,
    boundVars: Set<string>,
    depth: number
  ): LayoutNode {
    const currentBoundVars = new Set(boundVars);

    switch (node.type) {
      case "variable":
        return {
          id: `node_${this.idCounter++}`,
          text: node.value,
          children: [],
          boundVars: currentBoundVars,
        };

      case "abstraction":
        currentBoundVars.add(node.parameter);
        const bodyNode = this.createLayoutTree(
          node.body,
          currentBoundVars,
          depth + 1
        );
        return {
          id: `node_${this.idCounter++}`,
          text: `λ${node.parameter}`, // Label for debugging
          children: [bodyNode],
          boundVars: currentBoundVars,
        };

      case "application":
        const leftNode = this.createLayoutTree(
          node.left,
          currentBoundVars,
          depth + 1
        );
        const rightNode = this.createLayoutTree(
          node.right,
          currentBoundVars,
          depth + 1
        );
        return {
          id: `node_${this.idCounter++}`,
          text: "@",
          children: [leftNode, rightNode],
          boundVars: currentBoundVars,
          isBetaReduction: node.isBetaReduction,
        };
    }
  }

  private generateElements(
    node: LayoutNode,
    lambdaTree: LambdaTreeNode,
    expressionText: string
  ): any[] {
    const elements: any[] = [];
    const welcomeNode = {
      type: "welcome-node",
      id: `node_welcome`,
      expressionText,
      children: [],
      cssClasses: ["node-package"],
    };

    elements.push(welcomeNode);

    const processNode = (currentNode: LayoutNode, parentId?: string) => {

      const nodeElement: {
        type: string;
        id: string;
        size: { width: number; height: number };
        children: any[];
        cssClasses: string[];
        ports: SPort[];
      } = {
        type: "node",
        id: currentNode.id,
        size: { width: this.nodeWidth, height: this.nodeHeight },
        children: [
          {
            type: "label",
            id: `${currentNode.id}_label`,
            text: currentNode.text,
            alignment: { x: 0, y: 17 },
          },
        ],
        cssClasses: currentNode.text.startsWith("λ")
          ? ["abstraction-node"]
          : [],
        ports: [],
      };

      if (currentNode.children.length > 0) {
        nodeElement.ports.push({
          type: "port",
          id: `${currentNode.id}_left`,
          side: "WEST",
          portIndex: 0,
          layoutOptions: { "org.eclipse.elk.port.side": "WEST" },
        } as any);
        if (currentNode.children.length > 1) {
          nodeElement.ports.push({
            type: "port",
            id: `${currentNode.id}_right`,
            side: "EAST",
            portIndex: 1,
            layoutOptions: { "org.eclipse.elk.port.side": "EAST" },
          } as any);
        }
      }

      elements.push(nodeElement);

      currentNode.children.forEach((child, index) => {
        const isLeft = index === 0;
        const portId = isLeft
          ? `${currentNode.id}_left`
          : `${currentNode.id}_right`;
        const edge = {
          type: "edge",
          id: `edge_${this.idCounter++}`,
          sourceId: currentNode.id,
          sourcePortId: portId,
          targetId: child.id,
          routingPoints: [],
          layoutOptions: { "org.eclipse.elk.edgeRouting": "ORTHOGONAL" },
        };
        elements.push(edge);
        processNode(child, currentNode.id);
      });
    };

    processNode(node);
    return elements;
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