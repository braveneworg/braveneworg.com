import { CtaBanner } from '@/components/blocks/cta-banner';
import { MediaImage } from '@/components/media-image';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { RichText } from '@/components/ui/rich-text';
import { Text } from '@/components/ui/text';
import { AUDIT_BANNER } from '@/lib/audit-cta';
import { formatDate } from '@/lib/format-date';
import { populated } from '@/lib/populated';
import type { Category, Post } from '@/payload-types';

interface PostDetailProps {
  post: Post;
}

export const PostDetail = ({
  post: { title, excerpt, content, publishedAt, categories, heroImage },
}: PostDetailProps) => {
  const categoryDocs = populated<Category>(categories);

  return (
    <>
      <article className="pt-9 md:pt-18">
        <Container>
          {/* A reading measure, left-aligned with the rest of the page. */}
          <div className="flex max-w-3xl flex-col gap-6">
            <time dateTime={publishedAt} className="text-muted text-sm">
              {formatDate(publishedAt)}
            </time>
            <Heading level={1} size="xl">
              {title}
            </Heading>
            <Text size="lead" tone="muted">
              {excerpt}
            </Text>
            {categoryDocs.length > 0 ? (
              <ul aria-label="Categories" className="flex flex-wrap gap-2">
                {categoryDocs.map(({ id, title: category }) => (
                  <li key={id}>
                    <Badge>{category}</Badge>
                  </li>
                ))}
              </ul>
            ) : null}
            {typeof heroImage === 'object' && heroImage !== null ? (
              <MediaImage
                media={heroImage}
                sizes="(min-width: 768px) 720px, 100vw"
                priority
                className="h-auto w-full rounded-lg"
              />
            ) : null}
            <RichText data={content} />
          </div>
        </Container>
      </article>
      <CtaBanner {...AUDIT_BANNER} />
    </>
  );
};
