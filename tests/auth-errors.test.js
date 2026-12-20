import { describe, expect, it } from 'vitest';
import { authErrorMessage } from '../src/lib/auth-errors';

describe('Firebase authentication error messages', () => {
  it('gives safe recovery guidance for invalid email/password credentials', () => {
    const message = authErrorMessage({ code: 'auth/invalid-credential' }, 'en');

    expect(message).toContain('Forgot password?');
    expect(message).toContain('Continue with Google');
    expect(message).toContain('(auth/invalid-credential)');
  });

  it('explains that the current domain must be authorized for Google sign-in', () => {
    const message = authErrorMessage({ code: 'auth/unauthorized-domain' }, 'en');

    expect(message).toContain('not authorized');
    expect(message).toContain('Authentication > Settings > Authorized domains');
  });

  it.each([
    ['auth/popup-blocked', 'blocked'],
    ['auth/popup-closed-by-user', 'cancelled'],
    ['auth/network-request-failed', 'network'],
    ['permission-denied', 'denied access'],
    ['profile/create-failed', 'profile could not be saved']
  ])('provides a specific message for %s', (code, expectedText) => {
    expect(authErrorMessage({ code }, 'en')).toContain(expectedText);
  });
});
