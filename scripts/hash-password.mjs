import {passwordHash} from '../server/api.mjs';
import {readFileSync} from 'node:fs';
const p=readFileSync(0,'utf8').trimEnd();
if(p.length<20)throw new Error('Use a password of at least 20 characters.');
console.log(await passwordHash(p));
