import fs from 'node:fs/promises';import {fingerprintFrontend} from './fingerprint-frontend.mjs';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {zipSync} from 'fflate';
import {renderBudgetTests} from './qa-render-budget.mjs';
import {admissionTests,serviceQA} from './qa-admission.mjs';import {workerQA} from './qa-worker.mjs';import {validPublicOrigin} from './room-service.js';
for(let f of ['admission.js','worker.mjs','room-service.js','online-client.js','app.js'])execFileSync(process.execPath,['--check',f],{stdio:'inherit'});
execFileSync(process.execPath,['qa-render-start.mjs'],{stdio:'inherit'});
await serviceQA();const worker=await workerQA();admissionTests.push({name:'actual local Cloudflare workerd Durable Object two-socket test, admission, synchronized race, forged input and resume',result:'PASS'});
execFileSync(process.execPath,['build-v011.mjs'],{stdio:'inherit'});await fs.copyFile('room-service.js','dist/room-service.js');
const raw=process.env.ZODIAC_ROOM_URL||'',endpoint=validPublicOrigin(raw);if(raw&&!endpoint)throw Error('Invalid ZODIAC_ROOM_URL; expected HTTPS workers.dev or snowrealm.pet');
await fs.writeFile('dist/room-service.json',JSON.stringify({schema:1,protocol:1,enabled:!!endpoint,endpoint}));
const names=['worker.mjs','wrangler.toml','admission.js','online-room.js','online-protocol.js','simulation.js','collision.js','bridges.js','environment.js','race-mechanisms.js','qa-worker.mjs','qa-admission.mjs','room-service.js','test-worker.mjs','DEPLOY-ZODIAC.md'];
let release=[];for(let f of names){let b=await fs.readFile(f);release.push({path:f,sha256:createHash('sha256').update(b).digest('hex'),content:b.toString('utf8')})}
const pkg=JSON.stringify({name:'snowrealm-zodiac-realtime',version:'0.12.0',private:true,type:'module',scripts:{test:'node test-worker.mjs',deploy:'wrangler deploy --var ROOMS_ENABLED:true'},devDependencies:{wrangler:'^4.0.0',miniflare:'^4.0.0',esbuild:'^0.25.0'}},null,2);
release.push({path:'package.json',sha256:createHash('sha256').update(pkg).digest('hex'),content:pkg});
await fs.mkdir('dist/realtime-deploy',{recursive:true});for(let f of release)await fs.writeFile('dist/realtime-deploy/'+f.path,f.content);
await fs.writeFile('dist/realtime-deploy/manifest.json',JSON.stringify(release.map(({path,sha256})=>({path,sha256})),null,2));
await fs.writeFile('dist/zodiac-worker.zip',zipSync(Object.fromEntries(release.map(x=>[x.path,new TextEncoder().encode(x.content)])),{level:6}));
let report=JSON.parse(await fs.readFile('dist/qa.json','utf8'));report.version='0.14.0-mobile-controls';report.tests.push(...admissionTests,...renderBudgetTests);report.worker=worker;report.publicRoomConfigured=!!endpoint;report.scope={...report.scope,online:'local Cloudflare workerd and TCP WebSocket verified; owner-enabled public endpoint only; persistent admission limits, no raw IP persistence, shareable invite; actual Cloudflare hosted deployment and cross-device play pending if endpoint unset; guest rooms not ranked'};await fs.writeFile('dist/qa.json',JSON.stringify(report,null,2));console.log('V0.14 '+report.tests.length+' tests; '+JSON.stringify(worker));
await fingerprintFrontend();
