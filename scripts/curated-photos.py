import json,hashlib,urllib.parse,subprocess,io,pathlib,concurrent.futures
from PIL import Image
root=pathlib.Path(__file__).resolve().parent.parent
path=root/'scripts/photo-attribution.json'
data=json.loads(path.read_text())
rows=json.loads((root/'scripts/curated-photos.json').read_text())
def get(row):
 k,f,a,l,u=row
 if data.get(k):return k,data[k]
 f=f.replace(' ','_');h=hashlib.md5(f.encode()).hexdigest();q=urllib.parse.quote(f)
 url=f'https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{q}'
 try:
  raw=subprocess.check_output(['curl','-fsSL','--max-time','25','-A','VistaraTrailsWebsite/2.0 (licensed photo attribution)',url],stderr=subprocess.DEVNULL)
  im=Image.open(io.BytesIO(raw)).convert('RGB'); im.thumbnail((1800,1100) if k=='gokarna' else (1200,900));im.save(root/'public/photos'/f'{k}.webp','WEBP',quality=84)
  return k,{'image':'/photos/'+k+'.webp','source':'https://commons.wikimedia.org/wiki/File:'+q,'title':f.replace('_',' '),'author':a,'license':l,'licenseUrl':u}
 except Exception as e:print('Skip',k,str(e)[:80],flush=True);return k,None
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for k,v in pool.map(get,rows):
  if v:data[k]=v;print('OK',k,flush=True)
path.write_text(json.dumps(data,ensure_ascii=False,indent=2))
