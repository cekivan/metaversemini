const AudioContextClass = (typeof window !== 'undefined') ? (window.AudioContext || window.webkitAudioContext) : null;
const audioCtx = AudioContextClass ? new AudioContextClass() : null;
if (typeof window !== 'undefined') {
    window.audioCtx = audioCtx;
}

// Ana Ses Düzeyi Yöneticisi (Settings Paneli ile Senkron)
const sfxGainNode = audioCtx ? audioCtx.createGain() : null;
if (sfxGainNode && audioCtx) sfxGainNode.connect(audioCtx.destination);

const musicGainNode = audioCtx ? audioCtx.createGain() : null;
if (musicGainNode && audioCtx) musicGainNode.connect(audioCtx.destination);

if (typeof window !== 'undefined') {
    window.sfxGainNode = sfxGainNode;
    window.musicGainNode = musicGainNode;
}

let sfxVolume = parseFloat((typeof localStorage !== 'undefined' ? localStorage.getItem('mm_sfxVolume') : null) ?? '0.8');
let musicVolume = parseFloat((typeof localStorage !== 'undefined' ? localStorage.getItem('mm_musicVolume') : null) ?? '0.7');
if (sfxGainNode && audioCtx) sfxGainNode.gain.setValueAtTime(sfxVolume, audioCtx.currentTime);
if (musicGainNode && audioCtx) musicGainNode.gain.setValueAtTime(musicVolume, audioCtx.currentTime);

function setSfxVolume(val) {
    sfxVolume = Math.max(0, Math.min(1, val));
    localStorage.setItem('mm_sfxVolume', sfxVolume);
    if (sfxGainNode) sfxGainNode.gain.setValueAtTime(sfxVolume, audioCtx.currentTime);
}
window.setSfxVolume = setSfxVolume;

function setMusicVolume(val) {
    musicVolume = Math.max(0, Math.min(1, val));
    localStorage.setItem('mm_musicVolume', musicVolume);
    if (musicGainNode) musicGainNode.gain.setValueAtTime(musicVolume, audioCtx.currentTime);
}
window.setMusicVolume = setMusicVolume;

window.getAudioSettings = () => ({ sfx: sfxVolume, music: musicVolume });

// Pre-generated SFX Noise Buffers (Performans & Sıfır GC Havuzlama)
let cardNoiseBuffer = null;
let splashNoiseBuffer = null;
let sandNoiseBuffer = null;

function initNoiseBuffers() {
    if (!audioCtx) return;
    try {
        let sampleRate = audioCtx.sampleRate || 44100;
        // Kart hışırtısı tamponu (0.08s)
        let cSize = Math.floor(sampleRate * 0.08);
        cardNoiseBuffer = audioCtx.createBuffer(1, cSize, sampleRate);
        if (cardNoiseBuffer && typeof cardNoiseBuffer.getChannelData === 'function') {
            let cData = cardNoiseBuffer.getChannelData(0);
            if (cData) {
                for (let i = 0; i < cSize; i++) {
                    cData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (cSize * 0.3));
                }
            }
        }

        // Su şapırtısı tamponu (0.22s)
        let sSize = Math.floor(sampleRate * 0.22);
        splashNoiseBuffer = audioCtx.createBuffer(1, sSize, sampleRate);
        if (splashNoiseBuffer && typeof splashNoiseBuffer.getChannelData === 'function') {
            let sData = splashNoiseBuffer.getChannelData(0);
            if (sData) {
                for (let i = 0; i < sSize; i++) {
                    sData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sSize * 0.35));
                }
            }
        }

        // Sahil kumu granüler ezilme tamponu (0.17s) - Gerçekçi kuru kum sürtünmesi
        let sandSize = Math.floor(sampleRate * 0.17);
        sandNoiseBuffer = audioCtx.createBuffer(1, sandSize, sampleRate);
        if (sandNoiseBuffer && typeof sandNoiseBuffer.getChannelData === 'function') {
            let sndData = sandNoiseBuffer.getChannelData(0);
            if (sndData) {
                let lastB = 0;
                for (let i = 0; i < sandSize; i++) {
                    // Brown/Pink gürültü entegrasyonu (tok kum dokusu)
                    let white = Math.random() * 2 - 1;
                    lastB = (lastB + 0.05 * white) / 1.05;
                    // Mikro-kum tanecik kırılmaları (Granular sand crunch)
                    let grain = (Math.random() < 0.14) ? (Math.random() * 1.6 - 0.8) : 0;
                    // Ayak basma ve kum kayma sönümlemesi
                    let env = Math.sin((i / sandSize) * Math.PI) * Math.exp(-i / (sandSize * 0.7));
                    sndData[i] = (lastB * 2.6 + grain * 0.4) * env;
                }
            }
        }
    } catch (e) {
        console.warn("Noise buffer havuzlama uyarısı:", e);
    }
}
try { initNoiseBuffers(); } catch (_) {}

// Nostaljik Gramofon Melodi Döngüsü
let gramophoneLoopInterval = null;
let isGramophonePlaying = false;

function playGramophoneMusic() {
    if (isGramophonePlaying) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    isGramophonePlaying = true;

    // Nostaljik Retro Melodi Notaları (Frekanslar ve Vuruşlar)
    const melodyNotes = [
        392.00, 440.00, 523.25, 587.33, 659.25, 587.33, 523.25, 440.00,
        349.23, 392.00, 440.00, 523.25, 587.33, 523.25, 440.00, 392.00,
        329.63, 392.00, 440.00, 523.25, 659.25, 783.99, 659.25, 523.25,
        587.33, 659.25, 587.33, 523.25, 440.00, 392.00, 329.63, 261.63
    ];
    let noteIdx = 0;

    function playNextNote() {
        if (!isGramophonePlaying) return;
        let freq = melodyNotes[noteIdx % melodyNotes.length];
        noteIdx++;

        let now = audioCtx.currentTime;
        let osc = audioCtx.createOscillator();
        let gain = audioCtx.createGain();

        // Hafif nostaljik plak/müzik kutusu tınısı (warm sine + slight vibrato)
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

        osc.connect(gain);
        gain.connect(musicGainNode);

        osc.start(now);
        osc.stop(now + 0.40);
    }

    playNextNote();
    gramophoneLoopInterval = setInterval(playNextNote, 240);
}
window.playGramophoneMusic = playGramophoneMusic;

function stopGramophoneMusic() {
    isGramophonePlaying = false;
    if (gramophoneLoopInterval) {
        clearInterval(gramophoneLoopInterval);
        gramophoneLoopInterval = null;
    }
}
window.stopGramophoneMusic = stopGramophoneMusic;

// Kullanıcı etkileşiminde (tıklama/tuş) AudioContext'i otomatik uyandırma
const unlockAudio = () => {
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
};
['click', 'keydown', 'touchstart'].forEach(evt => window.addEventListener(evt, unlockAudio, { once: true, passive: true }));

// Kodda çağrılan ama kendi sentezi olmayan sesler en yakın mevcut sese bağlanır
const SOUND_ALIASES = { notification: 'turn', cheer: 'fanfare', boo: 'lose', squish: 'splash', cash: 'coins', denied: 'error' };

function playSound(type, param) {
    if (!audioCtx) return;
    type = SOUND_ALIASES[type] || type;
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const now = audioCtx.currentTime;

    try {
        if (type === 'footstep') {
            // Zemin Türüne Göre Akıllı Adım Sesi (Asfalt/Taş, Ahşap İskele/Parke, Sahil Kumu, Çimen, Su)
            if (!cardNoiseBuffer || !splashNoiseBuffer) {
                try { initNoiseBuffers(); } catch (_) {}
            }

            const surface = (param && typeof param === 'object' && param.surface) ? param.surface : (typeof param === 'string' ? param : 'solid');
            const isSprinting = !!(param && param.isSprinting);
            const pitchMult = isSprinting ? 1.15 : 1.0;
            const volMult = isSprinting ? 1.25 : 1.0;

            if (surface === 'wood') {
                // Tok ahşap iskele / kafe parke rezonans tıkırtısı (Resonant hollow wood tap)
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                let filter = audioCtx.createBiquadFilter();

                filter.type = 'bandpass';
                filter.frequency.setValueAtTime((440 + Math.random() * 40) * pitchMult, now);
                filter.Q.setValueAtTime(5.5, now);

                osc.type = 'triangle';
                osc.frequency.setValueAtTime((150 + Math.random() * 20) * pitchMult, now);
                osc.frequency.exponentialRampToValueAtTime(65 * pitchMult, now + 0.045);

                gain.gain.setValueAtTime(0.08 * volMult, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

                osc.connect(filter);
                filter.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now);
                osc.stop(now + 0.05);

                // Ekstra ahşap yüzey mikro-tıkırtı transienti
                if (cardNoiseBuffer) {
                    let noise = audioCtx.createBufferSource();
                    noise.buffer = cardNoiseBuffer;
                    let nFilter = audioCtx.createBiquadFilter();
                    nFilter.type = 'bandpass';
                    nFilter.frequency.setValueAtTime(900 * pitchMult, now);
                    nFilter.Q.setValueAtTime(3.0, now);

                    let nGain = audioCtx.createGain();
                    nGain.gain.setValueAtTime(0.035 * volMult, now);
                    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

                    noise.connect(nFilter);
                    nFilter.connect(nGain);
                    nGain.connect(sfxGainNode);
                    noise.start(now);
                    noise.stop(now + 0.03);
                }
            } else if (surface === 'sand') {
                // Gerçekçi Kuru Sahil Kumu Ezilme & Hışırtı Sesi (Granular Beach Sand Step)
                if (!sandNoiseBuffer) {
                    try { initNoiseBuffers(); } catch (_) {}
                }

                if (sandNoiseBuffer) {
                    let noise = audioCtx.createBufferSource();
                    noise.buffer = sandNoiseBuffer;
                    // Her adımda hafif ton varyasyonu (Doğal kum çeşitliliği)
                    noise.playbackRate.setValueAtTime(0.92 + Math.random() * 0.16, now);

                    // Sıcak, tok kum sürtünme filtresi (950Hz - 1300Hz aralığında organik kum sürtünmesi)
                    let bandFilter = audioCtx.createBiquadFilter();
                    bandFilter.type = 'bandpass';
                    bandFilter.frequency.setValueAtTime((1050 + Math.random() * 150) * pitchMult, now);
                    bandFilter.Q.setValueAtTime(1.8, now);

                    // Yüksek frekans tıslamalarını törpüleyen yumuşatıcı
                    let lowFilter = audioCtx.createBiquadFilter();
                    lowFilter.type = 'lowpass';
                    lowFilter.frequency.setValueAtTime(2200, now);

                    let gain = audioCtx.createGain();
                    gain.gain.setValueAtTime(0.12 * volMult, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

                    noise.connect(bandFilter);
                    bandFilter.connect(lowFilter);
                    lowFilter.connect(gain);
                    gain.connect(sfxGainNode);
                    noise.start(now);
                    noise.stop(now + 0.15);
                }

                // Ayağın kuma gömülme / çökme dip rezonansı (Boğuk "tuhff" sürtünmesi)
                let sinkOsc = audioCtx.createOscillator();
                let sinkGain = audioCtx.createGain();
                sinkOsc.type = 'sine';
                sinkOsc.frequency.setValueAtTime(58 * pitchMult, now);
                sinkOsc.frequency.exponentialRampToValueAtTime(28, now + 0.07);

                sinkGain.gain.setValueAtTime(0.045 * volMult, now);
                sinkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

                sinkOsc.connect(sinkGain);
                sinkGain.connect(sfxGainNode);
                sinkOsc.start(now);
                sinkOsc.stop(now + 0.08);
            } else if (surface === 'water') {
                // Sığ su şıpırtısı / küçük su sıçraması (Shallow water slosh & mini splash)
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                let filter = audioCtx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(650 * pitchMult, now);

                osc.type = 'sine';
                osc.frequency.setValueAtTime((260 + Math.random() * 40) * pitchMult, now);
                osc.frequency.exponentialRampToValueAtTime(75 * pitchMult, now + 0.06);

                gain.gain.setValueAtTime(0.07 * volMult, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

                osc.connect(filter);
                filter.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now);
                osc.stop(now + 0.065);

                if (splashNoiseBuffer) {
                    let noise = audioCtx.createBufferSource();
                    noise.buffer = splashNoiseBuffer;
                    let nFilter = audioCtx.createBiquadFilter();
                    nFilter.type = 'bandpass';
                    nFilter.frequency.setValueAtTime(1400 * pitchMult, now);
                    nFilter.Q.setValueAtTime(2.0, now);

                    let nGain = audioCtx.createGain();
                    nGain.gain.setValueAtTime(0.04 * volMult, now);
                    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

                    noise.connect(nFilter);
                    nFilter.connect(nGain);
                    nGain.connect(sfxGainNode);
                    noise.start(now);
                    noise.stop(now + 0.05);
                }
            } else if (surface === 'grass') {
                // Bahçe / park çimen ezilmesi (Organic grass rustle & soft muffled step)
                if (cardNoiseBuffer) {
                    let noise = audioCtx.createBufferSource();
                    noise.buffer = cardNoiseBuffer;
                    let filter = audioCtx.createBiquadFilter();
                    filter.type = 'bandpass';
                    filter.frequency.setValueAtTime((1350 + Math.random() * 150) * pitchMult, now);
                    filter.Q.setValueAtTime(2.2, now);

                    let gain = audioCtx.createGain();
                    gain.gain.setValueAtTime(0.06 * volMult, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

                    noise.connect(filter);
                    filter.connect(gain);
                    gain.connect(sfxGainNode);
                    noise.start(now);
                    noise.stop(now + 0.055);
                }
                // Boğuk zemin dokunuşu
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(65 * pitchMult, now);
                osc.frequency.exponentialRampToValueAtTime(32, now + 0.035);
                gain.gain.setValueAtTime(0.025 * volMult, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now);
                osc.stop(now + 0.04);
            } else {
                // 'solid': Asfalt / Taş / Beton / Cadde ayakkabı tabanı tıkırtısı
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime((105 + Math.random() * 25) * pitchMult, now);
                osc.frequency.exponentialRampToValueAtTime(42 * pitchMult, now + 0.035);

                gain.gain.setValueAtTime(0.065 * volMult, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now);
                osc.stop(now + 0.04);

                // Sneaker taban sert vuruş click transienti
                if (cardNoiseBuffer) {
                    let noise = audioCtx.createBufferSource();
                    noise.buffer = cardNoiseBuffer;
                    let filter = audioCtx.createBiquadFilter();
                    filter.type = 'bandpass';
                    filter.frequency.setValueAtTime(1100 * pitchMult, now);
                    filter.Q.setValueAtTime(3.2, now);

                    let nGain = audioCtx.createGain();
                    nGain.gain.setValueAtTime(0.03 * volMult, now);
                    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

                    noise.connect(filter);
                    filter.connect(nGain);
                    nGain.connect(sfxGainNode);
                    noise.start(now);
                    noise.stop(now + 0.025);
                }
            }
        }
        else if (type === 'waterPaddle') {
            // Su şıpırtısı / kürek / kuğu pedalı sesi
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            let filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(500, now);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(130 + Math.random() * 25, now);
            osc.frequency.exponentialRampToValueAtTime(65, now + 0.07);

            gain.gain.setValueAtTime(0.07, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(now);
            osc.stop(now + 0.08);
        }
        else if (type === 'hoofbeat' || type === 'horseGallop') {
            // Ritmik Asil At Dörtnal / Nal Sesi (Clip-clop toynak sesi)
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            let filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(320 + Math.random() * 60, now);
            filter.Q.setValueAtTime(3.5, now);

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(180 + Math.random() * 30, now);
            osc.frequency.exponentialRampToValueAtTime(70, now + 0.045);

            gain.gain.setValueAtTime(0.14, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(now);
            osc.stop(now + 0.05);
        }
        else if (type === 'card') {
            // İskambil kart atma / hışırtı sesi (Havuzlanmış tampon)
            if (!cardNoiseBuffer) initNoiseBuffers();
            let noise = audioCtx.createBufferSource();
            noise.buffer = cardNoiseBuffer;
            let filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(1200, now);
            filter.Q.setValueAtTime(2, now);

            let gain = audioCtx.createGain();
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(sfxGainNode);
            noise.start(now);
        }
        else if (type === 'zippo_open') {
            // İkonik Gümüş Zippo Kapağı Açılış Sesi ("ÇLİNK!" - Çift Tonal Yüksek Metalik Çınlama)
            // 1. Tok Metalik Tıklama Transienti
            let clickOsc = audioCtx.createOscillator();
            let clickGain = audioCtx.createGain();
            let clickFilter = audioCtx.createBiquadFilter();
            clickFilter.type = 'bandpass';
            clickFilter.frequency.setValueAtTime(3200, now);
            clickFilter.Q.setValueAtTime(3.0, now);

            clickOsc.type = 'triangle';
            clickOsc.frequency.setValueAtTime(1400, now);
            clickOsc.frequency.exponentialRampToValueAtTime(300, now + 0.025);

            clickGain.gain.setValueAtTime(0.18, now);
            clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

            clickOsc.connect(clickFilter);
            clickFilter.connect(clickGain);
            clickGain.connect(sfxGainNode);
            clickOsc.start(now);
            clickOsc.stop(now + 0.03);

            // 2. Pirinç/Çelik Kasa Rezonans Çınlaması (2850Hz & 4200Hz Kristal Metal Tınlaması)
            [2850, 4200].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + 0.005);
                osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.16);

                const vol = (idx === 0 ? 0.22 : 0.12);
                gain.gain.setValueAtTime(vol, now + 0.005);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + 0.005);
                osc.stop(now + 0.17);
            });
        }
        else if (type === 'zippo_strike') {
            // Tırtıklı Çakmak Taşı Sürtünmesi ve Kıvılcım Patlaması ("ŞŞ-ÇIK!")
            if (!cardNoiseBuffer) initNoiseBuffers();
            if (cardNoiseBuffer) {
                let noise = audioCtx.createBufferSource();
                noise.buffer = cardNoiseBuffer;
                noise.playbackRate.setValueAtTime(1.4, now);

                let filter = audioCtx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(3800, now);
                filter.Q.setValueAtTime(4.2, now);

                let gain = audioCtx.createGain();
                gain.gain.setValueAtTime(0.24, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect(sfxGainNode);
                noise.start(now);
                noise.stop(now + 0.07);
            }

            // Yakıtın Tutuşma Tok "Puf" Sesi
            let flameOsc = audioCtx.createOscillator();
            let flameGain = audioCtx.createGain();
            flameOsc.type = 'sine';
            flameOsc.frequency.setValueAtTime(220, now + 0.02);
            flameOsc.frequency.exponentialRampToValueAtTime(70, now + 0.09);

            flameGain.gain.setValueAtTime(0.09, now + 0.02);
            flameGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

            flameOsc.connect(flameGain);
            flameGain.connect(sfxGainNode);
            flameOsc.start(now + 0.02);
            flameOsc.stop(now + 0.10);
        }
        else if (type === 'zippo_close') {
            // Tok Ağırlıklı Metal Kapağın Kapanış Çarpması ("KLAK-KLİNK")
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            let filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(950, now);

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(280, now);
            osc.frequency.exponentialRampToValueAtTime(65, now + 0.045);

            gain.gain.setValueAtTime(0.22, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(now);
            osc.stop(now + 0.05);

            // Metalik kilit mandalı tıkırtısı
            let latchOsc = audioCtx.createOscillator();
            let latchGain = audioCtx.createGain();
            latchOsc.type = 'sine';
            latchOsc.frequency.setValueAtTime(1850, now + 0.01);
            latchOsc.frequency.exponentialRampToValueAtTime(1200, now + 0.05);

            latchGain.gain.setValueAtTime(0.12, now + 0.01);
            latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

            latchOsc.connect(latchGain);
            latchGain.connect(sfxGainNode);
            latchOsc.start(now + 0.01);
            latchOsc.stop(now + 0.06);
        }
        else if (type === 'tobacco_inhale') {
            // Tütünün İç Çekişte Çatırdaması & Köz Parıltı Hışırtısı (Granular Tobacco Sizzle)
            if (!cardNoiseBuffer) initNoiseBuffers();
            if (cardNoiseBuffer) {
                // Mikro tütün kıvılcım çıtırtıları
                for (let i = 0; i < 4; i++) {
                    let crackleTime = now + 0.05 + i * 0.14 + (Math.random() * 0.04);
                    let noise = audioCtx.createBufferSource();
                    noise.buffer = cardNoiseBuffer;
                    noise.playbackRate.setValueAtTime(1.8 + Math.random() * 0.8, crackleTime);

                    let cFilter = audioCtx.createBiquadFilter();
                    cFilter.type = 'bandpass';
                    cFilter.frequency.setValueAtTime(2600 + Math.random() * 800, crackleTime);
                    cFilter.Q.setValueAtTime(4.5, crackleTime);

                    let cGain = audioCtx.createGain();
                    cGain.gain.setValueAtTime(0.045, crackleTime);
                    cGain.gain.exponentialRampToValueAtTime(0.001, crackleTime + 0.035);

                    noise.connect(cFilter);
                    cFilter.connect(cGain);
                    cGain.connect(sfxGainNode);
                    noise.start(crackleTime);
                    noise.stop(crackleTime + 0.04);
                }

                // Derin Nefes Çekiş Hava Akımı
                let breathNoise = audioCtx.createBufferSource();
                breathNoise.buffer = cardNoiseBuffer;
                breathNoise.playbackRate.setValueAtTime(0.55, now);

                let bFilter = audioCtx.createBiquadFilter();
                bFilter.type = 'lowpass';
                bFilter.frequency.setValueAtTime(680, now);

                let bGain = audioCtx.createGain();
                bGain.gain.setValueAtTime(0.01, now);
                bGain.gain.linearRampToValueAtTime(0.055, now + 0.35);
                bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

                breathNoise.connect(bFilter);
                bFilter.connect(bGain);
                bGain.connect(sfxGainNode);
                breathNoise.start(now);
                breathNoise.stop(now + 0.90);
            }
        }
        else if (type === 'smoke_exhale') {
            // Rahatlatıcı, Yumuşak Büzülmüş Dudak Duman Üfleme Hışırtısı (Soft Airy Exhale)
            if (!cardNoiseBuffer) initNoiseBuffers();
            if (cardNoiseBuffer) {
                let exhaleNoise = audioCtx.createBufferSource();
                exhaleNoise.buffer = cardNoiseBuffer;
                exhaleNoise.playbackRate.setValueAtTime(0.42, now);

                let eFilter = audioCtx.createBiquadFilter();
                eFilter.type = 'bandpass';
                eFilter.frequency.setValueAtTime(540, now);
                eFilter.Q.setValueAtTime(1.2, now);

                let eGain = audioCtx.createGain();
                eGain.gain.setValueAtTime(0.01, now);
                eGain.gain.linearRampToValueAtTime(0.065, now + 0.25);
                eGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

                exhaleNoise.connect(eFilter);
                eFilter.connect(eGain);
                eGain.connect(sfxGainNode);
                exhaleNoise.start(now);
                exhaleNoise.stop(now + 1.30);
            }
        }
        else if (type === 'billiardHit' || type === 'billiard_hit') {
            // Bilardo toplarının çarpışma sesi (Önce assets/sounds/billiard_hit.mp3 dener, yoksa masif reçine akustik sentezine geçer)
            playCasinoSound('billiardHit');
        }
        else if (type === 'cueShoot') {
            // Istaka vuruş sesi (cue_shoot.mp3 veya deri uç akustik darbesi)
            playCasinoSound('cueShoot');
        }
        else if (type === 'pocket') {
            // Topun cebe düşme sesi (billiard_pocket.mp3 veya derin cep tok sesi)
            playCasinoSound('pocket');
        }
        else if (type === 'chatPop') {
            // Sohbet balonu patlama sesi
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(600, now);
            osc.frequency.exponentialRampToValueAtTime(950, now + 0.06);

            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

            osc.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(now);
            osc.stop(now + 0.07);
        }
        else if (type === 'win') {
            // El kazanma sevinç melodisi
            [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.08);
                gain.gain.setValueAtTime(0.2, now + idx * 0.08);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.2);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.08);
                osc.stop(now + idx * 0.08 + 0.2);
            });
        }
        else if (type === 'levelUp' || type === 'level_up') {
            // Seviye Atlama Retro Fanfarı (A4 -> C#5 -> E5 -> A5 -> C#6 Parıltı)
            const notes = [
                { f: 440.00, t: 0.00, d: 0.12, type: 'triangle' },
                { f: 554.37, t: 0.10, d: 0.12, type: 'triangle' },
                { f: 659.25, t: 0.20, d: 0.14, type: 'triangle' },
                { f: 880.00, t: 0.32, d: 0.40, type: 'triangle' },
                { f: 1108.73, t: 0.44, d: 0.60, type: 'sine' }
            ];
            notes.forEach(n => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = n.type || 'triangle';
                osc.frequency.setValueAtTime(n.f, now + n.t);
                gain.gain.setValueAtTime(0.0001, now + n.t);
                gain.gain.linearRampToValueAtTime(0.22, now + n.t + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + n.t);
                osc.stop(now + n.t + n.d + 0.02);
            });
        }
        else if (type === 'splash') {
            // Su şapırtısı sesi (balık vurma / olta atma - Havuzlanmış tampon)
            if (!splashNoiseBuffer) initNoiseBuffers();
            let noise = audioCtx.createBufferSource();
            noise.buffer = splashNoiseBuffer;
            let filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(550, now);
            filter.frequency.exponentialRampToValueAtTime(90, now + 0.22);
            let gain = audioCtx.createGain();
            gain.gain.setValueAtTime(0.45, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
            noise.connect(filter);
            filter.connect(gain);
            gain.connect(sfxGainNode);
            noise.start(now);
        }
        else if (type === 'reel') {
            // Olta sarma dişli tıkırtısı
            for (let i = 0; i < 5; i++) {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(1300 + i * 160, now + i * 0.04);
                gain.gain.setValueAtTime(0.18, now + i * 0.04);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.025);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + i * 0.04);
                osc.stop(now + i * 0.04 + 0.025);
            }
        }
        else if (type === 'coin') {
            // Para kazanma / harcama şıngırtısı (Pürüzsüz ipeksi attack, sıfır cızırtı)
            [1046.50, 1318.51, 1567.98].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.06);
                gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
                gain.gain.linearRampToValueAtTime(0.16, now + idx * 0.06 + 0.008);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.2);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.06);
                osc.stop(now + idx * 0.06 + 0.21);
            });
        }
        else if (type === 'okeyTile') {
            // Okey taşı vurma / çekme / masaya atma sesi (tok melamin 'tak' sesi)
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(860, now);
            osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);
            gain.gain.setValueAtTime(0.5, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
            osc.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(now);
            osc.stop(now + 0.05);
        }
        else if (type === 'tick') {
            // Süre sayacı tik-tak sesi
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.03);
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
            osc.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(now);
            osc.stop(now + 0.03);
        }
        else if (type === 'fanfare') {
            // Zafer & Okey Bitiş Fanfarı
            [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + idx * 0.09);
                gain.gain.setValueAtTime(0.3, now + idx * 0.09);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.35);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.09);
                osc.stop(now + idx * 0.09 + 0.35);
            });
        }
        else if (type === 'miracle') {
            // Mucizevi İlahi Göksel İniş Melodisi (Harp / Celestial Chime)
            [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98, 2093.00].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.07);
                gain.gain.setValueAtTime(0.22, now + idx * 0.07);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.5);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.07);
                osc.stop(now + idx * 0.07 + 0.5);
            });
        }
        else if (type === 'nom' || type === 'gulp') {
            // Çizgi film "Ham / Çomp / Yutma" Komik Sesi
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(280, now);
            osc.frequency.exponentialRampToValueAtTime(650, now + 0.08);
            osc.frequency.exponentialRampToValueAtTime(180, now + 0.18);
            gain.gain.setValueAtTime(0.4, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
            osc.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(now);
            osc.stop(now + 0.2);
        }
        else if (type === 'turn' || type === 'turnBell') {
            // Kullanıcı Talebi: Oyunlardaki gibi sıranın geldiğini bildiren iki tonlu şık ding-dong melodisi
            [880.00, 1174.66].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.1);
                gain.gain.setValueAtTime(0.3, now + idx * 0.1);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.35);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.1);
                osc.stop(now + idx * 0.1 + 0.35);
            });
        }
        else if (type === 'smokeBlast') {
            // Yoğun nargile dumanı patlama ve gürleme efekti
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(120, now);
            osc.frequency.exponentialRampToValueAtTime(45, now + 0.5);
            gain.gain.setValueAtTime(0.45, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
            osc.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(now);
            osc.stop(now + 0.5);
        }
        else if (type === 'billiardHit' || type === 'billiard_hit' || type === 'billiard' || type === 'hit') {
            playRealisticBilliardHit(now, param);
        }
        else if (type === 'billiardCushion' || type === 'cushion') {
            playRealisticBilliardCushion(now, param);
        }
        else if (type === 'cueShoot') {
            playRealisticCueShoot(now, param);
        }
        else if (type === 'pocket') {
            playRealisticPocket(now);
        }
        else if (type === 'uiClick' || type === 'click') {
            if (window._lastUiClickAudioTime && (now - window._lastUiClickAudioTime) < 0.06) return;
            window._lastUiClickAudioTime = now;
            // Şık, modern dokunsal UI tıklama sesi (Pürüzsüz 4ms attack rampalı, sıfır DC cızırtı)
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(1400, now);
            osc.frequency.exponentialRampToValueAtTime(600, now + 0.035);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(0.09, now + 0.004);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
            osc.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(now);
            osc.stop(now + 0.04);
        }
        else if (type === 'vip_entry' || type === 'vip_door_enter') {
            // Lüks VIP Gece Kulübü Giriş ve 1000 TL Ödeme Efekti (İpeksi Çift Altın Sikke + Kadife Rezonans)
            // 1. Katman: Şık Çift Altın Sikke Şıngırtısı
            [1318.51, 1760.00].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.05);
                gain.gain.setValueAtTime(0.0001, now + idx * 0.05);
                gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.05 + 0.008);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.28);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.05);
                osc.stop(now + idx * 0.05 + 0.29);
            });
            // 2. Katman: Kadife Kapı Açılış Rezonansı (Tok ve Derin Whoosh)
            let subOsc = audioCtx.createOscillator();
            let subGain = audioCtx.createGain();
            let subFilter = audioCtx.createBiquadFilter();
            subFilter.type = 'lowpass';
            subFilter.frequency.setValueAtTime(280, now);
            subFilter.frequency.exponentialRampToValueAtTime(90, now + 0.35);
            subOsc.type = 'triangle';
            subOsc.frequency.setValueAtTime(180, now);
            subOsc.frequency.exponentialRampToValueAtTime(80, now + 0.35);
            subGain.gain.setValueAtTime(0.0001, now);
            subGain.gain.linearRampToValueAtTime(0.12, now + 0.015);
            subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
            subOsc.connect(subFilter);
            subFilter.connect(subGain);
            subGain.connect(sfxGainNode);
            subOsc.start(now);
            subOsc.stop(now + 0.36);
        }
        else if (type === 'pop') {
            playSound('chatPop');
        }
        else if (type === 'coins') {
            // Hızlı çoklu altın şıngırtısı şelalesi
            [1046.50, 1318.51, 1567.98, 2093.00].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.04);
                gain.gain.setValueAtTime(0.0001, now + idx * 0.04);
                gain.gain.linearRampToValueAtTime(0.16, now + idx * 0.04 + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.04 + 0.22);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.04);
                osc.stop(now + idx * 0.04 + 0.23);
            });
        }
        else if (type === 'tea_sip') {
            // Sıcak çay / kahve yudumlama ve hafif bardak tınısı
            let osc = audioCtx.createOscillator();
            let gain = audioCtx.createGain();
            let filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(850, now);
            filter.Q.setValueAtTime(3.0, now);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(420, now);
            osc.frequency.exponentialRampToValueAtTime(260, now + 0.12);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.08, now + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(now);
            osc.stop(now + 0.13);
        }
        else if (type === 'error') {
            // Hata / geçersiz işlem yumuşak uyarı sesi
            [220, 196].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(freq, now + idx * 0.07);
                gain.gain.setValueAtTime(0.06, now + idx * 0.07);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.09);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.07);
                osc.stop(now + idx * 0.07 + 0.1);
            });
        }
        else if (type === 'bell') {
            // Yarış başlangıç mekanik çan sesi (Ganyan Start Bell)
            [1760.00, 3520.00].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now);
                gain.gain.setValueAtTime(idx === 0 ? 0.22 : 0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now);
                osc.stop(now + 0.56);
            });
        }
        else if (CASINO_SOUND_FILES[type] || ['chip', 'wheel', 'roulette_spin', 'bet_start', 'card_deal', 'lose', 'spin', 'slot_spin', 'jackpot'].includes(type)) {
            playCasinoSound(type);
        }
    } catch(e) {
        // Tarayıcı otomatik ses engeli durumunda sessizce devam eder
    }
}

window.playSound = playSound;
window.playLevelUpSound = function() { playSound('levelUp'); };

// ============================================================================
// KAPSAMLI CASINO SES SİSTEMİ (public/assets/sounds/ Desteği & Web Audio Fallback)
// ============================================================================
const CASINO_SOUND_FILES = {
    'chip': 'chip.mp3',
    'wheel': 'wheel.mp3',
    'roulette_spin': 'wheel.mp3',
    'bet_start': 'bet_start.mp3',
    'card_deal': 'card_deal.mp3',
    'deal': 'card_deal.mp3',
    'win': 'win.mp3',
    'lose': 'lose.mp3',
    'spin': 'spin.mp3',
    'slot_spin': 'spin.mp3',
    'jackpot': 'jackpot.mp3',
    'billiardHit': 'billiard_hit.mp3',
    'billiard_hit': 'billiard_hit.mp3',
    'billiard': 'billiard_hit.mp3',
    'cueShoot': 'cue_shoot.mp3',
    'pocket': 'billiard_pocket.mp3'
};

const activeAudioInstances = {};
const soundAvailabilityCache = {};

/**
 * Casino & Oyun sesini 'public/assets/sounds/' klasöründen oynatır.
 * Eğer dosya henüz eklenmemişse veya yüklenemezse otomatik olarak
 * zengin Web Audio API sentezleyicisi (Synthesizer Fallback) ile çalar.
 */
function playCasinoSound(soundName, options = {}) {
    const fileName = CASINO_SOUND_FILES[soundName] || (soundName + '.mp3');

    // Eğer bu dosyanın diskte olmadığı daha önce tespit edildiyse doğrudan sentezleyiciye geç (0ms gecikme)
    if (soundAvailabilityCache[fileName] === false) {
        playSynthesizedCasinoSound(soundName);
        return;
    }

    const soundPath = `assets/sounds/${fileName}`;
    const vol = (options.volume !== undefined) ? options.volume : sfxVolume;

    try {
        let audio = new Audio(soundPath);
        audio.volume = Math.max(0, Math.min(1, vol));

        if (options.loop) {
            audio.loop = true;
        }

        activeAudioInstances[soundName] = audio;

        let playPromise = audio.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                soundAvailabilityCache[fileName] = true;
            }).catch(err => {
                soundAvailabilityCache[fileName] = false;
                playSynthesizedCasinoSound(soundName);
            });
        }
    } catch (e) {
        soundAvailabilityCache[fileName] = false;
        playSynthesizedCasinoSound(soundName);
    }
}
window.playCasinoSound = playCasinoSound;

function stopCasinoSound(soundName) {
    if (activeAudioInstances[soundName]) {
        try {
            activeAudioInstances[soundName].pause();
            activeAudioInstances[soundName].currentTime = 0;
        } catch (e) {}
        delete activeAudioInstances[soundName];
    }
}
window.stopCasinoSound = stopCasinoSound;

/**
 * Web Audio API ile gerçekçi casino ses sentezleme motoru (Fallback & Zero-dependency)
 */
function playSynthesizedCasinoSound(name) {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;

    try {
        if (name === 'chip') {
            // Gerçekçi seramik casino çipi çarpışma ve masaya konma sesi (çift klik)
            [0, 0.025].forEach((delay, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(2600 + idx * 600, now + delay);
                osc.frequency.exponentialRampToValueAtTime(700, now + delay + 0.035);
                gain.gain.setValueAtTime(0.28, now + delay);
                gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.04);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + delay);
                osc.stop(now + delay + 0.045);
            });
        }
        else if (name === 'wheel' || name === 'roulette_spin') {
            // Rulet çarkı dönüşü ve topun metal bölmelere sürtünme pıtırtısı
            for (let i = 0; i < 28; i++) {
                let t = now + (i * 0.04) + Math.pow(i / 28, 2.2) * 2.8;
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(2200 - i * 35, t);
                osc.frequency.exponentialRampToValueAtTime(800, t + 0.015);
                gain.gain.setValueAtTime(0.18 * (1 - i / 32), t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(t);
                osc.stop(t + 0.025);
            }
        }
        else if (name === 'bet_start') {
            // Tur başlangıcı / Bahis açılış zili (Zarif iki tonlu pirinç çan melodisi)
            [659.25, 830.61].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.12);
                gain.gain.setValueAtTime(0.3, now + idx * 0.12);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.45);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.12);
                osc.stop(now + idx * 0.12 + 0.5);
            });
        }
        else if (name === 'card_deal' || name === 'deal') {
            // İskambil kart çekme / dağıtma 'fışşt' sesi
            if (!cardNoiseBuffer) initNoiseBuffers();
            let noise = audioCtx.createBufferSource();
            noise.buffer = cardNoiseBuffer;
            let filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(1400, now);
            filter.Q.setValueAtTime(2.5, now);
            let gain = audioCtx.createGain();
            gain.gain.setValueAtTime(0.35, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.07);
            noise.connect(filter);
            filter.connect(gain);
            gain.connect(sfxGainNode);
            noise.start(now);
        }
        else if (name === 'win') {
            // Casino kazanç zafer akoru ve parıldayan altın melodisi
            [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + idx * 0.08);
                gain.gain.setValueAtTime(0.32, now + idx * 0.08);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.08);
                osc.stop(now + idx * 0.08 + 0.35);
            });
        }
        else if (name === 'lose') {
            // Casino el kaybetme hafif hüzünlü bas akoru
            [349.23, 311.13, 261.63, 196.00].forEach((freq, idx) => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.11);
                gain.gain.setValueAtTime(0.24, now + idx * 0.11);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.3);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + idx * 0.11);
                osc.stop(now + idx * 0.11 + 0.32);
            });
        }
        else if (name === 'spin' || name === 'slot_spin') {
            // Slot makara dönüşü tıkır tıkır dişli mekanizma sesi
            for (let i = 0; i < 12; i++) {
                let t = now + i * 0.06;
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(900 + (i % 3) * 120, t);
                gain.gain.setValueAtTime(0.18, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(t);
                osc.stop(t + 0.035);
            }
        }
        else if (name === 'jackpot') {
            // 🌟 BÜYÜK COŞKULU GLOBAL JACKPOT KUTLAMA FANFARI 🌟
            // 1. Bas ve Tiz Fanfar Akorları
            const fanfare = [
                { f: 523.25, d: 0.00 }, { f: 659.25, d: 0.00 }, { f: 783.99, d: 0.00 }, // C Maj
                { f: 659.25, d: 0.16 }, { f: 783.99, d: 0.16 }, { f: 987.77, d: 0.16 }, // E Maj
                { f: 783.99, d: 0.32 }, { f: 1046.50, d: 0.32 }, { f: 1318.51, d: 0.32 }, // G-C-E
                { f: 1046.50, d: 0.50 }, { f: 1318.51, d: 0.50 }, { f: 1567.98, d: 0.50 }, { f: 2093.00, d: 0.50 } // Yüksek Zafer Akoru
            ];

            fanfare.forEach(note => {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(note.f, now + note.d);
                gain.gain.setValueAtTime(0.28, now + note.d);
                gain.gain.exponentialRampToValueAtTime(0.001, now + note.d + 0.45);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + note.d);
                osc.stop(now + note.d + 0.48);
            });

            // 2. Altın Sikke / Para Yağmuru Pırıltısı (Coin Shower Arpeggio)
            for (let c = 0; c < 16; c++) {
                let coinDelay = 0.55 + c * 0.055;
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(1400 + Math.random() * 800, now + coinDelay);
                gain.gain.setValueAtTime(0.25, now + coinDelay);
                gain.gain.exponentialRampToValueAtTime(0.001, now + coinDelay + 0.18);
                osc.connect(gain);
                gain.connect(sfxGainNode);
                osc.start(now + coinDelay);
                osc.stop(now + coinDelay + 0.2);
            }
        }
        else if (name === 'billiardHit' || name === 'billiard_hit' || name === 'billiard') {
            playRealisticBilliardHit(now);
        }
        else if (name === 'billiardCushion' || name === 'cushion') {
            playRealisticBilliardCushion(now);
        }
        else if (name === 'cueShoot') {
            playRealisticCueShoot(now);
        }
        else if (name === 'pocket') {
            playRealisticPocket(now);
        }
        else if (name === 'radio_static') {
            playRadioStatic(now);
        }
        else if (name === 'radio_burnout') {
            playRadioBurnout(now);
        }
        else if (name === 'doberman_growl') {
            playDobermanGrowl(now);
        }
        else if (name === 'doberman_bark') {
            playDobermanBark(now);
        }
        else if (name === 'wind_whoosh') {
            playWindWhoosh(now);
        }
        else if (name === 'shield_clang') {
            playShieldClang(now);
        }
    } catch (e) {}
}

/**
 * 🎱 ULTRA GERÇEKÇİ AKUSTİK BİLARDO TOPU ÇARPIŞMASI (Aramith Phenolic Resin Acoustics)
 * @param {number} [now]
 * @param {number} [intensity=0.8] - 0.1 ile 1.0 arası vuruş hızı/şiddeti
 */
function playRealisticBilliardHit(now, intensity = 0.8) {
    if (!audioCtx) return;
    const t = now || audioCtx.currentTime;
    const power = Math.max(0.12, Math.min(1.0, (typeof intensity === 'number' && !isNaN(intensity)) ? intensity : 0.8));

    // Doğal akustik varyasyon (Her topta farklı Hertz mikrosapması)
    const jitter = (Math.random() - 0.5) * 70;
    const crackFreq = 4800 + jitter * 2;
    const mode1 = 1260 + jitter;
    const mode2 = 3150 + jitter * 1.5;

    // 1. Sert Kristalin Kontak İmpulsu (Hertzian Ultra-Fast Contact Crack - 0.003s)
    let oscClick = audioCtx.createOscillator();
    let gainClick = audioCtx.createGain();
    let filterClick = audioCtx.createBiquadFilter();

    oscClick.type = 'triangle';
    oscClick.frequency.setValueAtTime(crackFreq, t);
    oscClick.frequency.exponentialRampToValueAtTime(1200, t + 0.005);

    filterClick.type = 'bandpass';
    filterClick.frequency.setValueAtTime(crackFreq, t);
    filterClick.Q.setValueAtTime(3.5, t);

    gainClick.gain.setValueAtTime(0.75 * power, t);
    gainClick.gain.exponentialRampToValueAtTime(0.001, t + 0.007);

    oscClick.connect(filterClick);
    filterClick.connect(gainClick);
    gainClick.connect(sfxGainNode);
    oscClick.start(t);
    oscClick.stop(t + 0.009);

    // 2. Fenolik Reçine Katı Küre Titreşimi (Solid Phenolic Sphere Resonance - 1260 Hz)
    let oscMode1 = audioCtx.createOscillator();
    let gainMode1 = audioCtx.createGain();
    oscMode1.type = 'sine';
    oscMode1.frequency.setValueAtTime(mode1, t);
    oscMode1.frequency.exponentialRampToValueAtTime(mode1 * 0.92, t + 0.045);

    let ringDecay = 0.025 + power * 0.035;
    gainMode1.gain.setValueAtTime(0.48 * power, t);
    gainMode1.gain.exponentialRampToValueAtTime(0.001, t + ringDecay);

    oscMode1.connect(gainMode1);
    gainMode1.connect(sfxGainNode);
    oscMode1.start(t);
    oscMode1.stop(t + ringDecay + 0.005);

    // 3. Üst Harmonik Çınlama (High Harmonic Ring - 3150 Hz)
    let oscMode2 = audioCtx.createOscillator();
    let gainMode2 = audioCtx.createGain();
    oscMode2.type = 'triangle';
    oscMode2.frequency.setValueAtTime(mode2, t);
    oscMode2.frequency.exponentialRampToValueAtTime(2200, t + 0.02);

    let highDecay = 0.012 + power * 0.016;
    gainMode2.gain.setValueAtTime(0.32 * power, t);
    gainMode2.gain.exponentialRampToValueAtTime(0.001, t + highDecay);

    oscMode2.connect(gainMode2);
    gainMode2.connect(sfxGainNode);
    oscMode2.start(t);
    oscMode2.stop(t + highDecay + 0.005);

    // 4. Mermer Tabla ve Çuha Bas Darbesi (Slate Bed Thud - 140Hz -> 48Hz)
    let oscSlate = audioCtx.createOscillator();
    let gainSlate = audioCtx.createGain();
    oscSlate.type = 'sine';
    oscSlate.frequency.setValueAtTime(140 + (Math.random() - 0.5) * 20, t);
    oscSlate.frequency.exponentialRampToValueAtTime(48, t + 0.035);

    gainSlate.gain.setValueAtTime(0.38 * power, t);
    gainSlate.gain.exponentialRampToValueAtTime(0.001, t + 0.038);

    oscSlate.connect(gainSlate);
    gainSlate.connect(sfxGainNode);
    oscSlate.start(t);
    oscSlate.stop(t + 0.042);
}

/**
 * 🎱 BANT ÇARPMA SESİ (Rubber Cushion & Felt Bounce)
 * @param {number} [now]
 * @param {number} [intensity=0.8]
 */
function playRealisticBilliardCushion(now, intensity = 0.8) {
    if (!audioCtx) return;
    const t = now || audioCtx.currentTime;
    const power = Math.max(0.15, Math.min(1.0, (typeof intensity === 'number' && !isNaN(intensity)) ? intensity : 0.8));

    // Kauçuk tampon ve çuha darbesi (Muffled rubbery thud)
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    let filter = audioCtx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(130 + (Math.random() - 0.5) * 15, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.065);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, t);
    filter.frequency.exponentialRampToValueAtTime(100, t + 0.065);

    gain.gain.setValueAtTime(0.40 * power, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGainNode);
    osc.start(t);
    osc.stop(t + 0.075);
}

/**
 * 🎱 ISTAKA VURUŞ SESİ (Leather Cue Tip Impact)
 */
function playRealisticCueShoot(now, power = 1.0) {
    if (!audioCtx) return;
    const t = now || audioCtx.currentTime;
    const p = Math.max(0.2, Math.min(1.0, (typeof power === 'number' && !isNaN(power)) ? power : 1.0));

    // Deri tebeşirli ıstaka ucu darbesi
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(780, t);
    osc.frequency.exponentialRampToValueAtTime(130, t + 0.05);

    gain.gain.setValueAtTime(0.55 * p, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);

    osc.connect(gain);
    gain.connect(sfxGainNode);
    osc.start(t);
    osc.stop(t + 0.06);

    // Ahşap akçaağaç şaft titreşimi
    let oscWood = audioCtx.createOscillator();
    let gainWood = audioCtx.createGain();
    oscWood.type = 'sine';
    oscWood.frequency.setValueAtTime(290, t);
    oscWood.frequency.exponentialRampToValueAtTime(85, t + 0.04);

    gainWood.gain.setValueAtTime(0.30 * p, t);
    gainWood.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    oscWood.connect(gainWood);
    gainWood.connect(sfxGainNode);
    oscWood.start(t);
    oscWood.stop(t + 0.045);
}

/**
 * 🎱 TOPUN CEBE DÜŞME SESİ (Cloth / Leather Pocket Drop)
 */
function playRealisticPocket(now) {
    if (!audioCtx) return;
    const t = now || audioCtx.currentTime;

    // 1. Deri/file cep tabanına ağır düşüş darbesi (Heavy pocket bottom thud)
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.14);

    gain.gain.setValueAtTime(0.65, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(gain);
    gain.connect(sfxGainNode);
    osc.start(t);
    osc.stop(t + 0.15);

    // 2. Ağ ve deri çıtırtısı (Pocket leather rattle)
    let oscRattle = audioCtx.createOscillator();
    let gainRattle = audioCtx.createGain();
    oscRattle.type = 'triangle';
    oscRattle.frequency.setValueAtTime(320, t + 0.02);
    oscRattle.frequency.exponentialRampToValueAtTime(80, t + 0.12);

    gainRattle.gain.setValueAtTime(0.28, t + 0.02);
    gainRattle.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    oscRattle.connect(gainRattle);
    gainRattle.connect(sfxGainNode);
    oscRattle.start(t + 0.02);
    oscRattle.stop(t + 0.13);
}

/**
 * 📡 TELSİZ FREKANS CIZIRTISI & DEŞİFRE SESİ (Radio Static & Frequency Decoding)
 */
function playRadioStatic(now) {
    if (!audioCtx) return;
    const t = now || audioCtx.currentTime;
    try {
        const bufSize = Math.floor(audioCtx.sampleRate * 0.75);
        const noiseBuf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const output = noiseBuf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            const mod = Math.sin(i * 0.05) > 0.15 ? 1 : 0.22;
            output[i] = (Math.random() * 2 - 1) * mod;
        }
        const noise = audioCtx.createBufferSource();
        noise.buffer = noiseBuf;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1900, t);
        filter.Q.setValueAtTime(3.2, t);

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.01, t);
        gain.gain.linearRampToValueAtTime(0.24, t + 0.08);
        gain.gain.setValueAtTime(0.18, t + 0.5);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.74);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGainNode);
        noise.start(t);
        noise.stop(t + 0.75);
    } catch (_) {}
}

/**
 * 💥 TELSİZİN AŞIRI YÜKTEN YANMASI / PUF SESİ (Overloaded Radio Burnout & Smoke Pop)
 */
function playRadioBurnout(now) {
    if (!audioCtx) return;
    const t = now || audioCtx.currentTime;
    try {
        // 1. Elektriksel kıvılcım & cızırtı
        const bufSize = Math.floor(audioCtx.sampleRate * 0.22);
        const noiseBuf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const output = noiseBuf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            output[i] = (Math.random() * 2 - 1);
        }
        const sizzle = audioCtx.createBufferSource();
        sizzle.buffer = noiseBuf;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(3800, t);
        filter.Q.setValueAtTime(4.0, t);

        const sGain = audioCtx.createGain();
        sGain.gain.setValueAtTime(0.35, t);
        sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

        sizzle.connect(filter);
        filter.connect(sGain);
        sGain.connect(sfxGainNode);
        sizzle.start(t);
        sizzle.stop(t + 0.2);

        // 2. Devre patlaması / Puf sesi
        const popOsc = audioCtx.createOscillator();
        const popGain = audioCtx.createGain();
        popOsc.type = 'triangle';
        popOsc.frequency.setValueAtTime(260, t + 0.04);
        popOsc.frequency.exponentialRampToValueAtTime(45, t + 0.24);

        popGain.gain.setValueAtTime(0.45, t + 0.04);
        popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

        popOsc.connect(popGain);
        popGain.connect(sfxGainNode);
        popOsc.start(t + 0.04);
        popOsc.stop(t + 0.25);
    } catch (_) {}
}

/**
 * 🐕‍🦺 DOBERMAN TEHLİKE HIRLAMASI (Canine Protective Growl)
 */
function playDobermanGrowl(now) {
    if (!audioCtx) return;
    const t = now || audioCtx.currentTime;
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(95, t);
        osc.frequency.linearRampToValueAtTime(118, t + 0.35);
        osc.frequency.exponentialRampToValueAtTime(70, t + 0.7);

        const lfo = audioCtx.createOscillator();
        const lfoGain = audioCtx.createGain();
        lfo.frequency.setValueAtTime(22, t);
        lfoGain.gain.setValueAtTime(28, t);
        lfo.connect(osc.frequency);
        lfo.start(t);
        lfo.stop(t + 0.75);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(320, t);
        filter.Q.setValueAtTime(2.5, t);

        gain.gain.setValueAtTime(0.01, t);
        gain.gain.linearRampToValueAtTime(0.32, t + 0.15);
        gain.gain.setValueAtTime(0.28, t + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGainNode);
        osc.start(t);
        osc.stop(t + 0.76);
    } catch (_) {}
}

/**
 * 🐕‍🦺 DOBERMAN SALDIRI / KORUMA HAVLAMASI (Canine Attack Bark)
 */
function playDobermanBark(now) {
    if (!audioCtx) return;
    const t = now || audioCtx.currentTime;
    try {
        function singleBark(startTime, pitchMult, vol) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            const filter = audioCtx.createBiquadFilter();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(340 * pitchMult, startTime);
            osc.frequency.exponentialRampToValueAtTime(130 * pitchMult, startTime + 0.14);

            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(750 * pitchMult, startTime);
            filter.Q.setValueAtTime(2.2, startTime);

            gain.gain.setValueAtTime(vol, startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.16);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(sfxGainNode);
            osc.start(startTime);
            osc.stop(startTime + 0.18);
        }
        singleBark(t, 1.0, 0.45);
        singleBark(t + 0.17, 0.94, 0.38);
    } catch (_) {}
}

/**
 * 💨 KÜLLERİN TOZ GİBİ SAVRULMA RÜZGARI (Ethereal Wind Whoosh / Dust Scatter)
 */
function playWindWhoosh(now) {
    if (!audioCtx) return;
    const t = now || audioCtx.currentTime;
    try {
        const dur = 1.8;
        const bufSize = Math.floor(audioCtx.sampleRate * dur);
        const noiseBuf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const output = noiseBuf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufSize; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99765 * b0 + white * 0.0990460;
            b1 = 0.96300 * b1 + white * 0.2965164;
            b2 = 0.57000 * b2 + white * 1.0526913;
            output[i] = (b0 + b1 + b2) * 0.18;
        }
        const wind = audioCtx.createBufferSource();
        wind.buffer = noiseBuf;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(220, t);
        filter.frequency.exponentialRampToValueAtTime(780, t + 0.6);
        filter.frequency.exponentialRampToValueAtTime(140, t + dur);
        filter.Q.setValueAtTime(2.8, t);

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.32, t + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

        wind.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGainNode);
        wind.start(t);
        wind.stop(t + dur);
    } catch (_) {}
}

/**
 * 🛡️ BIÇAK / DARBE ENGELLEME METALİK KALKAN ÇARPIŞMASI (Shield Clang & Knife Deflect)
 */
function playShieldClang(now) {
    if (!audioCtx) return;
    const t = now || audioCtx.currentTime;
    try {
        // 1. Metalik çınlama (Ping)
        const oscHigh = audioCtx.createOscillator();
        const gainHigh = audioCtx.createGain();
        const filterHigh = audioCtx.createBiquadFilter();

        oscHigh.type = 'triangle';
        oscHigh.frequency.setValueAtTime(2350, t);
        oscHigh.frequency.exponentialRampToValueAtTime(1750, t + 0.28);

        filterHigh.type = 'bandpass';
        filterHigh.frequency.setValueAtTime(2400, t);
        filterHigh.Q.setValueAtTime(6.0, t);

        gainHigh.gain.setValueAtTime(0.55, t);
        gainHigh.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

        oscHigh.connect(filterHigh);
        filterHigh.connect(gainHigh);
        gainHigh.connect(sfxGainNode);
        oscHigh.start(t);
        oscHigh.stop(t + 0.34);

        // 2. Tok kalkan gövde darbesi (Heavy armor thud)
        const oscLow = audioCtx.createOscillator();
        const gainLow = audioCtx.createGain();
        oscLow.type = 'sine';
        oscLow.frequency.setValueAtTime(190, t);
        oscLow.frequency.exponentialRampToValueAtTime(50, t + 0.12);

        gainLow.gain.setValueAtTime(0.65, t);
        gainLow.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

        oscLow.connect(gainLow);
        gainLow.connect(sfxGainNode);
        oscLow.start(t);
        oscLow.stop(t + 0.15);
    } catch (_) {}
}

