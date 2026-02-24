import { safeStorage } from 'electron';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const SERVICE_NAME = 'ClickUp Time Tracker';
const ACCOUNT_NAME = 'personal-access-token';

let keytarModule: typeof import('keytar') | null | undefined;

async function loadKeytar() {
  if (keytarModule !== undefined) {
    return keytarModule;
  }

  try {
    keytarModule = await import('keytar');
  } catch {
    keytarModule = null;
  }

  return keytarModule;
}

interface FallbackTokenFile {
  encryptedToken: string;
}

export class SecureTokenStore {
  private readonly fallbackPath: string;

  constructor(userDataPath: string) {
    this.fallbackPath = path.join(userDataPath, 'secure-token.json');
  }

  async setToken(token: string) {
    const keytar = await loadKeytar();
    if (keytar) {
      try {
        await keytar.setPassword(SERVICE_NAME, ACCOUNT_NAME, token);
        await this.clearFallbackFile();
        return;
      } catch {
        // Fallback below.
      }
    }

    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('OS encryption is unavailable. Unable to securely store token.');
    }

    const encrypted = safeStorage.encryptString(token).toString('base64');
    const payload: FallbackTokenFile = { encryptedToken: encrypted };
    await fs.writeFile(this.fallbackPath, JSON.stringify(payload), 'utf8');
  }

  async getToken() {
    const keytar = await loadKeytar();
    if (keytar) {
      try {
        const fromKeytar = await keytar.getPassword(SERVICE_NAME, ACCOUNT_NAME);
        if (fromKeytar) {
          return fromKeytar;
        }
      } catch {
        // Continue to fallback file.
      }
    }

    const fromFallback = await this.readFallbackToken();
    return fromFallback ?? null;
  }

  async clearToken() {
    const keytar = await loadKeytar();
    if (keytar) {
      try {
        await keytar.deletePassword(SERVICE_NAME, ACCOUNT_NAME);
      } catch {
        // Continue cleanup.
      }
    }

    await this.clearFallbackFile();
  }

  private async readFallbackToken() {
    try {
      const raw = await fs.readFile(this.fallbackPath, 'utf8');
      const parsed = JSON.parse(raw) as FallbackTokenFile;
      if (!parsed.encryptedToken || !safeStorage.isEncryptionAvailable()) {
        return null;
      }

      const decrypted = safeStorage.decryptString(Buffer.from(parsed.encryptedToken, 'base64'));
      return decrypted;
    } catch {
      return null;
    }
  }

  private async clearFallbackFile() {
    try {
      await fs.unlink(this.fallbackPath);
    } catch {
      // File may not exist.
    }
  }
}
