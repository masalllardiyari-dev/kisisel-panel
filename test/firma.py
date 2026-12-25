# Programlar (iş akışları, şifre uyarısı) ve firma dosyaları
from playwright.sync_api import sync_playwright
import datetime
U='http://localhost:8799/';H={'x-panel':'1'};O='/tmp/panel-test/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    c=b.new_context(viewport={'width':375,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True,timezone_id='Europe/Istanbul',locale='tr-TR',permissions=['clipboard-read','clipboard-write'])
    g=c.new_page(); g.set_default_timeout(7000); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and errs.append(m.text))
    n=[0]
    def shot(x,full=False): g.wait_for_timeout(250); n[0]+=1; g.screenshot(path=f'{O}f{n[0]:02d}_{x}.png',full_page=full)
    A=lambda: c.request.get(U+'api/all').json()
    def nav(h): g.evaluate(f"location.hash='#/{h}'"); g.wait_for_timeout(300)
    def ok(): g.tap('dialog .btn.p'); g.wait_for_timeout(900)
    g.goto(U); g.wait_for_timeout(900); g.fill('[name=p]','deneme-sifre-1'); g.fill('[name=p2]','deneme-sifre-1'); g.tap('.auth .btn'); g.wait_for_selector('#page h1')
    son=(datetime.date.today()+datetime.timedelta(days=20)).isoformat()
    nav('programlar'); shot('bos'); g.tap('[data-act=prog3]'); g.wait_for_timeout(1200); print('program',[x['name'] for x in A()['programs']]); shot('uc')
    g.tap('.fold a:has-text("MATLAB")'); g.wait_for_timeout(300); g.tap('[data-act=prog]'); g.fill('dialog [name=url]','https://ornek.example.com/lisans/'); g.fill('dialog [name=account]','lisans@ornek.example.com'); g.fill('dialog [name=note]','şifre: abc123'); ok(); print('sifre uyarisi:',g.inner_text('dialog .err')); g.fill('dialog [name=note]',''); g.fill('dialog [name=secret_place]','Parola kasası'); g.fill('dialog [name=expires]',son); ok()
    g.tap('[data-act=copy]'); g.wait_for_timeout(200); print('kopya',g.evaluate('navigator.clipboard.readText()'))
    g.tap('[data-h="Kullanıcı ekleme"]'); g.fill('dialog [name=s]','panele giriyoruz sonra kullanıcılardan ekliyoruz lisans veriyoruz'); g.tap('[data-steps]'); g.wait_for_timeout(900); shot('akis'); ok(); print('adim',g.locator('.steps li').count())
    g.tap('[data-h="Kurulum"]'); g.fill('dialog [name=s]','1. Dosyayı indir\n2) Kur\n- https://ornek.example.com/a adresini aç'); ok(); g.tap('[data-act=flowup][data-i="1"]'); g.wait_for_timeout(600); print('akislar',A()['programs'][0]['flows']); shot('program',True)
    nav('firmalar'); g.tap('.head [data-act=firm]'); g.fill('dialog [name=name]','Örnek Bilişim'); g.fill('dialog [name=contact]','Ali Örnek'); g.fill('dialog [name=phone]','0216 000 00 00'); g.fill('dialog [name=email]','ali@ornek.example.com'); ok(); g.wait_for_timeout(300)
    for f in ('Bakim_sozlesmesi 2026.pdf','Servis formu.docx'): open(O+f,'wb').write(b'%PDF x')
    g.tap('[data-act=fdoc]'); g.set_input_files('dialog [name=files]',[O+'Bakim_sozlesmesi 2026.pdf',O+'Servis formu.docx']); g.fill('dialog [name=valid_until]',son); shot('belge'); ok(); g.wait_for_timeout(600)
    g.tap('.head [data-act=fdoc]'); g.fill('dialog [name=title]','Aralık faturası'); g.locator('dialog [name=kind]').select_option('Fatura'); g.fill('dialog [name=valid_until]',''); ok()
    a=A(); fid=a['firms'][0]['id']; print('belge',[(d['title'],d['kind']) for d in a['firm_docs']],[f['name'] for f in a['files']])
    k=c.request.post(U+'api/t/folders',headers=H,data={'name':'Yazıcı alımı','stage':'topla'}).json()['id']; c.request.post(U+'api/t/offers',headers=H,data={'folder_id':k,'company':'örnek bilişim ltd. şti.','amount':1000,'currency':'TRY'}); g.reload(); g.wait_for_timeout(900); shot('firma',True); print('eslesen teklif',g.locator('h2:has-text("Teklif ve siparişler")').count())
    nav('firmalar'); shot('firmalar'); nav(''); shot('ana',True); print('bitis',g.locator('section:has(h2:text("Yaklaşan bitişler")) .row').count())
    pid=[x for x in a['programs'] if x['name']=='MATLAB'][0]['id']
    for w in (320,375,1400):
        g.set_viewport_size({'width':w,'height':800})
        for h in ('programlar','programlar/'+pid,'firmalar','firmalar/'+fid): nav(h); print(w,h[:12],'tasma',g.evaluate("document.documentElement.scrollWidth-innerWidth")); w==1400 and shot('genis')
    c.request.delete(U+'api/t/firms/'+fid,headers=H); a=A(); print('firma silinince',len(a['firm_docs']),len(a['files']))
    print('HATA',errs)
