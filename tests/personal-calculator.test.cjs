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

test('the app displays the chosen discount and includes it in the copied amount', () => {
  assert.match(html, /id="discount"/);
  assert.match(html, /beforeDiscount-discountAmount/);
  assert.match(html, /Скидка '\+discountPercent\+'%: −'\+rub\(discountAmount\)/);
});
