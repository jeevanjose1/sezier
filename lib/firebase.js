// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCVOUTDtwYd4AAHkz-W8r-sw0r6lX4VP04",
  authDomain: "seizure-monitor-b3ce6.firebaseapp.com",
  databaseURL: "https://seizure-monitor-b3ce6-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "seizure-monitor-b3ce6",
  storageBucket: "seizure-monitor-b3ce6.firebasestorage.app",
  messagingSenderId: "111414425187",
  appId: "1:111414425187:web:f4204e93c8e05fb442aa56",
  measurementId: "G-9CPL44BQHJ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const database = getDatabase(app);
export default app;