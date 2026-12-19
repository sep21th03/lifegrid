const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const projectRoot = path.resolve(__dirname, '..');
const sourcePath = path.join(projectRoot, 'src/features/scene3d/buildWinterSceneHtml.ts');
const outputPath = path.join(projectRoot, 'src/features/scene3d/winterSceneSource.ts');
const sourceText = fs.readFileSync(sourcePath, 'utf8');
const sourceFile = ts.createSourceFile(
  sourcePath,
  sourceText,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);
const sceneFunction = sourceFile.statements.find(
  statement => ts.isFunctionDeclaration(statement) && statement.name?.text === 'winterScene',
);

if (!sceneFunction) {
  throw new Error('Could not find winterScene function');
}

const functionText = sourceText
  .slice(sceneFunction.getStart(sourceFile), sceneFunction.end)
  .replace(/^export\s+/, '');
const transpiled = ts.transpileModule(functionText, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2020,
  },
  reportDiagnostics: true,
});
const errors = (transpiled.diagnostics ?? []).filter(
  diagnostic => diagnostic.category === ts.DiagnosticCategory.Error,
);

if (errors.length > 0) {
  throw new Error(errors.map(error => ts.flattenDiagnosticMessageText(error.messageText, '\n')).join('\n'));
}

const output = `export const WINTER_SCENE_SOURCE = ${JSON.stringify(transpiled.outputText.trim())};\n`;
fs.writeFileSync(outputPath, output, 'utf8');
console.log(`Generated ${path.relative(projectRoot, outputPath)}`);