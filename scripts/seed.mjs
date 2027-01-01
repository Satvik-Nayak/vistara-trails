import fs from 'node:fs';
import {regions,slug} from '../src/constants.js';
const photos=JSON.parse(fs.existsSync('scripts/photo-attribution.json')?fs.readFileSync('scripts/photo-attribution.json','utf8'):'{}');
const destinations=fs.readFileSync('scripts/destinations.tsv','utf8').trim().split('\n').map(row=>{const [r,name,kn,cat,location,description]=row.split('|');const id=slug(name),p=photos[id];return {id,name,kn,region:regions[+r][0],categories:cat.split(','),location,description,image:p?.image||'',attribution:p||{},active:1}});
const packages=[
['Coastal Highlights','ಕರಾವಳಿ ಪ್ರವಾಸ',1,['Family Trip','Couple Trip','Friends Trip','Pilgrimage Trip'],['gokarna','mirjan-fort','yana'],['Depart from Ankola or Gokarna; explore Gokarna, Mirjan Fort and Yana as travel time permits. Return to the agreed drop-off.']],
['Sacred Shores','ಪವಿತ್ರ ಕರಾವಳಿ',2,['Family Trip','Pilgrimage Trip'],['gokarna','murudeshwar','idagunji','honnavar'],['Gokarna temple and beach, Mirjan Fort (optional); overnight near Gokarna or Honnavar.','Idagunji and Murudeshwar; optional Honnavar backwaters, then return.']],
['Waterfalls & Wild Coast','ಜಲಪಾತ ಮತ್ತು ಕರಾವಳಿ',3,['Friends Trip','Couple Trip','Family Trip'],['yana','vibhuti-falls','jog-falls','gokarna','honnavar'],['Gokarna coastal highlights and overnight stay.','Yana and Vibhuti Falls when accessible; return for overnight.','Jog Falls; Honnavar stop if timing permits; return.']],
['Coorg & Mysuru Escape','ಕೊಡಗು ಮತ್ತು ಮೈಸೂರು ಪ್ರವಾಸ',4,['Couple Trip','Family Trip','Friends Trip'],['mysore-palace','chamundi-hills','madikeri','abbey-falls','rajas-seat','dubare'],['Travel to Mysuru from your agreed pickup and check in.','Mysore Palace and Chamundi Hills; transfer to Coorg.','Madikeri, Abbey Falls and Raja’s Seat.','Dubare if operating; travel to agreed drop-off.']],
['Karnataka Heritage Trail','ಕರ್ನಾಟಕ ಪರಂಪರೆ ಪ್ರವಾಸ',7,['Family Trip','Friends Trip','Pilgrimage Trip'],['hampi','vijaya-vittala-temple','stone-chariot','anegundi','badami','aihole','pattadakal','gol-gumbaz'],['Travel to Hampi and check in.','Hampi temple and monument highlights.','Vittala Temple, Stone Chariot and Anegundi.','Travel to Badami and visit the cave temples.','Aihole and Pattadakal monuments.','Travel to Vijayapura and visit Gol Gumbaz.','Return to the agreed destination; route adjusted for pickup city.']],
['Build Your Own Karnataka Trip','ನಿಮ್ಮದೇ ಪ್ರವಾಸ ರೂಪಿಸಿ',0,['Family Trip','Couple Trip','Friends Trip','Pilgrimage Trip'],[],['Choose your destinations and dates; our team will prepare a feasible day-wise itinerary.']]
].map(([name,kn,days,styles,destinations, itinerary])=>({id:slug(name),name,kn,days,styles,destinations,itinerary,vehicle:'Selected according to group size; confirmed after enquiry.',hotel:days===1?'Not included in a day trip.': 'Hotel category and room allocation agreed in the quotation. No property confirmed yet.',meals:'Meal plan agreed in quotation; not automatically included.',inclusions:'Trip planning, vehicle and driver arrangements as stated in the confirmed quotation.',exclusions:'Unconfirmed hotel and meals, entry tickets, permits, personal expenses and other items not listed in the quotation.',price:null,image:photos[destinations[0]]?.image||'',active:1}));
const vehicles=[
['Hatchback','ಹ್ಯಾಚ್‌ಬ್ಯಾಕ್',4,'Compact luggage','Ideal for short local journeys and small groups.'],
['Sedan','ಸೆಡಾನ್',4,'Small to medium luggage','Comfortable road travel for couples and small families.'],
['SUV','ಎಸ್‌ಯುವಿ',5,'Medium luggage','Extra room and flexibility on longer road journeys.'],
['7-Seater','7 ಆಸನಗಳ ವಾಹನ',6,'Depends on seat configuration','For larger families or small groups.'],
['Tempo Traveller','ಟೆಂಪೋ ಟ್ರಾವೆಲರ್',12,'Model-dependent luggage','Group trips with a comfortable shared vehicle.'],
['Mini Bus','ಮಿನಿ ಬಸ್',25,'Model-dependent luggage','Group excursions and institutional travel.'],
['Bus','ಬಸ್',40,'Model-dependent luggage compartment','Larger groups, educational tours and events.']
].map(([name,kn,seats,luggage,description])=>({id:slug(name),name,kn,seats,luggage,description,image:photos['vehicle-'+slug(name)]?.image||'',attribution:photos['vehicle-'+slug(name)]||{},availability:'on request',active:1}));
const quote=x=>x==null?'NULL':typeof x==='number'?String(x):"'"+(typeof x==='string'?x:JSON.stringify(x)).replace(/'/g,"''")+"'";
let sql='-- Initial destination, package and vehicle catalogue. Prices intentionally NULL.\n';
for(const [table,records] of [['destinations',destinations],['packages',packages],['vehicles',vehicles]])for(const o of records) sql+='INSERT OR IGNORE INTO '+table+'('+Object.keys(o).join(',')+') VALUES('+Object.values(o).map(quote).join(',')+');\n';
fs.writeFileSync('migrations/0002_catalogue.sql',sql);
fs.writeFileSync('src/seed.json',JSON.stringify({destinations,packages,vehicles},null,2));
console.log(destinations.length+' destinations, '+packages.length+' packages, '+vehicles.length+' vehicle types');
