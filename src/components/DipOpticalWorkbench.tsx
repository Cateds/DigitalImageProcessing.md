import { useMemo, useState } from "react";
import { Grid3X3, Sliders, Sparkles } from "lucide-react";
import { GlassTabs } from "@/components/liquid-glass";
import { RangeSlider } from "@/components/liquid-glass/controls/RangeSlider";
import { Switch } from "@/components/liquid-glass/controls/Switch";

type StudioMode = "dct" | "kernel" | "quantize";

const STUDIO_TABS = [
  { value: "dct" as const, label: "2D DCT 基", icon: <Grid3X3 className="size-3.5" /> },
  { value: "kernel" as const, label: "空间滤波核", icon: <Sliders className="size-3.5" /> },
  { value: "quantize" as const, label: "莫奈量化", icon: <Sparkles className="size-3.5" /> },
] as const;

function monetRamp(t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const stops: [number, number, number][] = [
    [98, 92, 122],
    [82, 124, 122],
    [164, 190, 184],
    [224, 214, 200],
    [176, 134, 106],
  ];
  const scaled = clamped * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = stops[idx]!;
  const b = stops[idx + 1]!;
  const r = Math.round(a[0] + (b[0] - a[0]) * frac);
  const g = Math.round(a[1] + (b[1] - a[1]) * frac);
  const bl = Math.round(a[2] + (b[2] - a[2]) * frac);
  return `rgb(${r}, ${g}, ${bl})`;
}

export default function DipOpticalWorkbench() {
  const [mode, setMode] = useState<StudioMode>("dct");
  const [dctGrid, setDctGrid] = useState(4);
  const [selectedUv, setSelectedUv] = useState<[number, number]>([1, 2]);
  const [sigma, setSigma] = useState(1.2);
  const [showWeights, setShowWeights] = useState(true);
  const [laplacianMode, setLaplacianMode] = useState(false);
  const [bitDepth, setBitDepth] = useState(3);

  const dctTiles = useMemo(() => {
    const pixels = 8;
    const tiles: { u: number; v: number; cells: number[] }[] = [];
    for (let v = 0; v < dctGrid; v++) {
      for (let u = 0; u < dctGrid; u++) {
        const cells: number[] = [];
        for (let y = 0; y < pixels; y++) {
          for (let x = 0; x < pixels; x++) {
            const val =
              (Math.cos((Math.PI * (2 * x + 1) * u) / (2 * pixels)) *
                Math.cos((Math.PI * (2 * y + 1) * v) / (2 * pixels)) +
                1) /
              2;
            cells.push(val);
          }
        }
        tiles.push({ u, v, cells });
      }
    }
    return tiles;
  }, [dctGrid]);

  const kernelMatrix = useMemo(() => {
    const radius = 2;
    const raw: number[][] = [];
    let sum = 0;
    let minV = Infinity;
    let maxV = -Infinity;

    for (let y = -radius; y <= radius; y++) {
      const row: number[] = [];
      for (let x = -radius; x <= radius; x++) {
        const r2 = x * x + y * y;
        const s2 = sigma * sigma;
        const g = Math.exp(-r2 / (2 * s2));
        const val = laplacianMode ? ((r2 - 2 * s2) / (s2 * s2)) * g : g;
        row.push(val);
        sum += val;
        if (val < minV) minV = val;
        if (val > maxV) maxV = val;
      }
      raw.push(row);
    }

    const normFactor = laplacianMode ? Math.max(Math.abs(minV), Math.abs(maxV), 1e-4) : sum;
    return raw.map((row) =>
      row.map((v) => ({
        weight: laplacianMode ? v / normFactor : v / sum,
        norm: maxV === minV ? 0.5 : (v - minV) / (maxV - minV),
      })),
    );
  }, [sigma, laplacianMode]);

  const quantizeLevels = Math.pow(2, bitDepth);
  const quantizeCells = useMemo(() => {
    const cols = 12;
    const rows = 8;
    const out: { quantized: number }[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const nx = c / (cols - 1);
        const ny = r / (rows - 1);
        const raw =
          0.5 +
          0.32 * Math.sin(nx * Math.PI * 1.35 + ny * 0.8) +
          0.18 * Math.cos(ny * Math.PI * 1.2 - nx * 0.6);
        const clamped = Math.max(0, Math.min(1, raw));
        const quantized = Math.round(clamped * (quantizeLevels - 1)) / (quantizeLevels - 1);
        out.push({ quantized });
      }
    }
    return out;
  }, [quantizeLevels]);

  const activeU = Math.min(selectedUv[0], dctGrid - 1);
  const activeV = Math.min(selectedUv[1], dctGrid - 1);

  return (
    <div className="w-full max-w-[436px] lg:ml-auto">
      {/* Clean Monet Content Card hosting real Liquid Glass interactive controls (zero glass-on-glass) */}
      <div className="monet-card w-full rounded-[24px] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <GlassTabs
            options={STUDIO_TABS}
            value={mode}
            onValueChange={setMode}
            aria-label="Digital Image Processing optical modes"
            size="sm"
            highlightClassName="bg-white/95 dark:bg-[#2a383e]"
          />
          <span className="hidden sm:inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-mono tabular-nums nav-active-pill">
            {mode === "dct"
              ? `(${activeU}, ${activeV})`
              : mode === "kernel"
                ? `σ=${sigma.toFixed(1)}`
                : `${bitDepth}-bit`}
          </span>
        </div>

        {/* Clean Monet Inset Optical Stage */}
        <div className="monet-inset rounded-[16px] p-2.5">
          {mode === "dct" && (
            <div
              className="grid gap-1 aspect-square w-full"
              style={{ gridTemplateColumns: `repeat(${dctGrid}, minmax(0, 1fr))` }}
              role="grid"
              aria-label="Two-dimensional DCT basis atlas"
            >
              {dctTiles.map((tile) => {
                const isSelected = tile.u === activeU && tile.v === activeV;
                return (
                  <button
                    key={`${tile.u}-${tile.v}`}
                    type="button"
                    onClick={() => setSelectedUv([tile.u, tile.v])}
                    onMouseEnter={() => setSelectedUv([tile.u, tile.v])}
                    aria-label={`DCT basis u=${tile.u}, v=${tile.v}`}
                    className={`rounded-[7px] overflow-hidden p-[1px] transition-all cursor-pointer ${
                      isSelected
                        ? "ring-2 ring-[var(--monet-celadon)] z-10"
                        : "ring-1 ring-[var(--hairline)]"
                    }`}
                  >
                    <div className="grid grid-cols-8 grid-rows-8 w-full h-full rounded-[5px] overflow-hidden">
                      {tile.cells.map((val, idx) => (
                        <span
                          key={idx}
                          style={{ backgroundColor: monetRamp(val * 0.82 + 0.08) }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {mode === "kernel" && (
            <div
              className="grid grid-cols-5 gap-1.5 w-full aspect-square"
              role="grid"
              aria-label="5 by 5 spatial convolution kernel"
            >
              {kernelMatrix.flatMap((row, r) =>
                row.map((cell, c) => (
                  <div
                    key={`${r}-${c}`}
                    className="rounded-[8px] flex items-center justify-center border border-white/25 dark:border-white/10"
                    style={{ backgroundColor: monetRamp(cell.norm) }}
                  >
                    {showWeights && (
                      <span
                        className="font-mono text-[11px] font-medium tabular-nums select-none"
                        style={{ color: cell.norm > 0.58 ? "#1f2d30" : "#f4f8f7" }}
                      >
                        {cell.weight.toFixed(2)}
                      </span>
                    )}
                  </div>
                )),
              )}
            </div>
          )}

          {mode === "quantize" && (
            <div className="aspect-square w-full flex flex-col gap-2">
              <div className="grid grid-cols-12 grid-rows-8 gap-[1.5px] w-full flex-1 rounded-[10px] overflow-hidden">
                {quantizeCells.map((cell, idx) => (
                  <div
                    key={idx}
                    className="transition-colors duration-150"
                    style={{ backgroundColor: monetRamp(cell.quantized) }}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-[var(--ink-secondary)] px-1 tabular-nums">
                <span>L = {quantizeLevels} levels</span>
                <span>Δq = {(1 / (quantizeLevels - 1)).toFixed(3)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Liquid Glass Parameter Controls (single clean label per control) */}
        <div className="mt-3.5 space-y-2.5">
          {mode === "dct" && (
            <RangeSlider
              value={dctGrid}
              onChange={(v) => setDctGrid(Math.round(v))}
              min={3}
              max={6}
              step={1}
              color="#527c7a"
              size="sm"
              startIcon="none"
              endIcon="none"
              label="DCT 基阶数 (N×N)"
            />
          )}

          {mode === "kernel" && (
            <div className="space-y-2.5">
              <RangeSlider
                value={sigma}
                onChange={setSigma}
                min={0.6}
                max={2.4}
                step={0.1}
                color="#7a7094"
                size="sm"
                startIcon="none"
                endIcon="none"
                label={laplacianMode ? "LoG 边缘核 σ" : "高斯平滑核 σ"}
              />
              <div className="flex items-center justify-between gap-4 pt-0.5">
                <Switch
                  checked={laplacianMode}
                  onChange={setLaplacianMode}
                  label="LoG 边缘"
                  color="#7a7094"
                  size="sm"
                />
                <Switch
                  checked={showWeights}
                  onChange={setShowWeights}
                  label="显示权重"
                  color="#527c7a"
                  size="sm"
                />
              </div>
            </div>
          )}

          {mode === "quantize" && (
            <RangeSlider
              value={bitDepth}
              onChange={(v) => setBitDepth(Math.round(v))}
              min={1}
              max={5}
              step={1}
              color="#b0866a"
              size="sm"
              startIcon="none"
              endIcon="none"
              label={`量化位深 (${quantizeLevels} 级)`}
            />
          )}
        </div>
      </div>
    </div>
  );
}
