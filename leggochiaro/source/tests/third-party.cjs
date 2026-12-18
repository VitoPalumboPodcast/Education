// Raccoglie i testi di licenza delle dipendenze presenti nell'installazione pnpm.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../node_modules/.pnpm');
const licenses=new Map();
for(const directory of fs.readdirSync(root,{withFileTypes:true})){
  if(!directory.isDirectory())continue;
  const versionStart=directory.name.indexOf('@',directory.name.startsWith('@')?1:0);
  if(versionStart<0)continue;
  const packageName=directory.name.slice(0,versionStart).replace('+','/');
  const packageRoot=path.join(root,directory.name,'node_modules',packageName);
  if(!fs.existsSync(path.join(packageRoot,'package.json')))continue;
  const info=JSON.parse(fs.readFileSync(path.join(packageRoot,'package.json'),'utf8'));
  const key=info.name+'@'+info.version;
  if(licenses.has(key))continue;
  const file=fs.readdirSync(packageRoot).find(name=>/^(license|licence|copying)(\.md|\.txt)?$/i.test(name));
  if(file)licenses.set(key,fs.readFileSync(path.join(packageRoot,file),'utf8').trim());
}
const text=['# Licenze delle dipendenze installate per la build LeggoChiaro',
  'La libreria italiana Spellophone viene caricata dal CDN. Sorgente e licenza GPL-3.0-or-later: https://spellophone.spellingcreator.org/',
  ...[...licenses].sort(([a],[b])=>a.localeCompare(b)).map(([name,value])=>'## '+name+'\n\n'+value)
].join('\n\n');
fs.writeFileSync(path.resolve(__dirname,'../THIRD_PARTY_NOTICES.txt'),text+'\n');
console.log(licenses.size+' testi di licenza raccolti');
