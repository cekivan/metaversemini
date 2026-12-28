// public/js/bazaar/bazaarQuests.js — Görevler penceresi: 7 günlük giriş ödülü şeridi + günün görevleri
// Ödül verisi dailyRewardClient.js'ten ('dailyReward:changed' olayı), görevler sunucudan ('dailyQuestsData') gelir.
(function () {
    'use strict';

    const QUEST_COLORS = {
        okey101_play: '#3b82f6',
        batak_play: '#ef4444',
        tavla_play: '#8b5cf6',
        drink_tea: '#f97316',
        go_fishing: '#06b6d4'
    };
    const CYCLE = 30;                 // ödül takvimi 30 günde başa döner
    const TL_PER_DAY = 500;           // dailyRewardHandler.js ile aynı: gün x 500 TL ve gün x 1 elmas

    let quests = null;

    const $ = (id) => document.getElementById(id);
    const tl = (n) => Number(n || 0).toLocaleString('tr-TR') + ' TL';
    const esc = (s) => (typeof window.escapeHtml === 'function') ? window.escapeHtml(s) : String(s || '').replace(/[&<>"']/g, '');
    const getReward = () => (window.DailyRewardClient && window.DailyRewardClient.getStatus) ? window.DailyRewardClient.getStatus() : null;

    // Başlıklar sunucudan "🀄 101 Okey Partisi" biçiminde gelir; simge ayrı gösterilir
    function splitTitle(title) {
        const m = String(title || '').match(/^(\p{Extended_Pictographic}\uFE0F?|\S*[^\w\s\p{L}]\S*)\s+(.*)$/u);
        return m ? { icon: m[1], text: m[2] } : { icon: '🎯', text: String(title || '') };
    }

    function rewardStrip(st) {
        if (!st) return '';
        const today = st.canClaim ? (st.hardReset ? 1 : (st.nextDay || 1)) : (st.currentDay || 1);
        const start = Math.min(CYCLE - 6, Math.floor((today - 1) / 7) * 7 + 1);
        const days = Array.from({ length: 7 }, (_, i) => start + i).map((d) => {
            const taken = d < today || (d === today && !st.canClaim);
            const icon = taken ? '✅' : (d % 7 === 0 || d === CYCLE ? '🧰' : '🎁');
            const cls = taken ? 'is-past' : (d === today ? 'is-today' : '');
            return `<div class="${cls}"><small>${d === today ? 'Bugün' : d + '. gün'}</small><i>${icon}</i><b>${(d * TL_PER_DAY).toLocaleString('tr-TR')}</b></div>`;
        }).join('');
        let action;
        if (!st.canClaim) {
            const next = st.nextDay || (today % CYCLE) + 1;
            action = `<span class="bz-gos">Yarın: ${tl(next * TL_PER_DAY)} + ${next} 💎</span>`;
        } else if (st.isStreakBroken && st.canFreeze && !st.hardReset) {
            // Seri bozulmuş: korumak mı, baştan başlamak mı — seçim günlük ödül penceresinde yapılır
            action = '<button type="button" class="bz-goal2 sr" onclick="window.DailyRewardClient.openModal()">Serin bozuldu <br>Seç ve al</button>';
        } else {
            action = `<button type="button" class="bz-goal2 sr dr-btn-claim" onclick="window.DailyRewardClient.claim(false)">${tl(today * TL_PER_DAY)} <br>+ ${today} 💎 al</button>`;
        }
        return `<div class="bz-goh"><div class="bz-gun">${days}</div>${action}</div>`;
    }

    function questCard(q) {
        const t = splitTitle(q.title);
        const done = q.current >= q.target;
        const cls = q.claimed ? 'a' : (done ? 'h' : '');
        const action = (done && !q.claimed)
            ? `<button type="button" class="bz-goal2" onclick="claimDailyQuest('${esc(q.id)}')" aria-label="${esc(t.text)} ödülünü al">🎁 <span>Ödülü </span>Al</button>`
            : `<span class="bz-gos">${q.claimed ? '✅ Alındı' : q.current + ' / ' + q.target}</span>`;
        return `<div class="bz-gor2 ${cls}" style="--g:${QUEST_COLORS[q.id] || '#10b981'}"><i>${esc(t.icon)}</i><div><b>${esc(t.text)}</b><p>${esc(q.desc)}</p></div><em>+${Number(q.reward).toLocaleString('tr-TR')} TL</em>${action}</div>`;
    }

    function render() {
        const strip = $('dailyRewardStrip'), list = $('dailyQuestsContainer'), sum = $('dailyQuestsSummary');
        if (strip) strip.innerHTML = rewardStrip(getReward());
        if (!list || !quests) return;
        if (sum) sum.textContent = `Bugün ${quests.filter((q) => q.current >= q.target).length}/${quests.length} tamam · her gece yenilenir`;
        list.innerHTML = quests.length ? quests.map(questCard).join('') : '<p class="bz-gor-empty">Bugün için görev yok.</p>';
    }

    // Görevler düğmesindeki nokta: alınacak ödül var mı?
    function syncDot() {
        const dot = $('mmQuestBadge');
        if (!dot) return;
        const st = getReward();
        const ready = !!(st && st.canClaim) || (quests || []).some((q) => q.current >= q.target && !q.claimed);
        dot.style.display = ready ? 'block' : 'none';
        const btn = $('mmTasksBtn');
        if (btn) btn.title = ready ? 'Görevler · alınacak ödülün var' : 'Görevler';
    }

    function refresh() { render(); syncDot(); }

    function bind() {
        if (!window.socket) { setTimeout(bind, 100); return; }
        window.socket.on('dailyQuestsData', (list) => { quests = Array.isArray(list) ? list : []; refresh(); });
        window.addEventListener('dailyReward:changed', refresh);
    }
    bind();

    window.BazaarQuests = { refresh };
})();
