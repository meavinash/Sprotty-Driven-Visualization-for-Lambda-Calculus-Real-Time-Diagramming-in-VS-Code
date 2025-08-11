import "sprotty/css/sprotty.css";
import "../css/diagram.css";
import "../css/popup.css";
import "../css/toolbar.css";

import { Container, ContainerModule } from "inversify";
import {
  configureCommand,
  configureModelElement,
  CreateElementCommand,
  LogLevel,
  overrideViewerOptions,
  SLabelView,
  TYPES,
  loadDefaultModules,
  SLabelImpl,
  hoverFeedbackFeature,
  CircularNodeView,
  popupFeature,
  editLabelFeature,
  labelEditUiModule,
  moveFeature,
  editFeature,
  configureActionHandler,
  SEdgeImpl
} from "sprotty";
import { Graph, LambdaNode } from "./model";
import { ExtendedGraphView, PolylineArrowEdgeView } from "./views";
import toolbarModule from "./toolbar/toolbar.di.config";
import { DiagramState } from "./states";
import { RefreshAction, RefreshActionHandler } from "./actions/refresh-action";
import {
  InitDiagramAction,
  InitDiagramActionHandler,
} from "./actions/init-action";
const lambdaDiagramModule = new ContainerModule(
  (bind, unbind, isBound, rebind) => {
    const context = { bind, unbind, isBound, rebind };
    rebind(TYPES.LogLevel).toConstantValue(LogLevel.warn);

    configureModelElement(context, "graph", Graph, ExtendedGraphView, {
      enable: [hoverFeedbackFeature],
      disable: [popupFeature],
    });
    configureModelElement(context, "label", SLabelImpl, SLabelView, {
      enable: [editLabelFeature],
    });

    configureModelElement(context, "edge", SEdgeImpl, PolylineArrowEdgeView, {
      enable: [editFeature],
    });

    configureModelElement(context, "node", LambdaNode, CircularNodeView, {
      enable: [moveFeature],
      disable: [hoverFeedbackFeature],
    });
    configureActionHandler(context, RefreshAction.KIND, RefreshActionHandler);

    // Add to statesDiagramModule
    configureActionHandler(
      context,
      InitDiagramAction.KIND,
      InitDiagramActionHandler
    );

    configureCommand(context, CreateElementCommand);
  }
);

export function createLambdaDiagramContainer(widgetId: string): Container {
  const container = new Container();
  loadDefaultModules(container, { exclude: [labelEditUiModule] });
  container.bind(DiagramState).toSelf().inSingletonScope();
  container.load(lambdaDiagramModule);
  container.load(toolbarModule);
  overrideViewerOptions(container, {
    needsClientLayout: true,
    needsServerLayout: true,
    baseDiv: widgetId,
    hiddenDiv: widgetId + "_hidden",
    popupOpenDelay: 0,
  });

  return container;
}
