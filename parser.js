class LambdaCalculus {
  constructor() {
    this.steps = [];
    this.index = 0;
    this.maxSteps = 100; // Limit the number of reduction steps to avoid infinite loops
  }

  parse(expr) {
    expr = expr.trim().replace(/\s+/g, " ");
    console.log("Input:", expr);
    const tokens = this.tokenize(expr);
    console.log("Tokens:", tokens);
    this.tokens = tokens;
    this.index = 0;
    const parsed = this.parseExpr();
    console.log("Parsed:", JSON.stringify(parsed, null, 2));
    return parsed;
  }

  tokenize(expr) {
    const tokens = [];
    let current = "";

    for (let i = 0; i < expr.length; i++) {
      const char = expr[i];
      if (char === "(" || char === ")" || char === "λ" || char === ".") {
        if (current) tokens.push(current);
        tokens.push(char);
        current = "";
      } else if (char === " ") {
        if (current) tokens.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    if (current) tokens.push(current);
    return tokens;
  }

  peek() {
    return this.tokens[this.index];
  }

  consume() {
    return this.tokens[this.index++];
  }

  parseExpr() {
    let expr = this.parseTerm();

    // Handle applications
    while (this.index < this.tokens.length && this.peek() !== ")") {
      const arg = this.parseTerm();
      if (arg === null) break;
      expr = [expr, arg];
    }

    return expr;
  }

  parseTerm() {
    const token = this.peek();

    if (!token) return null;

    if (token === "(") {
      this.consume(); // (
      const expr = this.parseExpr();
      if (this.peek() === ")") this.consume(); // )
      return expr;
    } else if (token === "λ") {
      this.consume(); // λ
      const variable = this.consume();
      this.consume(); // .
      const body = this.parseExpr();
      return ["lambda", variable, body];
    } else if (token !== ")" && token !== ".") {
      this.consume();
      return token;
    }

    return null;
  }

  betaReduce(expr) {
    this.steps = [];
    this.steps.push(this.toString(expr));

    let current = expr;
    let lastStep = "";
    let stepCount = 0;

    while (stepCount < this.maxSteps) {
      const reduced = this.reduceOnce(current);
      const currentString = this.toString(reduced);

      if (!reduced || currentString === lastStep) break;

      current = reduced;
      lastStep = currentString;
      this.steps.push(currentString);
      stepCount++;

      // **Detect infinite loops (Ω combinator)**
      if (stepCount >= this.maxSteps) {
        this.steps.push("Loop detected! Stopping reduction.");
        break;
      }
    }

    return this.steps;
  }

  reduceOnce(expr) {
    if (!Array.isArray(expr)) {
      return expr;
    }

    // Handle lambda application
    if (Array.isArray(expr) && expr.length === 2) {
      if (Array.isArray(expr[0]) && expr[0][0] === "lambda") {
        return this.substitute(expr[0][2], expr[0][1], expr[1]);
      }

      // Try to reduce the function part
      const reducedFunc = this.reduceOnce(expr[0]);
      if (reducedFunc !== expr[0]) {
        return [reducedFunc, expr[1]];
      }

      // Try to reduce the argument part
      const reducedArg = this.reduceOnce(expr[1]);
      if (reducedArg !== expr[1]) {
        return [expr[0], reducedArg];
      }
    }

    if (expr[0] === "lambda") {
      const reducedBody = this.reduceOnce(expr[2]);
      if (reducedBody !== expr[2]) {
        return ["lambda", expr[1], reducedBody];
      }
    }

    return expr;
  }

  substitute(expr, variable, replacement) {
    if (typeof expr === "string") {
      return expr === variable ? replacement : expr;
    }

    if (expr[0] === "lambda") {
      if (expr[1] === variable) {
        return expr;
      }
      return [
        "lambda",
        expr[1],
        this.substitute(expr[2], variable, replacement),
      ];
    }

    return expr.map((e) => this.substitute(e, variable, replacement));
  }

  toString(expr) {
    if (typeof expr === "string") {
      return expr;
    }
    if (expr[0] === "lambda") {
      return `(λ${expr[1]}.${this.toString(expr[2])})`;
    }
    if (Array.isArray(expr)) {
      return `(${expr.map((e) => this.toString(e)).join(" ")})`;
    }
    return "";
  }
}

// Test cases
const examples = [
  "(λx.x) y",
  "(λx.λy.y)",
  "(λx.λy.y) ((λx.x x) (λx.x s))",
  "(λx.(x x)) (λx.(x x))",
];

examples.forEach((example, i) => {
  console.log(`\nTesting example ${i + 1}: ${example}`);
  const calculator = new LambdaCalculus();
  const parsed = calculator.parse(example);
  const steps = calculator.betaReduce(parsed);
  console.log("Steps:");
  steps.forEach((step, j) => {
    console.log(`${j + 1}. ${step}`);
  });
});
