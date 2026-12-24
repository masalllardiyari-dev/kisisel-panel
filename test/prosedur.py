# Prosedürler: listeden ekleme, kaydırarak silme, toplu seçim, taslak yazma ve dosyalama
from playwright.sync_api import sync_playwright
import os,sys,zipfile
U='http://localhost:8799/';H={'x-panel':'1'};O='/tmp/panel-test/'
LISTE=os.environ.get('LISTE')
T=open(LISTE).read() if LISTE else '\n'.join(f'{i}\t\tAB.{["PR","FR","TLM"][i%3]}.{i:03d}\törnek doküman {i} adı\tİdari\t{["Prosedür","Form","Talimat"][i%3]}\tSüresiz\t01.01.2021\t{"16.09.2022" if i%2 else ""}\t0{i%4}' for i in range(1,48))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    c=b.new_context(viewport={'width':375,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True,timezone_id='Europe/Istanbul',locale='tr-TR',accept_downloads=True)
    g=c.new_page(); g.set_default_timeout(7000); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and errs.append(m.text))
    n=[0]
    def shot(x,w=250): g.wait_for_timeout(w); n[0]+=1; g.screenshot(path=f'{O}p{n[0]:02d}_{x}.png')
    A=lambda: c.request.get(U+'api/all').json()
    def nav(h): g.evaluate(f"location.hash='#/{h}'"); g.wait_for_timeout(300)
    g.goto(U); g.wait_for_timeout(900)
    if g.locator('[name=p2]').count(): g.fill('[name=p2]','deneme-sifre-1'); g.fill('[name=name]','Deneme Kişi')
    g.fill('[name=p]','deneme-sifre-1'); g.tap('.auth .btn'); g.wait_for_selector('#page h1')
    nav('prosedurler'); shot('bos')
    g.tap('[data-act=implist]'); g.fill('dialog [name=text]',T); shot('liste'); g.tap('dialog .btn.p'); g.wait_for_selector('dialog h2:has-text("bulundu")'); print(g.inner_text('dialog h2'),'|',g.inner_text('dialog p')); g.tap('dialog form .btn.d'); g.wait_for_timeout(900)
    P=A()['procedures']; print('kayit',len(P)); shot('dokumanlar')
    g.tap('[data-act=implist]'); g.fill('dialog [name=text]',T); g.tap('dialog .btn.p'); g.wait_for_selector('dialog h2:has-text("bulundu")'); print('ikinci:',g.inner_text('dialog p')); g.tap('dialog form .btn.d'); g.wait_for_timeout(700); print('tekrar yok',len(A()['procedures'])==len(P))
    cdp=c.new_cdp_session(g)
    def swipe(sel,dx=-140,dy=0):
        r=g.locator(sel).first.bounding_box(); x,y=r['x']+r['width']*.7,r['y']+r['height']/2
        t=lambda k,X,Y: cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[] if k=='touchEnd' else [{'x':X,'y':Y}]})
        t('touchStart',x,y)
        for i in range(1,9): t('touchMove',x+dx*i/8,y+dy*i/8); g.wait_for_timeout(12)
        t('touchEnd',0,0); g.wait_for_timeout(260)
    S='[data-sw^=procedures]'
    ad=g.locator(S+' .ttl').first.inner_text(); swipe(S); shot('kaydir'); print('sil gorundu',g.locator('.swdel button').count(),'pencere acilmadi',not g.evaluate("document.querySelector('#dlg').open"))
    g.tap('.swdel button'); shot('silindi'); print('gizlendi',g.locator(S+' .ttl').first.inner_text()!=ad,'sunucuda',len(A()['procedures'])==len(P)); g.tap('#toast button'); g.wait_for_timeout(600); print('geri alindi',g.locator(S+' .ttl').first.inner_text()==ad)
    swipe(S); g.wait_for_timeout(200); g.tap('.swdel button'); g.wait_for_timeout(6900); print('sonra silindi',len(P)-len(A()['procedures']))
    swipe(S,-20); swipe(S,0,-200); print('kisa/dikey kaydirma silme acmadi',g.locator('.swdel').count()==0); g.evaluate('scrollTo(0,0)')
    g.tap('[data-act=selmode]'); g.wait_for_timeout(200); g.tap('.row .ttl >> nth=0'); g.tap('.row .ttl >> nth=2'); shot('secim'); g.tap('[data-act=seldel]'); g.tap('dialog form .btn.d'); g.wait_for_timeout(7000); print('toplu silindi',len(P)-1-len(A()['procedures']))
    kod=A()['procedures'][3]['code']; open(O+kod.replace('.','_')+' son.pdf','wb').write(b'%PDF-1.4 x'); open(O+'Yeni Belge.docx','wb').write(b'PK x')
    g.set_input_files('[data-bulk]',[O+kod.replace('.','_')+' son.pdf',O+'Yeni Belge.docx']); g.wait_for_timeout(1200); a=A(); print('yukleme:',g.inner_text('#toast'),[(f['name'],next(x['name'] for x in a['procedures'] if x['id']==f['owner_id'])) for f in a['files']][-2:])
    g.tap('[data-k=pt][data-v=d]'); shot('taslaklar'); g.tap('.head [data-act=draft]'); g.fill('dialog [name=name]','Yedekleme ve Geri Yükleme Prosedürü'); g.fill('dialog [name=heads]','1. Amaç\nKapsam\n- Uygulama'); g.fill('dialog [name=notes]','Yedekleri sistem ekibi alır.'); shot('yeni'); g.tap('dialog .btn.p'); g.wait_for_timeout(900); shot('yaziliyor',0); g.wait_for_timeout(2200); shot('yazildi')
    d=A()['drafts'][0]; print('taslak',d['name'],d['sections'][:150]); print('bosluk:',g.inner_text('#gaps'))
    g.fill('[data-dt="0"]','Bu prosedürün amacı yedeklemeyi tanımlamaktır.'); g.wait_for_timeout(1500); print(g.inner_text('#saved'),'amacı yedeklemeyi' in A()['drafts'][0]['sections'])
    g.fill('[data-dt="1"]','Hemen çıkış'); nav(''); g.wait_for_timeout(500); print('cikarken kayit','Hemen çıkış' in A()['drafts'][0]['sections']); nav('prosedurler/'+d['id'])
    g.fill('[data-addsec] input','Kayıtlar'); g.keyboard.press('Enter'); g.wait_for_timeout(300); print('bolum',g.locator('.sec').count())
    with g.expect_download() as x: g.tap('[data-act=dword]')
    x.value.save_as(O+'t.docx'); print(x.value.suggested_filename,zipfile.ZipFile(O+'t.docx').testzip())
    with g.expect_download() as x: g.tap('[data-act=dpdf]')
    x.value.save_as(O+'t.pdf'); print(x.value.suggested_filename)
    g.tap('[data-act=dfile]'); g.fill('dialog [name=code]','AB.PR.900'); shot('dosyala'); g.tap('dialog .btn.p'); g.wait_for_timeout(1500); a=A(); q=[x for x in a['procedures'] if x['code']=='AB.PR.900'][0]; print('dosyalandi',q['name'],q['rev'],[f['name'] for f in a['files'] if f['owner_id']==q['id']],a['drafts'][0]['status']); shot('sonra')
    nav('prosedurler'); g.tap('[data-k=pt][data-v=""]'); 
    for w in (320,375,1400):
        g.set_viewport_size({'width':w,'height':800})
        for h in ('prosedurler','prosedurler/'+d['id']):
            nav(h); t=g.evaluate("document.documentElement.scrollWidth-innerWidth"); shot(f'w{w}'); print(w,h[:12],'tasma',t)
    print('HATA',errs)
