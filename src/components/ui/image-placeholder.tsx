import { cn } from '@/lib/utils';

type Aspect = 'video' | 'square' | 'portrait' | 'photo';

const ASPECTS = new Map<Aspect, string>([
  ['video', 'aspect-video'],
  ['square', 'aspect-square'],
  ['portrait', 'aspect-[4/5]'],
  ['photo', 'aspect-[4/3]'],
]);

interface ImagePlaceholderProps {
  /** What will go here, e.g. "Headshot". */
  label: string;
  aspect?: Aspect;
  className?: string;
}

/**
 * Holds the space of an image the owner has not supplied yet, at its final
 * shape so nothing shifts when it arrives. Never filled with stock imagery,
 * and not exposed as an image: screen readers read the label as text.
 */
export function ImagePlaceholder({ label, aspect = 'photo', className }: ImagePlaceholderProps) {
  return (
    <div
      className={cn(
        'border-line bg-tint text-muted flex w-full items-center justify-center rounded-lg border border-dashed p-4 text-sm font-semibold',
        ASPECTS.get(aspect),
        className
      )}
    >
      {label}
      <span className="sr-only"> (image coming soon)</span>
    </div>
  );
}
