"use client";
/* eslint-disable @next/next/no-img-element */
import {useEffect,useRef,useState} from "react";
import {catalog,cdn,money,type ProductId} from "./runway-data";
export const railItems=[
 {id:"blazer",side:"2610071515248388.webp?height=640&v=1792065611",front:"2610071514492742.webp?height=640&v=1792065606"},
 {id:"hoodie",side:"2610071514447647.webp?height=640&v=1792065701",front:"2610071514403809.webp?height=640&v=1792065704"},
 {id:"blackHoodie",side:"2610071101516777.webp?height=640&v=1792065529",front:"2610071101472773.webp?height=640&v=1792065527"},
 {id:"sweatshirt",side:"2610071517384792.webp?height=640&v=1792066083",front:"2610071517318112.webp?height=640&v=1792066085"},
 {id:"sweatshirtPlus",side:"2610071517049148.webp?height=640&v=1792066000",front:"2610071516592552.webp?height=640&v=1792065999"},
 {id:"tshirt",side:"2610071516549024.webp?height=640&v=1792065933",front:"2610071515314737.webp?height=640&v=1792065932"},
];
const heroSequence=[0,1,2,3,4,5,1,0,1,3,0,4,1,0,4];
export default function HomeRail({onAdd,straight=false}:{onAdd:(id:ProductId,size:string)=>void;straight?:boolean}){
 const sequence=straight?[2,0,1,3,4,5,2,1,3,4]:heroSequence;
 const [active,A]=useState<number|null>(null),[focus,F]=useState<number|null>(null),[size,S]=useState("S");
 const dialog=useRef<HTMLDialogElement>(null);
 const item=railItems[sequence[focus??active??0]], product=catalog[item.id];
 useEffect(()=>{if(focus!==null)dialog.current?.showModal();else dialog.current?.close()},[focus]);
 useEffect(()=>{
  if(focus===null)return;
  const previous=document.body.style.overflow;
  document.body.style.overflow="hidden";
  return()=>{document.body.style.overflow=previous;};
 },[focus]);
 return <section className={"home-rail "+(straight?"straight-collection":"")} id={straight?"streetwear-collection":"collection"} aria-label={straight?"Streetwear collection":"New collection"}>
  <div className="collection-label"><b>New collection</b><span/>Premium streetwear</div>
  <div className="hanging-window"><svg className="steel-rail" viewBox="0 0 1800 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id={straight?"steel-straight":"steel"} x2="0" y2="1"><stop stopColor="#e2e3e3"/><stop offset=".5" stopColor="#979b9e"/><stop offset="1" stopColor="#d8d9d9"/></linearGradient></defs><path d={straight?"M0 15 H1800":"M-20 15 Q900 100 1820 15"} fill="none" stroke={straight?"url(#steel-straight)":"url(#steel)"} strokeWidth="10"/>{straight&&<><rect width="44" height="32" fill="#b7b9b8"/><rect x="1756" width="44" height="32" fill="#b7b9b8"/></>}</svg>
   <div className="hanging-track" onMouseLeave={()=>A(null)}>{sequence.map((index,i)=>{const piece=railItems[index];return <button key={i} className={"hanging-piece "+(active===i?"is-active":"")} style={{"--drop":(1-Math.pow((i-7)/7,2))*24+"px"} as React.CSSProperties} onMouseEnter={()=>A(i)} onMouseLeave={()=>A(current=>current===i?null:current)} onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))A(i)}} onBlur={()=>A(current=>current===i?null:current)} onClick={()=>{F(i);S("S");A(null)}} aria-label={"View "+catalog[piece.id].name+" on hanger"}>
    <span className="hanger-wire"/><img className="piece-side" src={cdn+piece.side} alt={catalog[piece.id].name+" side view"} draggable={false}/><img className="piece-front" src={cdn+piece.front} alt="" draggable={false}/><span className="price-tag">$199</span>
   </button>})}</div>
  </div>
  <div className="collection-bottom"><div className="selected-piece" aria-live="polite">{active===null?<p className="rail-idle-hint">Hover a piece · click to look closer</p>:<><strong>{catalog[railItems[sequence[active]].id].name}</strong><p>$199.00</p></>}</div><div className="collection-copy"><h2>Crafted in heavyweight fleece.<br/>Cut oversized. Made to last.</h2><a href="#runway">Shop the Collection <span>⟶</span></a></div></div>
  <dialog ref={dialog} className="garment-dialog" aria-label={product.name+" details"} onClose={()=>{F(null);A(null)}} onClick={e=>{if(e.target===e.currentTarget)F(null)}}>
   <button className="garment-close" onClick={()=>F(null)} aria-label="Close garment details">Close ×</button><div className="garment-detail"><div className="garment-preview"><img src={cdn+item.front} alt={product.name}/></div><div className="garment-info"><small>{String((focus??0)+1).padStart(2,"0")} / 15</small><h2>{product.name}</h2><p>{money(product.price)}</p><p className="garment-note">A closer look at the collection.</p><div className="sizes" role="group" aria-label="Garment size">{product.sizes.map(s=><button key={s} className={size===s?"selected":""} aria-pressed={size===s} onClick={()=>S(s)}>{s}</button>)}</div><button className="black" onClick={()=>{onAdd(item.id,size);F(null)}}>Add to bag</button><button className="continue-collection" onClick={()=>F(null)}>Continue exploring the collection ⟶</button></div></div>
  </dialog>
 </section>
}
