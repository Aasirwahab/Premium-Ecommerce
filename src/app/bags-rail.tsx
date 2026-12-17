"use client";
import {useRef,useState} from "react";
import ScrollDots from "./scroll-dots";
import {useInfiniteRail,usePhone} from "./infinite-rail";
import {useSwing} from "./use-swing";
import {type ProductId} from "./runway-data";
import {useCatalog} from "./catalog-context";
const ids=["greenBag","orangeBag","brownBag","greenBag","orangeBag","oliveBag","greenBag","orangeBag","brownBag"];
export default function BagsRail({onProduct}:{onProduct:(id:ProductId)=>void}){
 const catalog=useCatalog();
 const [hover,H]=useState<number|null>(null),windowRef=useRef<HTMLDivElement>(null);
 // Endless on phones, like the clothes rails; scrolling away turns the bag back.
 const loop=usePhone(),count=ids.length,shown=loop?[...ids,...ids,...ids]:ids;
 const rail=useInfiniteRail(windowRef,count,loop,()=>H(null));
 // Bags swing from their hooks; heavier than clothes, so a touch less.
 useSwing(windowRef,{item:".bag-hanger",tag:".price-tag",strength:.8});
 return <section className="bags-collection" aria-label="Bags collection"><div className="collection-label"><b>Bags</b><span/>Hang on the rail</div><div className="bags-window"><div className="bags-steel"><i/><i/></div><div className="rail-scroll" ref={windowRef}><div className="bags-track" onPointerLeave={e=>{if(e.pointerType==="mouse")H(null)}}>{shown.map((id,i)=>{const copy=loop&&(i<count||i>=count*2);return <button key={i} data-loop-item="" aria-hidden={copy||undefined} tabIndex={copy?-1:undefined} className={"bag-hanger "+(hover===i?"is-active":"")} onPointerEnter={e=>{if(e.pointerType==="mouse")H(i)}} onPointerLeave={e=>{if(e.pointerType==="mouse")H(current=>current===i?null:current)}} onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))H(i)}} onBlur={()=>H(current=>current===i?null:current)} onClick={()=>{if(window.matchMedia("(hover: none)").matches&&hover!==i){H(i);rail.centre(i);return;}H(null);onProduct(id)}} aria-label={"View "+catalog[id].name}><span className="bag-hook"/><span className="price-tag">{"$"+catalog[id].price}</span><span role="img" aria-label={catalog[id].name} className={"bag-art-frame bag-color-"+id}><span className="bag-sprite bag-side"/><span className="bag-sprite bag-front"/></span></button>})}</div></div></div><ScrollDots target={windowRef} count={count} loop={loop}/><div className="bag-caption" aria-live="polite">{hover===null?"":catalog[shown[hover%shown.length]].name}</div><button className="bag-collection-button" onClick={()=>onProduct(shown[(hover??0)%shown.length])}>Shop the Collection</button></section>;
}
