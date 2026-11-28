# Security Specification & Payload-First TDD

## 1. Data Invariants

1. **Zero Self-Service Privilege Escalation**: No user may create, edit, or delete records in `/admins/{uid}` unless already a verified administrator (`request.auth.token.email_verified == true` and bootstrapped admin email or existing `/admins/{uid}` document).
2. **PII Isolation**: `/users/{uid}`, `/carts/{uid}`, `/wishlists/{uid}`, and `/orders/{orderId}` are strictly restricted to the owning `uid` or verified admin. No blanket signed-in reads or list queries exist.
3. **Immutable Order Financials**: Once an order is created in `/orders/{orderId}`, customers cannot alter `items`, `subtotal`, `discount`, `shippingCharge`, `total`, `paymentStatus`, or `userId`. Only admins can advance fulfillment statuses or adjust payment/refund fields.
4. **Catalog Integrity**: Customers can never create, modify, or delete `/products`, `/categories`, `/brands`, `/banners`, `/homepageSections`, `/storeSettings`, or `/coupons` (other than atomic order-time stock decrement or coupon usage increment strictly bounded by rules/transactions).
5. **Review Moderation**: Customer-submitted reviews must bind `userId == request.auth.uid`, enforce `status == 'pending'`, and pass strict rating (1–5) and string length limits.
6. **Temporal & ID Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` (max 128 chars), and `createdAt`/`updatedAt` timestamps on protected writes match `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Admin Promotion**: Customer writes `/admins/{ownUid}` with `{ uid: ownUid, role: "super_admin" }` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on User Profile**: Customer updates `/users/{ownUid}` injecting `{ isAdmin: true, role: "admin" }` -> `PERMISSION_DENIED`.
3. **Cross-User PII Read**: Authenticated Customer B reads `/users/{customerA}` -> `PERMISSION_DENIED`.
4. **Cross-User Order Scraping**: Customer B queries `/orders` without `userId == request.auth.uid` -> `PERMISSION_DENIED`.
5. **Order Total Tampering**: Customer updates `/orders/{ownOrderId}` changing `{ total: 1, paymentStatus: "paid" }` -> `PERMISSION_DENIED`.
6. **Order Creation Impersonation**: Customer A creates `/orders/{id}` with `{ userId: "customerB" }` -> `PERMISSION_DENIED`.
7. **Pre-Paid Online Payment Spoofing**: Customer creates `/orders/{id}` with `{ paymentMethod: "online_pending", paymentStatus: "paid" }` -> `PERMISSION_DENIED`.
8. **Catalog Price Tampering**: Customer updates `/products/{id}` setting `{ salePrice: 1 }` -> `PERMISSION_DENIED`.
9. **Auto-Approved Review Spoofing**: Customer creates `/reviews/{id}` with `{ status: "approved", rating: 5 }` -> `PERMISSION_DENIED`.
10. **Terminal Order Mutation**: Customer attempts to cancel an order already in `status: "delivered"` -> `PERMISSION_DENIED`.
11. **ID Poisoning / DoW**: Attacker writes document with 2000-character ID or 500KB string in `customerName` -> `PERMISSION_DENIED`.
12. **Unverified Admin Spoof**: Unverified email token (`email_verified: false`) matching admin email attempts write to `/storeSettings/general` -> `PERMISSION_DENIED`.
