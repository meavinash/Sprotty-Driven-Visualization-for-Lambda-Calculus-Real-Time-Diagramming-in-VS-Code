import { ContainerModule } from "inversify";
import {
  configureModelElement,
  ForeignObjectElementImpl,
  ForeignObjectView,
  hoverFeedbackFeature,
  HtmlRootImpl,
  HtmlRootView,
  moveFeature,
  SModelRootImpl,
  TYPES,
} from "sprotty";
import { ToolBar } from "./toolbar";
import { LambdaNode } from "../model";
import { InvisibleNode } from "../views";

const toolbarModule = new ContainerModule((bind, unbind, isBound, rebind) => {
  const context = { bind, unbind, isBound, rebind };

  bind(ToolBar).toSelf().inSingletonScope();
  configureModelElement(context, "html", HtmlRootImpl, HtmlRootView);
  configureModelElement(context, "palette", SModelRootImpl, HtmlRootView);
  bind(TYPES.IUIExtension).toService(ToolBar);
  configureModelElement(context, "welcome-node", LambdaNode, InvisibleNode, {
    enable: [moveFeature],
    disable: [hoverFeedbackFeature],
  });
  configureModelElement(
    context,
    "foreign-object",
    ForeignObjectElementImpl,
    ForeignObjectView
  );
});

export default toolbarModule;
