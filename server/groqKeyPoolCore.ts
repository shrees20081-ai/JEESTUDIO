import crypto from 'node:crypto';

export const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';
export const FALLBACK_GROQ_MODEL = 'llama-3.1-8b-instant';
export const MAX_MANAGED_GROQ_KEYS = 25;

export const GROQ_MODEL_OPTIONS = [
  {
    id: 'llama-3.3-70b-versatile',
    label: 'Llama 3.3 70B Versatile (Recommended)',
  },
  {
    id: 'llama-3.1-8b-instant',
    label: 'Llama 3.1 8B Instant (Ultra-Fast / High Quota)',
  },
  {
    id: 'meta-llama/llama-4-scout-17b-16e-instruct',
    label: 'Llama 4 Scout 17B',
  },
  {
    id: 'qwen/qwen3-32b',
    label: 'Qwen 3 32B',
  },
] as const;

export type GroqKeyStatus = 'active' | 'ready' | 'cooldown' | 'invalid' | 'disabled';

export interface StoredGroqKeyRecord {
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

export interface GroqKeyStoreData {
  version: 1;
  activeKeyId: string | null;
  model: string;
  keys: StoredGroqKeyRecord[];
}

export interface SanitizedGroqKeyInfo {
  keyId: string;
  label: string;
  maskedKey: string;
  source: 'admin' | 'env';
  enabled: boolean;
  isActive: boolean;
  status: GroqKeyStatus;
  priority: number;
  successCount: number;
  failureCount: number;
  lastError?: string;
  lastUsedAtMs?: number;
  cooldownUntilMs?: number;
  createdAtMs: number;
}

export interface CandidateGroqKey {
  keyId: string;
  label: string;
  maskedKey: string;
  source: 'admin' | 'env';
  apiKey: string;
  wasActive: boolean;
}

export function createEmptyGroqStore(): GroqKeyStoreData {
  return {
    version: 1,
    activeKeyId: null,
    model: DEFAULT_GROQ_MODEL,
    keys: [],
  };
}

function deriveAes256Key(secret: string): Buffer {
  return crypto.createHash('sha256').update(`jeestudio-groq-pool:${secret}`).digest();
}

export function encryptGroqApiKey(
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

export function decryptGroqApiKey(
  record: Pick<StoredGroqKeyRecord, 'ivHex' | 'tagHex' | 'cipherHex'>,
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

export function validateGroqApiKeyFormat(rawKey: string): {
  ok: boolean;
  cleaned?: string;
  error?: string;
} {
  const trimmed = String(rawKey || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Please paste a Groq API key.' };
  }
  if (/\s/.test(trimmed)) {
    return { ok: false, error: 'Groq API key must not contain spaces.' };
  }
  if (!/^gsk_[A-Za-z0-9_-]{12,240}$/.test(trimmed)) {
    return {
      ok: false,
      error: 'Invalid Groq API key format. Groq keys start with "gsk_" (from console.groq.com/keys).',
    };
  }
  return { ok: true, cleaned: trimmed };
}

export function maskGroqApiKey(plainKey: string): string {
  const trimmed = plainKey.trim();
  if (trimmed.length <= 10) return 'gsk_••••';
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

export function isValidGroqModelId(rawModel: string): boolean {
  return /^[a-zA-Z0-9._/-]{3,100}$/.test(rawModel.trim());
}

export function parseBatchGroqKeysInput(rawText: string): {
  entries: { label: string; apiKey: string }[];
  skipped: { input: string; reason: string }[];
} {
  const entries: { label: string; apiKey: string }[] = [];
  const skipped: { input: string; reason: string }[] = [];
  const seenKeys = new Set<string>();

  for (const rawLine of String(rawText || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    let label = '';
    let keyCandidate = line;

    const pipeIdx = line.indexOf('|');
    if (pipeIdx > 0) {
      label = line.slice(0, pipeIdx).trim().slice(0, 60);
      keyCandidate = line.slice(pipeIdx + 1).trim();
    } else {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0 && line.slice(colonIdx + 1).trim().startsWith('gsk_')) {
        label = line.slice(0, colonIdx).trim().slice(0, 60);
        keyCandidate = line.slice(colonIdx + 1).trim();
      }
    }

    const validation = validateGroqApiKeyFormat(keyCandidate);
    if (!validation.ok || !validation.cleaned) {
      skipped.push({
        input: maskGroqApiKey(keyCandidate) || line.slice(0, 24),
        reason: validation.error || 'Invalid key format',
      });
      continue;
    }

    if (seenKeys.has(validation.cleaned)) {
      skipped.push({
        input: maskGroqApiKey(validation.cleaned),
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

  return { entries, skipped };
}

export function extractEnvGroqKeys(env: NodeJS.ProcessEnv): string[] {
  const rawList: string[] = [];
  if (typeof env.GROQ_API_KEY === 'string' && env.GROQ_API_KEY.trim()) {
    rawList.push(env.GROQ_API_KEY.trim());
  }
  if (typeof env.GROQ_API_KEYS === 'string' && env.GROQ_API_KEYS.trim()) {
    for (const part of env.GROQ_API_KEYS.split(/[\r\n,]+/)) {
      const trimmed = part.trim();
      if (trimmed) rawList.push(trimmed);
    }
  }

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const key of rawList) {
    if (seen.has(key) || key.includes('MY_GROQ_API_KEY')) continue;
    seen.add(key);
    unique.push(key);
  }
  return unique;
}

export function normalizeStoreStates(
  store: GroqKeyStoreData,
  nowMs = Date.now(),
): GroqKeyStoreData {
  const normalizedKeys = store.keys.map((k, index): StoredGroqKeyRecord => {
    let nextStatus = k.status;
    let nextCooldown = k.cooldownUntilMs;

    if (!k.enabled) {
      nextStatus = 'disabled';
    } else if (k.status === 'disabled') {
      nextStatus = 'ready';
    } else if (k.status === 'cooldown' && typeof k.cooldownUntilMs === 'number' && k.cooldownUntilMs <= nowMs) {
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

  // Ensure activeKeyId points to a valid enabled key if one exists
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
    model: isValidGroqModelId(store.model || '') ? store.model.trim() : DEFAULT_GROQ_MODEL,
    keys: normalizedKeys,
  };
}

export function toSanitizedGroqKeys(
  store: GroqKeyStoreData,
  envKeys: string[] = [],
  nowMs = Date.now(),
): SanitizedGroqKeyInfo[] {
  const normalized = normalizeStoreStates(store, nowMs);
  const adminInfos: SanitizedGroqKeyInfo[] = normalized.keys.map((k) => {
    const isActive = k.keyId === normalized.activeKeyId && k.enabled && k.status === 'ready';
    const effectiveStatus: GroqKeyStatus = !k.enabled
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

  const envInfos: SanitizedGroqKeyInfo[] = envKeys.map((key, idx) => ({
    keyId: `env-${idx + 1}`,
    label: `Environment Secret #${idx + 1}`,
    maskedKey: maskGroqApiKey(key),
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

export function addManagedGroqKeys(
  store: GroqKeyStoreData,
  entries: { label?: string; apiKey: string }[],
  secret: string,
  nowMs = Date.now(),
): { store: GroqKeyStoreData; addedCount: number; duplicateCount: number } {
  const normalized = normalizeStoreStates(store, nowMs);
  const existingPlainKeys = new Set<string>();
  for (const existing of normalized.keys) {
    try {
      existingPlainKeys.add(decryptGroqApiKey(existing, secret));
    } catch {
      // Ignore unreadable legacy entry
    }
  }

  let addedCount = 0;
  let duplicateCount = 0;
  const nextKeys = [...normalized.keys];

  for (const entry of entries) {
    const validation = validateGroqApiKeyFormat(entry.apiKey);
    if (!validation.ok || !validation.cleaned) {
      throw new Error(validation.error || 'Invalid Groq API key.');
    }

    if (existingPlainKeys.has(validation.cleaned)) {
      duplicateCount++;
      continue;
    }

    if (nextKeys.length >= MAX_MANAGED_GROQ_KEYS) {
      throw new Error(`Maximum ${MAX_MANAGED_GROQ_KEYS} Groq API keys can be stored.`);
    }

    const encrypted = encryptGroqApiKey(validation.cleaned, secret);
    const keyIndex = nextKeys.length + 1;
    const label =
      (entry.label || '').trim().slice(0, 60) ||
      (keyIndex === 1 ? 'Groq Primary Key' : `Groq Fallback Key ${keyIndex}`);
    const keyId = `groq-${nowMs.toString(36)}-${crypto.randomBytes(3).toString('hex')}`;

    nextKeys.push({
      keyId,
      label,
      maskedKey: maskGroqApiKey(validation.cleaned),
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

  const updated = normalizeStoreStates(
    {
      ...normalized,
      keys: nextKeys,
    },
    nowMs,
  );

  return { store: updated, addedCount, duplicateCount };
}

export function selectCandidateGroqKeys(
  store: GroqKeyStoreData,
  secret: string,
  envKeys: string[] = [],
  nowMs = Date.now(),
): CandidateGroqKey[] {
  const normalized = normalizeStoreStates(store, nowMs);
  const readyCandidates: CandidateGroqKey[] = [];
  const cooldownCandidates: { candidate: CandidateGroqKey; until: number }[] = [];

  const decryptRecord = (k: StoredGroqKeyRecord): CandidateGroqKey | null => {
    try {
      const apiKey = decryptGroqApiKey(k, secret);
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

  // 1. Active key first if ready
  if (normalized.activeKeyId) {
    const active = normalized.keys.find((k) => k.keyId === normalized.activeKeyId);
    if (active && active.enabled && active.status === 'ready') {
      const dec = decryptRecord(active);
      if (dec) readyCandidates.push(dec);
    }
  }

  // 2. Remaining enabled ready keys in priority order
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

  // Also include active key in cooldown list if it was cooling down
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

  // 3. Environment keys (deduplicated against admin keys)
  const seenApiKeys = new Set<string>([
    ...readyCandidates.map((c) => c.apiKey),
    ...cooldownCandidates.map((c) => c.candidate.apiKey),
  ]);
  const envCandidates: CandidateGroqKey[] = [];
  envKeys.forEach((key, idx) => {
    if (!seenApiKeys.has(key)) {
      seenApiKeys.add(key);
      envCandidates.push({
        keyId: `env-${idx + 1}`,
        label: `Environment Secret #${idx + 1}`,
        maskedKey: maskGroqApiKey(key),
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

export type GroqFailureDisposition = 'invalid' | 'rate_limit' | 'transient' | 'request_error';

export function classifyGroqFailure(params: {
  httpStatus?: number;
  errorMessage: string;
  retryAfterHeader?: string | null;
}): {
  disposition: GroqFailureDisposition;
  cooldownMs: number;
  shouldRotateKey: boolean;
  summary: string;
} {
  const status = params.httpStatus;
  const msg = params.errorMessage.trim() || 'Groq API request failed.';
  const lower = msg.toLowerCase();

  if (status === 401 || status === 403 || lower.includes('invalid api key') || lower.includes('expired')) {
    return {
      disposition: 'invalid',
      cooldownMs: 0,
      shouldRotateKey: true,
      summary: `Auth rejected (${status || 401}): ${msg.slice(0, 140)}`,
    };
  }

  if (
    status === 429 ||
    lower.includes('rate limit') ||
    lower.includes('quota') ||
    lower.includes('too many requests') ||
    lower.includes('tokens per')
  ) {
    let cooldownMs = 60_000;
    const retrySec = Number(params.retryAfterHeader || '');
    if (Number.isFinite(retrySec) && retrySec > 0) {
      cooldownMs = Math.min(15 * 60_000, Math.max(10_000, Math.round(retrySec * 1000)));
    } else if (lower.includes('per day') || lower.includes('tpd')) {
      cooldownMs = 10 * 60_000;
    }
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

export function recordGroqKeySuccess(
  store: GroqKeyStoreData,
  keyId: string,
  nowMs = Date.now(),
): GroqKeyStoreData {
  const target = store.keys.find((k) => k.keyId === keyId);
  if (!target) {
    return normalizeStoreStates(store, nowMs);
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

  return normalizeStoreStates(
    {
      ...store,
      activeKeyId: target.enabled ? keyId : store.activeKeyId,
      keys: nextKeys,
    },
    nowMs,
  );
}

export function recordGroqKeyFailureAndRotate(
  store: GroqKeyStoreData,
  keyId: string,
  failure: {
    disposition: GroqFailureDisposition;
    cooldownMs: number;
    summary: string;
  },
  nowMs = Date.now(),
): { store: GroqKeyStoreData; promotedKeyId: string | null } {
  if (!store.keys.some((k) => k.keyId === keyId)) {
    return { store: normalizeStoreStates(store, nowMs), promotedKeyId: store.activeKeyId };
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

  // Pick next healthy enabled key other than the failed one first
  const replacement =
    nextKeys.find((k) => k.keyId !== keyId && k.enabled && k.status === 'ready') ||
    nextKeys.find((k) => k.keyId !== keyId && k.enabled && k.status === 'cooldown') ||
    nextKeys.find((k) => k.enabled && k.status === 'ready') ||
    nextKeys.find((k) => k.enabled && k.status === 'cooldown') ||
    null;

  const updated = normalizeStoreStates(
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

export function activateGroqKey(
  store: GroqKeyStoreData,
  keyId: string,
  nowMs = Date.now(),
): GroqKeyStoreData {
  const target = store.keys.find((k) => k.keyId === keyId);
  if (!target) {
    throw new Error('Groq API key not found.');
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

  return normalizeStoreStates(
    {
      ...store,
      activeKeyId: keyId,
      keys: nextKeys,
    },
    nowMs,
  );
}

export function toggleGroqKeyEnabled(
  store: GroqKeyStoreData,
  keyId: string,
  nowMs = Date.now(),
): GroqKeyStoreData {
  const target = store.keys.find((k) => k.keyId === keyId);
  if (!target) {
    throw new Error('Groq API key not found.');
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

  return normalizeStoreStates(
    {
      ...store,
      activeKeyId: !nextEnabled && store.activeKeyId === keyId ? null : store.activeKeyId,
      keys: nextKeys,
    },
    nowMs,
  );
}

export function moveGroqKeyPriority(
  store: GroqKeyStoreData,
  keyId: string,
  direction: 'up' | 'down',
  nowMs = Date.now(),
): GroqKeyStoreData {
  const idx = store.keys.findIndex((k) => k.keyId === keyId);
  if (idx === -1) throw new Error('Groq API key not found.');

  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= store.keys.length) {
    return normalizeStoreStates(store, nowMs);
  }

  const reordered = [...store.keys];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(targetIdx, 0, moved);

  return normalizeStoreStates(
    {
      ...store,
      keys: reordered,
    },
    nowMs,
  );
}

export function deleteGroqKey(
  store: GroqKeyStoreData,
  keyId: string,
  nowMs = Date.now(),
): GroqKeyStoreData {
  const remaining = store.keys.filter((k) => k.keyId !== keyId);
  return normalizeStoreStates(
    {
      ...store,
      activeKeyId: store.activeKeyId === keyId ? null : store.activeKeyId,
      keys: remaining,
    },
    nowMs,
  );
}
