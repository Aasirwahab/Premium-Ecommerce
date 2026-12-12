// Size charts shared by the product page and the size guide page.
export function SizeTable({ type }: { type: "Clothing" | "Shoes" }) {
  return type === "Shoes"
    ? <table className="size-table"><caption>Shoes (EU)</caption><thead><tr><th>EU</th><th>UK</th><th>US</th><th>Foot length</th></tr></thead><tbody>
      {[["40", "6", "7", "25 cm"], ["41", "7", "8", "26 cm"], ["42", "8", "9", "26.5 cm"], ["43", "9", "10", "27.5 cm"], ["44", "9.5", "10.5", "28 cm"], ["45", "10.5", "11.5", "29 cm"], ["46", "11", "12", "29.5 cm"]].map(row => <tr key={row[0]}>{row.map(cell => <td key={cell}>{cell}</td>)}</tr>)}
    </tbody></table>
    : <table className="size-table"><caption>Clothing (relaxed fit)</caption><thead><tr><th>Size</th><th>Chest</th><th>Length</th><th>Sleeve</th></tr></thead><tbody>
      {[["S", "112 cm", "70 cm", "60 cm"], ["M", "118 cm", "72 cm", "61 cm"], ["L", "124 cm", "74 cm", "62 cm"], ["XL", "130 cm", "76 cm", "63 cm"]].map(row => <tr key={row[0]}>{row.map(cell => <td key={cell}>{cell}</td>)}</tr>)}
    </tbody></table>;
}
