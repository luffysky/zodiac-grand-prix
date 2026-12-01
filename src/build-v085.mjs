import fs from 'node:fs/promises';import {execFileSync} from 'node:child_process';import {mainBridgeTests,mainBridgeRuns} from './qa-main-bridge.mjs';
execFileSync(process.execPath,['build.mjs'],{stdio:'inherit'});
const report=JSON.parse(await fs.readFile('dist/qa.json','utf8'));
report.version='0.8.5-main-bridge-driveable';report.tests.push(...mainBridgeTests);report.mainBridgeRuns=mainBridgeRuns;report.scope={...report.scope,bridge:'continuous main-road bridge, shared grade, structural deck and direct forward control; 36 forward-only simulation traversals. Actual phone/GPU visual QA pending'};
await fs.writeFile('dist/qa.json',JSON.stringify(report,null,2));console.log('Main bridge QA: '+mainBridgeRuns.length+' traversals; '+report.tests.length+' total tests');