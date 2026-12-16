// خلل 2026-12-16 (المالك): أمر دفع لـ 3 حشوات منها 1 مجانية كان يُحسب كله مجانيًا. بيانات مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile(new URL('../dashboard.js',import.meta.url),'utf8');
const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));

test('الجمع يقسم السطر: 2 مدفوعة بأسنانها + 1 مجانية بسنها، والكل مجاني يبقى سطرًا واحدًا مجانيًا',()=>{
  const dom={select:true,quantity:'3',free:false};
  const c=vm.createContext({
    paymentFreeByProcedure:new Map(),paymentTeethByProcedure:new Map([['filling',['16','26','36']]]),
    paymentProcedureCatalog:()=>[{id:'filling',name:'حشوة تجميلية'}],
    paymentPriceFor:(item,free)=>free?{beforePrice:0,afterPrice:0,unitPrice:0,priceSource:'free'}:{beforePrice:300,afterPrice:300,unitPrice:300,priceSource:'catalog'},
    document:{querySelector:sel=>sel.includes('data-payment-select')?{checked:dom.select}:sel.includes('data-payment-quantity')?{value:dom.quantity}:sel.includes('data-payment-free')?{checked:dom.free}:null},
    $:id=>id==='paymentOtherCheck'?{checked:false}:{checked:false,value:''},lang:'ar',Math,Number,Boolean,String,Array,Set
  });
  vm.runInContext(slice('function collectPaymentItems(){','\nfunction ')+'\n',c);
  c.paymentFreeByProcedure.set('filling',{quantity:1,teeth:['26']});
  const items=c.collectPaymentItems().items;
  assert.deepEqual(items.map(i=>[i.quantity,i.free,i.unitPrice,(i.teeth||[]).join(',')]),[[2,false,300,'16,36'],[1,true,0,'26']]);
  c.paymentFreeByProcedure.set('filling',{quantity:3,teeth:['16','26','36']});
  assert.deepEqual(c.collectPaymentItems().items.map(i=>[i.quantity,i.free]),[[3,true]]);
  c.paymentFreeByProcedure.clear();
  assert.deepEqual(c.collectPaymentItems().items.map(i=>[i.quantity,i.free,i.unitPrice]),[[3,false,300]]);
});

test('التعبئة من المخطط: «مجاني» للسطر فقط إذا كان كل العدد مجانيًا، وإلا يُحفظ الجزء المجاني',()=>{
  const prefill=source.slice(source.indexOf("const entry=merged.get(code)||{quantity:0,teeth:new Set(),freeQuantity:0,freeTeeth:new Set()};"),source.indexOf("if(entry.teeth.size)paymentTeethByProcedure.set(code"));
  assert.match(prefill,/if\(item\.free\)\{entry\.freeQuantity\+=count;/);
  assert.match(prefill,/allFree=entry\.freeQuantity>=entry\.quantity;\n      if\(free&&allFree\)/);
  assert.match(prefill,/else if\(entry\.freeQuantity>0\)paymentFreeByProcedure\.set\(code,/);
  assert.doesNotMatch(source,/entry\.free=entry\.free\|\|Boolean\(item\.free\)/);
});
