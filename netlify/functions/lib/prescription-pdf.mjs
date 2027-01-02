import PDFDocument from 'pdfkit';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const assetPath=(name,folder='fonts',required=true)=>{
  const base=dirname(fileURLToPath(import.meta.url));
  const candidates=[resolve(process.cwd(),'assets',folder,name),resolve(base,'../../../assets',folder,name),resolve(base,'assets',folder,name)];
  const found=candidates.find(existsSync);
  if(!found&&required)throw new Error('Bundled Arabic PDF font unavailable');
  return found||null;
};
const safe=value=>String(value??'').replace(/\s+/g,' ').trim();
const ink='#173f39',muted='#5d716d',green='#08745d',line='#c9ddd7',paper='#f7fbfa';
const labels={
  ar:{title:'الوصفة الطبية',patient:'اسم المريض',file:'رقم الملف',date:'تاريخ الإصدار',diagnosis:'التشخيص أو سبب الوصفة',medicines:'العلاجات الموصوفة',dose:'الجرعة',frequency:'التكرار',duration:'المدة',instructions:'تعليمات الاستخدام',notes:'ملاحظات',warning:'لا تُستخدم الأدوية إلا وفق تعليمات الطبيب المدوّنة في هذه الوصفة.',doctor:'الطبيب المعالج',sign:'التوقيع والختم',caution:'تنبيه',sender:'الجهة المرسلة: عيادات أفضل عناية'},
  en:{title:'MEDICAL PRESCRIPTION',patient:'Patient name',file:'File number',date:'Issued',diagnosis:'Diagnosis / reason',medicines:'Prescribed medications',dose:'Dose',frequency:'Frequency',duration:'Duration',instructions:'Instructions',notes:'Notes',warning:'Use medicines only as directed by the clinician in this prescription.',doctor:'Treating dentist',sign:'Signature and stamp',caution:'Caution',sender:'Sent by: Best Care Dental Clinics'}
};
/* ترتيب بصري لسطر عربي: الكلمات تُعكس، لكن المقاطع اللاتينية/الرقمية المتتالية (اسم الدواء والتركيز) تبقى بترتيب قراءتها */
const LTR_WORD=/^[A-Za-z0-9(][A-Za-z0-9.%/()+:,-]*$|^[/+-]$/;
export const visualRtl=row=>{const out=[];let run=[];const flush=()=>{if(run.length){out.push(...run.reverse());run=[]}};[...row].reverse().forEach(word=>{if(LTR_WORD.test(word))run.push(word);else{flush();out.push(word.replace(/[()]/g,ch=>ch==='('?')':'('))}});flush();return out};
const displayDate=(value,language)=>{try{return new Intl.DateTimeFormat(language==='en'?'en-GB':'en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Riyadh'}).format(new Date(value||Date.now()))}catch{return'—'}};

export function generatePrescriptionPdf(prescription,language='ar'){
  const lang=language==='en'?'en':'ar',t=labels[lang],rtl=lang==='ar';
  return new Promise((resolvePromise,reject)=>{
    const pdf=new PDFDocument({size:'A5',margin:26,bufferPages:true,info:{Title:t.title,Author:'Best Care Dental Clinics'}});
    const chunks=[];pdf.on('data',chunk=>chunks.push(chunk));pdf.on('error',reject);pdf.on('end',()=>resolvePromise(Buffer.concat(chunks)));
    pdf.registerFont('Body',assetPath('IBMPlexSansArabic-Regular.ttf')).registerFont('Bold',assetPath('IBMPlexSansArabic-Bold.ttf'));
    const contentX=26,contentW=368,pageBottom=560;let y=26;
    const rows=(value,width,size=9,bold=false)=>{
      pdf.font(bold?'Bold':'Body').fontSize(size);
      const words=safe(value).split(' ').filter(Boolean),result=[];let row=[];
      for(const word of words){const next=[...row,word];if(row.length&&pdf.widthOfString(next.join(' '))>width*.88){result.push(row);row=[word]}else row=next}
      if(row.length)result.push(row);return result.length?result:[[]];
    };
    const height=(value,width,size=9,bold=false)=>rows(value,width,size,bold).length*size*1.55;
    const write=(value,x,top,width,size=9,color=ink,bold=false)=>{
      const result=rows(value,width,size,bold),step=size*1.55;pdf.font(bold?'Bold':'Body').fontSize(size).fillColor(color);
      result.forEach((row,index)=>pdf.text(rtl?visualRtl(row).join('  '):row.join(' '),x,top+index*step,{width:width-10,align:rtl?'right':'left',lineBreak:false}));
      return top+result.length*step;
    };
    const box=(top,h,fill=paper,border=line)=>pdf.roundedRect(contentX,top,contentW,h,8).fillAndStroke(fill,border);
    const ensure=needed=>{if(y+needed>pageBottom){pdf.addPage();y=26}};
    /* نموذج صغير رسمي (A5) — طلب د. يحيى 2026-12-29: ترويسة، سطر بيانات المريض، Rx، كل علاج في سطرين، تنبيه بخط عريض، الطبيب والتوقيع والختم */
    const logo=assetPath('best-care-logo-header.png','',false);if(logo)pdf.image(logo,rtl?contentX:contentX+contentW-40,22,{fit:[40,38]});
    const headX=rtl?contentX+48:contentX,headW=contentW-48;
    write(lang==='ar'?'عيادات أفضل عناية الاستشارية للأسنان':'Best Care Dental Clinics',headX,24,headW,11,green,true);
    write(t.title,headX,42,headW,8.5,muted,true);
    pdf.moveTo(contentX,66).lineTo(contentX+contentW,66).strokeColor(green).lineWidth(1.2).stroke();
    y=74;
    const info=[[t.patient,safe(prescription?.patient?.name)||'—',.5],[t.file,safe(prescription?.patient?.file)||'—',.22],[t.date,displayDate(prescription?.issuedAt,lang),.28]];
    const gap=5,infoH=34,usable=contentW-gap*2;let cursor=rtl?contentX+contentW:contentX;
    info.forEach(([caption,value,share])=>{const w=usable*share,x=rtl?cursor-w:cursor;pdf.roundedRect(x,y,w,infoH,6).fillAndStroke(paper,line);write(caption,x+6,y+5,w-12,6.6,muted);write(value,x+6,y+16,w-12,8.6,ink,true);cursor=rtl?x-gap:x+w+gap});y+=infoH+7;
    const diagnosis=`${t.diagnosis}: ${safe(prescription?.diagnosis)||'—'}`;y=write(diagnosis,contentX,y,contentW,8.6,ink)+6;
    write('Rx',rtl?contentX+contentW-30:contentX,y,30,15,green,true);y+=24;
    const medicines=Array.isArray(prescription?.medicines)?prescription.medicines:[];
    medicines.forEach((medicine,index)=>{
      const name=`${index+1}. ${[safe(medicine.name),safe(medicine.strength)].filter(Boolean).join(' ')}`,details=[safe(medicine.dose),safe(medicine.frequency),safe(medicine.duration)].filter(Boolean).join(rtl?' · ':' | '),instructions=safe(medicine.instructions),caution=safe(medicine.caution);
      const blockH=height(name,contentW,9.6,true)+height(details,contentW-12,8.6)+(instructions?height(instructions,contentW-12,8):0)+(caution?height(`${t.caution}: ${caution}`,contentW-12,8,true):0)+9;
      ensure(blockH);
      y=write(name,contentX,y,contentW,9.6,ink,true);
      y=write(details,contentX,y,contentW-12,8.6,ink);
      if(instructions)y=write(instructions,contentX,y,contentW-12,8,muted);
      if(caution)y=write(`${t.caution}: ${caution}`,contentX,y,contentW-12,8,'#8a2f1c',true);
      y+=4;pdf.moveTo(contentX,y).lineTo(contentX+contentW,y).strokeColor(line).lineWidth(.6).stroke();y+=5;
    });
    if(safe(prescription?.notes)){const notes=`${t.notes}: ${safe(prescription.notes)}`;ensure(height(notes,contentW,8.2)+6);y=write(notes,contentX,y,contentW,8.2,ink)+6}
    {const raw=safe(prescription?.doctor),doctor=raw?(/^(?:د\.?|الدكتور|Dr\.?)\s*/i.test(raw)?raw:`${lang==='en'?'Dr.':'د.'} ${raw}`):'—',signH=50,half=(contentW-8)/2;ensure(signH+30);y+=4;
      const leftX=contentX,rightX=contentX+half+8,docX=rtl?rightX:leftX,signX=rtl?leftX:rightX;
      pdf.roundedRect(docX,y,half,signH,6).fillAndStroke(paper,line);write(t.doctor,docX+7,y+6,half-14,6.8,muted);write(doctor,docX+7,y+21,half-14,9.4,ink,true);
      pdf.roundedRect(signX,y,half,signH,6).dash(3,{space:3}).strokeColor('#9fbdb3').stroke().undash();write(t.sign,signX+7,y+6,half-14,6.8,muted);y+=signH+7}
    write(t.warning,contentX,y,contentW,7,muted);
    pdf.end();
  });
}
