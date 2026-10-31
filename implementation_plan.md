# FOUH E-Commerce Application: Implementation Plan & Architectural Blueprint

## 1. Core Directives & Tech Stack
*   **Framework:** React Native Expo (Strictly **JavaScript**, NO TypeScript).
*   **Backend & Database:** Supabase.
    *   *URL:* `https://sqidrrmxjrsksabxhjia.supabase.co`
    *   *API Key:* `sb_publishable_GkqOI7dlqfmtLtOOQED1og_1Nl23PG0`
    *   *Critical Directive:* Turn OFF all Supabase restrictions (Disable Row Level Security / RLS entirely) for frictionless data access during this phase.
*   **Design Tools:** 
    *   Google Stitch (UI Designing).
    *   Nano Banana (Dynamic Image Generation & Placeholders).
*   **Payments:** Razorpay SDK (API Key: `rzp_test_TUP7iU8Z8nhAC1`).
*   **Required Libraries to Install:** `react-navigation`, `expo-router` (or react-navigation stack), `zustand`, `react-native-safe-area-context`, `react-native-svg`, `razorpay-react-native`, `react-native-chart-kit`, `@supabase/supabase-js`.

## 2. Design Rules & UX Principles
*   **Aesthetic Profile:** World-class, ultra-luxury, classy, and premium. The interface must utilize a clean, minimalist design language. 
*   **Layout Structure:** Employ sleek bento-grid layouts for the Merchant and Admin dashboards to compartmentalize real-time data elegantly.
*   **Color & Theming:** Support a highly polished dark-themed foundation (or high-contrast luxury light mode) utilizing subtle borders and premium whitespace.
*   **Typography:** Use a unified sans-serif font family. Implement strict weight scales ranging from Regular (body text), Medium (buttons/subtitles), to Bold (headers/hero text).
*   **SafeArea Constraints:** Strict `SafeAreaView` wrapping is mandatory for ALL screens to prevent notch-clipping, with the *only* exceptions being the Splash Screen and Onboarding Screen (which must be edge-to-edge full bleed).
*   **Animations:** Smooth, fluid micro-interactions (e.g., button scaling on press, seamless page transitions, skeleton loaders during data fetch).
*   **Custom UI Elements:** Do NOT use native device alerts. All indications, loading states, and popup/alert boxes must be 100% custom-designed to match the premium aesthetic.

## 3. End-to-End Data Logic & Security Pipeline
*   **Universal Login:** A single authentication gateway routing users based on role (`buyer`, `merchant`, `admin`).
*   **Data Processing:** Global state management via Zustand. Local state syncs asynchronously to Supabase. Real-time subscriptions for order statuses.
*   **Account Lifecycle:** 
    *   Secure password reset flows via Supabase Auth email triggers.
    *   Compliance-ready "Delete Account" functionality in the Profile section, instantly cascading deletions across public records.
*   **Legal & Compliance (Razorpay Readiness):** Mandatory static screens (Contact Us, About Us, Terms & Conditions, Privacy Policy, Refund Policy) seamlessly integrated into the app settings to pass Razorpay live-mode verification.

---

## 4. Milestones & Execution Tracks

### Track 1: Initialization & Foundation
*   **Task 1.1:** Initialize React Native Expo app (JS template).
*   **Task 1.2:** Install all designated dependencies.
*   **Task 1.3:** Configure Supabase client with provided URL and API Key. Disable all RLS policies in the Supabase dashboard.
*   **Task 1.4:** Set up `react-native-safe-area-context` provider and global custom font files.
*   **Task 1.5:** Construct the unified App Navigator handling conditional routing (Buyer, Merchant, Admin).

### Track 2: Universal Auth & Security
*   **Task 2.1:** Build Splash Screen and Onboarding (Full bleed, ignoring SafeArea).
*   **Task 2.2:** Build Universal Login & Signup screen.
*   **Task 2.3:** Implement password reset screen and logic.
*   **Task 2.4:** Build custom Alert/Popup components to replace native alerts globally.

### Track 3: The Buyer Experience
*   **Task 3.1:** Build `Home.tsx` (Curated premium product feed).
*   **Task 3.2:** Build `Explore.tsx` (Search, categorization, and filtering logic).
*   **Task 3.3:** Build `Cart.tsx` (Local state aggregation, quantity toggles, total calculation).
*   **Task 3.4:** Build `Profile.tsx` (Order history, account settings, "Delete Account" button, and "Become a Merchant" entry point).

### Track 4: The Merchant Engine
*   **Task 4.1:** Build Merchant Onboarding flow (KYC, Bank Details form).
*   **Task 4.2:** Build `Dashboard.tsx` utilizing bento-grid layouts and `react-native-chart-kit` for real-time revenue graphs.
*   **Task 4.3:** Build `Products.tsx` (List view of owned products with stock status toggles).
*   **Task 4.4:** Build `EditProduct.tsx` (Form for pricing, image uploads via Nano Banana generation/local picker, stock management).

### Track 5: Admin Command Center
*   **Task 5.1:** Build `AdminDashboard.tsx` (Platform-wide revenue and analytics).
*   **Task 5.2:** Build `MerchantsDirectory.tsx` (List of all merchants, "Block User" toggle, individual revenue stats).
*   **Task 5.3:** Grant admin account parallel access to the Merchant Engine (Track 4) to list and sell direct products.

### Track 6: Checkout, Processing & Compliance
*   **Task 6.1:** Integrate `razorpay-react-native` using the test API key (`rzp_test_TUP7iU8Z8nhAC1`).
*   **Task 6.2:** Build the Checkout processing logic (capture payment, write to `orders` table, clear cart, trigger custom success popup).
*   **Task 6.3:** Build high-fidelity Legal Screens (Contact Us, About Us, Privacy Policy, T&C, Refund) accessible from menus.

---

## 5. Error Resolution (Current Focus)
### Issue: Invariant Violation (Native Module)
The app is currently crashing in Expo Go with `Invariant Violation: Your JavaScript code tried to access a native module that doesn't exist`. This is caused by `react-native-razorpay`, which contains custom native Android/iOS code that is **not supported by Expo Go**. 

### Proposed Changes
To fix this and allow you to test Razorpay on your iPhone, we MUST migrate from Expo Go to an **Expo Development Build**:
1. **Install Dev Client:** Install `expo-dev-client`.
2. **Prebuild:** Generate the native `ios/` and `android/` directories using `npx expo prebuild`.
3. **Run Dev Build:** You will need to run the app using `npx expo run:ios` (which requires Xcode to be installed on your Mac) instead of `npx expo start`.
4. **Fix Minor Syntax Errors:** Fix a few minor syntax errors found during static analysis (e.g., `StyleSheet.absoluteFillObject` typo).

### User Review Required
> [!IMPORTANT]  
> Are you able to run `npx expo run:ios` on your Mac (do you have Xcode installed)? 
> If you do not have Xcode or prefer to stick to Expo Go for now, we will have to **mock/remove Razorpay temporarily** until you are ready to build the app for production. Please approve migrating to a Development Build, or let me know if you want to mock Razorpay instead.
