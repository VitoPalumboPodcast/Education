import {hyphenateSync} from 'hyphen/it';

// I punti di divisione provengono dalle regole italiane di sillabazione tipografica.
// I separatori sono solo visivi, il testo originale resta integro per il TTS.
export function splitIntoSyllables(html:string):string{
  const template=document.createElement('template');
  template.innerHTML=html;
  const walker=document.createTreeWalker(template.content,NodeFilter.SHOW_TEXT);
  const nodes:Text[]=[];
  while(walker.nextNode()){
    const node=walker.currentNode as Text;
    if(!node.parentElement?.closest('pre,code,script,style'))nodes.push(node);
  }
  for(const node of nodes){
    const value=node.data.replace(/\p{L}{4,}/gu,word=>hyphenateSync(word,{hyphenChar:'\u00ad',minWordLength:4}));
    if(!value.includes('\u00ad'))continue;
    const fragment=document.createDocumentFragment();
    value.split('\u00ad').forEach((part,index)=>{
      if(index){
        const separator=document.createElement('span');
        separator.className='syllable-separator';
        separator.setAttribute('aria-hidden','true');
        fragment.append(separator);
      }
      fragment.append(document.createTextNode(part));
    });
    node.replaceWith(fragment);
  }
  return template.innerHTML;
}
