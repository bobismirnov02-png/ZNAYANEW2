/* Numeric answers use a deliberately small grammar; never eval user or AI text. */
(() => {
  'use strict';
  const types=new Set(['matrix','determinant','linear','steps']);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function number(s){
    if(typeof s!=='string')return null;
    const n=s.trim().replace(/−/g,'-');
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?(?:\s*\/\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)?$/i.test(n))return null;
    const a=n.split('/').map(Number),v=a.length===2?a[0]/a[1]:a[0];return Number.isFinite(v)?v:null;
  }
  function parse(value){
    const text=String(value??'').trim();if(!text||text.length>12000)return null;
    const scalar=number(text);if(scalar!==null)return scalar;
    let obj;try{obj=JSON.parse(text);}catch{
      // Rows separated by semicolons/newlines, entries by whitespace. Fractions allowed.
      const rows=text.split(/[;\n]+/).map(r=>r.trim()).filter(Boolean);if(!rows.length)return null;
      obj=rows.map(r=>r.split(/\s+/).map(number));if(obj.some(r=>r.some(v=>v===null)))return null;
      if(rows.length===1)obj=obj[0];
    }
    if(!Array.isArray(obj)||!obj.length||obj.length>12)return null;
    if(obj.every(v=>typeof v==='number'&&Number.isFinite(v)))return obj.length<=12?obj:null;
    if(obj.every(r=>Array.isArray(r)&&r.length>0&&r.length<=12&&r.length===obj[0].length&&r.every(v=>typeof v==='number'&&Number.isFinite(v))))return obj;
    return null;
  }
  function check(input,expected){
    const a=parse(input),b=parse(expected);if(a===null||b===null)return null;
    const equal=(x,y)=>Array.isArray(x)||Array.isArray(y)?Array.isArray(x)&&Array.isArray(y)&&x.length===y.length&&x.every((v,i)=>equal(v,y[i])):Math.abs(x-y)<=1e-7*Math.max(1,Math.abs(y));
    return equal(a,b);
  }
  function render(c,s){
    const expected=parse(c.answer),auto=c.type!=='steps'&&expected!==null;
    const lines=String(c.e||'').split('\n').map(x=>x.trim()).filter(Boolean),count=s.revealed?lines.length:Math.min(s.mathSteps||0,lines.length);
    const hint=c.type==='determinant'?'Число, например -5 или 1/3.':c.type==='linear'?'Вектор в реда на неизвестните: [1,2,3].':'Число, вектор или матрица: [[1,2],[3,4]]. Алтернатива за матрица: 1 2; 3 4. За дроби използвай 1/3; десетичният знак е точка.';
    return `<div class="math-workspace"><p class="math-help">${auto?hint:'Реши задачата самостоятелно. Решението се разкрива по стъпки; оценката е твоя.'}</p>${!s.revealed?`<label>Твоето решение<textarea data-math-input aria-label="Твоето решение" spellcheck="false">${esc(s.mathInput||'')}</textarea></label><div class="math-actions">${auto?'<button type="button" class="primary-button" data-math-check>Провери отговора</button>':''}<button type="button" class="secondary-button" data-math-solution>Покажи решението</button></div>`:''}${count?`<ol class="math-steps">${lines.slice(0,count).map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}${!s.revealed&&count<lines.length?'<button type="button" class="secondary-button" data-math-step>Следваща стъпка</button>':''}${s.revealed?`<div class="math-result" data-ok="${s.mathResult===true}" role="status"><strong>${s.mathResult===true?'Правилен отговор':s.mathResult===false?'Отговорът се различава от записаното решение':'Решение'}</strong><pre>${esc(c.answer)}</pre><small>${auto?'Числова проверка с толеранс 10⁻⁷ спрямо записания отговор.':''}</small></div>${s.mathResult===true||s.mathResult===false?'<button class="primary-button" type="button" data-math-next>Продължи</button>':auto?'<p class="math-help">Показаното решение ще се отбележи за преговор.</p><button class="primary-button" type="button" data-math-next>Продължи към преговор</button>':'<div class="study-rate"><button type="button" class="rate-no" data-study-rate="no">Не реших</button><button type="button" class="rate-yes" data-study-rate="yes">Реших самостоятелно</button></div>'}`:''}</div>`;
  }
  function examples(){return [
    {type:'matrix',q:'A = [[3,-1,1],[4,-1,0],[0,-2,-2]]. Намери размерността като [брой редове, брой колони].',answer:'[3,3]',e:'Преброй редовете: 3.\nВсеки ред има 3 елемента.\nРазмерността е 3 × 3.'},
    {type:'matrix',q:'A = [[3,-1,1],[4,-1,0],[0,-2,-2]]. Намери a₃₂.',answer:'-2',e:'Първият индекс сочи ред 3: [0,-2,-2].\nВторият индекс сочи колона 2: −2.'},
    {type:'matrix',q:'A = [[3,-1,1],[4,-1,0],[0,-2,-2]], D = [[2,-1,0],[0,1,-1],[-2,0,1]]. Намери 2A + D.',answer:'[[8,-3,2],[8,-1,-1],[-2,-4,-3]]',e:'Матриците са 3 × 3: събирането е определено.\n2A = [[6,-2,2],[8,-2,0],[0,-4,-4]].\nПрибави D поелементно: [[8,-3,2],[8,-1,-1],[-2,-4,-3]].'},
    {type:'matrix',q:'C = [[2,0],[0,-1]]. Намери Cᵀ.',answer:'[[2,0],[0,-1]]',e:'Размени редовете с колоните.\nC е диагонална и Cᵀ = C.'},
    {type:'matrix',q:'C = [[2,0],[0,-1]]. Намери C².',answer:'[[4,0],[0,1]]',e:'Умножи C по C по правилото ред по колона.\n(1,1) = 2·2 + 0·0 = 4; (2,2) = 0·0 + (−1)·(−1) = 1.\nИзвън диагонала произведенията са нула.'},
    {type:'determinant',q:'Пресметни det([[2,-5],[2,3]]).',answer:'16',e:'За 2 × 2: det = ad − bc.\n2·3 − (−5)·2 = 6 + 10 = 16.'},
    {type:'determinant',q:'Пресметни det([[1,2,-3],[2,1,4],[1,1,1]]).',answer:'-2',e:'Разложи по първия ред.\n1·(1−4) − 2·(2−4) + (−3)·(2−1).\n−3 + 4 − 3 = −2.'},
    {type:'matrix',q:'C = [[2,0],[0,-1]]. Намери C⁻¹.',answer:'[[0.5,0],[0,-1]]',e:'det(C) = −2 ≠ 0: обратната съществува.\nЗа диагонална матрица обърни ненулевите диагонални елементи.\nC⁻¹ = [[1/2,0],[0,-1]].\nПроверка: CC⁻¹ = [[1,0],[0,1]].'},
    {type:'matrix',q:'A = [[1,1,1],[0,1,1],[0,0,1]]. Намери A⁻¹.',answer:'[[1,-1,0],[0,1,-1],[0,0,1]]',e:'det(A) = 1: обратната съществува.\nВ [A|I] приложи R₁ ← R₁ − R₂.\nСлед това R₂ ← R₂ − R₃. Лявата половина става I.\nДясната половина е [[1,-1,0],[0,1,-1],[0,0,1]]. Провери AA⁻¹ = I.'},
    {type:'linear',q:'Реши системата: x₁ − x₂ + x₃ = 5; 2x₁ + x₂ + x₃ = 6; x₁ + x₂ + 2x₃ = 4. Дай [x₁,x₂,x₃].',answer:'[3,-1,1]',e:'A = [[1,-1,1],[2,1,1],[1,1,2]], b = [5,6,4].\nПо Крамер: det(A)=5; D₁=15, D₂=−5, D₃=5.\nx₁=3, x₂=−1, x₃=1.\nПроверка: 3+1+1=5; 6−1+1=6; 3−1+2=4.'},
    {type:'matrix',q:'Реши CX = F за C = [[2,0],[0,-1]], F = [[2],[-1]]. Дай X като матрица 2 × 1.',answer:'[[1],[1]]',e:'det(C) = −2, следователно C е обратима.\nУмножи отляво: X = C⁻¹F.\nX = [[1/2,0],[0,-1]] [[2],[-1]] = [[1],[1]].\nПроверка: CX = [[2],[-1]] = F.'},
    {type:'steps',q:'C е 2 × 2, D е 3 × 3. Определено ли е произведението CD?',answer:'Не. Вътрешните размери 2 и 3 са различни.',e:'За Aₘₓₙ Bₚₓq е необходимо n=p.\nТук n=2, p=3, следователно CD не е определено.'},
    {type:'steps',q:'Намери обратната на [[cos φ,sin φ],[-sin φ,cos φ]].',answer:'[[cos φ,-sin φ],[sin φ,cos φ]]',e:'det = cos²φ + sin²φ = 1.\nИзползвай формулата за обратна матрица 2 × 2.\nПроверката AA⁻¹=I следва от cos²φ + sin²φ=1 и нулевите извъндиагонални елементи.'},
    {type:'steps',q:'Реши: x + y = 1; 2x + 2y = 3.',answer:'Системата няма решение.',e:'Извади 2 пъти първото уравнение от второто.\nПолучава се 0 = 1 — противоречие.\nНулевата детерминанта сама по себе си не различава липса от безброй решения.'}
  ].map((c,i)=>({...c,source:'ZNAYA · Тренировъчни задачи',number:i+1,topic:'Линейна алгебра',sourceImageIndex:-1,sourceImageName:''}));}
  window.ZNAYAMath={isMath:c=>types.has(c?.type),parse,check,render,examples};
})();
