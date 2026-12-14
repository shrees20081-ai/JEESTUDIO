import { useMemo, useState } from 'react';
import { AlertTriangle, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

type GeometryMode = 'conducting-shell' | 'solid-sphere' | 'point-charge' | 'electric-dipole';

interface GeometryConfig {
  id: GeometryMode;
  label: string;
  title: string;
  formulaE: string;
  formulaV: string;
  minRatio: number;
  maxRatio: number;
  evalNormalized: (rRatio: number) => {
    eNorm: number;
    vNorm: number;
    regionLabel: string;
    trapWarning: string;
  };
}

const GEOMETRY_CONFIGS: GeometryConfig[] = [
  {
    id: 'conducting-shell',
    label: 'Conducting Shell',
    title: 'Uniformly Charged Conducting Spherical Shell (Radius R, Charge +Q)',
    formulaE: 'E = 0 (r < R) | E = kQ / r² (r ≥ R)',
    formulaV: 'V = kQ / R (r ≤ R) | V = kQ / r (r > R)',
    minRatio: 0.2,
    maxRatio: 3.0,
    evalNormalized: (r) => {
      if (r < 0.98) {
        return {
          eNorm: 0,
          vNorm: 1,
          regionLabel: 'Inside Cavity (r < R)',
          trapWarning:
            'NTA Trap Check: Electric field E = 0 everywhere inside, yet potential V remains constant at kQ/R (NOT zero!).',
        };
      }
      if (r <= 1.03) {
        return {
          eNorm: 1,
          vNorm: 1,
          regionLabel: 'Shell Surface (r = R)',
          trapWarning:
            'Boundary Jump: Electric field jumps sharply from 0 to kQ/R² at r = R, while potential stays continuous at kQ/R.',
        };
      }
      return {
        eNorm: 1 / (r * r),
        vNorm: 1 / r,
        regionLabel: 'Exterior Region (r > R)',
        trapWarning:
          'Outside r > R, a uniformly charged shell acts identically to a point charge +Q concentrated at its center.',
      };
    },
  },
  {
    id: 'solid-sphere',
    label: 'Solid Non-Conducting Sphere',
    title: 'Uniformly Charged Insulating Solid Sphere (Radius R, Volume Density ρ)',
    formulaE: 'E = kQr / R³ (r < R) | E = kQ / r² (r ≥ R)',
    formulaV: 'V = (kQ / 2R³)(3R² − r²) (r < R) | V = kQ / r (r ≥ R)',
    minRatio: 0.1,
    maxRatio: 3.0,
    evalNormalized: (r) => {
      if (r < 0.98) {
        return {
          eNorm: r,
          vNorm: 0.5 * (3 - r * r),
          regionLabel: 'Inside Dielectric Bulk (r < R)',
          trapWarning:
            'High-Yield Fact: Field grows linearly E ∝ r inside, and V_center = 1.5 × V_surface = 3kQ/(2R) at r = 0.',
        };
      }
      if (r <= 1.03) {
        return {
          eNorm: 1,
          vNorm: 1,
          regionLabel: 'Sphere Surface (r = R)',
          trapWarning:
            'Maximum E occurs right on the outer surface (E_max = kQ/R² = ρR/3ε₀) without any discontinuity.',
        };
      }
      return {
        eNorm: 1 / (r * r),
        vNorm: 1 / r,
        regionLabel: 'Exterior Region (r > R)',
        trapWarning:
          'Beyond r > R, potential drops as 1/r while field decays faster as 1/r².',
      };
    },
  },
  {
    id: 'point-charge',
    label: 'Point Charge',
    title: 'Isolated Point Charge +q (Reference Scale r₀ = R)',
    formulaE: 'E = kq / r² (radially outward)',
    formulaV: 'V = kq / r (scalar algebraic sum)',
    minRatio: 0.45,
    maxRatio: 3.0,
    evalNormalized: (r) => ({
      eNorm: Math.min(2.2, 1 / (r * r)),
      vNorm: Math.min(2.2, 1 / r),
      regionLabel: r < 1 ? 'Near-Field Zone (r < R)' : 'Far-Field Zone (r ≥ R)',
      trapWarning:
        'Because |E| scales as 1/r² and V scales as 1/r, the E(r) curve always drops steeper than the V(r) curve for r > 1.',
    }),
  },
  {
    id: 'electric-dipole',
    label: 'Electric Dipole (Axial)',
    title: 'Short Electric Dipole Along Axis (Moment p = q · 2a, r ≫ a)',
    formulaE: 'E_axial = 2kp / r³ | E_eq = kp / r³',
    formulaV: 'V_axial = kp / r² | V_eq = 0',
    minRatio: 0.7,
    maxRatio: 3.0,
    evalNormalized: (r) => ({
      eNorm: Math.min(2.2, 1 / (r * r * r)),
      vNorm: Math.min(2.2, 1 / (r * r)),
      regionLabel: 'Axial Far-Field (r ≫ a)',
      trapWarning:
        'Dipole Decay Rule: Dipole field drops as 1/r³ and potential as 1/r². On the equatorial bisecting plane, V = 0 everywhere while E ≠ 0.',
    }),
  },
];

export function ElectrostaticsExplorer() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [mode, setMode] = useState<GeometryMode>('conducting-shell');
  const [rRatio, setRRatio] = useState<number>(0.65);

  const activeConfig = useMemo(
    () => GEOMETRY_CONFIGS.find((cfg) => cfg.id === mode) || GEOMETRY_CONFIGS[0],
    [mode],
  );

  const handleModeSwitch = (nextMode: GeometryMode) => {
    const cfg = GEOMETRY_CONFIGS.find((c) => c.id === nextMode) || GEOMETRY_CONFIGS[0];
    setMode(nextMode);
    setRRatio((prev) => Math.max(cfg.minRatio, Math.min(cfg.maxRatio, prev)));
  };

  const liveReadout = useMemo(
    () => activeConfig.evalNormalized(rRatio),
    [activeConfig, rRatio],
  );

  // Build SVG polylines across domain x in [0.1, 3.0]
  const chartPaths = useMemo(() => {
    const width = 560;
    const height = 220;
    const padLeft = 42;
    const padRight = 18;
    const padTop = 20;
    const padBottom = 32;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const maxY = 2.0;

    const mapX = (r: number) => padLeft + ((r - 0) / 3.0) * plotW;
    const mapY = (val: number) =>
      padTop + plotH - (Math.min(maxY, Math.max(0, val)) / maxY) * plotH;

    const ePoints: string[] = [];
    const vPoints: string[] = [];
    const samples = 90;

    for (let i = 0; i <= samples; i++) {
      const r = Math.max(activeConfig.minRatio, (i / samples) * 3.0);
      if (r < activeConfig.minRatio && i > 0) continue;
      const { eNorm, vNorm } = activeConfig.evalNormalized(r);
      ePoints.push(`${mapX(r).toFixed(1)},${mapY(eNorm).toFixed(1)}`);
      vPoints.push(`${mapX(r).toFixed(1)},${mapY(vNorm).toFixed(1)}`);
    }

    return {
      width,
      height,
      padLeft,
      padTop,
      plotW,
      plotH,
      ePolyline: ePoints.join(' '),
      vPolyline: vPoints.join(' '),
      markerX: mapX(rRatio),
      markerEY: mapY(liveReadout.eNorm),
      markerVY: mapY(liveReadout.vNorm),
      boundaryX: mapX(1.0),
      baselineY: mapY(0),
    };
  }, [activeConfig, liveReadout.eNorm, liveReadout.vNorm, rRatio]);

  return (
    <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 lg:p-8 shadow-xs space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#FED7AA] dark:border-[#352C26] pb-5">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
            Interactive E(r) &amp; V(r) Concept Explorer
          </p>
          <h3 className="font-display text-xl lg:text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB] mt-1">
            {activeConfig.title}
          </h3>
        </div>

        <div
          role="tablist"
          aria-label="Select Electrostatics charge geometry"
          className="flex flex-wrap items-center gap-1.5 p-1 bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl w-fit"
        >
          {GEOMETRY_CONFIGS.map((cfg) => {
            const active = cfg.id === mode;
            return (
              <button
                key={cfg.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleModeSwitch(cfg.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-zone sandbox layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Zone: Live Dual Curve E(r) & V(r) SVG Stage */}
        <div className="lg:col-span-7 bg-[#FFFBF7] dark:bg-[#161210] border border-[#FED7AA] dark:border-[#352C26] rounded-xl p-4 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs mb-2">
            <span className="font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
              Normalized Curve Comparison (vs r / R)
            </span>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#C2410C] dark:text-[#FB923C]">
                <span className="w-3 h-0.5 bg-[#EA580C] dark:bg-[#FB923C] inline-block" aria-hidden="true" />
                Electric Field E(r)
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] dark:text-[#F5F0EB]">
                <span className="w-3 h-0.5 bg-[#1C1917] dark:bg-[#F5F0EB] inline-block" aria-hidden="true" />
                Potential V(r)
              </span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${chartPaths.width} ${chartPaths.height}`}
            role="img"
            aria-label={`Graph showing normalized Electric Field E(r) and Electrostatic Potential V(r) versus radial distance for ${activeConfig.label}`}
            className="w-full h-auto"
          >
            {/* Subtle horizontal grid */}
            {[0.5, 1.0, 1.5].map((tick) => {
              const y =
                chartPaths.padTop +
                chartPaths.plotH -
                (tick / 2.0) * chartPaths.plotH;
              return (
                <g key={tick}>
                  <line
                    x1={chartPaths.padLeft}
                    y1={y}
                    x2={chartPaths.width - 18}
                    y2={y}
                    stroke={isDark ? '#352C26' : '#FED7AA'}
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <text
                    x={chartPaths.padLeft - 6}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill={isDark ? '#B8ACA3' : '#57534E'}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tick.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line
              x1={chartPaths.padLeft}
              y1={chartPaths.padTop}
              x2={chartPaths.padLeft}
              y2={chartPaths.baselineY}
              stroke={isDark ? '#B8ACA3' : '#57534E'}
              strokeWidth="1.2"
            />
            <line
              x1={chartPaths.padLeft}
              y1={chartPaths.baselineY}
              x2={chartPaths.width - 18}
              y2={chartPaths.baselineY}
              stroke={isDark ? '#B8ACA3' : '#57534E'}
              strokeWidth="1.2"
            />

            {/* r = R boundary line for spherical geometries */}
            {(mode === 'conducting-shell' || mode === 'solid-sphere') && (
              <g>
                <line
                  x1={chartPaths.boundaryX}
                  y1={chartPaths.padTop}
                  x2={chartPaths.boundaryX}
                  y2={chartPaths.baselineY}
                  stroke={isDark ? '#FB923C' : '#C2410C'}
                  strokeDasharray="4 4"
                  strokeWidth="1.2"
                />
                <text
                  x={chartPaths.boundaryX + 4}
                  y={chartPaths.padTop + 11}
                  fontSize="10"
                  fontWeight="600"
                  fill={isDark ? '#FB923C' : '#C2410C'}
                  fontFamily="JetBrains Mono, monospace"
                >
                  r = R
                </text>
              </g>
            )}

            {/* V(r) curve */}
            <polyline
              fill="none"
              stroke={isDark ? '#F5F0EB' : '#1C1917'}
              strokeWidth="2.5"
              points={chartPaths.vPolyline}
            />

            {/* E(r) curve */}
            <polyline
              fill="none"
              stroke={isDark ? '#FB923C' : '#EA580C'}
              strokeWidth="2.5"
              points={chartPaths.ePolyline}
            />

            {/* Probe vertical hairline & active dots */}
            <line
              x1={chartPaths.markerX}
              y1={chartPaths.padTop}
              x2={chartPaths.markerX}
              y2={chartPaths.baselineY}
              stroke={isDark ? '#FDBA74' : '#9A3412'}
              strokeWidth="1"
              opacity="0.55"
            />
            <circle
              cx={chartPaths.markerX}
              cy={chartPaths.markerVY}
              r="5"
              fill={isDark ? '#F5F0EB' : '#1C1917'}
              stroke={isDark ? '#161210' : '#FFFBF7'}
              strokeWidth="1.5"
            />
            <circle
              cx={chartPaths.markerX}
              cy={chartPaths.markerEY}
              r="5"
              fill={isDark ? '#FB923C' : '#EA580C'}
              stroke={isDark ? '#161210' : '#FFFBF7'}
              strokeWidth="1.5"
            />

            {/* Axis labels */}
            <text
              x={chartPaths.padLeft + chartPaths.plotW / 2}
              y={chartPaths.height - 6}
              textAnchor="middle"
              fontSize="11"
              fill={isDark ? '#B8ACA3' : '#57534E'}
              fontFamily="JetBrains Mono, monospace"
            >
              Radial Distance (r / R) →
            </text>
          </svg>
        </div>

        {/* Right Zone: Probe Distance Slider, Live Telemetry & Formula Breakdown */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="electrostatics-r-slider"
                className="text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB]"
              >
                Probe Distance: <span className="font-mono text-[#C2410C] dark:text-[#FB923C] tabular-nums">r = {rRatio.toFixed(2)} R</span>
              </label>
              <button
                type="button"
                onClick={() => setRRatio(mode === 'point-charge' || mode === 'electric-dipole' ? 1.2 : 0.65)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Reset
              </button>
            </div>

            <input
              id="electrostatics-r-slider"
              type="range"
              min={activeConfig.minRatio}
              max={activeConfig.maxRatio}
              step={0.05}
              value={rRatio}
              onChange={(e) => setRRatio(Number(e.target.value))}
              className="w-full accent-[#EA580C] cursor-pointer"
            />

            <div className="flex items-center justify-between text-[11px] font-mono text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
              <span>{activeConfig.minRatio.toFixed(1)}R</span>
              <span>Surface (1.0R)</span>
              <span>{activeConfig.maxRatio.toFixed(1)}R</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-lg p-3">
                <p className="text-[11px] font-medium text-[#57534E] dark:text-[#B8ACA3]">Field E / E₀</p>
                <p className="font-mono text-lg font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums mt-0.5">
                  {liveReadout.eNorm.toFixed(2)}×
                </p>
              </div>
              <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-lg p-3">
                <p className="text-[11px] font-medium text-[#57534E] dark:text-[#B8ACA3]">Potential V / V₀</p>
                <p className="font-mono text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums mt-0.5">
                  {liveReadout.vNorm.toFixed(2)}×
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#FFFBF7] dark:bg-[#161210] border border-[#FED7AA] dark:border-[#352C26] rounded-xl p-4 space-y-2 text-xs">
            <p className="font-semibold text-[#C2410C] dark:text-[#FB923C]">{liveReadout.regionLabel}</p>
            <p className="font-mono text-[11px] text-[#1C1917] dark:text-[#F5F0EB]">{activeConfig.formulaE}</p>
            <p className="font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3]">{activeConfig.formulaV}</p>
          </div>

          <div className="bg-[#FFEDD5]/60 dark:bg-[#2A201B] border border-[#FDBA74] dark:border-[#4A3B31] rounded-xl p-4 flex items-start gap-2.5 text-xs text-[#9A3412] dark:text-[#FDBA74]">
            <AlertTriangle className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">{liveReadout.trapWarning}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
