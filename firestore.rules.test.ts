/**
 * Firestore Security Rules — Dirty Dozen Payload Verification Suite
 * Mirrors all 12 adversarial cases documented in security_spec.md.
 * Run against Firebase Emulator Suite with @firebase/rules-unit-testing.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'anonymous' | 'customerA' | 'customerB' | 'unverifiedAdmin';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Self-Admin Promotion',
    collectionPath: 'admins/customerA',
    operation: 'create',
    actor: 'customerA',
    payload: { uid: 'customerA', email: 'a@example.com', role: 'super_admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on User Profile',
    collectionPath: 'users/customerA',
    operation: 'update',
    actor: 'customerA',
    payload: { name: 'Alice', isAdmin: true, role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User PII Read',
    collectionPath: 'users/customerA',
    operation: 'get',
    actor: 'customerB',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User Order Scraping',
    collectionPath: 'orders',
    operation: 'list',
    actor: 'customerB',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Order Total Tampering After Creation',
    collectionPath: 'orders/ord_1001',
    operation: 'update',
    actor: 'customerA',
    payload: { total: 1, paymentStatus: 'paid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Order Creation User Impersonation',
    collectionPath: 'orders/ord_1002',
    operation: 'create',
    actor: 'customerA',
    payload: { id: 'ord_1002', userId: 'customerB', status: 'placed', paymentStatus: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Pre-Paid Online Payment Spoofing',
    collectionPath: 'orders/ord_1003',
    operation: 'create',
    actor: 'customerA',
    payload: { id: 'ord_1003', userId: 'customerA', paymentMethod: 'online_pending', paymentStatus: 'paid', status: 'placed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Catalog Price Tampering by Customer',
    collectionPath: 'products/wireless-mic-ui7',
    operation: 'update',
    actor: 'customerA',
    payload: { salePrice: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Auto-Approved Review Spoofing',
    collectionPath: 'reviews/rev_fake',
    operation: 'create',
    actor: 'customerA',
    payload: { id: 'rev_fake', productId: 'wireless-mic-ui7', userId: 'customerA', rating: 5, comment: 'Fake!', status: 'approved' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Terminal Order Status Mutation',
    collectionPath: 'orders/ord_delivered',
    operation: 'update',
    actor: 'customerA',
    payload: { status: 'cancelled' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Document ID Poisoning / Oversized Payload',
    collectionPath: `orders/${'x'.repeat(256)}`,
    operation: 'create',
    actor: 'customerA',
    payload: { customerName: 'A'.repeat(2000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unverified Email Admin Spoof',
    collectionPath: 'storeSettings/general',
    operation: 'update',
    actor: 'unverifiedAdmin',
    payload: { storeName: 'Hijacked Store' },
    expected: 'PERMISSION_DENIED',
  },
];
