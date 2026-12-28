import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getAppCheck } from "firebase-admin/app-check";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

// Keep service creation lazy. Handlers initialize the default app before use.
export const admin = {
  cert, getApp, getApps, initializeApp, getAuth, getAppCheck, FieldValue, getFirestore, getMessaging
};
