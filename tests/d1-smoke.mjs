import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd();
const {passwordHash}=await import(path.join(root,'server/api.mjs'));
const pw='INTEGRATION-ONLY-TEST-Password';
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,scriptPath:path.join(root,'dist/_worker.js'),compatibilityDate:'2026-12-30',d1Databases:{DB:'vt-cloudflare-local-smoke'},bindings:{ADMIN_EMAIL:'integration@example.invalid',ADMIN_PASSWORD_HASH:await passwordHash(pw),RATE_SALT:'test',PUBLIC_URL:'https://preview.example.invalid'},serviceBindings:{ASSETS:async req=>{
 const pathname=new URL(req.url).pathname;const p=path.join(root,'dist',pathname);return fs.existsSync(p)?new Response(fs.readFileSync(p),{headers:{'Content-Type':'text/html'}}):new Response('Not found',{status:404})
}}}));
try{
 const db=await mf.getD1Database('DB');
 for(const file of ['0001_schema.sql','0002_catalogue.sql','0003_trip_itinerary.sql','0004_pretrip_packages.sql']){
  const sql=fs.readFileSync(path.join(root,'migrations',file),'utf8'); await db.exec(sql); console.log('D1 migration',file,'OK')
 }
 const url='http://localhost';
 const call=async(p,method='GET',b,cookie='')=>{const r=await mf.dispatchFetch(url+p,{method,headers:{Origin:url,'Content-Type':'application/json',Cookie:cookie},body:b===undefined?undefined:JSON.stringify(b)});const j=await r.json();if(!r.ok)console.log('Error status',r.status,j.error);return {r,j}};
 const cat=await call('/api/catalog');assert.equal(cat.j.destinations.length,74);
 const booking=await call('/api/bookings','POST',{kind:'trip',name:'Runtime smoke',phone:'+919999999999',email:'',origin:'Ankola',destinations:['gokarna','yana'],travel_date:'2030-05-01',return_date:'2030-05-02',travellers:2,trip_type:'Friends Trip',vehicle:'sedan',hotel:'Not decided',special:'Runtime test only',consent:true});assert.equal(booking.r.status,201);
 const auth=await call('/api/admin/login','POST',{email:'integration@example.invalid',password:pw});assert.equal(auth.r.status,200);const cookie=auth.r.headers.get('set-cookie').split(';')[0];
 const stats=await call('/api/admin/overview','GET',undefined,cookie);assert.equal(stats.j.bookings.length,1);
 const update=await call('/api/admin/bookings/'+booking.j.booking.id,'PUT',{status:'Quotation sent',payment:'Unpaid',quote:9000,confirmed_itinerary:'Day 1: Gokarna',admin_note:'test'},cookie);assert.equal(update.r.status,200);
 const track=await call('/api/track','POST',{id:booking.j.booking.id,tracking:booking.j.tracking});assert.equal(track.j.booking.quote,9000);
 const photo=fs.readFileSync(path.join(root,'public/photos/gokarna.webp'));
 const media=await mf.dispatchFetch(url+'/api/admin/upload',{method:'POST',headers:{Origin:url,'Content-Type':'image/webp',Cookie:cookie},body:photo});assert.equal(media.status,201);const m=await media.json();const image=await mf.dispatchFetch(url+m.url);assert.equal((await image.arrayBuffer()).byteLength,photo.byteLength);
 const page=await mf.dispatchFetch(url+'/destinations/gokarna');assert.equal(page.status,200);assert.match(await page.text(),/Gokarna \| Vistara Trails/);
 console.log('Cloudflare workerd + D1 emulator: database migrations, enquiry, login, update, track, image BLOB, destination SEO passed.');
}finally{await mf.dispose()}
