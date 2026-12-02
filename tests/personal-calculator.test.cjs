const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require('node:path').join(__dirname, '../my-calc/index.html'), 'utf8');

test('personal Stavropol calculator agrees with site for polished 160 × 60 rectangle', () => {
  const start = html.indexOf('const defaults=');
  const end = html.indexOf("document.addEventListener('input'", start);
  assert.ok(start > 0 && end > start);
  const context = vm.createContext({
    localStorage: { getItem: () => null, setItem: () => {} },
    document: { getElementById: () => ({ value: '' }) },
    window: {}
  });
  vm.runInContext(html.slice(start, end), context);
  for (const [light, expected] of [[false, 4852], [true, 8390]]) {
    const result = vm.runInContext(`calculate({shape:'rect',w:600,h:1600,h2:0,edge:'none',faceFrame:'none',light:${light},install:false,film:false,heat:false,delivery:false,aluFrame:false,ledProfile:false})`, context);
    assert.equal(Math.round(result.total), expected);
  }
});

test('personal calculator applies 115% / 160% to shaped glass before extras', () => {
  const start=html.indexOf('const defaults='),end=html.indexOf("document.addEventListener('input'",start);
  const ctx=vm.createContext({localStorage:{getItem:()=>null,setItem:()=>{}},document:{getElementById:()=>({value:''})},window:{}});
  vm.runInContext(html.slice(start,end),ctx);
  for(const light of [false,true]){
    const result=vm.runInContext(`calculate({shape:'circle',w:1000,h:1000,h2:0,edge:'none',faceFrame:'none',light:${light},install:false,film:false,heat:false,delivery:false,aluFrame:false,ledProfile:false})`,ctx);
    const row=result.rows.find(x=>x.name==='Наценка на зеркало и обработку');
    const base=1650+4*(150+95);
    assert.ok(Math.abs(row.value-base*(light?1.6:1.15))<1e-8);
  }
});

test('the app displays the chosen discount and includes it in the copied amount', () => {
  assert.match(html, /id="discount"/);
  assert.match(html, /beforeDiscount-discountAmount/);
  assert.match(html, /Скидка '\+discountPercent\+'%: −'\+rub\(discountAmount\)/);
});
