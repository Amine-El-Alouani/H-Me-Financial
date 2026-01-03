

import React, { useState, useEffect, useCallback } from "react";
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TextInput,
    TouchableOpacity,
    Alert,
    Platform,
    KeyboardAvoidingView,
    Modal,
    FlatList,
    ActivityIndicator,
    SafeAreaView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { useAuth } from "../context/AuthContext";
import { useTransactions } from "../context/TransactionContext";
import { useTheme } from "../context/ThemeContext";
import { fetchExchangeRate } from "../services/currencyAPI";


const CURRENCIES = [
    { code: "MAD", name: "Moroccan Dirham", symbol: "د.م." },
    { code: "USD", name: "US Dollar", symbol: "$" },
    { code: "EUR", name: "Euro", symbol: "€" },
    { code: "GBP", name: "British Pound", symbol: "£" },
    { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
    { code: "AED", name: "UAE Dirham", symbol: "د.إ" },
];


const INCOME_CATEGORIES = ["Salary", "Freelance", "Investments", "Gifts", "Refunds", "Other Income"];

const EXPENSE_CATEGORIES = [
    "Food & Dining",
    "Transport",
    "Shopping",
    "Bills & Utilities",
    "Entertainment",
    "Health",
    "Education",
    "Travel",
    "Groceries",
    "Rent",
    "Other Expense",
];


const formatCurrency = (amount, currency = "MAD") => {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        minimumFractionDigits: 2,
    }).format(amount);
};


const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
};


const TransactionsScreen = () => {
    const { user } = useAuth();
    const { transactions, totalBalance, totalIncome, totalExpense, addTransaction, deleteTransaction, fetchTransactions } =
        useTransactions();
    const { theme, isDarkMode } = useTheme();
    const colors = theme.colors;
    const isDark = isDarkMode; 

    
    const [amount, setAmount] = useState("");
    const [category, setCategory] = useState("");
    const [type, setType] = useState("EXPENSE"); 
    const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
    const [note, setNote] = useState("");

    
    const [isLoading, setIsLoading] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [filter, setFilter] = useState("ALL"); 

    
    const [showFilterModal, setShowFilterModal] = useState(false);
    const [filterCategory, setFilterCategory] = useState("ALL");
    const [filterDateFrom, setFilterDateFrom] = useState("");
    const [filterDateTo, setFilterDateTo] = useState("");
    const [showCategoryFilterModal, setShowCategoryFilterModal] = useState(false);

    
    const [showDateFromPicker, setShowDateFromPicker] = useState(false);
    const [showDateToPicker, setShowDateToPicker] = useState(false);
    const [showTransactionDatePicker, setShowTransactionDatePicker] = useState(false);

    
    const [selectedCurrency, setSelectedCurrency] = useState("MAD");
    const [exchangeRate, setExchangeRate] = useState(1);
    const [isLoadingRate, setIsLoadingRate] = useState(false);
    const [showCurrencyModal, setShowCurrencyModal] = useState(false);
    const [currencyError, setCurrencyError] = useState(false);

    
    const [isExporting, setIsExporting] = useState(false);

    
    const convertedBalance = totalBalance * exchangeRate;
    const convertedIncome = totalIncome * exchangeRate;
    const convertedExpense = totalExpense * exchangeRate;

    
    const loadExchangeRate = useCallback(async (targetCurrency) => {
        
        if (targetCurrency === "MAD") {
            setExchangeRate(1);
            setCurrencyError(false);
            return;
        }

        setIsLoadingRate(true);
        setCurrencyError(false);

        try {
            
            const rate = await fetchExchangeRate("MAD", targetCurrency);

            
            if (rate && rate > 0) {
                setExchangeRate(rate);
                console.log(`[Currency] MAD to ${targetCurrency} rate: ${rate}`);
            } else {
                throw new Error("Invalid rate received");
            }
        } catch (error) {
            console.error("[Currency] Failed to fetch rate:", error.message);
            
            setCurrencyError(true);
            setSelectedCurrency("MAD");
            setExchangeRate(1);
            Alert.alert("Currency Error", "Could not fetch exchange rate. Showing amounts in MAD.", [{ text: "OK" }]);
        } finally {
            setIsLoadingRate(false);
        }
    }, []);

    
    const handleCurrencySelect = (currencyCode) => {
        setSelectedCurrency(currencyCode);
        setShowCurrencyModal(false);
        loadExchangeRate(currencyCode);
    };

    
    const handleDateFromChange = (event, selectedDate) => {
        setShowDateFromPicker(Platform.OS === "ios");
        if (selectedDate) {
            setFilterDateFrom(selectedDate.toISOString().split("T")[0]);
        }
    };

    
    const handleDateToChange = (event, selectedDate) => {
        setShowDateToPicker(Platform.OS === "ios");
        if (selectedDate) {
            setFilterDateTo(selectedDate.toISOString().split("T")[0]);
        }
    };

    
    const handleTransactionDateChange = (event, selectedDate) => {
        setShowTransactionDatePicker(Platform.OS === "ios");
        if (selectedDate) {
            setDate(selectedDate.toISOString().split("T")[0]);
        }
    };

    
    const categories = type === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

    
    const allCategories = ["ALL", ...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

    
    const filteredTransactions = transactions.filter((t) => {
        
        if (filter !== "ALL" && t.type !== filter) return false;

        
        if (filterCategory !== "ALL" && t.category !== filterCategory) return false;

        
        if (filterDateFrom) {
            const fromDate = new Date(filterDateFrom);
            const transDate = new Date(t.date);
            if (transDate < fromDate) return false;
        }

        if (filterDateTo) {
            const toDate = new Date(filterDateTo);
            const transDate = new Date(t.date);
            if (transDate > toDate) return false;
        }

        return true;
    });

    
    const hasActiveFilters = filterCategory !== "ALL" || filterDateFrom || filterDateTo;

    
    const clearFilters = () => {
        setFilterCategory("ALL");
        setFilterDateFrom("");
        setFilterDateTo("");
    };

    
    const handleExportPDF = async () => {
        if (filteredTransactions.length === 0) {
            Alert.alert("No Transactions", "There are no transactions to export.");
            return;
        }

        setIsExporting(true);

        try {
            
            const transactionRows = filteredTransactions
                .map((t) => {
                    const isIncome = t.type === "INCOME";
                    const amountColor = isIncome ? "#22c55e" : "#ef4444";
                    const amountPrefix = isIncome ? "+" : "-";
                    return `
                        <tr>
                            <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${formatDate(t.date)}</td>
                            <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${t.category}</td>
                            <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${t.type}</td>
                            <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: ${amountColor}; font-weight: 600;">
                                ${amountPrefix}${formatCurrency(t.amount, "MAD")}
                            </td>
                            <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280; font-size: 12px;">
                                ${t.note || "-"}
                            </td>
                        </tr>
                    `;
                })
                .join("");

            
            const filteredIncome = filteredTransactions
                .filter((t) => t.type === "INCOME")
                .reduce((sum, t) => sum + t.amount, 0);
            const filteredExpense = filteredTransactions
                .filter((t) => t.type === "EXPENSE")
                .reduce((sum, t) => sum + t.amount, 0);
            const filteredBalance = filteredIncome - filteredExpense;

            
            const htmlContent = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>H-Me Financial Report</title>
                    <style>
                        body {
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                            margin: 0;
                            padding: 40px;
                            background-color: #f9fafb;
                        }
                        .header {
                            text-align: center;
                            margin-bottom: 30px;
                            padding-bottom: 20px;
                            border-bottom: 2px solid #1a1a2e;
                        }
                        .header h1 {
                            color: #1a1a2e;
                            margin: 0 0 8px 0;
                            font-size: 28px;
                        }
                        .header p {
                            color: #6b7280;
                            margin: 0;
                            font-size: 14px;
                        }
                        .summary {
                            display: flex;
                            justify-content: space-around;
                            margin-bottom: 30px;
                            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
                            padding: 25px;
                            border-radius: 12px;
                            color: white;
                        }
                        .summary-item {
                            text-align: center;
                        }
                        .summary-label {
                            font-size: 12px;
                            opacity: 0.8;
                            margin-bottom: 5px;
                        }
                        .summary-value {
                            font-size: 20px;
                            font-weight: 700;
                        }
                        .income { color: #4ade80; }
                        .expense { color: #f87171; }
                        .balance { color: #60a5fa; }
                        table {
                            width: 100%;
                            border-collapse: collapse;
                            background: white;
                            border-radius: 12px;
                            overflow: hidden;
                            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                        }
                        th {
                            background-color: #1a1a2e;
                            color: white;
                            padding: 14px 12px;
                            text-align: left;
                            font-weight: 600;
                            font-size: 13px;
                        }
                        tr:hover {
                            background-color: #f3f4f6;
                        }
                        .footer {
                            text-align: center;
                            margin-top: 30px;
                            color: #9ca3af;
                            font-size: 12px;
                        }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h1>H-Me Financial Report</h1>
                        <p>Generated on ${new Date().toLocaleDateString("en-US", {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                        })}</p>
                        ${user?.email ? `<p style="margin-top: 8px;">Account: ${user.email}</p>` : ""}
                    </div>

                    <div class="summary">
                        <div class="summary-item">
                            <div class="summary-label">Total Income</div>
                            <div class="summary-value income">+${formatCurrency(filteredIncome, "MAD")}</div>
                        </div>
                        <div class="summary-item">
                            <div class="summary-label">Total Expenses</div>
                            <div class="summary-value expense">-${formatCurrency(filteredExpense, "MAD")}</div>
                        </div>
                        <div class="summary-item">
                            <div class="summary-label">Net Balance</div>
                            <div class="summary-value balance">${formatCurrency(filteredBalance, "MAD")}</div>
                        </div>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Category</th>
                                <th>Type</th>
                                <th>Amount</th>
                                <th>Note</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${transactionRows}
                        </tbody>
                    </table>

                    <div class="footer">
                        <p>${filteredTransactions.length} transactions | Report by H-Me Financial</p>
                    </div>
                </body>
                </html>
            `;

            
            const { uri } = await Print.printToFileAsync({
                html: htmlContent,
                base64: false,
            });

            console.log("[PDF] Generated at:", uri);

            
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, {
                    mimeType: "application/pdf",
                    dialogTitle: "Share Transaction Report",
                    UTI: "com.adobe.pdf",
                });
            } else {
                Alert.alert("Success", "PDF saved successfully!", [{ text: "OK" }]);
            }
        } catch (error) {
            console.error("[PDF] Export failed:", error);
            Alert.alert("Export Failed", "Could not generate PDF. Please try again.");
        } finally {
            setIsExporting(false);
        }
    };

    
    const handleAddTransaction = async () => {
        
        if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
            Alert.alert("Invalid Amount", "Please enter a valid positive amount");
            return;
        }

        if (!category) {
            Alert.alert("Select Category", "Please select a category for this transaction");
            return;
        }

        setIsLoading(true);

        try {
            const transactionData = {
                amount: parseFloat(amount),
                type: type,
                category: category,
                date: date,
                note: note.trim() || null,
            };

            const result = await addTransaction(transactionData);

            if (result.success) {
                
                setAmount("");
                setCategory("");
                setNote("");
                setDate(new Date().toISOString().split("T")[0]);
                Alert.alert("Success", `${type === "INCOME" ? "Income" : "Expense"} added successfully!`);
            } else {
                Alert.alert("Error", result.error || "Failed to add transaction");
            }
        } catch (error) {
            Alert.alert("Error", error.message);
        }

        setIsLoading(false);
    };

    
    const handleDeleteTransaction = (transaction) => {
        Alert.alert(
            "Delete Transaction",
            `Are you sure you want to delete this ${transaction.type.toLowerCase()}?\n\n${
                transaction.category
            }: ${formatCurrency(transaction.amount)}`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        const result = await deleteTransaction(transaction.id);
                        if (!result.success) {
                            Alert.alert("Error", result.error || "Failed to delete");
                        }
                    },
                },
            ]
        );
    };

    
    const renderCategoryModal = () => (
        <Modal
            visible={showCategoryModal}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setShowCategoryModal(false)}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Select Category</Text>
                    <FlatList
                        data={categories}
                        keyExtractor={(item) => item}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={[styles.categoryOption, category === item && styles.categoryOptionSelected]}
                                onPress={() => {
                                    setCategory(item);
                                    setShowCategoryModal(false);
                                }}
                            >
                                <Text
                                    style={[
                                        styles.categoryOptionText,
                                        category === item && styles.categoryOptionTextSelected,
                                    ]}
                                >
                                    {item}
                                </Text>
                            </TouchableOpacity>
                        )}
                    />
                    <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowCategoryModal(false)}>
                        <Text style={styles.modalCloseBtnText}>Cancel</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );

    
    const renderCategoryFilterModal = () => (
        <Modal
            visible={showCategoryFilterModal}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setShowCategoryFilterModal(false)}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Filter by Category</Text>
                    <FlatList
                        data={allCategories}
                        keyExtractor={(item) => item}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={[styles.categoryOption, filterCategory === item && styles.categoryOptionSelected]}
                                onPress={() => {
                                    setFilterCategory(item);
                                    setShowCategoryFilterModal(false);
                                }}
                            >
                                <Text
                                    style={[
                                        styles.categoryOptionText,
                                        filterCategory === item && styles.categoryOptionTextSelected,
                                    ]}
                                >
                                    {item === "ALL" ? "All Categories" : item}
                                </Text>
                            </TouchableOpacity>
                        )}
                    />
                    <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowCategoryFilterModal(false)}>
                        <Text style={styles.modalCloseBtnText}>Cancel</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );

    
    const renderTransactionItem = (transaction) => {
        const isIncome = transaction.type === "INCOME";

        return (
            <View
                key={transaction.id}
                style={[styles.transactionItem, { backgroundColor: isDark ? colors.background : "#f8f9fa" }]}
            >
                <View style={styles.transactionLeft}>
                    <View style={[styles.transactionIcon, isIncome ? styles.incomeIcon : styles.expenseIcon]}>
                        <Ionicons
                            name={isIncome ? "arrow-up" : "arrow-down"}
                            size={20}
                            color={isIncome ? "#059669" : "#DC2626"}
                        />
                    </View>
                    <View style={styles.transactionDetails}>
                        <Text style={[styles.transactionCategory, { color: colors.text }]}>{transaction.category}</Text>
                        <Text style={[styles.transactionDate, { color: colors.textMuted }]}>
                            {formatDate(transaction.date)}
                        </Text>
                        {transaction.note && (
                            <Text style={[styles.transactionNote, { color: colors.textMuted }]}>{transaction.note}</Text>
                        )}
                    </View>
                </View>
                <View style={styles.transactionRight}>
                    <Text style={[styles.transactionAmount, isIncome ? styles.incomeText : styles.expenseText]}>
                        {isIncome ? "+" : "-"}
                        {formatCurrency(transaction.amount)}
                    </Text>
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteTransaction(transaction)}>
                        <Ionicons name="trash-outline" size={18} color="#DC2626" />
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <KeyboardAvoidingView style={styles.keyboardView} behavior={Platform.OS === "ios" ? "padding" : "height"}>
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {}
                    <View style={styles.headerContainer}>
                        <View>
                            <Text style={[styles.headerGreeting, { color: colors.textMuted }]}>
                                {new Date().getHours() < 12
                                    ? "Good morning"
                                    : new Date().getHours() < 18
                                    ? "Good afternoon"
                                    : "Good evening"}
                            </Text>
                            <Text style={[styles.headerTitle, { color: colors.text }]}>Dashboard</Text>
                        </View>
                        <TouchableOpacity
                            style={[styles.currencyBadge, { backgroundColor: colors.surfaceSecondary }]}
                            onPress={() => setShowCurrencyModal(true)}
                        >
                            <Text style={[styles.currencyBadgeText, { color: colors.text }]}>
                                {CURRENCIES.find((c) => c.code === selectedCurrency)?.symbol} {selectedCurrency}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {}
                    <View style={[styles.balanceCard, { backgroundColor: colors.cardBackground }]}>
                        {}
                        <View style={styles.cardBlurEffect} />

                        <Text style={[styles.balanceLabel, { color: colors.cardTextMuted }]}>MAIN ACCOUNT</Text>

                        {isLoadingRate ? (
                            <View style={styles.loadingRateContainer}>
                                <ActivityIndicator size="small" color={colors.cardText} />
                            </View>
                        ) : (
                            <Text style={[styles.balanceAmount, { color: colors.cardText }]}>
                                {formatCurrency(convertedBalance, selectedCurrency)}
                            </Text>
                        )}

                        {}
                        {selectedCurrency !== "MAD" && !isLoadingRate && (
                            <Text style={[styles.originalAmount, { color: colors.cardTextMuted }]}>
                                ≈ {formatCurrency(totalBalance, "MAD")}
                            </Text>
                        )}

                        {}
                        <View style={styles.balanceRow}>
                            <View style={styles.balanceItem}>
                                <Text style={[styles.balanceItemLabel, { color: colors.cardTextMuted }]}>Income</Text>
                                <Text style={[styles.balanceItemAmount, { color: colors.success }]}>
                                    +{formatCurrency(convertedIncome, selectedCurrency)}
                                </Text>
                            </View>
                            <View style={[styles.balanceDivider, { backgroundColor: "rgba(255,255,255,0.1)" }]} />
                            <View style={styles.balanceItem}>
                                <Text style={[styles.balanceItemLabel, { color: colors.cardTextMuted }]}>Expenses</Text>
                                <Text style={[styles.balanceItemAmount, { color: colors.danger }]}>
                                    -{formatCurrency(convertedExpense, selectedCurrency)}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {}
                    {currencyError && (
                        <View style={[styles.errorBanner, { backgroundColor: colors.dangerLight }]}>
                            <Text style={[styles.errorBannerText, { color: colors.danger }]}>
                                Currency API unavailable • Showing in MAD
                            </Text>
                        </View>
                    )}

                    {}
                    <Modal
                        visible={showCurrencyModal}
                        animationType="slide"
                        transparent={true}
                        onRequestClose={() => setShowCurrencyModal(false)}
                    >
                        <View style={styles.modalOverlay}>
                            <View style={styles.modalContent}>
                                <Text style={styles.modalTitle}>Select Currency</Text>
                                <FlatList
                                    data={CURRENCIES}
                                    keyExtractor={(item) => item.code}
                                    renderItem={({ item }) => (
                                        <TouchableOpacity
                                            style={[
                                                styles.categoryOption,
                                                selectedCurrency === item.code && styles.categoryOptionSelected,
                                            ]}
                                            onPress={() => handleCurrencySelect(item.code)}
                                        >
                                            <Text style={styles.currencyOptionSymbol}>{item.symbol}</Text>
                                            <View style={styles.currencyOptionInfo}>
                                                <Text
                                                    style={[
                                                        styles.categoryOptionText,
                                                        selectedCurrency === item.code && styles.categoryOptionTextSelected,
                                                    ]}
                                                >
                                                    {item.code}
                                                </Text>
                                                <Text style={styles.currencyOptionName}>{item.name}</Text>
                                            </View>
                                        </TouchableOpacity>
                                    )}
                                />
                                <TouchableOpacity
                                    style={[styles.modalCloseBtn, { backgroundColor: colors.surfaceSecondary }]}
                                    onPress={() => setShowCurrencyModal(false)}
                                >
                                    <Text style={[styles.modalCloseBtnText, { color: colors.text }]}>Cancel</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Modal>

                    {}
                    <View style={[styles.formCard, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.sectionTitle, { color: colors.text }]}>New Transaction</Text>

                        {}
                        <View style={[styles.segmentedControl, { backgroundColor: colors.surfaceSecondary }]}>
                            <TouchableOpacity
                                style={[styles.segmentBtn, type === "EXPENSE" && { backgroundColor: colors.surface }]}
                                onPress={() => {
                                    setType("EXPENSE");
                                    setCategory("");
                                }}
                                activeOpacity={0.7}
                            >
                                <Text
                                    style={[
                                        styles.segmentBtnText,
                                        { color: colors.textMuted },
                                        type === "EXPENSE" && { color: colors.text, fontWeight: "600" },
                                    ]}
                                >
                                    Expense
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.segmentBtn, type === "INCOME" && { backgroundColor: colors.surface }]}
                                onPress={() => {
                                    setType("INCOME");
                                    setCategory("");
                                }}
                                activeOpacity={0.7}
                            >
                                <Text
                                    style={[
                                        styles.segmentBtnText,
                                        { color: colors.textMuted },
                                        type === "INCOME" && { color: colors.text, fontWeight: "600" },
                                    ]}
                                >
                                    Income
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {}
                        <View style={styles.bigInputContainer}>
                            <Text style={[styles.bigInputCurrency, { color: colors.textMuted }]}>MAD</Text>
                            <TextInput
                                style={[styles.bigInput, { color: colors.text }]}
                                placeholder="0.00"
                                placeholderTextColor={colors.textLight}
                                keyboardType="decimal-pad"
                                value={amount}
                                onChangeText={setAmount}
                                textAlign="center"
                            />
                        </View>

                        {}
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textMuted }]}>CATEGORY</Text>
                            <TouchableOpacity
                                style={[
                                    styles.pickerBtn,
                                    { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder },
                                ]}
                                onPress={() => setShowCategoryModal(true)}
                            >
                                <Text
                                    style={
                                        category
                                            ? [styles.pickerBtnText, { color: colors.text }]
                                            : styles.pickerBtnPlaceholder
                                    }
                                >
                                    {category || "Select a category..."}
                                </Text>
                                <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
                            </TouchableOpacity>
                        </View>

                        {}
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textMuted }]}>Date</Text>
                            <TouchableOpacity
                                style={[
                                    styles.pickerBtn,
                                    {
                                        backgroundColor: colors.background,
                                        borderColor: isDark ? colors.tabBarBorder : "#e0e0e0",
                                    },
                                ]}
                                onPress={() => setShowTransactionDatePicker(true)}
                            >
                                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                                    <Ionicons name="calendar-outline" size={18} color={colors.text} />
                                    <Text style={[styles.pickerBtnText, { color: colors.text }]}>{formatDate(date)}</Text>
                                </View>
                                <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
                            </TouchableOpacity>
                        </View>

                        {}
                        {showTransactionDatePicker && (
                            <Modal
                                visible={showTransactionDatePicker}
                                transparent={true}
                                animationType="slide"
                                onRequestClose={() => setShowTransactionDatePicker(false)}
                            >
                                <View style={styles.datePickerModal}>
                                    <View
                                        style={[
                                            styles.datePickerContent,
                                            { backgroundColor: isDark ? "#1F2937" : "#FFFFFF" },
                                        ]}
                                    >
                                        <Text style={[styles.datePickerTitle, { color: colors.text }]}>
                                            Select Transaction Date
                                        </Text>
                                        <View style={{ alignItems: "center", width: "100%" }}>
                                            <DateTimePicker
                                                value={date ? new Date(date) : new Date()}
                                                mode="date"
                                                display={Platform.OS === "ios" ? "inline" : "default"}
                                                onChange={handleTransactionDateChange}
                                                style={[styles.datePicker, { backgroundColor: "transparent" }]}
                                                themeVariant={isDark ? "dark" : "light"}
                                                accentColor={colors.primary}
                                            />
                                        </View>
                                        <TouchableOpacity
                                            style={[styles.datePickerDoneBtn, { backgroundColor: colors.primary }]}
                                            onPress={() => setShowTransactionDatePicker(false)}
                                        >
                                            <Text
                                                style={[
                                                    styles.datePickerDoneBtnText,
                                                    { color: isDark ? "#1F2937" : "#FFFFFF" },
                                                ]}
                                            >
                                                Done
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </Modal>
                        )}

                        {}
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textMuted }]}>Note (optional)</Text>
                            <TextInput
                                style={[
                                    styles.input,
                                    {
                                        backgroundColor: colors.background,
                                        color: colors.text,
                                        borderColor: isDark ? colors.tabBarBorder : "#e0e0e0",
                                    },
                                ]}
                                placeholder="Add a note..."
                                placeholderTextColor={colors.textMuted}
                                value={note}
                                onChangeText={setNote}
                            />
                        </View>

                        {}
                        <TouchableOpacity
                            style={[
                                styles.submitBtn,
                                type === "INCOME" ? styles.submitBtnIncome : styles.submitBtnExpense,
                                isLoading && styles.submitBtnDisabled,
                            ]}
                            onPress={handleAddTransaction}
                            disabled={isLoading}
                        >
                            <Text style={styles.submitBtnText}>
                                {isLoading ? "Adding..." : `Add ${type === "INCOME" ? "Income" : "Expense"}`}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {}
                    <View style={[styles.historyCard, { backgroundColor: colors.surface }]}>
                        <View style={styles.historyHeader}>
                            <View>
                                <Text style={[styles.historyTitle, { color: colors.text }]}>Transaction History</Text>
                                <Text style={[styles.historyCount, { color: colors.textMuted }]}>
                                    {filteredTransactions.length} items
                                </Text>
                            </View>
                            <TouchableOpacity
                                style={[styles.exportBtn, isExporting && styles.exportBtnDisabled]}
                                onPress={handleExportPDF}
                                disabled={isExporting}
                            >
                                {isExporting ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <>
                                        <Ionicons name="download-outline" size={16} color="#fff" />
                                        <Text style={styles.exportBtnText}>Export</Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>

                        {}
                        <View style={[styles.filterTabs, { backgroundColor: isDark ? colors.surfaceSecondary : "#F3F4F6" }]}>
                            {["ALL", "INCOME", "EXPENSE"].map((f) => (
                                <TouchableOpacity
                                    key={f}
                                    style={[
                                        styles.filterTab,
                                        filter === f && { backgroundColor: isDark ? "#FFFFFF" : "#111827" },
                                    ]}
                                    onPress={() => setFilter(f)}
                                >
                                    <Text
                                        style={[
                                            styles.filterTabText,
                                            { color: colors.textMuted },
                                            filter === f && { color: isDark ? "#111827" : "#FFFFFF" },
                                        ]}
                                    >
                                        {f === "ALL" ? "All" : f === "INCOME" ? "Income" : "Expenses"}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {}
                        <View style={[styles.advancedFilters, { backgroundColor: isDark ? colors.background : "#f8f9fa" }]}>
                            <View style={styles.advancedFiltersHeader}>
                                <Ionicons name="options-outline" size={18} color={colors.text} />
                                <Text style={[styles.advancedFiltersTitle, { color: colors.text }]}>Filters</Text>
                            </View>

                            {}
                            <View style={styles.filterRow}>
                                <Text style={[styles.filterLabel, { color: colors.textMuted }]}>Category:</Text>
                                <TouchableOpacity
                                    style={[
                                        styles.filterPicker,
                                        {
                                            backgroundColor: colors.surface,
                                            borderColor: isDark ? colors.tabBarBorder : "#e0e0e0",
                                        },
                                    ]}
                                    onPress={() => setShowCategoryFilterModal(true)}
                                >
                                    <Text style={[styles.filterPickerText, { color: colors.text }]}>
                                        {filterCategory === "ALL" ? "All Categories" : filterCategory}
                                    </Text>
                                    <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
                                </TouchableOpacity>
                            </View>

                            {}
                            <View style={styles.filterRow}>
                                <Text style={[styles.filterLabel, { color: colors.textMuted }]}>From:</Text>
                                <TouchableOpacity
                                    style={[
                                        styles.filterDateBtn,
                                        {
                                            backgroundColor: colors.surface,
                                            borderColor: isDark ? colors.tabBarBorder : "#e0e0e0",
                                        },
                                    ]}
                                    onPress={() => setShowDateFromPicker(true)}
                                >
                                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                                        <Ionicons
                                            name="calendar-outline"
                                            size={16}
                                            color={filterDateFrom ? colors.text : colors.textMuted}
                                        />
                                        <Text
                                            style={
                                                filterDateFrom
                                                    ? [styles.filterDateText, { color: colors.text }]
                                                    : styles.filterDatePlaceholder
                                            }
                                        >
                                            {filterDateFrom ? formatDate(filterDateFrom) : "Select date"}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            </View>

                            {}
                            <View style={styles.filterRow}>
                                <Text style={[styles.filterLabel, { color: colors.textMuted }]}>To:</Text>
                                <TouchableOpacity
                                    style={[
                                        styles.filterDateBtn,
                                        {
                                            backgroundColor: colors.surface,
                                            borderColor: isDark ? colors.tabBarBorder : "#e0e0e0",
                                        },
                                    ]}
                                    onPress={() => setShowDateToPicker(true)}
                                >
                                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                                        <Ionicons
                                            name="calendar-outline"
                                            size={16}
                                            color={filterDateTo ? colors.text : colors.textMuted}
                                        />
                                        <Text
                                            style={
                                                filterDateTo
                                                    ? [styles.filterDateText, { color: colors.text }]
                                                    : styles.filterDatePlaceholder
                                            }
                                        >
                                            {filterDateTo ? formatDate(filterDateTo) : "Select date"}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            </View>

                            {}
                            {showDateFromPicker && (
                                <Modal
                                    visible={showDateFromPicker}
                                    transparent={true}
                                    animationType="slide"
                                    onRequestClose={() => setShowDateFromPicker(false)}
                                >
                                    <View style={styles.datePickerModal}>
                                        <View style={[styles.datePickerContent, { backgroundColor: colors.surface }]}>
                                            <Text style={[styles.datePickerTitle, { color: colors.text }]}>
                                                Select Start Date
                                            </Text>
                                            <DateTimePicker
                                                value={filterDateFrom ? new Date(filterDateFrom) : new Date()}
                                                mode="date"
                                                display={Platform.OS === "ios" ? "spinner" : "default"}
                                                onChange={handleDateFromChange}
                                                style={styles.datePicker}
                                                themeVariant={isDark ? "dark" : "light"}
                                                accentColor={colors.primary}
                                            />
                                            <TouchableOpacity
                                                style={[styles.datePickerDoneBtn, { backgroundColor: colors.primary }]}
                                                onPress={() => setShowDateFromPicker(false)}
                                            >
                                                <Text
                                                    style={[
                                                        styles.datePickerDoneBtnText,
                                                        { color: isDark ? "#000" : "#FFF" },
                                                    ]}
                                                >
                                                    Done
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </Modal>
                            )}

                            {showDateToPicker && (
                                <Modal
                                    visible={showDateToPicker}
                                    transparent={true}
                                    animationType="slide"
                                    onRequestClose={() => setShowDateToPicker(false)}
                                >
                                    <View style={styles.datePickerModal}>
                                        <View style={[styles.datePickerContent, { backgroundColor: colors.surface }]}>
                                            <Text style={[styles.datePickerTitle, { color: colors.text }]}>
                                                Select End Date
                                            </Text>
                                            <DateTimePicker
                                                value={filterDateTo ? new Date(filterDateTo) : new Date()}
                                                mode="date"
                                                display={Platform.OS === "ios" ? "spinner" : "default"}
                                                onChange={handleDateToChange}
                                                style={styles.datePicker}
                                                themeVariant={isDark ? "dark" : "light"}
                                                accentColor={colors.primary}
                                            />
                                            <TouchableOpacity
                                                style={[styles.datePickerDoneBtn, { backgroundColor: colors.primary }]}
                                                onPress={() => setShowDateToPicker(false)}
                                            >
                                                <Text
                                                    style={[
                                                        styles.datePickerDoneBtnText,
                                                        { color: isDark ? "#000" : "#FFF" },
                                                    ]}
                                                >
                                                    Done
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </Modal>
                            )}

                            {}
                            {hasActiveFilters && (
                                <TouchableOpacity style={styles.clearFiltersBtn} onPress={clearFilters}>
                                    <Ionicons name="close-circle-outline" size={16} color="#DC2626" />
                                    <Text style={styles.clearFiltersBtnText}>Clear Filters</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {}
                        {filteredTransactions.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="receipt-outline" size={48} color={colors.textLight} />
                                <Text style={[styles.emptyStateText, { color: colors.textMuted }]}>
                                    No transactions found
                                </Text>
                                <Text style={[styles.emptyStateSubtext, { color: colors.textMuted }]}>
                                    {hasActiveFilters
                                        ? "Try adjusting your filters"
                                        : `Add your first ${filter !== "ALL" ? filter.toLowerCase() : "transaction"} above`}
                                </Text>
                            </View>
                        ) : (
                            <View style={styles.transactionList}>{filteredTransactions.map(renderTransactionItem)}</View>
                        )}
                    </View>

                    {}
                    <TouchableOpacity
                        style={[
                            styles.refreshBtn,
                            {
                                backgroundColor: isDark ? colors.surfaceSecondary : "#F3F4F6",
                                borderColor: isDark ? colors.border : "#E5E7EB",
                            },
                        ]}
                        onPress={fetchTransactions}
                        activeOpacity={0.7}
                    >
                        <View style={styles.refreshBtnContent}>
                            <Ionicons name="refresh-outline" size={18} color={colors.primary} />
                            <Text style={[styles.refreshBtnText, { color: colors.text }]}>Refresh</Text>
                        </View>
                    </TouchableOpacity>
                </ScrollView>

                {renderCategoryModal()}
                {renderCategoryFilterModal()}
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    
    container: {
        flex: 1,
    },
    keyboardView: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },

    
    headerContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingTop: Platform.OS === "ios" ? 16 : 40,
        marginBottom: 24,
    },
    headerGreeting: {
        fontSize: 14,
        fontWeight: "500",
        marginBottom: 4,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: "700",
        letterSpacing: -0.5,
    },
    currencyBadge: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
    },
    currencyBadgeText: {
        fontSize: 13,
        fontWeight: "600",
    },

    
    balanceCard: {
        borderRadius: 20,
        padding: 28,
        marginBottom: 20,
        overflow: "hidden",
        
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
        elevation: 12,
    },
    cardBlurEffect: {
        position: "absolute",
        top: -60,
        right: -60,
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: "rgba(255,255,255,0.03)",
    },
    loadingRateContainer: {
        alignItems: "center",
        justifyContent: "center",
        height: 60,
    },
    balanceLabel: {
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 1.5,
        marginBottom: 8,
    },
    balanceAmount: {
        fontSize: 42,
        fontWeight: "300",
        letterSpacing: -1,
        marginBottom: 4,
    },
    originalAmount: {
        fontSize: 13,
        marginBottom: 20,
    },
    balanceRow: {
        flexDirection: "row",
        marginTop: 20,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: "rgba(255,255,255,0.1)",
    },
    balanceItem: {
        flex: 1,
        alignItems: "center",
    },
    balanceDivider: {
        width: 1,
    },
    balanceItemLabel: {
        fontSize: 11,
        fontWeight: "500",
        letterSpacing: 0.5,
        marginBottom: 6,
    },
    balanceItemAmount: {
        fontSize: 18,
        fontWeight: "600",
    },

    
    errorBanner: {
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 16,
        marginBottom: 20,
    },
    errorBannerText: {
        fontSize: 13,
        fontWeight: "500",
        textAlign: "center",
    },

    
    incomeText: {
        color: "#059669",
    },
    expenseText: {
        color: "#DC2626",
    },

    
    formCard: {
        borderRadius: 20,
        padding: 24,
        marginBottom: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "700",
        letterSpacing: -0.3,
        marginBottom: 20,
    },

    
    segmentedControl: {
        flexDirection: "row",
        borderRadius: 12,
        padding: 4,
        marginBottom: 24,
    },
    segmentBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        alignItems: "center",
    },
    segmentBtnText: {
        fontSize: 14,
        fontWeight: "500",
    },

    
    bigInputContainer: {
        alignItems: "center",
        marginBottom: 28,
        paddingVertical: 20,
    },
    bigInputCurrency: {
        fontSize: 14,
        fontWeight: "600",
        letterSpacing: 1,
        marginBottom: 8,
    },
    bigInput: {
        fontSize: 48,
        fontWeight: "300",
        textAlign: "center",
        minWidth: 200,
    },

    
    inputGroup: {
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 1,
        marginBottom: 10,
    },
    input: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 16,
        fontSize: 16,
    },
    pickerBtn: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 16,
    },
    pickerBtnText: {
        fontSize: 16,
    },
    pickerBtnPlaceholder: {
        fontSize: 16,
        opacity: 0.5,
    },
    pickerArrow: {
        fontSize: 12,
        opacity: 0.5,
    },

    
    submitBtn: {
        borderRadius: 12,
        paddingVertical: 18,
        alignItems: "center",
        marginTop: 8,
    },
    submitBtnDisabled: {
        opacity: 0.6,
    },
    submitBtnText: {
        fontSize: 16,
        fontWeight: "600",
    },
    submitBtnIncome: {
        backgroundColor: "#059669",
    },
    submitBtnExpense: {
        backgroundColor: "#111827",
    },

    
    historyCard: {
        borderRadius: 20,
        padding: 24,
        marginBottom: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    historyHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 20,
    },
    historyTitle: {
        fontSize: 18,
        fontWeight: "700",
        letterSpacing: -0.3,
    },
    historyCount: {
        fontSize: 13,
        marginTop: 4,
    },

    
    exportBtn: {
        backgroundColor: "#111827",
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minWidth: 100,
        justifyContent: "center",
    },
    exportBtnDisabled: {
        opacity: 0.6,
    },
    exportBtnText: {
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "600",
    },

    
    filterTabs: {
        flexDirection: "row",
        borderRadius: 12,
        padding: 4,
        marginBottom: 20,
    },
    filterTab: {
        flex: 1,
        paddingVertical: 10,
        alignItems: "center",
        borderRadius: 10,
    },
    filterTabActive: {
        backgroundColor: "#111827",
    },
    filterTabText: {
        fontSize: 13,
        fontWeight: "500",
    },
    filterTabTextActive: {
        color: "#FFFFFF",
    },

    
    emptyState: {
        alignItems: "center",
        paddingVertical: 48,
    },
    emptyStateIcon: {
        fontSize: 48,
        marginBottom: 16,
        opacity: 0.5,
    },
    emptyStateText: {
        fontSize: 16,
        fontWeight: "600",
        marginBottom: 6,
    },
    emptyStateSubtext: {
        fontSize: 14,
    },

    
    transactionList: {
        gap: 12,
    },
    transactionItem: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderRadius: 14,
        padding: 16,
    },
    transactionLeft: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    transactionRight: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    transactionIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 14,
    },
    incomeIcon: {
        backgroundColor: "#D1FAE5",
    },
    expenseIcon: {
        backgroundColor: "#F3F4F6",
    },
    transactionIconText: {
        fontSize: 18,
        fontWeight: "600",
    },
    transactionDetails: {
        flex: 1,
    },
    transactionCategory: {
        fontSize: 15,
        fontWeight: "600",
        marginBottom: 3,
    },
    transactionDate: {
        fontSize: 13,
    },
    transactionNote: {
        fontSize: 12,
        fontStyle: "italic",
        marginTop: 3,
    },
    transactionAmount: {
        fontSize: 16,
        fontWeight: "600",
    },
    deleteBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "rgba(220, 38, 38, 0.1)",
        justifyContent: "center",
        alignItems: "center",
    },
    deleteBtnText: {
        fontSize: 14,
    },

    
    advancedFilters: {
        borderRadius: 14,
        padding: 16,
        marginBottom: 20,
    },
    advancedFiltersHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginBottom: 16,
    },
    advancedFiltersTitle: {
        fontSize: 14,
        fontWeight: "600",
    },
    filterRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 12,
    },
    filterLabel: {
        width: 70,
        fontSize: 13,
        fontWeight: "500",
    },
    filterPicker: {
        flex: 1,
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    filterPickerText: {
        fontSize: 14,
    },
    filterDateBtn: {
        flex: 1,
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    filterDateText: {
        fontSize: 14,
    },
    filterDatePlaceholder: {
        fontSize: 14,
        opacity: 0.5,
    },
    clearFiltersBtn: {
        backgroundColor: "#FEE2E2",
        borderRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        marginTop: 8,
    },
    clearFiltersBtnText: {
        color: "#DC2626",
        fontSize: 14,
        fontWeight: "600",
    },

    
    datePickerModal: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.6)",
        justifyContent: "flex-end",
    },
    datePickerModalCentered: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.7)",
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
    },
    datePickerContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 40,
        alignItems: "center",
    },
    datePickerContentCentered: {
        borderRadius: 20,
        padding: 24,
        alignItems: "center",
        width: "100%",
        maxWidth: 340,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 10,
    },
    datePickerWrapper: {
        borderRadius: 12,
        overflow: "hidden",
        width: "100%",
        marginBottom: 8,
    },
    datePickerCentered: {
        width: "100%",
        height: 180,
    },
    datePickerTitle: {
        fontSize: 20,
        fontWeight: "700",
        textAlign: "center",
        marginBottom: 24,
        letterSpacing: -0.3,
        alignSelf: "center",
    },
    datePicker: {
        width: "100%",
        alignSelf: "center",
    },
    datePickerDoneBtn: {
        borderRadius: 14,
        paddingVertical: 18,
        alignItems: "center",
        marginTop: 24,
        width: "100%",
    },
    datePickerDoneBtnText: {
        fontSize: 16,
        fontWeight: "600",
    },

    
    refreshBtn: {
        borderRadius: 14,
        paddingVertical: 14,
        paddingHorizontal: 24,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 24,
        borderWidth: 1,
        alignSelf: "center",
    },
    refreshBtnContent: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    refreshBtnIcon: {
        fontSize: 18,
        fontWeight: "600",
    },
    refreshBtnText: {
        fontSize: 15,
        fontWeight: "600",
    },

    
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.5)",
        justifyContent: "flex-end",
    },
    modalContent: {
        backgroundColor: "#FFFFFF",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: "70%",
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#111827",
        textAlign: "center",
        marginBottom: 20,
    },
    categoryOption: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 12,
        marginBottom: 8,
        backgroundColor: "#F3F4F6",
    },
    categoryOptionSelected: {
        backgroundColor: "#111827",
    },
    categoryOptionText: {
        fontSize: 16,
        color: "#111827",
    },
    categoryOptionTextSelected: {
        color: "#FFFFFF",
    },
    modalCloseBtn: {
        marginTop: 16,
        paddingVertical: 16,
        alignItems: "center",
        borderRadius: 12,
    },
    modalCloseBtnText: {
        fontSize: 16,
        fontWeight: "600",
    },

    
    currencyOptionSymbol: {
        fontSize: 20,
        width: 40,
        textAlign: "center",
    },
    currencyOptionInfo: {
        flex: 1,
        marginLeft: 12,
    },
    currencyOptionName: {
        fontSize: 13,
        color: "#6B7280",
        marginTop: 2,
    },

    
    typeToggle: {
        flexDirection: "row",
        marginBottom: 20,
        gap: 12,
    },
    typeBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
    },
    typeBtnActiveExpense: {
        backgroundColor: "#111827",
    },
    typeBtnActiveIncome: {
        backgroundColor: "#059669",
    },
    typeBtnText: {
        fontSize: 14,
        fontWeight: "500",
        color: "#6B7280",
    },
    typeBtnTextActive: {
        color: "#FFFFFF",
    },
    formTitle: {
        fontSize: 18,
        fontWeight: "700",
        marginBottom: 20,
    },
    expenseText: {
        color: "#f87171",
    },

    
    formCard: {
        backgroundColor: "#fff",
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    formTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#1a1a2e",
        marginBottom: 16,
    },
    typeToggle: {
        flexDirection: "row",
        backgroundColor: "#f0f0f0",
        borderRadius: 12,
        padding: 4,
        marginBottom: 16,
    },
    typeBtn: {
        flex: 1,
        paddingVertical: 12,
        alignItems: "center",
        borderRadius: 10,
    },
    typeBtnActiveExpense: {
        backgroundColor: "#f87171",
    },
    typeBtnActiveIncome: {
        backgroundColor: "#4ade80",
    },
    typeBtnText: {
        fontSize: 16,
        fontWeight: "500",
        color: "#666",
    },
    typeBtnTextActive: {
        color: "#fff",
    },
    inputGroup: {
        marginBottom: 16,
    },
    inputLabel: {
        fontSize: 14,
        color: "#666",
        marginBottom: 6,
        fontWeight: "500",
    },
    input: {
        backgroundColor: "#f8f9fa",
        borderWidth: 1,
        borderColor: "#e0e0e0",
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: "#1a1a2e",
    },
    pickerBtn: {
        backgroundColor: "#f8f9fa",
        borderWidth: 1,
        borderColor: "#e0e0e0",
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    pickerBtnText: {
        fontSize: 16,
        color: "#1a1a2e",
    },
    pickerBtnPlaceholder: {
        fontSize: 16,
        color: "#999",
    },
    pickerArrow: {
        color: "#999",
        fontSize: 12,
    },
    submitBtn: {
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: "center",
        marginTop: 8,
    },
    submitBtnExpense: {
        backgroundColor: "#f87171",
    },
    submitBtnIncome: {
        backgroundColor: "#4ade80",
    },
    submitBtnDisabled: {
        opacity: 0.6,
    },
    submitBtnText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
    },

    
    historyCard: {
        backgroundColor: "#fff",
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    historyHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 16,
    },
    historyTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#1a1a2e",
    },
    historyCount: {
        fontSize: 14,
        color: "#999",
        marginTop: 2,
    },
    exportBtn: {
        backgroundColor: "#4f46e5",
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 10,
        flexDirection: "row",
        alignItems: "center",
        minWidth: 110,
        justifyContent: "center",
    },
    exportBtnDisabled: {
        opacity: 0.6,
    },
    exportBtnText: {
        color: "#fff",
        fontSize: 13,
        fontWeight: "600",
    },
    filterTabs: {
        flexDirection: "row",
        backgroundColor: "#f0f0f0",
        borderRadius: 10,
        padding: 4,
        marginBottom: 16,
    },
    filterTab: {
        flex: 1,
        paddingVertical: 8,
        alignItems: "center",
        borderRadius: 8,
    },
    filterTabActive: {
        backgroundColor: "#1a1a2e",
    },
    filterTabText: {
        fontSize: 14,
        color: "#666",
        fontWeight: "500",
    },
    filterTabTextActive: {
        color: "#fff",
    },
    emptyState: {
        alignItems: "center",
        paddingVertical: 40,
    },
    emptyStateIcon: {
        fontSize: 48,
        marginBottom: 12,
    },
    emptyStateText: {
        fontSize: 16,
        color: "#666",
        fontWeight: "500",
    },
    emptyStateSubtext: {
        fontSize: 14,
        color: "#999",
        marginTop: 4,
    },
    transactionList: {
        gap: 12,
    },
    transactionItem: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: "#f8f9fa",
        borderRadius: 12,
        padding: 14,
        marginBottom: 8,
    },
    transactionLeft: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    transactionRight: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    transactionIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },
    incomeIcon: {
        backgroundColor: "rgba(74, 222, 128, 0.2)",
    },
    expenseIcon: {
        backgroundColor: "rgba(248, 113, 113, 0.2)",
    },
    transactionIconText: {
        fontSize: 18,
        fontWeight: "bold",
    },
    transactionDetails: {
        flex: 1,
    },
    transactionCategory: {
        fontSize: 15,
        fontWeight: "500",
        color: "#1a1a2e",
    },
    transactionDate: {
        fontSize: 12,
        color: "#999",
        marginTop: 2,
    },
    transactionNote: {
        fontSize: 12,
        color: "#666",
        fontStyle: "italic",
        marginTop: 2,
    },
    transactionAmount: {
        fontSize: 16,
        fontWeight: "600",
    },
    deleteBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "rgba(248, 113, 113, 0.15)",
        justifyContent: "center",
        alignItems: "center",
    },
    deleteBtnText: {
        fontSize: 16,
    },

    
    advancedFilters: {
        backgroundColor: "#f8f9fa",
        borderRadius: 12,
        padding: 14,
        marginBottom: 16,
    },
    advancedFiltersTitle: {
        fontSize: 14,
        fontWeight: "600",
        color: "#1a1a2e",
        marginBottom: 12,
    },
    filterRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 10,
    },
    filterLabel: {
        width: 70,
        fontSize: 14,
        color: "#666",
        fontWeight: "500",
    },
    filterPicker: {
        flex: 1,
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#e0e0e0",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    filterPickerText: {
        fontSize: 14,
        color: "#1a1a2e",
    },
    filterDateInput: {
        flex: 1,
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#e0e0e0",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
        color: "#1a1a2e",
    },
    filterDateBtn: {
        flex: 1,
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#e0e0e0",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 12,
    },
    filterDateText: {
        fontSize: 14,
        color: "#1a1a2e",
    },
    filterDatePlaceholder: {
        fontSize: 14,
        color: "#999",
    },

    
    datePickerModal: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.5)",
        justifyContent: "flex-end",
    },
    datePickerContent: {
        backgroundColor: "#fff",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        paddingBottom: 40,
    },
    datePickerTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#1a1a2e",
        textAlign: "center",
        marginBottom: 16,
    },
    datePicker: {
        backgroundColor: "#fff",
    },
    datePickerDoneBtn: {
        backgroundColor: "#1a1a2e",
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
        marginTop: 16,
    },
    datePickerDoneBtnText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
    },

    clearFiltersBtn: {
        backgroundColor: "#f87171",
        borderRadius: 8,
        paddingVertical: 10,
        alignItems: "center",
        marginTop: 6,
    },
    clearFiltersBtnText: {
        color: "#fff",
        fontSize: 14,
        fontWeight: "500",
    },

    deleteHint: {
        textAlign: "center",
        fontSize: 12,
        color: "#999",
        marginTop: 16,
    },
    refreshBtn: {
        backgroundColor: "#e0e7ff",
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
    },
    refreshBtnText: {
        color: "#4f46e5",
        fontSize: 14,
        fontWeight: "500",
    },

    
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.5)",
        justifyContent: "flex-end",
    },
    modalContent: {
        backgroundColor: "#fff",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        maxHeight: "60%",
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#1a1a2e",
        textAlign: "center",
        marginBottom: 16,
    },
    categoryOption: {
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 10,
        marginBottom: 8,
        backgroundColor: "#f8f9fa",
    },
    categoryOptionSelected: {
        backgroundColor: "#1a1a2e",
    },
    categoryOptionText: {
        fontSize: 16,
        color: "#1a1a2e",
    },
    categoryOptionTextSelected: {
        color: "#fff",
    },
    modalCloseBtn: {
        marginTop: 12,
        paddingVertical: 14,
        alignItems: "center",
        backgroundColor: "#f0f0f0",
        borderRadius: 12,
    },
    modalCloseBtnText: {
        fontSize: 16,
        color: "#666",
        fontWeight: "500",
    },
});

export default TransactionsScreen;
