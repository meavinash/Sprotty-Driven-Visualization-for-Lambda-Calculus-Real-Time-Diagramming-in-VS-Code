import { Evaluation } from "../states";
import { LambdaTreeNode } from "./parser";

export class ReducibleHighlighter {
    private foundReducible: boolean = false;

    markReducibleExpressions(node: LambdaTreeNode, orderLevel: string, strategy: Evaluation = Evaluation.NORMAL_ORDER): string {
        this.foundReducible = false;

        this.clearAllReducibleMarks(node);

        this.markNodesInTree(node, strategy);

        let expression = `<li style="display:flex;" data-order-level="${orderLevel}" >${this.nodeToString(node, orderLevel)}</li>`;
        return expression;
    }

    private clearAllReducibleMarks(node: LambdaTreeNode): void {
        node.isReducible = false;
        node.reductionType = undefined;

        if (node.type === "application") {
            this.clearAllReducibleMarks(node.left);
            this.clearAllReducibleMarks(node.right);
        } else if (node.type === "abstraction") {
            this.clearAllReducibleMarks(node.body);
        }
    }

    private markNodesInTree(node: LambdaTreeNode, strategy: Evaluation): void {
        if (strategy === Evaluation.ANY_ORDER) {
            if (this.isNodeReducible(node)) {
                node.isReducible = true;
                node.reductionType = this.needsAlphaConversion(node) ? "alpha" : "beta";
            }

            if (node.type === "application") {
                this.markNodesInTree(node.left, strategy);
                this.markNodesInTree(node.right, strategy);
            } else if (node.type === "abstraction") {
                this.markNodesInTree(node.body, strategy);
            }
        }
        else if (strategy === Evaluation.NORMAL_ORDER) {
            if (this.foundReducible) {
                return;
            }

            if (node.type === "application" && node.left.type === "abstraction") {
                node.isReducible = true;
                node.reductionType = this.needsAlphaConversion(node) ? "alpha" : "beta";
                this.foundReducible = true;
                return;
            }

            if (node.type === "application") {
                this.markNodesInTree(node.left, strategy);
                if (!this.foundReducible) {
                    this.markNodesInTree(node.right, strategy);
                }
            } else if (node.type === "abstraction") {
                this.markNodesInTree(node.body, strategy);
            }
        }
        else if (strategy === Evaluation.APPLICATIVE_ORDER) {
            if (this.foundReducible) {
                return;
            }

            if (node.type === "application") {
                this.markNodesInTree(node.left, strategy);
                if (!this.foundReducible) {
                    this.markNodesInTree(node.right, strategy);
                }
            } else if (node.type === "abstraction") {
                this.markNodesInTree(node.body, strategy);
            }

            if (!this.foundReducible && node.type === "application" && node.left.type === "abstraction") {
                node.isReducible = true;
                node.reductionType = this.needsAlphaConversion(node) ? "alpha" : "beta";
                this.foundReducible = true;
            }
        }
    }

    nodeToString(node: LambdaTreeNode, orderLevel: string): string {
        switch (node.type) {
            case "variable":
                return `${node.value!}`;

            case "abstraction":
                const bodyStr = this.nodeToString(node.body!, orderLevel);
                return `λ${node.parameter}.${bodyStr}`;

            case "application":
                const left = this.nodeToString(node.left!, orderLevel);
                const right = this.nodeToString(node.right!, orderLevel);

                const leftWrapped =
                    node.left!.type === "abstraction" ? `(${left})` : left;
                const rightWrapped =
                    node.right!.type === "abstraction" ||
                        node.right!.type === "application"
                        ? `(${right})`
                        : right;

                const expr = `${leftWrapped} ${rightWrapped}`;

                if (node.isReducible) {
                    const cssClass = node.reductionType === "alpha"
                        ? "reducible reducible-alpha"
                        : "reducible";
                    return `<span class="${cssClass}" data-order-level="${orderLevel}">${expr}</span>`;
                }
                return expr;
        }
    }

    private isNodeReducible(node: LambdaTreeNode): boolean {
        return node.type === "application" && node.left.type === "abstraction";
    }

    private needsAlphaConversion(node: LambdaTreeNode): boolean {
        if (node.type !== "application" || node.left.type !== "abstraction") {
            return false;
        }

        const lambda = node.left;
        const argument = node.right;
        const parameter = lambda.parameter;
        const body = lambda.body;

        return this.checkForVariableCapture(body, parameter, argument);
    }

    private checkForVariableCapture(node: LambdaTreeNode, outerParam: string, argument: LambdaTreeNode): boolean {
        if (node.type === "variable") {
            return false;
        }
        else if (node.type === "application") {
            return this.checkForVariableCapture(node.left, outerParam, argument) ||
                   this.checkForVariableCapture(node.right, outerParam, argument);
        }
        else if (node.type === "abstraction") {
            if (node.parameter === outerParam) {
                return false;
            }

            if (this.hasFreeVariable(argument, node.parameter)) {
                return true; // Capture would occur!
            }

            return this.checkForVariableCapture(node.body, outerParam, argument);
        }

        return false;
    }

    private hasFreeVariable(node: LambdaTreeNode, varName: string): boolean {
        if (node.type === "variable") {
            return node.value === varName;
        }
        else if (node.type === "application") {
            return this.hasFreeVariable(node.left, varName) ||
                   this.hasFreeVariable(node.right, varName);
        }
        else if (node.type === "abstraction") {
            if (node.parameter === varName) {
                return false;
            }
            // Otherwise, check the body
            return this.hasFreeVariable(node.body, varName);
        }

        return false;
    }
}