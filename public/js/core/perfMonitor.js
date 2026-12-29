// public/js/core/perfMonitor.js - Hafif Geliştirici Performans Ölçeri (/perf veya Alt+P)
// Kapalıyken sıfır yük üretir; açıldığında FPS, kare süresi, bgCache, bellek ve sunucu ping/lag gösterir.
(function () {
    'use strict';

    const SAMPLES = 48;
    const frameTimes = new Float32Array(SAMPLES);
    let sampleIdx = 0;
    let sampleCount = 0;
    let panelEl = null;
    let refreshTimer = null;
    let lastRttMs = null;
    let lastServerLagMs = null;
    let active = false;

    function ensurePanel() {
        if (panelEl) return panelEl;
        const el = document.createElement('div');
        el.id = 'mmPerfMonitorHud';
        el.style.cssText = [
            'position:fixed',
            'top:10px',
            'left:50%',
            'transform:translateX(-50%)',
            'z-index:var(--z-perf, 60000)',
            'background:rgba(10,18,30,0.88)',
            'color:#e2e8f0',
            'border:1px solid rgba(56,189,248,0.45)',
            'border-radius:10px',
            'padding:7px 12px',
            'font:600 11px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace',
            'pointer-events:auto',
            'backdrop-filter:blur(8px)',
            'box-shadow:0 8px 24px rgba(0,0,0,0.45)',
            'display:none',
            'user-select:none',
            'white-space:nowrap'
        ].join(';');
        el.title = 'Kapatmak için tıkla veya /perf yaz';
        el.addEventListener('click', () => PerfMonitor.toggle(false));
        document.body.appendChild(el);
        panelEl = el;
        return el;
    }

    function computeStats() {
        if (sampleCount === 0) return { fps: 0, avgMs: 0, maxMs: 0 };
        let sum = 0;
        let max = 0;
        for (let i = 0; i < sampleCount; i++) {
            const v = frameTimes[i];
            sum += v;
            if (v > max) max = v;
        }
        const avgMs = sum / sampleCount;
        const fps = avgMs > 0 ? Math.min(240, Math.round(1000 / avgMs)) : 0;
        return { fps, avgMs, maxMs: max };
    }

    function updateOverlay() {
        if (!active || !panelEl) return;
        const { fps, avgMs, maxMs } = computeStats();
        const room = (typeof currentRoom !== 'undefined' && currentRoom) ? currentRoom : '-';
        const pCount = (typeof players !== 'undefined' && players) ? Object.keys(players).length : 0;
        const bgCount = (typeof bgCache !== 'undefined' && bgCache && bgCache.canvases) ? Object.keys(bgCache.canvases).length : '-';
        const dpr = (window.SharpCanvas && typeof window.SharpCanvas.scale === 'function') ? window.SharpCanvas.scale().toFixed(2) : (window.devicePixelRatio || 1).toFixed(2);
        let memStr = '';
        if (performance && performance.memory && performance.memory.usedJSHeapSize) {
            const mb = (performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1);
            memStr = ` | Heap:${mb}MB`;
        }
        const netStr = (lastRttMs !== null)
            ? ` | Ping:${lastRttMs}ms Lag:${lastServerLagMs ?? 0}ms`
            : '';

        const fpsColor = fps >= 50 ? '#4ade80' : (fps >= 30 ? '#facc15' : '#f87171');
        panelEl.textContent = '';
        const span = document.createElement('span');
        span.style.color = fpsColor;
        span.textContent = `FPS:${fps}`;
        panelEl.appendChild(span);
        panelEl.appendChild(document.createTextNode(
            ` (${avgMs.toFixed(1)}ms / max ${maxMs.toFixed(0)}ms) | Oda:${room}(${pCount}) | bg:${bgCount} | dpr:${dpr}${memStr}${netStr}`
        ));

        if (window.socket && window.socket.connected) {
            window.socket.emit('perfPing', { t: Date.now() });
        }
    }

    if (typeof window !== 'undefined' && window.socket) {
        window.socket.on('perfPong', (data) => {
            if (!data || typeof data.t !== 'number') return;
            lastRttMs = Math.max(0, Date.now() - data.t);
            lastServerLagMs = (typeof data.elLagMs === 'number') ? data.elLagMs : 0;
        });
    }

    const PerfMonitor = {
        get active() { return active; },
        recordFrame(dtMs) {
            if (!active || !Number.isFinite(dtMs) || dtMs <= 0) return;
            frameTimes[sampleIdx] = dtMs;
            sampleIdx = (sampleIdx + 1) % SAMPLES;
            if (sampleCount < SAMPLES) sampleCount++;
        },
        toggle(forceState) {
            const next = (typeof forceState === 'boolean') ? forceState : !active;
            active = next;
            const el = ensurePanel();
            if (active) {
                sampleIdx = 0;
                sampleCount = 0;
                el.style.display = 'block';
                updateOverlay();
                if (!refreshTimer) refreshTimer = setInterval(updateOverlay, 1000);
            } else {
                el.style.display = 'none';
                if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; }
            }
            return active;
        }
    };

    window.addEventListener('keydown', (e) => {
        if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'p' || e.key === 'P')) {
            e.preventDefault();
            PerfMonitor.toggle();
        }
    });

    window.PerfMonitor = PerfMonitor;
})();
