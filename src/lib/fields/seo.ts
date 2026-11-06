import type { SEOPluginConfig } from '@payloadcms/plugin-seo/types';
import type { Field } from 'payload';

// The plugin does not export its `FieldsOverride` type, only the config that
// uses it.
type FieldsOverride = NonNullable<SEOPluginConfig['fields']>;

// Plain-language help for the owner: what each field changes in Google.
const DESCRIPTIONS = new Map([
  ['title', 'The headline Google shows for this page. Leave it empty to use the page title.'],
  ['description', 'The sentence under the headline in Google results. One or two plain sentences.'],
]);

/** `@payloadcms/plugin-seo`'s fields, with owner-facing descriptions added. */
export const seoFields: FieldsOverride = ({ defaultFields }) =>
  defaultFields.map((field) => {
    const description = 'name' in field ? DESCRIPTIONS.get(field.name) : undefined;

    return description === undefined ? field : ({ ...field, admin: { ...field.admin, description } } as Field);
  });
