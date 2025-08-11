export type LambdaTreeNode =
  | {
      type: "variable";
      value: string;
      isReducible?: boolean;
      reductionType?: "alpha" | "beta";
    }
  | {
      type: "abstraction";
      symbol: "λ";
      parameter: string;
      body: LambdaTreeNode;
      isReducible?: boolean;
      isBetaReduction?: boolean;
      reductionType?: "alpha" | "beta";
    }
  | {
      type: "application";
      symbol: "@";
      left: LambdaTreeNode;
      right: LambdaTreeNode;
      isReducible?: boolean;
      isBetaReduction?: boolean;
      reductionType?: "alpha" | "beta";
    };

export class LambdaParser {
  private tokens: string[];
  private currentTokenIndex: number;

  constructor() {
    this.tokens = [];
    this.currentTokenIndex = 0;
  }

  parse(input: string): LambdaTreeNode {
    this.tokens = this.tokenize(input);
    this.currentTokenIndex = 0;
    const tree = this.parseExpression();

    // const reducer = new LambdaReducer();
    // reducer.markReducibleExpressions(tree);

    return tree;
  }

  private tokenize(input: string): string[] {
    return input
      .replace(/([\(\)\.λ])/g, " $1 ")
      .split(/\s+/)
      .filter((token) => token.length > 0);
  }

  private parseExpression(): LambdaTreeNode {
    let node = this.parsePrimary();

    while (this.currentToken() && this.currentToken() !== ")") {
        const right = this.parsePrimary();
        const isBetaRedex = this.isBetaReduction(node, right);

        node = {
            type: "application",
            symbol: "@",
            left: node,
            right,
            isReducible: isBetaRedex,
            isBetaReduction: isBetaRedex
        };
    }

    return node;
  }

  private parsePrimary(): LambdaTreeNode {
    if (this.match("(")) {
      this.consume("(");
      const expression = this.parseExpression();
      this.consume(")");
      return expression;
    } else if (this.match("λ") || this.match("\\")) {
      this.consume(this.currentToken());
      const parameter = this.consume(this.currentToken());
      this.consume(".");
      const body = this.parseExpression();
      return { type: "abstraction", symbol: "λ", parameter, body };
    } else {
      const value = this.consume(this.currentToken());
      return { type: "variable", value };
    }
  }

  private match(expected: string): boolean {
    return this.currentToken() === expected;
  }

  private consume(expected: string): string {
    if (this.currentToken() !== expected) {
      throw new Error(`Expected '${expected}', found '${this.currentToken()}'`);
    }
    return this.tokens[this.currentTokenIndex++];
  }

  private currentToken(): string {
    return this.tokens[this.currentTokenIndex] ?? "";
  }

  private isBetaReduction(
    left: LambdaTreeNode,
    right: LambdaTreeNode
  ): boolean {
    return left.type === "abstraction" && right !== undefined;
  }
}
