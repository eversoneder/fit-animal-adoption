import { initializeApp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-storage.js";

const firebaseConfig = {
    apiKey: "AIzaSyAh4U1THjx3ljdlnJrmRLMJ6MsZkzc551g",
    authDomain: "fit-animal-adoption.firebaseapp.com",
    projectId: "fit-animal-adoption",
    storageBucket: "fit-animal-adoption.firebasestorage.app",
    messagingSenderId: "896352972644",
    appId: "1:896352972644:web:2b80538e62770547dad471"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
