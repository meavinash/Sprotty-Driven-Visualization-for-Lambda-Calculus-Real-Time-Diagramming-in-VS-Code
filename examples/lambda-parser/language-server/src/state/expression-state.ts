export class ExpressionStateService {
  private currentExpression: string | undefined;

  setExpression(expression: string): void {
    this.currentExpression = expression;
  }

  getExpression(): string | undefined {
    return this.currentExpression;
  }

  clearExpression(): void {
    this.currentExpression = undefined;
  }
}
