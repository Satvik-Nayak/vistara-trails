import {build} from 'esbuild';
import fs from 'node:fs';
await build({entryPoints:['server/worker.mjs'],outfile:'dist/_worker.js',bundle:true,format:'esm',platform:'browser',target:'es2022'});
fs.writeFileSync('dist/_routes.json',JSON.stringify({version:1,include:['/*'],exclude:['/assets/*','/photos/*','/vendor/*','/favicon.svg']}));
