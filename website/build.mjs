import {copyFile, lstat, mkdir, readdir, realpath, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

export const STATIC_FILES = Object.freeze(['index.html','styles.css','site.js','favicon.svg','robots.txt','sitemap.xml']);
export const SCREENSHOTS = Object.freeze(['launcher-folded.png','launcher-unfolded.png','notes-editor-folded.png','notes-editor-unfolded.png','split-folded.png','split-unfolded.png','weather-forecast-unfolded.png','meituan-merchant-workspace.png','spotify-parallel-player.png']);
export const PUBLISHED_FILES = Object.freeze([...STATIC_FILES,...SCREENSHOTS.map(name=>'assets/screenshots/'+name),'assets/demo-readme.mp4','.nojekyll']);
const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');

async function exists(file) {try {return await lstat(file);} catch(error) {if(error.code==='ENOENT')return null;throw error;}}
async function noSymlinks(root,target) {
  const relative=path.relative(root,target);
  if(relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))throw new Error('Path escapes project root');
  let current=root;
  for(const part of relative.split(path.sep).filter(Boolean)) {
    current=path.join(current,part);const stat=await exists(current);
    if(stat?.isSymbolicLink())throw new Error('Symlinks are not allowed in site inputs or output: '+current);
  }
}
async function checkExistingOutput(dir,prefix='') {
  if(!(await exists(dir)))return;
  for(const entry of await readdir(dir,{withFileTypes:true})) {
    const relative=prefix+entry.name;
    if(entry.isSymbolicLink())throw new Error('Symlinks are not allowed in site output');
    if(entry.isDirectory()) {
      if(!PUBLISHED_FILES.some(file=>file.startsWith(relative+'/')))throw new Error('Unexpected existing output directory: '+relative);
      await checkExistingOutput(path.join(dir,entry.name),relative+'/');
    } else if(!entry.isFile()||!PUBLISHED_FILES.includes(relative))throw new Error('Unexpected existing output file: '+relative);
  }
}
export async function buildSite({root=DEFAULT_ROOT,outDir='.site'}={}) {
  root=await realpath(root);
  const output=path.resolve(root,outDir),relative=path.relative(root,output);
  if(relative!=='.site'&&!relative.startsWith('.site'+path.sep))throw new Error('Output must be inside this checkout .site directory');
  await noSymlinks(root,output);
  const inputs=[...STATIC_FILES.map(name=>['website/'+name,name]),...SCREENSHOTS.map(name=>['media_sources/readme-screenshots/'+name,'assets/screenshots/'+name]),['media_sources/demo-readme.mp4','assets/demo-readme.mp4']];
  let bytes=0;
  for(const [source] of inputs) {
    const file=path.join(root,source);await noSymlinks(root,file);
    const stat=await lstat(file);
    if(!stat.isFile())throw new Error('Site input is not a regular file: '+source);
    bytes+=stat.size;
  }
  if(bytes>25*1024*1024)throw new Error('Site exceeds its 25 MiB public-asset budget');
  await checkExistingOutput(output);
  await mkdir(output,{recursive:true});
  for(const [source,destination] of inputs) {
    const target=path.join(output,destination);await mkdir(path.dirname(target),{recursive:true});
    await copyFile(path.join(root,source),target);
  }
  await writeFile(path.join(output,'.nojekyll'),'');
  return {output,files:PUBLISHED_FILES.length,bytes,networkDownloads:0};
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url) {
  const args=process.argv.slice(2);
  if(args.length!==0&&(args.length!==2||args[0]!=='--out-dir'))throw new Error('Usage: node website/build.mjs [--out-dir .site/NAME]');
  console.log(JSON.stringify(await buildSite({outDir:args[1]??'.site'}),null,2));
}
