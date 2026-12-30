# Gelişmiş arama: kayıtlar, dosya içi, fotoğraf, süzme, yapay zekâ yanıtı, kapatınca silme
from playwright.sync_api import sync_playwright
U='http://localhost:8799/';H={'x-panel':'1'};O='/tmp/panel-test/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    c=b.new_context(viewport={'width':375,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True,timezone_id='Europe/Istanbul',locale='tr-TR')
    g=c.new_page(); g.set_default_timeout(7000); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and errs.append(m.text))
    n=[0]
    def shot(x,full=False): g.wait_for_timeout(250); n[0]+=1; g.screenshot(path=f'{O}s{n[0]:02d}_{x}.png',full_page=full)
    A=lambda: c.request.get(U+'api/all').json()
    def post(t,d): r=c.request.post(U+'api/t/'+t,headers=H,data=d); assert r.ok,r.text(); return r.json()['id']
    def up(o,i,name,data,mime): r=c.request.post(U+f'api/files?owner={o}&id={i}',headers={**H,'content-type':mime,'x-file-name':name},data=data); assert r.ok,r.text(); return r.json()['id']
    def nav(h): g.evaluate(f"location.hash='#/{h}'"); g.wait_for_timeout(300)
    def ara(q): g.fill('[data-f=aq]',q); g.wait_for_timeout(900); return [x.replace('\n',' ')[:90] for x in g.locator('#list .row').all_inner_texts()]
    g.goto(U); g.wait_for_timeout(900); g.fill('[name=p]','deneme-sifre-1'); g.fill('[name=p2]','deneme-sifre-1'); g.tap('.auth .btn'); g.wait_for_selector('#page h1')
    post('tasks',{'title':'Disk imha tutanağını hazırla','status':'yapilacak','due':'2027-01-10','priority':'normal'}); post('tasks',{'title':'Yazıcı bakımı','description':'İmzalı servis formu alındı','status':'bitti','done_at':'2026-12-20T09:00:00Z','priority':'normal'})
    d=post('procedures',{'name':'Disk İmha Prosedürü','code':'AB.PR.001','kind':'Prosedür'}); e=post('evidence',{'procedure_id':d,'title':'2026 imha','date':'2026-12-01'}); fr=post('firms',{'name':'Örnek Bilişim','contact':'Ali Örnek'}); fd=post('firm_docs',{'firm_id':fr,'title':'Bakım sözleşmesi','kind':'Sözleşme','date':'2026-01-01'})
    post('programs',{'name':'MATLAB','account':'lisans@ornek.example.com','flows':'[{"h":"Kurulum","s":["Anahtarı sunucuya gir"]}]'}); k=post('folders',{'name':'Yazıcı alımı','stage':'topla'}); post('offers',{'folder_id':k,'company':'Örnek Bilişim','amount':12500.5,'currency':'TRY'})
    up('evidence',e,'tutanak.docx','PK Ayse Ornek imzaladi','application/vnd.openxmlformats-officedocument.wordprocessingml.document'); up('firm_docs',fd,'notlar.txt','Garanti süresi yirmi dört aydır. Arıza kaydı ŞUBE müdürlüğüne yapılır.','text/plain'); up('firm_docs',fd,'bozuk.pdf','BOZUK','application/pdf'); up('firm_docs',fd,'arsiv.zip','PK','application/zip'); up('evidence',e,'etiket.png',open('public/icons/512.png','rb').read(),'image/png')
    from PIL import Image,ImageDraw
    im=Image.new('RGB',(900,1200),'white'); ImageDraw.Draw(im).text((100,100),'IMZALI TUTANAK',fill='black'); im.save(O+'taranmis.pdf'); open(O+'taranmis.pdf','ab').write(b'%TARANMIS')
    open(O+'servis formu.docx','wb').write(b'PK servis')
    # iş eklerken dosya: seç, birini çıkar, ekle
    nav('yapilanlar'); g.set_input_files('[data-qf]',[O+'taranmis.pdf',O+'servis formu.docx']); g.set_input_files('[data-qf]',O+'servis formu.docx'); g.wait_for_timeout(200); print('secilen',g.locator('#qf .file').count()); shot('secili'); g.tap('#qf button >> nth=2'); print('cikinca',g.locator('#qf .file').count())
    g.fill('.quick .line','LED ekran arızası giderildi'); g.locator('.quick .line').press('Enter'); g.wait_for_timeout(2500); a=A(); t=[x for x in a['tasks'] if 'LED' in x['title']][0]; print('ise eklenen',[f['name'] for f in a['files'] if f['owner_id']==t['id']],'kutu bos',g.locator('#qf .file').count()==0); shot('eklendi')
    nav('yapilacaklar'); g.tap('.ttl >> nth=0'); g.set_input_files('dialog [name=files]',O+'servis formu.docx'); shot('duzenle'); g.tap('dialog .btn.p'); g.wait_for_timeout(1500); a=A(); print('duzenlerken eklenen',len([f for f in a['files'] if f['owner']=='tasks']))
    g.tap('.ttl >> nth=0'); g.wait_for_timeout(200); print('pencerede dosya',g.locator('dialog .file').count()); g.tap('dialog [data-close]')
    nav(''); shot('ana'); g.tap('.findb'); g.wait_for_timeout(4500); print('durum:',g.inner_text('#scanst'),sorted(x['status'] for x in A()['scan']['list'])); shot('bos')
    print('taranmis pdf ici:',ara('zx-4471')); print('tutanak:',ara('tutanak')); print('IMHA:',len(ara('IMHA'))); print('kod:',ara('ab.pr.001')); print('hesap:',len(ara('lisans@ornek'))); print('tutar:',ara('12.500')); print('is dosyasi:',ara('servis formu'))
    print('garanti:',ara('garanti süre')); print('sube:',ara('şube müdürlüğü')); print('fotograf:',ara('zx-4471')); print('docx ici:',ara('envanter')); shot('dosyaici')
    ara('örnek'); print('gruplar',g.inner_text('.bar .seg').replace('\n',' ')); g.tap('[data-k=ag][data-v=firma]'); g.wait_for_timeout(200); print('firma suzgeci',g.locator('#list .row').count()); shot('suz'); g.tap('[data-k=ag][data-v=""]')
    ara('imha'); a=g.locator('#list .row').count(); g.tap('.filt summary'); g.fill('[data-f=af]','2027-01-01'); g.wait_for_timeout(300); print('tarih suzgeci',a,'->',g.locator('#list .row').count()); g.fill('[data-f=af]',''); g.wait_for_timeout(200)
    print('html guvenli:',ara('<b>x</b>'))
    g.fill('[data-f=aq]','disk imha tutanağını kim imzaladı?'); g.tap('[data-find] .btn.p'); g.wait_for_timeout(1800); print('yanit:',g.inner_text('.ans').replace('\n',' ')[:260]); shot('yanit',True)
    ara('yazıcı'); g.tap('#list button.ttl >> nth=0'); g.wait_for_timeout(300); print('is acildi',g.evaluate("document.querySelector('#dlg').open")); g.tap('dialog [data-close]')
    for w in (320,375,1400):
        g.set_viewport_size({'width':w,'height':800}); nav('arama'); print(w,'tasma',g.evaluate("document.documentElement.scrollWidth-innerWidth"))
    shot('genis'); g.set_viewport_size({'width':375,'height':740})
    f=[x for x in A()['files'] if x['name']=='notlar.txt'][0]['id']; c.request.delete(U+'api/files/'+f,headers=H); print('dosya silinince yazisi da',any(x['file_id']==f for x in A()['scan']['list']))
    g.reload(); g.wait_for_timeout(900); g.tap('[data-act=scantog]'); g.tap('dialog form .btn.d'); g.wait_for_timeout(700); print('kapatinca',A()['scan'])
    print('HATA',errs)
