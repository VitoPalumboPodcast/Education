import { AccessibilitySettings, LessonData } from '../types';

function escapeHTML(value: string) {
  return value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
}

async function loadAsset(url: string) {
  const response=await fetch(url);
  if(!response.ok)throw new Error('Impossibile incorporare i file dell’app.');
  return response.text();
}

// L'HTML scaricato usa il bundle di produzione e i CSS dell'app stessa.
// In questo modo quiz, impostazioni, immagini e lettura rimangono disponibili.
export async function generateStandaloneHTML(data: LessonData,settings: AccessibilitySettings) {
  const embeddedScript=document.querySelector<HTMLScriptElement>('#leggo-app-script');
  const moduleScript=document.querySelector<HTMLScriptElement>('script[type="module"][src]');
  const javascript=embeddedScript?.textContent||await loadAsset(moduleScript!.src);
  const embeddedCSS=document.querySelector<HTMLStyleElement>('#leggo-app-style');
  const cssLinks=Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
    .filter(link=>new URL(link.href).origin===location.origin);
  const css=embeddedCSS?.textContent||(await Promise.all(cssLinks.map(link=>loadAsset(link.href)))).join('\n');
  if(!javascript||!css)throw new Error('Il pacchetto di produzione non è disponibile.');
  const diagramPreviews={...data.diagramPreviews};
  document.querySelectorAll<HTMLElement>('[data-diagram-key]').forEach(node=>{
    const svg=node.querySelector('svg');
    if(svg&&node.dataset.diagramKey)diagramPreviews[node.dataset.diagramKey]='data:image/svg+xml,'+
      encodeURIComponent(new XMLSerializer().serializeToString(svg));
  });
  const image={...data.image};
  await Promise.all(Object.entries(image).map(async ([key,item])=>{
    if(!item.src||!/^https?:\/\//i.test(item.src)||item.inlineSvg)return;
    try{
      const response=await fetch(item.src,{signal:AbortSignal.timeout(8000)});
      if(!response.ok)return;
      const blob=await response.blob();
      if(!blob.type.startsWith('image/'))return;
      const src=await new Promise<string>((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(String(reader.result));
        reader.onerror=reject;
        reader.readAsDataURL(blob);
      });
      image[key]={...item,src};
    }catch{/* L'immagine conserva l'URL se il server non autorizza il download. */}
  }));
  const lessonJSON=JSON.stringify({...data,image,diagramPreviews}).replaceAll('<','\\u003c');
  const settingsJSON=JSON.stringify(settings).replaceAll('<','\\u003c');
  const customStyle=document.querySelector<HTMLStyleElement>('#leggo-custom-style')?.textContent||'';
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHTML(data.title)} · LeggoChiaro</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
<style id="leggo-app-style">${css}</style>
<style id="leggo-custom-style">${customStyle}</style>
</head><body class="bg-slate-50 text-slate-900">
<div id="root"></div>
<script id="leggo-lesson" type="application/json">${lessonJSON}</script>
<script id="leggo-settings" type="application/json">${settingsJSON}</script>
<script id="leggo-app-script" type="module">${javascript.replace(/<\/script/gi,'<\\/script')}</script>
</body></html>`;
}
