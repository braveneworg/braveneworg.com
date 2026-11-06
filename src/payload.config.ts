import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { mongooseAdapter } from '@payloadcms/db-mongodb';
import { seoPlugin } from '@payloadcms/plugin-seo';
import { lexicalEditor } from '@payloadcms/richtext-lexical';
import { s3Storage } from '@payloadcms/storage-s3';
import { buildConfig } from 'payload';
import sharp from 'sharp';

import { AuditRequests } from '@/collections/AuditRequests';
import { CaseStudies } from '@/collections/CaseStudies';
import { Categories } from '@/collections/Categories';
import { Media } from '@/collections/Media';
import { Pages } from '@/collections/Pages';
import { Posts } from '@/collections/Posts';
import { Services } from '@/collections/Services';
import { Testimonials } from '@/collections/Testimonials';
import { Towns } from '@/collections/Towns';
import { Users } from '@/collections/Users';
import { Footer } from '@/globals/Footer';
import { Header } from '@/globals/Header';
import { Pricing } from '@/globals/Pricing';
import { SiteSettings } from '@/globals/SiteSettings';
import { seoFields } from '@/lib/fields/seo';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Pages, Services, CaseStudies, Testimonials, Towns, Posts, Categories, AuditRequests, Media, Users],
  globals: [SiteSettings, Header, Footer, Pricing],
  editor: lexicalEditor(),
  db: mongooseAdapter({ url: process.env.DATABASE_URL ?? '' }),
  secret: process.env.PAYLOAD_SECRET ?? '',
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL,
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  plugins: [
    s3Storage({
      collections: { media: true },
      bucket: process.env.S3_BUCKET ?? '',
      config: {
        region: process.env.S3_REGION,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID ?? '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '',
        },
      },
    }),
    seoPlugin({
      collections: [Pages.slug, Services.slug, CaseStudies.slug, Towns.slug, Posts.slug],
      uploadsCollection: Media.slug,
      tabbedUI: true,
      fields: seoFields,
    }),
  ],
});
