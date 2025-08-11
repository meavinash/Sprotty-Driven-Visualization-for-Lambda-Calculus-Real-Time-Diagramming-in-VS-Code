grammar Lambda

entry Model:
    (declarations+=Declaration)*;

Declaration:
    Statement;

Statement:
    LetStatement | Expression;

LetStatement:
    'let' name=ID typeAnnotation=TypeAnnotation? '=' expr=Expression;

TypeAnnotation:
    ':' from=ID '->' to=ID;

Expression:
    Abstraction | ApplicationExpression | LetInExpression | IfExpression | ComparisonExpression | AdditiveExpression;

Abstraction:
    'λ' params+=Parameter (',' params+=Parameter)* '.' body=Expression;

ApplicationExpression:
    func=PrimaryExpression args+=PrimaryExpression*;

LetInExpression:
    'let' name=ID '=' value=Expression 'in' body=Expression;

IfExpression:
    'if' condition=Expression 'then' thenExpr=Expression 'else' elseExpr=Expression;

ComparisonExpression:
    left=AdditiveExpression operator=('==' | '!=' | '<=' | '>=' | '<' | '>') right=AdditiveExpression;

AdditiveExpression:
    left=MultiplicativeExpression ({infer AdditiveExpression} operator=('+' | '-') right=MultiplicativeExpression)*;

MultiplicativeExpression:
    left=PrimaryExpression ({infer MultiplicativeExpression} operator=('*' | '/' | '%') right=PrimaryExpression)*;

PrimaryExpression:
    ParenthesizedExpression |
    Variable |
    Literal;

ParenthesizedExpression:
    '(' expr=Expression ')';

Variable:
    value=ID;

Literal:
    value=INT;

Parameter:
    name=ID;

terminal INT returns number: /[0-9]+/;
terminal ID: /\^?[a-zA-Z][\w]*/;

hidden terminal WS: /\s+/;
hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;