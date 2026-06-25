"use client";

import React, { useState, useMemo } from 'react';
import { colord, extend } from "colord";
import namesPlugin from "colord/plugins/names";
import mixPlugin from "colord/plugins/mix";

extend([namesPlugin, mixPlugin]);

// --- Core WCAG 2.2 Engine ---
const getRgb = (hex) => colord(hex).toRgb();

const getLuminance = (r, g, b) => {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
};

const getContrastRatio = (hex1, hex2) => {
  const c1 = getRgb(hex1);
  const c2 = getRgb(hex2);
  const l1 = getLuminance(c1.r, c1.g, c1.b);
  const l2 = getLuminance(c2.r, c2.g, c2.b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
};

const getContrastDescription = (r) => {
  if (r >= 7.0) return "Very high contrast";
  if (r >= 4.5) return "High contrast";
  if (r >= 3.0) return "Medium contrast";
  return "Very low contrast";
};

// --- Accessible Alternatives Generators ---
const getBackgroundAlternatives = (fgHex, bgHex) => {
  if (!colord(fgHex).isValid() || !colord(bgHex).isValid()) return [];
  const fgHsl = colord(fgHex).toHsl();
  const bgHsl = colord(bgHex).toHsl();
  const candidates = [];
  
  const hues = [
    bgHsl.h, 
    (bgHsl.h + 30) % 360, 
    (bgHsl.h - 30 + 360) % 360, 
    (bgHsl.h + 120) % 360, 
    (bgHsl.h + 180) % 360,
    (bgHsl.h + 240) % 360
  ];
  
  hues.forEach(h => {
    [bgHsl.s, Math.max(10, bgHsl.s - 25), 8].forEach(s => {
      for (let l = 5; l <= 95; l += 5) {
        const hex = colord({ h, s, l }).toHex().toUpperCase();
        const r = getContrastRatio(fgHex, hex);
        if (r >= 4.5) {
          candidates.push({ hex, ratio: r });
        }
      }
    });
  });

  ['#FFFFFF', '#F9FAFB', '#F3F4F6', '#E5E7EB', '#1F2937', '#111827', '#090D16'].forEach(hex => {
    const r = getContrastRatio(fgHex, hex);
    if (r >= 4.5) {
      candidates.push({ hex, ratio: r });
    }
  });

  const seen = new Set();
  const unique = [];
  candidates.sort((a, b) => b.ratio - a.ratio);
  
  for (const c of candidates) {
    if (!seen.has(c.hex)) {
      seen.add(c.hex);
      unique.push(c);
    }
  }
  return unique.slice(0, 16);
};

const getForegroundAlternatives = (fgHex, bgHex) => {
  if (!colord(fgHex).isValid() || !colord(bgHex).isValid()) return [];
  const fgHsl = colord(fgHex).toHsl();
  const bgHsl = colord(bgHex).toHsl();
  const candidates = [];
  
  const hues = [
    fgHsl.h, 
    (fgHsl.h + 30) % 360, 
    (fgHsl.h - 30 + 360) % 360, 
    (fgHsl.h + 120) % 360, 
    (fgHsl.h + 180) % 360,
    (fgHsl.h + 240) % 360
  ];
  
  hues.forEach(h => {
    [fgHsl.s, Math.max(10, fgHsl.s - 25), 8].forEach(s => {
      for (let l = 5; l <= 95; l += 5) {
        const hex = colord({ h, s, l }).toHex().toUpperCase();
        const r = getContrastRatio(hex, bgHex);
        if (r >= 4.5) {
          candidates.push({ hex, ratio: r });
        }
      }
    });
  });

  ['#000000', '#111827', '#1F2937', '#FFFFFF', '#F9FAFB', '#F3F4F6'].forEach(hex => {
    const r = getContrastRatio(hex, bgHex);
    if (r >= 4.5) {
      candidates.push({ hex, ratio: r });
    }
  });

  const seen = new Set();
  const unique = [];
  candidates.sort((a, b) => b.ratio - a.ratio);
  for (const c of candidates) {
    if (!seen.has(c.hex)) {
      seen.add(c.hex);
      unique.push(c);
    }
  }
  return unique.slice(0, 16);
};

const getCombinationAlternatives = (fgHex, bgHex) => {
  if (!colord(fgHex).isValid() || !colord(bgHex).isValid()) return [];
  const fgHsl = colord(fgHex).toHsl();
  const bgHsl = colord(bgHex).toHsl();
  const combinations = [];

  const bgHues = [bgHsl.h, (bgHsl.h + 180) % 360, (bgHsl.h + 120) % 360, 220, 0];
  const fgHues = [fgHsl.h, (fgHsl.h + 180) % 360, (fgHsl.h + 30) % 360, 40, 0];

  bgHues.forEach(bh => {
    fgHues.forEach(fh => {
      {
        const bgCand = colord({ h: bh, s: Math.max(5, bgHsl.s - 15), l: 96 }).toHex().toUpperCase();
        const fgCand = colord({ h: fh, s: Math.max(15, fgHsl.s), l: 15 }).toHex().toUpperCase();
        const r = getContrastRatio(fgCand, bgCand);
        if (r >= 4.5) {
          combinations.push({ fg: fgCand, bg: bgCand, ratio: r });
        }
      }
      {
        const bgCand = colord({ h: bh, s: Math.max(10, bgHsl.s), l: 12 }).toHex().toUpperCase();
        const fgCand = colord({ h: fh, s: Math.max(5, fgHsl.s - 15), l: 92 }).toHex().toUpperCase();
        const r = getContrastRatio(fgCand, bgCand);
        if (r >= 4.5) {
          combinations.push({ fg: fgCand, bg: bgCand, ratio: r });
        }
      }
    });
  });

  const presets = [
    { fg: '#0A0A0A', bg: '#FFFFFF' },
    { fg: '#FFFFFF', bg: '#0A0A0A' },
    { fg: '#1E3A8A', bg: '#F0F9FF' },
    { fg: '#065F46', bg: '#ECFDF5' },
    { fg: '#991B1B', bg: '#FEF2F2' },
    { fg: '#F59E0B', bg: '#1F2937' },
    { fg: '#10B981', bg: '#064E3B' },
  ];

  presets.forEach(p => {
    combinations.push({ fg: p.fg, bg: p.bg, ratio: getContrastRatio(p.fg, p.bg) });
  });

  const seen = new Set();
  const unique = [];
  combinations.sort((a, b) => b.ratio - a.ratio);
  for (const c of combinations) {
    const key = `${c.fg}-${c.bg}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(c);
    }
  }
  return unique.slice(0, 16);
};

const StatusBadge = ({ pass }) => (
  pass ? (
    <span className="inline-flex items-center gap-1 text-emerald-600 font-bold text-xs">
      <span className="w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center text-[10px] text-emerald-800">✓</span> Pass
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-red-600 font-bold text-xs">
      <span className="w-4 h-4 rounded-full bg-red-100 flex items-center justify-center text-[10px] text-red-800">✗</span> Fail
    </span>
  )
);

export default function ContrastCalculator() {
  const [fg, setFg] = useState('#0A0A0A'); 
  const [bg, setBg] = useState('#FFFFFF');

  const [showMoreBg, setShowMoreBg] = useState(false);
  const [showMoreFg, setShowMoreFg] = useState(false);
  const [showMoreCombo, setShowMoreCombo] = useState(false);

  // Calculate derived values during render
  const ratio = useMemo(() => {
    if (colord(fg).isValid() && colord(bg).isValid()) {
      return getContrastRatio(fg, bg);
    }
    return 1;
  }, [fg, bg]);

  const scores = useMemo(() => {
    return {
      nAA: ratio >= 4.5,
      nAAA: ratio >= 7.0,
      lAA: ratio >= 3.0,
      lAAA: ratio >= 4.5,
      ui: ratio >= 3.0
    };
  }, [ratio]);

  const fgHsl = useMemo(() => colord(fg).toHsl(), [fg]);
  const bgHsl = useMemo(() => colord(bg).toHsl(), [bg]);

  const fgLightness = fgHsl.l;
  const bgLightness = bgHsl.l;

  const handleFgLightnessChange = (e) => {
    const newL = parseFloat(e.target.value);
    const newHex = colord({ ...fgHsl, l: newL }).toHex();
    setFg(newHex.toUpperCase());
  };

  const handleBgLightnessChange = (e) => {
    const newL = parseFloat(e.target.value);
    const newHex = colord({ ...bgHsl, l: newL }).toHex();
    setBg(newHex.toUpperCase());
  };

  const handleSwap = () => {
    const temp = fg;
    setFg(bg);
    setBg(temp);
  };

  const handleReset = () => {
    setFg('#0A0A0A');
    setBg('#FFFFFF');
  };

  const copyToClipboard = (text) => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
  };

  const bgAlternatives = useMemo(() => getBackgroundAlternatives(fg, bg), [fg, bg]);
  const fgAlternatives = useMemo(() => getForegroundAlternatives(fg, bg), [fg, bg]);
  const comboAlternatives = useMemo(() => getCombinationAlternatives(fg, bg), [fg, bg]);

  const fgRgb = colord(fg).toRgb();
  const bgRgb = colord(bg).toRgb();

  return (
    <div className="max-w-[1440px] mx-auto px-6">
      
      {/* Header and Compliance Status */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Contrast Ratio Checker</h1>
          <p className="text-sm text-gray-500 mt-1">🔒 100% client-side computation. No data sent to servers.</p>
        </div>
        <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-4 py-2 bg-white shadow-sm">
          <span className="text-emerald-600 text-lg">🛡️</span>
          <div className="text-left">
            <div className="text-xs font-bold text-gray-800 uppercase tracking-wider leading-none">WCAG 2.1 & 2.2</div>
            <div className="text-[10px] text-gray-500 font-semibold leading-none mt-1">Compliant Checker</div>
          </div>
        </div>
      </div>

      {/* Main Grid: Controls, Live Preview, Contrast Ratio */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        
        {/* Columns 1 & 2: Color Inputs Controls */}
        <div className="col-span-1 md:col-span-2 space-y-4 flex flex-col justify-between">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            
            {/* Card 1: Foreground Color */}
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Foreground Color (Text)</h3>
                
                <div className="flex items-center gap-3">
                  {/* Swatch Color Picker */}
                  <div className="relative w-12 h-12 rounded-lg border border-gray-200 shadow-inner overflow-hidden cursor-pointer shrink-0" style={{ backgroundColor: fg }}>
                    <input 
                      type="color" 
                      value={fg} 
                      onChange={(e) => setFg(e.target.value.toUpperCase())} 
                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer" 
                    />
                  </div>
                  
                  {/* Hex Text Field */}
                  <div className="relative flex-1">
                    <input 
                      type="text" 
                      value={fg} 
                      onChange={(e) => setFg(e.target.value.toUpperCase())} 
                      maxLength={7} 
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg font-mono text-sm uppercase focus:ring-2 focus:ring-black focus:outline-none bg-gray-50/50" 
                    />
                  </div>
                  
                  {/* Copy Button */}
                  <button 
                    onClick={() => copyToClipboard(fg)} 
                    className="p-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500 transition-colors shadow-sm shrink-0"
                    title="Copy Hex"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path>
                    </svg>
                  </button>
                </div>

                {/* RGB / HSL Readings */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-gray-400 mb-1">RGB</span>
                    <div className="bg-gray-50 border border-gray-100 px-3 py-2 rounded-lg text-gray-700 font-mono text-center flex justify-between items-center shadow-sm">
                      <span>{fgRgb.r}, {fgRgb.g}, {fgRgb.b}</span>
                      <span className="text-gray-400 text-[10px]">▼</span>
                    </div>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-gray-400 mb-1">HSL</span>
                    <div className="bg-gray-50 border border-gray-100 px-3 py-2 rounded-lg text-gray-700 font-mono text-center flex justify-between items-center shadow-sm">
                      <span>{Math.round(fgHsl.h)}°, {Math.round(fgHsl.s)}%, {Math.round(fgHsl.l)}%</span>
                      <span className="text-gray-400 text-[10px]">▼</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lightness Slider */}
              <div className="pt-2 border-t border-gray-100">
                <div className="flex justify-between items-center text-xs font-bold text-gray-500 mb-1">
                  <span>Lightness</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-400 text-sm">🔆</span>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    step="0.1" 
                    value={fgLightness} 
                    onChange={handleFgLightnessChange} 
                    className="flex-1 h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-black" 
                  />
                  <span className="text-gray-400 text-sm">☀️</span>
                  <span className="text-xs font-mono font-bold w-10 text-right">{Math.round(fgLightness)}%</span>
                </div>
              </div>
            </div>

            {/* Card 2: Background Color */}
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Background Color</h3>
                
                <div className="flex items-center gap-3">
                  {/* Swatch Color Picker */}
                  <div className="relative w-12 h-12 rounded-lg border border-gray-200 shadow-inner overflow-hidden cursor-pointer shrink-0" style={{ backgroundColor: bg }}>
                    <input 
                      type="color" 
                      value={bg} 
                      onChange={(e) => setBg(e.target.value.toUpperCase())} 
                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer" 
                    />
                  </div>
                  
                  {/* Hex Text Field */}
                  <div className="relative flex-1">
                    <input 
                      type="text" 
                      value={bg} 
                      onChange={(e) => setBg(e.target.value.toUpperCase())} 
                      maxLength={7} 
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg font-mono text-sm uppercase focus:ring-2 focus:ring-black focus:outline-none bg-gray-50/50" 
                    />
                  </div>
                  
                  {/* Copy Button */}
                  <button 
                    onClick={() => copyToClipboard(bg)} 
                    className="p-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500 transition-colors shadow-sm shrink-0"
                    title="Copy Hex"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path>
                    </svg>
                  </button>
                </div>

                {/* RGB / HSL Readings */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-gray-400 mb-1">RGB</span>
                    <div className="bg-gray-50 border border-gray-100 px-3 py-2 rounded-lg text-gray-700 font-mono text-center flex justify-between items-center shadow-sm">
                      <span>{bgRgb.r}, {bgRgb.g}, {bgRgb.b}</span>
                      <span className="text-gray-400 text-[10px]">▼</span>
                    </div>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-gray-400 mb-1">HSL</span>
                    <div className="bg-gray-50 border border-gray-100 px-3 py-2 rounded-lg text-gray-700 font-mono text-center flex justify-between items-center shadow-sm">
                      <span>{Math.round(bgHsl.h)}°, {Math.round(bgHsl.s)}%, {Math.round(bgHsl.l)}%</span>
                      <span className="text-gray-400 text-[10px]">▼</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lightness Slider */}
              <div className="pt-2 border-t border-gray-100">
                <div className="flex justify-between items-center text-xs font-bold text-gray-500 mb-1">
                  <span>Lightness</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-400 text-sm">🔆</span>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    step="0.1" 
                    value={bgLightness} 
                    onChange={handleBgLightnessChange} 
                    className="flex-1 h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-black" 
                  />
                  <span className="text-gray-400 text-sm">☀️</span>
                  <span className="text-xs font-mono font-bold w-10 text-right">{Math.round(bgLightness)}%</span>
                </div>
              </div>
            </div>
            
          </div>

          {/* Swap & Reset Buttons Row */}
          <div className="flex gap-3">
            <button 
              onClick={handleSwap} 
              className="bg-black text-white hover:bg-zinc-800 font-bold px-4 py-2.5 rounded-lg text-xs transition duration-200 flex items-center gap-2 shadow-sm"
            >
              <span>⇄</span> Swap Colors
            </button>
            <button 
              onClick={handleReset} 
              className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 font-bold px-4 py-2.5 rounded-lg text-xs transition duration-200 flex items-center gap-2 shadow-sm"
            >
              <span>🔄</span> Reset
            </button>
          </div>
        </div>

        {/* Column 3: Live Preview (Center Column) */}
        <div className="col-span-1 bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex flex-col h-full">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-4">Live Preview</h2>
          <div className="border border-gray-100 rounded-xl p-4 flex-1 flex flex-col justify-between shadow-sm min-h-[220px]" style={{ backgroundColor: bg, color: fg }}>
            <div>
              <div className="text-[9px] font-bold uppercase tracking-wider opacity-60 mb-1.5">Normal Text Example</div>
              <p className="text-xs leading-relaxed font-normal">
                The quick brown fox jumps over the lazy dog.
              </p>
              <p className="text-[10px] leading-relaxed font-normal mt-1 opacity-85">
                This is how your normal text will look using the selected colors.
              </p>
            </div>
            <hr className="border-current opacity-20 my-4" />
            <div>
              <div className="text-[9px] font-bold uppercase tracking-wider opacity-60 mb-1.5">Large Text Example</div>
              <p className="text-base font-bold leading-tight">
                The quick brown fox jumps over the lazy dog.
              </p>
            </div>
          </div>
        </div>

        {/* Column 4: Contrast Ratio (Next to Live Preview) */}
        <div className="col-span-1 bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex flex-col h-full justify-between gap-4">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-4">Contrast Ratio</h2>
            <div className="text-center py-5 border border-gray-100 rounded-xl bg-gray-50/50">
              <div className="text-3xl font-black font-mono text-gray-900 tracking-tight">
                {ratio.toFixed(2)} : 1
              </div>
              <div className="text-[10px] font-bold text-gray-500 mt-1 uppercase tracking-wider">
                {getContrastDescription(ratio)}
              </div>
            </div>
          </div>

          {/* Accessibility Evaluation Matrix */}
          <div className="border border-gray-100 rounded-xl overflow-hidden text-xs flex-1 flex flex-col justify-between min-h-[140px]">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100 text-[9px] font-bold uppercase text-gray-400 tracking-wider">
                  <th className="px-3 py-2.5 font-bold">Content Type</th>
                  <th className="px-3 py-2.5 font-bold text-center w-24">AA</th>
                  <th className="px-3 py-2.5 font-bold text-center w-24">AAA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr className="hover:bg-gray-50/40 transition-colors">
                  <td className="px-3 py-2.5 font-medium text-gray-700">Normal Text</td>
                  <td className="px-3 py-2.5 text-center"><StatusBadge pass={scores.nAA} /></td>
                  <td className="px-3 py-2.5 text-center"><StatusBadge pass={scores.nAAA} /></td>
                </tr>
                <tr className="bg-gray-50/20 hover:bg-gray-50/40 transition-colors">
                  <td className="px-3 py-2.5 font-medium text-gray-700">Large Text</td>
                  <td className="px-3 py-2.5 text-center"><StatusBadge pass={scores.lAA} /></td>
                  <td className="px-3 py-2.5 text-center"><StatusBadge pass={scores.lAAA} /></td>
                </tr>
                <tr className="hover:bg-gray-50/40 transition-colors">
                  <td className="px-3 py-2.5 font-medium text-gray-700">UI Components</td>
                  <td className="px-3 py-2.5 text-center"><StatusBadge pass={scores.ui} /></td>
                  <td className="px-3 py-2.5 text-center text-gray-300">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Bottom Panel: Accessible Alternatives (suggestions) */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-12">
        <div className="flex items-center gap-2 mb-6">
          <span className="text-xl">💡</span>
          <h2 className="text-lg font-bold text-gray-900">Accessible Alternatives</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Column 1: Keep Foreground */}
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-sm text-gray-900">Keep Foreground</h3>
              <p className="text-xs text-gray-500 mt-0.5">Change Background</p>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {(showMoreBg ? bgAlternatives : bgAlternatives.slice(0, 4)).map((alt, idx) => (
                <button
                  key={idx}
                  onClick={() => setBg(alt.hex)}
                  className="flex flex-col items-center gap-1.5 group focus:outline-none"
                >
                  <div 
                    className="w-full aspect-square rounded-lg border border-gray-200 flex items-center justify-center font-bold text-xs shadow-sm group-hover:scale-105 transition-transform duration-200 cursor-pointer"
                    style={{ backgroundColor: alt.hex, color: fg }}
                  >
                    Aa
                  </div>
                  <span className="text-[9px] font-mono text-gray-400 uppercase tracking-tight">{alt.hex}</span>
                  <span className="text-[10px] font-bold text-gray-800">{alt.ratio.toFixed(2)}:1</span>
                </button>
              ))}
            </div>
            {bgAlternatives.length > 4 && (
              <button
                onClick={() => setShowMoreBg(!showMoreBg)}
                className="w-full py-1.5 border border-gray-200 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-50 hover:text-black transition shadow-sm"
              >
                {showMoreBg ? "View Less" : `View More (${bgAlternatives.length})`}
              </button>
            )}
          </div>

          {/* Column 2: Keep Background */}
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-sm text-gray-900">Keep Background</h3>
              <p className="text-xs text-gray-500 mt-0.5">Change Foreground</p>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {(showMoreFg ? fgAlternatives : fgAlternatives.slice(0, 4)).map((alt, idx) => (
                <button
                  key={idx}
                  onClick={() => setFg(alt.hex)}
                  className="flex flex-col items-center gap-1.5 group focus:outline-none"
                >
                  <div 
                    className="w-full aspect-square rounded-lg border border-gray-200 flex items-center justify-center font-bold text-xs shadow-sm group-hover:scale-105 transition-transform duration-200 cursor-pointer"
                    style={{ backgroundColor: bg, color: alt.hex }}
                  >
                    Aa
                  </div>
                  <span className="text-[9px] font-mono text-gray-400 uppercase tracking-tight">{alt.hex}</span>
                  <span className="text-[10px] font-bold text-gray-800">{alt.ratio.toFixed(2)}:1</span>
                </button>
              ))}
            </div>
            {fgAlternatives.length > 4 && (
              <button
                onClick={() => setShowMoreFg(!showMoreFg)}
                className="w-full py-1.5 border border-gray-200 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-50 hover:text-black transition shadow-sm"
              >
                {showMoreFg ? "View Less" : `View More (${fgAlternatives.length})`}
              </button>
            )}
          </div>

          {/* Column 3: Adjust Both */}
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-sm text-gray-900">Adjust Both</h3>
              <p className="text-xs text-gray-500 mt-0.5">Find Combinations</p>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {(showMoreCombo ? comboAlternatives : comboAlternatives.slice(0, 4)).map((alt, idx) => (
                <button
                  key={idx}
                  onClick={() => { setFg(alt.fg); setBg(alt.bg); }}
                  className="flex flex-col items-center gap-1.5 group focus:outline-none"
                >
                  <div 
                    className="w-full aspect-square rounded-lg border border-gray-200 flex items-center justify-center font-bold text-xs shadow-sm group-hover:scale-105 transition-transform duration-200 cursor-pointer overflow-hidden relative"
                    style={{ backgroundColor: alt.bg, color: alt.fg }}
                  >
                    <div className="absolute inset-1.5 rounded border border-gray-200 flex items-center justify-center font-bold" style={{ backgroundColor: alt.fg, color: alt.bg }}>
                      Aa
                    </div>
                  </div>
                  <span className="text-[8px] font-mono text-gray-400 uppercase tracking-tight leading-none truncate max-w-full">
                    {alt.fg}
                  </span>
                  <span className="text-[10px] font-bold text-gray-800">{alt.ratio.toFixed(2)}:1</span>
                </button>
              ))}
            </div>
            {comboAlternatives.length > 4 && (
              <button
                onClick={() => setShowMoreCombo(!showMoreCombo)}
                className="w-full py-1.5 border border-gray-200 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-50 hover:text-black transition shadow-sm"
              >
                {showMoreCombo ? "View Less" : `View More (${comboAlternatives.length})`}
              </button>
            )}
          </div>

        </div>
      </div>

    </div>
  );
}