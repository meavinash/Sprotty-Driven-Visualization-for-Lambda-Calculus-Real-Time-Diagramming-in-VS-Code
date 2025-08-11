import { inject, injectable } from "inversify";
import {
  TOOLBAR_RELOAD_EVENT,
  toolbarEventEmitter,
} from "../events/toolbar-events";
import { IActionDispatcher, TYPES } from "sprotty";
import { RefreshAction } from "../actions/refresh-action";
import { LambdaParser } from "../parsers/parser";
import { ClickAction } from "../actions/click-action";
import { newReducer } from "../parsers/reducer-code";
import { ReducibleHighlighter } from "../parsers/reducible-highlighter";

export enum Evaluation {
  NORMAL_ORDER = "normal order",
  APPLICATIVE_ORDER = "applicative order",
  ANY_ORDER = "any order",
}
export class StateElement {
  htmlElement: HTMLElement;
  orderLevel: number;
  reducedExpression: string;
  clickedExp: string;

  constructor(
    htmlElement: HTMLElement,
    orderLevel: number,
    reducedExpression: string,
    clickedExp: string
  ) {
    this.clickedExp = clickedExp;
    this.htmlElement = htmlElement;
    this.orderLevel = orderLevel;
    this.reducedExpression = reducedExpression;
  }

  get id(): string {
    return `${this.reducedExpression}-${this.orderLevel}`;
  }
}

@injectable()
export class DiagramState {
  private lambdaStates: StateElement[] = [];
  private currentStateIndex = -1;
  private evaluation: Evaluation = Evaluation.ANY_ORDER;

  @inject(TYPES.IActionDispatcher)
  protected readonly actionDispatcher: IActionDispatcher;

  private parser: LambdaParser;
  private reducibleHighlighter: ReducibleHighlighter;
  private newReducer: newReducer;

  constructor() {
    this.parser = new LambdaParser();
    this.newReducer = new newReducer();
    this.reducibleHighlighter = new ReducibleHighlighter();
  }

  addState(state: StateElement): void {
    this.lambdaStates.push(state);
    this.currentStateIndex = this.lambdaStates.length - 1;
    toolbarEventEmitter.emit(TOOLBAR_RELOAD_EVENT);
    this.actionDispatcher.dispatch(RefreshAction.create());
    this.actionDispatcher.dispatch(
      ClickAction.create({
        expression: state.reducedExpression,
        orderLevel: state.orderLevel,
        id: state.id,
      })
    );
  }

  goToPreviousState(): void {
    if (this.currentStateIndex > 0) {
      this.currentStateIndex--;
    }
  }

  getCurrentState(): StateElement | undefined {
    return this.lambdaStates[this.currentStateIndex];
  }

  getStates(): StateElement[] {
    return this.lambdaStates;
  }

  goToNextState(): void {
    if (this.currentStateIndex < this.lambdaStates.length - 1) {
      this.currentStateIndex++;
    }
  }

  goToFirstState(): void {
    this.currentStateIndex = 0;
  }

  goToLastState(): void {
    this.currentStateIndex = this.lambdaStates.length - 1;
  }

  // 0,1,2,3  1-> remove 2,3

  removeBelowStates(orderLevel: number) {
    this.lambdaStates = this.lambdaStates.filter((state) => {
      return state.orderLevel < orderLevel;
    });
  }

  setEvaluation(evaluation: Evaluation): void {
    this.evaluation = evaluation;
  }

  getEvaluation(): Evaluation {
    return this.evaluation;
  }

  clearStates(): void {
    const firstExpression = this.lambdaStates[0];
    this.lambdaStates = [];
    this.currentStateIndex = -1;
    if (firstExpression) {
      this.addNewExpression(
        document,
        firstExpression.reducedExpression,
        null,
        0,
        true
      );
    }
  }

  public addNewExpression(
    document: Document,
    clickedExp: string,
    remainingExpExceptClicked: string | null = null,
    orderLevel: number = 0,
    removeStates = false
  ) {
    if (Number.isNaN(orderLevel)) {
      return console.error("Invalid order level");
    }


    let reducedExpHtml;
    let reducedExp;
    if (orderLevel > 0) {
      let lambdaTree = this.parser.parse(clickedExp);
      const newReducedExpression = this.newReducer.reduceOnce(
        clickedExp,
        this.evaluation.toString()
      );

      reducedExpHtml = newReducedExpression;

      if (remainingExpExceptClicked) {
        reducedExpHtml = remainingExpExceptClicked.replace(
          "###",
          reducedExpHtml
        );
      }
      reducedExp = reducedExpHtml.replace(/\n/g, "");

      lambdaTree = this.parser.parse(reducedExpHtml);
      reducedExpHtml = this.reducibleHighlighter.markReducibleExpressions(
        lambdaTree,
        orderLevel.toString(),
        this.evaluation
      );

    } else {
      // first time
      const newReducedExpression = this.parser.parse(clickedExp);
      reducedExpHtml = this.reducibleHighlighter.markReducibleExpressions(
        newReducedExpression,
        orderLevel.toString(),
        this.evaluation
      );

      reducedExp = clickedExp;
    }

    const li = document.createElement("li");
    li.setAttribute("data-order-level", `${orderLevel}`);
    li.setAttribute("data-expression-id", `${clickedExp}-${orderLevel}`);
    li.setAttribute("class", "expression");
    li.innerHTML = reducedExpHtml;

    if (removeStates && !Number.isNaN(orderLevel)) {
      this.removeBelowStates(orderLevel);
    }

    const states = this.getStates();

    if (
      !states.find((state) => state.id === `${clickedExp}-${orderLevel}`) &&
      reducedExp
    ) {
      this.addState(new StateElement(li, orderLevel, reducedExp, clickedExp));
    }
  }
}
