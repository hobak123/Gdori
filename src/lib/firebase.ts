// Firebase에 연결하는 파일. .env가 비어 있으면 null이고 앱은 이 기기에만 저장한다
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore } from "firebase/firestore";

const env = import.meta.env;

function connect() {
  if (!env.VITE_FIREBASE_API_KEY || !env.VITE_FIREBASE_PROJECT_ID) return null;
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });
  return { auth: getAuth(app), db: initializeFirestore(app, { ignoreUndefinedProperties: true }) };
}

export const cloud = connect();
