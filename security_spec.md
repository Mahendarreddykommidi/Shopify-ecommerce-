# Kestrel Commerce — Security Specification & Invariants

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every merchant-owned document (`products`, `orders`, `customers`, `discounts`, `campaigns`, `activities`, `settings`) lives under `/stores/{storeId}/...` and stores `ownerId` matching the parent store's `ownerId`.
2. **PII Isolation**: `users/{uid}`, `stores/{storeId}/settings/{id}`, `stores/{storeId}/customers/{id}`, and `stores/{storeId}/orders/{id}` are never publicly readable or listable.
3. **Public Storefront Surface**: Only published stores (`isPublished == true`), active products (`status == 'active'`), and public reviews are readable without ownership.
4. **Coupon Anti-Enumeration**: Discounts are keyed by uppercase coupon code and allow single-document `get` when `active == true`; `list` is strictly restricted to the store owner.
5. **Immutability & Timestamps**: `ownerId`, `storeId`, `slug`, and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Terminal Order Locking**: Once an order reaches `cancelled` or `refunded`, subsequent client updates are denied.
7. **Server-Side Payment Secrets**: Razorpay and Stripe secrets remain exclusively in server `process.env` and are never stored in Firestore or exposed to the browser.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. **Shadow Field Injection on User**: `setDoc('/users/u1', { uid:'u1', email:'a@b.com', displayName:'A', isAdmin:true, ... })`
2. **Cross-Tenant Store Hijack**: User B calling `updateDoc('/stores/st_A', { ownerId: 'uB', updatedAt: serverTimestamp() })`
3. **Unverified Email Write**: Authenticated user with `email_verified: false` creating `/stores/st_1`
4. **Oversized ID Poisoning**: `setDoc('/stores/' + 'a'.repeat(200), { ... })`
5. **Slug Takeover**: User B updating `/storeSlugs/atelier` owned by User A
6. **Customer PII Blanket List**: User B querying `collection('/stores/st_A/customers')`
7. **Draft Product Leak**: Anonymous user calling `getDoc('/stores/st_A/products/draft_1')`
8. **Coupon Enumeration**: Anonymous user calling `getDocs('/stores/st_A/discounts')`
9. **Spoofed Timestamp**: Creating a product with `createdAt: Timestamp.fromMillis(1000)`
10. **Negative Price / Value Poisoning**: Creating a product with `price: -50` or `title: 'x'.repeat(500)`
11. **Terminal Order Reopen**: Updating an order with `fulfillmentStatus: 'refunded'` back to `'shipped'`
12. **Cross-Tenant Review Spoof**: User A submitting a review with `authorUid: 'uB'`
