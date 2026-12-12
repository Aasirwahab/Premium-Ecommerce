"use client";
import {useState} from "react";
import {catalog,type ProductId} from "./runway-data";
const ids=["greenBag","orangeBag","brownBag","greenBag","orangeBag","oliveBag","greenBag","orangeBag","brownBag"];
export default function BagsRail({onProduct}:{onProduct:(id:ProductId)=>void}){
 const [hover,H]=useState<number|null>(null);
 return <section className="bags-collection" aria-label="Bags collection"><div className="collection-label"><b>Bags</b><span/>Hang on the rail</div><div className="bags-window"><div className="bags-steel"><i/><i/></div><div className="bags-track" onMouseLeave={()=>H(null)}>{ids.map((id,i)=><button key={i} className={"bag-hanger "+(hover===i?"is-active":"")} onMouseEnter={()=>H(i)} onMouseLeave={()=>H(current=>current===i?null:current)} onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))H(i)}} onBlur={()=>H(current=>current===i?null:current)} onClick={()=>{H(null);onProduct(id)}} aria-label={"View "+catalog[id].name}><span className="bag-hook"/><span className="price-tag">$199</span><span role="img" aria-label={catalog[id].name} className={"bag-art-frame bag-color-"+id}><span className="bag-sprite bag-side"/><span className="bag-sprite bag-front"/></span></button>)}</div></div><div className="bag-caption" aria-live="polite">{hover===null?"":catalog[ids[hover]].name}</div><button className="bag-collection-button" onClick={()=>onProduct(ids[hover??0])}>Shop the Collection</button></section>;
}
