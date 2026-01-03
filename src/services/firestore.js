

import { collection, addDoc, getDocs, deleteDoc, doc, query, where, orderBy, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseConfig";


const TRANSACTIONS_COLLECTION = "transactions";


export const addTransaction = async (uid, data) => {
    try {
        console.log("[Firestore] Adding transaction for uid:", uid, "data:", data);

        
        if (!uid) {
            throw new Error("User ID is required");
        }
        if (!data.amount || typeof data.amount !== "number") {
            throw new Error("Amount must be a valid number");
        }
        if (!["INCOME", "EXPENSE"].includes(data.type)) {
            throw new Error("Type must be either INCOME or EXPENSE");
        }
        if (!data.category) {
            throw new Error("Category is required");
        }

        
        const transactionData = {
            uid: uid,
            amount: Math.abs(data.amount), 
            type: data.type,
            category: data.category,
            date: data.date || new Date().toISOString().split("T")[0], 
            createdAt: serverTimestamp(),
        };

        console.log("[Firestore] Prepared transaction data:", transactionData);

        
        const docRef = await addDoc(collection(db, TRANSACTIONS_COLLECTION), transactionData);

        console.log("[Firestore] Transaction added with ID:", docRef.id);

        return {
            success: true,
            docId: docRef.id,
        };
    } catch (error) {
        console.error("[Firestore] Error adding transaction:", error.code, error.message);

        if (error.code === "permission-denied") {
            return {
                success: false,
                error: "Permission denied. Check Firestore security rules.",
            };
        }

        return {
            success: false,
            error: error.message || "Failed to add transaction",
        };
    }
};


export const getTransactions = async (uid) => {
    try {
        if (!uid) {
            throw new Error("User ID is required");
        }

        console.log("[Firestore] Fetching transactions for uid:", uid);

        
        const q = query(collection(db, TRANSACTIONS_COLLECTION), where("uid", "==", uid));

        
        const querySnapshot = await getDocs(q);

        console.log("[Firestore] Query returned", querySnapshot.size, "documents");

        
        const transactions = querySnapshot.docs
            .map((docSnap) => ({
                id: docSnap.id,
                ...docSnap.data(),
                
                createdAt: docSnap.data().createdAt?.toDate?.()?.toISOString() || null,
            }))
            .sort((a, b) => new Date(b.date) - new Date(a.date)); 

        console.log("[Firestore] Fetched", transactions.length, "transactions for user:", uid);

        return {
            success: true,
            transactions: transactions,
        };
    } catch (error) {
        console.error("[Firestore] Error getting transactions:", error.code, error.message);

        
        if (error.code === "permission-denied") {
            return {
                success: false,
                error: "Permission denied. Check Firestore security rules.",
                transactions: [],
            };
        }

        if (error.code === "failed-precondition") {
            return {
                success: false,
                error: "Database index required. Check console for link.",
                transactions: [],
            };
        }

        return {
            success: false,
            error: error.message || "Failed to fetch transactions",
            transactions: [],
        };
    }
};


export const deleteTransaction = async (docId) => {
    try {
        if (!docId) {
            throw new Error("Document ID is required");
        }

        
        await deleteDoc(doc(db, TRANSACTIONS_COLLECTION, docId));

        console.log("[Firestore] Transaction deleted:", docId);

        return true;
    } catch (error) {
        console.error("[Firestore] Error deleting transaction:", error.message);
        return false;
    }
};

export default {
    addTransaction,
    getTransactions,
    deleteTransaction,
};
