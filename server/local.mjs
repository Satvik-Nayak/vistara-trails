import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {handleRequest} from './worker.mjs';
export function createDB(filename=':memory:'){
 const sql=new DatabaseSync(filename);sql.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
 sql.exec('CREATE TABLE IF NOT EXISTS local_schema_migrations(name TEXT PRIMARY KEY)');
 for(const name of fs.readdirSync('migrations').filter(x=>x.endsWith('.sql')).sort()){if(sql.prepare('SELECT name FROM local_schema_migrations WHERE name=?').get(name))continue;sql.exec('BEGIN');try{sql.exec(fs.readFileSync('migrations/'+name,'utf8'));sql.prepare('INSERT INTO local_schema_migrations(name) VALUES(?)').run(name);sql.exec('COMMIT')}catch(e){sql.exec('ROLLBACK');throw e}}
 return {sql,prepare(query){let args=[];const p=sql.prepare(query);return {bind(...params){args=params.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v);return this},async all(){return {results:p.all(...args)}},async first(){return p.get(...args)||null},async run(){return {success:true,meta:p.run(...args)}}}}}
}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.woff2':'font/woff2','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain','.xml':'application/xml'};
export function localAssets(root=path.resolve('dist')){
 return {async fetch(req){const url=new URL(req.url),p=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return new Response('Not found',{status:404});return new Response(fs.readFileSync(p),{headers:{'Content-Type':types[path.extname(p)]||'application/octet-stream'}})}}
}
if(import.meta.url===new URL(process.argv[1], 'file:').href){
 const port=Number(process.env.PORT||4173),dbFile=process.env.DATABASE_PATH||'data/vistara.sqlite';fs.mkdirSync(path.dirname(dbFile),{recursive:true});
 const env={...process.env,DB:createDB(dbFile),ASSETS:localAssets()};
 http.createServer(async(req,res)=>{try{const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>1100000){res.writeHead(413);return res.end('Request too large')}chunks.push(c)}
 const input=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks)});
 const response=await handleRequest(input,env);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){console.error(e.name);if(!res.headersSent)res.writeHead(500);res.end('Server error')}}).listen(port,'127.0.0.1',()=>console.log('Vistara Trails running at http://127.0.0.1:'+port));
}
