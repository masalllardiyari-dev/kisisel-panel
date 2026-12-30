import app from '../src/index.js';
const AI={async toMarkdown(f){const t=await f.blob.text();if(/TARANMIS/.test(t))return{name:f.name,format:'markdown',tokens:0,data:'# x.pdf\n## Metadata\n- PDFFormatVersion=1.4\n\n## Contents\n### Page 1\n'};return /BOZUK/.test(t)?{name:f.name,format:'error',error:'x'}:{name:f.name,format:'markdown',tokens:9,data:'İMHA METNİ '+t+' '.repeat(5)+'Diskler imha edilmeden önce envantere işlenir ve tutanak imzalanır.'}},async run(model,o){
 if(/whisper/.test(model)){const b=atob(o.audio);if(b.slice(0,4)!=='RIFF'||b.length<16000)throw new Error('bad audio');return{text:' Ayşe Örnek LED ekranında HDMI kablosunu değiştirdik. '}}
 if(Array.isArray(o.messages[0].content)){const g=o.messages[0].content[1].image_url.url;globalThis.gorsel=g.length;return{choices:[{message:{content:/^data:image\/jpeg;base64,/.test(g)?'SERİ NO: ZX-4471\nGörsel: Bir cihaz etiketi.':''}}]}}
 const s=o.messages[0].content,u=o.messages[1].content;await new Promise(r=>setTimeout(r,400));const c=t=>({choices:[{message:{content:t}}]});
 if(/arama yapılacak/.test(s))return c('[{"kelime":"disk"},{"kelime":"imha"},{"kelime":"tutana"}]');
 if(/kayıt ve dosya bölümlerine/.test(s)){const k=u.split('\n').findIndex(x=>/^\[\d+\].*tutanak\.docx/.test(x));const n=k<0?1:u.split('\n')[k].match(/\d+/)[0];return c('KAYNAK: '+n+', 88\n\nTutanağı Ayşe Örnek imzaladı.')}
 if(/sırayla izlenecek adımlara çevir/.test(s))return c('[{"adim":"Yönetim paneline gir"},{"adim":"Kullanıcılar bölümünü aç"},{"adim":"E-posta adresini ekleyip lisansı ata"}]');
 if(/kanıtları denetleyen/.test(s)){globalThis.sonMetin=u;return c('[{"gereklilik":"İmha öncesi envanter kaydı '+(/İMHA METNİ/.test(u)?'(metinden)':'(addan)')+'","durum":"var","kanit":[1],"yapilacak":""},{"gereklilik":"İki kişi imzalı imha tutanağı","durum":"var","kanit":[9],"yapilacak":"İmha tutanağını imzalatıp yüklemek"},{"gereklilik":"Yıllık gözden geçirme","durum":"kismi","kanit":[1],"yapilacak":"Yıllık gözden geçirmeyi yapıp kaydetmek"}]')}
 if(/sorumlu olduğu başlıkları/.test(s))return c('```json\n[{"baslik":"Yedekleme","dokumanlar":[2,3,999],"eksik":"Geri yükleme testi kanıtı yok.","yapilacak":["Geri yükleme testi yapıp çıktısını yüklemek"],"oncelik":"normal"},{"baslik":"Disk imha","dokumanlar":[1],"eksik":"İmzalı tutanak yok.","yapilacak":["Tutanağı yüklemek","Yıllık gözden geçirmeyi yapıp kaydetmek"],"oncelik":"yuksek"}]\n```');
 if(/kurumsal doküman taslağı/.test(s))return c('**Bu bölüm** yedekleme işlerini düzenler ve [sorumlu birim] tarafından uygulanır.\n- Yedekler [yedekleme sıklığı] alınır.\n- Sonuçlar kaydedilir.');
 if(/ayrı iş kayıtlarına böl/.test(s))return c(/TEKPARCA/.test(u)?'üzgünüm':'İşte:\n```json\n[{"is":"Ayşe Örnek LED ekranında CAT kablolarına yeniden uç yaptık, HDMI kablosunu kablo kanalından çıkardık.","tur":"yapildi","tarih":""},{"is":"Ali Bey ile görüşüp kalite denetimi için filtreli maske siparişi geçtim.","tur":"yapildi","tarih":"2026-12-23"},{"is":"Klima servisini aramak","tur":"yapilacak","tarih":"2030-12-28","saat":"10:15"}]\n```');
 if(/tarih aralığını çıkar/.test(s))return c('{"baslangic":"2026-12-01","bitis":"2026-12-31"}');
 if(/ÖNEMLİ/.test(s))return c('ÖNEMLİ: 3, 5, 99\n\nBu dönemde ağırlıklı olarak LED ekran arızası ve kalite denetimi hazırlığıyla ilgilendim.\n\nKlima bakımı gecikti.');
 const k=JSON.parse(u.slice(u.lastIndexOf('Kayıt: ')+7));let t=k.baslik.replace('olamasına','olmamasına').replace('yeninden','yeniden').replace('çıakrdık','çıkardık').replace('kblosunu','kablosunu').replace('ayşe örnek led','Ayşe Örnek LED');
 if(/SAYI/.test(t))t=t.replace('5','6');
 return c('```json\n'+JSON.stringify({kategori:/maske|sipariş/i.test(t)?'Satın Alma':'Teknik Destek',baslik:t,aciklama:k.aciklama})+'\n```')}};
const gercek=globalThis.fetch;const giden=[];
globalThis.fetch=async(u,o)=>{const h=new URL(typeof u==='string'?u:u.url).hostname;if(!/push\.apple\.com|fcm\.google/.test(h))return gercek(u,o);giden.push({url:String(u),auth:o.headers.authorization,govde:btoa(String.fromCharCode(...o.body))});return new Response('',{status:/bitmis/.test(String(u))?410:201})};
export default{async fetch(r,e){const u=new URL(r.url);
 if(u.pathname==='/api/_giden')return Response.json(giden.splice(0));
 if(u.pathname==='/api/_saat'){const l=[];const c=console.log;console.log=(...a)=>l.push(a.join(' '));try{await app.scheduled({scheduledTime:Date.parse(u.searchParams.get('t')),debug:1},{...e,AI})}finally{console.log=c}return new Response(l.join('\n'))}
 return app.fetch(r,{...e,AI})}};
