// services/firebase.js
const firebaseAdmin = require("firebase-admin");
const serviceAccount = require("./firebase-service-account.json");

// Only initialize ONCE
if (!firebaseAdmin.apps.length) {
  firebaseAdmin.initializeApp({
    credential: firebaseAdmin.credential.cert(serviceAccount)
  });
}

// Export the admin instance and messaging
module.exports = {
  admin: firebaseAdmin,
  messaging: firebaseAdmin.messaging()
};
