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

export type GroqKeyStatus = 'active' | 'ready' | 'cooldown' | 'invalid' | 'disabled';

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

export interface GroqModelOption {
  id: string;
  label: string;
}

interface GroqPoolResponse {
  keys?: SanitizedGroqKeyInfo[];
  activeKeyId?: string | null;
  model?: string;
  modelOptions?: GroqModelOption[];
  envKeyCount?: number;
  addedCount?: number;
  duplicateCount?: number;
  skipped?: { input: string; reason: string }[];
  ok?: boolean;
  message?: string;
  error?: string;
}

interface AdminGroqKeysPanelProps {
  onStatusNotice?: (message: string) => void;
  onPoolSummaryChange?: (summary: { totalReady: number; activeLabel?: string }) => void;
}

const DEFAULT_MODEL_OPTIONS: GroqModelOption[] = [
  { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile (Recommended)' },
  { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant (Ultra-Fast / High Quota)' },
  { id: 'meta-llama/llama-4-scout-17b-16e-instruct', label: 'Llama 4 Scout 17B' },
  { id: 'qwen/qwen3-32b', label: 'Qwen 3 32B' },
];

function formatCooldownRemaining(cooldownUntilMs?: number): string {
  if (!cooldownUntilMs) return '';
  const diffSec = Math.max(1, Math.ceil((cooldownUntilMs - Date.now()) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const mins = Math.ceil(diffSec / 60);
  return `${mins}m`;
}

export function AdminGroqKeysPanel({
  onStatusNotice,
  onPoolSummaryChange,
}: AdminGroqKeysPanelProps) {
  const { adminToken } = useAuth();

  const [keys, setKeys] = useState<SanitizedGroqKeyInfo[]>([]);
  const [model, setModel] = useState('llama-3.3-70b-versatile');
  const [modelOptions, setModelOptions] = useState<GroqModelOption[]>(DEFAULT_MODEL_OPTIONS);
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

  const syncPoolState = useCallback(
    (data: GroqPoolResponse) => {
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
    },
    [],
  );

  const loadPool = useCallback(
    async (silent = false) => {
      if (!adminToken) return;
      if (!silent) setLoading(true);
      try {
        const resp = await fetch(apiUrl('/api/admin/groq-keys'), {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        const data = (await resp.json().catch(() => ({}))) as GroqPoolResponse;
        if (!resp.ok) {
          throw new Error(data.error || 'Unable to load Groq AI keys.');
        }
        syncPoolState(data);
      } catch (err) {
        if (!silent) {
          setPanelError(err instanceof Error ? err.message : 'Unable to load Groq AI keys.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [adminToken, syncPoolState],
  );

  useEffect(() => {
    void loadPool(false);
  }, [loadPool]);

  const activeKey = useMemo(
    () => keys.find((k) => k.isActive) || keys.find((k) => k.status === 'active') || null,
    [keys],
  );
  const healthyStandbyCount = useMemo(
    () => keys.filter((k) => k.enabled && k.status === 'ready' && !k.isActive).length,
    [keys],
  );
  const adminKeyCount = useMemo(() => keys.filter((k) => k.source === 'admin').length, [keys]);

  const handleAddKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setPanelError(null);
    setPanelSuccess(null);

    if (addMode === 'single' && !singleApiKey.trim()) {
      setPanelError('Please enter a Groq API key (starts with gsk_).');
      return;
    }
    if (addMode === 'batch' && !batchKeysText.trim()) {
      setPanelError('Please paste one or more Groq API keys.');
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        addMode === 'batch'
          ? { keysText: batchKeysText, validateLive: validateLiveOnAdd }
          : {
              label: singleLabel.trim(),
              apiKey: singleApiKey.trim(),
              validateLive: validateLiveOnAdd,
            };

      const resp = await fetch(apiUrl('/api/admin/groq-keys'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await resp.json().catch(() => ({}))) as GroqPoolResponse;
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to add Groq API key.');
      }

      syncPoolState(data);
      setSingleLabel('');
      setSingleApiKey('');
      setBatchKeysText('');

      const added = data.addedCount ?? 0;
      const dupes = data.duplicateCount ?? 0;
      const skippedCount = Array.isArray(data.skipped) ? data.skipped.length : 0;
      const parts: string[] = [];
      if (added > 0) parts.push(`Added ${added} Groq API key${added === 1 ? '' : 's'}`);
      if (dupes > 0) parts.push(`${dupes} duplicate skipped`);
      if (skippedCount > 0) parts.push(`${skippedCount} invalid line${skippedCount === 1 ? '' : 's'} skipped`);

      const msg =
        parts.length > 0
          ? `${parts.join(' · ')}. Automatic background fallback is active.`
          : 'Key pool updated.';
      setPanelSuccess(msg);
      onStatusNotice?.(msg);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to save Groq API key.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSavingModel(true);
    setPanelError(null);
    setPanelSuccess(null);
    try {
      const resp = await fetch(apiUrl('/api/admin/groq-keys/settings'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ model }),
      });
      const data = (await resp.json().catch(() => ({}))) as GroqPoolResponse;
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to save Groq model setting.');
      }
      syncPoolState(data);
      const msg = `Groq AI model updated to ${data.model || model}.`;
      setPanelSuccess(msg);
      onStatusNotice?.(msg);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update Groq model.');
    } finally {
      setSavingModel(false);
    }
  };

  const runKeyAction = async (
    key: SanitizedGroqKeyInfo,
    endpoint: string,
    method: 'POST' | 'DELETE' = 'POST',
    body?: Record<string, unknown>,
    successMsg?: string,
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
      const data = (await resp.json().catch(() => ({}))) as GroqPoolResponse;
      if (data.keys) syncPoolState(data);
      if (!resp.ok) {
        throw new Error(data.error || 'Action failed on Groq key.');
      }
      const msg = data.message || successMsg;
      if (msg) {
        setPanelSuccess(msg);
        onStatusNotice?.(msg);
      }
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update Groq API key.');
    } finally {
      setBusyKeyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Add Groq API Keys & Model Config */}
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleAddKeys}
            className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-5"
          >
            <div className="border-b border-[#E7E5E4] dark:border-[#352C26] pb-4 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                Encrypted Server-Side Key Pool
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                Add Groq AI API Keys
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                Add one or multiple Groq API keys from{' '}
                <span className="font-mono text-[#C2410C] dark:text-[#FB923C]">console.groq.com</span>.
                If the active key hits a rate limit or fails, the server automatically activates the next key and continues background autofill.
              </p>

              <div className="grid grid-cols-2 gap-2 p-1 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setAddMode('single');
                    setPanelError(null);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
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
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    addMode === 'batch'
                      ? 'bg-[#EA580C] text-white'
                      : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                  }`}
                >
                  Add Multiple Keys
                </button>
              </div>
            </div>

            {panelError && (
              <div
                role="alert"
                className="p-3.5 text-xs font-medium text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl break-words [overflow-wrap:anywhere]"
              >
                {panelError}
              </div>
            )}

            {panelSuccess && (
              <div
                role="status"
                className="p-3.5 text-xs font-medium text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span>{panelSuccess}</span>
              </div>
            )}

            {addMode === 'single' ? (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="groq-key-label"
                    className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                  >
                    Key Name / Label (Optional)
                  </label>
                  <input
                    id="groq-key-label"
                    type="text"
                    maxLength={60}
                    value={singleLabel}
                    onChange={(e) => setSingleLabel(e.target.value)}
                    placeholder="e.g. Primary Groq Account or Backup #2"
                    className="w-full min-h-[42px] px-3.5 py-2 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="groq-api-key-input"
                    className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                  >
                    Groq API Key
                  </label>
                  <div className="relative">
                    <input
                      id="groq-api-key-input"
                      type={showSingleKey ? 'text' : 'password'}
                      autoComplete="off"
                      value={singleApiKey}
                      onChange={(e) => setSingleApiKey(e.target.value)}
                      placeholder="gsk_..."
                      className="w-full min-h-[44px] pl-3.5 pr-10 py-2 font-mono text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FDBA74] dark:border-[#4A3325] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                    />
                    <button
                      type="button"
                      aria-label={showSingleKey ? 'Hide Groq API key' : 'Show Groq API key'}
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
                <label
                  htmlFor="groq-batch-keys-input"
                  className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                >
                  Paste Multiple Groq API Keys (1 per line)
                </label>
                <textarea
                  id="groq-batch-keys-input"
                  rows={5}
                  value={batchKeysText}
                  onChange={(e) => setBatchKeysText(e.target.value)}
                  placeholder={
                    'Primary Account | gsk_xxxxxxxxxxxxxxxxxxxx\nBackup Key 2 | gsk_yyyyyyyyyyyyyyyyyyyy\ngsk_zzzzzzzzzzzzzzzzzzzz'
                  }
                  className="w-full px-3.5 py-2.5 font-mono text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FDBA74] dark:border-[#4A3325] rounded-2xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C] leading-relaxed"
                />
                <p className="mt-1.5 text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                  Optional label format: <span className="font-mono">Label | gsk_...</span>. Keys are encrypted on the server and never exposed back in plaintext.
                </p>
              </div>
            )}

            <label className="flex items-center gap-2.5 text-xs text-[#57534E] dark:text-[#B8ACA3] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={validateLiveOnAdd}
                onChange={(e) => setValidateLiveOnAdd(e.target.checked)}
                className="w-4 h-4 accent-[#EA580C] rounded cursor-pointer"
              />
              <span>Verify key(s) live against Groq API on save</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Saving Groq Key(s)...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  {addMode === 'batch' ? 'Add Keys to Fallback Pool' : 'Save Groq API Key'}
                </>
              )}
            </button>
          </form>

          {/* Groq Model Selection Card */}
          <form
            onSubmit={handleSaveModel}
            className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <Cpu className="w-4 h-4" aria-hidden="true" />
              Active Groq AI Agent Model
            </div>
            <div>
              <label
                htmlFor="groq-model-select"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Preferred Model for PDF Autofill
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  id="groq-model-select"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="flex-1 min-h-[42px] px-3.5 py-2 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                >
                  {modelOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={savingModel}
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-xl disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {savingModel ? 'Saving...' : 'Save Model'}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                Used by both single Upload Material autofill and Background Bulk Queue workers.
              </p>
            </div>
          </form>
        </div>

        {/* Right: Active Pool & Fallback Priority Queue */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] dark:border-[#352C26] pb-4">
            <div>
              <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                Failover &amp; Background Rotation Pool
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                {activeKey
                  ? `Active: ${activeKey.label} (${activeKey.maskedKey})`
                  : 'No Active Groq Key Configured'}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => void loadPool(false)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Status
            </button>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
              <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">Stored Keys</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                {keys.length}
              </p>
            </div>
            <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
              <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">Standby Ready</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {healthyStandbyCount}
              </p>
            </div>
            <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
              <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">Auto-Failover</p>
              <p className="mt-0.5 text-sm font-bold text-[#EA580C] dark:text-[#FB923C]">
                {keys.length > 1 ? 'Multi-Key Ready' : keys.length === 1 ? 'Single Key' : 'Off'}
              </p>
            </div>
          </div>

          <div className="p-3.5 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-2xl flex items-start gap-2.5 text-xs text-[#57534E] dark:text-[#B8ACA3]">
            <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              When the active key hits a rate limit (HTTP 429), daily quota cap, or invalid key error, the server immediately activates the next healthy fallback key and persists that switch so background bulk uploads never stall.
            </span>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Loading Groq API key pool...
            </div>
          ) : keys.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3 border border-dashed border-[#E7E5E4] dark:border-[#352C26] rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D]">
              <KeyRound className="w-8 h-8 mx-auto text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                No Groq API keys configured yet
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] max-w-md mx-auto leading-relaxed">
                Add at least 1 Groq API key on the left (and optionally 2–3 backup keys) to enable instant PDF autofill and uninterrupted background bulk processing.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {keys.map((item, idx) => {
                const isBusy = busyKeyId === item.keyId;
                const isAdminKey = item.source === 'admin';
                const cooldownText =
                  item.status === 'cooldown' ? formatCooldownRemaining(item.cooldownUntilMs) : '';

                return (
                  <div
                    key={item.keyId}
                    className={`p-4 rounded-2xl border transition-colors space-y-3 ${
                      item.isActive
                        ? 'bg-[#FFF7ED]/70 dark:bg-[#261F1B] border-[#EA580C] dark:border-[#FB923C]'
                        : 'bg-[#FFFBF7] dark:bg-[#120F0D] border-[#E7E5E4] dark:border-[#352C26]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
                            #{idx + 1}
                          </span>
                          <span className="text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB] truncate">
                            {item.label}
                          </span>
                          <span className="font-mono text-xs text-[#57534E] dark:text-[#B8ACA3]">
                            {item.maskedKey}
                          </span>
                          {item.status === 'active' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold bg-[#EA580C] text-white rounded-md">
                              <Zap className="w-3 h-3" aria-hidden="true" />
                              Active
                            </span>
                          )}
                          {item.status === 'ready' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-md">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              Standby Ready
                            </span>
                          )}
                          {item.status === 'cooldown' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 rounded-md">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              Cooldown {cooldownText ? `(${cooldownText})` : ''}
                            </span>
                          )}
                          {item.status === 'invalid' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 rounded-md">
                              <AlertCircle className="w-3 h-3" aria-hidden="true" />
                              Auth Failed
                            </span>
                          )}
                          {item.status === 'disabled' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-md">
                              Paused
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
                          <span>Source: {isAdminKey ? 'Admin Pool' : 'Env Secret'}</span>
                          <span>Success: {item.successCount}</span>
                          <span>Failures: {item.failureCount}</span>
                          {item.lastUsedAtMs && (
                            <span>Last used: {new Date(item.lastUsedAtMs).toLocaleTimeString()}</span>
                          )}
                        </div>

                        {item.lastError && (
                          <p className="text-[11px] text-amber-900 dark:text-amber-300 break-words [overflow-wrap:anywhere]">
                            Last error: {item.lastError}
                          </p>
                        )}
                      </div>

                      {isAdminKey && (
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {!item.isActive && (
                            <button
                              type="button"
                              disabled={isBusy}
                              aria-label={`Activate ${item.label}`}
                              onClick={() =>
                                void runKeyAction(
                                  item,
                                  `/api/admin/groq-keys/${encodeURIComponent(item.keyId)}/activate`,
                                  'POST',
                                  undefined,
                                  `Activated "${item.label}" as primary Groq key.`,
                                )
                              }
                              className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-lg disabled:opacity-50 cursor-pointer"
                            >
                              <Zap className="w-3 h-3" aria-hidden="true" />
                              Activate
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`Test ${item.label}`}
                            onClick={() =>
                              void runKeyAction(
                                item,
                                `/api/admin/groq-keys/${encodeURIComponent(item.keyId)}/test`,
                                'POST',
                              )
                            }
                            className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-lg disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                            ) : (
                              'Test'
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`${item.enabled ? 'Pause' : 'Enable'} ${item.label}`}
                            onClick={() =>
                              void runKeyAction(
                                item,
                                `/api/admin/groq-keys/${encodeURIComponent(item.keyId)}/toggle`,
                                'POST',
                                undefined,
                                `${item.enabled ? 'Paused' : 'Enabled'} "${item.label}".`,
                              )
                            }
                            className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#57534E] dark:text-[#B8ACA3] bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] rounded-lg disabled:opacity-50 cursor-pointer"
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

                          {adminKeyCount > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy || idx === 0}
                                aria-label={`Move ${item.label} up`}
                                onClick={() =>
                                  void runKeyAction(
                                    item,
                                    `/api/admin/groq-keys/${encodeURIComponent(item.keyId)}/move`,
                                    'POST',
                                    { direction: 'up' },
                                  )
                                }
                                className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-[#57534E] dark:text-[#B8ACA3] bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={isBusy || idx >= adminKeyCount - 1}
                                aria-label={`Move ${item.label} down`}
                                onClick={() =>
                                  void runKeyAction(
                                    item,
                                    `/api/admin/groq-keys/${encodeURIComponent(item.keyId)}/move`,
                                    'POST',
                                    { direction: 'down' },
                                  )
                                }
                                className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-[#57534E] dark:text-[#B8ACA3] bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`Delete ${item.label}`}
                            onClick={() =>
                              void runKeyAction(
                                item,
                                `/api/admin/groq-keys/${encodeURIComponent(item.keyId)}`,
                                'DELETE',
                                undefined,
                                `Removed "${item.label}" from Groq key pool.`,
                              )
                            }
                            className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
