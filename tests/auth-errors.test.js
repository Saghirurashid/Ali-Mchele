import { describe, expect, it } from 'vitest';
import { authErrorMessage } from '../src/lib/auth-errors';

describe('Firebase authentication error messages', () => {
  it('does not reveal whether an email or password was incorrect', () => {
    const invalidCredential = authErrorMessage({ code: 'auth/invalid-credential' }, 'en');
    const invalidEmail = authErrorMessage({ code: 'auth/user-not-found' }, 'en');
    const invalidPassword = authErrorMessage({ code: 'auth/wrong-password' }, 'en');

    expect(invalidCredential).toBe(invalidEmail);
    expect(invalidEmail).toBe(invalidPassword);
    expect(invalidEmail).toContain('email or password is incorrect');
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
