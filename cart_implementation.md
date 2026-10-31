# FOUH Multi-Step Checkout: Execution Blueprint

## 1. Architectural Overhaul
The checkout flow must be split into a two-step process to match industry standards (Amazon, Flipkart), enhancing user trust and order accuracy.
*   **Step 1: Cart Review (`Cart.js`)** - Product management, quantity adjustments, and legal policy consent.
*   **Step 2: Billing & Confirmation (`CheckoutSummary.js`)** - Address/pincode validation, precise tax/discount mathematical breakdown, and the Razorpay gateway trigger.

## 2. Phase 1: Refactoring `Cart.js`
*   **Remove Payment Logic:** Strip out `processPayment`, `RazorpayCheckout.open`, and Supabase `orders` inserts from this file entirely.
*   **Legal Inclusions:** Above the checkout button, add a minimalist legal consent text (e.g., "By proceeding, you agree to our Terms & Conditions and Refund Policy. Orders can be cancelled before shipping.") with interactive links routing to the respective legal screens.
*   **Navigation Shift:** The "SECURE CHECKOUT" button must now validate if the cart is empty. If not, it navigates the user to `CheckoutSummary`, passing `cartItems` and `totalAmount` as route parameters.

## 3. Phase 2: Building `CheckoutSummary.js`
*   **Miniature Product Preview:** A horizontally scrolling `FlatList` at the top displaying small square thumbnails of the items being purchased, along with a badge indicating quantity.
*   **Delivery & Pincode Review:** A dedicated `#111111` card displaying the user's `address`, `pincode`, and `phone_number`. Include an "Edit" button that routes to `AccountSettings`.
    *   *Constraint:* If address or pincode is missing, the "Proceed to Payment" button must be disabled or trigger an alert directing them to settings.
*   **Billing Breakdown:** A structured receipt view:
    *   Subtotal (from params)
    *   Tax (Calculate a flat GST, e.g., 18%, or display "Inclusive of all taxes")
    *   Delivery Fee (e.g., Free for luxury items)
    *   **Grand Total** (The final amount sent to Razorpay)
*   **Razorpay Integration:** Migrate the `processPayment` logic and the Supabase `orders` injection (with retry logic) from the old `Cart.js` into this screen. The "PAY NOW" button triggers the SDK.

## 4. UI/UX Directives
*   **Strict Dark Mode:** `#000000` background, `#111111` surface cards.
*   **Typography:** `Outfit` font family exclusively. High contrast (white text for values, `#888888` for labels).
*   **Alerts:** Utilize the global `useAlertStore` for address validation warnings and payment success/failure states.
