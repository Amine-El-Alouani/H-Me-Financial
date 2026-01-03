

import React, { createContext, useState, useContext, useCallback } from "react";
import {
    addTransaction as addTransactionToDb,
    getTransactions as getTransactionsFromDb,
    deleteTransaction as deleteTransactionFromDb,
} from "../services/firestore";
import { calculateTotalBalance, calculateIncome, calculateExpense, getSpendingByCategory } from "../utils/calculations";
import { useAuth } from "./AuthContext";


const TransactionContext = createContext(null);


export const TransactionProvider = ({ children }) => {
    
    const { user } = useAuth();

    
    const [transactions, setTransactions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    
    const fetchTransactions = useCallback(async () => {
        if (!user?.uid) {
            console.log("[TransactionContext] No user logged in, skipping fetch");
            setTransactions([]);
            return { success: false, error: "User not authenticated" };
        }

        setIsLoading(true);
        setError(null);

        try {
            const result = await getTransactionsFromDb(user.uid);

            if (result.success) {
                setTransactions(result.transactions || []);
                console.log("[TransactionContext] Fetched", result.transactions?.length || 0, "transactions");
            } else {
                setError(result.error);
            }

            setIsLoading(false);
            return result;
        } catch (err) {
            const errorMsg = err.message || "Failed to fetch transactions";
            setError(errorMsg);
            setIsLoading(false);
            return { success: false, error: errorMsg };
        }
    }, [user?.uid]);

    
    const addTransaction = async (data) => {
        if (!user?.uid) {
            return { success: false, error: "User not authenticated" };
        }

        setIsLoading(true);
        setError(null);

        try {
            const result = await addTransactionToDb(user.uid, data);

            if (result.success) {
                
                await fetchTransactions();
                console.log("[TransactionContext] Transaction added:", result.docId);
            } else {
                setError(result.error);
            }

            setIsLoading(false);
            return result;
        } catch (err) {
            const errorMsg = err.message || "Failed to add transaction";
            setError(errorMsg);
            setIsLoading(false);
            return { success: false, error: errorMsg };
        }
    };

    
    const deleteTransaction = async (docId) => {
        setIsLoading(true);
        setError(null);

        try {
            const success = await deleteTransactionFromDb(docId);

            if (success) {
                
                setTransactions((prev) => prev.filter((t) => t.id !== docId));
                console.log("[TransactionContext] Transaction deleted:", docId);
            } else {
                setError("Failed to delete transaction");
            }

            setIsLoading(false);
            return success;
        } catch (err) {
            const errorMsg = err.message || "Failed to delete transaction";
            setError(errorMsg);
            setIsLoading(false);
            return false;
        }
    };

    
    const clearTransactions = () => {
        setTransactions([]);
        setError(null);
    };

    
    const clearError = () => {
        setError(null);
    };

    
    const totalBalance = calculateTotalBalance(transactions);
    const totalIncome = calculateIncome(transactions);
    const totalExpense = calculateExpense(transactions);
    const spendingByCategory = getSpendingByCategory(transactions);

    
    const value = {
        
        transactions,
        isLoading,
        error,

        
        totalBalance,
        totalIncome,
        totalExpense,
        spendingByCategory,

        
        fetchTransactions,
        addTransaction,
        deleteTransaction,
        clearTransactions,
        clearError,
    };

    return <TransactionContext.Provider value={value}>{children}</TransactionContext.Provider>;
};


export const useTransactions = () => {
    const context = useContext(TransactionContext);

    if (!context) {
        throw new Error("useTransactions must be used within a TransactionProvider");
    }

    return context;
};

export default TransactionContext;
