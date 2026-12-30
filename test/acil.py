# Acil / Normal: ekleme, yazıdan anlama, sıralama, süzme, bayrak, sesle, bildirim
from playwright.sync_api import sync_playwright
U='http://localhost:8799/';H={'x-panel':'1'};O='/tmp/panel-test/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    c=b.new_context(viewport={'width':375,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True,timezone_id='Europe/Istanbul',locale='tr-TR',permissions=['microphone'])
    g=c.new_page(); g.set_default_timeout(7000); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and errs.append(m.text))
    A=lambda: c.request.get(U+'api/all').json()['tasks']
    def nav(h): g.evaluate(f"location.hash='#/{h}'"); g.wait_for_timeout(300)
    def ekle(t): g.fill('.quick .line',t); g.locator('.quick .line').press('Enter'); g.wait_for_timeout(500); x=g.inner_text('#toast'); g.wait_for_timeout(700); return x
    L=lambda: [x.split('\n')[0] for x in g.locator('.row.one').all_inner_texts()]
    g.goto(U); g.wait_for_timeout(900); g.fill('[name=p]','deneme-sifre-1'); g.fill('[name=p2]','deneme-sifre-1'); g.tap('.auth .btn'); g.wait_for_selector('#page h1')
    nav('yapilacaklar'); print(ekle('Toner sipariş et')); g.tap('.qp [data-v=yuksek]'); g.screenshot(path=O+'c1.png'); print(ekle('Sunucu diski doldu')); print('secim sifirlandi',g.get_attribute('.qp [data-v=normal]','aria-pressed')); print(ekle('acil switch değişecek')); print(ekle('acil durum planını güncelle'))
    print([(x['title'],x['priority']) for x in A()]); print('sira',L()); g.wait_for_timeout(2500); g.screenshot(path=O+'c2.png')
    g.tap('[data-k=ts][data-v=acil]'); g.wait_for_timeout(200); print('acil suzgec',L(),g.inner_text('[data-k=ts][data-v=acil]')); g.tap('[data-k=ts][data-v=normal]'); g.wait_for_timeout(200); print('normal suzgec',L()); g.tap('.flag >> nth=0'); g.wait_for_timeout(700); print('bayrak:',g.inner_text('#toast'),sum(x['priority']=='yuksek' for x in A())); g.tap('[data-k=ts][data-v=""]')
    g.tap('.quick .mic'); g.wait_for_timeout(1500); g.tap('.quick .mic'); g.wait_for_selector('.rv'); g.tap('.rv >> nth=2 >> [name=a]'); g.wait_for_timeout(200); g.locator('.rv >> nth=2').scroll_into_view_if_needed(); g.screenshot(path=O+'c3.png'); g.tap('dialog .btn.p'); g.wait_for_timeout(2500); print('sesle',[(x['title'][:25],x['status'],x['priority']) for x in A()[-3:]])
    c.request.post(U+'api/push/sub',headers=H,data={'endpoint':'https://web.push.apple.com/x','p256dh':'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4','auth':'BTBZMqHH6r4Tts7J_aSIgg'}); print(c.request.get(U+'api/_saat?t=2027-01-07T13:00:00Z').text())
    for w in (320,375,1400): g.set_viewport_size({'width':w,'height':740}); nav('yapilacaklar'); print(w,'tasma',g.evaluate("document.documentElement.scrollWidth-innerWidth"))
    print('HATA',errs)
