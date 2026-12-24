// Reads the type definitions of fast-check: its functions with their constraints, its classes with their methods
import path from 'node:path';
import ts from 'typescript';

const CLASSES = ['Arbitrary', 'Random', 'Scheduler', 'Value'];
const IS_CONSTRAINTS = /(Constraints|Contraints|Parameters|Options)\w*\b/; // one of them has a typo in fast-check

/** @param directory where fast-check has been installed */
export function readApi(directory) {
  const entry = path.resolve(directory, '__entry.ts');
  const text = "export * from 'fast-check';\n";
  const options = {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ESNext,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    types: [],
  };
  const host = ts.createCompilerHost(options);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (file) => file === entry || fileExists.call(host, file);
  host.readFile = (file) => (file === entry ? text : readFile.call(host, file));
  host.getSourceFile = (file, ...rest) =>
    file === entry ? ts.createSourceFile(file, text, options.target) : getSourceFile.call(host, file, ...rest);

  const program = ts.createProgram([entry], options, host);
  const errors = ts.getPreEmitDiagnostics(program);
  if (errors.length > 0) throw new Error(ts.flattenDiagnosticMessageText(errors[0].messageText, '\n'));
  const checker = program.getTypeChecker();

  const constraintsOf = (type) => {
    if (type.isUnion()) return type.types.flatMap(constraintsOf);
    if (checker.isArrayType(type) || checker.isTupleType(type) || type.getCallSignatures().length > 0) return [];
    if (!IS_CONSTRAINTS.test(checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation))) return [];
    return checker.getPropertiesOfType(type).map((property) => property.name);
  };

  const functions = {};
  const classes = {};
  for (const exported of checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(entry)))) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    if (CLASSES.includes(exported.name)) {
      const members = checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol));
      classes[exported.name] = members.map((member) => member.name).filter((name) => /^[a-z]\w*$/i.test(name)).sort();
      continue;
    }
    if (!(symbol.flags & ts.SymbolFlags.Value) || exported.name.startsWith('__')) continue;

    const type = checker.getTypeOfSymbol(symbol);
    if (type.getCallSignatures().length === 0) continue;

    const parameters = type.getCallSignatures().flatMap((signature) => signature.getParameters());
    const types = parameters.map((p) => checker.getNonNullableType(checker.getTypeOfSymbol(p)));
    functions[exported.name] = [...new Set(types.flatMap(constraintsOf))].sort();
  }
  return { functions, classes };
}
