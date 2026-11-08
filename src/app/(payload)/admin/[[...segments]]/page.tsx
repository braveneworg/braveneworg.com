/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import type { Metadata } from 'next'

import config from '@payload-config'
import { RootPage, generatePageMetadata } from '@payloadcms/next/views'
import { connection } from 'next/server'
import { importMap } from '../importMap'

type Args = {
  params: Promise<{
    segments: string[]
  }>
  searchParams: Promise<{
    [key: string]: string | string[]
  }>
}

export const generateMetadata = ({ params, searchParams }: Args): Promise<Metadata> =>
  generatePageMetadata({ config, params, searchParams })

// Hand-written (src/app/payload-admin.spec.ts pins it): React renders this
// page alongside the layout, so the layout's wait alone does not keep Cache
// Components' prerender out of Payload's `RootPage`, where it meets
// `Date.now()`. Waiting for the request here too means the admin page renders
// only at request time. Re-add after any regeneration.
const Page = async ({ params, searchParams }: Args) => {
  await connection()

  return RootPage({ config, params, searchParams, importMap })
}

export default Page
