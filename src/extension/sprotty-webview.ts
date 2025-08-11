import * as vscode from 'vscode';
import { Disposable } from 'vscode';
import { LambdaTreeNode } from '../language/lamda-parser.js';

export class LambdaSprottyWebview implements Disposable {
    private _panel: vscode.WebviewPanel | undefined;
    private _disposables: vscode.Disposable[] = [];

    constructor(private readonly extensionUri: vscode.Uri) { }

    public show() {
        if (!this._panel) {
            console.log('Creating new webview panel');
            this._panel = vscode.window.createWebviewPanel(
                'lambdaDiagram',
                'Lambda Diagram',
                vscode.ViewColumn.Two,
                {
                    enableScripts: true,
                    localResourceRoots: [this.extensionUri],
                    retainContextWhenHidden: true
                }
            );

            this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        }
        this._panel.reveal();
    }

    private getResourceUri(resourcePath: string): string {
        return this._panel?.webview.asWebviewUri(
            vscode.Uri.joinPath(this.extensionUri, 'media', resourcePath)
        ).toString() ?? '';
    }

    private getDiagramHtml(tree: LambdaTreeNode): string {
        if (!this._panel) return '';

        const webviewUri = this.getResourceUri('webview.js');
        const styleUri = this.getResourceUri('styles/diagram.css');
        const mainUri = this.getResourceUri('main.js');

        const cspSource = this._panel.webview.cspSource;

        return `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <meta http-equiv="Content-Security-Policy"
                    content="default-src 'none';
                            style-src ${cspSource} 'unsafe-inline';
                            script-src ${cspSource} 'unsafe-inline';
                            img-src ${cspSource} https:;">
                <title>Lambda Diagram</title>
                <link rel="stylesheet" href="${styleUri}">
                <style>
                    body {
                        margin: 0;
                        padding: 20px;
                        background-color: #1e1e1e;
                        color: #cccccc;
                    }
                    #sprotty-container {
                        width: 100%;
                        height: calc(100vh - 40px);
                        border: 1px solid #444;
                    }
                </style>
            </head>
            <body>
                <div id="sprotty-container"></div>
                <script>
                    // Initialize global namespace
                    window.webview = {};
                    window.treeData = ${JSON.stringify(tree)};
                    window.vscode = acquireVsCodeApi();
                </script>
                <script src="${webviewUri}"></script>
                <script src="${mainUri}"></script>
            </body>
            </html>`;
    }

    public updateContent(tree: LambdaTreeNode): void {
        if (this._panel) {
            console.log('Generating HTML for tree');
            const html = this.getDiagramHtml(tree);
            console.log('Setting webview HTML');
            this._panel.webview.html = html;

            // Add error handler for webview
            this._panel.webview.onDidReceiveMessage(message => {
                if (message.type === 'error') {
                    console.error('Webview error:', message.error);
                }
            });

            // Send tree data to webview
            this._panel.webview.postMessage({ type: 'updateTree', tree });
        }
    }

    public dispose() {
        this._panel?.dispose();
        this._panel = undefined;

        while (this._disposables.length) {
            const disposable = this._disposables.pop();
            disposable?.dispose();
        }
    }
}