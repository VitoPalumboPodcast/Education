import DOMPurify from 'dompurify';
import {LessonData} from '../types';

const record=(value:unknown):value is Record<string,any>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const text=(value:unknown):value is string=>typeof value==='string'&&value.trim().length>0;
const clean=(value:string)=>DOMPurify.sanitize(value,{USE_PROFILES:{html:true}});
const plain=(value:string)=>{
  const fragment=document.createElement('template');
  fragment.innerHTML=clean(value);
  return fragment.content.textContent||'';
};

function fromPageLayout(input:Record<string,any>):LessonData {
  const ph=input.placeholders;
  const result:LessonData={title:ph.TITOLO_ARGOMENTO,placeholders:{},sectionTitles:{},sectionIcons:{},image:{},mermaid:{},glossario:input.glossario||[],quiz:[]};
  const section=(key:string,title:string,standard:string,simplified?:string)=>{
    if(!text(standard))return;
    result.sectionTitles[key]=title;
    result.placeholders[key]={standard,simplified:simplified||standard};
    result.sectionIcons[key]='fa-solid fa-book-open';
  };
  const join=(...values:unknown[])=>values.filter(text).map(value=>'<div>'+value+'</div>').join('');
  section('intro','Orientamento',join(ph.SCOP0_IN_2_RIGHE,ph.UTILITÀ_IN_2_RIGHE,ph.PRIMA_DI_INIZIARE),
    join(ph.SCOP0_IN_2_RIGHE,ph.UTILITÀ_IN_2_RIGHE,ph.PRIMA_DI_INIZIARE_SEMPLIFICATA||ph.PRIMA_DI_INIZIARE));
  const indices=Object.keys(ph).map(key=>key.match(/^MODULO_(\d+)_TITOLO$/)?.[1]).filter(Boolean).map(Number).sort((a,b)=>a-b);
  for(const index of indices){
    const key='MODULO_'+index+'_';
    const title=ph[key+'TITOLO']||'Modulo '+index;
    section('modulo'+index,title,join(ph[key+'DEFINIZIONE'],ph[key+'ESEMPIO'],ph[key+'CONTROESEMPIO'],ph[key+'APPROFONDIMENTO']),ph[key+'RISCRITTURA_SEMPLICE']);
  }
  section('primer',input.sectionTitles?.primer||'Concetti chiave',join(ph.DEFINIZIONE_OPERATIVA,ph.ESEMPIO_PULITO));
  section('attivazione',input.sectionTitles?.attivazione||'Ripasso iniziale',join(ph.DOMANDA_RIATTIVAZIONE_1,ph.OPZIONE_A,ph.OPZIONE_B,ph.DOMANDA_RIATTIVAZIONE_2,ph.FALSO_AMICO_1,ph.FALSO_AMICO_2));
  section('attivita',input.sectionTitles?.attivita||'Attività guidata',join(ph.ISTRUZIONI_COMPITO,ph.STEP_A,ph.STEP_B,ph.STEP_C,ph.AIUTO_1,ph.AIUTO_2,ph.SOLUZIONE_COMMENTATA));
  section('docente','Per il docente',join(ph.CRITERIO_1,ph.CRITERIO_2,ph.CRITERIO_3,ph.VARIANTE_BASE,ph.VARIANTE_INTERMEDIA,ph.VARIANTE_AVANZATA));
  if(input.image)result.image!.hero={src:input.image.src,caption:input.image.caption||input.image.ALT,inlineSvg:input.image.inlineSvg};
  if(text(input.mermaid)){
    result.mermaid!.mappa=input.mermaid;
    result.sectionTitles.mappa=input.sectionTitles?.schema||'Mappa concettuale';
  }
  (input.extraDiagrams||[]).forEach((diagram:any,index:number)=>{
    const key='mappa'+index;
    result.sectionTitles[key]=diagram.title||'Mappa';
    result.mermaid![key]=diagram.source;
  });
  result.quiz=(input.quiz||[]).map((question:any)=>({question:question.q,options:question.choices,answer:question.correct,hint:question.hint,explain:question.explain}));
  result.sectionTitles.quiz=input.sectionTitles?.quiz||'Verifica';
  result.sectionTitles.glossario=input.sectionTitles?.glossario||'Glossario';
  return result;
}

export function normalizeLesson(input: unknown):LessonData{
  if(!record(input))throw new Error('Il file deve contenere una lezione JSON.');
  const parsed=record(input.placeholders)&&text(input.placeholders.TITOLO_ARGOMENTO)?fromPageLayout(input):input;
  if(!text(parsed.title)||!record(parsed.placeholders)||!record(parsed.sectionTitles))throw new Error('Titolo, testi e sezioni sono obbligatori.');
  const result:LessonData={title:plain(parsed.title),subtitle:text(parsed.subtitle)?plain(parsed.subtitle):undefined,placeholders:{},sectionTitles:{},sectionIcons:{},image:{},mermaid:{},glossario:[],quiz:[]};
  if(!result.title.trim())throw new Error('Il titolo deve contenere testo.');
  for(const [key,value] of Object.entries(parsed.sectionTitles)){
    if(!/^[a-zA-Z0-9_-]+$/.test(key)||!text(value))throw new Error('Titolo di sezione non valido.');
    result.sectionTitles[key]=plain(value);
    const icon=parsed.sectionIcons?.[key];
    if(typeof icon==='string')result.sectionIcons[key]=icon.split(/\s+/).filter(item=>/^fa[a-z0-9-]*$/.test(item)).join(' ');
    const content=parsed.placeholders[key];
    if(typeof content==='string')result.placeholders[key]=clean(content);
    else if(record(content)){
      const standard=content.standard||content.simplified;
      if(!text(standard))throw new Error('Testo mancante nella sezione '+key+'.');
      result.placeholders[key]={standard:clean(standard),simplified:clean(text(content.simplified)?content.simplified:standard)};
    }else if(content!=null)throw new Error('Testo non valido nella sezione '+key+'.');
  }
  if(record(parsed.image)){
    for(const [key,image] of Object.entries(parsed.image)){
      if(!record(image))continue;
      const safeSrc=text(image.src)&&(/^(https?:\/\/|data:image\/)/i.test(image.src))?image.src:undefined;
      // SVG visualizzato esclusivamente come immagine, non inserito nel DOM.
      result.image![key]={src:safeSrc,inlineSvg:text(image.inlineSvg)?image.inlineSvg:undefined,caption:text(image.caption)?image.caption:undefined};
    }
  }
  if(record(parsed.mermaid)){
    for(const [key,diagram] of Object.entries(parsed.mermaid)){
      if(text(diagram)){
        result.mermaid![key]=diagram;
        if(!result.sectionTitles[key])result.sectionTitles[key]='Mappa concettuale';
      }
    }
  }
  if(record(parsed.diagramPreviews)){
    result.diagramPreviews=Object.fromEntries(Object.entries(parsed.diagramPreviews).filter(([,value])=>typeof value==='string'&&value.startsWith('data:image/svg+xml,')));
  }
  if(parsed.glossario!=null&&!Array.isArray(parsed.glossario))throw new Error('Il glossario deve essere un elenco.');
  result.glossario=(parsed.glossario||[]).map((entry:any,index:number)=>{
    if(!record(entry)||!text(entry.term)||!text(entry.def))throw new Error('Voce del glossario non valida: '+(index+1));
    return {term:plain(entry.term),def:plain(entry.def)};
  });
  if(parsed.quiz!=null&&!Array.isArray(parsed.quiz))throw new Error('Il quiz deve essere un elenco.');
  result.quiz=(parsed.quiz||[]).map((question:any,index:number)=>{
    if(!record(question)||!text(question.question)||!Array.isArray(question.options)||question.options.length<2||!question.options.every(text)||
      !Number.isInteger(question.answer)||question.answer<0||question.answer>=question.options.length)throw new Error('Domanda '+(index+1)+' non valida.');
    return {question:question.question,options:question.options,answer:question.answer,hint:text(question.hint)?question.hint:undefined,explain:text(question.explain)?question.explain:undefined};
  });
  return result;
}
