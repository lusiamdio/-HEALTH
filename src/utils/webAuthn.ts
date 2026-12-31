/**
 * Web Authentication API (WebAuthn / FIDO2) High-Security Clinical Access Engine
 * 
 * Provides hardware-level biometric authentication (Touch ID, Windows Hello, Face ID, YubiKey)
 * for high-security clinical access, emergency trauma dispatch, and sovereign health data authorization.
 */

import { getSupabaseAccessToken } from '../lib/supabaseApi';

export interface WebAuthnVerificationData {
  success: boolean;
  type: 'webauthn-hardware' | 'webauthn-unavailable';
  credentialId: string;
  rawId?: string;
  clientDataJSON?: string;
  authenticatorData?: string;
  signature?: string;
  userHandle?: string;
  challengeHex: string;
  securityAssuranceLevel: 'AAL3-HARDWARE-BIOMETRIC' | 'UNVERIFIED';
  timestamp: string;
  devicePlatform: string;
  diagnosticNotes?: string;
}

/**
 * Check if the Web Authentication API is supported in the current runtime environment
 */
export function isWebAuthnSupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.PublicKeyCredential);
}

/**
 * Check if a platform authenticator (e.g. Touch ID, Face ID, Windows Hello) is available
 */
export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isWebAuthnSupported()) return false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
  } catch (err) {
    console.warn('[WebAuthn] Platform check error:', err);
  }
  return false;
}

/**
 * Helper to encode Uint8Array to Hex string
 */
export function bufferToHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Convert string to ArrayBuffer for WebAuthn user ID
 */
export function stringToBuffer(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

/**
 * Generate a cryptographically secure 32-byte challenge
 */
export function generateChallenge(): Uint8Array {
  const array = new Uint8Array(32);
  if (typeof window !== 'undefined' && window.crypto) {
    window.crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < 32; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  return array;
}

/**
 * Detect device platform for clinical audit telemetry
 */
export function detectDevicePlatform(): string {
  if (typeof navigator === 'undefined') return 'Sovereign Clinical Terminal';
  const ua = navigator.userAgent;
  if (/Macintosh|Mac OS X/i.test(ua)) return 'macOS Touch ID / Platform Secure Enclave';
  if (/Windows/i.test(ua)) return 'Windows Hello Biometrics / TPM 2.0';
  if (/Android/i.test(ua)) return 'Android BiometricPrompt / StrongBox Keymaster';
  if (/iPhone|iPad/i.test(ua)) return 'iOS Face ID / Touch ID Secure Enclave';
  if (/Linux/i.test(ua)) return 'Linux FIDO2 Hardware Token / PAM';
  return 'Standard FIDO2 Platform Authenticator';
}

async function getServerChallengeHex(): Promise<string | null> {
  const token = getSupabaseAccessToken();
  if (!token) return null;
  try {
    const res = await fetch('/api/auth/webauthn/challenge', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ purpose: 'authenticate' }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; challengeHex?: string };
    return data?.ok && data.challengeHex ? data.challengeHex : null;
  } catch {
    return null;
  }
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/[^a-fA-F0-9]/g, '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/**
 * Perform high-security clinical biometric authentication using navigator.credentials.get
 * or navigator.credentials.create with graceful fallback for sandboxed iframe environments.
 */
export async function requestHighSecurityClinicalBiometricAccess(
  user?: { id: string; email: string; fullName: string }
): Promise<WebAuthnVerificationData> {
  const serverChallengeHex = await getServerChallengeHex();
  const challenge = serverChallengeHex ? hexToBytes(serverChallengeHex) : generateChallenge();
  const challengeHex = bufferToHex(challenge);
  const platform = detectDevicePlatform();
  const timestamp = new Date().toISOString();

  // Fail closed when WebAuthn or a verified session challenge is unavailable
  if (!isWebAuthnSupported() || !serverChallengeHex) {
    return {
      success: false,
      type: 'webauthn-unavailable',
      credentialId: '',
      challengeHex,
      securityAssuranceLevel: 'UNVERIFIED',
      timestamp,
      devicePlatform: platform,
      diagnosticNotes: !isWebAuthnSupported()
        ? 'This browser does not support WebAuthn / FIDO2 hardware authentication.'
        : 'Passkey verification requires an active signed-in session and enrolled server-side credential.',
    };
  }

  try {
    const getOptions: CredentialRequestOptions = {
      publicKey: {
        challenge,
        timeout: 60000,
        userVerification: 'required',
        rpId: window.location.hostname || 'localhost',
      },
    };

    const assertion = await navigator.credentials.get(getOptions);

    if (assertion && 'rawId' in assertion) {
      const pubKeyCred = assertion as PublicKeyCredential;
      const rawIdHex = bufferToHex(pubKeyCred.rawId);
      const response = pubKeyCred.response as AuthenticatorAssertionResponse;
      const clientDataJSON = response.clientDataJSON
        ? new TextDecoder().decode(response.clientDataJSON)
        : undefined;
      const authenticatorData = response.authenticatorData
        ? bufferToHex(response.authenticatorData)
        : undefined;
      const signature = response.signature
        ? bufferToHex(response.signature)
        : undefined;

      // Server-side COSE signature verification is currently disabled (HTTP 501).
      // Fail closed rather than trusting an unverified client assertion to grant access.
      void user;
      return {
        success: false,
        type: 'webauthn-unavailable',
        credentialId: pubKeyCred.id,
        rawId: rawIdHex,
        clientDataJSON,
        authenticatorData,
        signature,
        challengeHex,
        securityAssuranceLevel: 'UNVERIFIED',
        timestamp,
        devicePlatform: platform,
        diagnosticNotes:
          'Device assertion received, but server-side passkey signature verification is not yet enabled. Use email and password to authenticate.',
      };
    }

    return {
      success: false,
      type: 'webauthn-unavailable',
      credentialId: '',
      challengeHex,
      securityAssuranceLevel: 'UNVERIFIED',
      timestamp,
      devicePlatform: platform,
      diagnosticNotes: 'No passkey assertion was returned by the device.',
    };
  } catch (error: any) {
    return {
      success: false,
      type: 'webauthn-unavailable',
      credentialId: '',
      challengeHex,
      securityAssuranceLevel: 'UNVERIFIED',
      timestamp,
      devicePlatform: platform,
      diagnosticNotes:
        error?.name === 'NotAllowedError'
          ? 'Biometric prompt was cancelled or blocked by this browser context.'
          : 'Biometric authentication could not be completed on this device.',
    };
  }
}
