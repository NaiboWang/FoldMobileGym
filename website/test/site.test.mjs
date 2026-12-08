import test from 'node:test';
import assert from 'node:assert/strict';
import {copyFile,lstat,mkdir,mkdtemp,readFile,realpath,rm,symlink,writeFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {buildSite,STATIC_FILES,SCREENSHOTS,PUBLISHED_FILES} from '../build.mjs';
const SITE=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
async function fixture(t) {
  const temp=await mkdtemp(path.join(os.tmpdir(),'foldmobilegym-site-test-'));
  const root=await realpath(temp),parent=await realpath(os.tmpdir());
  t.after(async()=>{
    const actual=await realpath(root);
    assert.equal(path.dirname(actual),parent);
    assert.ok(path.basename(actual).startsWith('foldmobilegym-site-test-'));
    await rm(actual,{recursive:true,force:true});
  });
  await mkdir(path.join(root,'website'),{recursive:true});
  await mkdir(path.join(root,'media_sources/readme-screenshots'),{recursive:true});
  for(const file of STATIC_FILES)await copyFile(path.join(SITE,file),path.join(root,'website',file));
  for(const file of SCREENSHOTS)await writeFile(path.join(root,'media_sources/readme-screenshots',file),'public image fixture');
  await writeFile(path.join(root,'media_sources/demo-readme.mp4'),'public video fixture');
  await writeFile(path.join(root,'website/PRIVATE-NOT-PUBLISHED.txt'),'must not ship');
  return root;
}
test('build includes only the explicit public allowlist and works at a project subpath',async t=>{
  const root=await fixture(t),report=await buildSite({root,outDir:'.site/FoldMobileGym'});
  assert.equal(report.files,PUBLISHED_FILES.length);assert.equal(report.networkDownloads,0);
  for(const file of PUBLISHED_FILES)assert.equal((await lstat(path.join(report.output,file))).isFile(),true);
  await assert.rejects(lstat(path.join(report.output,'PRIVATE-NOT-PUBLISHED.txt')),/ENOENT/);
  assert.ok((await readFile(path.join(report.output,'index.html'),'utf8')).includes('assets/screenshots/launcher-folded.png'));
});
test('a second build is idempotent',async t=>{
  const root=await fixture(t);const one=await buildSite({root});const two=await buildSite({root});
  assert.equal(one.bytes,two.bytes);assert.equal(one.files,two.files);
});
test('unknown files in output are preserved and block publication',async t=>{
  const root=await fixture(t);await mkdir(path.join(root,'.site'));
  const sentinel=path.join(root,'.site','private.txt');await writeFile(sentinel,'keep');
  await assert.rejects(buildSite({root}),/Unexpected existing output/);
  assert.equal(await readFile(sentinel,'utf8'),'keep');
});
test('output cannot overwrite project source or escape the checkout',async t=>{
  const root=await fixture(t);
  for(const outDir of ['website','media_sources','..','../other-site'])await assert.rejects(buildSite({root,outDir}),/Output must be inside/);
});
test('missing public media fails before creating output',async t=>{
  const root=await fixture(t);const video=path.join(root,'media_sources/demo-readme.mp4');
  await rm(video);await assert.rejects(buildSite({root}),/ENOENT/);
  await assert.rejects(lstat(path.join(root,'.site')),/ENOENT/);
});
test('symlinked assets are rejected',async t=>{
  const root=await fixture(t),source=path.join(root,'media_sources/readme-screenshots',SCREENSHOTS[0]);
  const target=path.join(root,'outside.png');await writeFile(target,'do not publish');await rm(source);
  try{await symlink(target,source);}catch(error){if(['EPERM','EACCES'].includes(error.code)){t.skip('Windows account cannot create symlinks');return;}throw error;}
  await assert.rejects(buildSite({root}),/Symlinks are not allowed/);
});
test('all local HTML resources and anchors resolve without root-relative paths',async()=>{
  const html=await readFile(path.join(SITE,'index.html'),'utf8');
  const ids=new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g),match=>match[1]));
  for(const [,url]of html.matchAll(/\b(?:src|href|poster)="([^"]+)"/g)){
    if(url.startsWith('https://'))continue;
    if(url.startsWith('#')){assert.ok(ids.has(url.slice(1)),url);continue;}
    assert.ok(!url.startsWith('/'),'Root-relative URL breaks GitHub project Pages: '+url);
    assert.ok(PUBLISHED_FILES.includes(url),'Resource not in publication allowlist: '+url);
  }
});
test('Chinese translation covers every translated HTML element',async()=>{
  const html=await readFile(path.join(SITE,'index.html'),'utf8'),js=await readFile(path.join(SITE,'site.js'),'utf8');
  const dictionary=js.split('const chinese = {')[1].split('const english =')[0];
  const keys=new Set(Array.from(dictionary.matchAll(/\b([A-Za-z][A-Za-z0-9]*):"/g),match=>match[1]));
  for(const [,key]of html.matchAll(/data-i18n="([^"]+)"/g))assert.ok(keys.has(key),'Missing translation: '+key);
});
test('research limits, local-run distinction, and MobileGym attribution remain explicit',async()=>{
  const html=await readFile(path.join(SITE,'index.html'),'utf8');
  for(const required of ['fixed-unfolded','does not mean every task','Model checkpoints are not included','showcase','MobileGym','CC BY-NC 4.0','No real calls'])assert.ok(html.includes(required),required);
  assert.equal(Array.from(html.matchAll(/<h1\b/g)).length,1);
});
test('page has no third-party executable resources, autoplay, or tracking',async()=>{
  const html=await readFile(path.join(SITE,'index.html'),'utf8'),js=await readFile(path.join(SITE,'site.js'),'utf8');
  assert.ok(html.includes("script-src 'self'"));assert.ok(html.includes("connect-src 'none'"));
  assert.ok(!/<script[^>]+src="https?:/i.test(html));assert.ok(!/\bautoplay\b/i.test(html));
  assert.ok(!/\b(?:fetch|eval)\s*\(/.test(js));
  const css=await readFile(path.join(SITE,'styles.css'),'utf8');
  assert.ok(css.includes('prefers-reduced-motion'));assert.ok(css.includes(':focus-visible'));
});
test('public task counts match the current manifest rather than claimed model results',async()=>{
  const manifest=JSON.parse(await readFile(path.join(SITE,'../tasks/unfolded_static/manifest.json'),'utf8'));
  const html=await readFile(path.join(SITE,'index.html'),'utf8');
  const templates=new Set(manifest.tasks.map(task=>task.card)).size;
  const counts=Object.fromEntries(['single_app','cross_app_sequential','multi_window'].map(family=>[family,manifest.tasks.filter(task=>task.family===family).length]));
  assert.equal(templates,50);assert.equal(manifest.tasks.length,120);
  assert.deepEqual(counts,{single_app:56,cross_app_sequential:24,multi_window:40});
  for(const number of [templates,manifest.tasks.length,...Object.values(counts)])assert.ok(html.includes('<strong>'+number+'</strong>'));
});
test('repository metadata contains exactly 20 descriptive topics and the intended project URL',async()=>{
  const config=JSON.parse(await readFile(path.join(SITE,'repository-settings.json'),'utf8'));
  assert.equal(config.topics.length,20);assert.equal(new Set(config.topics).size,20);
  for(const topic of config.topics)assert.match(topic,/^[a-z0-9][a-z0-9-]{0,49}$/);
  assert.equal(config.homepage,'https://naibowang.github.io/FoldMobileGym/');
});
test('deployment is main-only, never deploys pull requests, and checks Pages availability',async()=>{
  const workflow=await readFile(path.join(SITE,'../.github/workflows/project-page.yml'),'utf8');
  assert.ok(workflow.includes("github.event_name != 'pull_request' && github.ref == 'refs/heads/main' && needs.build.outputs.pages_enabled == 'true'"));
  assert.ok(workflow.includes("config?.build_type === 'workflow'"));
  assert.ok(workflow.includes('No site has been published by this run.'));
  for(const [,reference]of workflow.matchAll(/uses:\s+(\S+)/g))assert.match(reference,/@[a-f0-9]{40}$/);
  assert.ok(!workflow.includes('npm ci'));
});
