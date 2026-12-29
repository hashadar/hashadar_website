# Wardrobe content lives only in private, sign-in-only storage

The Wardrobe Lab ([CONTEXT](../wardrobe/CONTEXT.md)) describes the inside of the Site Admin's home. This repository is public.

- **Nothing about the room or the clothes goes in the repo.** Places, Items, measurements, photos and (later) room models live in Amplify Data and the authenticated-only `wardrobeImages` bucket. Tests and demo data are made up.
- **Background removal runs on the device**, so it needs no third-party service.
- **Tagging stays inside the AWS account** (Claude on Bedrock).
- **Fetching a pasted link** is the one place the backend calls an arbitrary address. It allows only public `https` hosts, re-checks every redirect and the resolved address, and caps time and size.
- **Private Lab, not indexed.** Every page is `noindex, nofollow` and the Lab is absent from the sitemap.

Rejected: a server-side background removal service (cost and another place holding photos); committing layout data as JSON (public repo).
