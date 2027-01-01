import test from 'node:test';
import assert from 'node:assert/strict';
import {createDB,localAssets} from '../server/local.mjs';
import {handleRequest} from '../server/worker.mjs';
import {passwordHash} from '../server/api.mjs';
const host='http://localhost:4173',db=createDB();
const env={DB:db,ASSETS:localAssets(),ADMIN_EMAIL:'testing@example.invalid',ADMIN_PASSWORD_HASH:await passwordHash('test-password-for-local-only'),RATE_SALT:'test'};
let cookie='',id='',receipt;
async function call(path,method='GET',body,c='',ip='pretrip-'+Math.random()){const headers={'CF-Connecting-IP':ip,'Origin':host,'Content-Type':'application/json','Cookie':c};const r=await handleRequest(new Request(host+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}),env);return {r,j:await r.json()}}
const pkg={name:'Local QA package',kn:'',tier:'Executive Coastal',description:'Local QA only',days:3,nights:2,price:2499,min_travellers:2,max_travellers:8,departure_date:'2031-02-01',pickup:'Ankola',dropoff:'Gokarna',styles:['Family Trip'],destinations:['gokarna','yana','murudeshwar'],itinerary:['Gokarna','Yana','Murudeshwar'],vehicle:'AC SUV',hotel:'Test hotel',room_type:'Deluxe double sharing',meals:'Breakfast',inclusions:'Transport and stay',exclusions:'Entry fees',terms:'Rate based on twin sharing. Staff confirms availability.',image:'',active:0};
const booking={kind:'trip',name:'Local QA',phone:'+919999999999',email:'qa@example.invalid',origin:'ignored',travel_date:'2031-02-01',return_date:'2031-02-03',travellers:3,expected_rate:2499,consent:true,special:'Test only'};
test('pre-trip catalog starts empty, regular data remains unchanged; protect mutations',async()=>{const cat=(await call('/api/catalog')).j;assert.equal(cat.pretrip_packages.length,0);assert.equal(cat.packages.length,6);assert.equal((await call('/api/admin/pretrip_packages','POST',pkg)).r.status,401);const login=await call('/api/admin/login','POST',{email:env.ADMIN_EMAIL,password:'test-password-for-local-only'});assert.equal(login.r.status,200);cookie=login.r.headers.get('set-cookie').split(';')[0]});
test('admin can save draft and publish full named/tier package',async()=>{const draft=await call('/api/admin/pretrip_packages','POST',{...pkg,price:null},cookie);assert.equal(draft.r.status,200);id=draft.j.record.id;assert.equal((await call('/api/catalog')).j.pretrip_packages.length,0);assert.equal((await call('/api/admin/pretrip_packages/'+id,'PUT',{...pkg,price:null,active:1},cookie)).r.status,200);assert.equal((await call('/api/admin/pretrip_packages/'+id,'PUT',{...pkg,itinerary:['one'],active:1},cookie)).r.status,200);assert.equal((await call('/api/admin/pretrip_packages/'+id,'PUT',{...pkg,nights:4,active:1},cookie)).r.status,400);assert.equal((await call('/api/admin/pretrip_packages/'+id,'PUT',{...pkg,active:1},cookie)).r.status,200);const cat=(await call('/api/catalog')).j;assert.equal(cat.pretrip_packages[0].tier,pkg.tier);assert.equal(cat.pretrip_packages[0].room_type,pkg.room_type);assert.equal(cat.pretrip_packages[0].price,2499);for(const path of ['/tour-offers','/tour-offers/'+id,'/tour-offer-booking','/sitemap.xml'])assert.equal((await handleRequest(new Request(host+path),env)).status,200)});
test('server rejects stale price, incorrect date/duration, too few travellers and package tampering; estimate authoritative',async()=>{const b={...booking,pretrip_package:id};for(const patch of [{expected_rate:1},{travellers:1},{return_date:'2031-02-02'},{travel_date:'2031-02-02',return_date:'2031-02-04'}]){assert([400,409].includes((await call('/api/bookings','POST',{...b,...patch})).r.status));}const out=await call('/api/bookings','POST',{...b,destinations:['bad'],vehicle:'nonexistent',hotel:'ignored',price:1});assert.equal(out.r.status,201);receipt=out.j;assert.equal(receipt.booking.pretrip_snapshot.rate,2499);assert.equal(receipt.booking.pretrip_snapshot.estimated_total,7497);assert.equal(receipt.booking.pretrip_snapshot.room_type,pkg.room_type);assert.equal(receipt.booking.vehicle,pkg.vehicle);assert.equal(receipt.booking.origin,pkg.pickup);assert.equal(receipt.booking.quote,null);assert.equal(receipt.booking.destinations.length,3);assert.equal(receipt.booking.status,'Received')});
test('price updates, hidden packages and existing booking snapshot preserved',async()=>{const updated=await call('/api/admin/pretrip_packages/'+id,'PUT',{...pkg,active:1,price:3999,tier:'Renamed Premium'},cookie);assert.equal(updated.r.status,200);const track=await call('/api/track','POST',{id:receipt.booking.id,tracking:receipt.tracking});assert.equal(track.j.booking.pretrip_snapshot.estimated_total,7497);assert.equal(track.j.booking.pretrip_snapshot.tier,pkg.tier);const overview=(await call('/api/admin/overview','GET',undefined,cookie)).j;assert.equal(overview.pretrip_packages[0].tier,'Renamed Premium');assert.equal(overview.bookings[0].pretrip_snapshot.rate,2499);assert.equal((await call('/api/admin/pretrip_packages/'+id,'DELETE',undefined,cookie)).r.status,200);assert.equal((await call('/api/catalog')).j.pretrip_packages.length,0);assert.equal((await call('/api/bookings','POST',{...booking,pretrip_package:id,expected_rate:3999})).r.status,400);assert.equal((await handleRequest(new Request(host+'/tour-offers/'+id),env)).status,404);assert.equal(db.sql.prepare('SELECT COUNT(*) n FROM bookings').get().n,1)});

test('every package field optional: multiple blank drafts and publicly visible quote-only package',async()=>{
 const blank=await call('/api/admin/pretrip_packages','POST',{},cookie);assert.equal(blank.r.status,200);assert.equal(blank.j.record.active,0);assert.equal(blank.j.record.name,'');assert.equal(blank.j.record.days,null);assert.equal(blank.j.record.nights,null);assert.equal(blank.j.record.price,null);assert.deepEqual(blank.j.record.itinerary,[]);
 const blank2=await call('/api/admin/pretrip_packages','POST',{},cookie);assert.equal(blank2.r.status,200);assert.notEqual(blank.j.record.id,blank2.j.record.id);
 const published=await call('/api/admin/pretrip_packages/'+blank.j.record.id,'PUT',{active:1},cookie);assert.equal(published.r.status,200);
 const cat=(await call('/api/catalog')).j;assert.equal(cat.pretrip_packages.length,1);assert.equal(cat.pretrip_packages[0].price,null);
 const page=await handleRequest(new Request(host+'/tour-offers/'+blank.j.record.id),env);assert.equal(page.status,200);assert.match(await page.text(),/<title>Tour offer/);
 const b={...booking,pretrip_package:blank.j.record.id,expected_rate:null,origin:'',return_date:'2031-02-05',travellers:5,special:''};
 const stale=await call('/api/bookings','POST',{...b,expected_rate:2500});assert.equal(stale.r.status,409);
 const enquiry=await call('/api/bookings','POST',b);assert.equal(enquiry.r.status,201);assert.equal(enquiry.j.booking.package,'Tour offer');assert.equal(enquiry.j.booking.days,5);assert.equal(enquiry.j.booking.pretrip_snapshot.rate,null);assert.equal(enquiry.j.booking.pretrip_snapshot.estimated_total,null);assert.equal(enquiry.j.booking.quote,null);
 const tracked=await call('/api/track','POST',{id:enquiry.j.booking.id,tracking:enquiry.j.tracking});assert.equal(tracked.j.booking.pretrip_snapshot.estimated_total,null);
});
test('partly configured package accepts optional blanks but validates supplied numeric data',async()=>{
 const draft=await call('/api/admin/pretrip_packages','POST',{name:'Partial',nights:2,price:2500,active:1,itinerary:['','Some plan',' '],max_travellers:5},cookie);assert.equal(draft.r.status,200);assert.equal(draft.j.record.days,null);assert.equal(draft.j.record.nights,2);assert.deepEqual(draft.j.record.itinerary,['Some plan']);
 for(const body of [{days:0},{days:2,nights:3},{min_travellers:4,max_travellers:2},{price:0}])assert.equal((await call('/api/admin/pretrip_packages','POST',body,cookie)).r.status,400);
 const b={...booking,pretrip_package:draft.j.record.id,expected_rate:2500,origin:'Ankola',return_date:'2031-02-05',travellers:3};
 const enquiry=await call('/api/bookings','POST',b);assert.equal(enquiry.r.status,201);assert.equal(enquiry.j.booking.origin,'Ankola');assert.equal(enquiry.j.booking.pretrip_snapshot.estimated_total,7500);
});

test('admin creates trip categories, school and college trip included; category is available publicly',async()=>{
 const cat=await call('/api/catalog');
 assert(cat.j.trip_categories.some(x=>x.name==='School & College Trip'));
 assert.equal((await call('/api/admin/trip_categories','POST',{name:'Photography trip'})).r.status,401);
 const created=await call('/api/admin/trip_categories','POST',{name:'Photography Trip',kn:'ಛಾಯಾಗ್ರಹಣ ಪ್ರವಾಸ'},cookie);assert.equal(created.r.status,201);
 assert.equal((await call('/api/admin/trip_categories','POST',{name:'photography trip'},cookie)).r.status,409);
 const pub=(await call('/api/catalog')).j;assert(pub.trip_categories.some(x=>x.name==='Photography Trip'));
 assert.equal((await call('/api/admin/trip_categories/'+created.j.record.id,'PUT',{...created.j.record,active:0},cookie)).r.status,200);
 assert(!(await call('/api/catalog')).j.trip_categories.some(x=>x.name==='Photography Trip'));
 assert.equal((await call('/api/admin/trip_categories/'+created.j.record.id,'PUT',{...created.j.record,active:1},cookie)).r.status,200);
});
test('exact group-size rates match examples, fallback stays optional, server protects price and saves immutable snapshots',async()=>{
 const data={name:'Local pricing test',active:1,days:2,nights:1,styles:['School & College Trip','Photography Trip'],group_prices:[{members:1,total:15000},{members:2,total:25000},{members:3,total:30000},{members:6,total:20000}],price:null};
 const r=await call('/api/admin/pretrip_packages','POST',data,cookie);assert.equal(r.r.status,200);const id=r.j.record.id;
 const cat=(await call('/api/catalog')).j;assert.deepEqual(cat.pretrip_packages.find(x=>x.id===id).group_prices,data.group_prices);
 const make=(members,rate,total)=>({...booking,pretrip_package:id,travellers:members,return_date:'2031-02-02',expected_rate:rate,expected_total:total});
 let saved;
 for(const [members,rate,total] of [[1,15000,15000],[2,12500,25000],[3,10000,30000],[4,null,null],[6,3333.33,20000]]){
  const q=await call('/api/bookings','POST',make(members,rate,total));assert.equal(q.r.status,201);assert.equal(q.j.booking.pretrip_snapshot.rate,rate);assert.equal(q.j.booking.pretrip_snapshot.estimated_total,total);assert.equal(q.j.booking.pretrip_snapshot.travellers,members);
  if(members===2)saved=q.j;
 }
 assert.equal((await call('/api/bookings','POST',make(2,12500,24999))).r.status,409);
 assert.equal((await call('/api/admin/pretrip_packages/'+id,'PUT',{...data,group_prices:[{members:2,total:22000}],price:12000},cookie)).r.status,200);
 assert.equal((await call('/api/bookings','POST',make(2,12500,25000))).r.status,409);
 const other=await call('/api/bookings','POST',make(4,12000,48000));assert.equal(other.r.status,201);assert.equal(other.j.booking.pretrip_snapshot.pricing_source,'per_person');
 const tracked=await call('/api/track','POST',{id:saved.booking.id,tracking:saved.tracking});assert.equal(tracked.j.booking.pretrip_snapshot.estimated_total,25000);
 for(const group_prices of [[{members:2,total:100},{members:2,total:200}],[{members:0,total:100}],[{members:1,total:0}],[{members:2,total:''}]]){
  assert.equal((await call('/api/admin/pretrip_packages','POST',{group_prices},cookie)).r.status,400);
 }
 const legacy=await handleRequest(new Request(host+'/pre-trip-packages/'+id+'?style=test'),env);assert.equal(legacy.status,308);assert.equal(legacy.headers.get('location'),'/tour-offers/'+id+'?style=test');
 const list=await handleRequest(new Request(host+'/tour-offers'),env);assert.equal(list.status,200);assert.match(await list.text(),/<title>Tour Offers/);
 const sitemap=await handleRequest(new Request(host+'/sitemap.xml'),env);assert.match(await sitemap.text(),/tour-offers/);
});
