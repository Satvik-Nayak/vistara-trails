import json,hashlib,urllib.parse,subprocess,io,pathlib,concurrent.futures
from PIL import Image
root=pathlib.Path(__file__).resolve().parent.parent
path=root/'scripts/photo-attribution.json'
data=json.loads(path.read_text())
rows=[
('gokarna','Om beach Gokarna.JPG','Axis of eran','CC0','https://creativecommons.org/publicdomain/zero/1.0/'),
('murudeshwar','Murudeshwara Shiva Statue.jpg','vivek raj from mangalore, india','CC BY 2.0','https://creativecommons.org/licenses/by/2.0/'),
('stone-chariot','Stone Chariot at Hampi, Karnataka.jpg','Abhinandan Patil','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'),
('hampi','Stone Chariot at Hampi, Karnataka.jpg','Abhinandan Patil','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'),
('dandeli','Dandeli, River Kali.jpg','Vaibhavipakhare','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'),
('mysore-palace','Mysore-Palace.jpg','Baswameenakshi','CC0','https://creativecommons.org/publicdomain/zero/1.0/'),
('mirjan-fort','Mirjan Fort, Karnataka (96066).jpg','Prajna gopal','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'),
('mullayanagiri','Mullayanagiri in Chikmagalur district of Karnataka.jpg','RakeshRaju M','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/')
]
def get(row):
 k,f,a,l,u=row
 f=f.replace(' ','_');h=hashlib.md5(f.encode()).hexdigest();q=urllib.parse.quote(f)
 url=f'https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{q}'
 try:
  raw=subprocess.check_output(['curl','-fsSL','--max-time','25','-A','VistaraTrailsWebsite/2.0 (licensed photo attribution)',url],stderr=subprocess.DEVNULL)
  im=Image.open(io.BytesIO(raw)).convert('RGB'); im.thumbnail((1800,1100) if k=='gokarna' else (1200,900));im.save(root/'public/photos'/f'{k}.webp','WEBP',quality=84)
  return k,{'image':'/photos/'+k+'.webp','source':'https://commons.wikimedia.org/wiki/File:'+q,'title':f.replace('_',' '),'author':a,'license':l,'licenseUrl':u}
 except Exception as e:print('Skip',k,str(e)[:80],flush=True);return k,None
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 for k,v in pool.map(get,rows):
  if v:data[k]=v;print('OK',k,flush=True)
path.write_text(json.dumps(data,ensure_ascii=False,indent=2))
