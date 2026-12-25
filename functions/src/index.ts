import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import { onRequest } from "firebase-functions/v2/https";
import { createContactHandler } from "./contactHandler.js";
import { createFirestoreRateLimiter } from "./rateLimit.js";

const TURNSTILE_SECRET = defineSecret("TURNSTILE_SECRET");
const RESEND_API_KEY = defineSecret("RESEND_API_KEY");
const CONTACT_TO = defineSecret("CONTACT_TO");
const CONTACT_FROM = defineSecret("CONTACT_FROM");

if (getApps().length === 0) {
  initializeApp();
}

const handler = createContactHandler({
  getSecrets: () => ({
    turnstileSecret: TURNSTILE_SECRET.value(),
    resendApiKey: RESEND_API_KEY.value(),
    contactTo: CONTACT_TO.value(),
    contactFrom: CONTACT_FROM.value(),
  }),
  checkRateLimit: createFirestoreRateLimiter(getFirestore()),
});

/**
 * 2nd gen HTTPS Cloud Function exposed at `/api/contact` via Firebase Hosting rewrite.
 */
export const contact = onRequest(
  {
    region: "us-central1",
    maxInstances: 10,
    timeoutSeconds: 15,
    memory: "256MiB",
    secrets: [TURNSTILE_SECRET, RESEND_API_KEY, CONTACT_TO, CONTACT_FROM],
  },
  async (req, res) => {
    const result = await handler({
      method: req.method,
      headers: req.headers,
      body: req.body,
      ip: req.ip,
    });

    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.set(key, value);
      }
    }

    res.status(result.status).json(result.body);
  }
);
