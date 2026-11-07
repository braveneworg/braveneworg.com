import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical';
import { RichText as LexicalRichText } from '@payloadcms/richtext-lexical/react';

import { cn } from '@/lib/utils';

interface RichTextProps {
  data: SerializedEditorState | object;
  className?: string;
}

// Element styles live on the wrapper: the Lexical converters render bare tags.
const PROSE =
  'text-ink max-w-prose text-base leading-relaxed [&_a]:text-accent [&_a]:underline [&_h2]:font-display [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:font-display [&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-bold [&_li]:mt-2 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-4 [&_p:first-child]:mt-0 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6';

/** Lexical rich text from Payload, rendered as plain HTML elements. */
export function RichText({ data, className }: RichTextProps) {
  return <LexicalRichText data={data as SerializedEditorState} className={cn(PROSE, className)} />;
}
