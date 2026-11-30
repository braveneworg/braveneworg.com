<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A WebP upload is not stored as it was sent

**Date:** 2026-11-30
**Category:** payload

## What happened

ncpsweb.com had a new design, and the owner asked for its two screenshots in
the seed to be replaced, "optimized for target sizes". The phone capture is
flat colour and type, so it was saved as a lossless WebP: 75 KB, smaller
than any lossy setting and exact. A spec held the file to 100 KB, the gate
was green, and the encoding was called done.

The throwaway seed that the end-to-end run needs was then read back from the
database, for another reason (that the new file names had landed):

```
ncpsweb-phone-2026-11-30.webp   filesize: 115292
```

The file in `src/seed/media/` was 75,460 bytes. What the site would have
served from was a different file: 53% larger, and lossy.

## Why

`node_modules/payload/dist/uploads/generateFileData.js` runs an upload
through sharp when the collection has `resizeOptions`, `formatOptions` or
`trimOptions`, and also whenever the file is of a type that can be animated:
GIF, AVIF and WebP. `Media` has none of the three options, so a PNG or a
JPEG is written as it arrived. A WebP is always decoded and encoded again
(`sharp(file, { animated: true }).rotate().toBuffer()`), at sharp's default
quality of 80, lossy, whatever it was before. Lossless in, lossy out.

Nothing reported it. The seed's summary counts documents, the spec measured
the file in the repository, and nobody had compared the two for the WebP
screenshots already in the seed: each of those is a copy of what Payload
stored when the owner uploaded it.

Measured on these two captures, against the capture itself (PSNR, higher is
closer; "stored" is what Payload keeps):

| Sent                     | Sent size | Stored size | Stored PSNR |
| ------------------------ | --------- | ----------- | ----------- |
| phone, lossless WebP     | 75 KB     | 115 KB      | 35.5 dB     |
| phone, WebP quality 90   | 165 KB    | 117 KB      | 34.0 dB     |
| phone, palette PNG       | 91 KB     | 91 KB       | 66.7 dB     |
| desktop, lossless WebP   | 237 KB    | 74 KB       | 35.2 dB     |
| desktop, WebP quality 80 | 75 KB     | 71 KB       | 33.7 dB     |
| desktop, WebP quality 90 | 109 KB    | 74 KB       | 33.8 dB     |

## The rule

- What is committed to `src/seed/media/` is what Payload stores only for a
  PNG or a JPEG. For a WebP, the stored file is Payload's own encoding: a
  finer WebP in the repository is stored at the same size as a plain one,
  and the most it bought here was 1.5 dB for three times the bytes committed.
- A screenshot that is flat colour and type goes in as a palette PNG
  (`sharp(...).png({ palette: true, colors: 256, effort: 10, dither: 0 })`):
  smaller than what Payload would make of a WebP, and exact.
- A picture with a photograph in it goes in as a WebP at quality 80. Payload
  will encode it again at 80 either way.
- After a seed that uploads, read the stored `filesize` back
  (`db.media.find({ filename: /…/ }, { filename: 1, filesize: 1 })`) and
  compare it with the file sent. A difference means the file was re-encoded.

## Generalisation

A spec that measures the input of a pipeline says nothing of its output.
When a file is handed to someone else's code to keep, the thing to measure
is what that code kept.
