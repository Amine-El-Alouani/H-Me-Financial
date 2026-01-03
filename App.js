import React from "react";
import { StatusBar } from "expo-status-bar";
import { View, Text, StyleSheet, Platform } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { TransactionProvider } from "./src/context/TransactionContext";
import { ThemeProvider, useTheme } from "./src/context/ThemeContext";

import AuthScreen from "./src/screens/AuthScreen";
import TransactionsScreen from "./src/screens/TransactionsScreen";
import SettingsScreen from "./src/screens/SettingsScreen";

const Tab = createBottomTabNavigator();

const TabIcon = ({ name, focused, colors }) => {
    const icons = {
        home: focused ? "home" : "home-outline",
        settings: focused ? "person" : "person-outline",
    };

    return (
        <View style={styles.tabIconContainer}>
            <Ionicons name={icons[name]} size={24} color={focused ? colors.primary : colors.tabBarInactive} />
            {focused && <View style={[styles.activeIndicator, { backgroundColor: colors.primary }]} />}
        </View>
    );
};

const MainTabNavigator = () => {
    const { theme, isDarkMode } = useTheme();
    const colors = theme.colors;

    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: colors.tabBar,
                    borderTopWidth: 0,
                    height: Platform.OS === "ios" ? 88 : 70,
                    paddingBottom: Platform.OS === "ios" ? 28 : 12,
                    paddingTop: 12,
                    
                    shadowColor: colors.shadowColor,
                    shadowOffset: { width: 0, height: -4 },
                    shadowOpacity: 0.08,
                    shadowRadius: 12,
                    elevation: 20,
                },
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.tabBarInactive,
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: "600",
                    letterSpacing: 0.3,
                    marginTop: 4,
                },
            }}
        >
            <Tab.Screen
                name="Dashboard"
                component={TransactionsScreen}
                options={{
                    tabBarLabel: "Dashboard",
                    tabBarIcon: ({ focused, color }) => (
                        <TabIcon name="home" focused={focused} color={color} colors={colors} />
                    ),
                }}
            />
            <Tab.Screen
                name="Profile"
                component={SettingsScreen}
                options={{
                    tabBarLabel: "Profile",
                    tabBarIcon: ({ focused, color }) => (
                        <TabIcon name="settings" focused={focused} color={color} colors={colors} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

const AppNavigator = () => {
    const { isAuthenticated } = useAuth();
    const { theme, isDarkMode } = useTheme();

    
    if (!isAuthenticated) {
        return <AuthScreen />;
    }

    
    return (
        <NavigationContainer>
            <StatusBar style={isDarkMode ? "light" : "dark"} />
            <MainTabNavigator />
        </NavigationContainer>
    );
};

export default function App() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <TransactionProvider>
                    <AppNavigator />
                </TransactionProvider>
            </AuthProvider>
        </ThemeProvider>
    );
}

const styles = StyleSheet.create({
    tabIconContainer: {
        alignItems: "center",
        justifyContent: "center",
    },
    tabIcon: {
        fontSize: 24,
        fontWeight: "300",
    },
    activeIndicator: {
        width: 4,
        height: 4,
        borderRadius: 2,
        marginTop: 4,
    },
});
