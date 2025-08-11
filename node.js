/**
 * Reduces a lambda expression by performing a single reduction step.
 * Supports normal order reduction with control over step type (alpha, beta, or both).
 * @param {string} expression - The lambda expression to reduce.
 * @param {string} reductionOrder - The reduction order ("normal order" only).
 * @param {string} [stepType="both"] - The type of reduction ("alpha", "beta", or "both").
 * @returns {Object|string} - Result object with steps and final result, or an error message.
 */
function reduceLambda(expression, reductionOrder, stepType = "both") {
  // Validate reduction order
  if (reductionOrder !== "normal order") {
    return "Invalid reduction order. Only 'normal order' is supported.";
  }

  // Validate step type
  const validStepTypes = ["alpha", "beta", "both"];
  if (!validStepTypes.includes(stepType)) {
    return "Invalid step type. Use 'alpha', 'beta', or 'both'.";
  }

  // Check for balanced parentheses
  if (!hasBalancedParentheses(expression)) {
    return {
      finalResult: "Error: Unbalanced parentheses in expression.",
      steps: [expression],
    };
  }

  // Normalize the expression by removing extra spaces
  const normalizedExpression = normalizeExpression(expression);
  const steps = [normalizedExpression];
  const currentExpression = normalizedExpression;

  // Perform one reduction step
  const reducedExpression = reduceOnce(
    currentExpression,
    reductionOrder,
    stepType
  );

  // Return result based on whether reduction occurred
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

/**
 * Performs a single reduction step on a lambda expression.
 * Identifies a redex and applies alpha or beta reduction as specified.
 * @param {string} expression - The lambda expression.
 * @param {string} order - The reduction order ("normal order").
 * @param {string} stepType - The type of reduction ("alpha", "beta", or "both").
 * @returns {string} - The expression after one reduction step or unchanged if no redex found.
 */
function reduceOnce(expression, order, stepType = "both") {
  if (order !== "normal order" || !hasBalancedParentheses(expression)) {
    return expression;
  }

  // Find the leftmost redex, preferring parenthesized ones
  const redexRange =
    findParenthesizedRedex(expression) || findLeftmostRedex(expression);

  if (!redexRange) {
    return expression; // No reducible expression found
  }

  const { start, end } = redexRange;

  // Handle alpha reduction if requested
  if (stepType === "alpha" || stepType === "both") {
    if (checkAlphaConversionNeeded(expression, start, end)) {
      return alphaConvertRedex(expression, start, end);
    }
    if (stepType === "alpha") {
      return expression; // Alpha not needed, and only alpha requested
    }
  }

  // Handle beta reduction if requested
  if (stepType === "beta" || stepType === "both") {
    return betaReduce(expression, start, end);
  }

  return expression; // No reduction applied
}

// ========================================
// Redex Finding Functions
// ========================================

/**
 * Finds a redex where the lambda is parenthesized, e.g., (λx.M) N.
 * @param {string} expression - The lambda expression.
 * @returns {Object|null} - { start, end } of the redex, or null if none found.
 */
function findParenthesizedRedex(expression) {
  if (!hasBalancedParentheses(expression)) {
    return null;
  }

  for (let i = 0; i < expression.length; i++) {
    if (expression[i] === "(" && expression.slice(i).startsWith("(λ")) {
      let depth = 1;
      let funcEndIndex = i + 1;

      // Find the closing parenthesis of the lambda function
      while (funcEndIndex < expression.length && depth > 0) {
        if (expression[funcEndIndex] === "(") depth++;
        else if (expression[funcEndIndex] === ")") depth--;
        funcEndIndex++;
      }

      // Check if a valid application follows
      if (
        depth === 0 &&
        funcEndIndex < expression.length &&
        expression[funcEndIndex] === " "
      ) {
        const argStart = funcEndIndex + 1;
        const argEnd = findExpressionEnd(expression, argStart);

        if (argEnd >= argStart) {
          const funcPart = expression.substring(i, funcEndIndex);
          if (isValidLambdaAbstraction(funcPart)) {
            return { start: i, end: argEnd };
          }
        }
      }
    }
  }
  return null;
}

/**
 * Finds the leftmost-outermost redex by parsing the expression into a tree.
 * @param {string} expression - The lambda expression.
 * @returns {Object|null} - { start, end } of the redex, or null if none found.
 */
function findLeftmostRedex(expression) {
  try {
    const parsedTree = parseApplications(expression);
    if (!parsedTree) return null;
    return findRedexInParsedExpr(parsedTree);
  } catch (error) {
    console.error("Error parsing expression:", error);
    return null;
  }
}

/**
 * Identifies a redex within a parsed expression tree.
 * @param {Object} node - The parsed expression node.
 * @returns {Object|null} - { start, end } of the redex, or null if none found.
 */
function findRedexInParsedExpr(node) {
  if (!node) return null;

  if (node.type === "application") {
    const leftExpr = node.left.expr.trim();

    // Check if the left side is a lambda abstraction
    const cleanLeftExpr =
      leftExpr.startsWith("(") && leftExpr.endsWith(")")
        ? leftExpr.slice(1, -1).trim()
        : leftExpr;

    if (cleanLeftExpr.startsWith("λ") && cleanLeftExpr.includes(".")) {
      return { start: node.start, end: node.end };
    }

    // Recursively search left, then right (leftmost strategy)
    return (
      findRedexInParsedExpr(node.left) || findRedexInParsedExpr(node.right)
    );
  }
  return null;
}

// ========================================
// Parsing Functions
// ========================================

/**
 * Parses a lambda expression into a left-associative application tree.
 * @param {string} expression - The lambda expression.
 * @returns {Object|null} - The parsed tree or null if invalid.
 */
function parseApplications(expression) {
  expression = expression.trim();
  const tokens = [];
  let index = 0;

  // Tokenize the expression into subexpressions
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
      const dotIndex = findAbstractionEnd(expression, index);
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
      while (index < expression.length && !/[\s()λ.]/.test(expression[index])) {
        index++;
      }
      tokens.push(expression.substring(start, index));
    }
  }

  // Build the application tree
  if (tokens.length === 0) return null;
  if (tokens.length === 1) {
    return {
      type: "atom",
      expr: tokens[0],
      start: 0,
      end: expression.length - 1,
    };
  }

  let application = {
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

/**
 * Finds the end index of an expression starting at a given position.
 * @param {string} expression - The lambda expression.
 * @param {number} start - The starting index.
 * @returns {number} - The end index of the expression.
 */
function findExpressionEnd(expression, start) {
  let depth = 0;
  for (let i = start; i < expression.length; i++) {
    if (expression[i] === "(") depth++;
    else if (expression[i] === ")") {
      depth--;
      if (depth < 0) return i - 1;
    } else if (expression[i] === " " && depth === 0) {
      return i - 1;
    }
  }
  return expression.length - 1;
}

/**
 * Finds the position of the dot in a lambda abstraction.
 * @param {string} expression - The lambda expression.
 * @param {number} start - The starting index of the lambda.
 * @returns {number} - The dot's index or -1 if not found.
 */
function findAbstractionEnd(expression, start) {
  let i = start + 1;
  while (i < expression.length && expression[i] !== ".") {
    if (/[\s()]/.test(expression[i])) return -1;
    i++;
  }
  return i < expression.length ? i : -1;
}

// ========================================
// Substitution and Alpha Conversion Functions
// ========================================

/**
 * Checks if alpha conversion is required to avoid variable capture in a redex.
 * @param {string} expression - The lambda expression.
 * @param {number} start - Start index of the redex.
 * @param {number} end - End index of the redex.
 * @returns {boolean} - True if alpha conversion is needed.
 */
function checkAlphaConversionNeeded(expression, start, end) {
  const redex = expression.substring(start, end + 1);
  const parts = splitApplicationAtTopLevel(redex);
  if (!parts) return false;

  const [func, arg] = parts;
  const lambdaParts = parseLambdaFunction(func);
  if (!lambdaParts) return false;

  const { varName, body } = lambdaParts;

  if (body.startsWith("λ")) {
    const dotIndex = findAbstractionEnd(body, 0);
    if (dotIndex !== -1) {
      const boundVar = body.substring(1, dotIndex).trim();
      if (boundVar === varName) return false; // Shadowing prevents capture
      return hasFreeOccurrence(arg, boundVar) || arg.trim() === boundVar;
    }
  }
  return false;
}

/**
 * Applies alpha conversion to a redex to rename bound variables.
 * @param {string} expression - The lambda expression.
 * @param {number} start - Start index of the redex.
 * @param {number} end - End index of the redex.
 * @returns {string} - The expression after alpha conversion.
 */
function alphaConvertRedex(expression, start, end) {
  const redex = expression.substring(start, end + 1);
  const parts = splitApplicationAtTopLevel(redex);
  if (!parts) return expression;

  const [func, arg] = parts;
  const originalFunc = func;
  const lambdaParts = parseLambdaFunction(func);
  if (!lambdaParts) return expression;

  const { varName, body, isParenthesized } = lambdaParts;

  if (body.startsWith("λ")) {
    const dotIndex = findAbstractionEnd(body, 0);
    if (dotIndex !== -1) {
      const boundVar = body.substring(1, dotIndex).trim();
      const lambdaBody = body.substring(dotIndex + 1).trim();

      if (
        boundVar === varName ||
        (!hasFreeOccurrence(arg, boundVar) && arg.trim() !== boundVar)
      ) {
        return expression; // No conversion needed
      }

      const newVar = generateFreshVariable(boundVar, expression + " " + arg);
      const alphaConvertedBody = substituteWithAlphaConversion(
        lambdaBody,
        boundVar,
        newVar
      );
      const newFuncInner = `λ${varName}.λ${newVar}.${alphaConvertedBody}`;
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

/**
 * Performs substitution with alpha conversion to avoid variable capture.
 * @param {string} body - The expression to substitute into.
 * @param {string} varName - The variable to replace.
 * @param {string} argument - The expression to substitute.
 * @returns {string} - The substituted expression.
 */
function substituteWithAlphaConversion(body, varName, argument) {
  body = body.trim();

  // Handle lambda abstractions
  if (body.startsWith("λ")) {
    const dotIndex = findAbstractionEnd(body, 0);
    if (dotIndex !== -1) {
      const boundVar = body.substring(1, dotIndex).trim();
      const innerBody = body.substring(dotIndex + 1).trim();

      if (boundVar === varName) return body; // Shadowing

      if (
        hasFreeOccurrence(argument, boundVar) ||
        argument.trim() === boundVar
      ) {
        const newVar = generateFreshVariable(boundVar, body + " " + argument);
        const alphaConvertedBody = substituteWithAlphaConversion(
          innerBody,
          boundVar,
          newVar
        );
        const substitutedBody = substituteWithAlphaConversion(
          alphaConvertedBody,
          varName,
          argument
        );
        return `λ${newVar}.${substitutedBody}`;
      }

      const newInnerBody = substituteWithAlphaConversion(
        innerBody,
        varName,
        argument
      );
      return `λ${boundVar}.${newInnerBody}`;
    }
  }

  // Handle parenthesized expressions
  if (
    body.startsWith("(") &&
    body.endsWith(")") &&
    isBalancedParentheses(body.slice(1, -1))
  ) {
    const inner = substituteWithAlphaConversion(
      body.slice(1, -1),
      varName,
      argument
    );
    return needsParentheses(inner) ? `(${inner})` : inner;
  }

  // Handle applications
  const spaceIndex = findTopLevelSpace(body);
  if (spaceIndex !== -1) {
    const left = body.substring(0, spaceIndex);
    const right = body.substring(spaceIndex + 1);
    let newLeft = substituteWithAlphaConversion(left, varName, argument);
    let newRight = substituteWithAlphaConversion(right, varName, argument);

    if (needsParenthesesForLeft(newLeft)) newLeft = `(${newLeft})`;
    if (needsParenthesesForRight(newRight)) newRight = `(${newRight})`;

    return `${newLeft} ${newRight}`;
  }

  // Handle variables
  return body === varName ? argument : body;
}

/**
 * Performs beta reduction on a redex by substituting the argument into the lambda body.
 * @param {string} expression - The lambda expression.
 * @param {number} start - Start index of the redex.
 * @param {number} end - End index of the redex.
 * @returns {string} - The expression after beta reduction.
 */
function betaReduce(expression, start, end) {
  const redex = expression.substring(start, end + 1);
  const parts = splitApplicationAtTopLevel(redex);
  if (!parts) return expression;

  const [func, arg] = parts;
  const lambdaParts = parseLambdaFunction(func);
  if (!lambdaParts) return expression;

  const { varName, body } = lambdaParts;
  let substituted = substituteWithAlphaConversion(body, varName, arg);

  // Add parentheses if the result needs them in context
  const needsParens =
    (substituted.startsWith("λ") || findTopLevelSpace(substituted) !== -1) &&
    (start > 0 || end < expression.length - 1);

  if (needsParens && !isWrappedInParentheses(substituted)) {
    substituted = `(${substituted})`;
  }

  return (
    expression.substring(0, start) + substituted + expression.substring(end + 1)
  );
}

// ========================================
// Helper Functions
// ========================================

/**
 * Normalizes an expression by removing extra spaces and adjusting parentheses spacing.
 * @param {string} expression - The lambda expression.
 * @returns {string} - The normalized expression.
 */
function normalizeExpression(expression) {
  let normalized = expression.trim().replace(/\s+/g, " ");
  while (normalized.includes("( ")) normalized = normalized.replace("( ", "(");
  while (normalized.includes(" )")) normalized = normalized.replace(" )", ")");
  return normalized;
}

/**
 * Checks if an expression has balanced parentheses.
 * @param {string} expression - The lambda expression.
 * @returns {boolean} - True if parentheses are balanced, false otherwise.
 */
function hasBalancedParentheses(expression) {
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

/**
 * Parses a lambda function into its variable and body components.
 * @param {string} func - The function part of a redex.
 * @returns {Object|null} - { varName, body, isParenthesized } or null if invalid.
 */
function parseLambdaFunction(func) {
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

/**
 * Splits an application into function and argument at the top level.
 * @param {string} expression - The application expression.
 * @returns {Array|null} - [function, argument] or null if not an application.
 */
function splitApplicationAtTopLevel(expression) {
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

/**
 * Checks if a string is fully wrapped in matching parentheses.
 * @param {string} str - The string to check.
 * @returns {boolean} - True if wrapped in parentheses, false otherwise.
 */
function isWrappedInParentheses(str) {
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

/**
 * Determines if an expression needs parentheses when used in a larger context.
 * @param {string} expression - The lambda expression.
 * @returns {boolean} - True if parentheses are needed.
 */
function needsParentheses(expression) {
  expression = expression.trim();
  if (isWrappedInParentheses(expression)) return false;
  if (findTopLevelSpace(expression) === -1 || expression.startsWith("λ"))
    return false;
  return true;
}

/**
 * Checks if the left part of an application needs parentheses.
 * @param {string} expression - The left expression.
 * @returns {boolean} - True if parentheses are needed.
 */
function needsParenthesesForLeft(expression) {
  expression = expression.trim();
  if (isWrappedInParentheses(expression)) return false;
  return expression.startsWith("λ") || findTopLevelSpace(expression) !== -1;
}

/**
 * Checks if the right part of an application needs parentheses.
 * @param {string} expression - The right expression.
 * @returns {boolean} - True if parentheses are needed.
 */
function needsParenthesesForRight(expression) {
  expression = expression.trim();
  if (isWrappedInParentheses(expression)) return false;
  return findTopLevelSpace(expression) !== -1;
}

/**
 * Validates if a string is a proper lambda abstraction (e.g., λx.M or (λx.M)).
 * @param {string} expression - The string to check.
 * @returns {boolean} - True if valid, false otherwise.
 */
function isValidLambdaAbstraction(expression) {
  expression = expression.trim();
  if (expression.startsWith("(") && expression.endsWith(")")) {
    expression = expression.slice(1, -1).trim();
  }

  if (!expression.startsWith("λ")) return false;
  const dotIndex = expression.indexOf(".");
  if (dotIndex === -1) return false;

  const varName = expression.substring(1, dotIndex).trim();
  return (
    varName &&
    !/[^a-zA-Z0-9']/.test(varName) &&
    expression.length > dotIndex + 1
  );
}

/**
 * Checks if a variable occurs freely in an expression.
 * @param {string} expression - The lambda expression.
 * @param {string} varName - The variable to check.
 * @returns {boolean} - True if the variable is free.
 */
function hasFreeOccurrence(expression, varName) {
  return hasFreeOccurrenceInner(expression, varName, []);
}

/**
 * Recursively checks for free occurrences, tracking bound variables.
 * @param {string} expression - The lambda expression.
 * @param {string} varName - The variable to check.
 * @param {string[]} boundVars - List of bound variables in scope.
 * @returns {boolean} - True if varName occurs freely.
 */
function hasFreeOccurrenceInner(expression, varName, boundVars) {
  expression = expression.trim();
  if (!expression) return false;

  if (!/[\s()λ.]/.test(expression) && expression === varName) {
    return !boundVars.includes(varName);
  }

  if (expression.startsWith("λ")) {
    const dotIndex = findAbstractionEnd(expression, 0);
    if (dotIndex !== -1) {
      const boundVar = expression.substring(1, dotIndex).trim();
      const body = expression.substring(dotIndex + 1).trim();
      return hasFreeOccurrenceInner(body, varName, [...boundVars, boundVar]);
    }
  }

  if (
    expression.startsWith("(") &&
    expression.endsWith(")") &&
    isBalancedParentheses(expression.slice(1, -1))
  ) {
    return hasFreeOccurrenceInner(expression.slice(1, -1), varName, boundVars);
  }

  const spaceIndex = findTopLevelSpace(expression);
  if (spaceIndex !== -1) {
    const left = expression.substring(0, spaceIndex);
    const right = expression.substring(spaceIndex + 1);
    return (
      hasFreeOccurrenceInner(left, varName, boundVars) ||
      hasFreeOccurrenceInner(right, varName, boundVars)
    );
  }

  return false;
}

/**
 * Generates a fresh variable name not present in the context.
 * @param {string} originalVar - The original variable name.
 * @param {string} context - The context to check against.
 * @returns {string} - A fresh variable name.
 */
function generateFreshVariable(originalVar, context) {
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
    if (v !== originalVar && !hasFreeOccurrence(context, v)) {
      return v;
    }
  }

  let newVar = originalVar;
  while (hasFreeOccurrence(context, newVar)) {
    newVar += "'";
  }
  return newVar;
}

/**
 * Finds the first space at the top level (not within parentheses).
 * @param {string} expression - The lambda expression.
 * @returns {number} - Index of the top-level space or -1 if none.
 */
function findTopLevelSpace(expression) {
  let depth = 0;
  for (let i = 0; i < expression.length; i++) {
    if (expression[i] === "(") depth++;
    else if (expression[i] === ")") depth--;
    else if (expression[i] === " " && depth === 0) return i;
  }
  return -1;
}

/**
 * Checks if a string has balanced parentheses.
 * @param {string} str - The string to check.
 * @returns {boolean} - True if balanced, false otherwise.
 */
function isBalancedParentheses(str) {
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
function testReductions() {
  const testCases = [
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

    if (!hasBalancedParentheses(expression)) {
      console.log(
        "Expression has unbalanced parentheses - no reduction performed."
      );
      console.log("-------------------");
      continue;
    }

    const reducedExpression = reduceOnce(expression, "normal order");

    if (reducedExpression === expression) {
      console.log("No reduction possible.");
    } else {
      console.log(`2. ${reducedExpression}`);
    }

    console.log("-------------------");
  }
}

// Run the test
testReductions();
