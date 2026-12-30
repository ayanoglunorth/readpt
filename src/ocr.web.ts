// The web build has no camera scanner or on-device OCR.
export const canScan = () => false;
export async function scanPages(_max: number): Promise<string[] | null> { return null; }
export const discardPages = (_uris: string[]) => {};
export async function readPage(_uri: string): Promise<string[]> { return []; }
