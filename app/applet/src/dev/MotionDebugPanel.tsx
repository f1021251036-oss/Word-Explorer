import { useEffect, useState, useRef } from 'react';
import { getMotion, useMotion, type MotionMode } from '../ui/motion/motionPolicy';
import { getActiveLenis } from '../utils/lenisScroll';
import { FlipCard } from '../ui/FlipCard';

export const BUILD_TIMESTAMP = '2026-11-30T08:17:00Z';
export const BUILD_VERSION = 'v2.4.0-mobile-motion';

export function MotionDebugPanel() {
  const [active, setActive] = useState(false);
  const [collapsed, setCollapsed] = useState(true);
  const [swStatus, setSwStatus] = useState<string>('checking...');
  const [cacheNames, setCacheNames] = useState<string[]>([]);
  const [scrollVal, setScrollVal] = useState<number>(0);
  const [animCount, setAnimCount] = useState<number>(0);
  const [testResult, setTestResult] = useState<string>('Belum ada tes');
  const [testFlipState, setTestFlipState] = useState(false);
  const [reportCopied, setReportCopied] = useState(false);
  const testBoxRef = useRef<HTMLDivElement>(null);

  const motion = useMotion();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const hasDebugParam = params.get('debug') === '1';
    if (hasDebugParam) {
      try {
        sessionStorage.setItem('we_debug_active', '1');
      } catch {}
    }
    const storedDebug = sessionStorage.getItem('we_debug_active') === '1';
    if (hasDebugParam || storedDebug) {
      setActive(true);
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (!reg) {
          setSwStatus('Tidak terdaftar');
        } else {
          setSwStatus(reg.active ? 'Active' : reg.installing ? 'Installing' : 'Waiting');
        }
      }).catch(() => setSwStatus('Error checking SW'));
    } else {
      setSwStatus('Tidak didukung');
    }

    if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
      caches.keys().then((keys) => setCacheNames(keys)).catch(() => {});
    }

    const interval = window.setInterval(() => {
      setAnimCount(typeof document !== 'undefined' && typeof document.getAnimations === 'function' ? document.getAnimations().length : 0);
      const lenis = getActiveLenis();
      if (lenis) {
        setScrollVal(Math.round(lenis.scroll));
      } else if (typeof window !== 'undefined') {
        setScrollVal(Math.round(window.scrollY || window.pageYOffset));
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [active]);

  if (!active) return null;

  const matchMediaInfo = (query: string) => {
    try {
      return window.matchMedia(query).matches ? 'YA' : 'TIDAK';
    } catch {
      return 'N/A';
    }
  };

  const webglSupport = (() => {
    try {
      const canvas = document.createElement('canvas');
      return Boolean(canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) ? 'YA' : 'TIDAK';
    } catch {
      return 'TIDAK';
    }
  })();

  const waapiSupport = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function' ? 'YA' : 'TIDAK';
  const preserve3dSupport = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('transform-style', 'preserve-3d') ? 'YA' : 'TIDAK';
  const backfaceSupport = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('backface-visibility', 'hidden') ? 'YA' : 'TIDAK';
  const pointerEventSupport = typeof window !== 'undefined' && 'PointerEvent' in window ? 'YA' : 'TIDAK';

  const lenisInstance = getActiveLenis();

  const generateReportText = () => {
    return [
      `--- WORD EXPLORER MOTION DEBUG REPORT ---`,
      `Build: ${BUILD_VERSION} (${BUILD_TIMESTAMP})`,
      `Motion Mode: ${motion.mode} | Enabled: ${motion.enabled} | Reduced: ${motion.reduced}`,
      `Reason: ${motion.reason}`,
      `System Reduced Motion: ${motion.systemReduced}`,
      `Viewport: ${window.innerWidth}x${window.innerHeight} dpr=${window.devicePixelRatio}`,
      `TouchPoints: ${navigator.maxTouchPoints} | HW Concurrency: ${navigator.hardwareConcurrency ?? 'N/A'}`,
      `Memory: ${(navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 'N/A'} GB`,
      `UserAgent: ${navigator.userAgent}`,
      `SW Status: ${swStatus} | Caches: ${cacheNames.join(', ') || 'none'}`,
      `Support: WAAPI=${waapiSupport}, WebGL=${webglSupport}, 3D=${preserve3dSupport}, Backface=${backfaceSupport}, PointerEvent=${pointerEventSupport}`,
      `MediaQueries: reduce=${matchMediaInfo('(prefers-reduced-motion: reduce)')}, hover=${matchMediaInfo('(hover: hover)')}, fine=${matchMediaInfo('(pointer: fine)')}, coarse=${matchMediaInfo('(pointer: coarse)')}`,
      `Lenis: active=${Boolean(lenisInstance)}, scroll=${scrollVal}`,
      `Active Document Animations: ${animCount}`,
      `-----------------------------------------`,
    ].join('\n');
  };

  const handleTestWaapi = () => {
    if (!testBoxRef.current || typeof testBoxRef.current.animate !== 'function') {
        setTestResult('WAAPI tidak didukung pada elemen ini.');
      return;
    }
    try {
      const anim = testBoxRef.current.animate(
        [{ transform: 'translateX(0px) rotate(0deg)' }, { transform: 'translateX(120px) rotate(360deg)' }],
        { duration: 600, easing: 'ease-out' }
      );
      anim.onfinish = () => setTestResult('Tes WAAPI Sukses!');
      anim.oncancel = () => setTestResult('Tes WAAPI Dibatalkan.');
    } catch (err) {
      setTestResult(`Tes WAAPI Gagal: ${err}`);
    }
  };

  const handleTestCss = () => {
    if (!testBoxRef.current) return;
    const box = testBoxRef.current;
    box.style.transition = 'transform 500ms ease-out';
    box.style.transform = 'translateY(-40px)';
    const handleTransitionEnd = () => {
      box.removeEventListener('transitionend', handleTransitionEnd);
      box.style.transition = '';
      box.style.transform = '';
      setTestResult('Tes CSS Transition Sukses!');
    };
    box.addEventListener('transitionend', handleTransitionEnd);
  };

  const handleCopyReport = async () => {
    const text = generateReportText();
    try {
      await navigator.clipboard.writeText(text);
      setReportCopied(true);
      window.setTimeout(() => setReportCopied(false), 2500);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setReportCopied(true);
        window.setTimeout(() => setReportCopied(false), 2500);
      } catch {
        setTestResult('Gagal menyalin laporan ke clipboard.');
      }
      document.body.removeChild(ta);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 99999,
        background: '#15370DEE',
        color: '#FFF2B4',
        fontFamily: 'monospace',
        fontSize: '11px',
        borderTop: '2px solid #E5CD82',
        boxShadow: '0 -4px 16px rgba(0,0,0,0.4)',
        padding: collapsed ? '6px 12px' : '12px',
        maxHeight: collapsed ? '40px' : '65vh',
        overflowY: collapsed ? 'hidden' : 'auto',
        transition: 'max-height 0.25s ease',
        pointerEvents: 'auto',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ background: '#728E6D', color: '#fff', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
            DEBUG
          </span>
          <span>
            Motion: <strong>{motion.mode.toUpperCase()}</strong> ({motion.enabled ? 'Aktif' : 'Mati'}) | Anim: {animCount}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            style={{ background: '#E5CD82', color: '#15370D', border: 'none', padding: '2px 8px', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            {collapsed ? 'Buka' : 'Tutup'}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div>
            <strong>Build:</strong> {BUILD_VERSION} ({BUILD_TIMESTAMP}) | <strong>SW:</strong> {swStatus} | <strong>Caches:</strong> {cacheNames.join(', ') || 'none'}
          </div>
          <div>
            <strong>Viewport:</strong> {window.innerWidth}x{window.innerHeight} | <strong>TouchPoints:</strong> {navigator.maxTouchPoints} | <strong>WebGL:</strong> {webglSupport}
          </div>
          <div>
            <strong>Support:</strong> WAAPI={waapiSupport} | 3D={preserve3dSupport} | Backface={backfaceSupport} | PointerEv={pointerEventSupport}
          </div>
          <div>
            <strong>Media Queries:</strong> reduce={matchMediaInfo('(prefers-reduced-motion: reduce)')} | hover={matchMediaInfo('(hover: hover)')} | fine={matchMediaInfo('(pointer: fine)')} | coarse={matchMediaInfo('(pointer: coarse)')}
          </div>
          <div>
            <strong>Lenis:</strong> active={Boolean(lenisInstance)}, scroll={scrollVal}
          </div>
          <div style={{ background: 'rgba(0,0,0,0.3)', padding: '6px', borderRadius: '4px' }}>
            <strong>Keputusan & Alasan:</strong> {motion.reason}
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
            <button type="button" onClick={handleTestWaapi} style={{ background: '#728E6D', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }}>
              Tes WAAPI
            </button>
            <button type="button" onClick={handleTestCss} style={{ background: '#728E6D', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }}>
              Tes CSS Transition
            </button>
            <button type="button" onClick={() => setTestFlipState(!testFlipState)} style={{ background: '#728E6D', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }}>
              Tes Flip
            </button>
            <button type="button" onClick={handleCopyReport} style={{ background: '#E5CD82', color: '#15370D', border: 'none', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>
              {reportCopied ? 'Berhasil Disalin!' : 'Salin Laporan'}
            </button>
            <button type="button" onClick={() => motion.setMode(motion.mode === 'on' ? 'auto' : motion.mode === 'auto' ? 'off' : 'on')} style={{ background: '#FFF2B4', color: '#15370D', border: 'none', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>
              Ganti Mode: {motion.mode}
            </button>
          </div>

          <div>
            <strong>Hasil Tes:</strong> {testResult}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
            <div
              ref={testBoxRef}
              style={{
                width: '36px',
                height: '36px',
                background: '#E5CD82',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#15370D',
                fontWeight: 'bold',
              }}
            >
              Box
            </div>
            <div style={{ width: '120px', height: '40px' }}>
              <FlipCard
                flipped={testFlipState}
                onTap={() => setTestFlipState(!testFlipState)}
                front={<span style={{ color: '#15370D', fontSize: '10px' }}>Depan</span>}
                back={<span style={{ color: '#15370D', fontSize: '10px' }}>Belakang</span>}
                ariaLabel="Test Flip Card"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
