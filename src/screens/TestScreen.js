

import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
    ActivityIndicator,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useTransactions } from "../context/TransactionContext";
import { fetchExchangeRate } from "../services/currencyAPI";
import { formatCurrency } from "../utils/calculations";

const TestScreen = () => {
    
    const {
        user,
        isAuthenticated,
        isLoading: authLoading,
        error: authError,
        login,
        register,
        signOut,
        clearError,
    } = useAuth();

    
    const {
        transactions,
        totalBalance,
        totalIncome,
        totalExpense,
        isLoading: txLoading,
        error: txError,
        fetchTransactions,
        addTransaction,
        deleteTransaction,
    } = useTransactions();

    
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [exchangeRate, setExchangeRate] = useState(null);
    const [lastAction, setLastAction] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);

    
    useEffect(() => {
        if (isAuthenticated) {
            fetchTransactions();
        }
    }, [isAuthenticated]);

    
    useEffect(() => {
        if (authError) {
            clearError();
        }
    }, [email, password]);

    
    const isValidEmail = (emailValue) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(emailValue);
    };

    
    const handleRegister = async () => {
        if (!email || !password) {
            Alert.alert("Error", "Please enter email and password");
            return;
        }
        if (!isValidEmail(email)) {
            Alert.alert("Error", "Please enter a valid email address");
            return;
        }
        if (password.length < 6) {
            Alert.alert("Error", "Password must be at least 6 characters");
            return;
        }

        setIsProcessing(true);
        setLastAction("Registering...");

        const result = await register(email, password);

        if (result.success) {
            setLastAction(`✅ Registered! User ID: ${result.user.uid}`);
            Alert.alert("Success", "Account created successfully!");
            setEmail("");
            setPassword("");
        } else {
            setLastAction(`❌ Registration failed: ${result.error}`);
            Alert.alert("Registration Failed", result.error);
        }
        setIsProcessing(false);
    };

    
    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert("Error", "Please enter email and password");
            return;
        }
        if (!isValidEmail(email)) {
            Alert.alert("Error", "Please enter a valid email address");
            return;
        }

        setIsProcessing(true);
        setLastAction("Logging in...");

        const result = await login(email, password);

        if (result.success) {
            setLastAction(`✅ Logged in! User ID: ${result.user.uid}`);
            setEmail("");
            setPassword("");
        } else {
            setLastAction(`❌ Login failed: ${result.error}`);
            Alert.alert("Login Failed", result.error);
        }
        setIsProcessing(false);
    };

    
    const handleLogout = async () => {
        setIsProcessing(true);
        setLastAction("Logging out...");

        const result = await signOut();

        if (result.success) {
            setLastAction("✅ Logged out successfully");
        } else {
            setLastAction(`❌ Logout failed: ${result.error}`);
        }
        setIsProcessing(false);
    };

    
    const handleAddTransaction = async () => {
        if (!isAuthenticated) {
            Alert.alert("Error", "Please login first");
            return;
        }

        setIsProcessing(true);
        setLastAction("Adding transaction...");

        const dummyTransaction = {
            amount: Math.floor(Math.random() * 1000) + 100,
            type: Math.random() > 0.5 ? "INCOME" : "EXPENSE",
            category: Math.random() > 0.5 ? "Salary" : "Food",
            date: new Date().toISOString().split("T")[0],
        };

        const result = await addTransaction(dummyTransaction);

        if (result.success) {
            setLastAction(`✅ Added ${dummyTransaction.type}: $${dummyTransaction.amount}`);
        } else {
            setLastAction(`❌ Add failed: ${result.error}`);
            Alert.alert("Error", result.error);
        }
        setIsProcessing(false);
    };

    
    const handleFetchTransactions = async () => {
        if (!isAuthenticated) {
            Alert.alert("Error", "Please login first");
            return;
        }

        setIsProcessing(true);
        setLastAction("Fetching transactions...");

        const result = await fetchTransactions();

        if (result.success) {
            setLastAction(`✅ Fetched ${result.transactions?.length || 0} transactions`);
        } else {
            setLastAction(`❌ Fetch failed: ${result.error}`);
        }
        setIsProcessing(false);
    };

    
    const handleDeleteTransaction = async () => {
        if (!isAuthenticated) {
            Alert.alert("Error", "Please login first");
            return;
        }

        if (transactions.length === 0) {
            Alert.alert("Error", "No transactions to delete");
            return;
        }

        const lastTx = transactions[0];
        setIsProcessing(true);
        setLastAction("Deleting transaction...");

        const success = await deleteTransaction(lastTx.id);

        if (success) {
            setLastAction(`✅ Deleted: ${lastTx.type} $${lastTx.amount}`);
        } else {
            setLastAction("❌ Delete failed");
        }
        setIsProcessing(false);
    };

    
    const handleCheckAPI = async () => {
        setIsProcessing(true);
        setLastAction("Fetching exchange rate...");

        try {
            const rate = await fetchExchangeRate("USD", "MAD");
            setExchangeRate(rate);
            setLastAction(`✅ USD/MAD Rate: ${rate.toFixed(4)}`);
        } catch (err) {
            setLastAction(`❌ API Error: ${err.message}`);
        }
        setIsProcessing(false);
    };

    
    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                {}
                <View style={styles.header}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <Ionicons name="wallet-outline" size={28} color="#007AFF" />
                        <Text style={styles.headerTitle}>H-Me Financial</Text>
                    </View>
                    <Text style={styles.headerSubtitle}>Test Harness</Text>
                </View>

                {}
                <View style={styles.card}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                        <Ionicons name="lock-closed-outline" size={20} color="#007AFF" />
                        <Text style={styles.cardTitle}>Authentication Status</Text>
                    </View>
                    {authLoading ? (
                        <View style={styles.statusRow}>
                            <ActivityIndicator size="small" color="#007AFF" />
                            <Text style={[styles.statusText, { marginLeft: 10 }]}>Checking auth...</Text>
                        </View>
                    ) : (
                        <View style={styles.statusRow}>
                            <View
                                style={[
                                    styles.statusIndicator,
                                    { backgroundColor: isAuthenticated ? "#4CAF50" : "#F44336" },
                                ]}
                            />
                            <Text style={styles.statusText}>{isAuthenticated ? "Logged In" : "Not Logged In"}</Text>
                        </View>
                    )}
                    {user && (
                        <View style={styles.userInfo}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                                <Ionicons name="mail-outline" size={16} color="#666" />
                                <Text style={styles.userInfoText}>{user.email}</Text>
                            </View>
                            <Text style={styles.userInfoTextSmall}>ID: {user.uid}</Text>
                        </View>
                    )}
                    {authError && (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                            <Ionicons name="warning-outline" size={16} color="#F44336" />
                            <Text style={styles.errorText}>{authError}</Text>
                        </View>
                    )}
                </View>

                {}
                {!isAuthenticated && !authLoading && (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>🔑 Login / Register</Text>

                        <TextInput
                            style={styles.input}
                            placeholder="Email address"
                            placeholderTextColor="#999"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Password (min 6 characters)"
                            placeholderTextColor="#999"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                            autoCapitalize="none"
                        />

                        <View style={styles.buttonRow}>
                            <TouchableOpacity
                                style={[styles.button, styles.buttonPrimary]}
                                onPress={handleLogin}
                                disabled={isProcessing}
                            >
                                <Text style={styles.buttonText}>Login</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.button, styles.buttonSecondary]}
                                onPress={handleRegister}
                                disabled={isProcessing}
                            >
                                <Text style={styles.buttonTextSecondary}>Register</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                {}
                {isAuthenticated && (
                    <View style={styles.card}>
                        <TouchableOpacity
                            style={[styles.button, styles.buttonDanger, styles.buttonFull]}
                            onPress={handleLogout}
                            disabled={isProcessing}
                        >
                            <Text style={styles.buttonText}>🚪 Logout</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {}
                <View style={styles.card}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                        <Ionicons name="cash-outline" size={20} color="#007AFF" />
                        <Text style={styles.cardTitle}>Financial Summary</Text>
                    </View>
                    <View style={styles.balanceContainer}>
                        <View style={[styles.balanceBox, styles.incomeBox]}>
                            <Text style={styles.balanceLabel}>Income</Text>
                            <Text style={[styles.balanceValue, styles.incomeValue]}>{formatCurrency(totalIncome)}</Text>
                        </View>
                        <View style={[styles.balanceBox, styles.expenseBox]}>
                            <Text style={styles.balanceLabel}>Expense</Text>
                            <Text style={[styles.balanceValue, styles.expenseValue]}>{formatCurrency(totalExpense)}</Text>
                        </View>
                    </View>
                    <View style={[styles.balanceBox, styles.totalBox]}>
                        <Text style={styles.balanceLabel}>Total Balance</Text>
                        <Text style={[styles.balanceValueLarge, { color: totalBalance >= 0 ? "#4CAF50" : "#F44336" }]}>
                            {formatCurrency(totalBalance)}
                        </Text>
                    </View>
                    <View
                        style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 6,
                            justifyContent: "center",
                            marginTop: 8,
                        }}
                    >
                        <Ionicons name="stats-chart-outline" size={16} color="#666" />
                        <Text style={styles.transactionCount}>{transactions.length} transaction(s)</Text>
                    </View>
                </View>

                {}
                <View style={styles.card}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                        <Ionicons name="server-outline" size={20} color="#007AFF" />
                        <Text style={styles.cardTitle}>Firestore Operations</Text>
                    </View>

                    <TouchableOpacity
                        style={[styles.button, styles.buttonPrimary, styles.buttonFull]}
                        onPress={handleAddTransaction}
                        disabled={isProcessing || !isAuthenticated}
                    >
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center" }}>
                            <Ionicons name="add-circle-outline" size={18} color="#FFF" />
                            <Text style={styles.buttonText}>Add Random Transaction</Text>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.button, styles.buttonSecondary, styles.buttonFull]}
                        onPress={handleFetchTransactions}
                        disabled={isProcessing || !isAuthenticated}
                    >
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center" }}>
                            <Ionicons name="refresh-outline" size={18} color="#007AFF" />
                            <Text style={styles.buttonTextSecondary}>Refresh Transactions</Text>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.button, styles.buttonWarning, styles.buttonFull]}
                        onPress={handleDeleteTransaction}
                        disabled={isProcessing || !isAuthenticated || transactions.length === 0}
                    >
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center" }}>
                            <Ionicons name="trash-outline" size={18} color="#FFF" />
                            <Text style={styles.buttonText}>Delete Last Transaction</Text>
                        </View>
                    </TouchableOpacity>

                    {txError && <Text style={styles.errorText}>Error: {txError}</Text>}
                </View>

                {}
                <View style={styles.card}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                        <Ionicons name="globe-outline" size={20} color="#007AFF" />
                        <Text style={styles.cardTitle}>Currency Exchange</Text>
                    </View>

                    <TouchableOpacity
                        style={[styles.button, styles.buttonPrimary, styles.buttonFull]}
                        onPress={handleCheckAPI}
                        disabled={isProcessing}
                    >
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center" }}>
                            <Ionicons name="swap-horizontal-outline" size={18} color="#FFF" />
                            <Text style={styles.buttonText}>Check USD → MAD Rate</Text>
                        </View>
                    </TouchableOpacity>

                    {exchangeRate && (
                        <View style={styles.rateBox}>
                            <Text style={styles.rateLabel}>Current Rate</Text>
                            <Text style={styles.rateValue}>1 USD = {exchangeRate.toFixed(4)} MAD</Text>
                        </View>
                    )}
                </View>

                {}
                <View style={styles.card}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                        <Ionicons name="list-outline" size={20} color="#007AFF" />
                        <Text style={styles.cardTitle}>Activity Log</Text>
                    </View>
                    <View style={styles.logBox}>
                        {isProcessing && <ActivityIndicator size="small" color="#007AFF" style={{ marginRight: 10 }} />}
                        <Text style={styles.logText}>{lastAction || "No recent activity"}</Text>
                    </View>
                </View>

                {}
                <View style={{ height: 40 }} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F0F4F8",
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#F0F4F8",
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: "#666",
    },
    header: {
        alignItems: "center",
        marginBottom: 20,
        paddingTop: 10,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#1A1A2E",
    },
    headerSubtitle: {
        fontSize: 14,
        color: "#666",
        marginTop: 4,
    },
    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#1A1A2E",
        marginBottom: 16,
    },
    statusRow: {
        flexDirection: "row",
        alignItems: "center",
    },
    statusIndicator: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 10,
    },
    statusText: {
        fontSize: 16,
        fontWeight: "500",
        color: "#333",
    },
    userInfo: {
        marginTop: 12,
        padding: 12,
        backgroundColor: "#F0F4F8",
        borderRadius: 8,
    },
    userInfoText: {
        fontSize: 14,
        color: "#333",
        fontWeight: "500",
    },
    userInfoTextSmall: {
        fontSize: 12,
        color: "#666",
        marginTop: 4,
    },
    input: {
        backgroundColor: "#F5F7FA",
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: "#E0E6ED",
        color: "#333",
    },
    buttonRow: {
        flexDirection: "row",
        gap: 12,
    },
    button: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
    },
    buttonFull: {
        marginBottom: 12,
    },
    buttonPrimary: {
        backgroundColor: "#007AFF",
    },
    buttonSecondary: {
        backgroundColor: "#FFFFFF",
        borderWidth: 2,
        borderColor: "#007AFF",
    },
    buttonDanger: {
        backgroundColor: "#F44336",
    },
    buttonWarning: {
        backgroundColor: "#FF9800",
    },
    buttonText: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "600",
    },
    buttonTextSecondary: {
        color: "#007AFF",
        fontSize: 16,
        fontWeight: "600",
    },
    balanceContainer: {
        flexDirection: "row",
        gap: 12,
        marginBottom: 12,
    },
    balanceBox: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        alignItems: "center",
    },
    incomeBox: {
        backgroundColor: "#E8F5E9",
    },
    expenseBox: {
        backgroundColor: "#FFEBEE",
    },
    totalBox: {
        backgroundColor: "#E3F2FD",
        marginBottom: 12,
    },
    balanceLabel: {
        fontSize: 12,
        color: "#666",
        marginBottom: 4,
    },
    balanceValue: {
        fontSize: 18,
        fontWeight: "bold",
    },
    balanceValueLarge: {
        fontSize: 24,
        fontWeight: "bold",
    },
    incomeValue: {
        color: "#4CAF50",
    },
    expenseValue: {
        color: "#F44336",
    },
    transactionCount: {
        textAlign: "center",
        color: "#666",
        fontSize: 14,
    },
    rateBox: {
        backgroundColor: "#FFF8E1",
        padding: 16,
        borderRadius: 12,
        alignItems: "center",
    },
    rateLabel: {
        fontSize: 12,
        color: "#666",
        marginBottom: 4,
    },
    rateValue: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#F9A825",
    },
    logBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F5F7FA",
        padding: 16,
        borderRadius: 12,
    },
    logText: {
        flex: 1,
        fontSize: 14,
        color: "#333",
    },
    errorText: {
        color: "#F44336",
        fontSize: 14,
        marginTop: 8,
    },
});

export default TestScreen;
