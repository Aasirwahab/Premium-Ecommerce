/* eslint-disable @next/next/no-img-element */
import { cdn, looks } from "./runway-data";

// Mobile-only row of story circles under the header; each opens one look in the runway.
export default function StoryRow({ onOpen }: { onOpen: (index: number) => void }) {
  return <nav className="story-row" aria-label="New arrivals">
    {looks.map((look, i) => <button key={i} onClick={() => onOpen(i)} aria-label={"Open look " + (i + 1) + ": " + look.title}>
      <span className="story-ring"><img src={cdn + look.image + ".webp?v=1792848434&width=240"} alt="" draggable={false} /></span>
      <small>New arrivals</small>
    </button>)}
  </nav>;
}
