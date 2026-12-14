import crypto from 'node:crypto';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const MAX_MANAGED_GEMINI_KEYS = 25;

export const GEMINI_MODEL_OPTIONS = [
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite (Default · Native PDF & Ultra-Fast)',
  },
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash (Balanced Multimodal PDF)',
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro (Deep Technical Extraction)',
  },
] as const;

export type GeminiKeyStatus = 'active' | 'ready' | 'cooldown' | 'invalid' | 'disabled';

export interface StoredGeminiKeyRecord {
  keyId: string;
  label: string;
  maskedKey: string;
  ivHex: string;
  tagHex: string;
  cipherHex: string;
  enabled: boolean;
  status: 'ready' | 'cooldown' | 'invalid' | 'disabled';
  priority: number;
  successCount: number;
  failureCount: number;
  lastError?: string;
  lastUsedAtMs?: number;
  cooldownUntilMs?: number;
  createdAtMs: number;
}

export interface GeminiKeyStoreData {
  version: 1;
  activeKeyId: string | null;
  model: string;
  keys: StoredGeminiKeyRecord[];
}

export interface SanitizedGeminiKeyInfo {
  keyId: string;
  label: string;
  maskedKey: string;
  source: 'admin' | 'env';
  enabled: boolean;
  isActive: boolean;
  status: GeminiKeyStatus;
  priority: number;
  successCount: number;
  failureCount: number;
  lastError?: string;
  lastUsedAtMs?: number;
  cooldownUntilMs?: number;
  createdAtMs: number;
}

export interface CandidateGeminiKey {
  keyId: string;
  label: string;
  maskedKey: string;
  source: 'admin' | 'env';
  apiKey: string;
  wasActive: boolean;
}

export function createEmptyGeminiStore(): GeminiKeyStoreData {
  return {
    version: 1,
    activeKeyId: null,
    model: DEFAULT_GEMINI_MODEL,
    keys: [],
  };
}

function deriveAes256Key(secret: string): Buffer {
  return crypto.createHash('sha256').update(`jeestudio-gemini-pool:${secret}`).digest();
}

export function encryptGeminiApiKey(
  plainKey: string,
  secret: string,
): { ivHex: string; tagHex: string; cipherHex: string } {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveAes256Key(secret), iv);
  const encrypted = Buffer.concat([cipher.update(plainKey, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ivHex: iv.toString('hex'),
    tagHex: tag.toString('hex'),
    cipherHex: encrypted.toString('hex'),
  };
}

export function decryptGeminiApiKey(
  record: Pick<StoredGeminiKeyRecord, 'ivHex' | 'tagHex' | 'cipherHex'>,
  secret: string,
): string {
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    deriveAes256Key(secret),
    Buffer.from(record.ivHex, 'hex'),
  );
  decipher.setAuthTag(Buffer.from(record.tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(record.cipherHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function validateGeminiApiKeyFormat(rawKey: string): {
  ok: boolean;
  cleaned?: string;
  error?: string;
} {
  const trimmed = String(rawKey || '').trim().replace(/^["']|["']$/g, '');
  if (!trimmed) {
    return { ok: false, error: 'Please paste a Gemini API key.' };
  }
  if (/\s/.test(trimmed)) {
    return { ok: false, error: 'Gemini API key must not contain spaces.' };
  }
  if (!/^AIza[A-Za-z0-9_-]{20,240}$/.test(trimmed)) {
    return {
      ok: false,
      error:
        'Invalid Gemini API key format. Google AI Studio Gemini keys start with "AIza".',
    };
  }
  return { ok: true, cleaned: trimmed };
}

export function maskGeminiApiKey(plainKey: string): string {
  const trimmed = plainKey.trim();
  if (trimmed.length <= 10) return 'AIza••••';
  return `${trimmed.slice(0, 6)}••••${trimmed.slice(-4)}`;
}

export function isValidGeminiModelId(rawModel: string): boolean {
  return /^[a-zA-Z0-9._-]{4,100}$/.test(rawModel.trim());
}

/**
 * Supports single lines ("AIza..."), comma-separated keys ("AIza..., AIza..."),
 * labeled lines ("Backup 1 | AIza..." or "Primary: AIza...").
 */
export function parseBatchGeminiKeysInput(rawText: string): {
  entries: { label: string; apiKey: string }[];
  skipped: { input: string; reason: string }[];
} {
  const entries: { label: string; apiKey: string }[] = [];
  const skipped: { input: string; reason: string }[] = [];
  const seenKeys = new Set<string>();

  for (const rawLine of String(rawText || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    // Split comma-separated tokens if no label separator precedes them (or even within chunks)
    const pipeIdx = line.indexOf('|');
    const chunks =
      pipeIdx > 0
        ? [line]
        : line
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean);

    for (const chunk of chunks) {
      let label = '';
      let keyCandidate = chunk;

      const chunkPipeIdx = chunk.indexOf('|');
      if (chunkPipeIdx > 0) {
        label = chunk.slice(0, chunkPipeIdx).trim().slice(0, 60);
        keyCandidate = chunk.slice(chunkPipeIdx + 1).trim();
      } else {
        const colonIdx = chunk.indexOf(':');
        if (colonIdx > 0 && chunk.slice(colonIdx + 1).trim().startsWith('AIza')) {
          label = chunk.slice(0, colonIdx).trim().slice(0, 60);
          keyCandidate = chunk.slice(colonIdx + 1).trim();
        }
      }

      const validation = validateGeminiApiKeyFormat(keyCandidate);
      if (!validation.ok || !validation.cleaned) {
        skipped.push({
          input: maskGeminiApiKey(keyCandidate) || chunk.slice(0, 24),
          reason: validation.error || 'Invalid key format',
        });
        continue;
      }

      if (seenKeys.has(validation.cleaned)) {
        skipped.push({
          input: maskGeminiApiKey(validation.cleaned),
          reason: 'Duplicate key in input',
        });
        continue;
      }

      seenKeys.add(validation.cleaned);
      entries.push({
        label,
        apiKey: validation.cleaned,
      });
    }
  }

  return { entries, skipped };
}

/**
 * Extracts comma/newline-separated Gemini keys from server environment variables:
 * VITE_GEMINI_API_KEY, GEMINI_API_KEY, and GEMINI_API_KEYS.
 * Always evaluated strictly server-side so secret keys are never leaked to the browser.
 */
export function extractEnvGeminiKeys(env: NodeJS.ProcessEnv): string[] {
  const rawSources = [env.VITE_GEMINI_API_KEY, env.GEMINI_API_KEY, env.GEMINI_API_KEYS];
  const rawList: string[] = [];

  for (const src of rawSources) {
    if (typeof src !== 'string' || !src.trim()) continue;
    for (const part of src.split(/[\r\n,]+/)) {
      const cleaned = part.trim().replace(/^["']|["']$/g, '');
      if (cleaned) rawList.push(cleaned);
    }
  }

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const key of rawList) {
    if (seen.has(key) || key.includes('MY_GEMINI_API_KEY')) continue;
    seen.add(key);
    unique.push(key);
  }
  return unique;
}

export function normalizeGeminiStoreStates(
  store: GeminiKeyStoreData,
  nowMs = Date.now(),
): GeminiKeyStoreData {
  const normalizedKeys = store.keys.map((k, index): StoredGeminiKeyRecord => {
    let nextStatus = k.status;
    let nextCooldown = k.cooldownUntilMs;

    if (!k.enabled) {
      nextStatus = 'disabled';
    } else if (k.status === 'disabled') {
      nextStatus = 'ready';
    } else if (
      k.status === 'cooldown' &&
      typeof k.cooldownUntilMs === 'number' &&
      k.cooldownUntilMs <= nowMs
    ) {
      nextStatus = 'ready';
      nextCooldown = undefined;
    }

    return {
      ...k,
      priority: index,
      status: nextStatus,
      cooldownUntilMs: nextCooldown,
    };
  });

  let activeKeyId = store.activeKeyId;
  const activeKey = normalizedKeys.find((k) => k.keyId === activeKeyId);
  if (
    !activeKey ||
    !activeKey.enabled ||
    activeKey.status === 'invalid' ||
    activeKey.status === 'disabled'
  ) {
    const nextHealthy =
      normalizedKeys.find((k) => k.enabled && k.status === 'ready') ||
      normalizedKeys.find((k) => k.enabled && k.status === 'cooldown') ||
      null;
    activeKeyId = nextHealthy ? nextHealthy.keyId : null;
  }

  return {
    version: 1,
    activeKeyId,
    model: isValidGeminiModelId(store.model || '') ? store.model.trim() : DEFAULT_GEMINI_MODEL,
    keys: normalizedKeys,
  };
}

export function toSanitizedGeminiKeys(
  store: GeminiKeyStoreData,
  envKeys: string[] = [],
  nowMs = Date.now(),
): SanitizedGeminiKeyInfo[] {
  const normalized = normalizeGeminiStoreStates(store, nowMs);
  const adminInfos: SanitizedGeminiKeyInfo[] = normalized.keys.map((k) => {
    const isActive = k.keyId === normalized.activeKeyId && k.enabled && k.status === 'ready';
    const effectiveStatus: GeminiKeyStatus = !k.enabled
      ? 'disabled'
      : isActive
        ? 'active'
        : k.status;
    return {
      keyId: k.keyId,
      label: k.label,
      maskedKey: k.maskedKey,
      source: 'admin',
      enabled: k.enabled,
      isActive: k.keyId === normalized.activeKeyId && k.enabled,
      status: effectiveStatus,
      priority: k.priority,
      successCount: k.successCount,
      failureCount: k.failureCount,
      lastError: k.lastError,
      lastUsedAtMs: k.lastUsedAtMs,
      cooldownUntilMs: k.cooldownUntilMs,
      createdAtMs: k.createdAtMs,
    };
  });

  const envInfos: SanitizedGeminiKeyInfo[] = envKeys.map((key, idx) => ({
    keyId: `env-${idx + 1}`,
    label: `Environment Secret #${idx + 1}`,
    maskedKey: maskGeminiApiKey(key),
    source: 'env',
    enabled: true,
    isActive: !normalized.activeKeyId && idx === 0,
    status: !normalized.activeKeyId && idx === 0 ? 'active' : 'ready',
    priority: adminInfos.length + idx,
    successCount: 0,
    failureCount: 0,
    createdAtMs: 0,
  }));

  return [...adminInfos, ...envInfos];
}

export function addManagedGeminiKeys(
  store: GeminiKeyStoreData,
  entries: { label?: string; apiKey: string }[],
  secret: string,
  nowMs = Date.now(),
): { store: GeminiKeyStoreData; addedCount: number; duplicateCount: number } {
  const normalized = normalizeGeminiStoreStates(store, nowMs);
  const existingPlainKeys = new Set<string>();
  for (const existing of normalized.keys) {
    try {
      existingPlainKeys.add(decryptGeminiApiKey(existing, secret));
    } catch {
      // Ignore unreadable legacy entry
    }
  }

  let addedCount = 0;
  let duplicateCount = 0;
  const nextKeys = [...normalized.keys];

  for (const entry of entries) {
    const validation = validateGeminiApiKeyFormat(entry.apiKey);
    if (!validation.ok || !validation.cleaned) {
      throw new Error(validation.error || 'Invalid Gemini API key.');
    }

    if (existingPlainKeys.has(validation.cleaned)) {
      duplicateCount++;
      continue;
    }

    if (nextKeys.length >= MAX_MANAGED_GEMINI_KEYS) {
      throw new Error(`Maximum ${MAX_MANAGED_GEMINI_KEYS} Gemini API keys can be stored.`);
    }

    const encrypted = encryptGeminiApiKey(validation.cleaned, secret);
    const keyIndex = nextKeys.length + 1;
    const label =
      (entry.label || '').trim().slice(0, 60) ||
      (keyIndex === 1 ? 'Gemini Primary Key' : `Gemini Fallback Key ${keyIndex}`);
    const keyId = `gem-${nowMs.toString(36)}-${crypto.randomBytes(3).toString('hex')}`;

    nextKeys.push({
      keyId,
      label,
      maskedKey: maskGeminiApiKey(validation.cleaned),
      ...encrypted,
      enabled: true,
      status: 'ready',
      priority: nextKeys.length,
      successCount: 0,
      failureCount: 0,
      createdAtMs: nowMs,
    });
    existingPlainKeys.add(validation.cleaned);
    addedCount++;
  }

  const updated = normalizeGeminiStoreStates(
    {
      ...normalized,
      keys: nextKeys,
    },
    nowMs,
  );

  return { store: updated, addedCount, duplicateCount };
}

export function selectCandidateGeminiKeys(
  store: GeminiKeyStoreData,
  secret: string,
  envKeys: string[] = [],
  nowMs = Date.now(),
): CandidateGeminiKey[] {
  const normalized = normalizeGeminiStoreStates(store, nowMs);
  const readyCandidates: CandidateGeminiKey[] = [];
  const cooldownCandidates: { candidate: CandidateGeminiKey; until: number }[] = [];

  const decryptRecord = (k: StoredGeminiKeyRecord): CandidateGeminiKey | null => {
    try {
      const apiKey = decryptGeminiApiKey(k, secret);
      return {
        keyId: k.keyId,
        label: k.label,
        maskedKey: k.maskedKey,
        source: 'admin',
        apiKey,
        wasActive: k.keyId === normalized.activeKeyId,
      };
    } catch {
      return null;
    }
  };

  if (normalized.activeKeyId) {
    const active = normalized.keys.find((k) => k.keyId === normalized.activeKeyId);
    if (active && active.enabled && active.status === 'ready') {
      const dec = decryptRecord(active);
      if (dec) readyCandidates.push(dec);
    }
  }

  for (const k of normalized.keys) {
    if (k.keyId === normalized.activeKeyId) continue;
    if (!k.enabled) continue;
    if (k.status === 'ready') {
      const dec = decryptRecord(k);
      if (dec) readyCandidates.push(dec);
    } else if (k.status === 'cooldown') {
      const dec = decryptRecord(k);
      if (dec) {
        cooldownCandidates.push({
          candidate: dec,
          until: k.cooldownUntilMs ?? nowMs + 60_000,
        });
      }
    }
  }

  if (normalized.activeKeyId) {
    const active = normalized.keys.find((k) => k.keyId === normalized.activeKeyId);
    if (active && active.enabled && active.status === 'cooldown') {
      const dec = decryptRecord(active);
      if (dec) {
        cooldownCandidates.push({
          candidate: dec,
          until: active.cooldownUntilMs ?? nowMs + 60_000,
        });
      }
    }
  }

  const seenApiKeys = new Set<string>([
    ...readyCandidates.map((c) => c.apiKey),
    ...cooldownCandidates.map((c) => c.candidate.apiKey),
  ]);
  const envCandidates: CandidateGeminiKey[] = [];
  envKeys.forEach((key, idx) => {
    if (!seenApiKeys.has(key)) {
      seenApiKeys.add(key);
      envCandidates.push({
        keyId: `env-${idx + 1}`,
        label: `Environment Secret #${idx + 1}`,
        maskedKey: maskGeminiApiKey(key),
        source: 'env',
        apiKey: key,
        wasActive: !normalized.activeKeyId && idx === 0,
      });
    }
  });

  cooldownCandidates.sort((a, b) => a.until - b.until);

  return [
    ...readyCandidates,
    ...envCandidates,
    ...cooldownCandidates.map((c) => c.candidate),
  ];
}

export type GeminiFailureDisposition = 'invalid' | 'rate_limit' | 'transient' | 'request_error';

export function classifyGeminiFailure(params: {
  httpStatus?: number;
  errorMessage: string;
}): {
  disposition: GeminiFailureDisposition;
  cooldownMs: number;
  shouldRotateKey: boolean;
  summary: string;
} {
  const status = params.httpStatus;
  const msg = params.errorMessage.trim() || 'Gemini API request failed.';
  const lower = msg.toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('api key expired') ||
    lower.includes('permission_denied')
  ) {
    return {
      disposition: 'invalid',
      cooldownMs: 0,
      shouldRotateKey: true,
      summary: `Auth rejected (${status || 401}): ${msg.slice(0, 140)}`,
    };
  }

  if (
    status === 429 ||
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('quota') ||
    lower.includes('too many requests')
  ) {
    const cooldownMs = lower.includes('per day') ? 10 * 60_000 : 60_000;
    return {
      disposition: 'rate_limit',
      cooldownMs,
      shouldRotateKey: true,
      summary: `Rate limit / quota hit (429): ${msg.slice(0, 140)}`,
    };
  }

  if (status === 400 || status === 404 || status === 422) {
    return {
      disposition: 'request_error',
      cooldownMs: 0,
      shouldRotateKey: false,
      summary: msg.slice(0, 180),
    };
  }

  return {
    disposition: 'transient',
    cooldownMs: 25_000,
    shouldRotateKey: true,
    summary: `Upstream error (${status || 'network'}): ${msg.slice(0, 140)}`,
  };
}

export function recordGeminiKeySuccess(
  store: GeminiKeyStoreData,
  keyId: string,
  nowMs = Date.now(),
): GeminiKeyStoreData {
  const target = store.keys.find((k) => k.keyId === keyId);
  if (!target) {
    return normalizeGeminiStoreStates(store, nowMs);
  }

  const nextKeys = store.keys.map((k) =>
    k.keyId === keyId
      ? {
          ...k,
          status: k.enabled ? ('ready' as const) : ('disabled' as const),
          successCount: k.successCount + 1,
          lastError: undefined,
          lastUsedAtMs: nowMs,
          cooldownUntilMs: undefined,
        }
      : k,
  );

  return normalizeGeminiStoreStates(
    {
      ...store,
      activeKeyId: target.enabled ? keyId : store.activeKeyId,
      keys: nextKeys,
    },
    nowMs,
  );
}

export function recordGeminiKeyFailureAndRotate(
  store: GeminiKeyStoreData,
  keyId: string,
  failure: {
    disposition: GeminiFailureDisposition;
    cooldownMs: number;
    summary: string;
  },
  nowMs = Date.now(),
): { store: GeminiKeyStoreData; promotedKeyId: string | null } {
  if (!store.keys.some((k) => k.keyId === keyId)) {
    return { store: normalizeGeminiStoreStates(store, nowMs), promotedKeyId: store.activeKeyId };
  }

  const nextKeys = store.keys.map((k) => {
    if (k.keyId !== keyId) return k;
    const nextStatus =
      !k.enabled
        ? ('disabled' as const)
        : failure.disposition === 'invalid'
          ? ('invalid' as const)
          : failure.disposition === 'rate_limit' || failure.disposition === 'transient'
            ? ('cooldown' as const)
            : k.status;
    return {
      ...k,
      status: nextStatus,
      failureCount: k.failureCount + 1,
      lastError: failure.summary,
      lastUsedAtMs: nowMs,
      cooldownUntilMs:
        nextStatus === 'cooldown' ? nowMs + Math.max(5_000, failure.cooldownMs) : undefined,
    };
  });

  const replacement =
    nextKeys.find((k) => k.keyId !== keyId && k.enabled && k.status === 'ready') ||
    nextKeys.find((k) => k.keyId !== keyId && k.enabled && k.status === 'cooldown') ||
    nextKeys.find((k) => k.enabled && k.status === 'ready') ||
    nextKeys.find((k) => k.enabled && k.status === 'cooldown') ||
    null;

  const updated = normalizeGeminiStoreStates(
    {
      ...store,
      activeKeyId: replacement ? replacement.keyId : null,
      keys: nextKeys,
    },
    nowMs,
  );

  return {
    store: updated,
    promotedKeyId: updated.activeKeyId,
  };
}

export function activateGeminiKey(
  store: GeminiKeyStoreData,
  keyId: string,
  nowMs = Date.now(),
): GeminiKeyStoreData {
  const target = store.keys.find((k) => k.keyId === keyId);
  if (!target) {
    throw new Error('Gemini API key not found.');
  }

  const nextKeys = store.keys.map((k) =>
    k.keyId === keyId
      ? {
          ...k,
          enabled: true,
          status: 'ready' as const,
          cooldownUntilMs: undefined,
          lastError: undefined,
        }
      : k,
  );

  return normalizeGeminiStoreStates(
    {
      ...store,
      activeKeyId: keyId,
      keys: nextKeys,
    },
    nowMs,
  );
}

export function toggleGeminiKeyEnabled(
  store: GeminiKeyStoreData,
  keyId: string,
  nowMs = Date.now(),
): GeminiKeyStoreData {
  const target = store.keys.find((k) => k.keyId === keyId);
  if (!target) {
    throw new Error('Gemini API key not found.');
  }

  const nextEnabled = !target.enabled;
  const nextKeys = store.keys.map((k) =>
    k.keyId === keyId
      ? {
          ...k,
          enabled: nextEnabled,
          status: nextEnabled ? ('ready' as const) : ('disabled' as const),
          cooldownUntilMs: nextEnabled ? undefined : k.cooldownUntilMs,
        }
      : k,
  );

  return normalizeGeminiStoreStates(
    {
      ...store,
      activeKeyId: !nextEnabled && store.activeKeyId === keyId ? null : store.activeKeyId,
      keys: nextKeys,
    },
    nowMs,
  );
}

export function moveGeminiKeyPriority(
  store: GeminiKeyStoreData,
  keyId: string,
  direction: 'up' | 'down',
  nowMs = Date.now(),
): GeminiKeyStoreData {
  const idx = store.keys.findIndex((k) => k.keyId === keyId);
  if (idx === -1) throw new Error('Gemini API key not found.');

  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= store.keys.length) {
    return normalizeGeminiStoreStates(store, nowMs);
  }

  const reordered = [...store.keys];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(targetIdx, 0, moved);

  return normalizeGeminiStoreStates(
    {
      ...store,
      keys: reordered,
    },
    nowMs,
  );
}

export function deleteGeminiKey(
  store: GeminiKeyStoreData,
  keyId: string,
  nowMs = Date.now(),
): GeminiKeyStoreData {
  const remaining = store.keys.filter((k) => k.keyId !== keyId);
  return normalizeGeminiStoreStates(
    {
      ...store,
      activeKeyId: store.activeKeyId === keyId ? null : store.activeKeyId,
      keys: remaining,
    },
    nowMs,
  );
}
