/********************************************************************************
 * Copyright (c) 2021-2022 TypeFox and others.
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License v. 2.0 which is available at
 * http://www.eclipse.org/legal/epl-2.0.
 *
 * This Source Code may also be made available under the following Secondary
 * Licenses when the conditions for such availability set forth in the Eclipse
 * Public License v. 2.0 are satisfied: GNU General Public License, version 2
 * with the GNU Classpath Exception which is available at
 * https://www.gnu.org/software/classpath/license.html.
 *
 * SPDX-License-Identifier: EPL-2.0 OR GPL-2.0 WITH Classpath-exception-2.0
 ********************************************************************************/

import { ValidationAcceptor, ValidationChecks } from "langium";
import {
  Model,
  LetStatement,
  Abstraction,
  IfExpression,
  Expression,
} from "./generated/ast.js";
import { LambdaServices } from "./lambda-module.js";

export function registerValidationChecks(services: LambdaServices) {
  const registry = services.validation.ValidationRegistry;
  const validator = services.validation.LambdaValidator;
  const checks: ValidationChecks<any> = {
    Model: validator.checkModel,
    LetStatement: validator.checkLetStatement,
    Abstraction: validator.checkAbstraction,
    IfExpression: validator.checkIfExpression,
    Expression: validator.checkExpression,
  };
  registry.register(checks, validator);
}

/**
 * Implementation of custom validations.
 */
export class LambdaValidator {
  checkModel(model: Model, accept: ValidationAcceptor): void {
    // Add custom validation logic for the Model here
  }

  checkLetStatement(
    letStatement: LetStatement,
    accept: ValidationAcceptor
  ): void {
    if (!letStatement.name) {
      accept("error", "Let statement must have a name", {
        node: letStatement,
        property: "name",
      });
    }
    if (!letStatement.expr) {
      accept("error", "Let statement must have an expression", {
        node: letStatement,
        property: "expr",
      });
    }
  }

  checkAbstraction(abstraction: Abstraction, accept: ValidationAcceptor): void {
    if (abstraction.params.length === 0) {
      accept("error", "Abstraction must have at least one parameter", {
        node: abstraction,
        property: "params",
      });
    }
    if (!abstraction.body) {
      accept("error", "Abstraction must have a body", {
        node: abstraction,
        property: "body",
      });
    }
  }

  checkIfExpression(
    ifExpression: IfExpression,
    accept: ValidationAcceptor
  ): void {
    if (!ifExpression.condition) {
      accept("error", "If expression must have a condition", {
        node: ifExpression,
        property: "condition",
      });
    }
    if (!ifExpression.thenExpr) {
      accept("error", "If expression must have a then expression", {
        node: ifExpression,
        property: "thenExpr",
      });
    }
    if (!ifExpression.elseExpr) {
      accept("error", "If expression must have an else expression", {
        node: ifExpression,
        property: "elseExpr",
      });
    }
  }

  checkExpression(expression: Expression, accept: ValidationAcceptor): void {
    // Add custom validation logic for the Expression here
  }
}
