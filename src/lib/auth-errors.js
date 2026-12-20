const messages = {
  'auth/invalid-credential': {
    sw: 'Firebase haikuweza kuthibitisha barua pepe na nenosiri. Kagua taarifa, tumia "Umesahau nenosiri?" kuweka nenosiri jipya, au chagua "Endelea na Google" ikiwa ulijisajili kwa Google.',
    en: 'Firebase could not verify this email and password. Check your details, use "Forgot password?" to reset it, or choose "Continue with Google" if you registered with Google.'
  },
  'auth/user-not-found': {
    sw: 'Firebase haikuweza kuthibitisha barua pepe na nenosiri. Kagua taarifa, tumia "Umesahau nenosiri?" kuweka nenosiri jipya, au chagua "Endelea na Google" ikiwa ulijisajili kwa Google.',
    en: 'Firebase could not verify this email and password. Check your details, use "Forgot password?" to reset it, or choose "Continue with Google" if you registered with Google.'
  },
  'auth/wrong-password': {
    sw: 'Firebase haikuweza kuthibitisha barua pepe na nenosiri. Kagua taarifa, tumia "Umesahau nenosiri?" kuweka nenosiri jipya, au chagua "Endelea na Google" ikiwa ulijisajili kwa Google.',
    en: 'Firebase could not verify this email and password. Check your details, use "Forgot password?" to reset it, or choose "Continue with Google" if you registered with Google.'
  },
  'auth/invalid-email': {
    sw: 'Tafadhali weka barua pepe sahihi.',
    en: 'Enter a valid email address.'
  },
  'auth/too-many-requests': {
    sw: 'Majaribio mengi sana. Subiri kidogo kisha ujaribu tena.',
    en: 'Too many attempts. Wait a moment, then try again.'
  },
  'auth/network-request-failed': {
    sw: 'Muunganisho wa mtandao umeshindikana. Kagua mtandao ujaribu tena.',
    en: 'The network request failed. Check your connection and try again.'
  },
  'auth/unauthorized-domain': {
    sw: 'Domaini hii hairuhusiwi kwa kuingia kwa Google. Ongeza hostname ya tovuti hii kwenye Firebase Console > Authentication > Settings > Authorized domains.',
    en: 'This domain is not authorized for Google sign-in. Add this site hostname in Firebase Console > Authentication > Settings > Authorized domains.'
  },
  'auth/cancelled-popup-request': {
    sw: 'Ombi jingine la kuingia kwa Google limeanzishwa. Funga dirisha ibukizi kisha ujaribu tena.',
    en: 'Another Google sign-in popup was started. Close the popup and try again.'
  },
  'auth/user-disabled': {
    sw: 'Akaunti hii imezimwa. Wasiliana na Mkurugenzi.',
    en: 'This account is disabled. Contact the Director.'
  },
  'auth/operation-not-allowed': {
    sw: 'Njia hii ya kuingia haijawashwa kwenye Firebase.',
    en: 'This sign-in method is not enabled in Firebase.'
  },
  'auth/popup-closed-by-user': {
    sw: 'Umeghairi kuingia kwa Google kabla ya kukamilika.',
    en: 'You cancelled Google sign-in before it completed.'
  },
  'auth/popup-blocked': {
    sw: 'Kivinjari kimezuia dirisha la Google. Ruhusu madirisha ibukizi kisha ujaribu tena.',
    en: 'Your browser blocked the Google sign-in window. Allow pop-ups and try again.'
  },
  'auth/account-exists-with-different-credential': {
    sw: 'Barua pepe hii tayari inatumia njia nyingine ya kuingia. Tumia kuingia kwa barua pepe na nenosiri.',
    en: 'This email already uses another sign-in method. Use email and password to sign in.'
  },
  'auth/admin-restricted-operation': {
    sw: 'Operesheni hii imezuiwa na mipangilio ya Firebase.',
    en: 'This operation is restricted by Firebase configuration.'
  },
  'auth/email-already-in-use': {
    sw: 'Barua pepe hii tayari inatumika.',
    en: 'This email address is already in use.'
  },
  'auth/weak-password': {
    sw: 'Nenosiri ni dhaifu. Tumia angalau herufi 6.',
    en: 'The password is too weak. Use at least 6 characters.'
  },
  'permission-denied': {
    sw: 'Firebase imekataa kusoma wasifu wa akaunti. Kagua Firestore Security Rules.',
    en: 'Firebase denied access to the account profile. Check the Firestore Security Rules.'
  },
  'unavailable': {
    sw: 'Huduma ya Firebase haipatikani kwa sasa. Kagua muunganisho wa mtandao ujaribu tena.',
    en: 'Firebase is temporarily unavailable. Check your network connection and try again.'
  },
  'deadline-exceeded': {
    sw: 'Ombi la Firebase limechukua muda mrefu sana. Kagua mtandao ujaribu tena.',
    en: 'The Firebase request timed out. Check your connection and try again.'
  },
  'profile/create-failed': {
    sw: 'Kuingia kwa Google kumefaulu lakini wasifu wa mteja haukuweza kuhifadhiwa. Kagua ruhusa za Firestore kisha ujaribu tena.',
    en: 'Google sign-in succeeded, but the customer profile could not be saved. Check Firestore permissions and try again.'
  },
  'profile/missing': {
    sw: 'Umeingia, lakini wasifu wa jukumu haupo kwenye Firestore. Wasiliana na Mkurugenzi ili akaunti ipewe jukumu sahihi.',
    en: 'Sign-in succeeded, but the Firestore role profile is missing. Contact the Director to provision this account.'
  },
  'profile/invalid-role': {
    sw: 'Jukumu la akaunti hii si halali. Wasiliana na Mkurugenzi.',
    en: 'This account has no valid role. Contact the Director.'
  },
  'profile/read-failed': {
    sw: 'Imeshindikana kuthibitisha jukumu la akaunti. Jaribu tena au wasiliana na Mkurugenzi.',
    en: 'Could not verify the account role. Try again or contact the Director.'
  },
  'firebase/not-configured': {
    sw: 'Firebase haijasanidiwa. Kamilisha mipangilio ya Firebase kabla ya kuingia.',
    en: 'Firebase is not configured. Complete the Firebase setup before signing in.'
  },
  'password/mismatch': {
    sw: 'Manenosiri hayalingani.',
    en: 'The passwords do not match.'
  }
};

export function authErrorMessage(error, language = 'en') {
  const code = typeof error === 'string' ? error : error?.code;
  const locale = language === 'sw' ? 'sw' : 'en';
  const message = messages[code]?.[locale]
    || (locale === 'sw'
      ? 'Imeshindikana kukamilisha ombi. Kagua taarifa na mipangilio ya Firebase.'
      : 'The request could not be completed. Check the details and Firebase configuration.');

  return code ? `${message} (${code})` : message;
}
