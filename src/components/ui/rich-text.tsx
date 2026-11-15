import { type AnchorHTMLAttributes, cloneElement, isValidElement, type ReactNode } from 'react';

import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical';
import { type JSXConvertersFunction, RichText as LexicalRichText } from '@payloadcms/richtext-lexical/react';

import { cn } from '@/lib/utils';

import { HEADING_LINK, HeadingLinkArrow } from './heading-link';

interface RichTextProps {
  data: SerializedEditorState | object;
  className?: string;
}

// Element styles live on the wrapper: the Lexical converters render bare tags.
// A link in running text is underlined; one in a heading only under the pointer.
const PROSE =
  'text-ink max-w-prose text-base leading-relaxed [&_a]:text-accent [&_a]:underline [&_:is(h1,h2,h3,h4,h5,h6)_a]:no-underline [&_:is(h1,h2,h3,h4,h5,h6)_a:hover]:underline [&_h2]:font-display [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:font-display [&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-bold [&_li]:mt-2 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-4 [&_p:first-child]:mt-0 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6';

/** The two node types the editor writes for a link. */
const LINK_NODES: ReadonlySet<string> = new Set(['link', 'autolink']);

/** The converted link, styled as a heading link and closed by its arrow. */
const withArrow = (anchor: ReactNode): ReactNode =>
  isValidElement<AnchorHTMLAttributes<HTMLAnchorElement>>(anchor)
    ? cloneElement(anchor, { className: HEADING_LINK }, anchor.props.children, <HeadingLinkArrow />)
    : anchor;

/**
 * The default converters, but for the heading: when a link is all a heading
 * holds, the heading is a link, and it is drawn as one (`HeadingLink`). A
 * link among a heading's other words gets no arrow: the heading goes nowhere.
 */
const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  heading: ({ node: { tag: Tag, children: nodes }, nodesToJSX }) => {
    const children = nodesToJSX({ nodes });
    const isLink = nodes.length === 1 && nodes.every(({ type }) => LINK_NODES.has(type));

    return <Tag>{isLink ? children.map(withArrow) : children}</Tag>;
  },
});

/** Lexical rich text from Payload, rendered as plain HTML elements. */
export function RichText({ data, className }: RichTextProps) {
  return (
    <LexicalRichText data={data as SerializedEditorState} converters={converters} className={cn(PROSE, className)} />
  );
}
