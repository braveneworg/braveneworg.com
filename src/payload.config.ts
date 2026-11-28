/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { mongooseAdapter } from '@payloadcms/db-mongodb';
import { seoPlugin } from '@payloadcms/plugin-seo';
import { lexicalEditor, LinkFeature } from '@payloadcms/richtext-lexical';
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob';
import { buildConfig } from 'payload';
import sharp from 'sharp';

import { AuditRequests } from '@/collections/AuditRequests';
import { CaseStudies } from '@/collections/CaseStudies';
import { Categories } from '@/collections/Categories';
import { DocumentNumbers } from '@/collections/DocumentNumbers';
import { Estimates } from '@/collections/Estimates';
import { Invoices } from '@/collections/Invoices';
import { Media } from '@/collections/Media';
import { Pages } from '@/collections/Pages';
import { Posts } from '@/collections/Posts';
import { PromoCodes } from '@/collections/PromoCodes';
import { QuoteRequests } from '@/collections/QuoteRequests';
import { Services } from '@/collections/Services';
import { Testimonials } from '@/collections/Testimonials';
import { Towns } from '@/collections/Towns';
import { Users } from '@/collections/Users';
import { WaitlistEntries } from '@/collections/WaitlistEntries';
import { AuditCapacity } from '@/globals/AuditCapacity';
import { Footer } from '@/globals/Footer';
import { Header } from '@/globals/Header';
import { Pricing } from '@/globals/Pricing';
import { SiteSettings } from '@/globals/SiteSettings';
import { blobToken } from '@/lib/blob-token';
import { richTextLinkFields } from '@/lib/fields/link';
import { seoFields } from '@/lib/fields/seo';
import { payloadEmail } from '@/lib/payload-email';

const dirname = path.dirname(fileURLToPath(import.meta.url));

/** Every upload gets its own folder on Blob, so a file never changes in place. */
const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Pages,
    Services,
    CaseStudies,
    Testimonials,
    Towns,
    Posts,
    Categories,
    AuditRequests,
    QuoteRequests,
    WaitlistEntries,
    Estimates,
    Invoices,
    DocumentNumbers,
    PromoCodes,
    Media,
    Users,
  ],
  globals: [SiteSettings, Header, Footer, Pricing, AuditCapacity],
  // Every default feature. The link is restated to take "Open in new tab" out of its drawer; of two features
  // with one key Payload keeps the last.
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [...defaultFeatures, LinkFeature({ fields: richTextLinkFields })],
  }),
  db: mongooseAdapter({ url: process.env.DATABASE_URL ?? '' }),
  // Resend, from the admin address. Without a key Payload logs its emails.
  email: payloadEmail(process.env),
  secret: process.env.PAYLOAD_SECRET ?? '',
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL,
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  plugins: [
    // Uploads go to Vercel Blob and are served from its CDN by their public
    // URL. Without a token the plugin is off and uploads stay on disk.
    vercelBlobStorage({
      collections: { media: { prefix: 'media', disablePayloadAccessControl: true } },
      token: blobToken(process.env),
      // The browser sends the original straight to Blob, past Vercel's 4.5 MB
      // request body limit; Payload still makes the sizes.
      clientUploads: true,
      // The adapter defaults this for the sizes only: without it, the browser's
      // upload of the original gets Vercel Blob's one-month default.
      cacheControlMaxAge: ONE_YEAR_IN_SECONDS,
      // Keeps the media schema (`prefix`, `_objectKey`) and the generated
      // types the same with or without a token.
      alwaysInsertFields: true,
    }),
    seoPlugin({
      collections: [Pages.slug, Services.slug, CaseStudies.slug, Towns.slug, Posts.slug],
      uploadsCollection: Media.slug,
      tabbedUI: true,
      fields: seoFields,
    }),
  ],
});
