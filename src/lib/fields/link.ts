import type { NamedGroupField, TextFieldSingleValidation } from 'payload';

// Site paths, secure URLs, phone and email links, and in-page anchors. Plain
// `http:` and script URLs are refused.
const ALLOWED_HREF = /^(\/|https:\/\/|tel:|mailto:|#)/;

export const validateHref: TextFieldSingleValidation = (value, { required }) => {
  if (typeof value !== 'string' || value.length === 0) {
    return required ? 'This link needs an address.' : true;
  }

  return ALLOWED_HREF.test(value) ? true : 'Start the link with /, https://, tel: or mailto:';
};

/** An outside site's address: empty, or a full `https://` URL. */
export const validateWebsite: TextFieldSingleValidation = (value) => {
  if (typeof value !== 'string' || value.length === 0) {
    return true;
  }

  return value.startsWith('https://') && URL.canParse(value) ? true : 'Enter the full address, starting with https://';
};

interface LinkFieldOptions {
  name?: string;
  required?: boolean;
}

/** A label and an address, used by every CTA and nav item. */
export const linkField = ({ name = 'link', required = true }: LinkFieldOptions = {}): NamedGroupField => ({
  name,
  type: 'group',
  fields: [
    { name: 'label', type: 'text', required },
    { name: 'href', type: 'text', required, validate: validateHref },
  ],
});
