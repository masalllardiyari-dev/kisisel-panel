from playwright.sync_api import sync_playwright
import datetime
U='http://localhost:8799/';H={'x-panel':'1'}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    c=b.new_context(viewport={'width':375,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True,timezone_id='Europe/Istanbul',locale='tr-TR',accept_downloads=True,permissions=['microphone'])
    g=c.new_page(); g.set_default_timeout(6000); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and errs.append(m.text))
    n=[0]
    def shot(x): n[0]+=1; g.screenshot(path=f'/tmp/panel-test/k{n[0]:02d}_{x}.png')
    def post(t,d): r=c.request.post(U+'api/t/'+t,headers=H,data=d); assert r.ok,r.text(); return r.json()['id']
    g.goto(U); g.wait_for_timeout(900); shot('kur')
    g.fill('[name=name]','Deneme Kişi');g.fill('[name=p]','deneme-sifre-1');g.fill('[name=p2]','deneme-sifre-1');g.tap('.auth .btn'); g.wait_for_selector('#page h1')
    for i in range(26):
        d=datetime.datetime(2026,12,24,8)-datetime.timedelta(hours=11*i); post('tasks',{'title':['Yazıcı bağlantısı kontrol edildi','3. kattaki toplantı odasının projeksiyon cihazı arızası giderildi ve kablosu değiştirildi'][i%2],'status':'bitti','done_at':d.strftime('%Y-%m-%dT%H:00:00.000Z'),'category_id':'is-genel','priority':'normal','description':'Birim sorumlusuna bilgi verildi.' if i%5==0 else ''})
    post('tasks',{'title':'Klima bakımı için servis firmasından tekrar randevu al','due':'2026-12-15','status':'yapilacak','priority':'yuksek'})
    post('categories',{'type':'orders','name':'Donanım'}); post('categories',{'type':'procedures','name':'Güvenlik'}); post('categories',{'type':'folders','name':'Ağ'}); post('categories',{'type':'tasks','name':'Teknik Destek'})
    lid=post('cl_lists',{'name':'Haftalık Sistem Kontrolü','period':'haftalik'}); [post('cl_items',{'list_id':lid,'text':x,'sort':i}) for i,x in enumerate(['Yedekler başarılı mı','Sunucu disk doluluk oranları kontrol edildi mi ve eşik üstü olanlar bildirildi mi','Antivirüs güncel mi'])]
    post('orders',{'product':'kalite denetimi için filtreli yarım yüz maskesi ve yedek filtre seti','supplier':'İstanbul Laboratuvar Ltd. Şti.','amount':1284500.5,'currency':'TRY','order_date':'2026-12-23','status':'siparis','quantity':'25 kutu','reason':'Denetimde istenen koruyucu ekipman'})
    post('procedures',{'name':'Bilgi Güvenliği Olay Yönetimi ve Müdahale Prosedürü','code':'BT-PR-004','period_months':3})
    f=post('folders',{'name':'LED ekran bakım ve kablolama işi','stage':'topla','purpose':'Arıza giderme'})
    for x in ['Uzun İsimli Görüntü Sistemleri Sanayi ve Ticaret A.Ş.','ABC Bilişim']: post('offers',{'folder_id':f,'company':x,'amount':98500,'currency':'TRY','vat':'haric','offer_date':'2026-12-20','valid_until':'2026-12-21'})
    g.reload(); g.wait_for_selector('#page h1'); g.wait_for_timeout(300)
    AUD="""()=>{const o=[];const W=innerWidth;if(document.documentElement.scrollWidth>W)o.push('SAYFA TASIYOR '+document.documentElement.scrollWidth);
      document.querySelectorAll('#page *, .bottom *, .top *, dialog[open] *').forEach(e=>{if(e.closest('.seg')||e.closest('svg'))return;const r=e.getBoundingClientRect();if(!r.width)return;if(r.right>W+1||r.left<-1)o.push('disari '+e.tagName+'.'+e.className);
        if(e.matches('button,.btn,select,input:not([type=file]),.addf,.bottom a,.file a,label.ib')&&r.height<36&&!e.matches('.ck'))o.push('kucuk '+Math.round(r.width)+'x'+Math.round(r.height)+' '+(e.className||e.tagName)+' '+(e.textContent||'').trim().slice(0,18));
        if(e.matches('td,.btn,.tag,h1,h2,b,.pn span')&&e.scrollWidth>e.clientWidth+2&&e.clientWidth)o.push('ic tasma '+e.className+' '+e.textContent.trim().slice(0,24))});return [...new Set(o)].slice(0,9)}"""
    def aud(x):
        r=g.evaluate(AUD)
        if r: print(x,r)
    def nav(h): g.evaluate(f"location.hash='#/{h}'"); g.wait_for_timeout(250)
    P=['','yapilanlar','yapilacaklar','checklist','rapor','prosedurler','siparisler','teklifler','teklifler/'+f,'ayarlar/checklist','ayarlar/kategoriler','ayarlar/ai','ayarlar/genel']
    for w in (320,375,430):
        g.set_viewport_size({'width':w,'height':740})
        for h in P:
            nav(h); aud(f'{w} {h}')
            if w==375: shot(h.split('/')[-1][:12] or 'ana')
    g.set_viewport_size({'width':375,'height':740})
    nav('yapilanlar')
    g.tap('.quick .mic'); g.wait_for_timeout(2300); shot('kayit'); g.tap('.quick .mic'); g.wait_for_selector('.rv'); g.wait_for_timeout(300); shot('ayristir'); aud('ayristir'); print('baslik',g.inner_text('dialog h2'),'|',g.inner_text('dialog .btn.p'))
    N=lambda: c.request.get(U+'api/all').json()['tasks']
    n0=len(N()); g.fill('.rv >> nth=0 >> textarea','LED ekran kablosu yenilendi'); g.tap('dialog .btn.p'); g.wait_for_function if 0 else g.wait_for_timeout(3000)
    T=N(); print('eklenen',len(T)-n0,[(x['title'][:40],x['status'],(x['done_at'] or '')[:10],x['due'],x['remind_at'],bool(x['category_id'])) for x in T[n0:]]); shot('eklendi')
    # cikar + iptal + bos
    g.tap('.quick .mic'); g.wait_for_timeout(1500); g.tap('.quick .mic'); g.wait_for_selector('.rv'); g.tap('.rvx >> nth=0'); g.tap('.rvx >> nth=0'); print('kalan',g.inner_text('dialog h2')); g.fill('.rv textarea','  '); g.tap('dialog .btn.p'); g.wait_for_timeout(200); print('bos:',g.inner_text('dialog .err')); g.tap('dialog [data-close]'); print('degismedi',len(N())==len(T))
    # kural: otomatik ayrilmayan metin elle bolunur ve birlestirilir
    M='Kuzey binasına gittim bugün. Bildirim ekranları için görüşme yaptık. Sonra üç tane Örnek firmasından projeksiyon cihazı talep ettim'
    i=post('tasks',{'title':'TEKPARCA '+M,'status':'bitti','done_at':'2026-12-23T09:00:00.000Z','priority':'normal'}); g.reload(); g.wait_for_selector('.quick'); a0=len(N())
    g.evaluate("t=>document.querySelector(`.ttl[data-id='${t}']`).click()",i); g.wait_for_timeout(200); g.tap('[data-split]'); g.wait_for_selector('.rv'); print('ilk',g.locator('.rv').count(),g.inner_text('dialog .err')); shot('tek')
    g.tap('.rv [data-b]'); print('bolundu',g.locator('.rv').count()); g.tap('.rv >> nth=1 >> [data-m]'); print('birlesti',g.locator('.rv').count()); g.wait_for_timeout(150); shot('bolundu'); aud('bolundu'); g.tap('dialog .btn.p'); g.wait_for_timeout(2500)
    Z=N(); print('ayrilan',len(Z)-a0,[(x['title'][:60],x['done_at'][:10],bool(x['category_id'])) for x in Z if x['id']==i or x in Z[a0:]])
    # uzun kayit bolme
    
    g.fill('.quick .line','Uzun bir kayıt metni yazıyorum ki satır sarsın ve ekranda tamamı görünsün, kontrol edebileyim'); shot('uzunyazi'); g.tap('.quick [data-act=qmore]'); g.wait_for_timeout(200); shot('ayrinti'); aud('ayrinti'); g.tap('.quick [data-act=qmore]'); g.locator('.quick .line').press('Enter'); g.wait_for_timeout(1500); print('enter',len(N())-len(Z), g.input_value('.quick .line')=='')
    g.tap('.ttl >> nth=0'); g.wait_for_timeout(250); shot('duzenle'); aud('duzenle'); g.tap('dialog [data-close]')
    g.tap('.one .ck >> nth=0'); g.wait_for_timeout(200); shot('gerial'); g.tap('dialog [data-close]')
    g.tap('[data-k=dv][data-v=gunluk]'); g.wait_for_timeout(200); shot('gun'); aud('gun')
    nav('checklist'); g.tap('.ttl >> nth=0'); g.wait_for_timeout(500); shot('ck2')
    g.tap('.bottom button'); g.wait_for_timeout(350); shot('menu'); g.tap('.side .nav:has-text("Siparişlerim")'); g.wait_for_timeout(350); print('menu kapandi', not g.evaluate("document.querySelector('.side').classList.contains('open')"))
    g.tap('.head [data-act=order]'); g.wait_for_timeout(250); shot('siparis'); aud('siparis form'); g.tap('dialog [data-close]')
    nav('rapor'); g.tap('[data-act=rtype][data-v=ozel]'); g.wait_for_timeout(200); shot('rap2'); aud('rapor ozel')
    g.tap('[data-act=theme]'); nav(''); shot('koyu')
    print('HATA',errs); b.close()
