import ts from 'typescript';
import type { Diagnostic, Location, Source } from '@ripple/contracts';
export interface Binding {
    name: string;
    local: string;
    at: Location;
}
export interface Request {
    at: Location;
    specifier: string;
    bindings: Binding[];
    typeOnly: boolean;
    reexport: boolean;
}
export interface Facts extends Source {
    exports: string[];
    requests: Request[];
    diagnostics: Diagnostic[];
    complete: boolean;
}
// The host supplies exactly one virtual file. No module loader or user config runs.
export function extract(file: Source): Facts {
    const { path, source } = file;
    const sf = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
    const program = ts.createProgram([path], { noResolve: true, noLib: true, allowJs: true, jsx: ts.JsxEmit.Preserve }, {
        getSourceFile: name => name === path ? sf : undefined, getDefaultLibFileName: () => '', writeFile: () => { },
        getCurrentDirectory: () => '', getDirectories: () => [], fileExists: name => name === path,
        readFile: name => name === path ? source : undefined, getCanonicalFileName: name => name,
        useCaseSensitiveFileNames: () => true, getNewLine: () => '\n'
    });
    const location = (pos: number): Location => {
        const { line, character } = sf.getLineAndCharacterOfPosition(pos);
        return { path, line: line + 1, column: character + 1 };
    };
    const at = (n: ts.Node) => location(n.getStart(sf));
    const diagnostics: Diagnostic[] = program.getSyntacticDiagnostics(sf).map(d => ({
        code: 'syntax', at: location(d.start ?? 0), message: ts.flattenDiagnosticMessageText(d.messageText, ' ')
    }));
    const facts: Facts = { ...file, exports: [], requests: [], diagnostics, complete: diagnostics.length === 0 };
    if (!facts.complete)
        return facts;
    const warn = (n: ts.Node, message: string) => {
        facts.complete = false;
        diagnostics.push({ code: 'unsupported', at: at(n), message });
    };
    const names = new Set<string>(), locals = new Set<string>();
    const publish = (n: ts.Node, name: string) => {
        if (names.has(name))
            warn(n, 'Duplicate export ' + name);
        names.add(name);
    };
    const has = (n: ts.Node, k: ts.SyntaxKind) => ts.canHaveModifiers(n) && ts.getModifiers(n)?.some(m => m.kind === k);
    for (const n of sf.statements) {
        if (has(n, ts.SyntaxKind.DeclareKeyword))
            continue;
        if ((ts.isFunctionDeclaration(n) && n.body || ts.isClassDeclaration(n)) && n.name)
            locals.add(n.name.text);
        if (ts.isVariableStatement(n))
            for (const d of n.declarationList.declarations)
                if (ts.isIdentifier(d.name))
                    locals.add(d.name.text);
    }
    for (const n of sf.statements) {
        if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
            const c = n.importClause, b = c?.namedBindings, bindings: Binding[] = [];
            if (c?.name)
                bindings.push({ name: 'default', local: c.name.text, at: at(c.name) });
            if (b && ts.isNamedImports(b))
                for (const e of b.elements) {
                    if (!e.isTypeOnly)
                        bindings.push({ name: (e.propertyName ?? e.name).text, local: e.name.text, at: at(e) });
                    else
                        diagnostics.push({ code: 'type', message: 'Type-only binding skipped', at: at(e) });
                }
            const typeOnly = !!c?.isTypeOnly || !!(b && ts.isNamedImports(b) && b.elements.length && !bindings.length);
            facts.requests.push({ at: at(n), specifier: n.moduleSpecifier.text, bindings, typeOnly, reexport: false });
        }
        else if (ts.isExportDeclaration(n)) {
            if (n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
                facts.requests.push({ at: at(n), specifier: n.moduleSpecifier.text, bindings: [], typeOnly: n.isTypeOnly, reexport: true });
                warn(n, 'Re-export binding checks are unsupported');
            }
            else if (n.exportClause && ts.isNamedExports(n.exportClause)) {
                for (const e of n.exportClause.elements) {
                    if (!n.isTypeOnly && !e.isTypeOnly && locals.has((e.propertyName ?? e.name).text))
                        publish(e, e.name.text);
                    else
                        warn(e, 'Unknown local value or type-only export');
                }
            }
        }
        else if (ts.isExportAssignment(n)) {
            if (n.isExportEquals)
                warn(n, 'CommonJS export assignment');
            else
                publish(n, 'default');
        }
        else if (has(n, ts.SyntaxKind.ExportKeyword)) {
            if (has(n, ts.SyntaxKind.DeclareKeyword) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n))
                warn(n, 'Type or ambient export');
            else if (has(n, ts.SyntaxKind.DefaultKeyword))
                publish(n, 'default');
            else if ((ts.isFunctionDeclaration(n) && n.body || ts.isClassDeclaration(n)) && n.name)
                publish(n, n.name.text);
            else if (ts.isVariableStatement(n)) {
                for (const d of n.declarationList.declarations) {
                    if (ts.isIdentifier(d.name))
                        publish(d, d.name.text);
                    else
                        warn(d, 'Destructured export');
                }
            }
            else
                warn(n, 'Unsupported export syntax');
        }
    }
    function visit(n: ts.Node) {
        if (ts.isImportEqualsDeclaration(n) || ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || ts.isIdentifier(n.expression) && n.expression.text === 'require') ||
            ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression) && ['exports', 'module'].includes(n.expression.text))
            warn(n, 'Dynamic imports and CommonJS are outside coverage');
        ts.forEachChild(n, visit);
    }
    visit(sf);
    facts.exports = [...names].sort();
    return facts;
}
