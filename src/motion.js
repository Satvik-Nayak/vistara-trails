import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
gsap.registerPlugin(ScrollTrigger);
export function initMotion(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
 let lenis,tick;
 if(matchMedia('(pointer: fine)').matches){lenis=new Lenis({duration:1.1,smoothWheel:true,anchors:true});lenis.on('scroll',ScrollTrigger.update);tick=t=>lenis.raf(t*1000);gsap.ticker.add(tick);gsap.ticker.lagSmoothing(0)}
 const clean=[];
 const words=document.querySelectorAll('.hero-content .mask-word > span');
 if(words.length)gsap.fromTo(words,{yPercent:105},{yPercent:0,duration:.85,stagger:.06,ease:'power3.out',clearProps:'transform'});
 const hero=document.querySelector('.home-hero');
 if(hero&&!matchMedia('(pointer: coarse)').matches) {
   const content=hero.querySelector('.hero-content');
   gsap.to(content,{y:28,scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:true}});
 }
 if(matchMedia('(pointer:fine)').matches)document.querySelectorAll('.hero-content .btn,.nav-book').forEach(el=>{
   const move=e=>{const rect=el.getBoundingClientRect();gsap.to(el,{x:(e.clientX-rect.left-rect.width/2)*.15,y:(e.clientY-rect.top-rect.height/2)*.18,duration:.3,overwrite:'auto'})};
   const leave=()=>gsap.to(el,{x:0,y:0,duration:.4,ease:'power3.out'});
   el.addEventListener('pointermove',move);el.addEventListener('pointerleave',leave);clean.push(()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',leave)})
 });
 return ()=>{clean.forEach(f=>f());gsap.killTweensOf(words);ScrollTrigger.getAll().forEach(s=>s.kill());if(tick)gsap.ticker.remove(tick);lenis?.destroy()};
}
