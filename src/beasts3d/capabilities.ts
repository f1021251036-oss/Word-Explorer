export interface BeastCapabilities {
  hasWebGL: boolean;
  isSoftwareGl: boolean;
  isLowEnd: boolean;
  reducedMotion: boolean;
  canLive3D: boolean;
  canRenderPosters: boolean;
  pixelRatioCap: number;
  fallbackReason?: 'no-webgl' | 'low-end' | 'reduced-motion' | 'context-lost';
}

declare global {
  interface Window {
    __WE_BEAST_FORCE_FALLBACK__?: 'no-webgl' | 'low-end' | 'reduced-motion' | 'context-lost' | null;
  }
}

let cachedWebGlProbe: { hasWebGL: boolean; isSoftwareGl: boolean } | null = null;
let runtimeContextLost = false;

export function markBeastWebGlContextLost(lost: boolean): void {
  runtimeContextLost = lost;
}

function probeWebGL(): { hasWebGL: boolean; isSoftwareGl: boolean } {
  if (cachedWebGlProbe) return cachedWebGlProbe;
  if (typeof document === 'undefined') {
    return { hasWebGL: false, isSoftwareGl: false };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) as
        | WebGL2RenderingContext
        | null) ??
      (canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) as
        | WebGLRenderingContext
        | null) ??
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      cachedWebGlProbe = { hasWebGL: false, isSoftwareGl: false };
      return cachedWebGlProbe;
    }

    let isSoftwareGl = false;
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const unmaskedRenderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '') : '';
      const unmaskedVendor = ext ? String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) ?? '') : '';
      const rendererText = `${unmaskedVendor} ${unmaskedRenderer} ${String(
        gl.getParameter(gl.RENDERER) ?? ''
      )}`.toLowerCase();
      isSoftwareGl = /swiftshader|llvmpipe|software|mesa|microsoft basic render/i.test(rendererText);
    } catch {
      isSoftwareGl = false;
    }

    try {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Safe no-op
    }

    cachedWebGlProbe = { hasWebGL: true, isSoftwareGl };
    return cachedWebGlProbe;
  } catch {
    cachedWebGlProbe = { hasWebGL: false, isSoftwareGl: false };
    return cachedWebGlProbe;
  }
}

export function getBeastCapabilities(appReducedMotion = false): BeastCapabilities {
  if (typeof window === 'undefined') {
    return {
      hasWebGL: false,
      isSoftwareGl: false,
      isLowEnd: false,
      reducedMotion: appReducedMotion,
      canLive3D: false,
      canRenderPosters: false,
      pixelRatioCap: 1,
      fallbackReason: 'no-webgl',
    };
  }

  const forced = window.__WE_BEAST_FORCE_FALLBACK__;
  const osReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reducedMotion = Boolean(appReducedMotion || osReducedMotion || forced === 'reduced-motion');

  const nav = window.navigator as Navigator & { deviceMemory?: number };
  const memoryLow = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 1;
  const cpuLow = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2;
  const isLowEnd = Boolean(memoryLow || cpuLow || forced === 'low-end');

  if (forced === 'no-webgl') {
    return {
      hasWebGL: false,
      isSoftwareGl: false,
      isLowEnd,
      reducedMotion,
      canLive3D: false,
      canRenderPosters: false,
      pixelRatioCap: 1,
      fallbackReason: 'no-webgl',
    };
  }

  if (runtimeContextLost || forced === 'context-lost') {
    return {
      hasWebGL: true,
      isSoftwareGl: false,
      isLowEnd,
      reducedMotion,
      canLive3D: false,
      canRenderPosters: false,
      pixelRatioCap: 1,
      fallbackReason: 'context-lost',
    };
  }

  const probe = probeWebGL();
  if (!probe.hasWebGL) {
    return {
      hasWebGL: false,
      isSoftwareGl: false,
      isLowEnd,
      reducedMotion,
      canLive3D: false,
      canRenderPosters: false,
      pixelRatioCap: 1,
      fallbackReason: 'no-webgl',
    };
  }

  const dpr = typeof window.devicePixelRatio === 'number' ? window.devicePixelRatio : 1;
  const pixelRatioCap = probe.isSoftwareGl ? 1 : Math.min(2, Math.max(1, dpr));
  const fallbackReason = isLowEnd ? 'low-end' : undefined;

  return {
    hasWebGL: true,
    isSoftwareGl: probe.isSoftwareGl,
    isLowEnd,
    reducedMotion,
    canLive3D: !isLowEnd,
    canRenderPosters: true,
    pixelRatioCap,
    fallbackReason,
  };
}
