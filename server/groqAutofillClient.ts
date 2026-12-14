import {
  classifyGroqFailure,
  DEFAULT_GROQ_MODEL,
  FALLBACK_GROQ_MODEL,
  type GroqKeyStoreData,
  isValidGroqModelId,
  recordGroqKeyFailureAndRotate,
  recordGroqKeySuccess,
  selectCandidateGroqKeys,
} from './groqKeyPoolCore.ts';
import {
  type AutofillMaterialMetadata,
  extractJsonObjectFromText,
  normalizeAutofillResponse,
} from './materialAutofillCore.ts';

export const GROQ_CHAT_COMPLETIONS_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';

export class GroqApiError extends Error {
  readonly httpStatus?: number;
  readonly retryAfterHeader?: string | null;
  readonly isModelError: boolean;

  constructor(
    message: string,
    options?: {
      httpStatus?: number;
      retryAfterHeader?: string | null;
      isModelError?: boolean;
    },
  ) {
    super(message);
    this.name = 'GroqApiError';
    this.httpStatus = options?.httpStatus;
    this.retryAfterHeader = options?.retryAfterHeader ?? null;
    this.isModelError = Boolean(options?.isModelError);
  }
}

interface GroqChatResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
  error?: { message?: string; type?: string; code?: string };
}

export async function callGroqChatJson(params: {
  apiKey: string;
  model: string;
  prompt: string;
  filename: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<AutofillMaterialMetadata> {
  const fetchFn = params.fetchImpl ?? fetch;
  const model = isValidGroqModelId(params.model) ? params.model.trim() : DEFAULT_GROQ_MODEL;

  let response: globalThis.Response;
  try {
    response = await fetchFn(GROQ_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(params.timeoutMs ?? 45_000),
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 1800,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are the JEESTUDIO Academic Catalog Editor AI. Reply ONLY with a valid JSON object matching the requested schema.',
          },
          {
            role: 'user',
            content: `${params.prompt}\n\nReturn ONLY a raw JSON object with keys: title, tag, category, subject, description, highlights, chapterRows, seoTitle, seoDescription.`,
          },
        ],
      }),
    });
  } catch (err) {
    throw new GroqApiError(
      err instanceof Error ? err.message : 'Network error connecting to Groq API.',
      { httpStatus: undefined },
    );
  }

  const rawText = await response.text().catch(() => '');
  let parsedBody: GroqChatResponse | null = null;
  try {
    parsedBody = rawText ? (JSON.parse(rawText) as GroqChatResponse) : null;
  } catch {
    parsedBody = null;
  }

  if (!response.ok) {
    const errMessage =
      parsedBody?.error?.message ||
      rawText.slice(0, 240) ||
      `Groq API returned HTTP ${response.status}.`;
    const errCode = (parsedBody?.error?.code || '').toLowerCase();
    const lowerMsg = errMessage.toLowerCase();
    const isModelError =
      response.status === 404 ||
      errCode.includes('model') ||
      lowerMsg.includes('model_not_found') ||
      lowerMsg.includes('decommissioned') ||
      lowerMsg.includes('does not exist');

    throw new GroqApiError(errMessage, {
      httpStatus: response.status,
      retryAfterHeader: response.headers.get('retry-after'),
      isModelError,
    });
  }

  const content = parsedBody?.choices?.[0]?.message?.content;
  if (!content || !content.trim()) {
    throw new GroqApiError('Groq returned an empty response.', { httpStatus: 502 });
  }

  const extractedJson = extractJsonObjectFromText(content);
  return normalizeAutofillResponse(extractedJson, params.filename);
}

export async function testGroqApiKeyLive(
  apiKey: string,
  fetchImpl?: typeof fetch,
): Promise<{
  ok: boolean;
  modelCount?: number;
  httpStatus?: number;
  retryAfterHeader?: string | null;
  errorMessage?: string;
}> {
  const fetchFn = fetchImpl ?? fetch;
  try {
    const resp = await fetchFn(GROQ_MODELS_URL, {
      method: 'GET',
      signal: AbortSignal.timeout(15_000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (!resp.ok) {
      const bodyText = await resp.text().catch(() => '');
      let errMsg = `HTTP ${resp.status}`;
      try {
        const json = JSON.parse(bodyText) as { error?: { message?: string } };
        if (json?.error?.message) errMsg = json.error.message;
      } catch {
        if (bodyText.trim()) errMsg = bodyText.trim().slice(0, 180);
      }
      return {
        ok: false,
        httpStatus: resp.status,
        retryAfterHeader: resp.headers.get('retry-after'),
        errorMessage: errMsg,
      };
    }

    const data = (await resp.json().catch(() => ({}))) as { data?: unknown[] };
    return {
      ok: true,
      modelCount: Array.isArray(data.data) ? data.data.length : 0,
    };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : 'Unable to reach Groq API.',
    };
  }
}

export type GroqPoolExecutionResult =
  | {
      ok: true;
      metadata: AutofillMaterialMetadata;
      keyId: string;
      keyLabel: string;
      maskedKey: string;
      modelUsed: string;
      fallbackUsed: boolean;
      previousErrors: string[];
    }
  | {
      ok: false;
      reason: 'no_keys' | 'all_failed';
      error: string;
      errors: string[];
    };

export async function runGroqAutofillWithFallback(params: {
  getStore: () => GroqKeyStoreData;
  saveStore: (store: GroqKeyStoreData) => void;
  secret: string;
  envKeys: string[];
  prompt: string;
  filename: string;
  preferredModel?: string;
  fetchImpl?: typeof fetch;
  nowMs?: () => number;
}): Promise<GroqPoolExecutionResult> {
  const nowFn = params.nowMs ?? (() => Date.now());
  let currentStore = params.getStore();
  const candidates = selectCandidateGroqKeys(
    currentStore,
    params.secret,
    params.envKeys,
    nowFn(),
  );

  if (candidates.length === 0) {
    return {
      ok: false,
      reason: 'no_keys',
      error:
        'Groq AI auto-fill is not configured yet. Add one or more Groq API keys in Admin Panel → Groq AI Keys (automatic fallback supported).',
      errors: [],
    };
  }

  const configuredModel =
    params.preferredModel && isValidGroqModelId(params.preferredModel)
      ? params.preferredModel.trim()
      : currentStore.model || DEFAULT_GROQ_MODEL;

  const previousErrors: string[] = [];

  for (let idx = 0; idx < candidates.length; idx++) {
    const candidate = candidates[idx];
    let modelToUse = configuredModel;

    for (let modelAttempt = 0; modelAttempt < 2; modelAttempt++) {
      try {
        const metadata = await callGroqChatJson({
          apiKey: candidate.apiKey,
          model: modelToUse,
          prompt: params.prompt,
          filename: params.filename,
          fetchImpl: params.fetchImpl,
        });

        if (candidate.source === 'admin') {
          currentStore = recordGroqKeySuccess(params.getStore(), candidate.keyId, nowFn());
          params.saveStore(currentStore);
        }

        return {
          ok: true,
          metadata,
          keyId: candidate.keyId,
          keyLabel: candidate.label,
          maskedKey: candidate.maskedKey,
          modelUsed: modelToUse,
          fallbackUsed: idx > 0,
          previousErrors,
        };
      } catch (err) {
        const groqErr =
          err instanceof GroqApiError
            ? err
            : new GroqApiError(err instanceof Error ? err.message : 'Groq AI request failed.');

        // If configured model was retired/unavailable on Groq, retry once with the fast fallback model on the same key
        if (groqErr.isModelError && modelAttempt === 0 && modelToUse !== FALLBACK_GROQ_MODEL) {
          modelToUse = FALLBACK_GROQ_MODEL;
          continue;
        }

        const classified = classifyGroqFailure({
          httpStatus: groqErr.httpStatus,
          errorMessage: groqErr.message,
          retryAfterHeader: groqErr.retryAfterHeader,
        });

        previousErrors.push(`${candidate.label} (${candidate.maskedKey}): ${classified.summary}`);

        if (candidate.source === 'admin' && classified.shouldRotateKey) {
          const rotated = recordGroqKeyFailureAndRotate(
            params.getStore(),
            candidate.keyId,
            classified,
            nowFn(),
          );
          currentStore = rotated.store;
          params.saveStore(currentStore);
        }

        // Move to next fallback key if key failed or JSON parse failed on this key
        break;
      }
    }
  }

  return {
    ok: false,
    reason: 'all_failed',
    error: `Groq AI auto-fill failed across all ${candidates.length} configured key(s): ${previousErrors.join(' | ')}`,
    errors: previousErrors,
  };
}
