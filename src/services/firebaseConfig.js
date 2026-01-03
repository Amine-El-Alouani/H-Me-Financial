

import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence, getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";


const firebaseConfig = {
    apiKey: "AIzaSyBNWFAzHtdBlUkc2SPnUbq1obXIdLkXGXc",
    authDomain: "h-me-financial-ddab7.firebaseapp.com",
    projectId: "h-me-financial-ddab7",
    storageBucket: "h-me-financial-ddab7.firebasestorage.app",
    messagingSenderId: "28834888422",
    appId: "1:28834888422:web:61df85106e8a805daf5927",
    measurementId: "G-HJYK2DSTW4",
};


const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();


let auth;
try {
    auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
    });
} catch (error) {
    
    auth = getAuth(app);
}


const db = getFirestore(app);

export { app, auth, db };
