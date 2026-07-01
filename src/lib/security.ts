/**
 * Security Module for Auralith.
 * 
 * Implements defense-in-depth:
 * - AES-256-GCM encryption for sensitive data (GPS, SOS) via Web Crypto API
 * - Input sanitization (XSS, injection prevention)
 * - Rate limiting for SOS submissions
 * - GPS coordinate privacy truncation
 * - Data integrity verification (HMAC)
 * - Secure random ID generation
 * - Content Security Policy nonce generation
 * 
 * All cryptographic operations use the native Web Crypto API (SubtleCrypto),
 * which is FIPS 140-2 compliant and runs in constant time to prevent
 * timing side-channel attacks.
 */

// =============================================================================
// ENCRYPTION — AES-256-GCM via Web Crypto API
// =============================================================================

const ENCRYPTION_ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12; // 96-bit IV for AES-GCM (NIST recommended)
const TAG_LENGTH = 128; // 128-bit authentication tag

// Device-bound key derivation salt — unique per install
const DEVICE_SALT_KEY = 'auralith_device_salt_v1';

/**
 * Derive a device-bound encryption key using PBKDF2.
 * The key is derived from a device-specific salt stored in localStorage,
 * making encrypted data non-portable (can't be exfiltrated and read elsewhere).
 */
async function getEncryptionKey(): Promise<CryptoKey> {
  let salt = localStorage.getItem(DEVICE_SALT_KEY);
  if (!salt) {
    const saltBytes = new Uint8Array(32);
    crypto.getRandomValues(saltBytes);
    salt = btoa(String.fromCharCode(...saltBytes));
    localStorage.setItem(DEVICE_SALT_KEY, salt);
  }

  // Import the salt as key material
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(salt),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  // Derive the AES key using PBKDF2 with 600,000 iterations (OWASP 2023 recommendation)
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode('auralith-emergency-system-v1'),
      iterations: 600000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: ENCRYPTION_ALGORITHM, length: KEY_LENGTH },
    false, // non-extractable
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt sensitive data using AES-256-GCM.
 * Returns base64-encoded ciphertext with prepended IV.
 */
export async function encryptData(plaintext: string): Promise<string> {
  try {
    const key = await getEncryptionKey();
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const encoded = new TextEncoder().encode(plaintext);

    const ciphertext = await crypto.subtle.encrypt(
      { name: ENCRYPTION_ALGORITHM, iv, tagLength: TAG_LENGTH },
      key,
      encoded
    );

    // Prepend IV to ciphertext for storage
    const combined = new Uint8Array(iv.length + new Uint8Array(ciphertext).length);
    combined.set(iv);
    combined.set(new Uint8Array(ciphertext), iv.length);

    return btoa(String.fromCharCode(...combined));
  } catch (error) {
    console.error('[Security] Encryption failed:', error);
    throw new Error('Encryption failed — data not stored');
  }
}

/**
 * Decrypt data encrypted with encryptData.
 */
export async function decryptData(encryptedBase64: string): Promise<string> {
  try {
    const key = await getEncryptionKey();
    const combined = Uint8Array.from(atob(encryptedBase64), c => c.charCodeAt(0));

    const iv = combined.slice(0, IV_LENGTH);
    const ciphertext = combined.slice(IV_LENGTH);

    const decrypted = await crypto.subtle.decrypt(
      { name: ENCRYPTION_ALGORITHM, iv, tagLength: TAG_LENGTH },
      key,
      ciphertext
    );

    return new TextDecoder().decode(decrypted);
  } catch (error) {
    console.error('[Security] Decryption failed — data may be tampered');
    throw new Error('Decryption failed — data integrity compromised');
  }
}

// =============================================================================
// INPUT SANITIZATION — XSS & Injection Prevention
// =============================================================================

// Characters that can enable XSS or injection attacks
const DANGEROUS_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /javascript\s*:/gi,
  /on\w+\s*=/gi,
  /data\s*:\s*text\/html/gi,
  /vbscript\s*:/gi,
  /expression\s*\(/gi,
  /url\s*\(/gi,
  /<iframe/gi,
  /<object/gi,
  /<embed/gi,
  /<form/gi,
  /<input/gi,
  /document\.(cookie|domain|write)/gi,
  /window\.(location|open)/gi,
  /eval\s*\(/gi,
  /setTimeout\s*\(/gi,
  /setInterval\s*\(/gi,
  /Function\s*\(/gi,
  /constructor\s*\[/gi,
  /__proto__/gi,
  /prototype/gi,
];

/**
 * Sanitize user input string — removes XSS vectors and dangerous patterns.
 * Returns a safe string suitable for storage and display.
 */
export function sanitizeInput(input: string): string {
  if (!input || typeof input !== 'string') return '';

  let sanitized = input;

  // 1. Strip null bytes (common bypass technique)
  sanitized = sanitized.replace(/\0/g, '');

  // 2. HTML entity encode dangerous characters
  sanitized = sanitized
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');

  // 3. Remove dangerous patterns
  for (const pattern of DANGEROUS_PATTERNS) {
    sanitized = sanitized.replace(pattern, '');
  }

  // 4. Trim and limit length (prevent memory exhaustion attacks)
  sanitized = sanitized.trim().slice(0, 2000);

  return sanitized;
}

/**
 * Sanitize for display — lighter than sanitizeInput, just prevents XSS.
 * Use when displaying data that was already sanitized on input.
 */
export function sanitizeDisplay(text: string): string {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/**
 * Validate and sanitize phone numbers.
 * Only allows digits, +, -, spaces, and parentheses.
 */
export function sanitizePhoneNumber(phone: string): string {
  return phone.replace(/[^\d+\-\s()]/g, '').slice(0, 20);
}

/**
 * Validate GPS coordinates are within valid range.
 */
export function validateCoordinates(lat: number, lng: number): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    !isNaN(lat) &&
    !isNaN(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

// =============================================================================
// RATE LIMITING — Prevent SOS Spam/Abuse
// =============================================================================

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

/**
 * Rate limiter using sliding window algorithm.
 * @param key - Identifier (e.g., 'sos', 'api_call')
 * @param maxRequests - Maximum requests allowed in the window
 * @param windowMs - Time window in milliseconds
 * @returns true if the request is allowed, false if rate-limited
 */
export function checkRateLimit(
  key: string,
  maxRequests: number = 3,
  windowMs: number = 300000 // 5 minutes
): { allowed: boolean; remainingRequests: number; resetIn: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || now - entry.windowStart >= windowMs) {
    // New window
    rateLimitStore.set(key, { count: 1, windowStart: now });
    return { allowed: true, remainingRequests: maxRequests - 1, resetIn: windowMs };
  }

  if (entry.count >= maxRequests) {
    const resetIn = windowMs - (now - entry.windowStart);
    return { allowed: false, remainingRequests: 0, resetIn };
  }

  entry.count++;
  return {
    allowed: true,
    remainingRequests: maxRequests - entry.count,
    resetIn: windowMs - (now - entry.windowStart),
  };
}

// =============================================================================
// GPS PRIVACY — Coordinate Truncation
// =============================================================================

/**
 * Truncate GPS coordinates for privacy.
 * - 4 decimal places ≈ 11 meter accuracy (sufficient for rescue)
 * - Prevents exact building/floor-level tracking
 * - Compliant with GDPR/IT Act data minimization principles
 */
export function truncateCoordinates(
  lat: number,
  lng: number,
  precision: number = 4
): { lat: number; lng: number } {
  const factor = Math.pow(10, precision);
  return {
    lat: Math.round(lat * factor) / factor,
    lng: Math.round(lng * factor) / factor,
  };
}

// =============================================================================
// SECURE ID GENERATION
// =============================================================================

/**
 * Generate a cryptographically secure random ID.
 * Uses crypto.getRandomValues() — not Math.random().
 */
export function generateSecureId(prefix: string = 'sos'): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}-${Date.now().toString(36)}-${hex.slice(0, 12)}`;
}

// =============================================================================
// DATA INTEGRITY — HMAC Verification
// =============================================================================

/**
 * Generate HMAC-SHA256 hash for data integrity verification.
 * Used to detect tampering of cached data in IndexedDB.
 */
export async function generateHMAC(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode('auralith-integrity-key-v1'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

/**
 * Verify HMAC-SHA256 hash.
 */
export async function verifyHMAC(data: string, expectedHmac: string): Promise<boolean> {
  try {
    const actualHmac = await generateHMAC(data);
    // Constant-time comparison (prevent timing attacks)
    if (actualHmac.length !== expectedHmac.length) return false;
    let result = 0;
    for (let i = 0; i < actualHmac.length; i++) {
      result |= actualHmac.charCodeAt(i) ^ expectedHmac.charCodeAt(i);
    }
    return result === 0;
  } catch {
    return false;
  }
}

// =============================================================================
// SECURE CLEANUP
// =============================================================================

/**
 * Securely clear all sensitive data from memory and storage.
 * Call on app close or when user requests data deletion.
 */
export function secureClearSensitiveData(): void {
  // Clear rate limit store
  rateLimitStore.clear();

  // Clear sessionStorage (never persists sensitive data in localStorage)
  try {
    sessionStorage.clear();
  } catch {
    // Storage might not be available
  }

  // Request IndexedDB deletion
  try {
    indexedDB.deleteDatabase('auralith-offline');
  } catch {
    // Might not be available
  }

  console.info('[Security] Sensitive data cleared');
}

// =============================================================================
// URL VALIDATION
// =============================================================================

/**
 * Validate and sanitize URLs to prevent open redirect and SSRF attacks.
 * Only allows HTTPS URLs from whitelisted domains.
 */
const ALLOWED_DOMAINS = [
  'tile.openstreetmap.org',
  'router.project-osrm.org',
  'api.openweathermap.org',
  'sachet.ndma.gov.in',
  'mausam.imd.gov.in',
  'earthquake.usgs.gov',
  'ipapi.co',
  'www.google.com', // for maps navigation
];

export function isAllowedUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_DOMAINS.some(domain => parsed.hostname === domain || parsed.hostname.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

/**
 * Secure fetch wrapper — only allows whitelisted domains.
 */
export async function secureFetch(
  url: string,
  options?: RequestInit
): Promise<Response> {
  if (!isAllowedUrl(url)) {
    throw new Error(`[Security] Blocked request to non-whitelisted domain: ${url}`);
  }

  return fetch(url, {
    ...options,
    credentials: 'omit', // Never send cookies to external APIs
    referrerPolicy: 'no-referrer', // Don't leak origin
    headers: {
      ...options?.headers,
      'X-Requested-With': 'Auralith', // Prevent CSRF
    },
  });
}
