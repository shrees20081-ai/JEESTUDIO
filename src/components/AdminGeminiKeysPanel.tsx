import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiUrl } from '../utils/apiUrl';

export type GeminiKeyStatus = 'active' | 'ready' | 'cooldown' | 'invalid' | 'disabled';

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

export interface GeminiModelOption {
  id: string;
  label: string;
}

interface GeminiPoolResponse {
  keys?: SanitizedGeminiKeyInfo[];
  activeKeyId?: string | null;
  model?: string;
  modelOptions?: GeminiModelOption[];
  envKeyCount?: number;
  addedCount?: number;
  duplicateCount?: number;
  skipped?: { input: string; reason: string }[];
  ok?: boolean;
  message?: string;
  error?: string;
}

interface AdminGeminiKeysPanelProps {
  onStatusNotice?: (message: string) => void;
  onPoolSummaryChange?: (summary: { totalReady: number; activeLabel?: string }) => void;
}

const DEFAULT_MODEL_OPTIONS: GeminiModelOption[] = [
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
];

function formatCooldownRemaining(cooldownUntilMs?: number): string {
  if (!cooldownUntilMs) return '';
  const diffSec = Math.max(1, Math.ceil((cooldownUntilMs - Date.now()) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const mins = Math.ceil(diffSec / 60);
  return `${mins}m`;
}

export function AdminGeminiKeysPanel({
  onStatusNotice,
  onPoolSummaryChange,
}: AdminGeminiKeysPanelProps) {
  const { adminToken } = useAuth();

  const [keys, setKeys] = useState<SanitizedGeminiKeyInfo[]>([]);
  const [model, setModel] = useState('gemini-3.5-flash-lite');
  const [modelOptions, setModelOptions] = useState<GeminiModelOption[]>(DEFAULT_MODEL_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [busyKeyId, setBusyKeyId] = useState<string | null>(null);
  const [savingModel, setSavingModel] = useState(false);

  const [addMode, setAddMode] = useState<'single' | 'batch'>('single');
  const [singleLabel, setSingleLabel] = useState('');
  const [singleApiKey, setSingleApiKey] = useState('');
  const [showSingleKey, setShowSingleKey] = useState(false);
  const [batchKeysText, setBatchKeysText] = useState('');
  const [validateLiveOnAdd, setValidateLiveOnAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelSuccess, setPanelSuccess] = useState<string | null>(null);

  const onPoolSummaryChangeRef = React.useRef(onPoolSummaryChange);
  onPoolSummaryChangeRef.current = onPoolSummaryChange;

  const syncPoolState = useCallback((data: GeminiPoolResponse) => {
    const nextKeys = Array.isArray(data.keys) ? data.keys : [];
    setKeys(nextKeys);
    if (data.model) setModel(data.model);
    if (Array.isArray(data.modelOptions) && data.modelOptions.length > 0) {
      setModelOptions(data.modelOptions);
    }
    const activeKey = nextKeys.find((k) => k.isActive) || nextKeys.find((k) => k.status === 'active');
    const totalReady = nextKeys.filter(
      (k) => k.enabled && (k.status === 'active' || k.status === 'ready'),
    ).length;
    onPoolSummaryChangeRef.current?.({
      totalReady,
      activeLabel: activeKey ? `${activeKey.label} (${activeKey.maskedKey})` : undefined,
    });
  }, []);

  const fetchPool = useCallback(
    async (silent = false) => {
      if (!adminToken) return;
      if (!silent) setLoading(true);
      try {
        const resp = await fetch(apiUrl('/api/admin/gemini-keys'), {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        const data = (await resp.json().catch(() => ({}))) as GeminiPoolResponse;
        if (!resp.ok) {
          throw new Error(data.error || 'Unable to load Gemini AI keys.');
        }
        syncPoolState(data);
      } catch (err) {
        if (!silent) {
          setPanelError(err instanceof Error ? err.message : 'Unable to load Gemini AI keys.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [adminToken, syncPoolState],
  );

  useEffect(() => {
    void fetchPool(false);
  }, [fetchPool]);

  const activeKeyInfo = useMemo(
    () => keys.find((k) => k.isActive) || keys.find((k) => k.status === 'active') || null,
    [keys],
  );

  const readyCount = useMemo(
    () => keys.filter((k) => k.enabled && (k.status === 'active' || k.status === 'ready')).length,
    [keys],
  );

  const handleAddKeysSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setPanelError(null);
    setPanelSuccess(null);

    if (addMode === 'single' && !singleApiKey.trim()) {
      setPanelError('Please enter a Gemini API key (starts with AIza).');
      return;
    }
    if (addMode === 'batch' && !batchKeysText.trim()) {
      setPanelError('Please paste one or more Gemini API keys (comma or line separated).');
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        addMode === 'batch'
          ? { keysText: batchKeysText, validateLive: validateLiveOnAdd }
          : {
              apiKey: singleApiKey.trim(),
              label: singleLabel.trim(),
              validateLive: validateLiveOnAdd,
            };

      const resp = await fetch(apiUrl('/api/admin/gemini-keys'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await resp.json().catch(() => ({}))) as GeminiPoolResponse;
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to add Gemini API key.');
      }

      syncPoolState(data);
      setSingleLabel('');
      setSingleApiKey('');
      setBatchKeysText('');

      const added = data.addedCount || 0;
      const dupes = data.duplicateCount || 0;
      const skipped = Array.isArray(data.skipped) ? data.skipped.length : 0;

      const parts: string[] = [];
      if (added > 0) parts.push(`Added ${added} Gemini API key${added === 1 ? '' : 's'}`);
      if (dupes > 0) parts.push(`${dupes} duplicate skipped`);
      if (skipped > 0) parts.push(`${skipped} invalid line${skipped === 1 ? '' : 's'} skipped`);

      const msg =
        parts.length > 0
          ? `${parts.join(' · ')}. Automatic background failover on 429 rate limits is active.`
          : 'Gemini key pool updated.';
      setPanelSuccess(msg);
      onStatusNotice?.(msg);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to save Gemini API key.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleModelChange = async (nextModel: string) => {
    if (!adminToken || !nextModel) return;
    setModel(nextModel);
    setSavingModel(true);
    setPanelError(null);
    setPanelSuccess(null);
    try {
      const resp = await fetch(apiUrl('/api/admin/gemini-keys/settings'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ model: nextModel }),
      });
      const data = (await resp.json().catch(() => ({}))) as GeminiPoolResponse;
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to save Gemini model setting.');
      }
      syncPoolState(data);
      const msg = `Gemini AI model updated to ${data.model || nextModel}.`;
      setPanelSuccess(msg);
      onStatusNotice?.(msg);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update Gemini model.');
    } finally {
      setSavingModel(false);
    }
  };

  const handleKeyAction = async (
    key: SanitizedGeminiKeyInfo,
    endpoint: string,
    method: 'POST' | 'DELETE',
    successMessage: string,
    body?: Record<string, unknown>,
  ) => {
    if (!adminToken) return;
    setBusyKeyId(key.keyId);
    setPanelError(null);
    setPanelSuccess(null);
    try {
      const resp = await fetch(apiUrl(endpoint), {
        method,
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          Authorization: `Bearer ${adminToken}`,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const data = (await resp.json().catch(() => ({}))) as GeminiPoolResponse;
      syncPoolState(data);
      if (!resp.ok) {
        throw new Error(data.error || 'Action failed on Gemini key.');
      }
      const msg = data.message || successMessage;
      setPanelSuccess(msg);
      onStatusNotice?.(msg);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update Gemini API key.');
    } finally {
      setBusyKeyId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Add Gemini API Keys & Model Config */}
      <div className="lg:col-span-5 space-y-5">
        <form
          onSubmit={handleAddKeysSubmit}
          className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="border-b border-[#E7E5E4] dark:border-[#352C26] pb-3.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              Encrypted Multi-Key Pool
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Add Gemini AI API Keys
            </h2>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
              Add one or multiple Gemini API keys from{' '}
              <span className="font-mono text-[#C2410C] dark:text-[#FB923C]">aistudio.google.com</span>.
              When the primary key hits a 429 rate limit or quota cap, the next standby key activates automatically in the background.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setAddMode('single');
                setPanelError(null);
              }}
              className={`min-h-[36px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                addMode === 'single'
                  ? 'bg-[#EA580C] text-white'
                  : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
              }`}
            >
              Single Key
            </button>
            <button
              type="button"
              onClick={() => {
                setAddMode('batch');
                setPanelError(null);
              }}
              className={`min-h-[36px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                addMode === 'batch'
                  ? 'bg-[#EA580C] text-white'
                  : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
              }`}
            >
              Paste Multiple Keys
            </button>
          </div>

          {panelError && (
            <div
              role="alert"
              className="p-3 text-xs font-medium text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl break-words [overflow-wrap:anywhere]"
            >
              {panelError}
            </div>
          )}

          {panelSuccess && (
            <div className="p-3 text-xs font-medium text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl break-words [overflow-wrap:anywhere]">
              {panelSuccess}
            </div>
          )}

          {addMode === 'single' ? (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="gemini-key-label"
                  className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                >
                  Key Name / Label (Optional)
                </label>
                <input
                  id="gemini-key-label"
                  type="text"
                  maxLength={60}
                  value={singleLabel}
                  onChange={(e) => setSingleLabel(e.target.value)}
                  placeholder="e.g. Primary Gemini Key or Backup #2"
                  className="w-full min-h-[42px] px-3.5 py-2 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label
                  htmlFor="gemini-api-key-input"
                  className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                >
                  Gemini API Key
                </label>
                <div className="relative">
                  <input
                    id="gemini-api-key-input"
                    type={showSingleKey ? 'text' : 'password'}
                    value={singleApiKey}
                    onChange={(e) => setSingleApiKey(e.target.value)}
                    placeholder="AIza..."
                    autoComplete="off"
                    className="w-full min-h-[42px] pl-3.5 pr-10 py-2 font-mono text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                  />
                  <button
                    type="button"
                    aria-label={showSingleKey ? 'Hide Gemini API key' : 'Show Gemini API key'}
                    onClick={() => setShowSingleKey((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] flex items-center justify-center text-[#57534E] dark:text-[#B8ACA3] cursor-pointer"
                  >
                    {showSingleKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="gemini-batch-keys-input"
                  className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]"
                >
                  Paste Multiple Gemini API Keys
                </label>
                <span className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                  Comma or line separated
                </span>
              </div>
              <textarea
                id="gemini-batch-keys-input"
                rows={5}
                value={batchKeysText}
                onChange={(e) => setBatchKeysText(e.target.value)}
                placeholder={
                  'AIzaSy...\nPrimary | AIzaSy...\nAIzaSy..., AIzaSy...'
                }
                className="w-full px-3.5 py-2.5 font-mono text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
              />
              <p className="mt-1 text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                Supports comma-separated lists, one key per line, or <span className="font-mono">Label | AIza...</span>. Stored AES-256 encrypted on server.
              </p>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#B8ACA3] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={validateLiveOnAdd}
              onChange={(e) => setValidateLiveOnAdd(e.target.checked)}
              className="rounded border-[#FDBA74] text-[#EA580C] focus:ring-[#EA580C]"
            />
            <span>Verify key(s) live against Gemini API on save</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold tracking-wide text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-xs disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Saving Gemini Key(s)...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" aria-hidden="true" />
                {addMode === 'batch' ? 'Add Keys to Fallback Pool' : 'Save Gemini API Key'}
              </>
            )}
          </button>
        </form>

        {/* Gemini Model Selection Card */}
        <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              <Cpu className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
              Active Gemini AI Agent Model
            </div>
            {savingModel && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA580C]" />}
          </div>
          <div>
            <label htmlFor="gemini-model-select" className="sr-only">
              Select Gemini model
            </label>
            <select
              id="gemini-model-select"
              value={model}
              disabled={savingModel}
              onChange={(e) => void handleModelChange(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-medium bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
            >
              {modelOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
            Uses native PDF <span className="font-mono">inlineData</span> (automatically slicing PDFs over 20 pages to first 20 pages) and strict JSON <span className="font-mono">responseSchema</span> across your fallback key queue.
          </p>
        </div>
      </div>

      {/* Right: Key Priority Queue & Live Failover Controls */}
      <div className="lg:col-span-7 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] dark:border-[#352C26] pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              {activeKeyInfo
                ? `Active Key: ${activeKeyInfo.label} (${activeKeyInfo.maskedKey})`
                : 'No Active Gemini Key Configured'}
            </div>
            <h3 className="mt-1 font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Automatic Fallback Queue ({readyCount} ready / {keys.length} total)
            </h3>
            <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3] mt-0.5">
              Comma-separated <span className="font-mono">VITE_GEMINI_API_KEY</span> / <span className="font-mono">GEMINI_API_KEY</span> environment secrets are also included automatically as server-side fallbacks.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchPool(false)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Pool
          </button>
        </div>

        {/* Failover Explanation Strip */}
        <div className="p-3.5 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
          <div>
            <p className="font-bold text-[#1C1917] dark:text-[#F5F0EB]">1. Native PDF Inline</p>
            <p className="text-[#57534E] dark:text-[#B8ACA3] mt-0.5">
              Slices &gt;20p PDFs via pdf-lib and sends cover + TOC directly to Gemini.
            </p>
          </div>
          <div>
            <p className="font-bold text-[#1C1917] dark:text-[#F5F0EB]">2. Instant 429 Failover</p>
            <p className="text-[#57534E] dark:text-[#B8ACA3] mt-0.5">
              Rate-limited keys cool down while the next standby key takes over immediately.
            </p>
          </div>
          <div>
            <p className="font-bold text-[#1C1917] dark:text-[#F5F0EB]">3. Background Workers</p>
            <p className="text-[#57534E] dark:text-[#B8ACA3] mt-0.5">
              Bulk PDF Links &amp; ZIP jobs keep rotating seamlessly across all active keys.
            </p>
          </div>
        </div>

        {loading && keys.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#57534E] dark:text-[#B8ACA3]">
            Loading Gemini API key pool...
          </div>
        ) : keys.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2 border border-dashed border-[#E7E5E4] dark:border-[#352C26] rounded-2xl">
            <KeyRound className="w-7 h-7 mx-auto text-[#EA580C]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
              No Gemini API keys configured yet
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] max-w-md mx-auto">
              Add at least 1 Gemini API key on the left (and optionally 2–3 backup keys) to power native PDF auto-fill, Re-fill with AI, and bulk background processing.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {keys.map((item, idx) => {
              const isBusy = busyKeyId === item.keyId;
              const isEnv = item.source === 'env';

              return (
                <li
                  key={item.keyId}
                  className={`p-3.5 rounded-2xl border transition-colors ${
                    item.isActive
                      ? 'bg-[#FFF7ED] dark:bg-[#261F1B] border-[#FDBA74] dark:border-[#6B3E21]'
                      : 'bg-[#FFFBF7] dark:bg-[#120F0D] border-[#E7E5E4] dark:border-[#352C26]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#57534E] dark:text-[#B8ACA3]">
                          #{idx + 1}
                        </span>
                        <span className="text-xs font-bold text-[#1C1917] dark:text-[#F5F0EB] truncate">
                          {item.label}
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-md text-[#57534E] dark:text-[#B8ACA3]">
                          {item.maskedKey}
                        </span>

                        {item.status === 'active' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Active Primary
                          </span>
                        )}
                        {item.status === 'ready' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C2410C] dark:text-[#FB923C]">
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            Standby Ready
                          </span>
                        )}
                        {item.status === 'cooldown' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            Cooldown ({formatCooldownRemaining(item.cooldownUntilMs)})
                          </span>
                        )}
                        {item.status === 'invalid' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 dark:text-red-400">
                            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            Rejected / Check Key
                          </span>
                        )}
                        {item.status === 'disabled' && (
                          <span className="text-[11px] font-semibold text-[#78716C] dark:text-[#A8A29E]">
                            Paused
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#57534E] dark:text-[#B8ACA3] font-mono tabular-nums">
                        <span>{isEnv ? 'Server Environment Secret' : 'Encrypted Admin Store'}</span>
                        {!isEnv && (
                          <>
                            <span>Success: {item.successCount}</span>
                            <span>Failovers: {item.failureCount}</span>
                          </>
                        )}
                      </div>

                      {item.lastError && (
                        <p className="text-[11px] text-amber-800 dark:text-amber-300 break-words [overflow-wrap:anywhere]">
                          Last failover note: {item.lastError}
                        </p>
                      )}
                    </div>

                    {!isEnv && (
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {!item.isActive && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleKeyAction(
                                item,
                                `/api/admin/gemini-keys/${encodeURIComponent(item.keyId)}/activate`,
                                'POST',
                                `Activated "${item.label}" as primary Gemini key.`,
                              )
                            }
                            className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 text-[11px] font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-lg disabled:opacity-50 cursor-pointer"
                          >
                            <Zap className="w-3 h-3" aria-hidden="true" />
                            Activate
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleKeyAction(
                              item,
                              `/api/admin/gemini-keys/${encodeURIComponent(item.keyId)}/test`,
                              'POST',
                              `Verified "${item.label}" live with Gemini API.`,
                            )
                          }
                          className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 text-[11px] font-semibold text-[#C2410C] dark:text-[#FB923C] bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] rounded-lg disabled:opacity-50 cursor-pointer"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                          ) : (
                            <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                          )}
                          Test
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleKeyAction(
                              item,
                              `/api/admin/gemini-keys/${encodeURIComponent(item.keyId)}/toggle`,
                              'POST',
                              item.enabled ? `Paused "${item.label}".` : `Resumed "${item.label}".`,
                            )
                          }
                          title={item.enabled ? 'Pause key' : 'Enable key'}
                          className="inline-flex items-center gap-1 min-h-[32px] px-2 py-1 text-[11px] font-semibold text-[#57534E] dark:text-[#B8ACA3] bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg disabled:opacity-50 cursor-pointer"
                        >
                          {item.enabled ? (
                            <>
                              <Pause className="w-3 h-3" aria-hidden="true" />
                              Pause
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3" aria-hidden="true" />
                              Enable
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy || idx === 0}
                          aria-label={`Move ${item.label} higher in priority`}
                          onClick={() =>
                            void handleKeyAction(
                              item,
                              `/api/admin/gemini-keys/${encodeURIComponent(item.keyId)}/move`,
                              'POST',
                              `Moved "${item.label}" up in failover priority.`,
                              { direction: 'up' },
                            )
                          }
                          className="min-w-[30px] min-h-[32px] inline-flex items-center justify-center bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg text-[#57534E] dark:text-[#B8ACA3] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy || idx === keys.filter((k) => k.source === 'admin').length - 1}
                          aria-label={`Move ${item.label} lower in priority`}
                          onClick={() =>
                            void handleKeyAction(
                              item,
                              `/api/admin/gemini-keys/${encodeURIComponent(item.keyId)}/move`,
                              'POST',
                              `Moved "${item.label}" down in failover priority.`,
                              { direction: 'down' },
                            )
                          }
                          className="min-w-[30px] min-h-[32px] inline-flex items-center justify-center bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg text-[#57534E] dark:text-[#B8ACA3] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Delete ${item.label}`}
                          onClick={() =>
                            void handleKeyAction(
                              item,
                              `/api/admin/gemini-keys/${encodeURIComponent(item.keyId)}`,
                              'DELETE',
                              `Removed "${item.label}" from Gemini key pool.`,
                            )
                          }
                          className="min-w-[30px] min-h-[32px] inline-flex items-center justify-center text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
