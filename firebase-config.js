// Firebase project for the shared (cloud) version of the app.
// These values are not secret – access is controlled by the security rules in firestore.rules.
// App Check (reCAPTCHA v3 site key – also public). null = off.
window.APPCHECK_SITE_KEY = '6LfA3EYuAAAAAPLgy5qfTJHkPb_uT2b5isaXyyRX'; // public reCAPTCHA Enterprise (Fraud Defense) site key

// Set FIREBASE_CONFIG to null to run the app locally on each device only (no login, no sharing).
window.FIREBASE_CONFIG = {
  apiKey: 'AIzaSyByUWCm4v2WPI-i-rjsFg_26fS8arpeAF8',
  authDomain: 'whist-d95ac.firebaseapp.com',
  projectId: 'whist-d95ac',
  storageBucket: 'whist-d95ac.firebasestorage.app',
  messagingSenderId: '170143926105',
  appId: '1:170143926105:web:4a739afa4048a99a1bee48',
};
