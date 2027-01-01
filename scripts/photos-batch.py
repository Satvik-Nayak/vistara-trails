import json, pathlib, subprocess, urllib.parse, time, re, io
from PIL import Image
root=pathlib.Path(__file__).resolve().parent.parent
data=json.loads((root/'scripts/photo-attribution.json').read_text())
titles={'gokarna':'Gokarna, Karnataka','murudeshwar':'Murdeshwar','yana':'Yana, India','idagunji':'Idagunji','magod-falls':'Magod Falls','dandeli':'Dandeli','karwar':'Karwar','mirjan-fort':'Mirjan Fort','apsarakonda':'Apsarakonda','sathodi-falls':'Sathodi Falls','devbagh-beach':'Devbagh','honnavar':'Honnavar','udupi-krishna-temple':'Udupi Sri Krishna Matha','malpe-beach':'Malpe','st-marys-island':"St. Mary's Islands",'kapu-beach':'Kapu, Karnataka','kollur-mookambika-temple':'Kollur Mookambika Temple','kukke-subramanya':'Kukke Subramanya Temple','mangaluru':'Mangalore','madikeri':'Madikeri','abbey-falls':'Abbey Falls','rajas-seat':"Raja's Seat",'dubare':'Dubare','mandalpatti':'Mandalpatti','talacauvery':'Talakaveri','nisargadhama':'Kaveri Nisargadhama','iruppu-falls':'Iruppu Falls','mysore-palace':'Mysore Palace','chamundi-hills':'Chamundi Hills','brindavan-gardens':'Brindavan Gardens','srirangapatna':'Srirangapatna','krs-dam':'Krishna Raja Sagara','bandipur':'Bandipur National Park','biligiri-ranga-hills':'Biligiriranga Hills','mullayanagiri':'Mullayyanagiri','baba-budangiri':'Baba Budangiri','kemmanagundi':'Kemmanagundi','hebbe-falls':'Hebbe Falls','kudremukh':'Kudremukha','agumbe':'Agumbe','kodachadri':'Kodachadri','kundadri':'Kundadri','sakrebailu':'Sakrebailu','hampi':'Hampi','vijaya-vittala-temple':'Vijaya Vittala Temple','stone-chariot':'Stone chariot, Hampi','anegundi':'Anegundi','badami':'Badami','aihole':'Aihole','pattadakal':'Pattadakal','gol-gumbaz':'Gol Gumbaz','bidar-fort':'Bidar Fort','lakkundi':'Lakkundi','kudalasangama':'Kudalasangama','bangalore-palace':'Bangalore Palace','lalbagh':'Lal Bagh','cubbon-park':'Cubbon Park','nandi-hills':'Nandi Hills, India','skandagiri':'Skandagiri','mekedatu':'Mekedatu','shivagange':'Shivagange','savandurga':'Savandurga','belur':'Chennakeshava Temple, Belur','halebidu':'Hoysaleswara Temple','shravanabelagola':'Shravanabelagola','melukote':'Melukote','chitradurga-fort':'Chitradurga Fort','devarayanadurga':'Devarayanadurga','mm-hills':'Male Mahadeshwara Hills'}
def api(host,params):
    return json.loads(subprocess.check_output(['curl','-fsSL','--max-time','24','-A','VistaraTrailsWebsite/2.0 (travel website photo attribution)',host+'/w/api.php?'+urllib.parse.urlencode(params)]))
def clean(s): return re.sub(r'\s+',' ',re.sub(r'<[^>]*>','',s or '')).strip()[:400]
for start in range(0,len(titles),20):
    keys=list(titles)[start:start+20]; values=[titles[k] for k in keys]
    try:
        q=api('https://en.wikipedia.org',{'action':'query','format':'json','formatversion':2,'redirects':1,'titles':'|'.join(values),'prop':'pageimages','piprop':'name','pilicense':'free'})['query']
        mapping={i['from']:i['to'] for i in q.get('normalized',[])+q.get('redirects',[])}
        pages={p['title']:p.get('pageimage') for p in q['pages']}
        files={}
        for k in keys:
            t=titles[k]
            for _ in range(3):t=mapping.get(t,t)
            if pages.get(t): files[k]='File:'+pages[t]
        if not files: continue
        q=api('https://commons.wikimedia.org',{'action':'query','format':'json','formatversion':2,'titles':'|'.join(files.values()),'prop':'imageinfo','iiprop':'url|size|extmetadata','iiurlwidth':1000})['query']
        fileinfo={p['title']:p.get('imageinfo',[{}])[0] for p in q['pages']}
        for k,f in files.items():
            if data.get(k):continue
            i=fileinfo.get(f,{})
            md=i.get('extmetadata',{});lic=md.get('LicenseShortName',{}).get('value','')
            if not any(t in lic.lower() for t in ['cc by','cc0','public domain']):continue
            try:
                url=i.get('thumburl') or i['url']
                img=Image.open(io.BytesIO(subprocess.check_output(['curl','-fsSL','--max-time','22','-A','VistaraTrailsWebsite/2.0 (travel website photo attribution)',url],stderr=subprocess.DEVNULL))).convert('RGB')
                if img.width<300:continue
                img.thumbnail((1350,900));img.save(root/'public/photos'/f'{k}.webp','WEBP',quality=82)
                data[k]={'image':'/photos/'+k+'.webp','source':i.get('descriptionurl',''),'title':f[5:],'author':clean(md.get('Artist',{}).get('value','')),'license':lic,'licenseUrl':md.get('LicenseUrl',{}).get('value','')}
                print('OK',k,f,flush=True)
                (root/'scripts/photo-attribution.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
                time.sleep(.8)
            except Exception as e: print('Skip',k,str(e)[:100],flush=True)
    except Exception as e: print('Batch unavailable',str(e)[:100],flush=True)
    time.sleep(2)
