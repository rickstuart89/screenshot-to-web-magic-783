import { describe, expect, it } from 'vitest';
import { oauthReturnPath } from '@/lib/oauth-return-path';

describe('return path after sign-in', () => {
  it('keeps a consent address on this site whole, with its request id', () => {
    expect(oauthReturnPath('/.lovable/oauth/consent?authorization_id=abc-123')).toBe('/.lovable/oauth/consent?authorization_id=abc-123');
  });

  it('sends anything pointing away from this site to the home page', () => {
    for (const value of ['https://evil.example/x', '//evil.example/x', '/\\evil.example/', '/a\nb', 'dashboard', '', undefined, 42]) {
      expect(oauthReturnPath(value)).toBe('/');
    }
  });
});
