/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { SerializedAutoLinkNode, SerializedLinkNode } from '@payloadcms/richtext-lexical';
import type { SerializedEditorState, SerializedLexicalNode } from '@payloadcms/richtext-lexical/lexical';
import {
  type JSXConverter,
  type JSXConvertersFunction,
  RichText as LexicalRichText,
} from '@payloadcms/richtext-lexical/react';

import { cn } from '@/lib/utils';

import { AnyLink } from './any-link';
import { HeadingLink } from './heading-link';

interface RichTextProps {
  data: SerializedEditorState | object;
  className?: string;
}

// Element styles live on the wrapper: the Lexical converters render bare tags.
// A link in running text is underlined; one in a heading only under the pointer.
const PROSE =
  'text-ink max-w-prose text-base leading-relaxed [&_a]:text-accent [&_a]:underline [&_:is(h1,h2,h3,h4,h5,h6)_a]:no-underline [&_:is(h1,h2,h3,h4,h5,h6)_a:hover]:underline [&_h2]:font-display [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:font-display [&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-bold [&_li]:mt-2 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-4 [&_p:first-child]:mt-0 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6';

type LinkNode = SerializedAutoLinkNode | SerializedLinkNode;

/** The two node types the editor writes for a link. */
const LINK_NODES: ReadonlySet<string> = new Set(['link', 'autolink']);

const isLinkNode = (node: SerializedLexicalNode | undefined): node is LinkNode =>
  node !== undefined && LINK_NODES.has(node.type);

/**
 * The address a link node leads to. A link to one of the site's documents
 * stores the document, not an address, and nothing here resolves it: it
 * leads nowhere, as it did under Payload's own converter.
 */
const hrefOf = ({ fields: { linkType, url } }: LinkNode): string => (linkType === 'internal' ? '#' : (url ?? ''));

/**
 * A link the editor wrote, drawn by `AnyLink`: an outside link opens in a
 * new tab and ends in the up-right arrow, and every other link stays in this
 * tab. The address alone decides. The node's `newTab`, from the "Open in new
 * tab" box the editor used to show, is not read.
 */
const linkConverter: JSXConverter<LinkNode> = ({ node, nodesToJSX }) => (
  <AnyLink href={hrefOf(node)}>{nodesToJSX({ nodes: node.children })}</AnyLink>
);

/**
 * The default converters, but for the link and the heading. A link is drawn
 * by the site's own primitive. When a link is all a heading holds, the
 * heading is a link, and it is drawn as one (`HeadingLink`), closed by one
 * arrow. A link to this site among a heading's other words gets no arrow:
 * the heading goes nowhere.
 */
const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  autolink: linkConverter,
  link: linkConverter,
  heading: ({ node: { tag: Tag, children: nodes }, nodesToJSX }) => {
    const [only, ...others] = nodes;

    return (
      <Tag>
        {isLinkNode(only) && others.length === 0 ? (
          <HeadingLink href={hrefOf(only)}>{nodesToJSX({ nodes: only.children })}</HeadingLink>
        ) : (
          nodesToJSX({ nodes })
        )}
      </Tag>
    );
  },
});

/** Lexical rich text from Payload, rendered as plain HTML elements. */
export function RichText({ data, className }: RichTextProps) {
  return (
    <LexicalRichText data={data as SerializedEditorState} converters={converters} className={cn(PROSE, className)} />
  );
}
