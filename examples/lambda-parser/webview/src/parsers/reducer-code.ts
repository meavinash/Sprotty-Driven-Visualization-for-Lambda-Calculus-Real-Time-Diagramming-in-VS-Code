/** Type for specifying the reduction step type */
type StepType = "alpha" | "beta" | "both";

type ReductionResult =
  | { finalResult: string; steps: string[]; message?: string }
  | string;

type RedexRange = { start: number; end: number } | null;

interface ParsedExpression {
  type: "application" | "atom";
  expr: string;
  start: number;
  end: number;
  left?: ParsedExpression;
  right?: ParsedExpression;
}

/** Interface for parsed components of a lambda  */
interface LambdaParts {
  varName: string;
  body: string;
  isParenthesized: boolean;
}
export class newReducer {

  reduceLambda(
    expression: string,
    stepType: StepType = "both"
  ): ReductionResult {
    const validStepTypes: StepType[] = ["alpha", "beta", "both"];
    if (!validStepTypes.includes(stepType)) {
      return "Invalid step type. Use 'alpha', 'beta', or 'both'.";
    }
    if (!this.hasBalancedParentheses(expression)) {
      return {
        finalResult: "Error: Unbalanced parentheses in expression.",
        steps: [expression],
      };
    }
    const normalizedExpression = this.normalizeExpression(expression);
    const steps: string[] = [normalizedExpression];
    const currentExpression = normalizedExpression;
    const reducedExpression = this.reduceOnce(
      currentExpression,
      stepType
    );
    if (reducedExpression === currentExpression) {
      return {
        finalResult: currentExpression,
        steps,
        message: "No further reduction possible",
      };
    }
    steps.push(reducedExpression);
    return {
      finalResult: reducedExpression,
      steps,
      message: `${stepType} reduction performed`,
    };
  }


  reduceOnce(
    expression: string,
    order: string,
    stepType: StepType = "both"
  ): string {
    if (!this.hasBalancedParentheses(expression)) {
      return expression;
    }
    const redexRange =
      this.findParenthesizedRedex(expression) ||
      this.findLeftmostRedex(expression);
    if (!redexRange) {
      return expression;
    }
    const { start, end } = redexRange;
    if (stepType === "alpha" || stepType === "both") {
      if (this.checkAlphaConversionNeeded(expression, start, end)) {
        return this.alphaConvertRedex(expression, start, end);
      }
      if (stepType === "alpha") {
        return expression;
      }
    }
    if (stepType === "beta" || stepType === "both") {
      return this.betaReduce(expression, start, end);
    }
    return expression;
  }


  findParenthesizedRedex(expression: string): RedexRange {
    if (!this.hasBalancedParentheses(expression)) {
      return null;
    }
    for (let i = 0; i < expression.length; i++) {
      if (expression[i] === "(" && expression.slice(i).startsWith("(λ")) {
        let depth = 1;
        let funcEndIndex = i + 1;
        while (funcEndIndex < expression.length && depth > 0) {
          if (expression[funcEndIndex] === "(") depth++;
          else if (expression[funcEndIndex] === ")") depth--;
          funcEndIndex++;
        }
        if (
          depth === 0 &&
          funcEndIndex < expression.length &&
          expression[funcEndIndex] === " "
        ) {
          const argStart = funcEndIndex + 1;
          const argEnd = this.findExpressionEnd(expression, argStart);
          if (argEnd >= argStart) {
            const funcPart = expression.substring(i, funcEndIndex);
            if (this.isValidLambdaAbstraction(funcPart)) {
              return { start: i, end: argEnd };
            }
          }
        }
      }
    }
    return null;
  }


  findLeftmostRedex(expression: string): RedexRange {
    try {
      const parsedTree = this.parseApplications(expression);
      if (!parsedTree) return null;
      return this.findRedexInParsedExpr(parsedTree);
    } catch (error) {
      console.error("Error parsing expression:", error);
      return null;
    }
  }


  findRedexInParsedExpr(node: ParsedExpression | null): RedexRange {
    if (!node) return null;
    if (node.type === "application") {
      const leftExpr = node.left!.expr.trim();
      const cleanLeftExpr =
        leftExpr.startsWith("(") && leftExpr.endsWith(")")
          ? leftExpr.slice(1, -1).trim()
          : leftExpr;
      if (cleanLeftExpr.startsWith("λ") && cleanLeftExpr.includes(".")) {
        return { start: node.start, end: node.end };
      }
      return (
        this.findRedexInParsedExpr(node.left ?? null) ||
        this.findRedexInParsedExpr(node.right ?? null)
      );
    }
    return null;
  }


  parseApplications(expression: string): ParsedExpression | null {
    expression = expression.trim();
    const tokens: string[] = [];
    let index = 0;
    while (index < expression.length) {
      if (expression[index] === " ") {
        index++;
        continue;
      }
      if (expression[index] === "(") {
        let depth = 1;
        let j = index + 1;
        while (j < expression.length && depth > 0) {
          if (expression[j] === "(") depth++;
          else if (expression[j] === ")") depth--;
          j++;
        }
        if (depth === 0) {
          tokens.push(expression.substring(index, j));
          index = j;
        } else {
          index++;
        }
      } else if (expression[index] === "λ") {
        const dotIndex = this.findAbstractionEnd(expression, index);
        if (dotIndex !== -1) {
          let j = dotIndex + 1;
          let depth = 0;
          while (j < expression.length) {
            if (expression[j] === "(") depth++;
            else if (expression[j] === ")") depth--;
            else if (expression[j] === " " && depth === 0) break;
            j++;
          }
          tokens.push(expression.substring(index, j));
          index = j;
        } else {
          index++;
        }
      } else {
        const start = index;
        while (index < expression.length && !/[\s()λ.]/.test(expression[index]))
          index++;
        tokens.push(expression.substring(start, index));
      }
    }
    if (tokens.length === 0) return null;
    if (tokens.length === 1)
      return {
        type: "atom",
        expr: tokens[0],
        start: 0,
        end: expression.length - 1,
      };
    let application: ParsedExpression = {
      type: "application",
      left: {
        type: "atom",
        expr: tokens[0],
        start: 0,
        end: tokens[0].length - 1,
      },
      right: {
        type: "atom",
        expr: tokens[1],
        start: expression.indexOf(tokens[1]),
        end: expression.indexOf(tokens[1]) + tokens[1].length - 1,
      },
      expr: expression,
      start: 0,
      end: expression.length - 1,
    };
    for (let i = 2; i < tokens.length; i++) {
      application = {
        type: "application",
        left: application,
        right: {
          type: "atom",
          expr: tokens[i],
          start: expression.indexOf(tokens[i], application.end + 1),
          end:
            expression.indexOf(tokens[i], application.end + 1) +
            tokens[i].length -
            1,
        },
        expr: expression,
        start: 0,
        end: expression.length - 1,
      };
    }
    return application;
  }


  findExpressionEnd(expression: string, start: number): number {
    let depth = 0;
    for (let i = start; i < expression.length; i++) {
      if (expression[i] === "(") depth++;
      else if (expression[i] === ")") {
        depth--;
        if (depth < 0) return i - 1;
      } else if (expression[i] === " " && depth === 0) return i - 1;
    }
    return expression.length - 1;
  }


  findAbstractionEnd(expression: string, start: number): number {
    let i = start + 1;
    while (i < expression.length && expression[i] !== ".") {
      if (/[\s()]/.test(expression[i])) return -1;
      i++;
    }
    return i < expression.length ? i : -1;
  }


  checkAlphaConversionNeeded(
    expression: string,
    start: number,
    end: number
  ): boolean {
    const redex = expression.substring(start, end + 1);
    const parts = this.splitApplicationAtTopLevel(redex);
    if (!parts) return false;
    const [func, arg] = parts;
    const lambdaParts = this.parseLambda(func);
    if (!lambdaParts) return false;
    const { varName, body } = lambdaParts;
    if (body.startsWith("λ")) {
      const dotIndex = this.findAbstractionEnd(body, 0);
      if (dotIndex !== -1) {
        const boundVar = body.substring(1, dotIndex).trim();
        if (boundVar === varName) return false;
        return this.hasFreeOccurrence(arg, boundVar) || arg.trim() === boundVar;
      }
    }
    return false;
  }


  alphaConvertRedex(expression: string, start: number, end: number): string {
    const redex = expression.substring(start, end + 1);
    const parts = this.splitApplicationAtTopLevel(redex);
    if (!parts) return expression;
    const [func, arg] = parts;
    const lambdaParts = this.parseLambda(func);
    if (!lambdaParts) return expression;
    const { varName, body, isParenthesized } = lambdaParts;
    if (body.startsWith("λ")) {
      const dotIndex = this.findAbstractionEnd(body, 0);
      if (dotIndex !== -1) {
        const boundVar = body.substring(1, dotIndex).trim();
        const lambdaBody = body.substring(dotIndex + 1).trim();
        if (
          boundVar === varName ||
          (!this.hasFreeOccurrence(arg, boundVar) && arg.trim() !== boundVar)
        )
          return expression;
        const newVar = this.generateFreshVariable(
          boundVar,
          expression + " " + arg
        );
        const alphaConvertedBody = this.substituteWithAlphaConversion(
          lambdaBody,
          boundVar,
          newVar
        );
        const newFuncInner = `λ${varName}.${`λ${newVar}.${alphaConvertedBody}`}`;
        const newFunc = isParenthesized ? `(${newFuncInner})` : newFuncInner;
        const newRedex = `${newFunc} ${arg}`;
        return (
          expression.substring(0, start) +
          newRedex +
          expression.substring(end + 1)
        );
      }
    }
    return expression;
  }


  substituteWithAlphaConversion(
    body: string,
    varName: string,
    argument: string
  ): string {
    body = body.trim();
    if (body.startsWith("λ")) {
      const dotIndex = this.findAbstractionEnd(body, 0);
      if (dotIndex !== -1) {
        const boundVar = body.substring(1, dotIndex).trim();
        const innerBody = body.substring(dotIndex + 1).trim();
        if (boundVar === varName) return body;
        if (
          this.hasFreeOccurrence(argument, boundVar) ||
          argument.trim() === boundVar
        ) {
          const newVar = this.generateFreshVariable(
            boundVar,
            body + " " + argument
          );
          const alphaConvertedBody = this.substituteWithAlphaConversion(
            innerBody,
            boundVar,
            newVar
          );
          const substitutedBody = this.substituteWithAlphaConversion(
            alphaConvertedBody,
            varName,
            argument
          );
          return `λ${newVar}.${substitutedBody}`;
        }
        const newInnerBody = this.substituteWithAlphaConversion(
          innerBody,
          varName,
          argument
        );
        return `λ${boundVar}.${newInnerBody}`;
      }
    }
    if (
      body.startsWith("(") &&
      body.endsWith(")") &&
      this.isBalancedParentheses(body.slice(1, -1))
    ) {
      const inner = this.substituteWithAlphaConversion(
        body.slice(1, -1),
        varName,
        argument
      );
      return `(${inner})`;
    }

    if (body === varName) {
      return argument;
    }

    const applications = this.parseTopLevelApplications(body);
    if (applications.length > 1) {
      const substituted = applications.map(part => {
        if (part === varName) {
          return this.findTopLevelSpace(argument) !== -1 && !this.isWrappedInParentheses(argument)
            ? `(${argument})`
            : argument;
        }
        return this.substituteWithAlphaConversion(part, varName, argument);
      });

      return substituted.join(' ');
    }

    return body;
  }


  parseTopLevelApplications(expression: string): string[] {
    const result: string[] = [];
    let current = '';
    let depth = 0;
    let inLambda = false;

    for (let i = 0; i < expression.length; i++) {
      const char = expression[i];

      if (char === '(') {
        depth++;
        current += char;
      }
      else if (char === ')') {
        depth--;
        current += char;
      }
      else if (char === 'λ' && depth === 0) {
        inLambda = true;
        current += char;
      }
      else if (char === '.' && inLambda && depth === 0) {
        inLambda = false;
        current += char;
      }
      else if (char === ' ' && depth === 0 && !inLambda) {
        if (current.trim()) {
          result.push(current.trim());
          current = '';
        }
      }
      else {
        current += char;
      }
    }

    if (current.trim()) {
      result.push(current.trim());
    }

    return result;
  }


  betaReduce(expression: string, start: number, end: number): string {
    const redex: string = expression.substring(start, end + 1);
    const parts: [string, string] | null = this.splitApplicationAtTopLevel(redex);
    if (!parts) return expression;
    const [func, arg]: [string, string] = parts;
    const lambdaParts: { varName: string, body: string, isParenthesized: boolean } | null = this.parseLambda(func);
    if (!lambdaParts) return expression;
    const { varName, body } = lambdaParts;
    let substituted: string = this.substituteWithAlphaConversion(body, varName, arg);
    const needsOuterParens: boolean = start > 0 || end < expression.length - 1;
    if (substituted.startsWith("λ")) {
      if (start === 0 && end === expression.length - 1) {
        substituted = `(${substituted})`;
      }
      else if (needsOuterParens) {
        substituted = `(${substituted})`;
      }
    } else {
      const needsParens: boolean = needsOuterParens && !this.isWrappedInParentheses(substituted);
      if (needsParens) {
        substituted = `(${substituted})`;
      }
    }
    return expression.substring(0, start) + substituted + expression.substring(end + 1);
  }

  normalizeExpression(expression: string): string {
    let normalized = expression.trim().replace(/\s+/g, " ");
    while (normalized.includes("( "))
      normalized = normalized.replace("( ", "(");
    while (normalized.includes(" )"))
      normalized = normalized.replace(" )", ")");
    return normalized;
  }


  hasBalancedParentheses(expression: string): boolean {
    let count = 0;
    for (const char of expression) {
      if (char === "(") count++;
      else if (char === ")") {
        count--;
        if (count < 0) return false;
      }
    }
    return count === 0;
  }


  parseLambda(func: string): LambdaParts | null {
    let isParenthesized = false;
    if (func.startsWith("(") && func.endsWith(")")) {
      func = func.slice(1, -1).trim();
      isParenthesized = true;
    }
    if (func.startsWith("λ")) {
      const dotIndex = func.indexOf(".");
      if (dotIndex !== -1) {
        const varName = func.substring(1, dotIndex).trim();
        const body = func.substring(dotIndex + 1).trim();
        return { varName, body, isParenthesized };
      }
    }
    return null;
  }

  splitApplicationAtTopLevel(expression: string): [string, string] | null {
    expression = expression.trim();
    let depth = 0;
    let firstSpaceIndex = -1;
    for (let i = 0; i < expression.length; i++) {
      if (expression[i] === "(") depth++;
      else if (expression[i] === ")") depth--;
      else if (expression[i] === " " && depth === 0) {
        firstSpaceIndex = i;
        break;
      }
    }
    if (firstSpaceIndex === -1) return null;
    return [
      expression.substring(0, firstSpaceIndex).trim(),
      expression.substring(firstSpaceIndex + 1).trim(),
    ];
  }

  isWrappedInParentheses(str: string): boolean {
    str = str.trim();
    if (!str.startsWith("(") || !str.endsWith(")")) return false;
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      if (str[i] === "(") depth++;
      else if (str[i] === ")") {
        depth--;
        if (depth === 0 && i < str.length - 1) return false;
      }
    }
    return depth === 0;
  }

  needsParentheses(expression: string): boolean {
    expression = expression.trim();
    if (this.isWrappedInParentheses(expression)) return false;
    if (this.findTopLevelSpace(expression) === -1 || expression.startsWith("λ"))
      return false;
    return true;
  }


  needsParenthesesForLeft(expression: string): boolean {
    expression = expression.trim();
    if (this.isWrappedInParentheses(expression)) return false;
    return (
      expression.startsWith("λ") || this.findTopLevelSpace(expression) !== -1
    );
  }


  needsParenthesesForRight(expression: string): boolean {
    expression = expression.trim();
    if (this.isWrappedInParentheses(expression)) return false;

    if (expression.startsWith("λ")) return true;

    const spaceIndex = this.findTopLevelSpace(expression);
    if (spaceIndex === -1) return false;

    // Check if there are multiple spaces at top level (indicating multiple applications)
    let depth = 0;
    let spaceCount = 0;
    for (let i = 0; i < expression.length; i++) {
      if (expression[i] === "(") depth++;
      else if (expression[i] === ")") depth--;
      else if (expression[i] === " " && depth === 0) {
        spaceCount++;
        if (spaceCount > 1) return true;
      }
    }

    return false;
  }

  isValidLambdaAbstraction(expression: string): boolean {
    expression = expression.trim();
    if (expression.startsWith("(") && expression.endsWith(")"))
      expression = expression.slice(1, -1).trim();
    if (!expression.startsWith("λ")) return false;
    const dotIndex = expression.indexOf(".");
    if (dotIndex === -1) return false;
    const varName = expression.substring(1, dotIndex).trim();
    return (
      !!varName &&
      !/[^a-zA-Z0-9']/.test(varName) &&
      expression.length > dotIndex + 1
    );
  }

  hasFreeOccurrence(expression: string, varName: string): boolean {
    return this.hasFreeOccurrenceInner(expression, varName, []);
  }


  hasFreeOccurrenceInner(
    expression: string,
    varName: string,
    boundVars: string[]
  ): boolean {
    expression = expression.trim();
    if (!expression) return false;
    if (!/[\s()λ.]/.test(expression) && expression === varName)
      return !boundVars.includes(varName);
    if (expression.startsWith("λ")) {
      const dotIndex = this.findAbstractionEnd(expression, 0);
      if (dotIndex !== -1) {
        const boundVar = expression.substring(1, dotIndex).trim();
        const body = expression.substring(dotIndex + 1).trim();
        return this.hasFreeOccurrenceInner(body, varName, [
          ...boundVars,
          boundVar,
        ]);
      }
    }
    if (
      expression.startsWith("(") &&
      expression.endsWith(")") &&
      this.isBalancedParentheses(expression.slice(1, -1))
    ) {
      return this.hasFreeOccurrenceInner(
        expression.slice(1, -1),
        varName,
        boundVars
      );
    }
    const spaceIndex = this.findTopLevelSpace(expression);
    if (spaceIndex !== -1) {
      const left = expression.substring(0, spaceIndex);
      const right = expression.substring(spaceIndex + 1);
      return (
        this.hasFreeOccurrenceInner(left, varName, boundVars) ||
        this.hasFreeOccurrenceInner(right, varName, boundVars)
      );
    }
    return false;
  }


  generateFreshVariable(originalVar: string, context: string): string {
    const commonVars = [
      "a",
      "b",
      "c",
      "d",
      "e",
      "g",
      "h",
      "i",
      "j",
      "k",
      "m",
      "n",
      "o",
      "p",
      "q",
      "r",
      "s",
      "t",
      "u",
      "v",
      "w",
      "y",
      "z",
    ];
    for (const v of commonVars) {
      if (v !== originalVar && !this.hasFreeOccurrence(context, v)) return v;
    }
    let newVar = originalVar;
    while (this.hasFreeOccurrence(context, newVar)) newVar += "'";
    return newVar;
  }


  findTopLevelSpace(expression: string): number {
    let depth = 0;
    for (let i = 0; i < expression.length; i++) {
      if (expression[i] === "(") depth++;
      else if (expression[i] === ")") depth--;
      else if (expression[i] === " " && depth === 0) return i;
    }
    return -1;
  }


  isBalancedParentheses(str: string): boolean {
    let depth = 0;
    for (const char of str) {
      if (char === "(") depth++;
      else if (char === ")") {
        depth--;
        if (depth < 0) return false;
      }
    }
    return depth === 0;
  }

  /**
   * Tests the lambda reducer with sample expressions and logs the results.
   */
  testReductions(): void {
    const testCases: string[] = [
      "(λf.λx.f (f x)) (λf.λx.f (f x))",
      "(λf.λx.f (f x)) x",
      "(λf.λx.f (f x)) ((λf.λx.f (f x)) x)",
      "(λx.(λf.λx.f (f x)) ((λf.λx.f (f x)) x)) (λx.x)",
      "(λf.λx.f (f x)) ((λf.λx.f (f x)) (λx.x))",
    ];
    for (const expression of testCases) {
      console.log("\nTesting expression:", expression);
      console.log("-------------------");
      console.log(`1. ${expression}`);
      if (!this.hasBalancedParentheses(expression)) {
        console.log(
          "Expression has unbalanced parentheses - no reduction performed."
        );
        console.log("-------------------");
        continue;
      }
      const reducedExpression = this.reduceOnce(expression, "normal order");
      if (reducedExpression === expression) {
        console.log("No reduction possible.");
      } else {
        console.log(`2. ${reducedExpression}`);
      }
      console.log("-------------------");
    }
  }
}
