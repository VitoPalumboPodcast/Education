const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const os=require('node:os');

async function localServer(){
  const root=path.resolve(__dirname,'../dist');
  const server=http.createServer((request,response)=>{
    const relative=decodeURIComponent(new URL(request.url,'http://localhost').pathname).replace(/^\//,'')||'index.html';
    const file=path.resolve(root,relative);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){response.writeHead(404).end();return;}
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(file)]||'application/octet-stream';
    response.writeHead(200,{'Content-Type':mime});fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  return {server,url:'http://127.0.0.1:'+server.address().port+'/'};
}

(async()=>{
  const {server,url:localUrl}=await localServer();
  const url=process.argv[2]||localUrl;
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const destination=path.join(os.tmpdir(),'leggochiaro-test-'+Date.now()+'.html');
  try{
    const page=await browser.newPage({viewport:{width:1366,height:850},acceptDownloads:true});
    page.on('pageerror',error=>console.error('ERRORE PAGINA',error.message));
    page.on('dialog',async dialog=>{console.error('DIALOGO',dialog.message());await dialog.dismiss();});
    await page.addInitScript(()=>{
      window.testAudio=[];
      const Original=window.Audio;
      window.Audio=function(...args){
        const audio=new Original(...args);
        window.testAudio.push(audio);
        return audio;
      };
      if(window.speechSynthesis)Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[{name:'English',lang:'en-US',voiceURI:'en'}]});
    });
    await page.goto(url);
    await page.getByText('Publio Virgilio Marone',{exact:true}).first().waitFor();
    const button=text=>page.locator('button').filter({hasText:text}).first();
    await button('Semplificato').click();
    await page.getByText('Versione Semplificata',{exact:true}).waitFor();
    await button('Standard').click();
    for(const answer of ['Epicureismo','Poesie pastorali','Un protettore dei poeti'])await button(answer).click();
    await button('Controlla Risposte').click();
    await page.getByText('Punteggio: 3 / 3').waitFor();
    await page.waitForSelector('[data-diagram-key] svg',{timeout:20000});
    await button('Opzioni').click();
    const [download]=await Promise.all([page.waitForEvent('download'),button('Esporta come App (HTML)').click()]);
    await download.saveAs(destination);
    const offline=await browser.newPage({offline:true});
    offline.on('pageerror',error=>console.error('ERRORE EXPORT',error.message));
    await offline.goto(pathToFileURL(destination).href);
    await offline.getByText('Publio Virgilio Marone',{exact:true}).first().waitFor({timeout:15000});
    await offline.getByText('Mappa concettuale',{exact:true}).first().waitFor();
    await offline.locator('button').filter({hasText:'Semplificato'}).first().click();
    await offline.getByText('Versione Semplificata',{exact:true}).waitFor();
    await offline.getByText('Controlla Risposte').waitFor();
    await offline.close();
    console.log('Esempio, quiz ed esportazione riaperta offline OK');

    await page.reload();
    await button('Opzioni').click();
    await page.locator('[contenteditable=true]').fill('Il cielo\nLa pioggia arriva dopo le nuvole.');
    await button('Visualizza Testo').click();
    await page.getByText('Inserimento manuale',{exact:true}).waitFor();
    await button('Ascolta').click();
    await page.waitForFunction(()=>window.testAudio.some(audio=>audio.currentTime>0),{},{timeout:20000});
    assert.ok(await page.locator('.karaoke-highlight').count());
    const stop=page.locator('button[title="Ferma Lettura"]');
    if(await stop.count())await stop.click();
    await page.reload();
    const fixtures=path.resolve(__dirname,'fixtures');
    for(const ext of ['docx','pdf']){
      await button('Opzioni').click();
      await page.locator('input[type=file]').setInputFiles(path.join(fixtures,'leggo-prova.'+ext));
      await page.getByText('Importato da '+ext.toUpperCase(),{exact:true}).waitFor({timeout:20000});
      assert.match(await page.locator('main').innerText(),/L’acqua evapora/);
    }
    await button('Opzioni').click();
    await page.locator('input[type=file]').setInputFiles(path.join(fixtures,'demo-crisi-repubblicana.json'));
    await page.locator('main h1').filter({hasText:'Crisi della Repubblica romana'}).waitFor();
    assert.match(await page.locator('main').innerText(),/Gracchi/);
    await button('Opzioni').click();
    const [json]=await Promise.all([page.waitForEvent('download'),button('Salva JSON modificabile').click()]);
    const parsed=JSON.parse(fs.readFileSync(await json.path(),'utf8'));
    assert.match(parsed.title,/Crisi della Repubblica romana/);
    console.log('Voce italiana integrata, DOCX, PDF, import PageLayout e salvataggio JSON OK');
    const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await mobile.goto(url);
    await mobile.getByText('Publio Virgilio Marone',{exact:true}).first().waitFor();
    await mobile.locator('button[title="Opzioni di Accessibilità"]').click();
    await mobile.locator('#reading-profile').selectOption('dsa');
    await mobile.getByText('Divisione indicativa in sillabe').click();
    await mobile.waitForSelector('.syllable-separator',{state:'attached'});
    const [viewport,width]=await mobile.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
    assert.equal(viewport,width);
    console.log('Profilo DSA, sillabe e pannello a 390 px OK');
  }finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
