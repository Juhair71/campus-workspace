import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyABA4cOi8Y5Ocunz6ia6CN9oge0NnfAcQc",
  authDomain: "https://firebaseapp.com",
  projectId: "campus-workspace-55709",
  storageBucket: "campus-workspace-55709.firebasestorage.app",
  messagingSenderId: "414175504257",
  appId: "1:414175504257:web:80fcf187eb3aa2c0ee2a80"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
