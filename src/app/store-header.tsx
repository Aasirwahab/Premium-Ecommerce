"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {useEffect,useRef,useState} from "react";
import {cdn,money} from "./runway-data";
import {imageUrl} from "./store-data";
import {useStoreProducts} from "./catalog-context";
import AccountPanel from "./account-panel";
function Icon({kind}:{kind:"search"|"account"|"bag"|"menu"}){return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{kind==="search"?<><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5m-2-19 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/></>:kind==="account"?<><circle cx="12" cy="7" r="3.5"/><path d="M4 21c0-9 16-9 16 0z"/></>:kind==="bag"?<><rect x="4" y="7" width="16" height="14" rx="3"/><path d="M9 8V4h6v4"/></>:<path d="M4 9h16M4 15h16"/>}</svg>}
export default function StoreHeader({count,onBag}:{count:number;onBag:()=>void}){
 const router=useRouter(),path=usePathname(),[panel,P]=useState<"search"|"account"|null>(null),[query,Q]=useState(""),[menu,M]=useState(false);
 const modal=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(panel)modal.current?.showModal();else modal.current?.close()},[panel]);
 const links=[["Home","/"],["Nike Orbit","/pages/nike-orbit"],["Hand Rail Pro","/pages/scene-rail"],["Runway","/pages/runway"],["Shoe Atelier","/pages/shoe-atelier"]];
 const {products}=useStoreProducts();
 const matches=products.filter(p=>p.title.toLowerCase().includes(query.trim().toLowerCase()));
 return <><header className="store-header"><button className="mobile-menu-button" aria-label="Toggle navigation" aria-expanded={menu} onClick={()=>M(!menu)}><Icon kind="menu"/></button><Link href="/" aria-label="Home"><img className="logo" src={cdn+"Logo_NIKE.svg?height=48&v=1789911219"} alt="Nike"/></Link><nav aria-label="Main navigation" className={menu?"mobile-open":""}><button className="mobile-menu-close" aria-label="Close navigation" onClick={()=>M(false)}>×</button>{links.map(([name,href])=><Link key={name} href={href} onClick={()=>M(false)} aria-current={path===href?"page":undefined}>{name}</Link>)}</nav><div className="store-actions"><button className="header-search" onClick={()=>P("search")} aria-label="Search"><Icon kind="search"/><span>Search</span></button><button onClick={()=>P("account")} aria-label="Account"><Icon kind="account"/></button><button className="header-bag" onClick={onBag} aria-label={"Open bag, "+count+" items"}><Icon kind="bag"/>{count>0&&<span>{count}</span>}</button></div></header>
 <dialog ref={modal} className="header-dialog" data-panel={panel??undefined} onClose={()=>P(null)} onClick={e=>{if(e.target===e.currentTarget)P(null)}}><div className="header-dialog-content"><button className="dialog-close" aria-label="Close panel" onClick={()=>P(null)}>×</button>{panel==="search"?<><h2>Find your next piece</h2><form role="search" onSubmit={e=>{e.preventDefault();P(null);router.push("/search?q="+encodeURIComponent(query.trim()))}}><input aria-label="Search products" placeholder="Search products" value={query} onChange={e=>Q(e.target.value)}/></form><div className="search-results">{matches.map(p=><Link key={p.handle} href={"/products/"+p.handle} onClick={()=>P(null)}><img src={imageUrl(p.images[0],120)} alt=""/><span>{p.title}</span><span>{money(p.price)}</span></Link>)}{query.trim()&&<Link className="search-all" href={"/search?q="+encodeURIComponent(query.trim())} onClick={()=>P(null)}>See all results for “{query.trim()}”</Link>}</div></>:panel==="account"&&<AccountPanel count={count} onBag={()=>{P(null);onBag()}} onClose={()=>P(null)}/>}</div></dialog></>
}
