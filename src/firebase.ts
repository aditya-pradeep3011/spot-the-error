import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Replace these values with the Firebase web-app configuration from your project.
const firebaseConfig = {
  apiKey: "AIzaSyAVLNWT7-j5LQ8h4XLV7AXf9YbGCqIH2XQ",
  authDomain: "find-the-issue.firebaseapp.com",
  projectId: "find-the-issue",
  storageBucket: "find-the-issue.firebasestorage.app",
  messagingSenderId: "606907097300",
  appId: "1:606907097300:web:92bfd4a2906723de00db41"
};

const configured = !Object.values(firebaseConfig).some(v => v.includes("PASTE_"));
export const db = configured ? getFirestore(initializeApp(firebaseConfig)) : null;
export const firebaseConfigured = configured;
