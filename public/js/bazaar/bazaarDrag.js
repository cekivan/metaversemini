// public/js/bazaar/bazaarDrag.js — Çarşı arayüzü: ortada açılan pencereleri masaüstünde başlığından taşır.
// Telefonda pencereler yerinde durur; parmakla kaydırmayla karışmasın diye taşınmaz.
(function () {
    'use strict';

    const KEEP = 60;          // pencerenin ekranda kalması gereken payı
    const cards = new Map();  // kart kimliği -> { x, y }

    const canDrag = () => document.body.classList.contains('bz-desk');

    function place(id) {
        const card = document.getElementById(id), at = cards.get(id);
        if (card && at) card.style.transform = canDrag() && (at.x || at.y) ? `translate(${at.x}px, ${at.y}px)` : '';
    }

    function attach(cardId, headerId) {
        if (cards.has(cardId)) return;
        const card = document.getElementById(cardId), header = document.getElementById(headerId);
        if (!card || !header) return;
        const at = { x: 0, y: 0 };
        cards.set(cardId, at);
        let from = null;
        header.addEventListener('pointerdown', (e) => {
            if (!canDrag() || e.button || e.target.closest('button')) return;
            const r = card.getBoundingClientRect();
            from = { px: e.clientX, py: e.clientY, x: at.x, y: at.y, left: r.left - at.x, top: r.top - at.y, w: r.width };
            header.setPointerCapture(e.pointerId);
            e.preventDefault();
        });
        header.addEventListener('pointermove', (e) => {
            if (!from) return;
            const x = from.x + e.clientX - from.px, y = from.y + e.clientY - from.py;
            at.x = Math.max(KEEP - from.left - from.w, Math.min(window.innerWidth - KEEP - from.left, x));
            at.y = Math.max(4 - from.top, Math.min(window.innerHeight - 44 - from.top, y));
            place(cardId);
        });
        const stop = () => { from = null; };
        header.addEventListener('pointerup', stop);
        header.addEventListener('pointercancel', stop);
    }

    // Pencere her açıldığında yeniden ortada durur
    function center(cardId) {
        const at = cards.get(cardId);
        if (!at) return;
        at.x = at.y = 0;
        place(cardId);
    }

    window.addEventListener('bazaar:layout', () => cards.forEach((at, id) => place(id)));
    window.BazaarDrag = { attach, center };
})();
