import { AbstractUIExtension } from "sprotty";
import { inject, injectable } from "inversify";
import { createElement } from "./utils/ui-utils";
import { DiagramState, Evaluation } from "../states";
import {
  TOOLBAR_RELOAD_EVENT,
  toolbarEventEmitter,
} from "../events/toolbar-events";

@injectable()
export class ToolBar extends AbstractUIExtension {
  static readonly ID = "toolbar-overlay";

  @inject(DiagramState)
  protected readonly diagramState: DiagramState;

  constructor() {
    super();
    toolbarEventEmitter.on(TOOLBAR_RELOAD_EVENT, this.reload.bind(this));
  }

  id(): string {
    return ToolBar.ID;
  }

  containerClass(): string {
    return `${ToolBar.ID}-container`;
  }

  initializeContents(containerElement: HTMLElement): void {
    console.log("Initializing toolbar contents");

    const toolbar = createElement("div", ["toolbar"]);
    toolbar.id = ToolBar.ID;
    toolbar.style.display = "flex";
    toolbar.style.flexDirection = "100%";

    const select = createElement("select", ["toolbar-select"]);
    select.id = "toolbar-select";
    select.style.height = "30px";

    Object.values(Evaluation).forEach((value) => {
      const option = createElement("option");
      option.innerText = value;
      select.appendChild(option);
    });

    select.addEventListener("change", (e) => {
      const target = e.target as HTMLSelectElement;
      const selectedValue = target.value as Evaluation;
      this.diagramState.setEvaluation(selectedValue as Evaluation);
      this.diagramState.clearStates();
    });

    (select as HTMLSelectElement).value = this.diagramState.getEvaluation();

    const expandableExpression = createElement("ul", ["expandable-expression"]);
    expandableExpression.style.flex = "1";
    expandableExpression.id = "expandable-expression";

    expandableExpression.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains("reducible")) {
        e.stopPropagation(); // Stop event bubbling to prevent parent reducibles from being affected

        const currentOrder = target.getAttribute("data-order-level") ?? "0";

        let order = 0;
        if (currentOrder) {
          order = parseInt(currentOrder, 10);
          order++;
        }

        let remainingText = (
          expandableExpression.querySelector(
            `[data-order-level="${order - 1}"]`
          ) as any
        )?.innerText;
        remainingText = remainingText.replace(target.innerText, "###");
        remainingText = remainingText.replace(/\n/g, "");

        this.diagramState.addNewExpression(
          document,
          target.innerText,
          remainingText,
          order,
          true
        );

        const allReducibles =
          expandableExpression.querySelectorAll(".reducible");
        allReducibles.forEach((elem) => {
          elem.classList.remove("hovered");
        });

        target.classList.add("hovered");
      }
    });

    expandableExpression.addEventListener("mouseover", (e) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains("reducible")) {
        const allReducibles =
          expandableExpression.querySelectorAll(".reducible");
        allReducibles.forEach((elem) => {
          elem.classList.remove("hovered");
        });

        target.classList.add("hovered");
      }
    });

    expandableExpression.addEventListener("mouseout", (e) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains("reducible")) {
        target.classList.remove("hovered");
      }
    });

    const states = this.diagramState
      .getStates()
      .sort((a, b) => a.orderLevel - b.orderLevel);

    for (const state of states) {
      expandableExpression.appendChild(state.htmlElement);
    }

    const leftContainer = createElement("div", ["toolbar-left"]);
    leftContainer.appendChild(select);

    const rightContainer = createElement("div", ["toolbar-right"]);
    rightContainer.appendChild(expandableExpression);

    toolbar.appendChild(leftContainer);
    toolbar.appendChild(rightContainer);
    containerElement.appendChild(toolbar);

    setTimeout(() => {
      expandableExpression.scrollTop = expandableExpression.scrollHeight;
    }, 200);
  }

  private reload(): void {
    const toolbarElement = document.getElementsByClassName(
      "toolbar-overlay-container"
    )[0];
    if (toolbarElement) {
      toolbarElement.innerHTML = ""; // Clear existing contents
      this.initializeContents(toolbarElement as HTMLElement);
    }
  }
}
