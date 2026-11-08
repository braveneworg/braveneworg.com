/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import type { Metadata } from 'next'

import config from '@payload-config'
import { NotFoundPage, generatePageMetadata } from '@payloadcms/next/views'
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

// Hand-written (src/app/payload-admin.spec.ts pins it): the prerender renders
// this not-found boundary alongside the page, and Payload's view reads the
// clock (`new Date()`), which Cache Components refuses during a prerender.
// Waiting for the request keeps it request-time only. Re-add after any
// regeneration.
const NotFound = async ({ params, searchParams }: Args) => {
  await connection()

  return NotFoundPage({ config, params, searchParams, importMap })
}

export default NotFound
