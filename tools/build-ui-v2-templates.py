#!/usr/bin/env python3
"""يبني ui-v2-templates.js من ملفات مسودة التصميم (.dc.html). القالب يبقى كما في المسودة،
مع تعديلات محدودة ومعلنة: عرض متجاوب بدل العرض الثابت، وربط الأزرار التي كانت بلا فعل في المسودة."""
import json,re,sys,pathlib
SRC=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '../design-root/project')
def parts(name):
    s=(SRC/f'{name}.dc.html').read_text(encoding='utf8')
    css=''.join(re.findall(r'<style>(.*?)</style>',s,flags=re.S))
    b=s.find('</helmet>')+9;e=s.find('<script',b)
    return css,s[b:e].replace('</x-dc>','').strip()
def must(html,old,new,count=1):
    assert html.count(old)>=1,old[:80]
    return html.replace(old,new) if count==0 else html.replace(old,new,count)
out={};styles=[]
# ---- الشاشة الرئيسية ----
css,h=parts('Final');styles.append(css)
h=must(h,'width: 1040px; height: 1290px; box-sizing: border-box; padding: 20px;','box-sizing: border-box; padding: 0;')
# لون خفيف لكل مريض حسب حالته + ضغط الصف على الجوال (طلب د. يحيى 2026-12-11)
h=must(h,'<sc-for list="{{ items }}" as="p" hint-placeholder-count="5">\n<div style="display: flex; flex-direction: column; gap: 10px; padding: 10px 16px;','<sc-for list="{{ items }}" as="p" hint-placeholder-count="5">\n<div class="v2-pt" data-st="{{p.st}}" style="display: flex; flex-direction: column; gap: 10px; padding: 10px 16px;')
h=must(h,'background: #ffffff; font-family','background: transparent; font-family')
h=must(h,'<div style="display: grid; grid-template-columns: minmax(0, 1fr) 400px 250px;','<div class="v2g-hero" style="display: grid; grid-template-columns: minmax(0, 1fr) 400px 250px;')
h=must(h,'<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px">','<div class="v2g-four" style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px">',0)
h=must(h,'<div style="display: grid; grid-template-columns: 28px minmax(0, 1fr) 190px 150px 386px;','<div class="v2g-row" style="display: grid; grid-template-columns: 28px minmax(0, 1fr) 190px 150px 386px;')
h=must(h,'<div style="display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 0; border-radius: 14px; background: {{d.bg}}; color: {{d.fg}}; border: 2px solid {{d.bd}}">','<button type="button" class="ib" onClick="{{ d.pick }}" aria-label="{{d.aria}}" style="display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 0; min-height: 44px; border-radius: 14px; background: {{d.bg}}; color: {{d.fg}}; border: 2px solid {{d.bd}}">')
h=must(h,'<span style="font-size: 18px; font-weight: 700; font-variant-numeric: tabular-nums">{{d.num}}</span></div>','<span style="font-size: 18px; font-weight: 700; font-variant-numeric: tabular-nums">{{d.num}}</span></button>')
h=must(h,'<span style="font-size: 16px; font-weight: 700">{{p.name}}</span>','<button type="button" class="v2-pt-name" onClick="{{ p.openName }}" style="font-size: 16px; font-weight: 700; color: inherit; background: none; border: 0; padding: 0; text-align: start; font-family: inherit">{{p.name}}</button>')
h=must(h,'font-weight: 600">طلب تقييم</button>','font-weight: 600" onClick="{{ p.review }}">طلب تقييم</button>')
h=must(h,'<button type="button" class="ib" aria-label="تعديل" title="تعديل"','<button type="button" class="ib" onClick="{{ p.edit }}" aria-label="تعديل" title="تعديل"')
h=must(h,'color: #8f2418; font-size: 13px; font-weight: 600">حذف</button>','color: #8f2418; font-size: 13px; font-weight: 600" onClick="{{ p.remove }}">حذف</button>')
h=must(h,'لا يوجد طلب معمل</span>','{{p.labText}}</span>')
h=must(h,'تعديل</button>','{{t.edit}}</button>')
h=must(h,'onClick="{{ p.remove }}">حذف</button>','onClick="{{ p.remove }}">{{t.remove}}</button>')
h=must(h,'onClick="{{ p.review }}">طلب تقييم</button>','onClick="{{ p.review }}">{{t.review}}</button>')
for ar,key in [('الخطة','plan'),('سريعة','quick'),('الوصفة','rx'),('المعمل','lab'),('العصب','endo'),('تفاصيل','details')]:
    h=must(h,f'line-height: 1.2">{ar}</span>',f'line-height: 1.2">{{{{t.{key}}}}}</span>')
h=must(h,'text-align: center">موعد عاجل</span>','text-align: center">{{t.urgent}}</span>')
# «ملف المريض التفصيلي» بجانب أيقونات المريض (طلب د. يحيى 2026-12-20): زر بعد «موعد عاجل» يفتح ملف المريض القائم
_i=h.find('{{t.urgent}}</span>');_j=h.find('</button>',_i)+len('</button>')
assert _i>0 and _j>_i
h=h[:_j]+'\n<button type="button" class="ib v2-profile-ib" onClick="{{ p.profile_next }}" aria-label="{{p.profile_aria}}" title="{{p.profile_aria}}" style="position: relative; width: 50px; height: 60px; border-radius: 14px; background: #eef4fb; border: 1px solid #c9dbee; color: #24527a; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><circle cx="12.5" cy="11" r="2.2"/><path d="M8.8 17.5c.6-2 2-3 3.7-3s3.1 1 3.7 3"/></svg><span style="font-size: 11px; font-weight: 700; line-height: 1.15; text-align: center">{{t.profile}}</span></button>'+h[_j:]
h=must(h,'grid-template-columns: 28px minmax(0, 1fr) 190px 150px 386px;','grid-template-columns: 28px minmax(0, 1fr) 190px 150px 442px;')
h=must(h,'الإحصائيات<span','{{t.stats}}<span')
h=must(h,'<span>هذا الأسبوع · أيام حضورك بالأخضر</span>','<span>{{t.week}}</span>')
h=must(h,'font-weight: 700">مؤشرات اليوم</span>','font-weight: 700">{{t.today}}</span>')
h=must(h,'عيادة 1 · مرضى اليوم','{{clinicLine}}')
h=must(h,'تراجع عن الإلغاء</button>','{{t.undoCancel}}</button>')
h=must(h,'إلغاء</button>','{{t.cancel}}</button>')
h=must(h,'مكتمل</span>','{{t.done}}</span>')
# QA2: شارة «خطة بانتظار اعتماد الإدارة وموافقة المريض» تحت بيانات المريض في الصف
h=must(h,'<span style="font-size: 13px; color: #55695f">{{p.meta}}</span>','<span style="font-size: 13px; color: #55695f">{{p.meta}}</span>\n<sc-if value="{{ p.approvalBadge }}" hint-placeholder-val="{{ false }}"><span class="v2-approval-badge" role="status">⏳ {{p.approvalBadge}}</span></sc-if>')
# قرار المالك 2026-12-12: الشارة الوحيدة «📤 بانتظار الإرسال للمريض» (الرمز ضمن النص) بدل «⏳ بانتظار اعتماد الإدارة»
h=must(h,'<span class="v2-approval-badge" role="status">⏳ {{p.approvalBadge}}</span>','<span class="v2-approval-badge v2-share-badge" role="status">{{p.approvalBadge}}</span>')
# QA6: شرائح أيام الأسبوع ≥44px عرضًا على 375/390 (المسافات تضيق على الجوال في ui-v2.css)
h=must(h,'<div style="display: flex; flex-direction: column; justify-content: space-between; gap: 10px; padding: 14px 16px; border-radius: 20px; border: 1px solid #e3ebe7; background: #ffffff; box-shadow: 0 10px 26px rgba(23,61,48,.12)">\n<div style="display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 600; color: #55695f"><span>{{t.week}}</span>','<div class="v2g-weekcard" style="display: flex; flex-direction: column; justify-content: space-between; gap: 10px; padding: 14px 16px; border-radius: 20px; border: 1px solid #e3ebe7; background: #ffffff; box-shadow: 0 10px 26px rgba(23,61,48,.12)">\n<div style="display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 600; color: #55695f"><span>{{t.week}}</span>')
h=must(h,'<div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px">\n<sc-for list="{{ week }}"','<div class="v2g-week" style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px">\n<sc-for list="{{ week }}"')
# طلب المالك 2026-12-12: أيقونة «سريعة» في صف المريض صارت «تقدم الخطة العلاجية»: حلقة بنسبة الإنجاز (تُعرف بعد أول فتح للوحة) ونص «3/8»
old='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg><span style="font-size: 11px; font-weight: 700; line-height: 1.2">{{t.quick}}</span>'
h=must(h,old,'<svg class="v2-pp-ring" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity=".25" stroke-width="3"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="3" stroke-dasharray="{{p.quick_dash}}" transform="rotate(-90 12 12)"/><path d="M8.5 12.5l2.2 2.2 4.8-5" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" opacity="{{p.quick_tick}}"/></svg><span style="font-size: 11px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums">{{p.quick_text}}</span>')
# ---- صف المريض بأسلوب iOS (اعتماد د. يحيى 2026-12-27 لمقترحات تحسين شاشتي الإدارة والطبيب) ----
# 1+2) وقت الموعد علامة بارزة أول الصف بدل رقم التسلسل، والاسم الأول والأخير بخط أوضح (الكامل يظهر عند فتح الصف)
h=must(h,'<span style="font-size: 14px; color: #55695f; text-align: center">{{p.n}}</span>','<span class="v2-time"><b>{{p.time}}</b><small>{{p.n}}</small></span>')
h=must(h,'font-family: inherit">{{p.name}}</button>','font-family: inherit" aria-label="{{p.name}}" title="{{p.name}}" aria-expanded="{{ p.open }}">{{p.shortName}}</button>')
h=must(h,'<span style="font-size: 13px; color: #55695f">{{p.meta}}</span>','<span class="v2-meta" style="font-size: 13px; color: #55695f">{{p.meta}}</span>\n<sc-if value="{{ p.showFull }}" hint-placeholder-val="{{ false }}"><span class="v2-fullname">{{p.name}}</span></sc-if>')
# 3) حالة الخطة في شارة واحدة ملوّنة بدل شارة «بانتظار الإرسال» + سطر «الخطة: …»
_a=h.index('<sc-if value="{{ p.approvalBadge }}"');_b=h.index('{{p.planSummary}}</span>\n</sc-if>',_a)+len('{{p.planSummary}}</span>\n</sc-if>')
h=h[:_a]+'<sc-if value="{{ p.planChip }}" hint-placeholder-val="{{ false }}"><button type="button" class="v2-plan-chip" data-tone="{{p.planTone}}" onClick="{{ p.planSum }}" title="{{p.planSumAria}}">{{p.planChip}}</button></sc-if>'+h[_b:]
# 5) طيّ صف المكتمل بلا إجراء معلّق، و10) مدة الانتظار كشارة ملوّنة
h=must(h,'<div class="v2-pt" data-st="{{p.st}}"','<div class="v2-pt" data-st="{{p.st}}" data-open="{{p.open}}" data-fold="{{p.fold}}"')
h=must(h,'<span style="font-size: 14px; font-weight: 700; color: {{p.lineFg}}; font-variant-numeric: tabular-nums">{{p.lineValue}}</span>','<span class="v2-wait" data-empty="{{p.lineEmpty}}" style="font-size: 14px; font-weight: 700; color: {{p.lineFg}}; font-variant-numeric: tabular-nums">{{p.lineValue}}</span>')
h=must(h,'{{t.done}}</span>\n</sc-if>','{{t.done}}</span>\n</sc-if>\n<sc-if value="{{ p.fold }}" hint-placeholder-val="{{ false }}"><button type="button" class="ib v2-unfold" onClick="{{ p.openName }}" aria-label="{{t.details}}" title="{{t.details}}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></sc-if>')
# «مكتمل» في صف المريض زر يفتح تعديل المنجز (طلب د. يحيى 2026-12-29): إضافة إجراء أو تعديله بعد الإكمال
_d='<span style="display: inline-flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; color: #125c3b"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>{{t.done}}</span>'
assert h.count(_d)==1,h.count(_d)
h=h.replace(_d,'<button type="button" class="tb v2-done-edit" onClick="{{ p.editDone }}" title="{{t.editDone}}" aria-label="{{t.editDone}}" style="display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 12px; border-radius: 12px; border: 1px solid #9fd1b8; background: #e8f6ee; font-size: 14px; font-weight: 700; color: #125c3b; cursor: pointer"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>{{t.done}}<span style="font-size: 12px; font-weight: 600; color: #40544a">· {{t.editDoneShort}}</span></button>')
# 6) ترتيب القائمة حسب الحاجة أو الوقت، و7) بطاقة «الآن / التالي» المثبتة لشاشة الطبيب
h=must(h,'<div style="display: flex; flex-direction: column; gap: 10px">\n<sc-for list="{{ items }}" as="p"','<sc-if value="{{ nn.show }}" hint-placeholder-val="{{ false }}"><div class="v2-nownext" role="status"><div class="v2-nn-cell" data-kind="now"><small>{{nn.nowLabel}}</small><b>{{nn.nowName}}</b><span>{{nn.nowMeta}}</span></div><div class="v2-nn-cell" data-kind="next"><small>{{nn.nextLabel}}</small><b>{{nn.nextName}}</b><span>{{nn.nextMeta}}</span></div></div></sc-if>\n<div class="v2-sortbar" role="group" aria-label="{{sort.aria}}"><button type="button" class="ib" aria-pressed="{{ sort.needOn }}" onClick="{{ sort.byNeed }}">{{sort.needLabel}}</button><button type="button" class="ib" aria-pressed="{{ sort.timeOn }}" onClick="{{ sort.byTime }}">{{sort.timeLabel}}</button></div>\n<div class="v2-list" style="display: flex; flex-direction: column; gap: 10px">\n<sc-for list="{{ items }}" as="p"')
out['main']=h
# ---- الاستقبال ----
css,h=parts('Reception');styles.append(css)
h=must(h,'width: 1040px; height: 1040px; box-sizing: border-box; padding: 20px;','box-sizing: border-box; padding: 0;')
h=must(h,'background: #ffffff; font-family','background: transparent; font-family')
h=must(h,'<div style="display: grid; grid-template-columns: minmax(0, 1fr) 400px; gap: 14px; flex: 1; min-height: 0">','<div class="v2g-desk" style="display: grid; grid-template-columns: minmax(0, 1fr) 400px; gap: 14px; flex: 1; min-height: 0">')
h=must(h,'<div style="display: flex; align-items: center; justify-content: space-between">\n<div style="display: flex; flex-direction: column; gap: 2px"><h1','<div class="v2g-deskhead" style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap">\n<div style="display: flex; flex-direction: column; gap: 2px"><h1')
h=must(h,'<div style="display: flex; gap: 8px">\n<sc-for list="{{ kpis }}"','<div style="display: flex; gap: 8px; flex-wrap: wrap">\n<sc-for list="{{ kpis }}"')
h=must(h,'الخميس 10 ديسمبر 2026 · بيانات تجريبية','{{dateLine}}')
# اختيار يوم العرض في الاستقبال (طلب د. يحيى 2026-12-11): حاوية ثابتة يملؤها ui-v2.js ولا يمسها التحديث
h=must(h,'{{dateLine}}</span></div>','{{dateLine}}</span><div id="v2DeskDay" class="v2-daynav" data-keep="1"></div></div>')
h=must(h,'>الاستقبال</h1>','>{{t.title}}</h1>')
h=must(h,'>مرضى اليوم — الدور والحالة</h2>','>{{t.queue}}</h2>')
h=must(h,'>أوامر الدفع</h2>','>{{t.orders}}</h2>')
for ar,key in [('✓ وصل','arrive'),('متأخر','late'),('↩ غادر','left'),('✕ إلغاء الموعد','cancel'),('تراجع','undo'),('✎ تحديث البيانات','edit'),('المدفوع من المريض','paidBy'),('كامل المبلغ','full'),('✓ مدفوع','paid')]:
    h=must(h,f'>{ar}</',f'>{{{{t.{key}}}}}</')
# تحديث البيانات يفتح نموذج المريض الحالي بدل الحقول التجريبية في المسودة
i=h.find('<sc-if value="{{ p.editing }}"');j=h.find('</sc-if>',h.find('حفظ</button>'))+len('</sc-if>')
assert i>0 and j>i;h=h[:i]+h[j:]
# «التحصيل حسب الخطة الموقعة من المريض» بارز في بطاقة أمر الدفع بالاستقبال (طلب د. يحيى 2026-12-22)
h=must(h,'<span style="font-size: 12px; color: #55695f">{{r.note}}</span>','<sc-if value="{{ r.planSigned }}" hint-placeholder-val="{{ false }}"><span class="v2-plan-signed" style="display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; padding: 6px 10px; border-radius: 10px; background: #e7f4ef; border: 1px solid #2a9d8f; color: #125c3b; font-size: 13px; font-weight: 800">📋 {{r.planSignedText}}</span></sc-if>\n<span style="font-size: 12px; color: #55695f">{{r.note}}</span>')
# «ملخص الخطة المسعّرة» في صف المريض بالاستقبال (طلب د. يحيى 2026-12-27): زر عرض فقط قبل «تحديث البيانات»
_k=h.find('<button type="button" class="tb" onClick="{{ p.toggleEdit }}"');assert _k>0
h=h[:_k]+'<button type="button" class="tb v2-plan-sum" onClick="{{ p.planSum }}" aria-label="{{t.planSumAria}}" title="{{t.planSumAria}}" style="min-height: 44px; padding: 0 14px; border-radius: 12px; border: 1px solid {{p.planSumBd}}; background: {{p.planSumBg}}; color: #125c3b; font-size: 14px; font-weight: 700; margin-inline-start: auto">{{t.planSum}}</button>\n'+h[_k:].replace('font-weight: 700; margin-inline-start: auto">{{t.edit}}','font-weight: 700">{{t.edit}}',1)
out['reception']=h
# ---- شاشة العيادة: عرض الدور ----
css,h=parts('Display');styles.append(css)
h=must(h,'width: 1040px; height: 660px; box-sizing: border-box; padding: 22px;','min-height: 100vh; box-sizing: border-box; padding: 22px;')
h=must(h,'الخميس 10 ديسمبر 2026 · بيانات تجريبية','{{dateLine}}')
h=must(h,'<div style="display: grid; grid-template-columns: 1.5fr 1fr 1fr; gap: 14px">','<div class="v2g-three" style="display: grid; grid-template-columns: 1.5fr 1fr 1fr; gap: 14px">')
h=must(h,'<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px">','<div class="v2g-four" style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px">')
for ar,key in [('الآن عند الطبيب','now'),('منذ دخوله','since'),('التالي — استعد','next'),('من بعده','after')]:
    h=must(h,f'>{ar}</span>',f'>{{{{t.{key}}}}}</span>')
# مكان مؤقت الإجراءات داخل الشاشة قبل السطر السفلي (طلب د. يحيى 2026-12-12): حاوية ثابتة لا يمسها التحديث
h=must(h,'<div style="margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 12px">','<div id="wdTimerSlot" data-keep="1" style="display: flex; justify-content: center"></div>\n<div style="margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 12px">')
# شاشة الانتظار بخلفية بيضاء متدرجة وبطاقات ملوّنة حسب الحالة، وساعة كبيرة تتغير ألوانها مع المواعيد (طلب د. يحيى 2026-12-12)
for old,new in [
 ('background: #0f2a21; font-family','background: linear-gradient(180deg, #ffffff 0%, #f1f8f4 55%, #e2f0e9 100%); font-family'),
 ("sans-serif; color: #ffffff\">","sans-serif; color: #173d30\">"),
 ('<span style="font-size: 14px; color: #a9c7ba">{{dateLine}}</span>','<span style="font-size: 15px; color: #5b7a6d">{{dateLine}}</span>'),
 ('<span style="font-size: 34px; font-weight: 700; font-variant-numeric: tabular-nums">{{clock}}</span>','<div class="wd-clock {{clockCls}}" style="display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 22px; border-radius: 20px; background: {{clockBg}}; color: {{clockFg}}; border: 3px solid {{clockRing}}; transition: background .6s, color .6s, border-color .6s"><span style="font-size: 80px; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: 1px">{{clock}}</span><span style="font-size: 17px; font-weight: 700">{{clockNote}}</span></div>'),
 ('background: #176344; border: 2px solid #3fcf8e','background: #e3f6ec; border: 3px solid #1f9d63; box-shadow: 0 10px 28px rgba(31,157,99,.18)'),
 ('color: #c9f3de">{{t.now}}','color: #1f7a4f">{{t.now}}'),('color: #c9f3de; font-variant-numeric: tabular-nums">{{now.sub}}','color: #2d6b52; font-variant-numeric: tabular-nums">{{now.sub}}'),
 ('stroke="rgba(255,255,255,.18)"','stroke="rgba(23,61,48,.12)"'),('<span style="font-size: 11px; color: #c9f3de">{{t.since}}','<span style="font-size: 11px; color: #2d6b52">{{t.since}}'),
 ('background: #5a3d00; border: 2px solid #f2b33d','background: #fff4dc; border: 3px solid #e0a020; box-shadow: 0 10px 28px rgba(224,160,32,.16)'),
 ('color: #ffe2a6">{{t.next}}','color: #8a5a00">{{t.next}}'),('color: #ffe2a6; font-variant-numeric: tabular-nums">{{next.sub}}','color: #8a5a00; font-variant-numeric: tabular-nums">{{next.sub}}'),
 ('background: #173a52; border: 2px solid #5aa9e6','background: #e8f1fb; border: 3px solid #2e7dd1; box-shadow: 0 10px 28px rgba(46,125,209,.14)'),
 ('color: #cfe6f8">{{t.after}}','color: #1d4f91">{{t.after}}'),('color: #cfe6f8; font-variant-numeric: tabular-nums">{{after.sub}}','color: #1d4f91; font-variant-numeric: tabular-nums">{{after.sub}}'),
 ('background: #173d30; border-inline-start: 6px solid {{q.tone}}','background: {{q.bg}}; border: 1px solid {{q.line}}; border-inline-start: 7px solid {{q.tone}}'),
 ('background: {{q.tone}}; color: #0f2a21; font-size: 12px','background: {{q.tone}}; color: #ffffff; font-size: 12px'),
 ('<span style="font-size: 13px; color: #a9c7ba; font-variant-numeric: tabular-nums">{{q.sub}}','<span style="font-size: 13px; color: #5b7a6d; font-variant-numeric: tabular-nums">{{q.sub}}'),
 ('border-radius: 999px; background: #173d30; font-size: 14px; font-weight: 600','border-radius: 999px; background: #ffffff; border: 1px solid #d5e4dc; font-size: 14px; font-weight: 600'),
 ('<span style="font-size: 13px; color: #a9c7ba">{{footNote}}','<span style="font-size: 13px; color: #5b7a6d">{{footNote}}'),
]:
    h=must(h,old,new)
# الصلاة القادمة وعدّادها وتنبيه عند حلولها، ونقل زر «الشاشة الكاملة» إلى جهة العنوان حتى لا يزاحم الساعة (طلب د. يحيى 2026-12-12)
import re as _re
_btn=_re.search(r'<button type="button" class="tb" onClick="\{\{ toggleFs \}\}".*?</button>',h,_re.S).group(0)
h=h.replace(_btn,'',1)
h=must(h,'<span style="font-size: 15px; color: #5b7a6d">{{dateLine}}</span></div>','<span style="font-size: 15px; color: #5b7a6d">{{dateLine}}</span><div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 8px">'+_btn+'<button type="button" class="wd-prayer {{prayerCls}}" onClick="{{ adjustPrayer }}" title="{{prayerTip}}" style="cursor: pointer; font-family: inherit; display: inline-flex; align-items: center; gap: 12px; min-height: 72px; padding: 0 24px; border-radius: 18px; background: {{prayerBg}}; color: {{prayerFg}}; border: 3px solid {{prayerRing}}; font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums"><svg class="wd-mosque" aria-hidden="true" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c0 2-2 3-2 5h4c0-2-2-3-2-5z"/><path d="M5 21V12a7 7 0 0 1 14 0v9"/><path d="M3 21h18"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/></svg>{{prayerText}}</button></div></div>')
h=h.replace('sans-serif; color: #173d30">','sans-serif; color: #173d30">\n<sc-if value="{{ prayerNow }}" hint-placeholder-val="{{ false }}"><div class="wd-prayer-alert" role="alert" style="display: flex; align-items: center; justify-content: center; gap: 14px; padding: 18px 22px; border-radius: 20px; background: #176344; color: #ffffff; font-size: 34px; font-weight: 700; box-shadow: 0 12px 30px rgba(23,99,68,.35)">{{prayerAlert}}</div></sc-if>\n<sc-if value="{{ arrivalNow }}" hint-placeholder-val="{{ false }}"><div class="wd-arrival-alert" role="alert" aria-live="assertive" style="display: flex; align-items: center; justify-content: center; gap: 14px; padding: 18px 22px; border-radius: 20px; background: #1d4ed8; color: #ffffff; font-size: 34px; font-weight: 700; box-shadow: 0 12px 30px rgba(29,78,216,.35)">{{arrivalAlert}}</div></sc-if>',1)
assert 'wd-prayer-alert' in h and 'wd-arrival-alert' in h
# شريط انقطاع واضح: عند توقف تحديثات لوحة العيادة لا تبدو الشاشة وكأنها تعمل
h=h.replace('<sc-if value="{{ prayerNow }}"','<sc-if value="{{ lostLink }}" hint-placeholder-val="{{ false }}"><div class="wd-lost" role="alert" style="display: flex; align-items: center; justify-content: center; gap: 12px; padding: 14px 20px; border-radius: 18px; background: #b3261e; color: #ffffff; font-size: 24px; font-weight: 700">{{lostText}}</div></sc-if>\n<sc-if value="{{ prayerNow }}"',1)
assert 'wd-lost' in h
out['display']=h
# ---- اختر مهمتك ----
css,h=parts('Entry');styles.append(css)
h=must(h,'width: 390px; height: 800px; box-sizing: border-box; padding: 20px 18px;','box-sizing: border-box; padding: 4px 2px;')
out['entry']=h
# ---- الخطة العلاجية السريعة (4-ب) ----
css,h=parts('QuickPlan');styles.append(css)
h=must(h,'width: 820px; height: 1820px; box-sizing: border-box; padding: 20px;','max-width: 820px; margin: 0 auto; box-sizing: border-box; padding: 20px;')
i=h.find('<sc-for list="{{ idFields }}"');j=h.find('</sc-for>',i)+len('</sc-for>');assert i>0
box='min-height: 44px; box-sizing: border-box; width: 100%; padding: 0 12px; border: 1px solid #9fb3a9; border-radius: 10px; background: #ffffff; color: #173d30; font-size: 14px; font-weight: 600; font-family: inherit'
lab='display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 600; color: #55695f; min-width: 0'
h=h[:i]+f'<label style="{lab}">{{{{f.mrnLabel}}}}<input data-qp="mrn" type="text" inputmode="numeric" autocomplete="off" dir="ltr" style="{box}; text-align: start"><span style="font-size: 11px; font-weight: 600; color: {{{{f.mrnFg}}}}">{{{{f.mrnState}}}}</span></label><label style="{lab}">{{{{f.docLabel}}}}<select data-qp="clinic" style="{box}"></select></label><label style="{lab}">{{{{f.numLabel}}}}<span style="{box}; display: flex; align-items: center">FDI (11–48)</span></label>'+h[j:]
h=must(h,'background: #ffffff; color: #55695f; font-size: 14px; font-weight: 700">{{tText}}</button>','background: #ffffff; color: #55695f; font-size: 14px; font-weight: 700" onClick="{{ openText }}">{{tText}}</button>')
# زر مشاركة صورة مسودة الخطة بالواتساب بجانب «إدخال نصي سريع»
h=must(h,'font-size: 14px; font-weight: 700" onClick="{{ openText }}">{{tText}}</button>','font-size: 14px; font-weight: 700" onClick="{{ openText }}">{{tText}}</button><span id="qpShareSlot" data-keep="1" style="display: contents"></span>')
# مواضع ثابتة (data-keep) تملؤها ui-v2-quickplan.js: تنبيه خطة بانتظار المراجعة تحت الحقول، وشريط الخطأ ونص الخطة بجانب زر الإرسال
h=must(h,'FDI (11–48)</span></label>\n</div>','FDI (11–48)</span></label>\n</div>\n<div id="qpPendingSlot" data-keep="1" style="display: contents"></div>')
h=must(h,'<button type="button" class="tb" style="min-height: 48px; padding: 0 16px; border-radius: 12px; border: 1px solid #d5dfda;','<button type="button" class="tb" id="qpTextToggle" aria-expanded="{{textOpen}}" style="min-height: 48px; padding: 0 16px; border-radius: 12px; border: 1px solid #d5dfda;')
h=must(h,'<button type="button" class="tb" onClick="{{ send }}" style="','<button type="button" class="tb" id="qpSend" aria-busy="{{sendBusy}}" onClick="{{ send }}" style="')
h=must(h,'{{sendLabel}}</button>','{{sendLabel}}</button><div id="qpSendSlot" data-keep="1" style="flex: 1 1 100%; order: 9; min-width: 0"></div>')
# QA3 (2026-12-12): فئات ثابتة لتصميم الجوال في quick-plan-runtime.css — صف البند بعمود واحد تحت 600px، والفك في صفين (ربع لكل صف)،
# وقائمة «كل الإجراءات» تحت زرها وتُغلق بـEsc والنقر خارجها، وزر «لا» بعرض 44px على الأقل
h=must(h,'<div style="display: flex; flex-direction: column; gap: 8px; padding: 14px; border: 1px solid #e3ebe7; border-radius: 16px; box-shadow: 0 8px 22px rgba(23,61,48,.10)">','<div class="qp-jaws" style="display: flex; flex-direction: column; gap: 8px; padding: 14px; border: 1px solid #e3ebe7; border-radius: 16px; box-shadow: 0 8px 22px rgba(23,61,48,.10)">')
assert h.count('<div dir="ltr" style="display: grid; grid-template-columns: 1.3fr 1.3fr 1.3fr 1fr 1fr 1fr .9fr .9fr .9fr .9fr 1fr 1fr 1fr 1.3fr 1.3fr 1.3fr; gap: 2px">')==2
h=h.replace('<div dir="ltr" style="display: grid; grid-template-columns: 1.3fr 1.3fr 1.3fr 1fr 1fr 1fr .9fr .9fr .9fr .9fr 1fr 1fr 1fr 1.3fr 1.3fr 1.3fr; gap: 2px">','<div dir="ltr" class="qp-jaw" style="display: grid; grid-template-columns: 1.3fr 1.3fr 1.3fr 1fr 1fr 1fr .9fr .9fr .9fr .9fr 1fr 1fr 1fr 1.3fr 1.3fr 1.3fr; gap: 2px">')
h=must(h,'<div style="display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 10px;','<div class="qp-line-row" style="display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 10px;')
h=must(h,'<button type="button" class="tb" onClick="{{ toggleMenu }}" aria-expanded="{{ menuOpen }}"','<button type="button" class="tb" id="qpAllBtn" aria-haspopup="true" aria-controls="qpAllMenu" onClick="{{ toggleMenu }}" aria-expanded="{{ menuOpen }}"')
h=must(h,'<div style="position: absolute; top: 54px; inset-inline-end: 0; z-index: 5; width: 320px;','<div id="qpAllMenu" class="qp-menu" style="position: absolute; top: 54px; inset-inline-end: 0; z-index: 5; width: 320px;')
h=must(h,'<button type="button" class="tb" onClick="{{ q.no }}" style="min-height: 44px; padding: 0 16px;','<button type="button" class="tb qp-no" onClick="{{ q.no }}" style="min-height: 44px; min-width: 44px; padding: 0 16px;')
# طلب المالك 2026-12-12: شاشة الخطط السريعة لإدخال الخطة فقط — تبويبا «مساعدة الطبيب/الطبيب» مكرران («مكتمل وأمر الدفع» من زر «مكتمل» في الداشبورد فقط).
# شاشة «مكتمل» نفسها تبني قالبها (done) من المسودة الأصلية مستقلًا، فلا تتأثر.
modes='<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0; border: 1.5px solid #173d30; border-radius: 14px; overflow: hidden">\n<button type="button" class="tb" onClick="{{ modePlan }}" style="min-height: 48px; border: 0; background: {{mpBg}}; color: {{mpFg}}; font-size: 15px; font-weight: 700">{{tModePlan}}</button>\n<button type="button" class="tb" onClick="{{ modeDone }}" style="min-height: 48px; border: 0; background: {{mdBg}}; color: {{mdFg}}; font-size: 15px; font-weight: 700">{{tModeDone}}</button>\n</div>\n'
h=must(h,modes,'')
assert 'modeDone' not in h and 'modePlan' not in h
out['quickplan']=h
s_full=(SRC/'QuickPlan.dc.html').read_text(encoding='utf8')
logic=s_full[s_full.find('<script',s_full.find('</helmet>')):];logic=logic[logic.find('>')+1:logic.rfind('</script>')]
a=logic.find('lines = s.lines || [');b=logic.find('];',a)+1;assert a>0
logic=logic[:a]+'lines = s.lines || []'+logic[b:]
old="st = s.st || { '1:36': 'done', '4:48': 'done' }";assert old in logic;logic=logic.replace(old,'st = s.st || {}')
# حذف الزراعة يحذف دعامتها وتاجها وبنودها المحتملة (تطعيم/رفع جيب) فقط، ويُبقي الخلع المرتبط بها (يُفك ربطه)
old="lines: lines.map((x) => ((x.id === l.id || x.link === l.id) && x.teeth.includes(t) ? { ...x, teeth: x.teeth.filter((n) => n !== t), gone: x.teeth.length <= 1 } : x)).filter((x) => !x.gone) });";assert old in logic
logic=logic.replace(old,"lines: lines.map((x) => (x.link === l.id && x.ref === 'ext' ? (x.teeth.includes(t) ? { ...x, link: undefined } : x) : (x.id === l.id || x.link === l.id) && x.teeth.includes(t) ? { ...x, teeth: x.teeth.filter((n) => n !== t), gone: x.teeth.length <= 1 } : x)).filter((x) => !x.gone) });")
# QA3 (2026-12-12): أعداد الاستخدام في المسودة وهمية (158، 140…). تُستبدل ببيانات الاستخدام الفعلية من ملف العيادة (s.usage يملؤها
# ui-v2-quickplan.js من catalogProfile.usage)، وبدونها لا يظهر أي عدد ويصبح العنوان «إجراءات شائعة».
m=re.search(r"const catalog = (\[\['حشوة تجميلية', 158, 1\].*?\]\]);",logic);assert m
logic=logic.replace(m.group(0),"const catalog0 = "+re.sub(r"', \d+, ","', 0, ",m.group(1))+";\n    const USE = s.usage && typeof s.usage === 'object' ? s.usage : {}, hasUse = catalog0.some((c) => c[1] >= 0 && Number(USE[c[0]]) > 0);\n    const catalog = hasUse ? catalog0.map((c, i) => [c[0], c[1] < 0 ? -1 : Math.max(0, Math.round(Number(USE[c[0]]) || 0)), c[2], i]).sort((a, b) => Number(a[1] < 0) - Number(b[1] < 0) || b[1] - a[1] || a[3] - b[3]) : catalog0.map((c) => [c[0], c[1] < 0 ? -1 : 0, c[2]]);")
old="uses: uses < 0 ? L('حالة خاصة', 'Special case') : uses + L(' مرة', '×')";assert old in logic
logic=logic.replace(old,"uses: uses < 0 ? L('حالة خاصة', 'Special case') : uses > 0 ? L(uses === 1 ? 'مرة واحدة' : uses === 2 ? 'مرتان' : uses + (uses <= 10 ? ' مرات' : ' مرة'), uses + '×') : ''")
old="tFreq: L('الأكثر تكرارًا في خططك الفعلية · والباقي من القائمة', 'Most used in your real plans · the rest in the list')";assert old in logic
logic=logic.replace(old,"tFreq: hasUse ? L('الأكثر استخدامًا فعليًا · والباقي من «كل الإجراءات»', 'Most used (actual counts) · the rest in “All procedures”') : L('إجراءات شائعة', 'Common procedures')")
assert '158' not in logic and ', 140, ' not in logic and "uses > 0 ? L(uses === 1" in logic
# QA4 (2026-12-12): الاسم الإنجليزي للحشوة كما في الكتالوج («Cosmetic filling»)، وبلا سطر عربي تحت أزرار الإحالة في الواجهة الإنجليزية،
# وعدد البنود بصيغة عربية صحيحة (بند واحد، بندان، 3–10 بنود، 11+ بندًا) والإنجليزية item/items
old="'حشوة تجميلية': 'Composite filling'";assert logic.count(old)==1;logic=logic.replace(old,"'حشوة تجميلية': 'Cosmetic filling'")
old="return { ar: en ? d[1] : d[0], en: en ? d[0] : d[1], tone: d[2]";assert logic.count(old)==1;logic=logic.replace(old,"return { ar: en ? d[1] : d[0], en: en ? '' : d[1], tone: d[2]")
old="const L = (ar, e) => (en ? e : ar),";assert logic.count(old)==1
logic=logic.replace(old,"const L = (ar, e) => (en ? e : ar), itemsText = (n) => (en ? n + (n === 1 ? ' item' : ' items') : n === 0 ? 'لا بنود' : n === 1 ? 'بند واحد' : n === 2 ? 'بندان' : n <= 10 ? n + ' بنود' : n + ' بندًا'),")
old="ls.filter((l) => !l.opt).length + L(' بند', ' items')";assert logic.count(old)==1;logic=logic.replace(old,"itemsText(ls.filter((l) => !l.opt).length)")
old="lines.filter((l) => !l.opt).length + L(' بند', ' items')";assert logic.count(old)==1;logic=logic.replace(old,"itemsText(lines.filter((l) => !l.opt).length)")
# المالك 2026-12-12: «يحتاج أيضًا؟» بعد علاج عصب لعدة أسنان = سؤال واحد للمجموعة، والخيار (إزالة تاج/إزالة وتد/تركيب وتد) يُطبَّق على كل أسنانها
a=logic.find('const mores = more.map((m) =>');b=logic.find('const asks',a);assert a>0 and b>a
logic=logic[:a]+"""const moreGroups = []; more.forEach((m) => { const g = moreGroups.find((x) => x.lineId === m.lineId); if (g) g.items.push(m); else moreGroups.push({ lineId: m.lineId, items: [m] }); });
    const mores = moreGroups.map((g) => { const teeth = g.items.map((m) => m.tooth), mid = teeth[Math.floor((teeth.length - 1) / 2)];
      return { up: teeth[0] < 30, left: leftOf(mid), text: (teeth.length > 1 ? L('الأسنان ', 'Teeth ') + teeth.join(L('، ', ', ')) : tw + teeth[0]) + L(' · يحتاج أيضًا؟', ' · also needs?'), done: () => set({ more: more.filter((x) => !g.items.includes(x)) }),
        chips: ADD.map((a) => { const has = (t) => lines.some((l) => l.proc === a && l.link === g.lineId && l.teeth.includes(t)), all = teeth.every(has);
          return { label: (all ? '✓ ' : '+ ') + tr(a) + (teeth.length > 1 ? ' ×' + teeth.length : ''), bg: all ? '#176344' : '#ffffff', fg: all ? '#ffffff' : '#173d30', bd: all ? '#176344' : '#9fb3a9',
            act: () => set({ lines: all ? lines.map((l) => (l.proc === a && l.link === g.lineId ? { ...l, teeth: l.teeth.filter((t) => !teeth.includes(t)) } : l)).filter((l) => l.teeth.length) : [...lines, { id: nid(), proc: a, teeth: teeth.filter((t) => !has(t)), ph: 1, link: g.lineId }] }) }; }) }; });
    """+logic[b:]
assert 'moreGroups' in logic
assert "L(' بند'" not in logic and 'Composite filling' not in logic
# مسمى «مساعدة الطبيب» بدل «الممرضة» في تبويب المسودة (كما في الملف المنشور)
old="tModePlan: L('الممرضة: إدخال الخطة', 'Nurse: enter plan')";assert logic.count(old)==1;logic=logic.replace(old,"tModePlan: L('مساعدة الطبيب: إدخال الخطة', 'Dental assistant: enter plan')")
# أكثر من إجراء لنفس السن في «مكتمل» (طلب د. يحيى 2026-12-23، عاجل): نافذة السن الذي له بند كانت تعرض بنوده فقط،
# والضغط على البند الجديد يحذفه — فلا يمكن إضافة «حشوة بعد علاج العصب» مع «إعادة علاج عصب». الآن تُعرض أزرار «+ إضافة»
# لبقية الإجراءات بجانب البنود، والبند الجديد يُعلَّم بـ ✕ ليتضح أن ضغطه يزيله.
old="""chips: planFor.length ? planFor.map((l) => { const v = st[l.id + ':' + selT]; return { label: (v === 'done' ? '✓ ' : v === 'today' ? '● ' : '') + tr(l.proc) + (v === 'done' ? L(' · منجز', ' · done') : ''),"""
assert logic.count(old)==1
logic=logic.replace(old,"""chips: planFor.length ? [...planFor.map((l) => { const v = st[l.id + ':' + selT]; return { label: (v === 'done' ? '✓ ' : v === 'today' ? '● ' : '') + tr(l.proc) + (v === 'done' ? L(' · منجز', ' · done') : v === 'today' && l.isNew ? ' ✕' : ''),""")
old=""", act: () => toggleToday(l, selT) }; })
        : catalog.slice(0, 4)"""
assert logic.count(old)==1
logic=logic.replace(old,""", act: () => toggleToday(l, selT) }; }), ...(() => { const endo = planFor.some((l) => l.proc === 'علاج عصب' || l.proc === 'إعادة علاج عصب'), names = [...(endo ? ['حشوة بعد علاج العصب', 'تركيب وتد'] : []), ...catalog.map((c) => c[0])].filter((name, i, a) => a.indexOf(name) === i && !SURG.includes(name) && fresh(name, [selT]).ok.length).slice(0, 4);
          return names.map((name) => ({ label: '+ ' + tr(name), bg: '#ffffff', fg: '#173d30', bd: '#9fb3a9', act: () => set({ sel: [], lines: [...lines, { id: nid(), proc: name, teeth: [selT], ph: (catalog0.find((c) => c[0] === name) || [0, 0, 1])[2] }] }) })); })()]
        : catalog.slice(0, 4)""")
old="L(' · في الخطة — ما المنجز اليوم؟', ' · in plan — done today?')"
assert logic.count(old)==1
logic=logic.replace(old,"L(' · حدد المنجز اليوم، أو أضف إجراء آخر لنفس السن', ' · mark done today, or add another procedure')")
# أكثر من سن بإجراء واحد في «مكتمل» (طلب د. يحيى 2026-12-29): تحديد عدة أسنان ثم إجراء واحد يُسجَّل لها كلها.
# بعد تعليم بند مخطط لسن واحد، الضغط على سن آخر يبدأ تحديدًا جديدًا (لا يتراكم التحديد دون قصد).
old="pick: () => set(dm ? { more: [], sel: on ? [] : [n] } : { more: [], sel: on ? sel.filter((x) => x !== n) : [...sel, n] })"
assert logic.count(old)==1
logic=logic.replace(old,"pick: () => set(dm ? { more: [], selAct: false, sel: on ? sel.filter((x) => x !== n) : s.selAct ? [n] : [...sel, n] } : { more: [], sel: on ? sel.filter((x) => x !== n) : [...sel, n] })")
old="this.setState({ sel, lines, sent: false, st: st2 }); };"
assert logic.count(old)==1
logic=logic.replace(old,"this.setState({ sel, lines, sent: false, st: st2, selAct: true }); };")
old="const donePop = !selT ? [] : [{"
assert logic.count(old)==1
logic=logic.replace(old,"""const selM = dm && sel.length > 1 ? [...sel].sort((a, b) => a - b) : [], lastM = selM.length ? sel[sel.length - 1] : 0;
    const donePopM = !selM.length ? [] : [{ up: lastM < 30, left: leftOf(lastM), text: selM.length + L(' أسنان: ', ' teeth: ') + selM.join(sep) + L(' · اختر إجراءً واحدًا فيُسجَّل لها كلها', ' · pick one procedure for all of them'), done: () => set({ sel: [] }),
      chips: [...lines.filter((l) => !l.opt && selM.some((t) => l.teeth.includes(t) && !st[l.id + ':' + t])).map((l) => l.proc), ...catalog.map((c) => c[0])].filter((name, i, a) => a.indexOf(name) === i && !SURG.includes(name)).slice(0, 5).map((name) => ({ label: '+ ' + tr(name), bg: '#ffffff', fg: '#173d30', bd: '#9fb3a9', act: () => { const st2 = { ...st }; lines.filter((l) => !l.opt && l.proc === name).forEach((l) => selM.forEach((t) => { if (l.teeth.includes(t) && !st2[l.id + ':' + t]) st2[l.id + ':' + t] = 'today'; }));
        const ok = fresh(name, selM).ok; set({ sel: [], st: st2, ...(ok.length ? { lines: [...lines, { id: nid(), proc: name, teeth: ok, ph: (catalog0.find((c) => c[0] === name) || [0, 0, 1])[2] }] } : {}) }); } })) }];
    const donePop = !selT ? donePopM : [{""")
# إجراءات ظاهرة أكثر في «مكتمل» (طلب د. يحيى 2026-12-29): 8 بدل 4 في الشائعة وفي نافذة السن، حتى يقل فتح «كل الإجراءات»
old="const procs = catalog.slice(0, 4).map(entry)";assert logic.count(old)==1
logic=logic.replace(old,"const procs = catalog.slice(0, dm ? 8 : 4).map(entry)")
old="fresh(name, [selT]).ok.length).slice(0, 4);";assert logic.count(old)==1
logic=logic.replace(old,"fresh(name, [selT]).ok.length).slice(0, 8);")
old=": catalog.slice(0, 4).map(([name, , ph]) => ({ label: '+ ' + tr(name)";assert logic.count(old)==1
logic=logic.replace(old,": catalog.slice(0, 8).map(([name, , ph]) => ({ label: '+ ' + tr(name)")
old="!SURG.includes(name)).slice(0, 5).map((name) => ({ label: '+ ' + tr(name)";assert logic.count(old)==1
logic=logic.replace(old,"!SURG.includes(name)).slice(0, 8).map((name) => ({ label: '+ ' + tr(name)")
pathlib.Path('ui-v2-quickplan-logic.js').write_text('/* مولَّد آليًا من مسودة «الخطة العلاجية السريعة» (QuickPlan.dc.html) بواسطة tools/build-ui-v2-templates.py — منطق المسودة كما هو، بلا بيانات العرض التجريبية. */\n(()=>{\n\'use strict\';\nclass DCLogic{constructor(){this.state={};this.props={}}setState(patch){this.state={...this.state,...(typeof patch===\'function\'?patch(this.state):patch)};if(this.onChange)this.onChange()}forceUpdate(){if(this.onChange)this.onChange()}}\n'+logic.strip()+'\nwindow.BestCareQuickPlan=Component;\n})();\n',encoding='utf8')
# ---- شاشة الدخول ----
css,h=parts('Login');styles.append(css)
h=must(h,'width: 900px; height: 640px; box-sizing: border-box; display: grid; grid-template-columns: 1fr 1fr;','width: min(900px, 100%); min-height: min(640px, 100vh); box-sizing: border-box; display: grid; grid-template-columns: 1fr 1fr; border-radius: 24px; overflow: hidden; box-shadow: 0 30px 80px rgba(0,0,0,.35);')
h=h.replace('<div dir="{{dir}}" style="width: min(900px','<div dir="{{dir}}" class="v2g-login" style="width: min(900px')
h=must(h,'./logo-white.png','./assets/v2/logo-white.png');h=must(h,'./logo-gold.png','./assets/v2/logo-gold.png')
i=h.find('<sc-for list="{{ fields }}"');j=h.find('</sc-for>',i)+len('</sc-for>');assert i>0
lab='display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 700; color: #55695f'
box='display: flex; align-items: center; min-height: 52px; padding: 0 16px; border: 1.5px solid #d5dfda; border-radius: 14px; background: #fbfdfc; color: #173d30; font-size: 15px; font-weight: 600'
h=h[:i]+f'<label style="{lab}">{{{{userLabel}}}}<span data-keep="username" style="{box}"></span></label><label style="{lab}">{{{{passLabel}}}}<span data-keep="password" style="{box}"></span></label><span role="alert" style="min-height: 20px; font-size: 13px; font-weight: 700; color: #b3261e">{{{{error}}}}</span>'+h[j:]
h=must(h,'box-shadow: 0 12px 24px rgba(23,99,68,.28)">{{cta}}</button>','box-shadow: 0 12px 24px rgba(23,99,68,.28)" onClick="{{ submit }}">{{cta}}</button>')
h=must(h,'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0; padding: 4px; border-radius: 14px; background: #eef2f0">\n<sc-for list="{{ modes }}"','<div class="v2-login-modes" style="display: grid; grid-template-columns: 1fr 1fr; gap: 0; padding: 4px; border-radius: 14px; background: #eef2f0">\n<sc-for list="{{ modes }}"')
out['login']=h
# ---- صفحة الممرضة ----
css,h=parts('Nurse');styles.append(css)
h=must(h,'width: 820px; height: 900px; box-sizing: border-box; padding: 20px;','max-width: 820px; min-height: 100vh; margin: 0 auto; box-sizing: border-box; padding: 20px;')
h=must(h,'٣) أدخلي الخطة · بيانات تجريبية</span>','٣) أدخلي الخطة{{stateLine}}</span>')
h=must(h,'<div style="display: grid; grid-template-columns: 58px minmax(0, 1fr) auto 200px;','<div class="v2g-nurse" style="display: grid; grid-template-columns: 58px minmax(0, 1fr) auto 200px;')
# صفحة الممرضة بلغتين (طلب د. يحيى 2026-12-11): النصوص الثابتة مفاتيح ترجمة، والاتجاه يتبع اللغة
h=must(h,'>الممرضة — الخطط السريعة<','>{{t.title}}<')
h=must(h,'١) اختاري الطبيب ← ٢) اختاري المريض ← ٣) أدخلي الخطة{{stateLine}}','{{t.steps}}{{stateLine}}')
h=must(h,'زر «ابدئي الخطة» يفتح شاشة الخطة السريعة. عند الاعتماد تُرسل مباشرة لشاشة التنسيق لإكمال إجراءات الاعتماد مع المريض. الممرضة لا ترى المبالغ.','{{t.foot}}')
assert h.startswith('<div dir="rtl"')
h='<div dir="{{dir}}"'+h[len('<div dir="rtl"'):]
out['nurse']=h
# ---- المستخدمون والصلاحيات ----
css,h=parts('Users');styles.append(css)
h=must(h,'width: 940px; height: 920px; box-sizing: border-box; padding: 20px;','box-sizing: border-box; padding: 4px;')
h=must(h,'للإدارة فقط · حسابات تجريبية · {{sumText}}','{{headLine}}')
h=must(h,'>المستخدمون والصلاحيات</h1>','>{{t.title}}</h1>')
i=h.find('<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">\n<sc-for list="{{ formFields }}"');j=h.find('</div>',h.find('</sc-for>',i))+6;assert i>0
h=h[:i]+'<div data-keep="form" class="v2-users-form"></div>'+h[j:]
h=must(h,'font-weight: 700">الدور:</span>','font-weight: 700">{{t.role}}</span>')
h=must(h,'margin-inline-start: auto">حفظ وإرسال رابط تعيين كلمة المرور</button>','margin-inline-start: auto">{{t.save}}</button>')
a=h.find('<button type="button" class="tb" onClick="{{ u.reset }}"');b=h.find('</button>',a)+9;assert a>0
h=h[:a]+h[b:]
k=h.rfind('<span style="margin-top: auto;');e=h.find('</span>',k);assert k>0
h=h[:h.find('>',k)+1]+'{{foot}}'+h[e:]
out['users']=h
# ---- المعمل ضمن مسار التنسيق ----
css,h=parts('Lab');styles.append(css)
h=must(h,'width: 1040px; height: 1080px; box-sizing: border-box; padding: 20px;','max-width: 1040px; margin: 0 auto; box-sizing: border-box; padding: 20px;')
h=must(h,'اليوم الخميس 10/12 · كل حالة مربوطة بسنّها في خطة المريض · بيانات تجريبية','{{subLine}}')
h=must(h,'<div style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px">','<div class="v2g-five" style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px">')
h=must(h,'<div style="display: grid; grid-template-columns: minmax(0, 1fr) 250px; gap: 14px; align-items: center; padding: 12px 14px;','<div class="v2g-lab" style="display: grid; grid-template-columns: minmax(0, 1fr) 250px; gap: 14px; align-items: center; padding: 12px 14px;')
h=must(h,'<div style="margin-top: auto; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">','<div class="v2g-four" style="margin-top: 14px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">')
out['lab']=h
# ---- «مكتمل — إثبات المنجز وأمر الدفع»: قالب الخطة السريعة نفسه في وضع الطبيب ----
css,h=parts('QuickPlan')
h=must(h,'width: 820px; height: 1820px; box-sizing: border-box; padding: 20px;','max-width: 820px; margin: 0 auto; box-sizing: border-box; padding: 20px;')
h=must(h,'background: #ffffff; color: #55695f; font-size: 14px; font-weight: 700">{{tText}}</button>','background: #ffffff; color: #55695f; font-size: 14px; font-weight: 700" onClick="{{ openText }}">{{tText}}</button>')
# خانة طلب المعمل السريع (تظهر عند اختيار تاج أو أي إجراء معملي) قبل زر الإرسال
h=must(h,'<div style="margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 8px">','<div id="v2DoneLab" data-keep="1"></div>\n<div style="margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 8px">')
# شاشة «مكتمل» خاصة بالمنجز وأمر الدفع: لا داعي لتبويبَي «الممرضة/الطبيب» فيها (المنجز الجديد يُضاف للخطة السريعة تلقائيًا)
h=must(h,'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0; border: 1.5px solid #173d30;','<div class="v2-done-modes" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0; border: 1.5px solid #173d30;')
# QA2 (2026-12-12): نافذة السن تتبع لغة الواجهة (dir وaria-label)، و✕ بارتفاع 44px، وصف الخطة بعمود واحد على الجوال (فئة v2-done-row)
h=must(h,'<div dir="rtl" style="position: absolute; left: {{mo.left}};','<div dir="{{popDir}}" style="position: absolute; left: {{mo.left}};',0)
h=must(h,'aria-label="إغلاق" style="width: 44px; height: 32px;','aria-label="{{closeAria}}" style="width: 44px; height: 44px;',0)
h=must(h,'<div style="display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 10px;','<div class="v2-done-row" style="display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 10px;')
# QA3 (قرار المالك 2026-12-12): رسمة الأسنان في «مكتمل» — فئة v2-done-jaw ليصبح كل فك صفين (8 لكل صف) على الجوال بنفس الترتيب السريري
jaw='<div dir="ltr" style="display: grid; grid-template-columns: 1.3fr 1.3fr 1.3fr 1fr 1fr 1fr .9fr .9fr .9fr .9fr 1fr 1fr 1fr 1.3fr 1.3fr 1.3fr; gap: 2px">'
assert h.count(jaw)==2
h=must(h,jaw,jaw.replace('<div dir="ltr" style=','<div dir="ltr" class="v2-done-jaw" style='),0)
assert 'dir="rtl" style="position: absolute' not in h and 'إغلاق' not in h
# ---- «تقدم الخطة العلاجية» (طلب المالك 2026-12-12): رسم الأسنان نفسه من «مكتمل» للعرض فقط ----
# جزء الفكّين من قالب done كما هو (الأشكال، الجذور، العصب، الوتد، التيجان، ألوان الإجراءات)، وبطاقة السن تعرض الإجراءات وحالتها بدل أزرار «اليوم».
end='{{tLower}}</span>\n</div>'
a=h.find('{{tUpper}}');a=h.rfind('<div style="display: flex; flex-direction: column; gap: 8px; padding: 14px;',0,a);b=h.find(end,a)+len(end);assert a>0 and b>a
g0=h.find('<svg aria-hidden="true" width="0" height="0"');g=h[g0:h.find('</svg>',g0)+6];assert 'goldG' in g
pg=h[a:b]
pg=must(pg,'<div style="display: flex; flex-direction: column; gap: 8px; padding: 14px; border: 1px solid #e3ebe7;','<div class="pp-chart-card" style="display: flex; flex-direction: column; gap: 8px; padding: 14px; border: 1px solid #e3ebe7;')
pg=must(pg,'<button type="button" class="tb" onClick="{{ mc.act }}" style="min-height: 44px; padding: 0 12px; border-radius: 999px; border: 1.5px solid {{mc.bd}}; background: {{mc.bg}}; color: {{mc.fg}}; font-size: 13px; font-weight: 700">{{mc.label}}</button>','<span class="pp-pop-chip" style="display: inline-flex; align-items: center; min-height: 32px; padding: 0 12px; border-radius: 999px; border: 1.5px solid {{mc.bd}}; background: {{mc.bg}}; color: {{mc.fg}}; font-size: 13px; font-weight: 700">{{mc.label}}</span>',0)
pg=must(pg,'<div class="askp" style="display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-radius: 14px; border: 2px solid #e2574c; background: #ffffff; box-shadow: 0 14px 30px rgba(23,61,48,.28); white-space: nowrap">','<div class="pp-pop" style="display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-radius: 14px; border: 2px solid {{mo.tone}}; background: #ffffff; box-shadow: 0 14px 30px rgba(23,61,48,.28)">',0)
pg=must(pg,'<span style="font-size: 13px; font-weight: 700; color: #8f2418">{{mo.text}}</span>','<span style="font-size: 13px; font-weight: 700; color: {{mo.fg}}">{{mo.text}}</span>',0)
pg=must(pg,'<div style="display: flex; gap: 6px">\n<sc-for list="{{ mo.chips }}"','<div style="display: flex; flex-wrap: wrap; gap: 6px">\n<sc-for list="{{ mo.chips }}"',0)
pg=pg.replace('class="v2-done-jaw"','class="v2-done-jaw pp-jaw"')
assert 'mc.act' not in pg and 'white-space: nowrap' not in pg
out['progress']='<div dir="{{dir}}" class="pp-chart">'+g+pg+'</div>'
# فتح أي تاريخ من شريط الأسبوع (طلب المالك 2026-12-12): زر تقويم بجانب «الموعد القادم»
# تخفيف الازدحام أعلى صفحة الطبيب (طلب د. يحيى 2026-12-22):
# 1) بطاقة «أيام العمل المتبقية» تُدمج في بطاقة الأسبوع كشارة؛ الصف العلوي عمودان بدل ثلاثة
m=out['main']
m=must(m,'<div class="v2g-hero" style="display: grid; grid-template-columns: minmax(0, 1fr) 400px 250px; gap: 14px; align-items: stretch">','<div class="v2g-hero" style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 14px; align-items: stretch">')
m=must(m,'<div style="display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 20px; border: 1px solid #e3ebe7; background: #ffffff; color: #173d30; box-shadow: 0 10px 26px rgba(23,61,48,.12)">\n<span style="position: relative; width: 84px; height: 84px;','<div class="v2g-ring" hidden style="display: none">\n<span style="position: relative; width: 84px; height: 84px;')
m=must(m,'<div style="display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 600; color: #55695f"><span>{{t.week}}</span>','<div class="v2g-weekhead" style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 13px; font-weight: 600; color: #55695f"><span style="display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap"><span>{{t.week}}</span><span class="v2g-ringchip" title="{{ringHint}}" style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: {{ringChipBg}}; color: {{ringChipFg}}; font-size: 12px; font-weight: 800"><b style="font-size: 15px; font-variant-numeric: tabular-nums">{{ringValue}}</b>{{t.workLeft}}</span></span>')
# 2) الصف العلوي في البطاقة الخضراء: سطر العيادة كاملًا، ثم الإحصائيات والساعة (بدل التكسر على الشاشات المتوسطة)
m=must(m,'<div style="display: flex; align-items: center; justify-content: space-between">\n<span style="font-size: 13px; font-weight: 600; color: #bfe6d2">{{clinicLine}}</span>','<div class="v2g-herotop" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px">\n<span class="v2g-clinicline" style="flex: 1 1 100%; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; color: #bfe6d2">{{clinicLine}}</span>')
# 3) «ملخص الفترة» مطوي افتراضيًا في سطر واحد، ويُفتح بالضغط
i=m.index('{{sumTitle}}');a=m.rfind('<div style="display: flex; flex-direction: column; gap: 12px; padding: 16px;',0,i)
assert a>0
m=m[:a]+'<div class="v2g-sum" '+m[a+5:]
m=must(m,'<div style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 16px; font-weight: 700">{{sumTitle}}</span><span style="font-size: 12px; color: #55695f">{{sumHint}}</span></div>','<button type="button" class="ib v2g-sumtoggle" onClick="{{ toggleSum }}" aria-expanded="{{ sumOpen }}" style="display: flex; flex: 1; min-width: 0; min-height: 44px; align-items: center; gap: 10px; padding: 0; border: 0; background: transparent; color: inherit; text-align: start; cursor: pointer"><span style="display: flex; flex-direction: column; gap: 2px; min-width: 0"><span style="font-size: 16px; font-weight: 700">{{sumTitle}}</span><span class="v2g-sumline" style="font-size: 12px; color: #55695f">{{sumLine}}</span></span><span aria-hidden="true" style="margin-inline-start: auto; display: inline-flex; align-items: center; gap: 4px; padding: 6px 12px; border-radius: 999px; background: #f1f5f3; color: #173d30; font-size: 12px; font-weight: 800; white-space: nowrap">{{sumToggleLabel}}</span></button>')
j=m.index('<sc-for list="{{ periods }}"');k=m.rfind('<div style=',0,j)
m=m[:k]+'<sc-if value="{{ sumOpen }}" hint-placeholder-val="{{ false }}">'+m[k:]
e=m.index('</div>',m.index('</sc-for>',j))+len('</div>')
m=m[:e]+'</sc-if>'+m[e:]
g=m.index('<div class="v2g-four"',e);ge=m.index('</sc-for>\n</div>',g)+len('</sc-for>\n</div>')
m=m[:g]+'<sc-if value="{{ sumOpen }}" hint-placeholder-val="{{ false }}">'+m[g:ge]+'</sc-if>'+m[ge:]
out['main']=m
out['main']=must(out['main'],'<span style="color: #125c3b">{{nextText}}</span></div>','<span style="display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end"><span style="color: #125c3b">{{nextText}}</span><button type="button" class="ib v2-pickdate" onClick="{{ pickDate }}" aria-label="{{t.pickDate}}" title="{{t.pickDate}}" style="display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 12px; border-radius: 999px; border: 1px solid #d5dfda; background: #ffffff; color: #173d30; font-size: 13px; font-weight: 700"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/></svg>{{t.pickDateShort}}</button></span></div>')
out['done']=h
out={k:v.replace("font-family: 'IBM Plex Sans Arabic', sans-serif","font-family: 'Best Care Arabic', 'IBM Plex Sans Arabic', Tahoma, sans-serif") for k,v in out.items()}
css='\n'.join(styles)
css=re.sub(r'body\{margin:0\}|button\{font-family:inherit;cursor:pointer\}','',css)
seen=set();rules=[]
for rule in re.findall(r'(@keyframes\s+[\w-]+\{(?:[^{}]*\{[^{}]*\})*\}|@media[^{]*\{(?:[^{}]*\{[^{}]*\})*\}|[^{}@]+\{[^{}]*\})',css):
    rule=rule.strip()
    if rule and rule not in seen:seen.add(rule);rules.append(rule)
# اتجاه الصفحة يتبع اللغة (طلب د. يحيى: «اللغة مهمة في حفظ جمال التنسيق»): dir فارغ يرث dir الصفحة (rtl للعربية، ltr للإنجليزية)
for key in ('main','reception','display','users','lab'):
    assert out[key].startswith('<div dir="rtl"'),key
    out[key]='<div dir="{{dir}}"'+out[key][len('<div dir="rtl"'):]
js='/* مولَّد آليًا من مسودات التصميم بواسطة tools/build-ui-v2-templates.py — لا يُعدَّل يدويًا. */\nwindow.BestCareTemplates=Object.freeze('+json.dumps({'css':'\n'.join(rules),**out},ensure_ascii=False)+');\n'
pathlib.Path('ui-v2-templates.js').write_text(js,encoding='utf8')
print('ok',{k:len(v) for k,v in out.items()},len(rules))
