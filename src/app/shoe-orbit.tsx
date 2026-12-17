"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import {useRef,useState} from "react";
import {bag} from "./bag-store";
import {money,type ProductId} from "./runway-data";
import {useCatalog,useStoreProducts} from "./catalog-context";
const shoes:ProductId[]=Array.from({length:7},(_,index)=>"orbit-shoe-"+index);
const wrap=(value:number)=>(value%shoes.length+shoes.length)%shoes.length;
// Positions measured from the reference: a shallow upper arc with two shoes descending left.
const orbitStops=[
 {d:-3,x:36,y:118,s:.18,r:-25},
 {d:-2,x:41,y:85,s:.27,r:-22},
 {d:-1,x:49,y:57,s:.64,r:-14},
 {d:0,x:60,y:34,s:1,r:0},
 {d:1,x:73,y:22,s:.64,r:10},
 {d:2,x:87,y:24,s:.3,r:16},
 {d:3,x:101,y:33,s:.24,r:22},
 {d:4,x:110,y:52,s:.18,r:30},
];
// Phones (from the mobile recording): x is % of the section width, y is % of its height. The current shoe sits
// under the title, earlier shoes step down an arc to the lower left, and the next one peeks in at the top right.
const mobileStops=[
 {d:-3,x:-14,y:84,s:.2,r:-28},
 {d:-2,x:19,y:74.5,s:.3,r:-20},
 {d:-1,x:30,y:52,s:.63,r:-12},
 {d:0,x:54,y:36,s:1,r:0},
 {d:1,x:89,y:25,s:.68,r:10},
 {d:2,x:112,y:22,s:.4,r:16},
 {d:3,x:125,y:25,s:.3,r:22},
 {d:4,x:130,y:30,s:.2,r:30},
];
function orbitPoint(delta:number,stops=orbitStops){
 const lower=stops.findLast(point=>point.d<=delta)||stops[0];
 const upper=stops.find(point=>point.d>delta)||stops[stops.length-1];
 const t=upper.d===lower.d?0:(delta-lower.d)/(upper.d-lower.d);
 return {x:lower.x+(upper.x-lower.x)*t,y:lower.y+(upper.y-lower.y)*t,s:lower.s+(upper.s-lower.s)*t,r:lower.r+(upper.r-lower.r)*t};
}
export default function ShoeOrbit({onDetails}:{onDetails:(id:ProductId,size:string)=>void}){
 const catalog=useCatalog(),{byTitle:productByTitle}=useStoreProducts();
 const [position,P]=useState(1),[dragging,D]=useState(false),[sizes,S]=useState<Record<string,string>>({}),[added,setAdded]=useState<{id:ProductId;size:string}|null>(null);
 // As on the reference: tapping a size adds that pair straight to the bag and confirms it under the sizes.
 function addSize(shoe:ProductId,size:string){S(v=>({...v,[shoe]:size}));bag.add([{id:productByTitle(catalog[shoe].name)?.catalogId??shoe,size}],{quiet:true});setAdded({id:shoe,size});}
 const start=useRef<{x:number;position:number}|null>(null),moved=useRef(false),wheelTime=useRef(0);
 const index=wrap(Math.round(position)),id=shoes[index],product=catalog[id],size=sizes[id];
 function choose(value:number){P(Math.round(value));}
 return <section className={"shoe-orbit "+(dragging?"orbit-dragging":"")} id="shoe-orbit" aria-label="Shoe orbit collection">
  <div className="orbit-info" aria-live="polite"><p className="orbit-count">{String(index+1).padStart(2,"0")} / 07</p><h2 key={index}>{product.name}</h2><p className="orbit-price">{money(product.price)}</p><button className="orbit-details" onClick={()=>onDetails(id,size||"40")}>View details <span>⟶</span></button></div>
  <div className="orbit-stage" onWheel={e=>{if(Math.abs(e.deltaX)<8||Date.now()-wheelTime.current<300)return;wheelTime.current=Date.now();choose(position+(e.deltaX>0?1:-1));}}
   onPointerDown={e=>{if(e.button!==0)return;start.current={x:e.clientX,position};moved.current=false;}}
   onPointerMove={e=>{if(!start.current)return;const dx=e.clientX-start.current.x;if(Math.abs(dx)>6){moved.current=true;D(true);if(!e.currentTarget.hasPointerCapture(e.pointerId)){try{e.currentTarget.setPointerCapture(e.pointerId)}catch{/* pointer already gone */}}}P(start.current.position-dx/(window.matchMedia("(max-width: 700px)").matches?120:180));}}
   onPointerUp={e=>{if(!start.current)return;start.current=null;D(false);choose(position);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}
   onPointerCancel={()=>{start.current=null;D(false);choose(position);}}
   onClickCapture={e=>{if(moved.current){e.preventDefault();e.stopPropagation();moved.current=false;}}}
   onDragStart={e=>e.preventDefault()}>
   <svg className="orbit-guide" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path d="M390 1040 C405 870 430 700 490 570 C535 465 555 382 600 340 C646 262 685 208 730 220 C790 216 835 220 870 240 C940 272 990 306 1040 365"/><path className="orbit-guide-inner" d="M500 1080 C535 800 595 546 730 465 C840 370 945 398 1040 548"/></svg>
   <svg className="orbit-guide orbit-guide-phone" viewBox="0 0 1000 1730" preserveAspectRatio="none" aria-hidden="true"><path d="M180 1660 C190 1300 330 1020 520 760 C660 580 820 470 1020 420"/><path className="orbit-guide-inner" d="M430 1740 C470 1360 680 1060 1020 900"/></svg>
   {shoes.map((shoe,i)=>{const delta=wrap(i-position+3.5)-3.5;const selected=i===index;const point=orbitPoint(delta),phone=orbitPoint(delta,mobileStops);return <button key={i} className={"orbit-shoe "+(selected?"is-selected":"")} aria-label={"Select shoe "+(i+1)+": "+catalog[shoe].name} aria-pressed={selected} onClick={()=>choose(position+delta)} style={{"--x":point.x+"%","--y":point.y+"%","--tf":"translate(-50%,-50%) scale("+point.s+") rotate("+point.r+"deg)","--mx":phone.x+"%","--my":phone.y+"%","--mtf":"translate(-50%,-50%) scale("+phone.s+") rotate("+phone.r+"deg)",zIndex:10-Math.round(Math.abs(delta)*2),opacity:Math.abs(delta)>3.3?0:1} as React.CSSProperties}>
    <img src={catalog[shoe].image} alt={catalog[shoe].name} draggable={false}/></button>})}
  </div>
  <div className="orbit-size-picker" role="group" aria-label={"Shoe size for "+product.name}>{product.sizes.map(s=><button key={s} className={s===size?"selected":""} aria-pressed={s===size} onClick={()=>addSize(id,s)}>{s}</button>)}</div>
  {added?.id===id&&<p className="orbit-added" role="status"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="#e5532d"/><path d="m5 9.2 2.6 2.5L13 6.4" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg><span>{product.name}, {added.size} added to bag</span><Link href="/cart">View bag</Link></p>}
  <div className="orbit-wheel-control"><span className="wheel-marker" aria-hidden="true"/><div className="orbit-wheel-track" style={{"--wheel-position":position*36+"px"} as React.CSSProperties}>
   <input type="range" min="0" max="6" step="0.01" value={wrap(position)} aria-label="Drag the wheel" aria-valuetext={(index+1)+" of 7: "+product.name}
    onChange={e=>{D(true);P(Number(e.target.value))}} onPointerUp={()=>{D(false);choose(position)}} onPointerCancel={()=>{D(false);choose(position)}} onKeyDown={e=>{if(e.key==="ArrowRight"||e.key==="ArrowUp"){e.preventDefault();choose(position+1)}if(e.key==="ArrowLeft"||e.key==="ArrowDown"){e.preventDefault();choose(position-1)}if(e.key==="Home"){e.preventDefault();choose(0)}if(e.key==="End"){e.preventDefault();choose(6)}}}/>
   </div><div className="wheel-caption"><button aria-label="Previous shoe" onClick={()=>choose(position-1)}>01</button><span>Drag the wheel</span><button aria-label="Next shoe" onClick={()=>choose(position+1)}>07</button></div>
  </div>
 </section>
}
