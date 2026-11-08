import { matchesPreviewSecret } from './preview-secret';

describe('matchesPreviewSecret', () => {
  beforeEach(() => {
    vi.stubEnv('PREVIEW_SECRET', 'the-real-preview-secret');
  });

  it('accepts the configured secret', () => {
    expect(matchesPreviewSecret('the-real-preview-secret')).toBe(true);
  });

  it.each(['the-real-preview-secreT', 'short', 'the-real-preview-secret-and-more', ''])('rejects %j', (candidate) => {
    expect(matchesPreviewSecret(candidate)).toBe(false);
  });

  // An unset secret must never mean "anything goes", including the empty string.
  it('rejects everything when no secret is configured', () => {
    vi.stubEnv('PREVIEW_SECRET', undefined);

    expect(matchesPreviewSecret('')).toBe(false);
  });
});
