import {cp,readFile,writeFile} from 'node:fs/promises';
import './build.mjs';
await cp('extension','dist',{recursive:true});
const css=await readFile('dist/styles.css','utf8');
await writeFile('dist/styles.css',css.replace('url("fonts/huiwen-mincho.otf") format("opentype")','local("Huiwen-Mincho"), local("汇文明朝体"), local("Songti SC")'));
const utils=await readFile('dist/card-utils.mjs','utf8');
await writeFile('dist/card-utils.mjs',utils.replace('"汇文明朝", "复古"', '"明朝体", "本机字体"'));
