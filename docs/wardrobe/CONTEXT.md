# Wardrobe Lab

A private Lab at `/labs/wardrobe` recording what the Site Admin owns and where each piece lives. Decision record: [ADR 0014](../adr/0014-wardrobe-private-storage.md).

## Language

- **Item** — one piece of clothing, pair of shoes or accessory.
- **Place** — where Items live. A tree: **Room** → **Unit** (wardrobe, drawer unit) → **Compartment** (shelf, drawer, rail, hooks, box).
- **Status** — `stored` (in its Place), `wash`, `lent` or `packed`. Status never changes the Place, so an Item has somewhere to return to.
- **Cut-out** — an Item photo with the background removed, in the browser.
- **To check** — an Item whose suggested details the Site Admin has not yet saved.

## Releases

1. Inventory (this release).
2. 3D room.
3. Outfits and mannequin.
4. What to wear today.
5. AI try-on and image generation.

## How it works

- Records: `WardrobePlace` and `WardrobeItem` in Amplify Data. Images: the `wardrobeImages` bucket.
- Background removal runs on the device with `public/models/u2netp.onnx` and ONNX Runtime Web.
- `startWardrobeAssist` invokes the `wardrobe-assist` function asynchronously to suggest details (Claude on Bedrock) or to fetch pictures from a pasted link. The browser polls `jobs/{jobId}.json`.
- Code: rules in `src/lib/wardrobe/`, screens in `src/components/sections/labs/wardrobe/`.

## Local development

`NEXT_PUBLIC_WARDROBE_DEMO=1 npm run dev` uses an in-memory store with made-up data and no sign-in. It is ignored in production builds. Tagging returns a fixed suggestion and links cannot be fetched.
