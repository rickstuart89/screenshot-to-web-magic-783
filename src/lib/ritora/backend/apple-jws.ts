/**
 * Checks that a signed transaction or notification really comes from Apple.
 * Apple signs these as a JWS (ES256) whose header carries a certificate chain (x5c):
 * leaf -> Apple Worldwide Developer Relations intermediate -> Apple Root CA G3.
 * Uses only Web Crypto, so it runs on the server runtime and in tests. Pure: no I/O.
 */

/** Apple Root CA - G3 (SHA-256 63343abf…653e9179), from https://www.apple.com/certificateauthority/ */
export const APPLE_ROOT_CA_G3 =
  'MIICQzCCAcmgAwIBAgIILcX8iNLFS5UwCgYIKoZIzj0EAwMwZzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZpY2F0aW9uIEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcNMTQwNDMwMTgxOTA2WhcNMzkwNDMwMTgxOTA2WjBnMRswGQYDVQQDDBJBcHBsZSBSb290IENBIC0gRzMxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9yaXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzB2MBAGByqGSM49AgEGBSuBBAAiA2IABJjpLz1AcqTtkyJygRMc3RCV8cWjTnHcFBbZDuWmBSp3ZHtfTjjTuxxEtX/1H7YyYl3J6YRbTzBPEVoA/VhYDKX1DyxNB0cTddqXl5dvMVztK517IDvYuVTZXpmkOlEKMaNCMEAwHQYDVR0OBBYEFLuw3qFYM4iapIqZ3r6966/ayySrMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMDA2gAMGUCMQCD6cHEFl4aXTQY2e3v9GwOAEZLuN+yRhHFD/3meoyhpmvOwgPUnPWTxnS4at+qIxUCMG1mihDK1A3UT82NQz60imOlM27jbdoXt2QfyFMm+YhidDkLF1vLUagM6BgD56KyKA==';

export class AppleSignatureError extends Error {}
const bad = (reason: string): AppleSignatureError => new AppleSignatureError(reason);

type Bytes = Uint8Array<ArrayBuffer>;

function fromBase64(value: string): Bytes {
  const normal = value.replace(/-/g, '+').replace(/_/g, '/');
  let binary: string;
  try {
    binary = atob(normal + '='.repeat((4 - (normal.length % 4)) % 4));
  } catch {
    throw bad('not base64');
  }
  const out = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) out[index] = binary.charCodeAt(index);
  return out;
}

const hex = (bytes: Uint8Array): string => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

type Node = { tag: number; start: number; body: number; end: number };

function node(der: Uint8Array, at: number, limit: number): Node {
  const tag = der[at];
  let length = der[at + 1];
  if (tag === undefined || length === undefined) throw bad('truncated certificate');
  let body = at + 2;
  if (length & 0x80) {
    const count = length & 0x7f;
    if (count === 0 || count > 4) throw bad('unsupported length');
    length = 0;
    for (let index = 0; index < count; index += 1) {
      const next = der[body + index];
      if (next === undefined) throw bad('truncated certificate');
      length = length * 256 + next;
    }
    body += count;
  }
  const end = body + length;
  if (end > limit) throw bad('truncated certificate');
  return { tag, start: at, body, end };
}

function children(der: Uint8Array, parent: Node): Node[] {
  const out: Node[] = [];
  for (let at = parent.body; at < parent.end; ) {
    const child = node(der, at, parent.end);
    out.push(child);
    at = child.end;
  }
  return out;
}

const OID = {
  ecdsaSha256: '2a8648ce3d040302',
  ecdsaSha384: '2a8648ce3d040303',
  p256: '2a8648ce3d030107',
  p384: '2b81040022',
  /** Marks Apple's intermediate (Worldwide Developer Relations). */
  appleIntermediate: '2a864886f76364060201',
  /** Marks a leaf that signs App Store receipts and notifications. */
  appleReceiptSigning: '2a864886f76364060b01',
} as const;

interface Certificate {
  der: Bytes;
  tbs: Bytes;
  hash: 'SHA-256' | 'SHA-384';
  signature: Node;
  issuer: string;
  subject: string;
  notBefore: number;
  notAfter: number;
  spki: Bytes;
  curve: 'P-256' | 'P-384';
  extensions: Set<string>;
}

function time(der: Uint8Array, at: Node): number {
  const text = String.fromCharCode(...der.subarray(at.body, at.end));
  const match = at.tag === 0x17 ? /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/.exec(text) : /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/.exec(text);
  if (!match) throw bad('unsupported certificate date');
  const year = at.tag === 0x17 ? (Number(match[1]) < 50 ? 2000 : 1900) + Number(match[1]) : Number(match[1]);
  return Date.UTC(year, Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6]));
}

function need<T>(value: T | undefined): T {
  if (value === undefined) throw bad('unexpected certificate layout');
  return value;
}

function parseCertificate(der: Bytes): Certificate {
  const top = node(der, 0, der.length);
  if (top.tag !== 0x30 || top.end !== der.length) throw bad('not a certificate');
  const [tbsNode, algorithm, signature] = children(der, top);
  if (!tbsNode || !algorithm || !signature || signature.tag !== 0x03) throw bad('unexpected certificate layout');
  const fields = children(der, tbsNode);
  const offset = fields[0]?.tag === 0xa0 ? 1 : 0;
  const issuer = need(fields[offset + 2]);
  const validity = children(der, need(fields[offset + 3]));
  const subject = need(fields[offset + 4]);
  const spki = need(fields[offset + 5]);
  const algorithmOid = need(children(der, algorithm)[0]);
  const signatureOid = hex(der.subarray(algorithmOid.body, algorithmOid.end));
  const hash = signatureOid === OID.ecdsaSha256 ? 'SHA-256' : signatureOid === OID.ecdsaSha384 ? 'SHA-384' : null;
  if (!hash) throw bad('unsupported signature algorithm');
  const keyAlgorithm = children(der, need(children(der, spki)[0]));
  const curveOid = need(keyAlgorithm[1]);
  const curveHex = hex(der.subarray(curveOid.body, curveOid.end));
  const curve = curveHex === OID.p256 ? 'P-256' : curveHex === OID.p384 ? 'P-384' : null;
  if (!curve) throw bad('unsupported key');

  const extensions = new Set<string>();
  const wrapper = fields.find((field) => field.tag === 0xa3);
  if (wrapper) {
    for (const extension of children(der, need(children(der, wrapper)[0]))) {
      const id = need(children(der, extension)[0]);
      extensions.add(hex(der.subarray(id.body, id.end)));
    }
  }
  return {
    der,
    tbs: der.slice(tbsNode.start, tbsNode.end),
    hash,
    signature,
    issuer: hex(der.subarray(issuer.start, issuer.end)),
    subject: hex(der.subarray(subject.start, subject.end)),
    notBefore: time(der, need(validity[0])),
    notAfter: time(der, need(validity[1])),
    spki: der.slice(spki.start, spki.end),
    curve,
    extensions,
  };
}

/** A certificate carries its ECDSA signature as DER (two integers); Web Crypto wants r and s side by side. */
function rawSignature(certificate: Certificate, size: number): Bytes {
  const { der, signature } = certificate;
  const sequence = node(der, signature.body + 1, signature.end);
  const parts = children(der, sequence);
  if (parts.length !== 2) throw bad('unexpected signature');
  const out = new Uint8Array(size * 2);
  parts.forEach((part, index) => {
    let value = der.subarray(part.body, part.end);
    while (value.length > size && value[0] === 0) value = value.subarray(1);
    if (value.length > size) throw bad('unexpected signature');
    out.set(value, size * (index + 1) - value.length);
  });
  return out;
}

async function signedBy(certificate: Certificate, issuer: Certificate): Promise<boolean> {
  if (certificate.issuer !== issuer.subject) return false;
  const key = await crypto.subtle.importKey('spki', issuer.spki, { name: 'ECDSA', namedCurve: issuer.curve }, false, ['verify']);
  return crypto.subtle.verify({ name: 'ECDSA', hash: certificate.hash }, key, rawSignature(certificate, issuer.curve === 'P-256' ? 32 : 48), certificate.tbs);
}

const validAt = (certificate: Certificate, at: number): boolean => at >= certificate.notBefore && at <= certificate.notAfter;

export interface VerifyOptions {
  /** Base64 DER of the trusted root; Apple Root CA G3 unless a test supplies its own. */
  root?: string;
  now?: Date;
}

/**
 * Returns the payload only when the JWS is signed by a certificate that chains to the trusted root
 * and carries Apple's App Store markers. Anything else throws AppleSignatureError.
 */
export async function verifyAppleJws(jws: string, options: VerifyOptions = {}): Promise<Record<string, unknown>> {
  const parts = jws.split('.');
  const [headerPart, payloadPart, signaturePart] = parts;
  if (parts.length !== 3 || !headerPart || !payloadPart || !signaturePart) throw bad('not a JWS');

  let header: { alg?: unknown; x5c?: unknown };
  let payload: unknown;
  try {
    header = JSON.parse(new TextDecoder().decode(fromBase64(headerPart))) as typeof header;
    payload = JSON.parse(new TextDecoder().decode(fromBase64(payloadPart)));
  } catch (error) {
    if (error instanceof AppleSignatureError) throw error;
    throw bad('not JSON');
  }
  if (header.alg !== 'ES256') throw bad('unexpected algorithm');
  const chain = header.x5c;
  if (!Array.isArray(chain) || chain.length !== 3 || !chain.every((entry): entry is string => typeof entry === 'string')) throw bad('missing certificate chain');
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) throw bad('unexpected payload');

  const rootDer = fromBase64(options.root ?? APPLE_ROOT_CA_G3);
  const sent = fromBase64(need(chain[2]));
  if (hex(sent) !== hex(rootDer)) throw bad('untrusted root');
  const root = parseCertificate(rootDer);
  const intermediate = parseCertificate(fromBase64(need(chain[1])));
  const leaf = parseCertificate(fromBase64(need(chain[0])));

  if (!intermediate.extensions.has(OID.appleIntermediate)) throw bad('intermediate is not Apple WWDR');
  if (!leaf.extensions.has(OID.appleReceiptSigning)) throw bad('leaf is not an App Store signing certificate');
  if (leaf.curve !== 'P-256') throw bad('unexpected leaf key');

  // Without a live revocation check, the moment of signing is the reference, as in Apple's own library;
  // the root itself must also be valid today.
  const record = payload as Record<string, unknown>;
  const now = (options.now ?? new Date()).getTime();
  const signedDate = typeof record['signedDate'] === 'number' ? record['signedDate'] : now;
  if (signedDate > now + 5 * 60_000) throw bad('signed in the future');
  if (!validAt(leaf, signedDate) || !validAt(intermediate, signedDate) || !validAt(root, now)) throw bad('certificate not valid at signing time');

  if (!(await signedBy(intermediate, root)) || !(await signedBy(leaf, intermediate))) throw bad('broken certificate chain');

  const key = await crypto.subtle.importKey('spki', leaf.spki, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const signature = fromBase64(signaturePart);
  const signed = new TextEncoder().encode(`${headerPart}.${payloadPart}`);
  if (signature.length !== 64 || !(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, signature, signed))) throw bad('signature does not match');
  return record;
}

/** True when the first certificate (base64 DER) was issued and signed by the second. */
export async function isSignedBy(certificate: string, issuer: string): Promise<boolean> {
  return signedBy(parseCertificate(fromBase64(certificate)), parseCertificate(fromBase64(issuer)));
}
