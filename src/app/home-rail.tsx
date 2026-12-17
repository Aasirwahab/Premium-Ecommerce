"use client";
/* eslint-disable @next/next/no-img-element */
import {useEffect,useRef,useState} from "react";
import {flushSync} from "react-dom";
import {cdn,money,type ProductId} from "./runway-data";
import {useCatalog} from "./catalog-context";
import ScrollDots from "./scroll-dots";
import {useInfiniteRail,usePhone} from "./infinite-rail";
import {useSwing} from "./use-swing";
export const railItems=[
 {id:"blazer",side:"2610071515248388.webp?height=640&v=1792065611",front:"2610071514560224.webp?height=640"},
 {id:"hoodie",side:"2610071514447647.webp?height=640&v=1792065701",front:"2610071514403809.webp?height=640&v=1792065704"},
 {id:"blackHoodie",side:"2610071101516777.webp?height=640&v=1792065529",front:"2610071101472773.webp?height=640&v=1792065527"},
 {id:"sweatshirt",side:"2610071517384792.webp?height=640&v=1792066083",front:"2610071517318112.webp?height=640&v=1792066085"},
 {id:"sweatshirtPlus",side:"2610071517049148.webp?height=640&v=1792066000",front:"2610071516592552.webp?height=640&v=1792065999"},
 {id:"tshirt",side:"2610071516549024.webp?height=640&v=1792065933",front:"2610071515314737.webp?height=640&v=1792065932"},
];
const heroSequence=[0,1,2,3,4,5,1,0,1,3,0,4,1,0,4];
export default function HomeRail({onAdd,straight=false,shopHref="/collections/all",className=""}:{onAdd:(id:ProductId,size:string)=>void;straight?:boolean;shopHref?:string;className?:string}){
 const catalog=useCatalog();
 const sequence=straight?[2,0,1,3,4,5,2,1,3,4]:heroSequence;
 const [active,A]=useState<number|null>(null),[focus,F]=useState<number|null>(null),[size,S]=useState("S"),[face,V]=useState<"front"|"side">("front");
 const dialog=useRef<HTMLDialogElement>(null),windowRef=useRef<HTMLDivElement>(null),releaseTimer=useRef(0);
 // On phones the rail is endless: three copies, kept centred on the middle one.
 const loop=usePhone(),count=sequence.length,shown=loop?[...sequence,...sequence,...sequence]:sequence;
 const item=railItems[shown[(focus??active??0)%shown.length]], product=catalog[item.id];
 const morphName=straight?"garment-straight":"garment-hero";
 useEffect(()=>{const d=dialog.current;if(!d)return;if(focus!==null){if(!d.open)d.showModal()}else if(d.open)d.close()},[focus]);
 useEffect(()=>()=>clearTimeout(releaseTimer.current),[]);
 const touch=()=>window.matchMedia("(hover: none)").matches;
 // Zoom between the hanging piece and the detail view where the browser supports View Transitions.
 function morph(update:()=>void,after?:()=>void){
  const doc=document as Document&{startViewTransition?:(callback:()=>void)=>unknown};
  if(doc.startViewTransition&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches)doc.startViewTransition(()=>{flushSync(update);after?.()});
  else{update();after?.()}
 }
 // Scrolling away from a turned piece turns it back, as in the reference.
 const rail=useInfiniteRail(windowRef,count,loop,()=>{if(focus===null)A(null)});
 // Garments swing from their hangers when the rail moves or you brush past them.
 useSwing(windowRef,{item:".hanging-piece",tag:".price-tag"});
 function open(i:number){clearTimeout(releaseTimer.current);morph(()=>{A(i);F(i);S("S");V("front")},()=>{if(!dialog.current?.open)dialog.current?.showModal()})}
 function close(){morph(()=>F(null),()=>dialog.current?.close())}
 // After closing, a touched piece stays facing you briefly, then turns back to the rail.
 function release(){clearTimeout(releaseTimer.current);if(touch())releaseTimer.current=window.setTimeout(()=>A(null),900);else A(null)}
 useEffect(()=>{
  if(focus===null)return;
  const previous=document.body.style.overflow;
  document.body.style.overflow="hidden";
  return()=>{document.body.style.overflow=previous;};
 },[focus]);
 return <section className={"home-rail "+(straight?"straight-collection ":"")+className} id={straight?"streetwear-collection":"collection"} aria-label={straight?"Streetwear collection":"New collection"}>
  <div className="collection-label"><b>New collection</b><span/>Premium streetwear</div>
  <div className="hanging-window"><svg className="steel-rail" viewBox="0 0 1800 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id={straight?"steel-straight":"steel"} x2="0" y2="1"><stop stopColor="#e2e3e3"/><stop offset=".5" stopColor="#979b9e"/><stop offset="1" stopColor="#d8d9d9"/></linearGradient></defs><path d={straight?"M0 15 H1800":"M-20 15 Q900 100 1820 15"} fill="none" stroke={straight?"url(#steel-straight)":"url(#steel)"} strokeWidth="10"/>{straight&&<><rect width="44" height="32" fill="#b7b9b8"/><rect x="1756" width="44" height="32" fill="#b7b9b8"/></>}</svg>
   <div className="rail-scroll" ref={windowRef}><div className="hanging-track" onPointerLeave={e=>{if(e.pointerType==="mouse")A(null)}}>{shown.map((index,i)=>{const piece=railItems[index],copy=loop&&(i<count||i>=count*2);return <button key={i} data-loop-item="" aria-hidden={copy||undefined} tabIndex={copy?-1:undefined} className={"hanging-piece "+(active===i?"is-active":"")} style={{"--drop":(1-Math.pow((i%count-7)/7,2))*24+"px"} as React.CSSProperties} onPointerEnter={e=>{if(e.pointerType==="mouse")A(i)}} onPointerLeave={e=>{if(e.pointerType==="mouse")A(current=>current===i?null:current)}} onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))A(i)}} onBlur={()=>A(current=>current===i?null:current)} onClick={()=>{if(touch()&&active!==i){clearTimeout(releaseTimer.current);A(i);rail.centre(i);return;}open(i)}} aria-label={"View "+catalog[piece.id].name+" on hanger"}>
    <span className="hanger-wire"/><img className="piece-side" src={cdn+piece.side} alt={catalog[piece.id].name+" side view"} draggable={false}/><img className="piece-front" src={cdn+piece.front} alt="" draggable={false} style={{viewTransitionName:focus===null&&active===i?morphName:undefined}}/><span className="price-tag">{"$"+catalog[piece.id].price}</span>
   </button>})}</div></div>
  </div>
  {straight&&<ScrollDots target={windowRef} count={count} loop={loop}/>}<div className="collection-bottom"><div className="collection-left"><div className="selected-piece" aria-live="polite">{active===null?<p className="rail-idle-hint"><span className="hint-hover">Hover a piece · click to look closer</span><span className="hint-touch">Tap a piece to turn it · tap again to look closer</span></p>:<><strong>{catalog[railItems[shown[active%shown.length]].id].name}</strong><p>{money(catalog[railItems[shown[active%shown.length]].id].price)}</p></>}</div>{!straight&&<ScrollDots target={windowRef} count={count} variant="line" loop={loop}/>}</div><div className="collection-copy"><h2>Crafted in heavyweight fleece.<br/>Cut oversized. Made to last.</h2><a href={shopHref}>Shop the Collection <span>⟶</span></a></div></div>
  <dialog ref={dialog} className="garment-dialog" aria-label={product.name+" details"} onClose={()=>{F(null);release()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
   <button className="garment-close" onClick={close} aria-label="Close garment details">Close ×</button><div className="garment-detail"><div className="garment-preview"><img src={cdn+(face==="front"?item.front:item.side)} alt={product.name+(face==="front"?"":" side view")} style={{viewTransitionName:focus!==null?morphName:undefined}}/></div><div className="garment-info"><small>{String((focus??0)%count+1).padStart(2,"0")} / {String(count).padStart(2,"0")}</small><h2>{product.name}</h2><p>{money(product.price)}</p><div className="garment-tabs" role="group" aria-label="View">{(["front","side"] as const).map(v=><button key={v} aria-pressed={face===v} onClick={()=>V(v)}>{v==="front"?"Front":"Side"}</button>)}</div><p className="garment-note">A closer look at the collection.</p><small className="garment-size-label">Size</small><div className="sizes" role="group" aria-label="Garment size">{product.sizes.map(s=><button key={s} className={size===s?"selected":""} aria-pressed={size===s} onClick={()=>S(s)}>{s}</button>)}</div><button className="black" onClick={()=>{onAdd(item.id,size);close()}}>Add to bag</button><button className="continue-collection" onClick={close}>Continue exploring the collection ⟶</button></div></div>
  </dialog>
 </section>
}
