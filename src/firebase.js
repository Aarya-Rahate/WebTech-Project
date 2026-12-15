import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBc3f47BVzcard2gsD7RRnJwiWcKKsW-ZQ",
  authDomain: "testup-6ec76.firebaseapp.com",
  projectId: "testup-6ec76",
  storageBucket: "testup-6ec76.firebasestorage.app",
  messagingSenderId: "807749849626",
  appId: "1:807749849626:web:a38c575cbd3f264e25b7a3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);