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

const parseColorInput = (val) => {
  const trimmed = val.trim();
  
  // Remove degree symbol which is common in HSL displays
  const cleanVal = trimmed.replace(/°/g, '');
  
  // 1. Direct match with colord validity (e.g. rgb(255, 255, 255), hsl(0, 0%, 4%), #ffffff, red)
  if (colord(cleanVal).isValid()) {
    return colord(cleanVal).toHex().toUpperCase();
  }
  
  // 2. Comma-separated values check
  const commaMatch = cleanVal.match(/^(\d{1,3})\s*,\s*(\d{1,3})%?\s*,\s*(\d{1,3})%?$/);
  if (commaMatch) {
    const v1 = commaMatch[1];
    const v2 = commaMatch[2];
    const v3 = commaMatch[3];

    // If it contains a percent symbol, it is HSL
    if (cleanVal.includes('%')) {
      const hslStr = `hsl(${v1}, ${v2}%, ${v3}%)`;
      if (colord(hslStr).isValid()) {
        return colord(hslStr).toHex().toUpperCase();
      }
    } else {
      // Treat as RGB by default
      const rgbStr = `rgb(${v1}, ${v2}, ${v3})`;
      if (colord(rgbStr).isValid()) {
        return colord(rgbStr).toHex().toUpperCase();
      }
    }
  }

  // 3. Hex without # (e.g. "ffffff" or "fff")
  if (/^[0-9A-Fa-f]{3}$|^[0-9A-Fa-f]{6}$/.test(cleanVal)) {
    const hexStr = `#${cleanVal}`;
    if (colord(hexStr).isValid()) {
      return colord(hexStr).toHex().toUpperCase();
    }
  }
  
  return null;
};

const StatusBadge = ({ pass }) => (
  pass ? (
    <span className="inline-flex items-center gap-1 text-emerald-600 font-bold text-[11px]">
      <span className="w-3.5 h-3.5 rounded-full bg-emerald-100 flex items-center justify-center text-[9px] text-emerald-800 font-extrabold">✓</span> Pass
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-red-600 font-bold text-[11px]">
      <span className="w-3.5 h-3.5 rounded-full bg-red-100 flex items-center justify-center text-[9px] text-red-800 font-extrabold">✗</span> Fail
    </span>
  )
);

export default function ContrastCalculator() {
  const [fg, setFg] = useState('#0A0A0A'); 
  const [bg, setBg] = useState('#FFFFFF');

  const [fgText, setFgText] = useState('#0A0A0A');
  const [bgText, setBgText] = useState('#FFFFFF');

  const [showMoreBg, setShowMoreBg] = useState(false);
  const [showMoreFg, setShowMoreFg] = useState(false);
  const [showMoreCombo, setShowMoreCombo] = useState(false);

  // Adjust state during render when fg/bg changes externally
  const [prevFg, setPrevFg] = useState('#0A0A0A');
  const [prevBg, setPrevBg] = useState('#FFFFFF');

  if (fg !== prevFg) {
    setPrevFg(fg);
    setFgText(fg);
  }

  if (bg !== prevBg) {
    setPrevBg(bg);
    setBgText(bg);
  }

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

  const handleFgTextChange = (val) => {
    setFgText(val);
    const parsed = parseColorInput(val);
    if (parsed) {
      setFg(parsed);
    }
  };

  const handleBgTextChange = (val) => {
    setBgText(val);
    const parsed = parseColorInput(val);
    if (parsed) {
      setBg(parsed);
    }
  };

  const handleFgBlur = () => {
    setFgText(fg);
  };

  const handleBgBlur = () => {
    setBgText(bg);
  };

  const bgAlternatives = useMemo(() => getBackgroundAlternatives(fg, bg), [fg, bg]);
  const fgAlternatives = useMemo(() => getForegroundAlternatives(fg, bg), [fg, bg]);
  const comboAlternatives = useMemo(() => getCombinationAlternatives(fg, bg), [fg, bg]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 w-full flex-1 flex flex-col min-h-0 justify-between gap-3 pb-3">
      
      {/* Header and Compliance Status */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 flex-none">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight leading-none">Contrast Ratio Checker</h1>
          <p className="text-xs text-gray-500 mt-1">🔒 100% client-side computation. No data sent to servers.</p>
        </div>
        <div className="flex items-center gap-1.5 border border-gray-200 rounded-lg px-3 py-1 bg-white shadow-sm flex-none">
          <span className="text-emerald-600 text-base">🛡️</span>
          <div className="text-left">
            <div className="text-[10px] font-bold text-gray-800 uppercase tracking-wider leading-none">WCAG 2.1 & 2.2</div>
            <div className="text-[9px] text-gray-500 font-semibold leading-none mt-0.5">Compliant Checker</div>
          </div>
        </div>
      </div>

      {/* Main Grid: Controls, Live Preview, Contrast Ratio */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 min-h-0">
        
        {/* Column 1: Color Inputs Controls */}
        <div className="col-span-1 lg:col-span-1 flex flex-col gap-3 h-full min-h-0 justify-between">
          <div className="flex flex-col gap-3 flex-1 min-h-0 justify-start">
            
            {/* Card 1: Foreground Color */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-3">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Foreground Color (Text)</h3>
              
              <div className="flex items-center gap-2.5">
                {/* Swatch Color Picker */}
                <div className="relative w-10 h-10 rounded-lg border border-gray-200 shadow-inner overflow-hidden cursor-pointer shrink-0" style={{ backgroundColor: fg }}>
                  <input 
                    type="color" 
                    value={fg} 
                    onChange={(e) => setFg(e.target.value.toUpperCase())} 
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer" 
                  />
                </div>
                
                {/* Hex / RGB / HSL Text Field */}
                <div className="relative flex-1">
                  <input 
                    type="text" 
                    value={fgText} 
                    onChange={(e) => handleFgTextChange(e.target.value)} 
                    onBlur={handleFgBlur}
                    placeholder="e.g. #0A0A0A, 10,10,10, or 0,0%,4%"
                    className="w-full px-2.5 py-2 border border-gray-200 rounded-lg font-mono text-xs uppercase focus:ring-2 focus:ring-black focus:outline-none bg-gray-50/50" 
                  />
                </div>
                
                {/* Copy Button */}
                <button 
                  onClick={() => copyToClipboard(fg)} 
                  className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500 transition-colors shadow-sm shrink-0"
                  title="Copy Hex"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path>
                  </svg>
                </button>
              </div>

              {/* Lightness Slider */}
              <div className="pt-2 border-t border-gray-100">
                <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 mb-0.5">
                  <span>Lightness</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400 text-xs">🔆</span>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    step="0.1" 
                    value={fgLightness} 
                    onChange={handleFgLightnessChange} 
                    className="flex-1 h-1 bg-gray-200 rounded appearance-none cursor-pointer accent-black" 
                  />
                  <span className="text-gray-400 text-xs">☀️</span>
                  <span className="text-[10px] font-mono font-bold w-9 text-right text-gray-600">{Math.round(fgLightness)}%</span>
                </div>
              </div>
            </div>

            {/* Card 2: Background Color */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-3">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Background Color</h3>
              
              <div className="flex items-center gap-2.5">
                {/* Swatch Color Picker */}
                <div className="relative w-10 h-10 rounded-lg border border-gray-200 shadow-inner overflow-hidden cursor-pointer shrink-0" style={{ backgroundColor: bg }}>
                  <input 
                    type="color" 
                    value={bg} 
                    onChange={(e) => setBg(e.target.value.toUpperCase())} 
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer" 
                  />
                </div>
                
                {/* Hex / RGB / HSL Text Field */}
                <div className="relative flex-1">
                  <input 
                    type="text" 
                    value={bgText} 
                    onChange={(e) => handleBgTextChange(e.target.value)} 
                    onBlur={handleBgBlur}
                    placeholder="e.g. #FFFFFF, 255,255,255, or 0,0%,100%"
                    className="w-full px-2.5 py-2 border border-gray-200 rounded-lg font-mono text-xs uppercase focus:ring-2 focus:ring-black focus:outline-none bg-gray-50/50" 
                  />
                </div>
                
                {/* Copy Button */}
                <button 
                  onClick={() => copyToClipboard(bg)} 
                  className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500 transition-colors shadow-sm shrink-0"
                  title="Copy Hex"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path>
                  </svg>
                </button>
              </div>

              {/* Lightness Slider */}
              <div className="pt-2 border-t border-gray-100">
                <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 mb-0.5">
                  <span>Lightness</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400 text-xs">🔆</span>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    step="0.1" 
                    value={bgLightness} 
                    onChange={handleBgLightnessChange} 
                    className="flex-1 h-1 bg-gray-200 rounded appearance-none cursor-pointer accent-black" 
                  />
                  <span className="text-gray-400 text-xs">☀️</span>
                  <span className="text-[10px] font-mono font-bold w-9 text-right text-gray-600">{Math.round(bgLightness)}%</span>
                </div>
              </div>
            </div>
            
          </div>

          {/* Swap & Reset Buttons Row */}
          <div className="flex gap-2 flex-none">
            <button 
              onClick={handleSwap} 
              className="bg-black text-white hover:bg-zinc-800 font-bold px-3 py-2 rounded-lg text-[10px] transition duration-200 flex items-center gap-1.5 shadow-sm"
            >
              <span>⇄</span> Swap Colors
            </button>
            <button 
              onClick={handleReset} 
              className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 font-bold px-3 py-2 rounded-lg text-[10px] transition duration-200 flex items-center gap-1.5 shadow-sm"
            >
              <span>🔄</span> Reset
            </button>
          </div>
        </div>

        {/* Column 2 & 3: Live Preview (Center Column - Expanded) */}
        <div 
          className="col-span-1 lg:col-span-2 rounded-[24px] p-8 shadow-sm flex flex-col justify-center items-center text-center h-full min-h-0 relative select-none border border-black/5" 
          style={{ backgroundColor: bg, color: fg }}
        >
          {/* Expand Icon Button in Top Right */}
          <div className="absolute top-4 right-4 w-9 h-9 rounded-lg bg-black/10 hover:bg-black/15 transition-all flex items-center justify-center cursor-pointer text-current select-none">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <polyline points="15 3 21 3 21 9"/>
              <polyline points="9 21 3 21 3 15"/>
              <line x1="21" x2="14" y1="3" y2="10"/>
              <line x1="3" x2="10" y1="21" y2="14"/>
            </svg>
          </div>
          
          <div className="space-y-6 max-w-lg px-4">
            <h3 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">Tip of the Day</h3>
            <p className="text-base sm:text-lg font-normal leading-relaxed">
              Color choices shape perception, emotions, and the way people connect with a design.
            </p>
          </div>
        </div>

        {/* Column 4: Contrast Ratio (Next to Live Preview) */}
        <div className="col-span-1 bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex flex-col h-full min-h-0 justify-between gap-3">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 flex-none">Contrast Ratio</h2>
            <div className="text-center py-4 border border-gray-100 rounded-xl bg-gray-50/50 flex-none">
              <div className="text-2xl font-black font-mono text-gray-900 tracking-tight leading-none">
                {ratio.toFixed(2)} : 1
              </div>
              <div className="text-[9px] font-bold text-gray-500 mt-1 uppercase tracking-wider leading-none">
                {getContrastDescription(ratio)}
              </div>
            </div>
          </div>

          {/* Accessibility Evaluation Matrix */}
          <div className="border border-gray-100 rounded-xl overflow-hidden text-xs flex-1 flex flex-col justify-between min-h-0">
            <table className="w-full border-collapse text-left flex-1 flex flex-col min-h-0">
              <thead className="flex-none">
                <tr className="bg-gray-50/70 border-b border-gray-100 text-[9px] font-bold uppercase text-gray-400 tracking-wider flex w-full">
                  <th className="px-3 py-1.5 font-bold flex-1">Content Type</th>
                  <th className="px-3 py-1.5 font-bold text-center w-20 flex-none">AA</th>
                  <th className="px-3 py-1.5 font-bold text-center w-20 flex-none">AAA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 flex-1 flex flex-col justify-between min-h-0">
                <tr className="hover:bg-gray-50/40 transition-colors flex-1 flex items-center w-full min-h-0">
                  <td className="px-3 py-1.5 font-medium text-gray-700 flex-1">Normal Text</td>
                  <td className="px-3 py-1.5 text-center w-20 flex-none"><StatusBadge pass={scores.nAA} /></td>
                  <td className="px-3 py-1.5 text-center w-20 flex-none"><StatusBadge pass={scores.nAAA} /></td>
                </tr>
                <tr className="bg-gray-50/20 hover:bg-gray-50/40 transition-colors flex-1 flex items-center w-full min-h-0">
                  <td className="px-3 py-1.5 font-medium text-gray-700 flex-1">Large Text</td>
                  <td className="px-3 py-1.5 text-center w-20 flex-none"><StatusBadge pass={scores.lAA} /></td>
                  <td className="px-3 py-1.5 text-center w-20 flex-none"><StatusBadge pass={scores.lAAA} /></td>
                </tr>
                <tr className="hover:bg-gray-50/40 transition-colors flex-1 flex items-center w-full min-h-0">
                  <td className="px-3 py-1.5 font-medium text-gray-700 flex-1">UI Components</td>
                  <td className="px-3 py-1.5 text-center w-20 flex-none"><StatusBadge pass={scores.ui} /></td>
                  <td className="px-3 py-1.5 text-center w-20 flex-none text-gray-300">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Bottom Panel: Accessible Alternatives (suggestions) */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 flex-none">
        <div className="flex items-center gap-1.5 mb-2.5 flex-none">
          <span className="text-base">💡</span>
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500">Accessible Alternatives</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Column 1: Keep Foreground */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-baseline flex-none">
              <h3 className="font-bold text-xs text-gray-900 leading-none">Keep Foreground</h3>
              <span className="text-[9px] text-gray-400 leading-none">Change Background</span>
            </div>
            <div className="grid grid-cols-4 gap-2 flex-none">
              {(showMoreBg ? bgAlternatives : bgAlternatives.slice(0, 4)).map((alt, idx) => (
                <button
                  key={idx}
                  onClick={() => setBg(alt.hex)}
                  className="flex flex-col items-center gap-0.5 group focus:outline-none"
                >
                  <div 
                    className="w-full aspect-square rounded border border-gray-200 flex items-center justify-center font-bold text-[10px] shadow-sm group-hover:scale-105 transition-transform duration-200 cursor-pointer"
                    style={{ backgroundColor: alt.hex, color: fg }}
                  >
                    Aa
                  </div>
                  <span className="text-[8px] font-mono text-gray-400 uppercase tracking-tight leading-none">{alt.hex}</span>
                  <span className="text-[9px] font-bold text-gray-800 leading-none mt-0.5">{alt.ratio.toFixed(2)}:1</span>
                </button>
              ))}
            </div>
            {bgAlternatives.length > 4 && (
              <button
                onClick={() => setShowMoreBg(!showMoreBg)}
                className="w-full py-1 border border-gray-100 rounded text-[9px] font-semibold text-gray-600 hover:bg-gray-50 transition shadow-sm leading-none"
              >
                {showMoreBg ? "View Less" : `View More (${bgAlternatives.length})`}
              </button>
            )}
          </div>

          {/* Column 2: Keep Background */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-baseline flex-none">
              <h3 className="font-bold text-xs text-gray-900 leading-none">Keep Background</h3>
              <span className="text-[9px] text-gray-400 leading-none">Change Foreground</span>
            </div>
            <div className="grid grid-cols-4 gap-2 flex-none">
              {(showMoreFg ? fgAlternatives : fgAlternatives.slice(0, 4)).map((alt, idx) => (
                <button
                  key={idx}
                  onClick={() => setFg(alt.hex)}
                  className="flex flex-col items-center gap-0.5 group focus:outline-none"
                >
                  <div 
                    className="w-full aspect-square rounded border border-gray-200 flex items-center justify-center font-bold text-[10px] shadow-sm group-hover:scale-105 transition-transform duration-200 cursor-pointer"
                    style={{ backgroundColor: bg, color: alt.hex }}
                  >
                    Aa
                  </div>
                  <span className="text-[8px] font-mono text-gray-400 uppercase tracking-tight leading-none">{alt.hex}</span>
                  <span className="text-[9px] font-bold text-gray-800 leading-none mt-0.5">{alt.ratio.toFixed(2)}:1</span>
                </button>
              ))}
            </div>
            {fgAlternatives.length > 4 && (
              <button
                onClick={() => setShowMoreFg(!showMoreFg)}
                className="w-full py-1 border border-gray-100 rounded text-[9px] font-semibold text-gray-600 hover:bg-gray-50 transition shadow-sm leading-none"
              >
                {showMoreFg ? "View Less" : `View More (${fgAlternatives.length})`}
              </button>
            )}
          </div>

          {/* Column 3: Adjust Both */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-baseline flex-none">
              <h3 className="font-bold text-xs text-gray-900 leading-none">Adjust Both</h3>
              <span className="text-[9px] text-gray-400 leading-none">Find Combinations</span>
            </div>
            <div className="grid grid-cols-4 gap-2 flex-none">
              {(showMoreCombo ? comboAlternatives : comboAlternatives.slice(0, 4)).map((alt, idx) => (
                <button
                  key={idx}
                  onClick={() => { setFg(alt.fg); setBg(alt.bg); }}
                  className="flex flex-col items-center gap-0.5 group focus:outline-none"
                >
                  <div 
                    className="w-full aspect-square rounded border border-gray-200 flex items-center justify-center font-bold text-[10px] shadow-sm group-hover:scale-105 transition-transform duration-200 cursor-pointer overflow-hidden relative"
                    style={{ backgroundColor: alt.bg, color: alt.fg }}
                  >
                    <div className="absolute inset-1 rounded border border-gray-200 flex items-center justify-center font-bold" style={{ backgroundColor: alt.fg, color: alt.bg }}>
                      Aa
                    </div>
                  </div>
                  <span className="text-[7px] font-mono text-gray-400 uppercase tracking-tight leading-none truncate max-w-full">
                    {alt.fg}
                  </span>
                  <span className="text-[9px] font-bold text-gray-800 leading-none mt-0.5">{alt.ratio.toFixed(2)}:1</span>
                </button>
              ))}
            </div>
            {comboAlternatives.length > 4 && (
              <button
                onClick={() => setShowMoreCombo(!showMoreCombo)}
                className="w-full py-1 border border-gray-100 rounded text-[9px] font-semibold text-gray-600 hover:bg-gray-50 transition shadow-sm leading-none"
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