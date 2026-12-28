import { encode } from 'uqr';

/** The dots of a QR code, true for a dark one. About a seventh of them may be hidden by glare or a finger. */
export const qrFor = (text: string): boolean[][] => encode(text, { ecc: 'M', border: 0 }).data;
