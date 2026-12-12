# Runway reference research

## Shoe orbit

Visual refinement: downloaded seven original numbered shoe assets into public/products/orbit-reference-1.png through orbit-reference-7.png. Sequence now follows assets 1/3/2/5/4/7/6 rather than repeating three images, including the screenshot's black suede sneaker at position six and black/white Jordan at position four. Updated coordinates from screenshot landmarks, added interpolated arc positions, SVG guide curves, narrowed title typography, tightened original image framing, and reference-sized wheel/size grid. Sizes begin unselected. Original homepage markup remains behind connection verification, so exact asset-to-product naming follows previously observed reference labels.

Added the screenshot's shoe carousel after the bags rail, with seven selectable positions repeating the three verified catalog products. The mechanical wheel supports continuous range dragging and snapping, previous/next, arrow keys and Home/End. The shoe stage supports pointer dragging and horizontal trackpad movement. Size choices 40–46 are saved per product and passed into the existing quick view and local bag. Native Chrome accessibility verified that setting the wheel to position six updates the counter to 06/07 and title to Tatum 5 Orbit. Desktop/mobile CSS is provided; precise visual matching and the remaining screenshot-specific shoe colorways still need reference assets. Full reference browser automation was unavailable during this change.

## Homepage and header

Inspected the live homepage on December 12, 2026. Added its 15-piece hanging rail above the runway on /, with side-to-forward hover transitions, price tags, curved steel rail, selected product caption, and full-screen garment quick view with size selection and shared-bag add. The standalone /pages/runway route retains the runway without the homepage hero. Reference rail images are served by the reference CDN; the available blazer face currently shows its back print. Front/back switching is not implemented for garments without verified back images.

Header now has all five navigation labels, search overlay filtering the local catalog, account panel, bag icon and count, and mobile navigation. Orbit and Shoe Atelier links currently go to the existing Shoes section; Hand Rail Pro goes to the homepage rail. Account authentication and checkout require backend integration. Verified desktop garment selection, size-L hoodie add, search filtering and 390px mobile navigation without document overflow.

## Outfit correction

The user requested that merchandise match the visible clothing rather than reproduce the demo's unrelated placeholder products. All six looks now use consistent top/trousers/shoes slots, descriptive garment names, and crops of the model's actual outfit. These are local demonstration products with placeholder pricing (top $199, trousers $199, shoes $149), not verified Shopify inventory. Trouser pickers use waist sizes. Bag identities are unique per outfit garment. Mouse dragging and hover View/Explore cues have been added. Exact standalone product photography would require source assets for the real garments.

Source: https://nike-makknzjs.myshopify.com/pages/runway and the supplied 18-second recording.

Observed: six transparent model images arranged in a center-focused carousel with blurred neighboring models. Numbered navigation, previous/next, autoplay, swipe and arrow-key affordances. Opening a look isolates the model, reveals numbered product hotspots and a close control. The product rail expands to expose variant radios and Add to bag. Shoe sizes are 40–46. Three products total $547; the advertised 10% bundle total is $492.30. A Shoes collection follows the runway.

The current live demo has a dark stage and Winter 2026 title. This implementation follows the recording's white styling and uses individual live-demo images rather than playing a recording of the UI.

Implemented carousel, detail mode, hotspots, product size choices, session bag, removal, quantities, and computed bundle totals. All six looks now use the exact product associations read from the reference rail. Product identity and sizes remain stable when switching looks. Add-to-bag collapses the picker and shows a checkmark and bag notification, as in the recording. Assets currently use the reference CDN. Shopify checkout and persistent cart storage are not connected.

Verified all six assortments in the browser; verified size-L Sweatshirt Plus survives switching to look six and adding its Hoodie/Luka 5/Tshirt bundle ($691.30 combined subtotal). Tested mobile at 390 × 844: hotspot opens the correct picker and scrolls it into view with no horizontal overflow. Mobile layout is adapted from the desktop interaction, rather than claimed as a pixel-exact reference mobile copy.

Use pnpm dev, pnpm lint, pnpm exec tsc --noEmit and pnpm build.
