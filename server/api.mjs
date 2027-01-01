import {defaults, regions, categories, statuses, payments, slug} from '../src/constants.js';
import {groupQuote} from '../src/pricing.js';
const te=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
const unhex=s=>new Uint8Array(s.match(/.{2}/g).map(x=>parseInt(x,16)));
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',te.encode(s)));
const random=(n=24)=>hex(crypto.getRandomValues(new Uint8Array(n)));
export async function passwordHash(p,salt=random(16),iterations=100000){
 const k=await crypto.subtle.importKey('raw',te.encode(p),'PBKDF2',false,['deriveBits']);
 return 'pbkdf2-sha256$'+iterations+'$'+salt+'$'+hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:unhex(salt),iterations,hash:'SHA-256'},k,256));
}
const equal=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
const err=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const clean=(s,max=300,required=false)=>{if(typeof s!=='string')s='';s=s.trim();if(s.length>max||required&&!s)err('Please check all required fields and text lengths.');return s};
const integer=(v,min,max)=>{if(v===''||v==null||typeof v==='boolean')err('Invalid number.');const n=Number(v);if(!Number.isInteger(n)||n<min||n>max)err('Invalid number.');return n};
const money=v=>v==null||v===''?null:integer(v,0,100000000);
const enumValue=(v,allowed)=>{if(!allowed.includes(v))err('Invalid selection.');return v};
const lists=['categories','styles','destinations','itinerary','attribution','pretrip_snapshot','group_prices'];
const decode=o=>{if(!o)return o;for(const k of lists)if(typeof o[k]==='string')try{o[k]=JSON.parse(o[k])}catch{o[k]=['attribution','pretrip_snapshot'].includes(k)?{}:[]};return o};
const j=(o,status=200,extra={})=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin',...extra}});
const all=async(db,sql,...args)=>(await db.prepare(sql).bind(...args).all()).results.map(decode);
const one=async(db,sql,...args)=>decode(await db.prepare(sql).bind(...args).first());
const run=(db,sql,...args)=>db.prepare(sql).bind(...args).run();
const insert=(db,table,o)=>run(db,'INSERT INTO '+table+' ('+Object.keys(o).join(',')+') VALUES ('+Object.keys(o).map(()=>'?').join(',')+')',...Object.values(o).map(v=>typeof v==='object'&&v!==null?JSON.stringify(v):v));
const now=()=>new Date().toISOString();
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const validDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
async function body(req,max=24000){
 if(!req.headers.get('content-type')?.startsWith('application/json'))err('Expected JSON.',415);
 if(Number(req.headers.get('content-length')||0)>max)err('Request is too large.',413);
 const t=await req.text();if(te.encode(t).length>max)err('Request is too large.',413);
 try{const b=JSON.parse(t);if(!b||Array.isArray(b)||typeof b!=='object')err('Invalid request.');return b}catch{err('Invalid JSON.');}
}
const getSettings=async db=>Object.assign({},defaults,Object.fromEntries((await all(db,'SELECT key,value FROM settings')).filter(x=>Object.hasOwn(defaults,x.key)).map(x=>[x.key,x.value])));
async function rate(req,env,scope,limit,seconds){
 const ip=req.headers.get('CF-Connecting-IP')||'local';
 const bucket=Math.floor(Date.now()/1000/seconds);
 const key=await hash(scope+':'+ip+':'+(env.RATE_SALT||env.ADMIN_PASSWORD_HASH||'vistara-rate'));
 const r=await one(env.DB,'INSERT INTO rate_limits(key,bucket,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN bucket=excluded.bucket THEN count+1 ELSE 1 END,bucket=excluded.bucket RETURNING count',key,bucket);
 if(r.count>limit)err('Too many requests. Please try again later.',429);
}
const cookie=(req,token='',age=28800)=>'vt_session='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(new URL(req.url).protocol==='https:'?'; Secure':'');
const sessionToken=req=>req.headers.get('cookie')?.match(/(?:^|;\s*)vt_session=([a-f0-9]{48})(?:;|$)/)?.[1]||'';
async function admin(req,env){
 if(!env.ADMIN_PASSWORD_HASH)err('Administrator access has not been configured.',503);
 const token=sessionToken(req);if(!token)err('Sign in to continue.',401);
 const row=await one(env.DB,'SELECT expires FROM sessions WHERE token_hash=?',await hash(token+env.ADMIN_PASSWORD_HASH));
 if(!row||row.expires<Date.now())err('Session expired. Sign in again.',401);
}
const pathImage=v=>{v=clean(v,250);if(v&&!/^\/(?:photos\/[a-zA-Z0-9._-]+|media\/[a-f0-9]{48})$/.test(v))err('Use an uploaded image or a catalogue photo.');return v};
function stringList(value,max=30){if(!Array.isArray(value)||value.length>max)err('Invalid list.');return value.map(v=>clean(v,500,true))}
const safeLink=v=>{v=clean(v,1000);if(v&&!/^https:\/\//.test(v))err('Only HTTPS attribution links are supported.');return v};
function catalogRecord(table,b,old,tripNames=[]){
 const pre=table==='pretrip_packages';
 const name=clean(b.name,120,!pre),tier=pre?clean(b.tier,60):'';
 const id=old?.id||(pre?(slug([name,tier].filter(Boolean).join('-')).slice(0,75)||'pre-planned-trip')+'-'+random(5):slug(name));if(!id||id.length>100)err('Invalid name.');
 const o={id,name,kn:clean(b.kn,140),image:pathImage(b.image),active:pre?(b.active===1||b.active===true?1:0):(b.active===0||b.active===false?0:1)};
 if(pre){
  const optionalInt=(v,min,max)=>v===''||v==null?null:integer(v,min,max);
  const days=optionalInt(b.days,1,30),nights=optionalInt(b.nights,0,days??30),min_travellers=optionalInt(b.min_travellers,1,500),max_travellers=optionalInt(b.max_travellers,min_travellers??1,500);
  const departure_date=clean(b.departure_date,10),price=money(b.price);
  if(departure_date&&(!validDate(departure_date)||(o.active&&departure_date<today())))err('Choose a valid current or future departure date, or leave it blank.');
  if(price!==null&&price<1)err('Enter a positive INR rate per person, or leave it blank.');
  const rawPrices=b.group_prices??old?.group_prices??[];if(!Array.isArray(rawPrices)||rawPrices.length>500)err('Provide up to 500 group price rows.');
  const group_prices=[],memberSet=new Set();
  for(const row of rawPrices){
   if(!row||typeof row!=='object'||Array.isArray(row))err('Invalid group price.');
   const emptyMembers=row.members==null||row.members==='',emptyTotal=row.total==null||row.total==='';
   if(emptyMembers&&emptyTotal)continue;
   if(emptyMembers||emptyTotal)err('Enter both travellers and total price for each group row, or remove the row.');
   const members=integer(row.members,min_travellers??1,max_travellers??500),total=integer(row.total,1,100000000);
   if(memberSet.has(members))err('Each traveller count can only have one price.');
   memberSet.add(members);group_prices.push({members,total});
  }
  group_prices.sort((a,b)=>a.members-b.members);
  const destinations=[...new Set(stringList(b.destinations??[],40))];
  const rawItinerary=b.itinerary??[];if(!Array.isArray(rawItinerary))err('Invalid itinerary.');
  const itinerary=stringList(rawItinerary.filter(v=>typeof v!=='string'||v.trim()),30);
  return {...o,tier,description:clean(b.description,1600),days,nights,price,group_prices,min_travellers,max_travellers,departure_date,pickup:clean(b.pickup,150),dropoff:clean(b.dropoff,150),styles:[...new Set(stringList(b.styles??[],50).map(v=>enumValue(v,tripNames)))],destinations,itinerary,vehicle:clean(b.vehicle,800),hotel:clean(b.hotel,800),room_type:clean(b.room_type,180),meals:clean(b.meals,800),inclusions:clean(b.inclusions,2000),exclusions:clean(b.exclusions,2000),terms:clean(b.terms,2200)};
 }
 if(table==='destinations'){
  const a=b.attribution||{};return {...o,region:enumValue(b.region,regions.map(x=>x[0])),categories:stringList(b.categories,8).map(c=>enumValue(c,categories.map(x=>x[0]))),location:clean(b.location,160,true),description:clean(b.description,3000,true),attribution:{title:clean(a.title,300),author:clean(a.author,400),license:clean(a.license,100),source:safeLink(a.source),licenseUrl:safeLink(a.licenseUrl)}};
 }
 if(table==='packages'){
  return {...o,days:integer(b.days,0,30),styles:[...new Set(stringList(b.styles??[],50).map(v=>enumValue(v,tripNames)))],destinations:stringList(b.destinations,40),itinerary:stringList(b.itinerary,30),vehicle:clean(b.vehicle,800,true),hotel:clean(b.hotel,800,true),meals:clean(b.meals,800,true),inclusions:clean(b.inclusions,2000,true),exclusions:clean(b.exclusions,2000,true),price:money(b.price)};
 }
 const a=b.attribution||{};return {...o,attribution:{title:clean(a.title,300),author:clean(a.author,400),license:clean(a.license,100),source:safeLink(a.source),licenseUrl:safeLink(a.licenseUrl)},seats:integer(b.seats,1,100),luggage:clean(b.luggage,200,true),description:clean(b.description,1200,true),availability:enumValue(b.availability,['on request','unavailable'])};
}
async function book(req,env){
 await rate(req,env,'booking',12,3600);
 const b=await body(req);if(b.website)err('Unable to submit request.');
 if(b.consent!==true)err('Please consent to being contacted about your enquiry.');
 const kind=enumValue(b.kind,['trip','vehicle','group','contact']),name=clean(b.name,120,true),phone=clean(b.phone,24,true).replace(/[\s()-]/g,'');
 if(!/^\+?[0-9]{8,15}$/.test(phone))err('Enter a valid phone number with country code.');
 const email=clean(b.email,200);if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))err('Enter a valid email address.');
 let origin=clean(b.origin,150,kind!=='contact'&&!b.pretrip_package);const travel_date=clean(b.travel_date,10),return_date=clean(b.return_date,10);
 let days=0,travellers=0;
 if(kind!=='contact'){
  if(!validDate(travel_date)||travel_date<today()||!validDate(return_date)||return_date<travel_date)err('Choose valid future travel and return dates.');
  days=(Date.parse(return_date)-Date.parse(travel_date))/86400000+1;if(days>60)err('Trips may be up to 60 days; contact us for longer travel.');
  travellers=integer(b.travellers,1,500);
 }
 let pretrip=null,snapshot={};
 if(b.pretrip_package){
  if(kind!=='trip'||b.package)err('Choose one travel package at a time.');
  pretrip=await one(env.DB,"SELECT * FROM pretrip_packages WHERE id=? AND active=1 AND (departure_date='' OR departure_date>=?)",clean(b.pretrip_package,100),today());
  if(!pretrip)err('This tour offer is no longer available for enquiries.');
  if((pretrip.days!==null&&days!==pretrip.days)||(pretrip.departure_date&&travel_date!==pretrip.departure_date))err('The dates must match the package duration and scheduled departure.');
  if(travellers<(pretrip.min_travellers??1)||travellers>(pretrip.max_travellers??500))err('Choose a traveller count within the package limits.');
  const pricing=groupQuote(pretrip,travellers);
  if(pricing.total!==null&&pricing.total>100000000)err('The group quotation is too large for an online enquiry. Please contact the travel team.');
  if(b.expected_rate!==pricing.rate||((pretrip.group_prices?.length||Object.hasOwn(b,'expected_total'))&&b.expected_total!==pricing.total))err('The package price has changed. Refresh the page and review the current price before submitting.',409);
  origin=pretrip.pickup||origin;
  snapshot={id:pretrip.id,name:pretrip.name||pretrip.kn||'Tour offer',tier:pretrip.tier,rate:pricing.rate,estimated_total:pricing.total,pricing_source:pricing.source,travellers,days:pretrip.days,nights:pretrip.nights,room_type:pretrip.room_type,vehicle:pretrip.vehicle,hotel:pretrip.hotel,meals:pretrip.meals,pickup:pretrip.pickup,dropoff:pretrip.dropoff,itinerary:pretrip.itinerary,inclusions:pretrip.inclusions,exclusions:pretrip.exclusions,terms:pretrip.terms};
 }
 const destinationIds=pretrip?pretrip.destinations:kind==='contact'?[]:stringList(b.destinations||[],40),destinations=[];
 for(const id of [...new Set(destinationIds)]){
  const d=await one(env.DB,'SELECT id,name FROM destinations WHERE id=? AND active=1',id);if(!d)err('A destination is no longer available. Refresh and select again.');destinations.push(d.name);
 }
 let packageName=snapshot.name||'',vehicleName=pretrip?.vehicle||'';
 if(b.package){const p=await one(env.DB,'SELECT name FROM packages WHERE id=? AND active=1',clean(b.package,100));if(!p)err('This package is no longer listed.');packageName=p.name}
 if(b.vehicle&&!pretrip){const v=await one(env.DB,'SELECT name,availability FROM vehicles WHERE id=? AND active=1',clean(b.vehicle,100));if(!v||v.availability==='unavailable')err('This vehicle is unavailable for requests.');vehicleName=v.name}
 const special=clean(b.special,2500,kind==='contact');if(kind==='trip'&&!destinations.length&&!packageName&&!special)err('Select a destination, package or describe the trip you want.');
 const id='VT-'+random(8).toUpperCase(),tracking=random(16);
 const rec={id,track_hash:await hash(tracking),kind,name,phone,email,origin,destinations,travel_date,return_date,travellers,days,trip_type:pretrip?pretrip.styles.join(', ').slice(0,100):clean(b.trip_type,100),vehicle:vehicleName,package:packageName,hotel:pretrip?[pretrip.hotel,pretrip.room_type].filter(Boolean).join(' · '):clean(b.hotel,150),pretrip_snapshot:snapshot,special,organisation:clean(b.organisation,180,kind==='group'),quote:null,status:'Received',payment:'Not recorded',created_at:now(),updated_at:now()};
 await insert(env.DB,'bookings',rec);
 const {track_hash,...safe}=rec;
 return j({booking:safe,tracking},201);
}
async function findBooking(db,b){
 const id=clean(b.id,40,true).toUpperCase(),tracking=clean(b.tracking,64,true);
 if(!/^VT-[A-F0-9]{16}$/.test(id)||! /^[a-f0-9]{32}$/.test(tracking))err('Booking reference or tracking key is incorrect.',404);
 const row=await one(db,'SELECT * FROM bookings WHERE id=? AND track_hash=?',id,await hash(tracking));
 if(!row)err('Booking reference or tracking key is incorrect.',404);
 return row;
}
export async function handleAPI(req,env){
 try{
  if(!env.DB)err('The booking database is not configured. Please try again later.',503);
  const {pathname:p}=new URL(req.url),method=req.method,db=env.DB;
  if(!['GET','HEAD','POST','PUT','DELETE'].includes(method))err('Method not allowed.',405);
  if(!['GET','HEAD'].includes(method)&&req.headers.get('origin')!==new URL(req.url).origin)err('Request origin not permitted.',403);
  if(p==='/api/health'&&method==='GET'){await one(db,'SELECT 1 ok');return j({ok:true})}
  if(p==='/api/catalog'&&method==='GET'){
   const [destinations,packages,pretrip_packages,vehicles,settings,reviews,trip_categories]=await Promise.all([all(db,'SELECT * FROM destinations WHERE active=1 ORDER BY rowid'),all(db,'SELECT * FROM packages WHERE active=1 ORDER BY days'),all(db,"SELECT * FROM pretrip_packages WHERE active=1 AND (departure_date='' OR departure_date>=?) ORDER BY days,name",today()),all(db,'SELECT * FROM vehicles WHERE active=1 ORDER BY seats'),getSettings(db),all(db,"SELECT name,rating,comment,created_at FROM reviews WHERE status='Approved' ORDER BY created_at DESC LIMIT 30"),all(db,'SELECT * FROM trip_categories WHERE active=1 ORDER BY rowid')]);
   return j({destinations,packages,pretrip_packages,vehicles,settings,reviews,trip_categories});
  }
  if(p==='/api/bookings'&&method==='POST')return await book(req,env);
  if(p==='/api/track'&&method==='POST'){
   await rate(req,env,'tracking',30,900);const b=await findBooking(db,await body(req));
   const {track_hash,phone,email,name,admin_note,special,organisation,...publicFields}=b;return j({booking:publicFields});
  }
  if(p==='/api/reviews'&&method==='POST'){
   await rate(req,env,'review',8,3600);const b=await body(req);const booking=await findBooking(db,b);
   if(booking.status!=='Completed')err('Reviews are available after your trip is marked completed.');
   if(await one(db,'SELECT id FROM reviews WHERE booking_id=?',booking.id))err('A review was already submitted for this booking.',409);
   await insert(db,'reviews',{id:random(24),booking_id:booking.id,name:clean(b.name,60,true),rating:integer(b.rating,1,5),comment:clean(b.comment,1200,true),status:'Pending',created_at:now()});return j({message:'Review received for moderation.'},201);
  }
  if(p.startsWith('/media/')&&method==='GET'){
   const id=p.split('/')[2];if(!/^[a-f0-9]{48}$/.test(id))err('Image not found.',404);
   const m=await one(db,'SELECT mime,bytes FROM media WHERE id=?',id);if(!m)err('Image not found.',404);
   return new Response(new Uint8Array(m.bytes),{headers:{'Content-Type':m.mime,'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
  }
  if(p==='/api/admin/login'&&method==='POST'){
   if(!env.ADMIN_PASSWORD_HASH||!env.ADMIN_EMAIL)err('Administrator access has not been configured.',503);
   await rate(req,env,'login',6,900);const b=await body(req),password=clean(b.password,300,true);
   const parts=env.ADMIN_PASSWORD_HASH.split('$');
   if(parts.length!==4||parts[0]!=='pbkdf2-sha256'||!/^\d+$/.test(parts[1])||!(/^[a-f0-9]{32}$/.test(parts[2]))||Number(parts[1])<100000||Number(parts[1])>100000)err('Admin credentials require configuration.',503);
   const calculated=await passwordHash(password,parts[2],Number(parts[1]));
   if(!equal(calculated,env.ADMIN_PASSWORD_HASH)||clean(b.email,200).toLowerCase()!==env.ADMIN_EMAIL.toLowerCase())err('Invalid email or password.',401);
   const token=random(24);await run(db,'DELETE FROM sessions WHERE expires<?',Date.now());await insert(db,'sessions',{token_hash:await hash(token+env.ADMIN_PASSWORD_HASH),expires:Date.now()+28800000});return j({ok:true},200,{'Set-Cookie':cookie(req,token)});
  }
  if(p.startsWith('/api/admin/')){
   await admin(req,env);
   if(p==='/api/admin/me'&&method==='GET')return j({ok:true});
   if(p==='/api/admin/logout'&&method==='POST'){await run(db,'DELETE FROM sessions WHERE token_hash=?',await hash(sessionToken(req)+env.ADMIN_PASSWORD_HASH));return j({ok:true},200,{'Set-Cookie':cookie(req,'',0)})}
   if(p==='/api/admin/overview'&&method==='GET'){
    const [bookings,reviews,destinations,packages,pretrip_packages,vehicles,settings,stats,trip_categories]=await Promise.all([all(db,'SELECT id,kind,name,phone,email,origin,destinations,travel_date,return_date,travellers,days,trip_type,vehicle,package,hotel,special,organisation,quote,status,payment,admin_note,confirmed_itinerary,pretrip_snapshot,created_at,updated_at FROM bookings ORDER BY created_at DESC LIMIT 500'),all(db,'SELECT * FROM reviews ORDER BY created_at DESC LIMIT 500'),all(db,'SELECT * FROM destinations ORDER BY rowid'),all(db,'SELECT * FROM packages ORDER BY days'),all(db,'SELECT * FROM pretrip_packages ORDER BY days,name'),all(db,'SELECT * FROM vehicles ORDER BY seats'),getSettings(db),all(db,'SELECT status,COUNT(*) count FROM bookings GROUP BY status'),all(db,'SELECT * FROM trip_categories ORDER BY rowid')]);
    return j({bookings,reviews,destinations,packages,pretrip_packages,vehicles,settings,stats,trip_categories});
   }
   if(p==='/api/admin/settings'&&method==='PUT'){
    const b=await body(req);
    for(const key of ['whatsapp','phone','email','logo','address']){
     if(!Object.hasOwn(b,key))continue;let v=clean(b[key],250);
     if(key==='whatsapp'&&v&&!/^[1-9][0-9]{7,14}$/.test(v))err('WhatsApp number must include country code, digits only.');
     if(key==='phone'&&v&&!/^\+?[\d\s()-]{8,24}$/.test(v))err('Invalid phone number.');
     if(key==='email'&&v&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))err('Invalid email address.');
     if(key==='logo')v=pathImage(v);
     await run(db,'INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',key,v);
    }return j({ok:true});
   }
   if(p==='/api/admin/upload'&&method==='POST'){
    const ct=req.headers.get('content-type')||'';if(!['image/jpeg','image/png','image/webp'].includes(ct))err('Upload JPEG, PNG or WebP only.',415);
    if(Number(req.headers.get('content-length')||0)>1000000)err('Maximum image size is 1 MB.',413);
    const bytes=new Uint8Array(await req.arrayBuffer());if(bytes.length>1000000||bytes.length<16)err('Maximum image size is 1 MB.',413);
    const sig=hex(bytes.slice(0,12)),valid=ct==='image/jpeg'?sig.startsWith('ffd8ff'):ct==='image/png'?sig.startsWith('89504e470d0a1a0a'):sig.startsWith('52494646')&&sig.slice(16,24)==='57454250';if(!valid)err('Image signature does not match its format.',415);
    const id=random(24);await run(db,'INSERT INTO media(id,mime,bytes,created_at) VALUES(?,?,?,?)',id,ct,bytes.buffer,now());return j({url:'/media/'+id},201);
   }
   const categoryMatch=p.match(/^\/api\/admin\/trip_categories(?:\/([a-z0-9-]+))?$/);
   if(categoryMatch){
    const id=categoryMatch[1];
    if(method==='POST'&&!id){
     const b=await body(req),name=clean(b.name,100,true);
     if(await one(db,'SELECT id FROM trip_categories WHERE name=? COLLATE NOCASE',name))err('This trip category already exists.',409);
     const record={id:(slug(name).slice(0,70)||'trip-category')+'-'+random(5),name,kn:clean(b.kn,140),image:pathImage(b.image),active:b.active===false||b.active===0?0:1};
     await insert(db,'trip_categories',record);return j({record},201);
    }
    if(method==='PUT'&&id){
     const old=await one(db,'SELECT * FROM trip_categories WHERE id=?',id);if(!old)err('Trip category not found.',404);
     const b=await body(req),record={...old,kn:clean(b.kn,140),image:pathImage(b.image),active:b.active===false||b.active===0?0:1};
     if(b.name!==undefined&&b.name!==old.name)err('Create a new category to change its name. Existing packages keep their original category.');
     await run(db,'UPDATE trip_categories SET kn=?,image=?,active=? WHERE id=?',record.kn,record.image,record.active,id);return j({record});
    }
   }
   const m=p.match(/^\/api\/admin\/(destinations|packages|pretrip_packages|vehicles|bookings|reviews)(?:\/([a-zA-Z0-9-]+))?$/);
   if(m){
    const [,table,id]=m;
    if(['destinations','packages','pretrip_packages','vehicles'].includes(table)){
     if(method==='DELETE'&&id){await run(db,'UPDATE '+table+' SET active=0 WHERE id=?',id);return j({ok:true})}
     if(method==='POST'&&!id||method==='PUT'&&id){
      const old=id?await one(db,'SELECT * FROM '+table+' WHERE id=?',id):null;if(id&&!old)err('Record not found.',404);
      const b=await body(req),tripNames=['packages','pretrip_packages'].includes(table)?(await all(db,'SELECT name FROM trip_categories')).map(x=>x.name):[],o=catalogRecord(table,b,old,tripNames);
      if(!old&&await one(db,'SELECT id FROM '+table+' WHERE id=?',o.id))err('A record with that name exists.',409);
      if(['packages','pretrip_packages'].includes(table))for(const dest of o.destinations)if(!await one(db,'SELECT id FROM destinations WHERE id=?'+(table==='pretrip_packages'&&o.active?' AND active=1':''),dest))err('Invalid package destination.');
      if(old){const {id:_,...rest}=o;await run(db,'UPDATE '+table+' SET '+Object.keys(rest).map(k=>k+'=?').join(',')+' WHERE id=?',...Object.values(rest).map(v=>v!==null&&typeof v==='object'?JSON.stringify(v):v),id)}
      else await insert(db,table,o);
      return j({record:o});
     }
    }
    if(table==='bookings'&&id&&method==='PUT'){
     const b=await body(req);if(!await one(db,'SELECT id FROM bookings WHERE id=?',id))err('Booking not found.',404);
     const status=enumValue(b.status,statuses),payment=enumValue(b.payment,payments),quote=money(b.quote),note=clean(b.admin_note,3000),itinerary=clean(b.confirmed_itinerary,10000);
     if(['Quotation sent','Confirmed','In progress','Completed'].includes(status)&&quote===null)err('Enter the agreed or estimated quotation before updating this status.');
     await run(db,'UPDATE bookings SET status=?,payment=?,quote=?,admin_note=?,confirmed_itinerary=?,updated_at=? WHERE id=?',status,payment,quote,note,itinerary,now(),id);return j({ok:true});
    }
    if(table==='reviews'&&id&&method==='PUT'){
     const b=await body(req);await run(db,'UPDATE reviews SET status=? WHERE id=?',enumValue(b.status,['Pending','Approved','Rejected']),id);return j({ok:true});
    }
   }
  }
  err('Not found.',404);
 }catch(e){if(!e.status)console.error('API failure:',e.name);return j({error:e.status?e.message:'Something went wrong. Please try again or contact the travel team.'},e.status||500)}
}
