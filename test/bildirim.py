# Günlük bildirim: açma, saat, içerik, günde bir kez, silinen cihaz, iPhone yönergesi
from playwright.sync_api import sync_playwright
import base64,json,subprocess
U='http://localhost:8799/';H={'x-panel':'1'};O='/tmp/panel-test/'
KEYS=json.loads(subprocess.check_output(['node','-e','''(async()=>{const k=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);const b=x=>Buffer.from(x).toString('base64url');console.log(JSON.stringify({pub:b(await crypto.subtle.exportKey('raw',k.publicKey)),jwk:await crypto.subtle.exportKey('jwk',k.privateKey),auth:b(crypto.getRandomValues(new Uint8Array(16)))}))})()''']))
# Telefonun yaptığı gibi çözer ve imzayı doğrular
COZ='''const [k,m,v]=JSON.parse(process.argv[1]);const u=s=>new Uint8Array(Buffer.from(s,'base64url'));(async()=>{const S=crypto.subtle,te=new TextEncoder(),b=new Uint8Array(Buffer.from(m.govde,'base64')),salt=b.slice(0,16),as=b.slice(21,86),ct=b.slice(86);
const me=await S.importKey('jwk',k.jwk,{name:'ECDH',namedCurve:'P-256'},false,['deriveBits']),pk=await S.importKey('raw',as,{name:'ECDH',namedCurve:'P-256'},false,[]),sh=await S.deriveBits({name:'ECDH',public:pk},me,256);
const h=async(s,i,n,l)=>S.deriveBits({name:'HKDF',hash:'SHA-256',salt:s,info:n},await S.importKey('raw',i,'HKDF',false,['deriveBits']),l*8);
const ikm=await h(u(k.auth),sh,Buffer.concat([te.encode('WebPush: info\\0'),u(k.pub),as]),32),cek=await S.importKey('raw',await h(salt,ikm,te.encode('Content-Encoding: aes128gcm\\0'),16),'AES-GCM',false,['decrypt']);
const p=Buffer.from(await S.decrypt({name:'AES-GCM',iv:await h(salt,ikm,te.encode('Content-Encoding: nonce\\0'),12)},cek,ct));
const [,t]=m.auth.match(/t=([^,]+), k=(.+)/),[a,c,s]=t.split('.'),vk=await S.importKey('raw',u(v),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
console.log(JSON.stringify({imza:await S.verify({name:'ECDSA',hash:'SHA-256'},vk,u(s),te.encode(a+'.'+c)),jwt:JSON.parse(Buffer.from(c,'base64url')),veri:JSON.parse(p.slice(0,-1))}))})()'''
coz=lambda m,v: json.loads(subprocess.check_output(['node','-e',COZ,json.dumps([KEYS,m,v])]))
SAHTE="""(()=>{const K=%s;let s=localStorage.getItem('sub');const mk=()=>({endpoint:s,toJSON(){return{endpoint:s,keys:{p256dh:K.pub,auth:K.auth}}},async unsubscribe(){s=null;localStorage.removeItem('sub');return true}});
PushManager.prototype.getSubscription=async()=>s?mk():null;PushManager.prototype.subscribe=async o=>{if(o.applicationServerKey.length!==65)throw new Error('anahtar');s='https://web.push.apple.com/cihaz1';localStorage.setItem('sub',s);return mk()};})()"""%json.dumps(KEYS)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    c=b.new_context(viewport={'width':375,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True,timezone_id='Europe/Istanbul',locale='tr-TR',permissions=['notifications'])
    c.add_init_script(SAHTE)
    g=c.new_page(); g.set_default_timeout(7000); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and errs.append(m.text))
    A=lambda: c.request.get(U+'api/all').json()
    def post(t,d): r=c.request.post(U+'api/'+t,headers=H,data=d); assert r.ok,r.text(); return r.json()
    saat=lambda t: c.request.get(U+'api/_saat?t='+t).text()
    giden=lambda: c.request.get(U+'api/_giden').json()
    def nav(h): g.evaluate(f"location.hash='#/{h}'"); g.wait_for_timeout(350)
    g.goto(U); g.wait_for_timeout(900); g.fill('[name=p]','deneme-sifre-1'); g.fill('[name=p2]','deneme-sifre-1'); g.tap('.auth .btn'); g.wait_for_selector('#page h1')
    print('abonelik yokken:',saat('2027-01-07T13:00:00Z'))
    nav('ayarlar/bildirim'); g.screenshot(path=O+'b1.png'); izin=g.evaluate('Notification.permission'); g.tap('[data-act=pushon]'); g.wait_for_timeout(900); g.screenshot(path=O+'b2.png'); print('izin',izin,'| cihaz',len(A()['push']['subs']),'| durum',g.locator('[data-act=pushoff]').count())
    g.tap('[data-act=pushtest]'); g.wait_for_timeout(500); m=giden(); d=coz(m[0],A()['push']['key']); print('deneme',m[0]['url'],d['imza'],d['jwt']['aud'],d['jwt']['sub'],d['veri'])
    post('t/tasks',{'title':'Geciken','status':'yapilacak','due':'2027-01-05','priority':'normal'}); post('t/tasks',{'title':'Bugün','status':'yapilacak','due':'2027-01-07','priority':'normal'}); post('t/tasks',{'title':'Yarın','status':'devam','due':'2027-01-08','priority':'normal'}); post('t/tasks',{'title':'Uzak','status':'yapilacak','due':'2027-02-08','priority':'normal'})
    l=post('t/cl_lists',{'name':'Haftalık','period':'haftalik'})['id']; i=[post('t/cl_items',{'list_id':l,'text':x})['id'] for x in ('a','b','c')]; post('check',{'item_id':i[0],'period_key':'2027-W01','checked':True})
    post('t/procedures',{'name':'Prosedür','period_months':3}); post('t/programs',{'name':'MATLAB','expires':'2027-01-14'}); post('t/programs',{'name':'Adobe','expires':'2027-01-20'})
    print('erken   :',saat('2027-01-07T12:00:00Z')); print('per 16  :',saat('2027-01-07T13:00:00Z')); print('per 17  :',saat('2027-01-07T14:00:00Z'))
    print('bildirim:',[coz(x,A()['push']['key'])['veri'] for x in giden()])
    print('cumartesi:',saat('2027-01-09T13:00:00Z')); print('pazartesi, 18de telafi:',saat('2027-01-11T15:00:00Z')); print('gec     :',saat('2027-01-12T18:00:00Z')); giden()
    g.reload(); g.wait_for_timeout(900); g.locator('[data-push]').select_option('9'); g.wait_for_timeout(500); g.tap('[data-act=pushwe]'); g.wait_for_timeout(500); print('ayar',{k:v for k,v in A()['push'].items() if k in('hour','weekend')}); print('cmt 09  :',saat('2027-01-16T06:00:00Z')); giden()
    r=c.request.post(U+'api/push/sub',headers=H,data={'endpoint':'https://kotu.example.com/x','p256dh':KEYS['pub'],'auth':KEYS['auth']}); print('yabanci adres',r.status)
    post('push/sub',{'endpoint':'https://web.push.apple.com/bitmis','p256dh':KEYS['pub'],'auth':KEYS['auth']}); print('iki cihaz',len(A()['push']['subs']),saat('2027-01-18T06:00:00Z')[:28],'kalan',len(A()['push']['subs']))
    # servis çalışanı bildirimi gösteriyor mu
    cdp=c.new_cdp_session(g); ids=[]; cdp.on('ServiceWorker.workerRegistrationUpdated',lambda e: ids.extend(x['registrationId'] for x in e['registrations'])); cdp.send('ServiceWorker.enable'); g.wait_for_timeout(500)
    cdp.send('ServiceWorker.deliverPushMessage',{'origin':U.rstrip('/'),'registrationId':ids[-1],'data':json.dumps({'title':'Bugünün hatırlatmaları','body':'1 iş gecikti\n2 checklist maddesi bekliyor'})}); g.wait_for_timeout(900)
    print('ekranda',g.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(n=>n.title+' / '+n.body))"))
    g.screenshot(path=O+'b3.png')
    # saatli hatırlatma: girilen dakikada, bir kez, işin adıyla
    import datetime
    post('push/sub',{'endpoint':'https://web.push.apple.com/cihaz1','p256dh':KEYS['pub'],'auth':KEYS['auth']}); giden()
    y=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=3)).date()+datetime.timedelta(days=1); z=lambda h,m: f'{y}T{h-3:02d}:{m:02d}:00Z'
    ver=lambda: [(m['veri']['title'],m['veri']['body'],m['veri'].get('url')) for m in (coz(x,A()['push']['key']) for x in giden()) if m['veri']['title']=='Hatırlatma']
    nav('yapilacaklar'); g.fill('.quick .line','yarın 14:30 klima servisini ara'); g.locator('.quick .line').press('Enter'); g.wait_for_timeout(500); print('toast:',g.inner_text('#toast')); g.wait_for_timeout(900); g.screenshot(path=O+'b5.png')
    t=[x for x in A()['tasks'] if 'klima servisini' in x['title']][0]; print('kayit',t['remind_at'],t['due'],'beklenen',z(14,30))
    saat(z(14,29)); print('14:29',ver()); saat(z(14,30)); print('14:30',ver()); saat(z(14,31)); print('14:31',ver())
    c.request.put(U+'api/t/tasks/'+t['id'],headers=H,data={'remind_at':z(15,7)}); saat(z(15,6)); print('15:06',ver()); saat(z(15,7)); print('saat degisince 15:07',len(ver()))
    k=post('t/tasks',{'title':'Biten iş','status':'yapilacak','priority':'normal','remind_at':z(16,0)})['id']; c.request.put(U+'api/t/tasks/'+k,headers=H,data={'status':'bitti','done_at':z(10,0)}); saat(z(16,0)); print('biten is',ver())
    post('t/tasks',{'title':'Kaçan','status':'yapilacak','priority':'normal','remind_at':z(9,0)}); saat(z(9,4)); print('gec kalan cron 4 dk sonra',len(ver()))
    print('gecersiz zaman',c.request.post(U+'api/t/tasks',headers=H,data={'title':'x','remind_at':'abc'}).status)
    g.reload(); g.wait_for_timeout(900); nav('yapilacaklar'); g.tap('.quick [data-act=qmore]'); g.wait_for_timeout(200); g.screenshot(path=O+'b6.png'); g.tap('.quick [data-act=qmore]')
    g.locator('.ttl:has-text("Uzak")').first.click(); g.fill('dialog [name=remind_at]','2020-01-01T10:00'); g.tap('dialog .btn.p'); g.wait_for_timeout(300); print('gecmis:',g.inner_text('dialog .err')); g.fill('dialog [name=remind_at]',f'{y}T17:45'); g.screenshot(path=O+'b7.png'); g.tap('dialog .btn.p'); g.wait_for_timeout(700); print('duzenle',[x['remind_at'] for x in A()['tasks'] if x['title']=='Uzak'],z(17,45))
    # bildirime dokununca
    cdp.send('ServiceWorker.deliverPushMessage',{'origin':U.rstrip('/'),'registrationId':ids[-1],'data':json.dumps({'title':'Hatırlatma','body':'Klima','tag':'is-1','url':'/#/yapilacaklar'})}); g.wait_for_timeout(600); print('ayri bildirim',g.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.length)"))
    nav(''); g.evaluate("navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{go:'/#/yapilacaklar'}}))"); g.wait_for_timeout(500); print('sayfa',g.evaluate('location.hash'))
    nav('ayarlar/bildirim'); g.wait_for_timeout(400)
    g.tap('[data-act=pushoff]'); g.wait_for_timeout(500); print('kapandi',len(A()['push']['subs']),g.locator('[data-act=pushon]').count())
    for w in (320,1400): g.set_viewport_size({'width':w,'height':800}); nav('ayarlar/bildirim'); print(w,'tasma',g.evaluate("document.documentElement.scrollWidth-innerWidth"))
    k=b.new_context(viewport={'width':375,'height':740},is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',storage_state=c.storage_state()); q=k.new_page(); q.goto(U+'#/ayarlar/bildirim'); q.wait_for_timeout(1200); print('iphone safari:',q.inner_text('#page section >> nth=0')[:150].replace('\n',' ')); q.screenshot(path=O+'b4.png')
    print('HATA',errs)
