const fs=require('node:fs'),path=require('node:path');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
let files=0,errors=0;
function walk(dir){for(const name of fs.readdirSync(dir)){const p=path.join(dir,name);if(fs.statSync(p).isDirectory())walk(p);else if(/\.tsx?$/.test(name)&&!name.endsWith('.d.ts')){files++;const result=ts.transpileModule(fs.readFileSync(p,'utf8'),{fileName:p,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,isolatedModules:true},reportDiagnostics:true});for(const d of result.diagnostics??[]){if(d.category===ts.DiagnosticCategory.Error){errors++;console.error(p,ts.flattenDiagnosticMessageText(d.messageText,' '));}}}}}
for(const dir of ['client/src','server/src','server/tests'])walk(dir);
console.log(`${files} TypeScript/TSX files checked, ${errors} syntax errors. Not a semantic typecheck.`);process.exitCode=errors?1:0;
