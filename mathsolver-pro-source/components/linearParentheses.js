// MathSolver Pro — attività guidate di primo grado e retta reale.
// La logica matematica è separata dall'interfaccia e non usa servizi esterni.
function gcdLinear(a,b){ a=Math.abs(a);b=Math.abs(b);while(b){const t=a%b;a=b;b=t;}return a||1; }

function rationalLinear(n,d=1){ if(!d)throw new Error("Denominatore nullo");const g=gcdLinear(n,d),s=d<0?-1:1;return {num:n===0?0:s*n/g,den:Math.abs(d)/g}; }

function numberLinear(n,d=1){const r=rationalLinear(n,d);return (r.num<0?"−":"")+Math.abs(r.num)+(r.den===1?"":"/"+r.den);}

function comparisonLinear(a,b,op){switch(op){case "=":return a===b;case "<":return a<b;case "≤":return a<=b;case ">":return a>b;case "≥":return a>=b;default:throw new Error("Operatore non valido");}}

function reverseLinear(op){return ({"<":">",">":"<","≤":"≥","≥":"≤","=":"="})[op];}

function sumLinear(parts){return parts.reduce((s,p)=>{const k=p[0]===null?1:p[0];return {x:s.x+k*p[1],c:s.c+k*p[2]};},{x:0,c:0});}

function solveLinear(a,b,op){const coeff=a.x-b.x,constant=b.c-a.c;if(coeff===0)return {kind:comparisonLinear(a.c,b.c,op)?"all":"none"};return {kind:op==="="?"point":"ray",...rationalLinear(constant,coeff),op:coeff<0?reverseLinear(op):op};}

function solutionLabelLinear(s){if(s.kind==="all")return "x ∈ ℝ";if(s.kind==="none")return "Nessuna soluzione (∅)";return "x "+s.op+" "+numberLinear(s.num,s.den);}

function expressionLinear(parts,expanded=[],side="A"){
  const terms=[];
  function append(v,hasX){if(v===0)return;const mag=Math.abs(v);terms.push({sign:Math.sign(v),text:hasX?(mag===1?"x":mag+"x"):String(mag)});}
  parts.forEach((p,i)=>{
    const [k,x,c]=p;
    if(k===null||expanded.includes(side+i)){const f=k===null?1:k;append(f*x,true);append(f*c,false);}
    else{terms.push({sign:Math.sign(k),text:(Math.abs(k)===1?"":Math.abs(k))+"("+expressionLinear([[null,x,c]])+")"});}
  });
  return terms.map((t,i)=>(t.sign<0?(i?" − ":"−"):(i?" + ":""))+t.text).join("")||"0";
}

function monomialsLinear(parts,side){const r=[];parts.forEach(([k,x,c],i)=>{const f=k===null?1:k;[[f*x,true],[f*c,false]].forEach(([coeff,hasX],j)=>{if(coeff!==0)r.push({id:"lp-"+side+"-"+i+"-"+j,coeff,den:1,hasX});});});return r.length?r:[{id:"lp-"+side+"-zero",coeff:0,den:1,hasX:false}];}

const LINEAR_TEMPLATES = {
  "1": [
    [
      [
        [
          2,
          1,
          3
        ]
      ],
      [
        [
          null,
          0,
          14
        ]
      ]
    ],
    [
      [
        [
          3,
          1,
          -2
        ],
        [
          null,
          0,
          5
        ]
      ],
      [
        [
          null,
          0,
          11
        ]
      ]
    ],
    [
      [
        [
          4,
          1,
          1
        ]
      ],
      [
        [
          null,
          0,
          20
        ]
      ]
    ],
    [
      [
        [
          2,
          1,
          -4
        ],
        [
          null,
          0,
          -3
        ]
      ],
      [
        [
          null,
          0,
          7
        ]
      ]
    ],
    [
      [
        [
          3,
          1,
          2
        ],
        [
          null,
          0,
          1
        ]
      ],
      [
        [
          null,
          0,
          16
        ]
      ]
    ],
    [
      [
        [
          5,
          1,
          -2
        ]
      ],
      [
        [
          null,
          0,
          5
        ]
      ]
    ],
    [
      [
        [
          2,
          1,
          4
        ],
        [
          null,
          0,
          -2
        ]
      ],
      [
        [
          null,
          1,
          10
        ]
      ]
    ],
    [
      [
        [
          3,
          1,
          1
        ]
      ],
      [
        [
          null,
          1,
          3
        ]
      ]
    ]
  ],
  "2": [
    [
      [
        [
          3,
          1,
          -2
        ],
        [
          null,
          0,
          5
        ]
      ],
      [
        [
          null,
          5,
          -7
        ]
      ]
    ],
    [
      [
        [
          null,
          0,
          7
        ],
        [
          -3,
          2,
          -1
        ]
      ],
      [
        [
          2,
          1,
          9
        ]
      ]
    ],
    [
      [
        [
          2,
          3,
          1
        ],
        [
          -5,
          1,
          -2
        ]
      ],
      [
        [
          3,
          1,
          4
        ]
      ]
    ],
    [
      [
        [
          4,
          1,
          -3
        ],
        [
          -2,
          3,
          -5
        ]
      ],
      [
        [
          null,
          -3,
          6
        ]
      ]
    ],
    [
      [
        [
          3,
          2,
          -5
        ],
        [
          -7,
          1,
          -1
        ]
      ],
      [
        [
          null,
          -2,
          4
        ]
      ]
    ],
    [
      [
        [
          -1,
          2,
          -3
        ],
        [
          null,
          0,
          5
        ]
      ],
      [
        [
          3,
          1,
          -1
        ]
      ]
    ],
    [
      [
        [
          5,
          1,
          1
        ]
      ],
      [
        [
          2,
          1,
          -4
        ],
        [
          null,
          0,
          1
        ]
      ]
    ],
    [
      [
        [
          null,
          2,
          1
        ],
        [
          -2,
          1,
          -3
        ]
      ],
      [
        [
          null,
          1,
          4
        ]
      ]
    ],
    [
      [
        [
          2,
          2,
          -1
        ]
      ],
      [
        [
          3,
          1,
          2
        ]
      ]
    ]
  ],
  "3": [
    [
      [
        [
          5,
          2,
          -3
        ],
        [
          -4,
          1,
          -1
        ]
      ],
      [
        [
          3,
          2,
          -5
        ]
      ]
    ],
    [
      [
        [
          3,
          2,
          -1
        ],
        [
          -2,
          1,
          2
        ]
      ],
      [
        [
          null,
          4,
          -7
        ]
      ]
    ],
    [
      [
        [
          2,
          3,
          -2
        ],
        [
          -4,
          1,
          -1
        ]
      ],
      [
        [
          2,
          1,
          1
        ],
        [
          null,
          0,
          -2
        ]
      ]
    ],
    [
      [
        [
          4,
          2,
          -3
        ],
        [
          -3,
          1,
          5
        ],
        [
          null,
          0,
          2
        ]
      ],
      [
        [
          2,
          3,
          -1
        ],
        [
          -1,
          1,
          2
        ]
      ]
    ],
    [
      [
        [
          -3,
          2,
          1
        ],
        [
          4,
          1,
          -2
        ]
      ],
      [
        [
          2,
          1,
          -4
        ],
        [
          null,
          0,
          5
        ]
      ]
    ],
    [
      [
        [
          5,
          1,
          -4
        ],
        [
          -2,
          3,
          1
        ]
      ],
      [
        [
          3,
          2,
          -5
        ],
        [
          null,
          0,
          1
        ]
      ]
    ],
    [
      [
        [
          null,
          0,
          6
        ],
        [
          -4,
          2,
          -3
        ],
        [
          2,
          1,
          2
        ]
      ],
      [
        [
          3,
          1,
          -1
        ]
      ]
    ],
    [
      [
        [
          2,
          3,
          1
        ],
        [
          -5,
          1,
          -2
        ]
      ],
      [
        [
          3,
          1,
          4
        ]
      ]
    ],
    [
      [
        [
          4,
          2,
          3
        ],
        [
          -1,
          3,
          -2
        ]
      ],
      [
        [
          2,
          2,
          -1
        ],
        [
          null,
          0,
          3
        ]
      ]
    ]
  ]
};

function makeLinearProblem(type,difficulty=1,random=Math.random){
  const level=[1,2,3].includes(difficulty)?difficulty:1;
  const choose=arr=>arr[Math.floor(random()*arr.length)];
  const rand=(min,max)=>min+Math.floor(random()*(max-min+1));
  const id="lp-"+random().toString(36).slice(2);
  const title=type==="PARENTHESES_EQUATION"?"Equazioni di primo grado con parentesi":type==="PARENTHESES_INEQUALITY"?"Disequazioni di primo grado con parentesi":"Soluzioni sulla retta reale";
  const tickOffset=rand(1,5);
  if(type==="INEQUALITY_NUMBER_LINE"){
    const op=choose(["<","≤",">","≥"]);
    let solution,statement;
    if(level===3&&random()<0.25){
      const a=rand(-3,3),b=rand(-3,3);
      solution={kind:comparisonLinear(a,b,op)?"all":"none"};
      statement=numberLinear(a)+" "+op+" "+numberLinear(b);
    }else{
      const den=level===1?1:choose(level===2?[1,1,2,3]:[1,2,3,4,5]);
      const num=rand(-10,10);
      solution={kind:"ray",...rationalLinear(num,den),op};
      statement=solutionLabelLinear(solution);
    }
    return {id,type,difficulty:level,title,operator:op,steps:[],finalResult:solutionLabelLinear(solution),metadata:{solution,statement,tickOffset}};
  }
  if(type!=="PARENTHESES_EQUATION"&&type!=="PARENTHESES_INEQUALITY")throw new Error("Tipo non supportato");
  const template=choose(LINEAR_TEMPLATES[level]);
  const left=template[0].map(p=>p.slice()),right=template[1].map(p=>p.slice());
  // Small variations preserve the first-degree structure and the exercise progression.
  if(random()<0.35){const shift=rand(-3,3);if(shift){const last=right[right.length-1];if(last[0]===null)last[2]+=shift;else right.push([null,0,shift]);}}
  const op=type==="PARENTHESES_EQUATION"?"=":choose(["<","≤",">","≥"]);
  const a=sumLinear(left),b=sumLinear(right),solution=solveLinear(a,b,op);
  const groups=[];
  [left,right].forEach((parts,i)=>parts.forEach((p,j)=>{if(p[0]!==null)groups.push({id:(i?"B":"A")+j,side:i?"B":"A",index:j,k:p[0],x:p[1],c:p[2]});}));
  return {id,type,difficulty:level,title,operator:op,steps:[],finalResult:solutionLabelLinear(solution),metadata:{left,right,a,b,groups,sideA:monomialsLinear(left,"A"),sideB:monomialsLinear(right,"B"),solution,statement:expressionLinear(left)+" "+op+" "+expressionLinear(right),tickOffset}};
}

function ticksLinear(solution,offset=3){
  if(solution.kind!=="ray")return Array.from({length:7},(_,i)=>({num:i-3,den:1}));
  return Array.from({length:7},(_,i)=>rationalLinear(solution.num+i-offset,solution.den));
}

function sameRationalLinear(a,b){return !!a&&!!b&&a.num*b.den===b.num*a.den;}

function pointSatisfiesLinear(point,solution){if(solution.kind==="all")return true;if(solution.kind==="none")return false;return comparisonLinear(point.num*solution.den,solution.num*point.den,solution.op);}

function graphMatchesLinear(solution,boundary,direction,inclusion){
  if(solution.kind==="all"||solution.kind==="none")return direction===solution.kind;
  return sameRationalLinear(boundary,solution)&&direction===(solution.op===">"||solution.op==="≥"?"right":"left")&&inclusion===(solution.op==="≤"||solution.op==="≥"?"closed":"open");
}

function createLinearExercise(React,DraggableSolver){
  const h=React.createElement,{useState,useEffect,useRef,useCallback}=React;
  const primary="px-5 py-3 rounded-xl font-black text-white bg-indigo-600 hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600";
  const button=(label,action,active=false,key=label,extra={})=>h("button",{type:"button",key,onClick:action,"aria-pressed":active,className:"px-4 py-3 min-h-[44px] rounded-xl border-2 font-bold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 "+(active?"bg-indigo-100 border-indigo-600 text-indigo-900":"bg-white border-slate-200 text-slate-800 hover:border-indigo-400"),...extra},label);
  const feedback=(message,good=false)=>message?h("p",{role:"status",className:"rounded-xl px-4 py-3 font-semibold "+(good?"bg-emerald-50 text-emerald-800":"bg-slate-100 text-slate-800")},message):null;
  const formula=(text,extra="")=>h("div",{className:"font-serif text-center text-3xl md:text-5xl leading-relaxed break-words "+extra},text);
  function NumberLinePractice({solution,statement,offset,onComplete}){
    const ticks=ticksLinear(solution,offset);
    const [boundary,setBoundary]=useState(null),[direction,setDirection]=useState(null),[inclusion,setInclusion]=useState(null);
    const [phase,setPhase]=useState("graph"),[selected,setSelected]=useState([]),[message,setMessage]=useState("");
    const [showHint,setShowHint]=useState(false);
    const xAt=i=>50+i*60;
    const px=boundary===null?null:xAt(boundary);
    const selectedRay=direction==="left"||direction==="right";
    const color=phase==="graph"?"#4f46e5":"#047857";
    function selectTick(i){
      if(phase==="graph"){setBoundary(i);setMessage("");}
      if(phase==="points"){setSelected(prev=>prev.includes(i)?prev.filter(j=>j!==i):[...prev,i]);setMessage("");}
    }
    function verifyGraph(){
      if(!direction){setMessage("Scegli quale parte della retta rappresentare.");return;}
      if(selectedRay&&(boundary===null||!inclusion)){setMessage("Individua il valore di confine e scegli se il punto è incluso oppure escluso.");return;}
      if(!graphMatchesLinear(solution,boundary===null?null:ticks[boundary],direction,inclusion)){
        setMessage("Non ancora. Controlla il valore di confine, il verso e il simbolo della disequazione.");return;
      }
      setPhase("points");setMessage("Rappresentazione corretta. Ora seleziona tutti i valori indicati sulla retta che soddisfano la disequazione.");setShowHint(false);
    }
    function verifyPoints(){
      const expected=ticks.map((t,i)=>pointSatisfiesLinear(t,solution)?i:-1).filter(i=>i>=0);
      if(expected.length===selected.length&&expected.every(i=>selected.includes(i))){setPhase("done");setMessage("Corretto! Hai individuato la parte della retta e tutti i valori che appartengono alla soluzione.");onComplete();}else setMessage("Ricontrolla i valori selezionati: devono appartenere alla parte della retta che soddisfa la disequazione, rispettando il punto di confine.");
    }
    const svgChildren=[
      h("line",{key:"axis",x1:14,y1:48,x2:446,y2:48,stroke:"#475569",strokeWidth:2}),
      h("path",{key:"axes-arrows",d:"M24 42 L14 48 L24 54 M436 42 L446 48 L436 54",stroke:"#475569",strokeWidth:2,fill:"none"}),
      direction==="all"?h("g",{key:"whole"},h("line",{x1:15,y1:48,x2:445,y2:48,stroke:color,strokeWidth:5}),h("path",{d:"M25 42 L15 48 L25 54 M435 42 L445 48 L435 54",stroke:color,strokeWidth:3,fill:"none"})):null,
      selectedRay&&px!==null?h("g",{key:"ray"},h("line",{x1:px,y1:48,x2:direction==="right"?445:15,y2:48,stroke:color,strokeWidth:5}),h("path",{d:direction==="right"?"M435 42 L445 48 L435 54":"M25 42 L15 48 L25 54",stroke:color,strokeWidth:3,fill:"none"})):null,
      ...ticks.map((t,i)=>h("g",{key:"tick"+i,role:phase==="done"?undefined:"button",tabIndex:phase==="done"?undefined:0,"aria-label":(phase==="graph"?"Valore di confine ":"Valore ")+numberLinear(t.num,t.den),"aria-pressed":phase==="graph"?boundary===i:selected.includes(i),onClick:()=>selectTick(i),onKeyDown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();selectTick(i);}},style:{cursor:phase==="done"?"default":"pointer"}},
        h("rect",{x:xAt(i)-25,y:10,width:50,height:94,fill:"transparent"}),
        h("line",{x1:xAt(i),y1:40,x2:xAt(i),y2:56,stroke:"#334155",strokeWidth:2,pointerEvents:"none"}),
        phase!=="graph"&&selected.includes(i)?h("circle",{cx:xAt(i),cy:21,r:9,fill:color}):null,
        phase!=="graph"&&selected.includes(i)?h("path",{d:`M${xAt(i)-4} 21 l3 3 l5 -6`,stroke:"white",strokeWidth:1.6,fill:"none",pointerEvents:"none"}):null,
        h("text",{x:xAt(i),y:80,textAnchor:"middle",fontSize:15,fontWeight:boundary===i?"bold":"normal",fill:"#0f172a",pointerEvents:"none"},numberLinear(t.num,t.den)))),
      px!==null&&selectedRay?h("circle",{key:"endpoint",cx:px,cy:48,r:6,fill:inclusion==="closed"?color:"white",stroke:color,strokeWidth:3,pointerEvents:"none"}):null,
      px!==null&&!selectedRay&&phase==="graph"?h("circle",{key:"picked",cx:px,cy:48,r:6,fill:"white",stroke:color,strokeWidth:3,pointerEvents:"none"}):null
    ];
    return h("section",{className:"space-y-5 max-w-4xl mx-auto","aria-label":"Rappresentazione della soluzione sulla retta reale"},
      h("h2",{className:"font-black text-xl text-slate-900"},"Rappresenta la soluzione sulla retta reale"),
      formula(statement,"bg-slate-50 rounded-2xl p-4"),
      phase==="graph"?h("p",{className:"font-semibold text-slate-700"},"1. Se c’è un valore di confine, selezionalo sulla retta. 2. Scegli la parte della retta. 3. Indica se il punto appartiene alla soluzione."):h("p",{className:"font-semibold text-slate-700"},phase==="done"?"Esercizio completato.":"Seleziona tutti i valori segnati che soddisfano la disequazione."),
      h("div",{className:"overflow-x-auto border rounded-2xl border-slate-200 p-2"},h("svg",{viewBox:"0 0 460 104",width:"100%",style:{minWidth:"300px"},role:"group","aria-label":"Retta reale con sette valori selezionabili"},...svgChildren)),
      phase!=="done"?h("div",{className:"flex flex-wrap gap-2 justify-center","aria-label":phase==="graph"?"Valori di confine":"Valori da selezionare"},ticks.map((t,i)=>button(numberLinear(t.num,t.den),()=>selectTick(i),phase==="graph"?boundary===i:selected.includes(i),"value"+i))):null,
      phase==="graph"?h(React.Fragment,null,
        h("div",{className:"space-y-2"},h("p",{className:"font-bold"},"Quale parte della retta?"),h("div",{className:"flex flex-wrap gap-2"},[["left","← A sinistra"],["right","A destra →"],["all","Tutta la retta (ℝ)"],["none","Nessun valore (∅)"]].map(([value,label])=>button(label,()=>{setDirection(value);setMessage("");},direction===value,value)))),
        selectedRay?h("div",{className:"space-y-2"},h("p",{className:"font-bold"},"Il valore di confine è incluso?"),h("div",{className:"flex flex-wrap gap-2"},button("○ Escluso",()=>{setInclusion("open");setMessage("");},inclusion==="open"),button("● Incluso",()=>{setInclusion("closed");setMessage("");},inclusion==="closed"))):null,
        h("div",{className:"flex flex-wrap gap-3"},h("button",{type:"button",className:primary,onClick:verifyGraph},"Verifica rappresentazione"),button("Aiuto",()=>setShowHint(v=>!v),showHint)),
        showHint?h("p",{className:"rounded-xl bg-indigo-50 text-indigo-900 p-3"},"< e > escludono il confine; ≤ e ≥ lo includono. Leggi la disequazione come «x minore/maggiore del valore». Se la x scompare, una proposizione vera vale per tutti i reali; una falsa per nessuno."):null
      ):phase==="points"?h("button",{type:"button",className:primary,onClick:verifyPoints},"Verifica valori selezionati"):null,
      feedback(message,phase==="done"||phase==="points"&&message.startsWith("Rappresentazione corretta")),
      phase==="done"?formula(solutionLabelLinear(solution),"text-emerald-800"):null
    );
  }
  return function LinearExercise({problem,onComplete,setVoiceMessage}){
    const meta=problem.metadata;
    const graphOnly=problem.type==="INEQUALITY_NUMBER_LINE";
    const inequality=problem.operator!=="=";
    const groups=meta.groups||[];
    const [groupIndex,setGroupIndex]=useState(0),[distributed,setDistributed]=useState([]),[factorSelected,setFactorSelected]=useState(false),[hoverTarget,setHoverTarget]=useState(null),[message,setMessage]=useState(""),[solved,setSolved]=useState(false),[showHint,setShowHint]=useState(false),[constantComparison,setConstantComparison]=useState(null);
    const notified=useRef(false);
    const finish=useCallback(()=>{if(!notified.current){notified.current=true;onComplete();}},[onComplete]);
    const solverComplete=useCallback(()=>setSolved(true),[]);
    useEffect(()=>{if(solved&&!inequality)finish();},[solved,inequality,finish]);
    if(graphOnly)return h(NumberLinePractice,{solution:meta.solution,statement:meta.statement,offset:meta.tickOffset,onComplete:finish});
    const expanded=groups.slice(0,groupIndex).map(g=>g.id);
    const group=groups[groupIndex];
    const current=expressionLinear(meta.left,expanded,"A")+" "+problem.operator+" "+expressionLinear(meta.right,expanded,"B");
    const header=h("header",{className:"space-y-3"},h("h2",{className:"font-black text-xl text-slate-900"},problem.title),formula(meta.statement,"bg-slate-50 rounded-2xl p-4"));
    if(group){
      // Il fattore resta disponibile fino a quando entrambi i termini sono stati sviluppati.
      // Il trascinamento e la selezione con clic eseguono la stessa operazione.
      const factorId="lp-factor-"+group.id;
      const tile="min-h-[56px] min-w-[52px] px-3 py-2 rounded-2xl border-2 font-serif text-3xl md:text-4xl shadow-sm select-none";
      const signedTerm=(v,hasX)=>expressionLinear([[null,hasX?v:0,hasX?0:v]]);
      const targetNames=["termine con x","termine noto"];
      function distribute(index){
        if(distributed.includes(index)){setMessage("Questo termine è già stato moltiplicato. Passa all'altro.");return;}
        const completed=[...distributed,index];
        const product=group.k*(index===0?group.x:group.c);
        setHoverTarget(null);setFactorSelected(false);setMessage("");
        setVoiceMessage("Prodotto: "+signedTerm(product,index===0)+". "+(completed.length===2?"Parentesi sviluppata.":"Trascina di nuovo il fattore sull'altro termine."));
        if(completed.length===2){setDistributed([]);setGroupIndex(i=>i+1);setShowHint(false);}
        else setDistributed(completed);
      }
      function dropFactor(event,index){
        event.preventDefault();event.stopPropagation();setHoverTarget(null);
        const id=event.dataTransfer.getData("text/plain");
        if(id===factorId)distribute(index);
        else setMessage("Trascina il fattore che si trova fuori dalla parentesi.");
      }
      function factorTile(){
        return h("button",{type:"button",draggable:true,
          className:tile+" monomio-box cursor-grab active:cursor-grabbing "+(factorSelected?"bg-indigo-100 border-indigo-600 ring-2 ring-indigo-400":"bg-indigo-50 border-indigo-300 text-indigo-900"),
          "aria-label":"Fattore "+numberLinear(group.k)+": trascina sui termini oppure seleziona",
          "aria-pressed":factorSelected,
          onClick:()=>{setFactorSelected(v=>!v);setMessage("");},
          onDragStart:event=>{event.dataTransfer.setData("text/plain",factorId);event.dataTransfer.effectAllowed="copy";setFactorSelected(true);setMessage("");},
          onDragEnd:()=>{setHoverTarget(null);setFactorSelected(false);}},
          numberLinear(group.k));
      }
      function targetTile(index){
        const done=distributed.includes(index);
        const term=signedTerm(index===0?group.x:group.c,index===0);
        return h("button",{key:index,type:"button",
          className:tile+" "+(done?"bg-emerald-50 border-emerald-300 text-emerald-800":hoverTarget===index?"bg-indigo-100 border-indigo-600 ring-2 ring-indigo-400":"bg-white border-slate-300 "+(factorSelected?"border-dashed border-indigo-500":"")),
          "aria-label":targetNames[index]+" "+term+(done?", già sviluppato":", destinazione del fattore"),
          onDragOver:event=>{event.preventDefault();event.dataTransfer.dropEffect="copy";if(!done)setHoverTarget(index);},
          onDragLeave:()=>setHoverTarget(v=>v===index?null:v),
          onDrop:event=>dropFactor(event,index),
          onClick:()=>{if(done){setMessage("Questo termine è già stato moltiplicato.");return;}if(factorSelected)distribute(index);else setMessage("Seleziona prima il fattore esterno, oppure trascinalo direttamente qui.");}},
          term,done?h("span",{className:"ml-1 text-base font-bold","aria-hidden":true},"✓"):null);
      }
      function renderSide(parts,side){
        return h("div",{className:"flex flex-wrap items-center justify-center gap-2 min-w-0","aria-label":side==="A"?"Primo membro":"Secondo membro"},
          ...parts.map((p,i)=>{
            const id=side+i;
            if(id===group.id)return h("div",{key:id,className:"flex flex-wrap items-center justify-center gap-1 rounded-2xl border-2 border-indigo-200 bg-white p-2"},
              i>0&&group.k>0?h("span",{className:"font-serif text-3xl"},"+"):null,
              factorTile(),
              h("span",{className:"font-serif text-4xl","aria-hidden":true},"("),
              targetTile(0),
              group.c>0?h("span",{className:"font-serif text-3xl","aria-hidden":true},"+"):null,
              targetTile(1),
              h("span",{className:"font-serif text-4xl","aria-hidden":true},")"));
            const text=expressionLinear([p],expanded.includes(id)?[side+"0"]:[],side);
            return h("span",{key:id,className:"font-serif text-3xl md:text-4xl text-slate-700"},
              (i>0&&!text.startsWith("−")?" + ":"")+text);
          }));
      }
      return h("section",{className:"space-y-5 max-w-5xl mx-auto"},header,
        h("div",{className:"space-y-4 rounded-[2rem] border-2 border-dashed border-slate-200 bg-slate-50 p-4 md:p-6"},
          h("p",{className:"text-sm font-black text-indigo-700"},"1 · Sviluppa le parentesi — "+(groupIndex+1)+" di "+groups.length),
          h("p",{className:"text-center font-semibold text-slate-700"},"Trascina il fattore esterno su ciascun termine della parentesi. Puoi anche selezionarlo e poi toccare il termine."),
          h("div",{className:"flex flex-wrap items-center justify-center gap-3 md:gap-5 py-5","aria-label":"Equazione con parentesi interattive"},
            renderSide(meta.left,"A"),h("span",{className:"font-serif text-5xl text-slate-500"},problem.operator),renderSide(meta.right,"B")),
          h("div",{className:"rounded-2xl border border-slate-200 bg-white p-4 space-y-3"},
            h("p",{className:"font-bold text-slate-700"},"Prodotti della parentesi"),
            h("div",{className:"grid grid-cols-2 gap-3"},
              ...[0,1].map(index=>h("div",{key:index,className:"rounded-xl border-2 p-3 text-center "+(distributed.includes(index)?"border-emerald-300 bg-emerald-50":"border-dashed border-slate-200")},
                h("p",{className:"text-sm font-semibold text-slate-700"},targetNames[index]),
                distributed.includes(index)?h("div",{className:"space-y-1"},
                  formula(numberLinear(group.k)+" · ("+signedTerm(index===0?group.x:group.c,index===0)+")"),
                  formula("= "+signedTerm(group.k*(index===0?group.x:group.c),index===0),"text-emerald-800")):
                  h("p",{className:"py-3 text-slate-500"},"Da sviluppare")))),
            feedback(message),
            button("Aiuto",()=>setShowHint(v=>!v),showHint),
            showHint?h("p",{className:"rounded-xl bg-indigo-50 p-3 text-indigo-900"},"Moltiplica il fattore per ogni termine: k(ax + b) = (k · a)x + k · b. Segni uguali danno un prodotto positivo; segni diversi un prodotto negativo."):null
          )
        )
      );
    }
    if(!solved&&constantComparison!==null){
      const truth=meta.solution.kind==="all";
      const remaining=constantComparison;
      function answer(value){if(value!==truth){setMessage("Controlla se il confronto tra i due numeri è vero o falso.");return;}setMessage("");setSolved(true);}
      return h("section",{className:"space-y-5 max-w-4xl mx-auto"},header,
        h("h3",{className:"font-black text-indigo-700"},"2 · Riduci i termini simili"),
        formula(current),
        h("p",{className:"font-semibold"},"Hai eliminato i termini con x attraverso le operazioni sui due membri. Ora valuta il confronto numerico."),
        formula(remaining),
        h("p",{className:"font-bold"},"Il confronto rimasto è vero o falso?"),
        h("div",{className:"flex flex-wrap gap-2"},button("Vero: tutti i valori di x",()=>answer(true)),button("Falso: nessun valore di x",()=>answer(false))),
        feedback(message));
    }
    if(solved)return h("section",{className:"space-y-6"},header,
      h("div",{className:"rounded-xl bg-emerald-50 p-4 text-emerald-900 space-y-2"},h("p",{className:"font-bold"},"Risoluzione completata"),formula(solutionLabelLinear(meta.solution))),
      inequality?h(NumberLinePractice,{solution:meta.solution,statement:meta.solution.kind==="ray"?solutionLabelLinear(meta.solution):numberLinear(meta.a.c)+" "+problem.operator+" "+numberLinear(meta.b.c),offset:meta.tickOffset,onComplete:finish}):h("p",{className:"text-center font-semibold text-emerald-800"},"Hai completato l'equazione.")
    );
    return h("section",{className:"space-y-5"},header,
      h("h3",{className:"font-black text-indigo-700"},"2 · Riduci i termini simili e isola la x"),
      formula(current,"bg-slate-50 rounded-xl p-3"),
      h("p",{className:"text-center text-slate-700 font-semibold"},"Trascina o seleziona i termini. Se dividi una disequazione per un numero negativo, il verso cambia."),
      h(DraggableSolver,{initialSideA:meta.sideA,initialSideB:meta.sideB,initialOperator:problem.operator,onStepComplete:(latex,description)=>{
        // La x deve essere cancellata realmente mediante trascinamento e somme.
        // Attendiamo un solo numero per membro, anche se rappresentato da una frazione.
        const atom=String.raw`(?:-?\d+|-?\\frac\{\d+\}\{\d+\})`;
        const pattern=new RegExp("^\\s*"+atom+"\\s*(?:=|<|>|≤|≥)\\s*"+atom+"\\s*$");
        if(meta.a.x===meta.b.x&&pattern.test(latex)){
          setConstantComparison(latex.replace(/\\frac\{(\d+)\}\{(\d+)\}/g,"$1/$2"));
          setVoiceMessage("La x è scomparsa. Verifica se il confronto numerico è vero oppure falso.");
        }else setVoiceMessage(description);
      },onComplete:solverComplete})
    );
  };
}

export { makeLinearProblem, ticksLinear, pointSatisfiesLinear, graphMatchesLinear, createLinearExercise, solveLinear, sumLinear, comparisonLinear, rationalLinear };
