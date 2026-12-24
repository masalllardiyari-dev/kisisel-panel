# Kanıt ekleme, doküman analizi, genel analiz, sürüm geçişi
from playwright.sync_api import sync_playwright
U='http://localhost:8799/';H={'x-panel':'1'};O='/tmp/panel-test/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    c=b.new_context(viewport={'width':375,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True,timezone_id='Europe/Istanbul',locale='tr-TR',service_workers='block')
    g=c.new_page(); g.set_default_timeout(7000); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and errs.append(m.text))
    n=[0]
    def shot(x,full=False): g.wait_for_timeout(250); n[0]+=1; g.screenshot(path=f'{O}e{n[0]:02d}_{x}.png',full_page=full)
    A=lambda: c.request.get(U+'api/all').json()
    def post(t,d): r=c.request.post(U+'api/t/'+t,headers=H,data=d); assert r.ok,r.text(); return r.json()['id']
    def nav(h): g.evaluate(f"location.hash='#/{h}'"); g.wait_for_timeout(300)
    g.goto(U); g.wait_for_timeout(900); g.fill('[name=p]','deneme-sifre-1'); g.fill('[name=p2]','deneme-sifre-1'); g.tap('.auth .btn'); g.wait_for_selector('#page h1')
    i=post('procedures',{'name':'Örnek Disk İmha Prosedürü','code':'AB.PR.001','kind':'Prosedür','rev':'01','published':'2025-01-01'}); post('procedures',{'name':'Yedekleme Prosedürü','code':'AB.PR.002','kind':'Prosedür'}); post('procedures',{'name':'Zimmet Formu','code':'AB.FR.003','kind':'Form'})
    g.reload(); g.wait_for_selector('#page h1'); nav('prosedurler'); g.tap('.ttl:has-text("Örnek Disk")'); g.wait_for_timeout(300); shot('bos')
    g.tap('[data-act=evadd]'); g.fill('dialog [name=title]','2026 disk envanteri'); g.fill('dialog [name=note]','14 disk'); open(O+'foto.png','wb').write(open('public/icons/192.png','rb').read()); g.set_input_files('dialog [name=files]',O+'foto.png'); shot('form'); g.tap('dialog .btn.p'); g.wait_for_timeout(1000)
    a=A(); print('kanit',[(e['title'],e['date'],e['procedure_id']==i) for e in a['evidence']],[f['name'] for f in a['files'] if f['owner']=='evidence'])
    g.tap('[data-act=analyze]'); g.wait_for_timeout(1300); print('dosyasiz:',g.inner_text('section:has(h2:text("Analiz"))')[:170].replace('\n',' / '))
    open(O+'imha.docx','wb').write(b'PK deneme'); g.set_input_files('[data-up=procedures]',O+'imha.docx'); g.wait_for_timeout(700); g.tap('[data-act=analyze]'); g.wait_for_timeout(1300); print('dosyali:',g.inner_text('section:has(h2:text("Analiz"))').replace('\n',' / ')[:420]); shot('analiz',True)
    g.tap('[data-act=addtodo] >> nth=0'); g.wait_for_timeout(1000); print('yapilacak',[t['title'] for t in A()['tasks']],g.locator('.todo .mute').count())
    nav('prosedurler'); g.tap('[data-k=pt][data-v=a]'); g.wait_for_timeout(200); g.fill('[data-duty]','Disk imha\nYedekleme'); g.tap('.head [data-act=analyze]'); g.wait_for_timeout(1500); shot('genel',True); print('sorumluluk',repr(A()['duties']),'|',g.inner_text('#list').replace('\n',' / ')[-420:])
    g.tap('.statb button >> nth=0'); g.wait_for_timeout(200); print('kanitsiz liste',g.locator('.row.one').count()); shot('kanitsiz')
    for w in (320,375,1400):
        g.set_viewport_size({'width':w,'height':800})
        for h in ('dokuman/'+i,'prosedurler'):
            nav(h)
            if h=='prosedurler': g.evaluate("document.querySelector('[data-k=pt][data-v=a]').click()")
            g.wait_for_timeout(150); print(w,h[:8],'tasma',g.evaluate("document.documentElement.scrollWidth-innerWidth")); shot(f'w{w}')
    r=c.request.delete(U+'api/t/procedures/'+i,headers=H); a=A(); print('silinince kalan',len(a['evidence']),len(a['files']),[x['id'] for x in a['analyses']])
    print('HATA',errs); errs.clear()
    # eski sunucu yanıtı: panel çökmemeli
    def eski(rt):
        j=rt.fetch().json(); [j.pop(k,None) for k in ('drafts','evidence','analyses','reports','duties')]; rt.fulfill(json=j)
    g.route('**/api/all',eski); g.reload(); g.wait_for_timeout(6500); nav('prosedurler'); print('eski sunucu:',g.inner_text('#page h1'),'|',g.inner_text('.tabs').replace('\n',' ')); nav('rapor'); nav(''); print('eski HATA',errs)
