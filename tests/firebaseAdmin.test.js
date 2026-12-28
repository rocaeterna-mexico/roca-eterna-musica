import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { deleteApp } from "firebase-admin/app";
import { admin } from "../server/firebaseAdmin.js";
import { initializeAdmin } from "../api/uploadSongPdfToGithub.js";

test("Firebase Admin reutiliza la app y expone los servicios sin llamadas de red", async (t) => {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }
  });
  const projectId = "demo-roca-eterna";
  const app = admin.initializeApp({
    projectId,
    credential: admin.cert({ projectId, clientEmail: "test@example.invalid", privateKey })
  });
  t.after(() => deleteApp(app));
  assert.equal(initializeAdmin(), app);
  assert.equal(typeof admin.getAuth().verifyIdToken, "function");
  assert.equal(typeof admin.getAppCheck().verifyToken, "function");
  assert.equal(typeof admin.getMessaging().send, "function");
  assert.equal(typeof admin.getMessaging().subscribeToTopic, "function");
  assert.equal(admin.getFirestore().doc("songs/prueba").path, "songs/prueba");
  assert.ok(admin.FieldValue.serverTimestamp());
  assert.ok(admin.FieldValue.delete());
});
