/********************************************************************************
 * Copyright (c) 2023 TypeFox and others.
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

import { LangiumDocument, MaybePromise, URI } from "langium";
import { CodeActionProvider } from "langium/lsp";
import {
  CodeActionParams,
  Command,
  CodeAction,
  Position,
  WorkspaceEdit,
} from "vscode-languageserver";
import { Model } from "./generated/ast.js";

const CREATE_LET_KIND = "lambda.create.let";
const CREATE_IF_KIND = "lambda.create.if";

export class LambdaCodeActionProvider implements CodeActionProvider {
  getCodeActions(
    document: LangiumDocument<Model>,
    params: CodeActionParams
  ): MaybePromise<(Command | CodeAction)[] | undefined> {
    const model = document.parseResult.value;
    const result: CodeAction[] = [];
    const endOfDocument = document.textDocument.positionAt(
      document.textDocument.getText().length
    );
    if (matchesContext(CREATE_LET_KIND, params)) {
      result.push({
        kind: CREATE_LET_KIND,
        title: "New Let Statement",
        edit: createInsertWorkspaceEdit(
          document.uri,
          endOfDocument,
          "\n" +
            "let " +
            getNewName(
              "var",
              model.declarations.map((d) => (d as any).name)
            ) +
            " = 0"
        ),
      });
    }
    if (matchesContext(CREATE_IF_KIND, params)) {
      result.push({
        kind: CREATE_IF_KIND,
        title: "New If Expression",
        edit: createInsertWorkspaceEdit(
          document.uri,
          endOfDocument,
          "\n" + "if true then 1 else 0"
        ),
      });
    }
    return result;
  }
}

function matchesContext(kind: string, params: CodeActionParams): boolean {
  if (!params.context?.only) {
    return true;
  } else {
    return params.context.only.some((k) => kind.startsWith(k));
  }
}

function getNewName(prefix: string, siblings: string[]): string {
  for (let i = 0; ; i++) {
    const currentName = prefix + i;
    if (!siblings.some((s) => s === currentName)) {
      return currentName;
    }
  }
}

function createInsertWorkspaceEdit(
  uri: URI,
  position: Position,
  text: string
): WorkspaceEdit {
  return {
    changes: {
      [uri.toString()]: [
        {
          range: {
            start: position,
            end: position,
          },
          newText: text,
        },
      ],
    },
  };
}
