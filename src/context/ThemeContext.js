

import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";


const THEME_STORAGE_KEY = "@hme_financial_theme";


export const lightTheme = {
    mode: "light",
    colors: {
        
        background: "#FAFAFA",
        surface: "#FFFFFF",
        surfaceSecondary: "#F3F4F6",

        
        primary: "#111827",
        primaryLight: "#374151",
        accent: "#6B7280",

        
        text: "#111827",
        textSecondary: "#4B5563",
        textMuted: "#6B7280",
        textLight: "#9CA3AF",

        
        border: "#E5E7EB",
        borderLight: "#F3F4F6",
        borderFocus: "#111827",

        
        success: "#059669",
        successLight: "#D1FAE5",
        danger: "#DC2626",
        dangerLight: "#FEE2E2",
        warning: "#D97706",

        
        cardBackground: "#111827",
        cardText: "#FFFFFF",
        cardTextMuted: "#9CA3AF",

        
        tabBar: "#FFFFFF",
        tabBarBorder: "#E5E7EB",
        tabBarInactive: "#9CA3AF",

        
        inputBackground: "#F3F4F6",
        inputBorder: "#E5E7EB",
        inputText: "#111827",

        
        shadowColor: "#000000",
    },
};

export const darkTheme = {
    mode: "dark",
    colors: {
        
        background: "#0F0F0F",
        surface: "#1A1A1A",
        surfaceSecondary: "#262626",

        
        primary: "#FFFFFF",
        primaryLight: "#E5E7EB",
        accent: "#9CA3AF",

        
        text: "#FFFFFF",
        textSecondary: "#D1D5DB",
        textMuted: "#9CA3AF",
        textLight: "#6B7280",

        
        border: "#374151",
        borderLight: "#262626",
        borderFocus: "#FFFFFF",

        
        success: "#10B981",
        successLight: "#064E3B",
        danger: "#EF4444",
        dangerLight: "#7F1D1D",
        warning: "#F59E0B",

        
        cardBackground: "#1F2937",
        cardText: "#FFFFFF",
        cardTextMuted: "#9CA3AF",

        
        tabBar: "#1A1A1A",
        tabBarBorder: "#262626",
        tabBarInactive: "#6B7280",

        
        inputBackground: "#262626",
        inputBorder: "#374151",
        inputText: "#FFFFFF",

        
        shadowColor: "#000000",
    },
};


const ThemeContext = createContext();


export const ThemeProvider = ({ children }) => {
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    
    useEffect(() => {
        loadThemePreference();
    }, []);

    
    const loadThemePreference = async () => {
        try {
            const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
            if (savedTheme !== null) {
                setIsDarkMode(savedTheme === "dark");
            }
        } catch (error) {
            console.error("[Theme] Error loading theme preference:", error);
        } finally {
            setIsLoading(false);
        }
    };

    
    const toggleTheme = async () => {
        try {
            const newMode = !isDarkMode;
            setIsDarkMode(newMode);
            await AsyncStorage.setItem(THEME_STORAGE_KEY, newMode ? "dark" : "light");
            console.log("[Theme] Theme changed to:", newMode ? "dark" : "light");
        } catch (error) {
            console.error("[Theme] Error saving theme preference:", error);
        }
    };

    
    const setTheme = async (mode) => {
        try {
            const isDark = mode === "dark";
            setIsDarkMode(isDark);
            await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
        } catch (error) {
            console.error("[Theme] Error saving theme preference:", error);
        }
    };

    
    const theme = isDarkMode ? darkTheme : lightTheme;

    const value = {
        isDarkMode,
        theme,
        toggleTheme,
        setTheme,
        isLoading,
    };

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};


export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }
    return context;
};

export default ThemeContext;
