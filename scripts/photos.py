import subprocess, urllib.parse, concurrent.futures, pathlib, json, re, time, unicodedata, sys, io
from PIL import Image
root=pathlib.Path(__file__).resolve().parent.parent
rows=[line.strip().split('|') for line in (root/'scripts/destinations.tsv').read_text().splitlines() if line.strip()]
def slug(n): return re.sub(r'[^a-z0-9]+','-',n.lower().replace("'","")).strip('-')
def clean(s): return re.sub(r'\s+',' ',re.sub(r'<[^>]*>','',s or '')).strip()[:400]
def fetch(row):
    _,name,_,_,_,_,query=row
    path=root/'public/photos'/f'{slug(name)}.webp'
    endpoint='https://commons.wikimedia.org/w/api.php'
    hdr={'User-Agent':'VistaraTrailsWebsite/2.0 (destination photo attribution; travel site project)'}
    try:
        p={'action':'query','format':'json','generator':'search','gsrsearch': query+' filetype:bitmap','gsrnamespace':6,'gsrlimit':8,'prop':'imageinfo','iiprop':'url|extmetadata|size','iiurlwidth':1000}
        r=json.loads(subprocess.check_output(['curl','-fsSL','--max-time','30','-A',hdr['User-Agent'],endpoint+'?'+urllib.parse.urlencode(p)]))
        pages=sorted(r.get('query',{}).get('pages',{}).values(),key=lambda x:x.get('index',100))
        for page in pages:
            info=page.get('imageinfo',[{}])[0]; md=info.get('extmetadata',{})
            lic=md.get('LicenseShortName',{}).get('value','')
            if not any(t in lic.lower() for t in ['cc by','cc0','public domain']): continue
            url=info.get('thumburl') or info.get('url')
            if not url or info.get('width',0)<550: continue
            try:
                data=subprocess.check_output(['curl','-fsSL','--max-time','30','-A',hdr['User-Agent'],url],stderr=subprocess.DEVNULL)
                im=Image.open(io.BytesIO(data)).convert('RGB')
                if im.width<400: continue
                im.thumbnail((1350,900))
                im.save(path,'WEBP',quality=82)
                out={'image':'/photos/'+path.name,'source':info.get('descriptionurl',''),'title':page['title'].replace('File:',''),'author':clean(md.get('Artist',{}).get('value','')),'license':lic,'licenseUrl':md.get('LicenseUrl',{}).get('value',''),'query':query}
                print('OK',name,'|',out['title'],flush=True)
                return slug(name),out
            except Exception as e: continue
        print('NO PHOTO',name,flush=True)
    except Exception as e: print('FAILED',name,str(e)[:160],flush=True)
    return slug(name),None
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
    out=dict(pool.map(fetch,rows))
(root/'scripts/photo-attribution.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print('Downloaded',sum(x is not None for x in out.values()),'of',len(rows),flush=True)
