import app from '../src/index.js';
const AI={async run(model,o){
 if(/whisper/.test(model)){const b=atob(o.audio);if(b.slice(0,4)!=='RIFF'||b.length<16000)throw new Error('bad audio');return{text:' Ayşe Örnek LED ekranında HDMI kablosunu değiştirdik. '}}
 const s=o.messages[0].content,u=o.messages[1].content;await new Promise(r=>setTimeout(r,400));const c=t=>({choices:[{message:{content:t}}]});
 if(/kurumsal doküman taslağı/.test(s))return c('**Bu bölüm** yedekleme işlerini düzenler ve [sorumlu birim] tarafından uygulanır.\n- Yedekler [yedekleme sıklığı] alınır.\n- Sonuçlar kaydedilir.');
 if(/ayrı iş kayıtlarına böl/.test(s))return c(/TEKPARCA/.test(u)?'üzgünüm':'İşte:\n```json\n[{"is":"Ayşe Örnek LED ekranında CAT kablolarına yeniden uç yaptık, HDMI kablosunu kablo kanalından çıkardık.","tur":"yapildi","tarih":""},{"is":"Ali Bey ile görüşüp kalite denetimi için filtreli maske siparişi geçtim.","tur":"yapildi","tarih":"2026-12-23"},{"is":"Klima servisini aramak","tur":"yapilacak","tarih":"2026-12-28"}]\n```');
 if(/tarih aralığını çıkar/.test(s))return c('{"baslangic":"2026-12-01","bitis":"2026-12-31"}');
 if(/ÖNEMLİ/.test(s))return c('ÖNEMLİ: 3, 5, 99\n\nBu dönemde ağırlıklı olarak LED ekran arızası ve kalite denetimi hazırlığıyla ilgilendim.\n\nKlima bakımı gecikti.');
 const k=JSON.parse(u.slice(u.lastIndexOf('Kayıt: ')+7));let t=k.baslik.replace('olamasına','olmamasına').replace('yeninden','yeniden').replace('çıakrdık','çıkardık').replace('kblosunu','kablosunu').replace('ayşe örnek led','Ayşe Örnek LED');
 if(/SAYI/.test(t))t=t.replace('5','6');
 return c('```json\n'+JSON.stringify({kategori:/maske|sipariş/i.test(t)?'Satın Alma':'Teknik Destek',baslik:t,aciklama:k.aciklama})+'\n```')}};
export default{fetch:(r,e)=>app.fetch(r,{...e,AI})};
