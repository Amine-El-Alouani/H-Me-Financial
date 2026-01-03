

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
import { useTheme } from "../context/ThemeContext";

const AuthScreen = () => {
    const { isLoading: authLoading, error: authError, login, register, clearError } = useAuth();
    const { theme, isDarkMode } = useTheme();
    const colors = theme.colors;

    
    const [isLoginMode, setIsLoginMode] = useState(true);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    
    useEffect(() => {
        if (authError) {
            clearError();
        }
    }, [email, password, confirmPassword]);

    
    const isValidEmail = (emailValue) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(emailValue);
    };

    
    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert("Missing Fields", "Please enter your email and password");
            return;
        }
        if (!isValidEmail(email)) {
            Alert.alert("Invalid Email", "Please enter a valid email address");
            return;
        }

        setIsProcessing(true);

        const result = await login(email, password);

        if (result.success) {
            
            setEmail("");
            setPassword("");
        } else {
            Alert.alert("Login Failed", result.error);
        }
        setIsProcessing(false);
    };

    
    const handleRegister = async () => {
        if (!email || !password || !confirmPassword) {
            Alert.alert("Missing Fields", "Please fill in all fields");
            return;
        }
        if (!isValidEmail(email)) {
            Alert.alert("Invalid Email", "Please enter a valid email address");
            return;
        }
        if (password.length < 6) {
            Alert.alert("Weak Password", "Password must be at least 6 characters");
            return;
        }
        if (password !== confirmPassword) {
            Alert.alert("Password Mismatch", "Passwords do not match");
            return;
        }

        setIsProcessing(true);

        const result = await register(email, password);

        if (result.success) {
            Alert.alert("Welcome!", "Your account has been created successfully");
            setEmail("");
            setPassword("");
            setConfirmPassword("");
        } else {
            Alert.alert("Registration Failed", result.error);
        }
        setIsProcessing(false);
    };

    
    const toggleMode = () => {
        setIsLoginMode(!isLoginMode);
        setPassword("");
        setConfirmPassword("");
        clearError();
    };

    
    if (authLoading) {
        return (
            <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textMuted }]}>Loading...</Text>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={[styles.container, { backgroundColor: colors.background }]}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {}
                <View style={[styles.topBar, { backgroundColor: "#111827" }]}>
                    <View style={styles.brandContainer}>
                        <View style={styles.logoIcon}>
                            <Text style={styles.logoLetter}>H</Text>
                        </View>
                        <View style={styles.brandTextContainer}>
                            <Text style={styles.brandName}>H-Me</Text>
                            <Text style={styles.brandTagline}>FINANCIAL</Text>
                        </View>
                    </View>
                </View>

                {}
                <View style={styles.welcomeContainer}>
                    <Text style={[styles.welcomeTitle, { color: colors.text }]}>
                        {isLoginMode ? "Welcome back" : "Get started"}
                    </Text>
                    <Text style={[styles.welcomeSubtitle, { color: colors.textMuted }]}>
                        {isLoginMode ? "Sign in to access your account" : "Create an account to continue"}
                    </Text>
                </View>

                {}
                <View style={styles.formContainer}>
                    {}
                    <View style={styles.inputGroup}>
                        <Text style={[styles.inputLabel, { color: colors.textMuted }]}>EMAIL</Text>
                        <TextInput
                            style={[
                                styles.input,
                                {
                                    backgroundColor: colors.inputBackground,
                                    borderColor: colors.inputBorder,
                                    color: colors.inputText,
                                },
                            ]}
                            placeholder="you@example.com"
                            placeholderTextColor={colors.textLight}
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    </View>

                    {}
                    <View style={styles.inputGroup}>
                        <Text style={[styles.inputLabel, { color: colors.textMuted }]}>PASSWORD</Text>
                        <View style={styles.passwordContainer}>
                            <TextInput
                                style={[
                                    styles.input,
                                    styles.passwordInput,
                                    {
                                        backgroundColor: colors.inputBackground,
                                        borderColor: colors.inputBorder,
                                        color: colors.inputText,
                                    },
                                ]}
                                placeholder={isLoginMode ? "Enter password" : "Min. 6 characters"}
                                placeholderTextColor={colors.textLight}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
                                <Text style={[styles.eyeText, { color: colors.textMuted }]}>
                                    {showPassword ? "Hide" : "Show"}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {}
                    {!isLoginMode && (
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textMuted }]}>CONFIRM PASSWORD</Text>
                            <TextInput
                                style={[
                                    styles.input,
                                    {
                                        backgroundColor: colors.inputBackground,
                                        borderColor: colors.inputBorder,
                                        color: colors.inputText,
                                    },
                                ]}
                                placeholder="Re-enter password"
                                placeholderTextColor={colors.textLight}
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                            />
                        </View>
                    )}

                    {}
                    {authError && (
                        <View style={[styles.errorContainer, { backgroundColor: colors.dangerLight }]}>
                            <Text style={[styles.errorText, { color: colors.danger }]}>{authError}</Text>
                        </View>
                    )}

                    {}
                    <TouchableOpacity
                        style={[
                            styles.submitButton,
                            { backgroundColor: colors.primary },
                            isProcessing && styles.submitButtonDisabled,
                        ]}
                        onPress={isLoginMode ? handleLogin : handleRegister}
                        disabled={isProcessing}
                        activeOpacity={0.8}
                    >
                        {isProcessing ? (
                            <ActivityIndicator size="small" color={colors.mode === "dark" ? colors.primary : "#FFFFFF"} />
                        ) : (
                            <Text style={[styles.submitButtonText, { color: isDarkMode ? colors.background : "#FFFFFF" }]}>
                                {isLoginMode ? "Sign In" : "Create Account"}
                            </Text>
                        )}
                    </TouchableOpacity>

                    {}
                    <View style={styles.toggleContainer}>
                        <Text style={[styles.toggleText, { color: colors.textMuted }]}>
                            {isLoginMode ? "Don't have an account?" : "Already have an account?"}
                        </Text>
                        <TouchableOpacity onPress={toggleMode} activeOpacity={0.7}>
                            <Text style={[styles.toggleLink, { color: colors.primary }]}>
                                {isLoginMode ? " Sign up" : " Sign in"}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {}
                <View style={[styles.featuresContainer, { borderTopColor: colors.border }]}>
                    <View style={styles.featuresList}>
                        <View style={styles.featureItem}>
                            <View style={[styles.featureIcon, { backgroundColor: colors.successLight }]}>
                                <Ionicons name="stats-chart-outline" size={22} color={colors.success} />
                            </View>
                            <Text style={[styles.featureText, { color: colors.textSecondary }]}>Analytics</Text>
                        </View>

                        <View style={styles.featureItem}>
                            <View style={[styles.featureIcon, { backgroundColor: colors.surfaceSecondary }]}>
                                <Ionicons name="shield-checkmark-outline" size={22} color={colors.text} />
                            </View>
                            <Text style={[styles.featureText, { color: colors.textSecondary }]}>Secure</Text>
                        </View>

                        <View style={styles.featureItem}>
                            <View style={[styles.featureIcon, { backgroundColor: colors.surfaceSecondary }]}>
                                <Ionicons name="swap-horizontal-outline" size={22} color={colors.text} />
                            </View>
                            <Text style={[styles.featureText, { color: colors.textSecondary }]}>Multi-Currency</Text>
                        </View>
                    </View>
                </View>

                {}
                <Text style={[styles.footer, { color: colors.textLight }]}>© 2025 H-Me Financial. All rights reserved.</Text>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingTop: 24,
        paddingBottom: 40,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    loadingText: {
        marginTop: 16,
        fontSize: 15,
        fontWeight: "500",
    },

    
    topBar: {
        marginHorizontal: -24,
        marginTop: Platform.OS === "ios" ? -24 : -24,
        paddingHorizontal: 24,
        paddingTop: Platform.OS === "ios" ? 70 : 50,
        paddingBottom: 24,
        marginBottom: 40,
        alignItems: "center",
    },
    brandContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
    },
    logoIcon: {
        width: 52,
        height: 52,
        borderRadius: 14,
        backgroundColor: "rgba(255, 255, 255, 0.2)",
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 2,
        borderColor: "rgba(255, 255, 255, 0.3)",
    },
    logoLetter: {
        fontSize: 28,
        fontWeight: "800",
        color: "#FFFFFF",
    },
    brandTextContainer: {
        alignItems: "flex-start",
    },
    brandName: {
        fontSize: 28,
        fontWeight: "800",
        color: "#FFFFFF",
        letterSpacing: -0.5,
    },
    brandTagline: {
        fontSize: 11,
        fontWeight: "600",
        color: "rgba(255, 255, 255, 0.7)",
        letterSpacing: 3,
        marginTop: -2,
    },

    
    welcomeContainer: {
        marginBottom: 32,
    },
    welcomeTitle: {
        fontSize: 32,
        fontWeight: "700",
        letterSpacing: -0.5,
        marginBottom: 8,
    },
    welcomeSubtitle: {
        fontSize: 16,
        lineHeight: 24,
    },

    
    formContainer: {
        marginBottom: 40,
    },
    inputGroup: {
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 1,
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 16,
        fontSize: 16,
    },
    passwordContainer: {
        position: "relative",
    },
    passwordInput: {
        paddingRight: 70,
    },
    eyeButton: {
        position: "absolute",
        right: 16,
        top: 0,
        bottom: 0,
        justifyContent: "center",
    },
    eyeText: {
        fontSize: 14,
        fontWeight: "500",
    },

    
    errorContainer: {
        borderRadius: 12,
        padding: 14,
        marginBottom: 20,
    },
    errorText: {
        fontSize: 14,
        fontWeight: "500",
    },

    
    submitButton: {
        borderRadius: 12,
        paddingVertical: 18,
        alignItems: "center",
        marginTop: 8,
    },
    submitButtonDisabled: {
        opacity: 0.7,
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: "600",
    },

    
    toggleContainer: {
        flexDirection: "row",
        justifyContent: "center",
        marginTop: 24,
    },
    toggleText: {
        fontSize: 15,
    },
    toggleLink: {
        fontSize: 15,
        fontWeight: "600",
    },

    
    featuresContainer: {
        borderTopWidth: 1,
        paddingTop: 32,
        marginBottom: 24,
    },
    featuresTitle: {
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 1,
        textAlign: "center",
        marginBottom: 24,
    },
    featuresList: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    featureItem: {
        alignItems: "center",
        flex: 1,
    },
    featureIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 8,
    },
    featureEmoji: {
        fontSize: 24,
        fontWeight: "300",
    },
    featureText: {
        fontSize: 12,
        fontWeight: "600",
        textAlign: "center",
    },

    
    footer: {
        textAlign: "center",
        fontSize: 12,
    },
});

export default AuthScreen;
