// 2026-12-27: بعد قفل الجلسة يجب ألا يستمر فحص keep-alive (‎GET /api/auth?action=session‎ → 401 كل بضع دقائق طوال الليل).
// يشغّل الاختبار دالة startAuthIdleProtection الفعلية من dashboard.js بمؤقّت وهمي. لا بيانات مرضى.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('../dashboard.js',import.meta.url),'utf8');
const start=source.indexOf('function startAuthIdleProtection(){');
const end=source.indexOf('\n',start);
const fnSource=source.slice(start,end);

function harness({ready}){
  let tick=null;const listeners={};const calls=[];let now=Date.UTC(2026,11,27,0,0,0);// 03:00 الرياض: خارج نافذة العمل المحمية
  const ctx={
    window:{addEventListener:(type,fn)=>{(listeners[type]||=[]).push(fn)}},
    Date:{now:()=>now},
    setInterval:fn=>{tick=fn;return 1},
    authReady:ready,authLastActivity:0,authKeepAliveAt:0,locks:0,
    isProtectedWorkWindow:()=>false,
    authRequest:async path=>{calls.push(path);return{response:{status:401},data:{}}},
    lockApp:()=>{ctx.locks++;ctx.authReady=false;ctx.authLastActivity=0;ctx.authKeepAliveAt=0},
  };
  vm.createContext(ctx);
  vm.runInContext(`${fnSource};startAuthIdleProtection();`,ctx);
  return{ctx,calls,listeners,advance:async ms=>{now+=ms;await tick()},touch:()=>listeners.pointermove.forEach(fn=>fn())};
}

test('lockApp يصفّر عدّاد النشاط وموعد keep-alive',()=>{
  const body=source.slice(source.indexOf('function lockApp('),source.indexOf('async function saveTreatmentCatalog'));
  assert.match(body,/authReady=false;\s*authLastActivity=0;authKeepAliveAt=0;/);
});

test('جلسة مقفلة: حركة المؤشر لا تعيد تشغيل فحص الجلسة طوال الليل',async()=>{
  const h=harness({ready:false});
  for(let i=0;i<14*60;i++){h.touch();await h.advance(60000)}// 14 ساعة
  assert.equal(h.calls.length,0);
  assert.equal(h.ctx.authLastActivity,0);
});

test('جلسة مفتوحة: فحص واحد كل 10 دقائق، وعند 401 يُقفل ويتوقف الفحص',async()=>{
  const h=harness({ready:true});
  h.ctx.authLastActivity=Date.UTC(2026,11,27,0,0,0);h.ctx.authKeepAliveAt=h.ctx.authLastActivity;
  for(let i=0;i<10;i++){h.touch();await h.advance(60000)}
  for(let i=0;i<5;i++)await h.advance(60000);
  assert.deepEqual(h.calls,['?action=session']);
  assert.equal(h.ctx.locks,1);
  for(let i=0;i<120;i++){h.touch();await h.advance(60000)}// ساعتان بعد القفل
  assert.equal(h.calls.length,1,'لا فحوص بعد القفل');
});
