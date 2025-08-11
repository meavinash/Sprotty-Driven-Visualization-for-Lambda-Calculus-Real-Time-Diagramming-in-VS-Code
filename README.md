# Sprotty-Driven Visualization for Lambda Calculus
**Real-Time Diagramming in VS Code**

## Overview
This project brings **lambda calculus** to life inside **Visual Studio Code**.
Instead of squinting at walls of parentheses, you get an **interactive diagram** that updates in real time as you type, showing the structure of your expressions and each reduction step.

It’s built on two main technologies:
- **[Langium](https://github.com/langium/langium)** – Parses lambda calculus with a custom grammar, generates an AST, performs type checking, and handles reductions. *(Implemented by my colleague.)*
- **[Sprotty](https://github.com/eclipse/sprotty)** – Renders your lambda terms as scalable, interactive SVG diagrams directly in VS Code. *(Implemented by me.)*

The goal is simple: make learning, teaching, and debugging lambda calculus faster, clearer, and more intuitive.

## Key Features
- **Real-Time Visualization** – Edit a lambda term in the VS Code editor and instantly see its diagram update.
- **Step-by-Step Beta Reduction** – Click through reductions and watch arguments substitute into functions with smooth animations.
- **Alpha & Eta Reductions** – Automatic alpha-renaming to avoid variable capture and eta simplification for cleaner expressions.
- **Type Checking** – Built-in Hindley–Milner type inference to catch mistakes early.
- **IDE Integration** – Works inside VS Code, with syntax highlighting, error reporting, and diagram views side-by-side.
- **Performance Optimizations** – Incremental parsing, virtual DOM updates, and ELK-based layout for large expressions.

## Why This Matters
If you’ve ever tried to trace a complex lambda calculus expression by hand, you know how quickly it becomes an unreadable mess.
Most existing tools are:
- **Standalone** – You have to leave your coding environment.
- **Static** – No real-time feedback.
- **Non-interactive** – You can’t explore or manipulate the diagram directly.

This project fixes that by embedding the visualizations **inside your workflow**, turning abstract theory into something tangible.

## Getting Started

### Prerequisites
- **VS Code** (latest version recommended)
- **Node.js** (14+ or 16+)

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/meavinash/Sprotty-Driven-Visualization-for-Lambda-Calculus-Real-Time-Diagramming-in-VS-Code.git

   cd sprotty-lambda-vscode
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run in VS Code’s Extension Development Host:
   - Press `F5` in VS Code to launch the extension in a new window.

## Usage
1. Open or create a file with the `.lambda` extension.
2. Type a lambda expression, e.g.:
   ```
   (\x.x) (\y.y)
   ```
3. Watch the **diagram view** update instantly.
4. Use the diagram’s controls to:
   - Step through reductions
   - Inspect variable bindings
   - Zoom, pan, and rearrange nodes

## Example
**Expression:**
```
(\r.\b.r) (\y.y) a
```
**What you’ll see:**
1. Initial diagram: 3 lambdas, connected according to AST structure.
2. First beta-reduction: Highlights `(λr.λb.r) (λy.y)`.
3. Final normal form: `λy.y` (identity function).

## Roadmap
- [ ] Call-by-Need (lazy evaluation with sharing)
- [ ] DAG-based reduction visualization
- [ ] De Bruijn index support
- [ ] Collaborative real-time editing
- [ ] Tutorials inside VS Code

## Research Context
This project was developed as part of a **Master’s Thesis** in International Software System Science at the University of Bamberg.
It builds on academic work in lambda calculus visualization and language tooling, extending it with **modern IDE integration** and **real-time feedback**.

**Authorship Note:**
- **Sprotty integration and visualization** – implemented by me.
- **Langium grammar, parsing, and type checking** – implemented by my colleague.

## License
MIT License – free to use, modify, and share.
