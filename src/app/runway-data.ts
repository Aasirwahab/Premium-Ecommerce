export const cdn = "https://nike-makknzjs.myshopify.com/cdn/shop/files/";
const clothing = ["S", "L", "M", "XL"];
const footwear = ["40", "41", "42", "43", "44", "45", "46"];
const legacyCatalog = {
  blazer: { name: "Blazzer", price: 199, image: "2610071514492742.webp?v=1792065606", sizes: clothing, kind: "Size" },
  jordan: { name: "Air Jordan 12 Retro", price: 149, image: "2.png?v=1792493528", sizes: footwear, kind: "Shoe size" },
  tshirt: { name: "Tshirt", price: 199, image: "2610071515314737.webp?v=1792065932", sizes: clothing, kind: "Size" },
  sweatshirt: { name: "Sweatshirt", price: 199, image: "2610071517318112.webp?v=1792066085", sizes: clothing, kind: "Size" },
  orbit: { name: "Tatum 5 Orbit", price: 149, image: "1.png?v=1792493527", sizes: footwear, kind: "Shoe size" },
  blackHoodie: { name: "Hoodie Black", price: 199, image: "2610071101472773.webp?v=1792065527", sizes: clothing, kind: "Size" },
  sweatshirtPlus: { name: "Sweatshirt Plus", price: 199, image: "2610071516592552.webp?v=1792065999", sizes: clothing, kind: "Size" },
  hoodie: { name: "Hoodie", price: 199, image: "2610071514403809.webp?v=1792065704", sizes: clothing, kind: "Size" },
  luka: { name: "Luka 5", price: 149, image: "4.png?v=1792493527", sizes: footwear, kind: "Shoe size" },
};
export type Product = {name:string;price:number;image:string;sizes:string[];kind:string;crop?: "top" | "trousers" | "shoes";sprite?:{column:number;row:number}};
export const catalog: Record<string, Product> = {...legacyCatalog};
[1,3,2,5,4,7,6].forEach((asset,index)=>{catalog["orbit-shoe-"+index]={name:["Air Jordan 12 Retro","Luka 5","Tatum 5 Orbit","Air Jordan 12 Retro","Luka 5","Tatum 5 Orbit","Luka 5"][index],price:149,image:"/products/orbit-reference-"+asset+".png",sizes:footwear,kind:"Shoe size"}});
["greenBag","orangeBag","brownBag","oliveBag"].forEach((id,index)=>{catalog[id]={name:["Emerald leather bucket bag","Orange leather shoulder bag","Brown leather shoulder bag","Olive leather shoulder bag"][index],price:199,image:"/products/bag-views.png",sizes:["One size"],kind:"Size",sprite:{column:index,row:1}}});
export type ProductId = string;
const outfits = [
  ["Charcoal crewneck sweater", "Indigo relaxed-fit jeans", "Grey running sneakers"],
  ["White oversized T-shirt", "Washed denim wide-leg jeans", "Black and cream sneakers"],
  ["Olive ribbed sweater", "Brown relaxed-fit trousers", "Brown leather shoes"],
  ["Black oversized T-shirt", "Light-wash wide-leg jeans", "White low-top sneakers"],
  ["Brown crewneck sweater", "Charcoal wide-leg jeans", "Black leather shoes"],
  ["Grey oversized sweatshirt", "Light-wash relaxed-fit jeans", "White sneakers"],
];
outfits.forEach((outfit, look) => outfit.forEach((name, slot) => {
  catalog["look-" + look + "-" + slot] = {
    name, price: slot === 2 ? 149 : 199,
    image: "/products/outfit-products.png",
    sizes: slot === 2 ? footwear : slot === 1 ? ["28","30","32","34","36","38"] : clothing,
    kind: slot === 2 ? "Shoe size" : slot === 1 ? "Waist size" : "Size",
    sprite: {column:slot,row:look},
  };
}));
export const looks: { image: number; title: string; products: ProductId[] }[] = [
  { image: 1, title: "The City Edit", products: ["jordan", "tshirt", "sweatshirt"] },
  { image: 5, title: "Gallery Opening", products: ["orbit", "blackHoodie", "tshirt"] },
  { image: 4, title: "Gallery Opening", products: ["sweatshirtPlus", "orbit", "tshirt"] },
  { image: 6, title: "Studio Day", products: ["blackHoodie", "jordan", "tshirt"] },
  { image: 3, title: "Studio Day", products: ["sweatshirt", "orbit", "tshirt"] },
  { image: 2, title: "Studio Day", products: ["hoodie", "luka", "tshirt"] },
];
// The demo catalog contains unrelated placeholders. Match visible garments instead.
looks.forEach((look, index) => { look.products = [0,1,2].map(slot => "look-" + index + "-" + slot); });
export const money = (value: number) => "$" + value.toFixed(2);
