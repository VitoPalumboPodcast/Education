import test from 'node:test';
import assert from 'node:assert/strict';
import { makeLinearProblem, ticksLinear, pointSatisfiesLinear, graphMatchesLinear, comparisonLinear, solveLinear, sumLinear } from '../components/linearParentheses.js';

test('equivalenza delle soluzioni generate e rappresentazione sulla retta reale', () => {
  let seed=1977;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(const mode of ['PARENTHESES_EQUATION','PARENTHESES_INEQUALITY','INEQUALITY_NUMBER_LINE']){
    for(let level=1;level<=3;level++)for(let i=0;i<150;i++){
      const p=makeLinearProblem(mode,level,random),m=p.metadata,s=m.solution;
      if(m.left){
        assert.ok(m.groups.length>0);
        for(let n=-24;n<=24;n++){
          const evaluate=parts=>parts.reduce((total,[k,x,c])=>total+(k===null?1:k)*(x*n+c*3),0);
          assert.equal(comparisonLinear(evaluate(m.left),evaluate(m.right),p.operator),pointSatisfiesLinear({num:n,den:3},s));
        }
      }
      if(s.kind==='ray'){
        const ticks=ticksLinear(s,m.tickOffset),boundary=ticks[m.tickOffset],direction=['>','≥'].includes(s.op)?'right':'left',inclusion=['≤','≥'].includes(s.op)?'closed':'open';
        assert.ok(graphMatchesLinear(s,boundary,direction,inclusion));
        assert.ok(!graphMatchesLinear(s,boundary,direction==='right'?'left':'right',inclusion));
        assert.ok(!graphMatchesLinear(s,boundary,direction,inclusion==='closed'?'open':'closed'));
        assert.ok(!graphMatchesLinear(s,ticks[(m.tickOffset+1)%7],direction,inclusion));
        assert.equal(pointSatisfiesLinear(boundary,s),inclusion==='closed');
      }else if(s.kind==='all'||s.kind==='none'){
        assert.ok(graphMatchesLinear(s,null,s.kind,null));
        assert.ok(!graphMatchesLinear(s,null,s.kind==='all'?'none':'all',null));
      }
    }
  }
});
test('esempi del libro: confine, inversione, identità e zero',()=>{
  const ex=[
    [[[3,1,-2],[null,0,5]],[[null,5,-7]],'≤',{kind:'ray',num:3,den:1,op:'≥'}],
    [[[null,0,7],[-3,2,-1]],[[2,1,9]],'<',{kind:'ray',num:-1,den:1,op:'>'}],
    [[[5,2,-3],[-4,1,-1]],[[3,2,-5]],'≥',{kind:'all'}],
    [[[2,3,1],[-5,1,-2]],[[3,1,4]],'>',{kind:'ray',num:0,den:1,op:'<'}]
  ];
  for(const [a,b,op,expected] of ex)assert.deepEqual(solveLinear(sumLinear(a),sumLinear(b),op),expected);
});
