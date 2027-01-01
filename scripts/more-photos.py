import json,hashlib,urllib.parse,subprocess,io,pathlib,concurrent.futures
from PIL import Image
root=pathlib.Path(__file__).resolve().parent.parent
path=root/'scripts/photo-attribution.json'
data=json.loads(path.read_text())
rows=[('yana', 'Yana rock cave.jpg', 'Brij2097', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('idagunji', "Idagunji Ganesh Temple's Entrance - panoramio.jpg", 'Deepak Patil', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'), ('honnavar', 'PXL 20260104 053515762.MP Honnavar Backwater Boating at Badagani River and Mangrove Forest 11.jpg', 'Sourabh.biswas003', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('karwar', 'Karwar Beach, Karnataka.jpg', 'DeepakBerwal12', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('udupi-krishna-temple', 'Udupi Krishna Mandira.jpg', 'Sathya Pramodha', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('malpe-beach', 'Malpe-beach.jpg', 'Akshatha prabhu', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('abbey-falls', 'ABBEY FALLS ,COORG ,KARNATAKA.jpg', 'AmanDshutterbug', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('rajas-seat', "Raja's seat madikeri.jpg", 'Vijayakumarblathur', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('madikeri', "Raja's seat madikeri.jpg", 'Vijayakumarblathur', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('bandipur', 'Bandipur National Park, Karnataka, Nature.jpg', 'Abhijeet1011', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('nandi-hills', 'Nandi hills top view.jpg', 'Nikitha Jotheswari', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('belur', 'ChennaKeshava Temple, Belur.JPG', 'Pavithrah', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'), ('lalbagh', 'Glasshouse Lalbagh.jpg', 'Swathi ural', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('st-marys-island', "St. Mary's Island.jpg", 'Rupak Sarkar', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'), ('gol-gumbaz', 'Gol Gumbaz.jpg', 'Amith', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/')]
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
