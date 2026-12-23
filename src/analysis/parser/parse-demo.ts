import ts from "typescript";
import type { AnalysisResult, DemoFiles } from "@/analysis/demo";

// Only the two in-memory modules exist. Never read disk or evaluate the source.
export function parseDemo(files: DemoFiles): AnalysisResult {
  const [library, consumer] = files.map(({ path, source }) =>
    ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS),
  );
  if (!library || !consumer || library.fileName === consumer.fileName)
    throw new Error("Expected two distinct files.");
  const sources = [library, consumer];
  const program = ts.createProgram(
    sources.map((file) => file.fileName),
    { noLib: true, noResolve: true, noEmit: true },
    {
      getSourceFile: (path) => sources.find((file) => file.fileName === path),
      getDefaultLibFileName: () => "",
      getCurrentDirectory: () => "",
      getCanonicalFileName: (path) => path,
      useCaseSensitiveFileNames: () => true,
      getNewLine: () => "\n",
      fileExists: (path) => sources.some((file) => file.fileName === path),
      readFile: (path) => sources.find((file) => file.fileName === path)?.text,
      writeFile: () => {
        throw new Error("Read only.");
      },
    },
  );
  if (program.getSyntacticDiagnostics().length) throw new Error("Invalid TypeScript syntax.");
  for (const statement of consumer.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier))
      continue;
    const specifier = statement.moduleSpecifier.text;
    const bindings = statement.importClause?.namedBindings;
    if (
      specifier !== `./${library.fileName.replace(/\.ts$/, "")}` ||
      !bindings ||
      !ts.isNamedImports(bindings) ||
      statement.importClause?.isTypeOnly
    )
      continue;
    for (const binding of bindings.elements) {
      if (binding.isTypeOnly) continue;
      const name = (binding.propertyName ?? binding.name).text;
      const fn = library.statements.find(
        (node) =>
          ts.isFunctionDeclaration(node) &&
          node.name?.text === name &&
          node.body &&
          node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) &&
          !node.modifiers.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword),
      );
      if (fn)
        return {
          declaration: {
            file: library.fileName,
            name,
            line: library.getLineAndCharacterOfPosition(fn.getStart()).line + 1,
          },
          dependency: {
            from: consumer.fileName,
            to: library.fileName,
            specifier,
            line: consumer.getLineAndCharacterOfPosition(statement.getStart()).line + 1,
          },
        };
    }
  }
  throw new Error("No matching named function import.");
}
