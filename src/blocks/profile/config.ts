import type { Block } from 'payload';

/** A portrait beside a passage of text: the About page's headshot and bio. */
export const Profile: Block = {
  slug: 'profile',
  interfaceName: 'ProfileBlock',
  fields: [
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'The headshot, shown beside the text from tablet width up and above it on a phone.' },
    },
    {
      name: 'imagePlaceholder',
      type: 'text',
      admin: {
        description: 'Shown in the photo slot until the image is uploaded, e.g. "Headshot". Leave empty for no slot.',
      },
    },
    { name: 'content', type: 'richText', required: true },
  ],
};
