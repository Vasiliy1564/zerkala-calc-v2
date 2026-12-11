const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../my-calc/index.html'),'utf8');
const engine=require('../js/stavropol-pricing.js');
function context(){
 const start=html.indexOf('const defaults='),end=html.indexOf("document.addEventListener('input'",start);
 assert.ok(start>0&&end>start);
 const ctx=vm.createContext({localStorage:{getItem:()=>null,setItem:()=>{}},document:{getElementById:()=>({value:''})},window:{MirrorStavropolPricing:engine}});
 vm.runInContext(html.slice(start,end),ctx);
 return ctx;
}
test('personal calculator agrees with site for the quoted arch and tricolour heating',()=>{
 const ctx=context(),input="{shape:'arch',w:800,h:1700,h2:0,edge:'grind',faceFrame:'none',light:true,color:'tri',heat:true,install:false,delivery:false,aluFrame:false,film:false,ledProfile:false}";
 const result=vm.runInContext(`calculate(${input})`,ctx);
 assert.equal(Math.round(result.total),12710);
 assert.ok(Math.abs(result.total-engine.calculate({shape:'arch',width:800,height:1700,facet:'grind',light:true,clr:'tri',heat:true}).total)<0.01);
});
test('owner calculator includes new facet choices, own-pickup delivery option, and copy controls',()=>{
 assert.match(html,/value="15">Фацет 15 мм/);
 assert.doesNotMatch(html,/value="25">Фацет 25 мм/);
 assert.match(html,/id="frontLight"/);
 assert.match(html,/id="color"/);
 assert.match(html,/\$\('delivery'\)\.disabled=false/);
 assert.match(html,/beforeDiscount-discountAmount/);
});
