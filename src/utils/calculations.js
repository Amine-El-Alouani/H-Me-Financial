


export const calculateTotalBalance = (transactions) => {
    
    if (!transactions || !Array.isArray(transactions) || transactions.length === 0) {
        return 0;
    }

    const totalIncome = calculateIncome(transactions);
    const totalExpense = calculateExpense(transactions);

    return totalIncome - totalExpense;
};


export const calculateIncome = (transactions) => {
    
    if (!transactions || !Array.isArray(transactions) || transactions.length === 0) {
        return 0;
    }

    return transactions
        .filter((transaction) => transaction.type === "INCOME")
        .reduce((sum, transaction) => {
            
            const amount = parseFloat(transaction.amount);
            return sum + (isNaN(amount) ? 0 : Math.abs(amount));
        }, 0);
};


export const calculateExpense = (transactions) => {
    
    if (!transactions || !Array.isArray(transactions) || transactions.length === 0) {
        return 0;
    }

    return transactions
        .filter((transaction) => transaction.type === "EXPENSE")
        .reduce((sum, transaction) => {
            
            const amount = parseFloat(transaction.amount);
            return sum + (isNaN(amount) ? 0 : Math.abs(amount));
        }, 0);
};


export const getTransactionsByType = (transactions, type) => {
    if (!transactions || !Array.isArray(transactions)) {
        return [];
    }

    return transactions.filter((transaction) => transaction.type === type);
};


export const getTransactionsByCategory = (transactions, category) => {
    if (!transactions || !Array.isArray(transactions) || !category) {
        return [];
    }

    return transactions.filter((transaction) => transaction.category?.toLowerCase() === category.toLowerCase());
};


export const getSpendingByCategory = (transactions) => {
    if (!transactions || !Array.isArray(transactions)) {
        return {};
    }

    const expenses = transactions.filter((t) => t.type === "EXPENSE");

    return expenses.reduce((acc, transaction) => {
        const category = transaction.category || "Uncategorized";
        const amount = parseFloat(transaction.amount) || 0;

        acc[category] = (acc[category] || 0) + Math.abs(amount);
        return acc;
    }, {});
};


export const formatCurrency = (amount, currency = "USD") => {
    if (isNaN(amount)) {
        return "$0.00";
    }

    try {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: currency,
        }).format(amount);
    } catch (error) {
        
        return `$${amount.toFixed(2)}`;
    }
};

export default {
    calculateTotalBalance,
    calculateIncome,
    calculateExpense,
    getTransactionsByType,
    getTransactionsByCategory,
    getSpendingByCategory,
    formatCurrency,
};
