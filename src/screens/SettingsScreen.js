import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Image,
    Switch,
    Alert,
    Platform,
    ActivityIndicator,
    SafeAreaView,
    Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as LocalAuthentication from "expo-local-authentication";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { changePassword } from "../services/auth";

const PROFILE_STORAGE_KEY = "@hme_financial_profile";
const SETTINGS_STORAGE_KEY = "@hme_financial_settings";

const SettingsScreen = () => {
    const { user, signOut } = useAuth();
    const { isDarkMode, toggleTheme, theme } = useTheme();
    const colors = theme.colors;

    const [displayName, setDisplayName] = useState("");
    const [profileImage, setProfileImage] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const [notificationsEnabled, setNotificationsEnabled] = useState(false);
    const [biometricEnabled, setBiometricEnabled] = useState(false);
    const [biometricAvailable, setBiometricAvailable] = useState(false);

    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmNewPassword, setConfirmNewPassword] = useState("");
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    useEffect(() => {
        loadProfile();
        loadSettings();
        checkBiometricAvailability();
    }, []);

    const checkBiometricAvailability = async () => {
        try {
            const compatible = await LocalAuthentication.hasHardwareAsync();
            const enrolled = await LocalAuthentication.isEnrolledAsync();
            const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

            console.log("[Settings] Biometric check:", { compatible, enrolled, supportedTypes });

            setBiometricAvailable(compatible && enrolled);
        } catch (error) {
            console.error("[Settings] Error checking biometric:", error);
            setBiometricAvailable(false);
        }
    };

    const loadSettings = async () => {
        try {
            const savedSettings = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
            if (savedSettings) {
                const settings = JSON.parse(savedSettings);
                setNotificationsEnabled(settings.notificationsEnabled || false);
                setBiometricEnabled(settings.biometricEnabled || false);
            }
        } catch (error) {
            console.error("[Settings] Error loading settings:", error);
        }
    };

    const saveSettings = async (key, value) => {
        try {
            const savedSettings = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
            const settings = savedSettings ? JSON.parse(savedSettings) : {};
            settings[key] = value;
            await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
        } catch (error) {
            console.error("[Settings] Error saving settings:", error);
        }
    };

    const toggleNotifications = async (value) => {
        setNotificationsEnabled(value);
        await saveSettings("notificationsEnabled", value);
        if (value) {
            Alert.alert("Notifications Enabled", "You will receive notifications for important updates.");
        }
    };

    const toggleBiometric = async (value) => {
        if (!biometricAvailable) {
            Alert.alert(
                "Biometric Not Available",
                "Your device does not support biometric authentication or no biometrics are enrolled. Please set up Face ID, Touch ID, or Fingerprint in your device settings."
            );
            return;
        }

        if (value) {
            try {
                const result = await LocalAuthentication.authenticateAsync({
                    promptMessage: "Authenticate to enable biometric lock",
                    fallbackLabel: "Use passcode",
                    disableDeviceFallback: false,
                });

                console.log("[Settings] Biometric auth result:", result);

                if (result.success) {
                    setBiometricEnabled(true);
                    await saveSettings("biometricEnabled", true);
                    Alert.alert("Biometric Lock Enabled", "Your app is now protected with biometric authentication.");
                } else {
                    if (result.error === "user_cancel") {
                    } else {
                        Alert.alert("Authentication Failed", result.warning || "Could not verify your identity.");
                    }
                }
            } catch (error) {
                console.error("[Settings] Biometric auth error:", error);
                Alert.alert("Error", "Failed to authenticate. Please try again.");
            }
        } else {
            setBiometricEnabled(false);
            await saveSettings("biometricEnabled", false);
            Alert.alert("Biometric Lock Disabled", "Biometric authentication has been turned off.");
        }
    };

    const handleChangePassword = async () => {
        if (!currentPassword || !newPassword || !confirmNewPassword) {
            Alert.alert("Error", "Please fill in all fields.");
            return;
        }

        if (newPassword.length < 6) {
            Alert.alert("Error", "New password must be at least 6 characters.");
            return;
        }

        if (newPassword !== confirmNewPassword) {
            Alert.alert("Error", "New passwords do not match.");
            return;
        }

        setIsChangingPassword(true);
        try {
            const result = await changePassword(currentPassword, newPassword);

            if (result.success) {
                Alert.alert("Success", "Your password has been changed successfully.");
                setShowPasswordModal(false);
                setCurrentPassword("");
                setNewPassword("");
                setConfirmNewPassword("");
            } else {
                Alert.alert("Error", result.error || "Failed to change password.");
            }
        } catch (error) {
            Alert.alert("Error", "An unexpected error occurred.");
        } finally {
            setIsChangingPassword(false);
        }
    };

    const loadProfile = async () => {
        try {
            const savedProfile = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
            if (savedProfile) {
                const profile = JSON.parse(savedProfile);
                setDisplayName(profile.displayName || "");
                setProfileImage(profile.profileImage || null);
            }
        } catch (error) {
            console.error("[Settings] Error loading profile:", error);
        }
    };

    const saveProfile = async () => {
        setIsSaving(true);
        try {
            const profile = {
                displayName,
                profileImage,
            };
            await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
            setIsEditing(false);
            Alert.alert("Success", "Profile saved successfully!");
        } catch (error) {
            console.error("[Settings] Error saving profile:", error);
            Alert.alert("Error", "Failed to save profile");
        } finally {
            setIsSaving(false);
        }
    };

    const pickImage = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== "granted") {
                Alert.alert("Permission Required", "Please allow access to your photo library to select a profile picture.");
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.5,
            });

            if (!result.canceled && result.assets[0]) {
                setProfileImage(result.assets[0].uri);
            }
        } catch (error) {
            console.error("[Settings] Error picking image:", error);
            Alert.alert("Error", "Failed to pick image");
        }
    };

    const handleLogout = () => {
        Alert.alert("Logout", "Are you sure you want to logout?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Logout",
                style: "destructive",
                onPress: async () => {
                    await signOut();
                },
            },
        ]);
    };

    const getInitials = () => {
        if (displayName) {
            return displayName
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2);
        }
        if (user?.email) {
            return user.email.slice(0, 2).toUpperCase();
        }
        return "U";
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {}
                <View style={styles.header}>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>Profile</Text>
                </View>

                {}
                <TouchableOpacity style={styles.avatarContainer} onPress={pickImage} activeOpacity={0.8}>
                    {profileImage ? (
                        <Image source={{ uri: profileImage }} style={styles.avatar} />
                    ) : (
                        <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
                            <Text style={[styles.avatarInitials, { color: colors.mode === "dark" ? "#000" : "#FFF" }]}>
                                {getInitials()}
                            </Text>
                        </View>
                    )}
                    <View style={[styles.avatarEditBadge, { backgroundColor: colors.surface }]}>
                        <Ionicons name="camera-outline" size={16} color={colors.text} />
                    </View>
                </TouchableOpacity>

                {}
                <View style={styles.userInfo}>
                    {isEditing ? (
                        <TextInput
                            style={[styles.nameInput, { color: colors.text, borderBottomColor: colors.border }]}
                            placeholder="Your name"
                            placeholderTextColor={colors.textLight}
                            value={displayName}
                            onChangeText={setDisplayName}
                            textAlign="center"
                            autoFocus
                        />
                    ) : (
                        <Text style={[styles.userName, { color: colors.text }]}>{displayName || "Add your name"}</Text>
                    )}
                    <Text style={[styles.userEmail, { color: colors.textMuted }]}>{user?.email || "Not available"}</Text>

                    {}
                    {isEditing ? (
                        <View style={styles.editActions}>
                            <TouchableOpacity
                                style={[styles.editActionBtn, { backgroundColor: colors.surfaceSecondary }]}
                                onPress={() => {
                                    setIsEditing(false);
                                    loadProfile();
                                }}
                            >
                                <Text style={[styles.editActionText, { color: colors.textMuted }]}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.editActionBtn, { backgroundColor: colors.primary }]}
                                onPress={saveProfile}
                                disabled={isSaving}
                            >
                                {isSaving ? (
                                    <ActivityIndicator size="small" color={isDarkMode ? colors.background : "#FFF"} />
                                ) : (
                                    <Text
                                        style={[styles.editActionText, { color: isDarkMode ? colors.background : "#FFF" }]}
                                    >
                                        Save
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <TouchableOpacity style={styles.editProfileBtn} onPress={() => setIsEditing(true)}>
                            <Text style={[styles.editProfileText, { color: colors.primary }]}>Edit Profile</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>PREFERENCES</Text>
                    <View style={[styles.settingsGroup, { backgroundColor: colors.surface }]}>
                        {}
                        <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
                            <View style={styles.settingLeft}>
                                <View style={[styles.settingIcon, { backgroundColor: colors.surfaceSecondary }]}>
                                    <Ionicons name="moon-outline" size={20} color={colors.text} />
                                </View>
                                <View>
                                    <Text style={[styles.settingLabel, { color: colors.text }]}>Dark Mode</Text>
                                    <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                                        {isDarkMode ? "On" : "Off"}
                                    </Text>
                                </View>
                            </View>
                            <Switch
                                value={isDarkMode}
                                onValueChange={toggleTheme}
                                trackColor={{ false: colors.border, true: colors.success }}
                                thumbColor="#FFFFFF"
                                ios_backgroundColor={colors.border}
                            />
                        </View>

                        {}
                        <View style={styles.settingItem}>
                            <View style={styles.settingLeft}>
                                <View style={[styles.settingIcon, { backgroundColor: colors.surfaceSecondary }]}>
                                    <Ionicons name="notifications-outline" size={20} color={colors.text} />
                                </View>
                                <View>
                                    <Text style={[styles.settingLabel, { color: colors.text }]}>Notifications</Text>
                                    <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                                        {notificationsEnabled ? "On" : "Off"}
                                    </Text>
                                </View>
                            </View>
                            <Switch
                                value={notificationsEnabled}
                                onValueChange={toggleNotifications}
                                trackColor={{ false: colors.border, true: colors.success }}
                                thumbColor="#FFFFFF"
                                ios_backgroundColor={colors.border}
                            />
                        </View>
                    </View>
                </View>

                {}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>SECURITY</Text>
                    <View style={[styles.settingsGroup, { backgroundColor: colors.surface }]}>
                        {}
                        <TouchableOpacity
                            style={[styles.settingItem, { borderBottomColor: colors.border }]}
                            activeOpacity={0.7}
                            onPress={() => {
                                if (!biometricAvailable) {
                                    Alert.alert(
                                        "Biometric Not Available",
                                        "Your device does not support biometric authentication or no biometrics are enrolled.\n\nPlease set up Face ID, Touch ID, or Fingerprint in your device settings first."
                                    );
                                }
                            }}
                        >
                            <View style={styles.settingLeft}>
                                <View style={[styles.settingIcon, { backgroundColor: colors.surfaceSecondary }]}>
                                    <Ionicons name="finger-print-outline" size={20} color={colors.text} />
                                </View>
                                <View>
                                    <Text style={[styles.settingLabel, { color: colors.text }]}>Biometric Lock</Text>
                                    <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                                        {biometricAvailable
                                            ? biometricEnabled
                                                ? "Enabled"
                                                : "Disabled"
                                            : "Not available on this device"}
                                    </Text>
                                </View>
                            </View>
                            <Switch
                                value={biometricEnabled}
                                onValueChange={toggleBiometric}
                                disabled={!biometricAvailable}
                                trackColor={{ false: colors.border, true: colors.success }}
                                thumbColor="#FFFFFF"
                                ios_backgroundColor={colors.border}
                            />
                        </TouchableOpacity>

                        {}
                        <TouchableOpacity
                            style={styles.settingItem}
                            activeOpacity={0.7}
                            onPress={() => setShowPasswordModal(true)}
                        >
                            <View style={styles.settingLeft}>
                                <View style={[styles.settingIcon, { backgroundColor: colors.surfaceSecondary }]}>
                                    <Ionicons name="key-outline" size={20} color={colors.text} />
                                </View>
                                <View>
                                    <Text style={[styles.settingLabel, { color: colors.text }]}>Change Password</Text>
                                    <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                                        Update your password
                                    </Text>
                                </View>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={colors.textLight} />
                        </TouchableOpacity>
                    </View>
                </View>

                {}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>ABOUT</Text>
                    <View style={[styles.settingsGroup, { backgroundColor: colors.surface }]}>
                        <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
                            <View style={styles.settingLeft}>
                                <View style={[styles.settingIcon, { backgroundColor: colors.surfaceSecondary }]}>
                                    <Ionicons name="information-circle-outline" size={20} color={colors.text} />
                                </View>
                                <Text style={[styles.settingLabel, { color: colors.text }]}>Version</Text>
                            </View>
                            <Text style={[styles.settingValue, { color: colors.textMuted }]}>1.0.0</Text>
                        </View>
                        <View style={styles.settingItem}>
                            <View style={styles.settingLeft}>
                                <View style={[styles.settingIcon, { backgroundColor: colors.surfaceSecondary }]}>
                                    <Ionicons name="code-slash-outline" size={20} color={colors.text} />
                                </View>
                                <Text style={[styles.settingLabel, { color: colors.text }]}>Developer</Text>
                            </View>
                            <Text style={[styles.settingValue, { color: colors.textMuted }]}>H-Me Team</Text>
                        </View>
                    </View>
                </View>

                {}
                <TouchableOpacity
                    style={[styles.logoutBtn, { backgroundColor: colors.dangerLight }]}
                    onPress={handleLogout}
                    activeOpacity={0.8}
                >
                    <Text style={[styles.logoutBtnText, { color: colors.danger }]}>Sign Out</Text>
                </TouchableOpacity>

                {}
                <Text style={[styles.footer, { color: colors.textLight }]}>© 2025 H-Me Financial. All rights reserved.</Text>
            </ScrollView>

            {}
            <Modal
                visible={showPasswordModal}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowPasswordModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: isDarkMode ? "#1F2937" : "#FFFFFF" }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: colors.text }]}>Change Password</Text>
                            <TouchableOpacity
                                onPress={() => {
                                    setShowPasswordModal(false);
                                    setCurrentPassword("");
                                    setNewPassword("");
                                    setConfirmNewPassword("");
                                }}
                            >
                                <Ionicons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>

                        {}
                        <View style={styles.modalInputGroup}>
                            <Text style={[styles.modalInputLabel, { color: colors.textMuted }]}>Current Password</Text>
                            <View
                                style={[
                                    styles.modalInputWrapper,
                                    { backgroundColor: colors.background, borderColor: colors.border },
                                ]}
                            >
                                <TextInput
                                    style={[styles.modalInput, { color: colors.text }]}
                                    placeholder="Enter current password"
                                    placeholderTextColor={colors.textMuted}
                                    value={currentPassword}
                                    onChangeText={setCurrentPassword}
                                    secureTextEntry={!showCurrentPassword}
                                    autoCapitalize="none"
                                />
                                <TouchableOpacity onPress={() => setShowCurrentPassword(!showCurrentPassword)}>
                                    <Ionicons
                                        name={showCurrentPassword ? "eye-off-outline" : "eye-outline"}
                                        size={20}
                                        color={colors.textMuted}
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {}
                        <View style={styles.modalInputGroup}>
                            <Text style={[styles.modalInputLabel, { color: colors.textMuted }]}>New Password</Text>
                            <View
                                style={[
                                    styles.modalInputWrapper,
                                    { backgroundColor: colors.background, borderColor: colors.border },
                                ]}
                            >
                                <TextInput
                                    style={[styles.modalInput, { color: colors.text }]}
                                    placeholder="Enter new password (min 6 characters)"
                                    placeholderTextColor={colors.textMuted}
                                    value={newPassword}
                                    onChangeText={setNewPassword}
                                    secureTextEntry={!showNewPassword}
                                    autoCapitalize="none"
                                />
                                <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
                                    <Ionicons
                                        name={showNewPassword ? "eye-off-outline" : "eye-outline"}
                                        size={20}
                                        color={colors.textMuted}
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {}
                        <View style={styles.modalInputGroup}>
                            <Text style={[styles.modalInputLabel, { color: colors.textMuted }]}>Confirm New Password</Text>
                            <View
                                style={[
                                    styles.modalInputWrapper,
                                    { backgroundColor: colors.background, borderColor: colors.border },
                                ]}
                            >
                                <TextInput
                                    style={[styles.modalInput, { color: colors.text }]}
                                    placeholder="Confirm new password"
                                    placeholderTextColor={colors.textMuted}
                                    value={confirmNewPassword}
                                    onChangeText={setConfirmNewPassword}
                                    secureTextEntry={!showNewPassword}
                                    autoCapitalize="none"
                                />
                            </View>
                        </View>

                        {}
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={[styles.modalCancelBtn, { backgroundColor: colors.surfaceSecondary }]}
                                onPress={() => {
                                    setShowPasswordModal(false);
                                    setCurrentPassword("");
                                    setNewPassword("");
                                    setConfirmNewPassword("");
                                }}
                            >
                                <Text style={[styles.modalCancelText, { color: colors.textMuted }]}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalSubmitBtn, { backgroundColor: colors.primary }]}
                                onPress={handleChangePassword}
                                disabled={isChangingPassword}
                            >
                                {isChangingPassword ? (
                                    <ActivityIndicator size="small" color={isDarkMode ? colors.background : "#FFF"} />
                                ) : (
                                    <Text
                                        style={[styles.modalSubmitText, { color: isDarkMode ? colors.background : "#FFF" }]}
                                    >
                                        Change Password
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: Platform.OS === "ios" ? 16 : 40,
        paddingBottom: 40,
    },

    header: {
        marginBottom: 32,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: "700",
        letterSpacing: -0.5,
    },

    avatarContainer: {
        alignSelf: "center",
        marginBottom: 20,
        position: "relative",
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
    },
    avatarPlaceholder: {
        width: 120,
        height: 120,
        borderRadius: 60,
        justifyContent: "center",
        alignItems: "center",
    },
    avatarInitials: {
        fontSize: 44,
        fontWeight: "300",
    },
    avatarEditBadge: {
        position: "absolute",
        bottom: 4,
        right: 4,
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: "center",
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4,
    },
    avatarEditIcon: {
        fontSize: 16,
    },

    userInfo: {
        alignItems: "center",
        marginBottom: 32,
    },
    userName: {
        fontSize: 24,
        fontWeight: "600",
        marginBottom: 4,
    },
    userEmail: {
        fontSize: 15,
        marginBottom: 16,
    },
    nameInput: {
        fontSize: 24,
        fontWeight: "600",
        textAlign: "center",
        paddingVertical: 8,
        paddingHorizontal: 20,
        borderBottomWidth: 2,
        marginBottom: 4,
        minWidth: 200,
    },
    editProfileBtn: {
        paddingVertical: 8,
        paddingHorizontal: 20,
    },
    editProfileText: {
        fontSize: 15,
        fontWeight: "600",
    },
    editActions: {
        flexDirection: "row",
        gap: 12,
    },
    editActionBtn: {
        paddingVertical: 10,
        paddingHorizontal: 24,
        borderRadius: 10,
    },
    editActionText: {
        fontSize: 15,
        fontWeight: "600",
    },

    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 1,
        marginBottom: 10,
        marginLeft: 4,
    },

    settingsGroup: {
        borderRadius: 16,
        overflow: "hidden",
    },
    settingItem: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: "transparent",
    },
    settingLeft: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    settingIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 14,
    },
    settingIconEmoji: {
        fontSize: 18,
    },
    settingLabel: {
        fontSize: 16,
        fontWeight: "500",
    },
    settingDesc: {
        fontSize: 13,
        marginTop: 2,
    },
    settingValue: {
        fontSize: 15,
    },
    chevron: {
        fontSize: 24,
        fontWeight: "300",
    },

    logoutBtn: {
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: "center",
        marginTop: 8,
    },
    logoutBtnText: {
        fontSize: 16,
        fontWeight: "600",
    },

    footer: {
        textAlign: "center",
        fontSize: 12,
        marginTop: 24,
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.6)",
        justifyContent: "flex-end",
    },
    modalContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 40,
    },
    modalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: "700",
    },
    modalInputGroup: {
        marginBottom: 16,
    },
    modalInputLabel: {
        fontSize: 14,
        fontWeight: "500",
        marginBottom: 8,
    },
    modalInputWrapper: {
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    modalInput: {
        flex: 1,
        fontSize: 16,
    },
    modalActions: {
        flexDirection: "row",
        gap: 12,
        marginTop: 24,
    },
    modalCancelBtn: {
        flex: 1,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: "center",
    },
    modalCancelText: {
        fontSize: 16,
        fontWeight: "600",
    },
    modalSubmitBtn: {
        flex: 1,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: "center",
    },
    modalSubmitText: {
        fontSize: 16,
        fontWeight: "600",
    },
});

export default SettingsScreen;
