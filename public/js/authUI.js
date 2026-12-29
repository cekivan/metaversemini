// public/js/authUI.js - Giriş, Kayıt, Şifre Değiştirme ve Kimlik Doğrulama Arayüzü

window.selectedGender = 'male';
window.selectedRegisterGender = 'male';
window.selectedQuickSkin = '#ffd1a4';
window.selectedQuickHair = '#1e1b18';
window.isGuestSession = false;
let _guestMoneyNudgeShown = false;

function updateLoginPreviewName(val) {
    const tag = document.getElementById('loginAvatarNameTag');
    if (!tag) return;
    const clean = String(val || '').trim();
    tag.textContent = clean || (window.selectedRegisterGender === 'female' ? 'Yeni Oyuncu' : 'Oyuncu');
}

function selectQuickSkin(hex) {
    window.selectedQuickSkin = hex || '#ffd1a4';
    document.querySelectorAll('.mm-swatch-dot[data-skin]').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-skin') === window.selectedQuickSkin);
    });
    renderLoginAvatarPreview();
}

function selectQuickHair(hex) {
    window.selectedQuickHair = hex || '#1e1b18';
    document.querySelectorAll('.mm-swatch-dot[data-hair]').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-hair') === window.selectedQuickHair);
    });
    renderLoginAvatarPreview();
}

function renderLoginAvatarPreview() {
    const cv = document.getElementById('loginAvatarPreview');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 6, w * 0.5, h * 0.55, w * 0.65);
    bg.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
    bg.addColorStop(1, 'rgba(15, 23, 42, 0.05)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Zemin gölgesi
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h - 10, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const isFem = window.selectedRegisterGender === 'female';
    const k4cDef = (window.K4CAvatar && typeof window.K4CAvatar.defaults === 'function')
        ? window.K4CAvatar.defaults(isFem)
        : (isFem
            ? { hair: 'hair_long_waves', hat: 'none', shirt: 'shirt_classic', pants: 'skirt_pleated', shoes: 'boot_urban' }
            : { hair: 'hair_fade_quiff', hat: 'none', shirt: 'tee_street_04', pants: 'pants_cargo', shoes: 'sneaker_street' });
    const previewAv = {
        id: 'register_preview',
        model: 'k4c',
        k4c: k4cDef,
        gender: isFem ? 'female' : 'male',
        isFemale: isFem,
        skinColor: window.selectedQuickSkin || '#ffd1a4',
        hair: 'none',
        hairColor: window.selectedQuickHair || '#1e1b18',
        hat: 'none',
        face: 'none',
        shirt: null,
        shirtColor: 'original',
        color: null,
        pants: null,
        shoes: 'none',
        heldItem: 'none'
    };

    if (window.K4CAvatar && typeof window.K4CAvatar.draw === 'function') {
        if (!window.K4CAvatar.ready() && typeof window.K4CAvatar.load === 'function') {
            window.K4CAvatar.load().then(() => renderLoginAvatarPreview()).catch(() => {});
        }
        ctx.save();
        ctx.translate(w * 0.5, h - 18);
        ctx.scale(2.15, 2.15);
        try {
            window.K4CAvatar.draw(ctx, 0, 0, previewAv, 'down', false, 0, 0, false, true);
        } catch (_) {}
        ctx.restore();
    } else if (document.readyState !== 'complete') {
        // k4cBridge.js henüz yüklenmediyse kısa süre sonra tekrar dene
        setTimeout(renderLoginAvatarPreview, 150);
    } else if (typeof Karakter2Renderer !== 'undefined' && typeof Karakter2Renderer.draw === 'function') {
        ctx.save();
        ctx.translate(w * 0.5, h - 16);
        ctx.scale(2.15, 2.15);
        try {
            Karakter2Renderer.draw(ctx, 0, 0, { ...previewAv, model: 'karakter_2' }, 'down', false, 0, 0, false, false);
        } catch (_) {}
        ctx.restore();
    } else {
        // Renderer henüz yüklenmediyse kısa süre sonra tekrar dene
        setTimeout(renderLoginAvatarPreview, 200);
    }
}

window.updateLoginPreviewName = updateLoginPreviewName;
window.selectQuickSkin = selectQuickSkin;
window.selectQuickHair = selectQuickHair;
window.renderLoginAvatarPreview = renderLoginAvatarPreview;

if (typeof document !== 'undefined') {
    const bindClaimEnter = () => {
        ['claimUsernameInput', 'claimPasswordInput', 'claimPasswordConfirmInput'].forEach(id => {
            const el = document.getElementById(id);
            if (el && !el.dataset.enterBound) {
                el.dataset.enterBound = '1';
                el.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        submitClaimGuestAccount();
                    }
                });
            }
        });
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { bindClaimEnter(); });
    } else {
        bindClaimEnter();
    }
}

function switchAuthTab(tab) {
    const loginForm = document.getElementById('loginFormContainer');
    const registerForm = document.getElementById('registerFormContainer');
    const tabBtnLogin = document.getElementById('tabBtnLogin');
    const tabBtnRegister = document.getElementById('tabBtnRegister');
    const loginErr = document.getElementById('loginError');
    const regErr = document.getElementById('regError');

    if (loginErr) loginErr.style.display = 'none';
    if (regErr) regErr.style.display = 'none';

    if (tab === 'register') {
        if (loginForm) loginForm.style.display = 'none';
        if (registerForm) registerForm.style.display = 'block';
        if (tabBtnLogin) {
            tabBtnLogin.classList.remove('is-active-login');
            tabBtnLogin.style.background = '';
            tabBtnLogin.style.color = '';
        }
        if (tabBtnRegister) {
            tabBtnRegister.classList.add('is-active-reg');
            tabBtnRegister.style.background = '';
            tabBtnRegister.style.color = '';
        }
        const regName = document.getElementById('regUsernameInput');
        updateLoginPreviewName(regName ? regName.value : '');
        renderLoginAvatarPreview();
        if (regName) regName.focus();
    } else {
        if (registerForm) registerForm.style.display = 'none';
        if (loginForm) loginForm.style.display = 'block';
        if (tabBtnLogin) {
            tabBtnLogin.classList.add('is-active-login');
            tabBtnLogin.style.background = '';
            tabBtnLogin.style.color = '';
        }
        if (tabBtnRegister) {
            tabBtnRegister.classList.remove('is-active-reg');
            tabBtnRegister.style.background = '';
            tabBtnRegister.style.color = '';
        }
        const userInp = document.getElementById('usernameInput');
        if (userInp) userInp.focus();
    }
}

function selectRegisterGender(gender) {
    window.selectedRegisterGender = gender;
    window.selectedGender = gender;
    const btnMale = document.getElementById('regGenderBtnMale');
    const btnFemale = document.getElementById('regGenderBtnFemale');
    if (gender === 'female') {
        if (btnFemale) {
            btnFemale.style.border = '2px solid #ec4899';
            btnFemale.style.background = 'rgba(236, 72, 153, 0.25)';
            btnFemale.style.color = 'white';
        }
        if (btnMale) {
            btnMale.style.border = '2px solid rgba(255,255,255,0.15)';
            btnMale.style.background = 'rgba(15, 23, 42, 0.6)';
            btnMale.style.color = '#94a3b8';
        }
    } else {
        if (btnMale) {
            btnMale.style.border = '2px solid #38bdf8';
            btnMale.style.background = 'rgba(56, 189, 248, 0.25)';
            btnMale.style.color = 'white';
        }
        if (btnFemale) {
            btnFemale.style.border = '2px solid rgba(255,255,255,0.15)';
            btnFemale.style.background = 'rgba(15, 23, 42, 0.6)';
            btnFemale.style.color = '#94a3b8';
        }
    }
    renderLoginAvatarPreview();
}
function selectLoginGender(g) { selectRegisterGender(g); }

function attemptLogin() {
    let name = (document.getElementById('usernameInput')?.value || "").trim();
    let pass = (document.getElementById('passwordInput')?.value || "").trim();
    const err = document.getElementById('loginError');

    if (!name) {
        if (err) {
            err.innerHTML = "❌ Lütfen kullanıcı adınızı yazın!";
            err.style.display = 'block';
        }
        return;
    }
    if (pass.length < 3) {
        if (err) {
            err.innerHTML = "❌ Şifreniz en az 3 karakter olmalıdır!";
            err.style.display = 'block';
        }
        return;
    }
    if (err) err.style.display = 'none';
    if (window.SessionResume) window.SessionResume.remember(name, pass);
    if (window.socket) window.socket.emit('login', { name: name, pass: pass });
}

function attemptRegister() {
    let name = (document.getElementById('regUsernameInput')?.value || "").trim();
    let pass = (document.getElementById('regPasswordInput')?.value || "").trim();
    let passConfirm = (document.getElementById('regPasswordConfirmInput')?.value || "").trim();
    const err = document.getElementById('regError');

    if (!name || name.length < 2) {
        if (err) {
            err.innerHTML = "❌ Kullanıcı adı en az 2 karakter olmalıdır!";
            err.style.display = 'block';
        }
        return;
    }
    if (name.length > 20) {
        if (err) {
            err.innerHTML = "❌ Kullanıcı adı en fazla 20 karakter olabilir!";
            err.style.display = 'block';
        }
        return;
    }
    if (pass.length < 6) {
        if (err) {
            err.innerHTML = "❌ Şifre en az 6 karakter olmalıdır!";
            err.style.display = 'block';
        }
        return;
    }
    if (pass !== passConfirm) {
        if (err) {
            err.innerHTML = "❌ Şifreler eşleşmiyor! Lütfen iki şifreyi de aynı girin.";
            err.style.display = 'block';
        }
        return;
    }
    if (err) err.style.display = 'none';
    if (window.SessionResume) window.SessionResume.remember(name, pass);
    if (window.socket) {
        window.socket.emit('register', {
            name: name,
            pass: pass,
            gender: window.selectedRegisterGender || 'male',
            skinColor: window.selectedQuickSkin || '#ffd1a4',
            hairColor: window.selectedQuickHair || '#1e1b18'
        });
    }
}

function attemptGuestLogin() {
    const err = document.getElementById('loginError');
    if (err) err.style.display = 'none';
    if (window.socket) {
        window.socket.emit('guestLogin', {
            gender: window.selectedRegisterGender || 'male',
            skinColor: window.selectedQuickSkin || '#ffd1a4',
            hairColor: window.selectedQuickHair || '#1e1b18',
            token: window.SessionResume ? window.SessionResume.guestToken() : null
        });
    }
}

function openClaimGuestModal() {
    if (!window.isGuestSession) return;
    const modal = document.getElementById('claimGuestModal');
    const summary = document.getElementById('claimGuestSummaryText');
    const status = document.getElementById('claimGuestStatus');
    const uInp = document.getElementById('claimUsernameInput');
    const p1 = document.getElementById('claimPasswordInput');
    const p2 = document.getElementById('claimPasswordConfirmInput');

    if (uInp) uInp.value = '';
    if (p1) p1.value = '';
    if (p2) p2.value = '';
    if (status) { status.style.display = 'none'; status.innerHTML = ''; }

    const moneyText = document.getElementById('userMoneyDisplay')?.textContent || '1000';
    if (summary) {
        summary.innerHTML = `Şu anki <b>${moneyText} TL</b> bakiyen, eşyaların ve seviyen kaybolmasın. Kendine benzersiz bir <b>yeni nick</b> ve <b>şifre</b> belirle!`;
    }
    if (modal) {
        modal.style.display = 'flex';
        if (uInp) setTimeout(() => uInp.focus(), 60);
    }
}

function closeClaimGuestModal() {
    const modal = document.getElementById('claimGuestModal');
    if (modal) modal.style.display = 'none';
}

function showClaimGuestFeedback(ok, msg) {
    const status = document.getElementById('claimGuestStatus');
    if (!status) return;
    status.style.display = 'block';
    status.style.background = ok ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)';
    status.style.border = ok ? '1px solid #10b981' : '1px solid #ef4444';
    status.style.color = ok ? '#6ee7b7' : '#fca5a5';
    status.textContent = msg;
}

function submitClaimGuestAccount() {
    const name = (document.getElementById('claimUsernameInput')?.value || '').trim();
    const pass = (document.getElementById('claimPasswordInput')?.value || '').trim();
    const pass2 = (document.getElementById('claimPasswordConfirmInput')?.value || '').trim();

    if (name.length < 2 || name.length > 20) {
        showClaimGuestFeedback(false, '❌ Yeni kullanıcı adı 2-20 karakter arasında olmalıdır!');
        return;
    }
    if (pass.length < 6) {
        showClaimGuestFeedback(false, '❌ Şifren en az 6 karakter olmalıdır!');
        return;
    }
    if (pass !== pass2) {
        showClaimGuestFeedback(false, '❌ Şifreler eşleşmiyor!');
        return;
    }
    showClaimGuestFeedback(true, '⏳ Hesabın kontrol edilip kaydediliyor...');
    if (window.SessionResume) window.SessionResume.remember(name, pass);
    if (window.socket) {
        window.socket.emit('claimGuestAccount', { name, pass });
    }
}

function checkGuestMoneyNudge(currentMoney) {
    if (!window.isGuestSession || _guestMoneyNudgeShown) return;
    if (Number(currentMoney) >= 1150) {
        _guestMoneyNudgeShown = true;
        const btn = document.getElementById('mmGuestClaimBtn');
        if (btn) btn.classList.add('is-pulsing');
        if (typeof window.showFloatingToast === 'function') {
            window.showFloatingToast('💰 Paranı kaybetme! Üstteki "💾 Hesabı Kaydet" butonundan yeni nick & şifre belirle.');
        }
    }
}

window.attemptGuestLogin = attemptGuestLogin;
window.openClaimGuestModal = openClaimGuestModal;
window.closeClaimGuestModal = closeClaimGuestModal;
window.submitClaimGuestAccount = submitClaimGuestAccount;
window.checkGuestMoneyNudge = checkGuestMoneyNudge;

if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', (e) => {
        if (window.isGuestSession) {
            e.preventDefault();
            e.returnValue = 'Misafir oturumundasın! 5 dakika içinde dönmezsen kazandığın para ve eşyalar silinir.';
        }
    });
}

// Şifre Değiştirme Fonksiyonları (Oyun İçi)
function openChangePasswordModal() {
    const modal = document.getElementById('changePasswordModal');
    const oldP = document.getElementById('cpOldPassword');
    const newP = document.getElementById('cpNewPassword');
    const confirmP = document.getElementById('cpNewPasswordConfirm');
    const status = document.getElementById('changePasswordStatus');

    if (oldP) oldP.value = '';
    if (newP) newP.value = '';
    if (confirmP) confirmP.value = '';
    if (status) {
        status.style.display = 'none';
        status.innerHTML = '';
    }

    if (modal) {
        modal.style.display = 'flex';
        if (oldP) oldP.focus();
    }
}

function closeChangePasswordModal() {
    const modal = document.getElementById('changePasswordModal');
    if (modal) modal.style.display = 'none';
}

function submitChangePassword() {
    const oldP = (document.getElementById('cpOldPassword')?.value || "").trim();
    const newP = (document.getElementById('cpNewPassword')?.value || "").trim();
    const confirmP = (document.getElementById('cpNewPasswordConfirm')?.value || "").trim();
    const status = document.getElementById('changePasswordStatus');

    if (!oldP) {
        showPasswordChangeFeedback(false, "❌ Lütfen mevcut eski şifrenizi girin!");
        return;
    }
    if (newP.length < 6) {
        showPasswordChangeFeedback(false, "❌ Yeni şifre en az 6 karakter olmalıdır!");
        return;
    }
    if (newP === oldP) {
        showPasswordChangeFeedback(false, "❌ Yeni şifre eskisiyle aynı olamaz!");
        return;
    }
    if (newP !== confirmP) {
        showPasswordChangeFeedback(false, "❌ Yeni şifreler eşleşmiyor!");
        return;
    }

    if (status) {
        status.style.display = 'block';
        status.style.background = 'rgba(59, 130, 246, 0.2)';
        status.style.border = '1px solid #3b82f6';
        status.style.color = '#93c5fd';
        status.innerHTML = '⏳ Şifre güncelleniyor...';
    }

    if (window.SessionResume) window.SessionResume.remember(window.myUsername, newP);
    if (window.socket) window.socket.emit('changePassword', { oldPass: oldP, newPass: newP });
}

function showPasswordChangeFeedback(success, message) {
    const status = document.getElementById('changePasswordStatus');
    if (!status) return;
    status.style.display = 'block';
    if (success) {
        status.style.background = 'rgba(16, 185, 129, 0.2)';
        status.style.border = '1px solid #10b981';
        status.style.color = '#6ee7b7';
    } else {
        status.style.background = 'rgba(239, 68, 68, 0.2)';
        status.style.border = '1px solid #ef4444';
        status.style.color = '#fca5a5';
    }
    status.textContent = message || '';
}

// Socket Dinleyicileri
if (window.socket) {
    window.socket.on('loginFailed', (reason) => {
        const regContainer = document.getElementById('registerFormContainer');
        const isRegVisible = regContainer && regContainer.style.display !== 'none';
        const err = document.getElementById(isRegVisible ? 'regError' : 'loginError') || document.getElementById('loginError');
        if (err) {
            err.textContent = reason || "❌ Yanlış şifre!";
            err.style.display = 'block';
        } else {
            alert(reason);
        }
    });

    window.socket.on('registerFailed', (reason) => {
        const err = document.getElementById('regError');
        if (err) {
            err.textContent = reason || "❌ Kayıt başarısız!";
            err.style.display = 'block';
        } else {
            alert(reason);
        }
    });

    window.socket.on('guestClaimResult', (data) => {
        if (!data) return;
        showClaimGuestFeedback(!!data.success, data.message || '');
        if (data.success && data.username) {
            window.isGuestSession = false;
            window.myUsername = data.username;
            if (typeof myUsername !== 'undefined') {
                try { myUsername = data.username; } catch (_) {}
            }
            if (typeof players !== 'undefined' && typeof myId !== 'undefined' && players[myId]) {
                players[myId].name = data.username;
                players[myId].isGuest = false;
            }
            const btn = document.getElementById('mmGuestClaimBtn');
            if (btn) {
                btn.style.display = 'none';
                btn.classList.remove('is-pulsing');
            }
            if (window.HudShell && typeof window.HudShell.syncAll === 'function') {
                window.HudShell.syncAll();
            }
            if (window.playSound) {
                try { window.playSound('cash'); } catch (_) {}
            }
            setTimeout(() => closeClaimGuestModal(), 1500);
        }
    });

    window.socket.on('passwordChangeResult', (data) => {
        if (!data) return;
        showPasswordChangeFeedback(data.success, data.message);
        if (data.success) {
            const oldP = document.getElementById('cpOldPassword');
            const newP = document.getElementById('cpNewPassword');
            const confirmP = document.getElementById('cpNewPasswordConfirm');
            if (oldP) oldP.value = '';
            if (newP) newP.value = '';
            if (confirmP) confirmP.value = '';
            setTimeout(() => {
                closeChangePasswordModal();
            }, 1600);
        }
    });
}

// --- YENİ GÜNCELLEMELER (BETA v1.3) MODAL KONTROLLERİ ---
function openUpdatesModal() {
    const modal = document.getElementById('updatesModal');
    if (modal) {
        modal.style.display = 'flex';
        if (typeof playSound === 'function') {
            try { playSound('pop'); } catch (e) { }
        }
    }
}

function closeUpdatesModal() {
    const modal = document.getElementById('updatesModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

window.openUpdatesModal = openUpdatesModal;
window.closeUpdatesModal = closeUpdatesModal;

