import {handleAPI} from './api.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pages={'/':'Explore Karnataka With Vistara Trails','/destinations':'Destinations','/custom-trip':'Custom Trip Planner','/tour-packages':'Tour Packages','/tour-offers':'Tour Offers','/tour-offer-booking':'Tour Offer Enquiry','/vehicles':'Vehicle Booking','/vehicle-request':'Request Vehicle','/group-request':'Group Enquiry','/group-trips':'School & College Trips','/services':'Our Services','/about':'About Us','/contact':'Contact Us','/track':'Track Your Booking','/reviews':'Reviews & Feedback','/privacy':'Privacy & Booking Terms','/credits':'Photo Credits','/admin':'Administrator'};
const headers={'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"};
export async function handleRequest(req,env){
 const u=new URL(req.url),p=u.pathname.replace(/\/$/,'')||'/';
 if(p.startsWith('/api/')||p.startsWith('/media/'))return handleAPI(req,env);
 if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405});
 if(p==='/pre-trip-booking'||p==='/pre-trip-packages'||p.startsWith('/pre-trip-packages/')){const target=p==='/pre-trip-booking'?'/tour-offer-booking':p.replace('/pre-trip-packages','/tour-offers');return new Response(null,{status:308,headers:{Location:target+u.search,'Cache-Control':'public, max-age=300'}})}
 const base=env.PUBLIC_URL?.replace(/\/$/,'')||u.origin;
 if(p==='/robots.txt')return new Response('User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /track\nSitemap: '+base+'/sitemap.xml\n',{headers:{'Content-Type':'text/plain'}});
 if(p==='/sitemap.xml'){
  let paths=Object.keys(pages).filter(x=>!['/admin','/track','/tour-offer-booking'].includes(x));
  if(env.DB)for(const [table,prefix] of [['destinations','/destinations/'],['packages','/tour-packages/'],['pretrip_packages','/tour-offers/']]){const r=await env.DB.prepare('SELECT id FROM '+table+' WHERE active=1'+(table==='pretrip_packages'?" AND (departure_date='' OR departure_date>=date('now','+330 minutes'))":'')).bind().all();paths.push(...r.results.map(x=>prefix+x.id))}
  return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(x=>'<url><loc>'+esc(base+x)+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml'}});
 }
 if(p==='/_worker.js'||p==='/_routes.json')return new Response('Not found',{status:404});
 if(/\.[a-z0-9]+$/i.test(p)&&p!=='/index.html')return env.ASSETS.fetch(req);
 let title=pages[p],desc='Explore Karnataka with Vistara Trails. Custom trips, curated packages, vehicle and group enquiries from Ankola and Gokarna.',image='/photos/gokarna.webp',detail='';
 const m=p.match(/^\/(destinations|tour-packages|tour-offers)\/([a-z0-9-]+)$/);
 if(m&&env.DB){
  const table=m[1]==='destinations'?'destinations':m[1]==='tour-offers'?'pretrip_packages':'packages',row=await env.DB.prepare('SELECT * FROM '+table+' WHERE id=? AND active=1'+(table==='pretrip_packages'?" AND (departure_date='' OR departure_date>=date('now','+330 minutes'))":'')).bind(m[2]).first();
  if(row){title=row.name||row.kn||'Tour offer';desc=row.description||('Discover '+title+' and request a personalised quote.');image=row.image||image;detail='<h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p>'}
 }
 const response=await env.ASSETS.fetch(new Request(u.origin+'/index.html'));
 let html=await response.text(),actualTitle=(title||'Page not found')+' | Vistara Trails';
 html=html.replace(/<title>.*?<\/title>/,()=>'<title>'+esc(actualTitle)+'</title>').replace('<!--SEO-->',()=>'<meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+esc(base+p)+'"><meta property="og:title" content="'+esc(actualTitle)+'"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:image" content="'+esc(base+image)+'"><meta property="og:url" content="'+esc(base+p)+'">'+(!title||['/admin','/track','/tour-offer-booking'].includes(p)?'<meta name="robots" content="noindex,nofollow">':'')).replace('<!--DETAIL-->',()=>'<noscript>'+detail+'<p>Enable JavaScript to use the interactive trip planner and booking service.</p></noscript>');
 return new Response(html,{status:title?200:404,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache',...headers}});
}
export default {fetch:handleRequest};
