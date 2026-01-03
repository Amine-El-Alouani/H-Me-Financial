# H-Me Financial

A premium personal finance tracker built with React Native and Expo. Track your income and expenses with a beautiful, modern UI designed with a "High-Street Bank meets Modern Fintech" philosophy.

![React Native](https://img.shields.io/badge/React_Native-0.81-blue?logo=react)
![Expo](https://img.shields.io/badge/Expo-SDK_54-black?logo=expo)
![Firebase](https://img.shields.io/badge/Firebase-v9-orange?logo=firebase)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

### Core Functionality
- **Transaction Management** - Add, view, and delete income/expense transactions
- **Category System** - Organize transactions with predefined categories
- **Financial Summary** - Real-time balance, income, and expense totals
- **Date Filtering** - Filter transactions by date range
- **Category Filtering** - Filter by transaction type and category
- **PDF Export** - Export transaction history as PDF reports

### User Experience
- **Dark/Light Mode** - Premium themed interface with full dark mode support
- **Profile Management** - Customizable user profile with avatar
- **Biometric Lock** - Face ID/Touch ID/Fingerprint authentication
- **Password Management** - Secure password change functionality
- **Notifications** - Toggle notification preferences

### Design
- **Premium UI** - Clean, minimalist design inspired by high-end banking apps
- **Ionicons** - Modern vector icons throughout the app
- **Smooth Animations** - Polished transitions and interactions
- **Responsive Layout** - Optimized for all screen sizes

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | React Native with Expo SDK 54 |
| Backend | Firebase v9 (Authentication + Firestore) |
| State Management | React Context API |
| Local Storage | AsyncStorage |
| Navigation | React Navigation (Bottom Tabs) |
| Icons | @expo/vector-icons (Ionicons) |
| Authentication | Firebase Auth + Biometrics (expo-local-authentication) |
| PDF Generation | expo-print + expo-sharing |

## Project Structure

```
hme-financial/
├── App.js                      # Main app with navigation
├── index.js                    # Entry point
├── app.json                    # Expo configuration
├── package.json                # Dependencies
├── assets/                     # App icons and splash
└── src/
    ├── context/
    │   ├── AuthContext.js      # Authentication state
    │   ├── ThemeContext.js     # Theme/dark mode state
    │   └── TransactionContext.js # Transaction state
    ├── models/
    │   └── schema.js           # Data schemas and categories
    ├── screens/
    │   ├── AuthScreen.js       # Login/Register screen
    │   ├── TransactionsScreen.js # Main dashboard
    │   ├── SettingsScreen.js   # Profile & settings
    │   └── TestScreen.js       # Development test harness
    ├── services/
    │   ├── auth.js             # Firebase auth functions
    │   ├── firebaseConfig.js   # Firebase initialization
    │   ├── firestore.js        # Firestore CRUD operations
    │   └── currencyAPI.js      # Currency exchange API
    └── utils/
        └── calculations.js     # Financial calculations & formatting
```

## Getting Started

### Prerequisites

- Node.js >= 18.x
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (Mac) or Android Emulator, or Expo Go app on physical device

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Amine-El-Alouani/H-Me-Financial.git
   cd H-Me-Financial/hme-financial
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Firebase**
   
   Create a Firebase project and update `src/services/firebaseConfig.js` with your credentials:
   ```javascript
   const firebaseConfig = {
       apiKey: "YOUR_API_KEY",
       authDomain: "YOUR_AUTH_DOMAIN",
       projectId: "YOUR_PROJECT_ID",
       storageBucket: "YOUR_STORAGE_BUCKET",
       messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
       appId: "YOUR_APP_ID"
   };
   ```

4. **Start the development server**
   ```bash
   npx expo start
   ```

5. **Run on device/simulator**
   - Press `i` for iOS Simulator
   - Press `a` for Android Emulator
   - Scan QR code with Expo Go app for physical device

## Firebase Setup

### Authentication
Enable Email/Password authentication in Firebase Console:
1. Go to Firebase Console → Authentication → Sign-in method
2. Enable Email/Password provider

### Firestore Database
Create Firestore database and set up security rules:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/transactions/{transactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## Transaction Categories

### Income Categories
- Salary
- Freelance
- Investment
- Gift
- Refund
- Other Income

### Expense Categories
- Food & Dining
- Transportation
- Shopping
- Entertainment
- Bills & Utilities
- Healthcare
- Education
- Travel
- Personal Care
- Other Expense

## Theme System

The app features a comprehensive theme system with light and dark modes:

| Element | Light Mode | Dark Mode |
|---------|------------|-----------|
| Background | #FFFFFF | #111827 |
| Surface | #F9FAFB | #1F2937 |
| Primary | #111827 | #60A5FA |
| Text | #111827 | #F9FAFB |
| Success | #059669 | #34D399 |
| Danger | #DC2626 | #F87171 |

## Security Features

- **Firebase Authentication** - Secure email/password authentication
- **Password Change** - Re-authentication required for password updates
- **Biometric Lock** - Optional Face ID/Touch ID/Fingerprint protection
- **Secure Storage** - Sensitive data stored in AsyncStorage with user-specific keys

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Author

**H-Me Team**

---

Made with ❤️ using React Native and Expo
