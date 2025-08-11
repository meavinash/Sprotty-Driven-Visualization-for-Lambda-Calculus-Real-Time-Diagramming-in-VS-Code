import 'reflect-metadata';
import { injectable } from 'inversify';
import {
    ConsoleLogger,
    LogLevel,
    configureModelElement,
    TYPES,
    LocalModelSource,
    ViewerOptions,
    SGraphImpl,
    SNodeImpl,
    SEdgeImpl,
    SLabelImpl,
    IView,
    RenderingContext,
    SModelElementImpl,
    ComputedBoundsApplicator,
    defaultModule,
    IActionDispatcher,
    ActionDispatcher,
    KeyListener,
    MouseListener,
    ActionHandlerRegistry,
    ICommandStack,
    CommandStack
} from 'sprotty';
import { Container, ContainerModule, interfaces } from 'inversify';
import { VNode, h } from 'snabbdom';
import { LambdaTreeNode } from '../language/lamda-parser.js';
import { SModelElement } from 'sprotty-protocol';

// Element types
const ELEMENT_TYPES = {
    GRAPH: 'graph',
    NODE: 'node',
    EDGE: 'edge',
    LABEL: 'label'
} as const;

// Types and interfaces
interface LambdaNode extends SModelElement {
    type: typeof ELEMENT_TYPES.NODE;
    id: string;
    children: (LambdaEdge | LambdaLabel)[];
}

interface LambdaEdge extends SModelElement {
    type: typeof ELEMENT_TYPES.EDGE;
    id: string;
    sourceId: string;
    targetId: string;
}

interface LambdaLabel extends SModelElement {
    type: typeof ELEMENT_TYPES.LABEL;
    id: string;
    text: string;
}

@injectable()
class LambdaGraphView implements IView<SModelElementImpl> {
    render(model: Readonly<SGraphImpl>, context: RenderingContext, args?: {}): VNode | undefined {
        return h('div', {
            attrs: {
                id: model.id,
                class: 'sprotty-graph'
            }
        }, context.renderChildren(model));
    }
}

@injectable()
class LambdaNodeView implements IView<SModelElementImpl> {
    render(model: Readonly<SNodeImpl>, context: RenderingContext, args?: {}): VNode | undefined {
        return h('g', {
            attrs: {
                id: model.id,
                class: 'sprotty-node'
            }
        }, context.renderChildren(model));
    }
}

@injectable()
class LambdaEdgeView implements IView<SModelElementImpl> {
    render(model: Readonly<SEdgeImpl>, context: RenderingContext, args?: {}): VNode | undefined {
        return h('path', {
            attrs: {
                id: model.id,
                class: 'sprotty-edge'
            }
        });
    }
}

@injectable()
class LambdaLabelView implements IView<SModelElementImpl> {
    render(model: Readonly<SLabelImpl>, context: RenderingContext, args?: {}): VNode | undefined {
        return h('text', {
            attrs: {
                id: model.id,
                class: 'sprotty-label'
            }
        }, (model as any).text);
    }
}

function createNodes(tree: LambdaTreeNode): LambdaNode[] {
    if (!tree) return [];

    const nodeId = `node_${Math.random().toString(36).substr(2, 9)}`;
    const nodes: LambdaNode[] = [];

    const node: LambdaNode = {
        type: ELEMENT_TYPES.NODE,
        id: nodeId,
        children: [{
            type: ELEMENT_TYPES.LABEL,
            id: `${nodeId}_label`,
            text: getNodeLabel(tree)
        }]
    };
    nodes.push(node);

    if (tree.type === 'application') {
        const leftNodes = createNodes(tree.left);
        const rightNodes = createNodes(tree.right);
        nodes.push(...leftNodes, ...rightNodes);

        if (leftNodes.length > 0) {
            node.children.push({
                type: ELEMENT_TYPES.EDGE,
                id: `${nodeId}_left`,
                sourceId: nodeId,
                targetId: leftNodes[0].id
            });
        }

        if (rightNodes.length > 0) {
            node.children.push({
                type: ELEMENT_TYPES.EDGE,
                id: `${nodeId}_right`,
                sourceId: nodeId,
                targetId: rightNodes[0].id
            });
        }
    }

    return nodes;
}

function getNodeLabel(node: LambdaTreeNode): string {
    switch (node.type) {
        case 'variable': return node.value;
        case 'abstraction': return `λ${node.parameter}`;
        case 'application': return '@';
        default: return 'unknown';
    }
}

const lambdaModule = new ContainerModule((bind: interfaces.Bind) => {
    bind(ComputedBoundsApplicator).toSelf().inSingletonScope();
    bind(TYPES.ILogger).to(ConsoleLogger).inSingletonScope();
    bind(TYPES.LogLevel).toConstantValue(LogLevel.warn);
    bind(TYPES.ModelSource).to(LocalModelSource).inSingletonScope();
    bind<IActionDispatcher>(TYPES.IActionDispatcher).to(ActionDispatcher).inSingletonScope();
    bind(KeyListener).toSelf().inSingletonScope();
    bind(MouseListener).toSelf().inSingletonScope();
    bind(ActionHandlerRegistry).toSelf().inSingletonScope();
    bind(TYPES.ActionHandlerRegistration).to(ActionHandlerRegistry).inSingletonScope();
    bind<ICommandStack>(TYPES.ICommandStack).to(CommandStack).inSingletonScope();
    bind(TYPES.ActionHandlerRegistryProvider).toProvider<ActionHandlerRegistry>((context: interfaces.Context) => {
        return () => Promise.resolve(context.container.get(ActionHandlerRegistry));
    });

    configureModelElement({ bind, isBound: () => false }, ELEMENT_TYPES.GRAPH, SGraphImpl, LambdaGraphView);
    configureModelElement({ bind, isBound: () => false }, ELEMENT_TYPES.NODE, SNodeImpl, LambdaNodeView);
    configureModelElement({ bind, isBound: () => false }, ELEMENT_TYPES.EDGE, SEdgeImpl, LambdaEdgeView);
    configureModelElement({ bind, isBound: () => false }, ELEMENT_TYPES.LABEL, SLabelImpl, LambdaLabelView);
});

export function createLambdaDiagram(tree: LambdaTreeNode) {
    console.log('Creating diagram with tree:', tree);
    const container = new Container();
    container.load(lambdaModule);

    const viewerOptions: ViewerOptions = {
        baseDiv: 'sprotty-container',
        baseClass: 'sprotty',
        hiddenDiv: 'sprotty-hidden',
        hiddenClass: 'sprotty-hidden',
        popupDiv: 'sprotty-popup',
        popupClass: 'sprotty-popup',
        popupClosedClass: 'sprotty-popup-closed',
        needsClientLayout: true,
        needsServerLayout: false,
        // Add missing required properties
        popupOpenDelay: 1000,
        popupCloseDelay: 300,
        zoomLimits: {
            min: 0.01,
            max: 10
        },
        horizontalScrollLimits: {
            min: -100000,
            max: 100000
        },
        verticalScrollLimits: {
            min: -100000,
            max: 100000
        }
    };

    container.bind(TYPES.ViewerOptions).toConstantValue(viewerOptions);

    const modelSource = container.get<LocalModelSource>(TYPES.ModelSource);
    const model = {
        type: ELEMENT_TYPES.GRAPH,
        id: 'root',
        children: createNodes(tree)
    };

    console.log('Setting model:', model);
    modelSource.setModel(model);
    return container;
}


(window as any).webview = {
    createLambdaDiagram
};


const container = new Container();
container.load(defaultModule, lambdaModule);


window.addEventListener('message', event => {
    const message = event.data;
    if (message.type === 'updateTree') {
        console.log('Received tree update:', message.tree);
        createLambdaDiagram(message.tree);
    }
});
