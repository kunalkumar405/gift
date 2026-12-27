// =========================================
// 1. STUDIO-CLEAN WEB AUDIO SFX (CRISP, LOUD, ZERO-DISTORTION)
// =========================================
const SoundFX = (() => {
    let ctx = null;
    let masterBus = null;
    let enabled = localStorage.getItem('ananya_sfx') !== 'off';

    function ensureBus() {
        if (!enabled) return null;
        if (!ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            ctx = new AudioCtx();

            // Clean dynamics compressor so boosted SFX are loud & crisp without clipping
            const comp = ctx.createDynamicsCompressor();
            comp.threshold.value = -14;
            comp.knee.value = 18;
            comp.ratio.value = 6;
            comp.attack.value = 0.003;
            comp.release.value = 0.14;

            const masterGain = ctx.createGain();
            masterGain.gain.value = 0.92;

            comp.connect(masterGain);
            masterGain.connect(ctx.destination);
            masterBus = comp;
        }
        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
        return masterBus;
    }

    function tone(freq, duration, type = 'triangle', gainPeak = 0.24, delay = 0, freqEnd = null) {
        const bus = ensureBus();
        if (!bus || !ctx) return;
        const t0 = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (freqEnd !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(t0);
        osc.stop(t0 + duration + 0.03);
    }

    function noiseBurst(duration = 0.09, filterFreq = 2200, gainPeak = 0.28, delay = 0) {
        const bus = ensureBus();
        if (!bus || !ctx) return;
        const bufferSize = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.35);
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = filterFreq;
        filter.Q.value = 0.9;

        const gain = ctx.createGain();
        const t0 = ctx.currentTime + delay;
        gain.gain.setValueAtTime(gainPeak, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(bus);
        src.start(t0);
        src.stop(t0 + duration + 0.03);
    }

    return {
        isEnabled: () => enabled,
        toggle() {
            enabled = !enabled;
            localStorage.setItem('ananya_sfx', enabled ? 'on' : 'off');
            if (enabled) this.pop();
            return enabled;
        },
        click() {
            tone(740, 0.07, 'triangle', 0.16, 0, 960);
        },
        pop() {
            tone(460, 0.1, 'sine', 0.28, 0, 880);
            tone(920, 0.09, 'triangle', 0.16, 0.03, 1280);
        },
        paper() {
            noiseBurst(0.11, 1800, 0.28, 0);
            tone(320, 0.08, 'triangle', 0.11, 0.01, 460);
        },
        envelopeOpen() {
            // Crisp paper unseal only so uploaded music shines cleanly
            noiseBurst(0.13, 1900, 0.3, 0);
            tone(587.33, 0.24, 'triangle', 0.18, 0.04, 880);
        },
        typeTick() {
            const pitch = 780 + Math.random() * 260;
            tone(pitch, 0.032, 'triangle', 0.11);
        },
        countdownTick(isFinal = false) {
            if (isFinal) {
                tone(1174.66, 0.24, 'triangle', 0.28, 0, 1396.91);
                tone(1760, 0.18, 'sine', 0.14, 0.02);
            } else {
                tone(784, 0.13, 'triangle', 0.24);
            }
        },
        shutter() {
            noiseBurst(0.055, 3200, 0.42, 0);
            tone(190, 0.07, 'square', 0.2, 0, 68);
            noiseBurst(0.08, 2100, 0.34, 0.06);
        },
        develop() {
            [587.33, 739.99, 880, 1174.66].forEach((n, i) => {
                tone(n, 0.36, 'triangle', 0.18, i * 0.075);
            });
        },
        trainWhistle() {
            [0, 0.27].forEach((offset, idx) => {
                const dur = idx === 0 ? 0.2 : 0.42;
                tone(440, dur, 'triangle', 0.2, offset);
                tone(554.37, dur, 'triangle', 0.18, offset);
                tone(659.25, dur, 'sine', 0.12, offset);
            });
        },
        dodge() {
            tone(300, 0.16, 'sine', 0.26, 0, 690);
            tone(520, 0.1, 'triangle', 0.14, 0.05, 860);
        },
        sad() {
            [392, 349.23, 311.13, 261.63].forEach((n, i) => {
                tone(n, 0.28, 'triangle', 0.22, i * 0.15, n * 0.93);
            });
        },
        starLight(idx = 0) {
            const base = [587.33, 739.99, 987.77][idx % 3];
            tone(base, 0.35, 'triangle', 0.24, 0);
            tone(base * 1.5, 0.42, 'sine', 0.18, 0.05);
        },
        celebrate() {
            [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((n, i) => {
                tone(n, 0.44, 'triangle', 0.22, i * 0.075);
            });
            tone(1567.98, 0.65, 'sine', 0.16, 0.38);
        },
        waxStamp() {
            tone(150, 0.16, 'triangle', 0.36, 0, 58);
            noiseBurst(0.08, 1200, 0.24, 0.01);
            tone(880, 0.38, 'sine', 0.2, 0.09);
            tone(1318.51, 0.46, 'triangle', 0.16, 0.16);
        },
        vaultOpen() {
            [659.25, 783.99, 987.77, 1318.51, 1567.98].forEach((n, i) => {
                tone(n, 0.48, 'triangle', 0.2, i * 0.08);
            });
        }
    };
})();

function syncSfxButton() {
    const btn = document.getElementById('sfx-toggle');
    const icon = document.getElementById('sfx-icon');
    if (!btn || !icon) return;
    const on = SoundFX.isEnabled();
    btn.classList.toggle('is-muted', !on);
    icon.className = on ? 'fa-solid fa-bell' : 'fa-solid fa-bell-slash';
}

function toggleSfx() {
    const on = SoundFX.toggle();
    syncSfxButton();
    showToast(on ? 'Sound effects on (crisp mode) 🔔' : 'Sound effects muted 🔕');
}

// =========================================
// 2. UPLOADED MUSIC SYSTEM (gift.mp3 ONLY — PLAYS WHEN LETTER OPENS)
// =========================================
const bgMusic = document.getElementById('bg-music');
let letterOpenedOnce = false;

function syncMusicUI(playing) {
    const musicCard = document.getElementById('music-toggle');
    const musicIcon = document.getElementById('music-icon');
    const volIcon = document.getElementById('volume-icon');
    const trackSub = document.getElementById('track-sub');

    if (musicCard) musicCard.classList.toggle('is-playing', playing);
    if (musicIcon) {
        musicIcon.classList.toggle('fa-pause', playing);
        musicIcon.classList.toggle('fa-play', !playing);
    }
    if (volIcon) {
        volIcon.classList.toggle('fa-volume-high', playing);
        volIcon.classList.toggle('fa-volume-xmark', !playing);
    }
    if (trackSub) {
        if (playing) {
            trackSub.textContent = 'Now Playing ♪';
        } else {
            trackSub.textContent = letterOpenedOnce ? 'Paused — tap play' : 'Opens with letter';
        }
    }
}

if (bgMusic) {
    bgMusic.volume = 0.78;
    bgMusic.addEventListener('play', () => syncMusicUI(true));
    bgMusic.addEventListener('pause', () => syncMusicUI(false));
    bgMusic.addEventListener('ended', () => syncMusicUI(false));
}

function startUploadedMusic() {
    if (!bgMusic) return;
    bgMusic.volume = 0.78;
    const playPromise = bgMusic.play();
    if (playPromise !== undefined) {
        playPromise.then(() => {
            syncMusicUI(true);
        }).catch(() => {
            syncMusicUI(false);
            showToast('Tap the music pill to play your song 🎵');
        });
    }
}

function toggleMusic() {
    if (!bgMusic) return;
    if (bgMusic.paused) {
        startUploadedMusic();
    } else {
        bgMusic.pause();
    }
}

// =========================================
// 3. UI UTILITIES (TOASTS, RIPPLES, SCROLL, CHAPTER NAV)
// =========================================
function showToast(message, duration = 2600) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('toast-out');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

function createRipple(event) {
    const button = event.currentTarget;
    if (!button || !event.clientX) return;
    const circle = document.createElement('span');
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;
    const rect = button.getBoundingClientRect();
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - rect.left - radius}px`;
    circle.style.top = `${event.clientY - rect.top - radius}px`;
    circle.classList.add('ripple');
    const oldRipple = button.querySelector('.ripple');
    if (oldRipple) oldRipple.remove();
    button.appendChild(circle);
}

document.querySelectorAll('.btn-primary').forEach(btn => {
    btn.addEventListener('click', createRipple);
});

function scrollToSection(id, event) {
    if (event) event.preventDefault();
    SoundFX.pop();
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: 'smooth' });
}

document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute('role') === 'button') {
        e.preventDefault();
        e.target.click();
    }
});

function updateScrollProgress() {
    const bar = document.getElementById('scroll-progress');
    if (!bar) return;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
    bar.style.width = `${pct}%`;
}

// Highlight active chapter dot on scroll
const chapterLinks = document.querySelectorAll('#chapter-nav a');
if (chapterLinks.length > 0) {
    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.id;
                chapterLinks.forEach(link => {
                    link.classList.toggle('active', link.dataset.section === id);
                });
            }
        });
    }, { threshold: 0.35 });

    chapterLinks.forEach(link => {
        const sec = document.getElementById(link.dataset.section);
        if (sec) sectionObserver.observe(sec);
    });
}

// =========================================
// 4. PERFORMANCE-TUNED AMBIENT HEARTS & REVEAL
// =========================================
function createFloatingHearts() {
    const container = document.getElementById('hearts-bg');
    const maxHearts = window.innerWidth < 768 ? 12 : 22;
    if (!container || container.childElementCount >= maxHearts) return;

    const heart = document.createElement('div');
    heart.className = 'bg-heart';
    heart.innerHTML = Math.random() > 0.25 ? '<i class="fa-solid fa-heart"></i>' : '✦';
    heart.style.left = `${Math.random() * 100}vw`;
    heart.style.fontSize = `${Math.random() * 15 + 10}px`;
    heart.style.animationDuration = `${Math.random() * 5 + 7.5}s`;
    container.appendChild(heart);
    setTimeout(() => heart.remove(), 13000);
}
setInterval(createFloatingHearts, window.innerWidth < 768 ? 950 : 680);

function createMiniHearts(x, y, count = 9) {
    const icons = ['❤️', '💖', '💕', '✨'];
    for (let i = 0; i < count; i++) {
        const h = document.createElement('div');
        h.textContent = icons[Math.floor(Math.random() * icons.length)];
        h.style.position = 'fixed';
        h.style.left = `${x}px`;
        h.style.top = `${y}px`;
        h.style.fontSize = `${Math.random() * 10 + 14}px`;
        h.style.pointerEvents = 'none';
        h.style.zIndex = '9999';
        h.style.transition = 'all 0.9s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        document.body.appendChild(h);
        void h.offsetWidth;
        h.style.transform = `translate(${(Math.random() - 0.5) * 150}px, -${Math.random() * 125 + 42}px) scale(${Math.random() * 0.6 + 0.7})`;
        h.style.opacity = '0';
        setTimeout(() => h.remove(), 950);
    }
}

const revealElements = document.querySelectorAll('.reveal');
const revealOnScroll = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
revealElements.forEach(el => revealOnScroll.observe(el));

// =========================================
// 5. ENVELOPE (STARTS music/gift.mp3!), LETTER, POLAROIDS & OPEN-WHEN
// =========================================
const envelope = document.getElementById('envelope');
let envelopeTimers = [];

function clearEnvelopeTimers() {
    envelopeTimers.forEach(t => clearTimeout(t));
    envelopeTimers = [];
}

if (envelope) {
    envelope.addEventListener('click', function () {
        const notesSection = document.getElementById('love-notes-section');
        const notebookPage = notesSection ? notesSection.querySelector('.notebook-page') : null;
        const instructions = document.getElementById('env-instructions');
        const lines = document.querySelectorAll('.letter-line');

        clearEnvelopeTimers();

        if (this.classList.contains('open')) {
            SoundFX.paper();
            this.classList.remove('open');
            this.classList.add('closing');
            setTimeout(() => this.classList.remove('closing'), 520);

            if (bgMusic && !bgMusic.paused) {
                bgMusic.pause();
            }
            if (notesSection) notesSection.style.display = 'none';
            lines.forEach(line => line.classList.remove('fade-in-text'));
            if (instructions) {
                instructions.textContent = 'Tap the seal to open letter & music';
                instructions.style.opacity = '1';
            }
            return;
        }

        // Start uploaded song synchronously inside user click gesture
        letterOpenedOnce = true;
        startUploadedMusic();
        SoundFX.envelopeOpen();

        this.classList.add('open');
        if (instructions) {
            instructions.textContent = 'Tap envelope to fold back';
            instructions.style.opacity = '0.8';
        }

        envelopeTimers.push(setTimeout(() => {
            if (notesSection) {
                notesSection.style.display = 'flex';
                if (notebookPage) notebookPage.classList.add('active');
                notesSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            lines.forEach((line, index) => {
                line.classList.remove('fade-in-text');
                envelopeTimers.push(setTimeout(() => {
                    line.classList.add('fade-in-text');
                }, 220 + index * 660));
            });
        }, 850));
    });
}

function flipCard(element) {
    element.classList.toggle('is-flipped');
    SoundFX.paper();
}

function openWhenCard(element) {
    element.classList.toggle('opened');
    SoundFX.paper();
}

// =========================================
// 6. SHUFFLED REASONS GENERATOR + FAVORITES
// =========================================
const reasons = [
    "You have the most beautiful smile in the entire world.",
    "The way you look at me makes my heart completely melt.",
    "You make me laugh without even trying.",
    "Your voice is honestly my favorite sound ever.",
    "You turn ordinary, boring days into magical memories.",
    "Your kindness and soft heart inspire me every single day.",
    "When you hug me, it feels like I'm finally home.",
    "I adore how your eyes light up when you get excited.",
    "You understand my silence just as well as my words.",
    "Even your cute angry face is impossibly adorable.",
    "You are my very first thought every morning and last at night.",
    "Your little quirks and habits make me fall harder every day.",
    "You believe in me even on the days I doubt myself.",
    "Every song somehow reminds me of you.",
    "Holding your hand feels like holding my whole world.",
    "You bring peace into my chaotic mind just by being near.",
    "I love how deeply you care about the people you love.",
    "Your laugh can fix literally any bad day in seconds.",
    "You make me want to be a better person every single day.",
    "Every memory with you is my favorite chapter.",
    "You are effortlessly gorgeous, inside and out.",
    "The way you say my name gives me butterflies every time.",
    "I love sharing my silly dreams and secrets only with you.",
    "You are my best friend, my safe place, and my true love.",
    "Time flies way too fast whenever I'm talking to you.",
    "You make loving someone feel the easiest thing in the world.",
    "I'm endlessly proud of the amazing person you are.",
    "Your warmth makes even the coldest evenings cozy.",
    "With you, forever doesn't even feel long enough.",
    "Because simply put… you are you, my Ananya. ❤️"
];

let reasonDeck = [];
let reasonsShown = 0;
let currentReasonIdx = -1;
let isTyping = false;
let favoriteReasons = [];
try {
    favoriteReasons = JSON.parse(localStorage.getItem('ananya_fav_reasons') || '[]');
} catch {
    favoriteReasons = [];
}

function syncFavUI() {
    const btn = document.getElementById('reason-fav-btn');
    const icon = document.getElementById('reason-fav-icon');
    const count = document.getElementById('fav-count');
    const isFav = currentReasonIdx >= 0 && favoriteReasons.includes(currentReasonIdx);
    if (btn) btn.classList.toggle('is-fav', isFav);
    if (icon) icon.className = isFav ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
    if (count) count.textContent = String(favoriteReasons.length);
}

function toggleFavoriteReason() {
    if (currentReasonIdx < 0) {
        showToast('Reveal a reason first to save it! 💖');
        return;
    }
    SoundFX.pop();
    const pos = favoriteReasons.indexOf(currentReasonIdx);
    if (pos >= 0) {
        favoriteReasons.splice(pos, 1);
    } else {
        favoriteReasons.push(currentReasonIdx);
        showToast('Saved to your favorite reasons! ❤️');
    }
    try {
        localStorage.setItem('ananya_fav_reasons', JSON.stringify(favoriteReasons));
    } catch {}
    syncFavUI();
}

function nextShuffledReasonIdx() {
    if (reasonDeck.length === 0) {
        reasonDeck = reasons.map((_, idx) => idx);
        for (let i = reasonDeck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [reasonDeck[i], reasonDeck[j]] = [reasonDeck[j], reasonDeck[i]];
        }
    }
    return reasonDeck.pop();
}

async function typeWriter(text, element) {
    isTyping = true;
    element.textContent = '';
    for (let i = 0; i < text.length; i++) {
        element.textContent += text.charAt(i);
        if (i % 4 === 0 && text.charAt(i) !== ' ') SoundFX.typeTick();
        await new Promise(r => setTimeout(r, Math.random() * 24 + 20));
    }
    isTyping = false;
}

function generateReason(event) {
    if (isTyping) return;
    SoundFX.pop();
    if (event && event.clientX) createMiniHearts(event.clientX, event.clientY, 10);

    currentReasonIdx = nextShuffledReasonIdx();
    reasonsShown = (reasonsShown % reasons.length) + 1;
    syncFavUI();

    const counter = document.getElementById('reason-counter');
    if (counter) {
        counter.innerHTML = `<i class="fa-solid fa-heart"></i> Reason ${reasonsShown} of ${reasons.length}`;
    }
    const fill = document.getElementById('reason-progress-fill');
    if (fill) {
        fill.style.width = `${(reasonsShown / reasons.length) * 100}%`;
    }
    const reasonText = document.getElementById('reason-text');
    if (reasonText) typeWriter(reasons[currentReasonIdx], reasonText);
}

// =========================================
// 7. COUNTDOWN TIMER
// =========================================
function updateCountdown() {
    const now = new Date();
    const bDay = new Date(now.getFullYear(), 3, 1, 0, 0, 0);
    const isToday = now.getMonth() === 3 && now.getDate() === 1;
    if (now > bDay && !isToday) bDay.setFullYear(now.getFullYear() + 1);

    const diff = Math.max(0, bDay - now);
    const pad = n => String(n).padStart(2, '0');
    const elD = document.getElementById('cd-days');
    const elH = document.getElementById('cd-hours');
    const elM = document.getElementById('cd-mins');
    const elS = document.getElementById('cd-secs');
    const msg = document.getElementById('countdown-message');

    if (isToday) {
        [elD, elH, elM, elS].forEach(el => { if (el) el.textContent = '00'; });
        if (msg) msg.textContent = 'Happy Birthday, My Love! 🎉❤️';
        return;
    }

    if (elD) elD.textContent = pad(Math.floor(diff / 86400000));
    if (elH) elH.textContent = pad(Math.floor((diff / 3600000) % 24));
    if (elM) elM.textContent = pad(Math.floor((diff / 60000) % 60));
    if (elS) elS.textContent = pad(Math.floor((diff / 1000) % 60));
    if (msg) {
        msg.textContent = diff < 86400000
            ? "It's almost here! Get ready for surprises... 🎁"
            : "Every second brings me closer to celebrating you 🎂";
    }
}
setInterval(updateCountdown, 1000);
updateCountdown();

// =========================================
// 8. LOVE EXPRESS TRAIN JOURNEY
// =========================================
function updateTrainOnScroll() {
    const train = document.getElementById('moving-train');
    const track = document.getElementById('railway-track');
    const progressLine = document.getElementById('track-progress');
    const stations = document.querySelectorAll('.station-stop');
    if (!train || !track) return;

    const trackRect = track.getBoundingClientRect();
    const windowHeight = window.innerHeight;
    const trackHeight = track.offsetHeight;
    const trainHeight = train.offsetHeight;
    const scrollDistance = (windowHeight * 0.5) - trackRect.top;
    const progress = Math.max(0, Math.min(1, scrollDistance / Math.max(1, trackHeight - trainHeight * 0.5)));
    const currentY = progress * Math.max(0, trackHeight - trainHeight);

    train.style.transform = `translateX(-50%) translateY(${currentY}px)`;
    if (progressLine) progressLine.style.height = `${Math.min(trackHeight, currentY + 34)}px`;

    stations.forEach((station) => {
        const rect = station.getBoundingClientRect();
        if (rect.top <= windowHeight * 0.65 && rect.bottom >= windowHeight * 0.18) {
            station.classList.add('station-arrived');
        } else if (rect.top > windowHeight * 0.78) {
            station.classList.remove('station-arrived');
        }
    });
}

let scrollTicking = false;
window.addEventListener('scroll', () => {
    if (!scrollTicking) {
        window.requestAnimationFrame(() => {
            updateScrollProgress();
            updateTrainOnScroll();
            scrollTicking = false;
        });
        scrollTicking = true;
    }
}, { passive: true });

window.addEventListener('resize', () => {
    updateTrainOnScroll();
    if (boothState.stickers.length > 0) renderStickerDom();
});

function playTrainWhistle() {
    SoundFX.trainWhistle();
    showToast('Choo-choo! All aboard the Love Express! 🚂💖');
}

function travelToStation(stationNumber) {
    const target = document.getElementById(`station-${stationNumber}`);
    if (target) {
        SoundFX.trainWhistle();
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

// =========================================
// 9. PROPOSAL LOGIC & ANGRY BUBU DUDU
// =========================================
let dodgeCount = 0;
const dodgePhrases = [
    "No 🥺", "Are you sure? 🥺", "Think again! 😜", "Can't catch me! 🏃💨",
    "Only YES allowed! 💖", "Pakad ke dikhao! 🙈", "Aise kaise No?! 😠",
    "Please say Yes! 🥺", "No is blocked! 🚫", "Error 404: No missing ❌",
    "Surrender to love! 💍"
];

function evadeNoButton(e) {
    if (e && e.type === 'touchstart') e.preventDefault();
    dodgeCount++;
    const noBtn = document.getElementById('btn-no');
    const yesBtn = document.getElementById('btn-yes');
    const hint = document.getElementById('dodge-hint');
    const zone = document.getElementById('proposal-zone');
    if (!noBtn || !zone) return;

    noBtn.innerHTML = dodgePhrases[dodgeCount % dodgePhrases.length];
    SoundFX.dodge();

    if (yesBtn) {
        yesBtn.style.transform = `scale(${Math.min(1.28, 1 + dodgeCount * 0.038)})`;
    }
    if (hint) {
        hint.textContent = `Dodged ${dodgeCount} ${dodgeCount === 1 ? 'time' : 'times'}! Only YES has power here! 😉💖`;
    }

    const isMobile = window.innerWidth <= 520;
    const zoneRect = zone.getBoundingClientRect();
    const btnRect = noBtn.getBoundingClientRect();
    const maxX = isMobile ? Math.max(36, (zoneRect.width - btnRect.width) * 0.42) : 160;
    const maxY = isMobile ? 42 : 66;

    let randX = (Math.random() * 2 - 1) * maxX;
    let randY = (Math.random() * 2 - 1) * maxY;
    if (Math.abs(randX) < 34) randX = (randX < 0 ? -1 : 1) * Math.min(maxX, 62);
    if (Math.abs(randY) < 22) randY = (randY < 0 ? -1 : 1) * Math.min(maxY, 36);
    noBtn.style.transform = `translate(${randX}px, ${randY}px) rotate(${Math.random() * 12 - 6}deg)`;
}

const btnNo = document.getElementById('btn-no');
if (btnNo) {
    btnNo.addEventListener('mouseenter', evadeNoButton);
    btnNo.addEventListener('touchstart', evadeNoButton, { passive: false });
}

function handleNoClick(event) {
    if (event) event.preventDefault();
    SoundFX.sad();
    const proposalState = document.getElementById('proposal-state');
    const angryState = document.getElementById('angry-state');
    if (!angryState) return;
    if (proposalState) {
        proposalState.classList.add('fade-out');
        setTimeout(() => {
            proposalState.style.display = 'none';
            angryState.classList.remove('hidden-element');
            angryState.classList.add('fade-in');
            setReactionMood('angry');
        }, 280);
    }
}

function setReactionMood(mood) {
    const gifImg = document.getElementById('angry-gif-image');
    const angryBtn = document.getElementById('mood-angry-btn');
    const sadBtn = document.getElementById('mood-sad-btn');
    SoundFX.click();
    if (mood === 'angry') {
        if (gifImg) gifImg.src = 'Gif/bubu_angry.gif';
        if (angryBtn) angryBtn.classList.add('active');
        if (sadBtn) sadBtn.classList.remove('active');
    } else {
        if (gifImg) gifImg.src = 'Gif/bubu_sad.gif';
        if (sadBtn) sadBtn.classList.add('active');
        if (angryBtn) angryBtn.classList.remove('active');
    }
}

function retryDodgeGame() {
    SoundFX.pop();
    const proposalState = document.getElementById('proposal-state');
    const angryState = document.getElementById('angry-state');
    const noBtn = document.getElementById('btn-no');
    const yesBtn = document.getElementById('btn-yes');
    const hint = document.getElementById('dodge-hint');

    if (angryState) angryState.classList.add('hidden-element');
    if (proposalState) {
        proposalState.style.display = 'flex';
        proposalState.classList.remove('fade-out');
        proposalState.classList.add('fade-in');
    }
    if (noBtn) { noBtn.style.transform = ''; noBtn.innerHTML = 'No 🥺'; }
    if (yesBtn) yesBtn.style.transform = '';
    if (hint) hint.textContent = 'Hint: "No" button loves to run away! Try hovering over it... 😜';
    dodgeCount = 0;
}

function acceptProposal(event) {
    if (event) event.preventDefault();
    SoundFX.celebrate();
    const proposalState = document.getElementById('proposal-state');
    const angryState = document.getElementById('angry-state');
    const successState = document.getElementById('success-state');
    if (angryState) angryState.classList.add('hidden-element');
    if (proposalState) proposalState.classList.add('fade-out');
    setTimeout(() => {
        if (proposalState) proposalState.style.display = 'none';
        if (successState) {
            successState.classList.remove('hidden-element');
            successState.classList.add('fade-in');
        }
        fireConfettiAndHearts();
    }, 300);
}

// =========================================
// 10. CONFETTI ENGINE
// =========================================
let confettiAnimId = null;
function fireConfettiAndHearts(goldMode = false) {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);

    canvas.style.display = 'block';
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const count = window.innerWidth < 768 ? 110 : 170;
    const colors = goldMode
        ? ['#ffe39b', '#f5b942', '#ff4d79', '#ffffff', '#ff85a2']
        : ['#ff4d79', '#b80036', '#ffffff', '#ffdde1', '#f5b942'];

    const particles = Array.from({ length: count }, () => ({
        x: canvas.width / 2 + (Math.random() - 0.5) * 140,
        y: canvas.height * 0.56,
        r: Math.random() * 7 + 4,
        dx: Math.random() * 14 - 7,
        dy: Math.random() * -20 - 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        tilt: Math.floor(Math.random() * 10) - 10,
        tiltAngleInc: Math.random() * 0.08 + 0.04,
        tiltAngle: 0,
        isHeart: Math.random() > 0.35
    }));

    function drawHeart(x, y, size, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size / 12, size / 12);
        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(0, -3, -5, -3, -5, 0);
        ctx.bezierCurveTo(-5, 3, 0, 5, 0, 8);
        ctx.bezierCurveTo(0, 5, 5, 3, 5, 0);
        ctx.bezierCurveTo(5, -3, 0, -3, 0, 0);
        ctx.fill();
        ctx.restore();
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.tiltAngle += p.tiltAngleInc;
            p.dy += 0.36;
            p.x += p.dx + Math.sin(p.tiltAngle) * 1.6;
            p.y += p.dy;
            if (p.isHeart) {
                drawHeart(p.x, p.y, p.r * 2, p.color);
            } else {
                ctx.beginPath();
                ctx.lineWidth = p.r;
                ctx.strokeStyle = p.color;
                ctx.moveTo(p.x + p.tilt + p.r, p.y);
                ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r);
                ctx.stroke();
            }
            if (p.y > canvas.height + 40) particles.splice(i, 1);
        }
        if (particles.length > 0) {
            confettiAnimId = requestAnimationFrame(draw);
        } else {
            confettiAnimId = null;
            canvas.style.display = 'none';
        }
    }
    confettiAnimId = requestAnimationFrame(draw);
}

// =========================================
// 11. GRAND FINALE: CONSTELLATION OF US & VELVET RING VAULT
// =========================================
const finaleState = {
    litStars: new Set(),
    opened: false,
    sealed: false
};

function lightPromiseStar(idx, event) {
    SoundFX.starLight(idx);
    const btn = document.querySelector(`.promise-star[data-star="${idx}"]`);
    if (btn && !btn.classList.contains('is-lit')) {
        btn.classList.add('is-lit');
        finaleState.litStars.add(idx);
        if (event && event.clientX) createMiniHearts(event.clientX, event.clientY, 8);
    }

    const subtitle = document.getElementById('finale-subtitle');
    if (finaleState.litStars.size < 3) {
        const remaining = 3 - finaleState.litStars.size;
        if (subtitle) subtitle.textContent = `${remaining} more promise ${remaining === 1 ? 'star' : 'stars'} to unlock our forever vault ✨`;
    } else if (!finaleState.opened) {
        if (subtitle) subtitle.textContent = 'All 3 stars are shining — opening our forever vault... 💍';
        setTimeout(() => openRingVault(), 420);
    }
}

function openRingVault() {
    if (finaleState.opened) {
        SoundFX.celebrate();
        fireConfettiAndHearts(true);
        return;
    }
    finaleState.opened = true;

    // Light all 3 promise stars automatically if opened directly
    document.querySelectorAll('.promise-star').forEach((s, i) => {
        s.classList.add('is-lit');
        finaleState.litStars.add(i);
    });

    SoundFX.vaultOpen();
    const vault = document.getElementById('ring-vault');
    const beams = document.getElementById('vault-light-beams');
    const cta = document.getElementById('vault-cta-btn');
    const cert = document.getElementById('forever-certificate');
    const certDate = document.getElementById('cert-date');
    const subtitle = document.getElementById('finale-subtitle');

    if (vault) vault.classList.add('opened');
    if (beams) beams.classList.add('active');
    if (cta) cta.classList.add('hidden');
    if (subtitle) subtitle.textContent = 'For Ananya — my heart, my home, my forever. ❤️';
    if (certDate) {
        certDate.textContent = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    setTimeout(() => {
        if (cert) {
            cert.classList.add('show');
            cert.setAttribute('aria-hidden', 'false');
            cert.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        SoundFX.celebrate();
        fireConfettiAndHearts(true);
    }, 850);
}

function sealCertificateYes(event) {
    finaleState.sealed = true;
    SoundFX.waxStamp();
    const seal = document.getElementById('cert-seal');
    const btn = document.getElementById('cert-btn-yes');
    if (seal) seal.classList.add('stamped');
    if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Officially Sealed Forever! 💖';
    }
    if (event && event.clientX) createMiniHearts(event.clientX, event.clientY, 14);
    fireConfettiAndHearts(true);
    showToast('Sealed with love forever, Ananya! 💍❤️');
}

function replayFinale() {
    SoundFX.click();
    finaleState.litStars.clear();
    finaleState.opened = false;
    finaleState.sealed = false;

    document.querySelectorAll('.promise-star').forEach(s => s.classList.remove('is-lit'));
    const vault = document.getElementById('ring-vault');
    const beams = document.getElementById('vault-light-beams');
    const cta = document.getElementById('vault-cta-btn');
    const cert = document.getElementById('forever-certificate');
    const seal = document.getElementById('cert-seal');
    const btn = document.getElementById('cert-btn-yes');
    const subtitle = document.getElementById('finale-subtitle');

    if (vault) vault.classList.remove('opened');
    if (beams) beams.classList.remove('active');
    if (cta) cta.classList.remove('hidden');
    if (cert) { cert.classList.remove('show'); cert.setAttribute('aria-hidden', 'true'); }
    if (seal) seal.classList.remove('stamped');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-heart-pulse"></i> Stamp "YES, Forever" 💍';
    if (subtitle) subtitle.textContent = 'Light the 3 promise stars — or tap the velvet vault — to reveal the ring & vow sealed just for you.';
}

function downloadForeverCertificate() {
    SoundFX.celebrate();
    const W = 1200, H = 800;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    // Outer gold border
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#ffe39b');
    bg.addColorStop(0.5, '#d98295');
    bg.addColorStop(1, '#f5b942');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Cream parchment card
    ctx.fillStyle = '#fffcf6';
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 26);
    ctx.fill();

    ctx.strokeStyle = 'rgba(184, 0, 54, 0.28)';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 50, 50, W - 100, H - 100, 18);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#b57b12';
    ctx.font = "700 22px 'Poppins', sans-serif";
    ctx.fillText('CERTIFICATE OF FOREVER', W / 2, 130);

    ctx.fillStyle = '#b80036';
    ctx.font = "700 84px 'Dancing Script', cursive";
    ctx.fillText('Will you marry me, Ananya?', W / 2, 265);

    ctx.fillStyle = '#4f2230';
    ctx.font = "italic 30px 'Playfair Display', serif";
    ctx.fillText('Through every sunrise, every silly laugh, every midnight talk,', W / 2, 360);
    ctx.fillText('I choose you — today and in every lifetime after. ❤️', W / 2, 410);

    // Divider line
    ctx.strokeStyle = 'rgba(184, 0, 54, 0.25)';
    ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(140, 490); ctx.lineTo(W - 140, 490); ctx.stroke();
    ctx.setLineDash([]);

    const dateStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const cols = [
        ['PROMISED TO', 'Ananya ❤️'],
        ['VALID UNTIL', 'Infinity & Beyond'],
        ['SEALED ON', dateStr]
    ];
    cols.forEach(([lbl, val], i) => {
        const x = 240 + i * 360;
        ctx.fillStyle = '#7a4554';
        ctx.font = "600 16px 'Poppins', sans-serif";
        ctx.fillText(lbl, x, 555);
        ctx.fillStyle = '#b80036';
        ctx.font = "700 34px 'Dancing Script', cursive";
        ctx.fillText(val, x, 608);
    });

    if (finaleState.sealed) {
        ctx.save();
        ctx.translate(W - 170, 175);
        ctx.rotate(-0.2);
        ctx.fillStyle = '#b80036';
        ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffe39b'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffe8b0';
        ctx.font = "700 20px 'Poppins', sans-serif";
        ctx.fillText('SEALED', 0, -4);
        ctx.fillText('YES ♥', 0, 22);
        ctx.restore();
    }

    ctx.fillStyle = '#9a6876';
    ctx.font = "500 18px 'Poppins', sans-serif";
    ctx.fillText('Crafted with all my heart for Ananya  •  Forever Yours', W / 2, 705);

    const link = document.createElement('a');
    link.download = 'ananya_certificate_of_forever.png';
    link.href = c.toDataURL('image/png');
    link.click();
    showToast('Forever Certificate saved! 💌✨');
}

// =========================================
// 12. DELUXE LOVE BOOTH STUDIO 📸✨
// =========================================
const boothState = {
    mode: 'single',
    frame: 'roses',
    filter: 'rosy',
    brightness: 100,
    warmth: 0,
    paperColor: '#fff6f8',
    timer: 3,
    mirrored: true,
    facingMode: 'user',
    stream: null,
    isBusy: false,
    singleShot: null,
    stripShots: [],
    stripAutoFilters: null,
    stickers: [],
    selectedStickerId: null,
    reel: []
};

const BASE_FILTER_MAP = {
    none: '',
    rosy: 'brightness(1.06) contrast(1.06) saturate(1.18) sepia(0.08)',
    champagne: 'brightness(1.08) contrast(1.04) saturate(1.06) sepia(0.18)',
    dream: 'brightness(1.11) contrast(0.95) saturate(1.08) hue-rotate(-6deg)',
    sunset: 'brightness(1.05) contrast(1.08) saturate(1.26) sepia(0.24)',
    vintage: 'contrast(1.08) brightness(0.98) sepia(0.42) saturate(0.84)',
    bw: 'grayscale(1) contrast(1.18) brightness(1.04)'
};

function getCombinedFilter(filterKey) {
    const base = BASE_FILTER_MAP[filterKey] || '';
    const extraB = boothState.brightness !== 100 ? `brightness(${(boothState.brightness / 100).toFixed(2)})` : '';
    const extraW = boothState.warmth > 0 ? `sepia(${(boothState.warmth / 100).toFixed(2)})` : '';
    const full = [base, extraB, extraW].filter(Boolean).join(' ');
    return full || 'none';
}

const SAMPLE_PHOTOS = [
    'images/ananya.gift.png',
    'images/ananya.gift1.png',
    'images/ananya.gift2.png',
    'images/ananya.gift4.png'
];

const roseFrameImg = new Image();
roseFrameImg.src = 'images/frame3.png';
roseFrameImg.onload = () => {
    if (boothState.singleShot || boothState.stripShots.length > 0) renderBoothOutput();
};

const boothEls = {
    stage: () => document.getElementById('booth-stage'),
    video: () => document.getElementById('video-preview'),
    canvas: () => document.getElementById('canvas-output'),
    placeholder: () => document.getElementById('camera-placeholder'),
    overlay: () => document.getElementById('live-frame-overlay'),
    stickerLayer: () => document.getElementById('sticker-layer'),
    countdown: () => document.getElementById('booth-countdown'),
    flash: () => document.getElementById('camera-flash'),
    status: () => document.getElementById('booth-status'),
    statusText: () => document.getElementById('booth-status-text'),
    notice: () => document.getElementById('booth-notice'),
    exportBar: () => document.getElementById('booth-export-bar'),
    shotBadge: () => document.getElementById('strip-shot-badge'),
    devBadge: () => document.getElementById('developing-badge'),
    camLabel: () => document.getElementById('cam-btn-label'),
    timerLabel: () => document.getElementById('timer-label'),
    snapBtn: () => document.getElementById('btn-snap'),
    switchCamBtn: () => document.getElementById('btn-switch-cam')
};

function setBoothStatus(text, stateClass = '') {
    const box = boothEls.status();
    const label = boothEls.statusText();
    if (box) {
        box.classList.remove('is-live', 'is-busy');
        if (stateClass) box.classList.add(stateClass);
    }
    if (label) label.textContent = text;
}

function showBoothNotice(message) {
    const el = boothEls.notice();
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('show', !!message);
}

function updateLivePreviewStyles() {
    const video = boothEls.video();
    const overlay = boothEls.overlay();
    if (video) {
        video.classList.toggle('unmirrored', !boothState.mirrored);
        video.style.filter = getCombinedFilter(boothState.filter);
    }
    if (overlay) {
        overlay.className = '';
        if (boothState.stream && boothState.frame !== 'none' && boothState.mode === 'single') {
            overlay.classList.add(`frame-${boothState.frame}`);
            overlay.style.display = 'block';
        } else {
            overlay.style.display = 'none';
        }
    }
}

function setBoothMode(mode) {
    if (boothState.isBusy) return;
    SoundFX.click();
    boothState.mode = mode;

    document.querySelectorAll('.mode-tab').forEach(tab => {
        const active = tab.dataset.mode === mode;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
    });

    const themeGroup = document.getElementById('strip-theme-group');
    if (themeGroup) themeGroup.style.opacity = mode === 'strip' ? '1' : '0.6';

    updateLivePreviewStyles();
    if (mode === 'single' && boothState.singleShot) {
        showCanvasOutput();
        renderBoothOutput();
    } else if (mode === 'strip' && boothState.stripShots.length > 0) {
        showCanvasOutput();
        renderBoothOutput();
    } else if (!boothState.stream) {
        showIdlePlaceholder();
    }
}

function switchDeckTab(tabName) {
    SoundFX.click();
    document.querySelectorAll('.deck-tab').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tabName));
    document.querySelectorAll('.deck-panel').forEach(panel => panel.classList.toggle('active', panel.id === `panel-${tabName}`));
}

function selectFrame(frame) {
    SoundFX.click();
    boothState.frame = frame;
    document.querySelectorAll('.frame-option').forEach(btn => btn.classList.toggle('active', btn.dataset.frame === frame));
    updateLivePreviewStyles();
    if (hasActiveBoothPhoto()) renderBoothOutput();
}

function selectFilter(filter) {
    SoundFX.click();
    boothState.filter = filter;
    boothState.stripAutoFilters = null;
    document.querySelectorAll('.filter-chip').forEach(btn => btn.classList.toggle('active', btn.dataset.filter === filter));
    updateLivePreviewStyles();
    if (hasActiveBoothPhoto()) renderBoothOutput();
}

function updateToneSliders() {
    const bEl = document.getElementById('range-brightness');
    const wEl = document.getElementById('range-warmth');
    boothState.brightness = bEl ? Number(bEl.value) : 100;
    boothState.warmth = wEl ? Number(wEl.value) : 0;
    const vb = document.getElementById('val-brightness');
    const vw = document.getElementById('val-warmth');
    if (vb) vb.textContent = `${boothState.brightness}%`;
    if (vw) vw.textContent = `${boothState.warmth}%`;
    updateLivePreviewStyles();
    if (hasActiveBoothPhoto()) renderBoothOutput();
}

function selectPaperColor(color, el) {
    SoundFX.click();
    boothState.paperColor = color;
    document.querySelectorAll('.paper-swatch').forEach(s => s.classList.remove('active'));
    if (el) el.classList.add('active');
    if (boothState.mode === 'strip' && boothState.stripShots.length > 0) renderBoothOutput();
}

function setQuickCaption(text) {
    SoundFX.click();
    const input = document.getElementById('booth-caption');
    if (input) input.value = text;
    if (hasActiveBoothPhoto()) renderBoothOutput();
}

function cycleTimer() {
    SoundFX.click();
    const options = [0, 3, 5];
    boothState.timer = options[(options.indexOf(boothState.timer) + 1) % options.length];
    const label = boothEls.timerLabel();
    if (label) label.textContent = boothState.timer === 0 ? 'Off' : `${boothState.timer}s`;
    showToast(boothState.timer === 0 ? 'Timer off ⚡' : `Countdown set to ${boothState.timer}s ⏱️`);
}

function toggleMirror() {
    SoundFX.click();
    boothState.mirrored = !boothState.mirrored;
    const btn = document.getElementById('btn-mirror');
    if (btn) btn.classList.toggle('is-active', boothState.mirrored);
    updateLivePreviewStyles();
}

function hasActiveBoothPhoto() {
    return (boothState.mode === 'single' && !!boothState.singleShot)
        || (boothState.mode === 'strip' && boothState.stripShots.length > 0);
}

function showIdlePlaceholder() {
    const video = boothEls.video();
    const canvas = boothEls.canvas();
    const placeholder = boothEls.placeholder();
    const exportBar = boothEls.exportBar();
    const stage = boothEls.stage();
    if (video) video.style.display = 'none';
    if (canvas) canvas.style.display = 'none';
    if (placeholder) placeholder.style.display = 'flex';
    if (exportBar) exportBar.classList.remove('show');
    if (stage) stage.classList.remove('strip-mode-output');
    updateLivePreviewStyles();
    setBoothStatus('Ready');
}

function showCanvasOutput(animClass = '') {
    const video = boothEls.video();
    const canvas = boothEls.canvas();
    const placeholder = boothEls.placeholder();
    const exportBar = boothEls.exportBar();
    const stage = boothEls.stage();
    const overlay = boothEls.overlay();
    if (video) video.style.display = 'none';
    if (overlay) overlay.style.display = 'none';
    if (placeholder) placeholder.style.display = 'none';
    if (canvas) {
        canvas.style.display = 'block';
        if (animClass) {
            canvas.classList.remove('developing', 'strip-printing');
            void canvas.offsetWidth;
            canvas.classList.add(animClass);
        }
    }
    if (stage) stage.classList.toggle('strip-mode-output', boothState.mode === 'strip');
    if (exportBar) exportBar.classList.add('show');
    setBoothStatus('Keepsake Ready');
}

async function startCamera() {
    showBoothNotice('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showBoothNotice('Camera requires HTTPS or localhost. Try Upload or "Try Sample" to explore the studio!');
        return;
    }
    stopCamera(true);
    setBoothStatus('Starting...', 'is-busy');

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: boothState.facingMode, width: { ideal: 1280 }, height: { ideal: 960 } },
            audio: false
        });
        boothState.stream = stream;
        const video = boothEls.video();
        if (video) { video.srcObject = stream; video.style.display = 'block'; await video.play().catch(() => {}); }
        const canvas = boothEls.canvas();
        const placeholder = boothEls.placeholder();
        const exportBar = boothEls.exportBar();
        const stage = boothEls.stage();
        const camLabel = boothEls.camLabel();
        const switchBtn = boothEls.switchCamBtn();
        if (canvas) canvas.style.display = 'none';
        if (placeholder) placeholder.style.display = 'none';
        if (exportBar) exportBar.classList.remove('show');
        if (stage) stage.classList.remove('strip-mode-output');
        if (camLabel) camLabel.textContent = 'Stop';
        if (switchBtn) switchBtn.classList.add('show');
        updateLivePreviewStyles();
        setBoothStatus('Live Camera', 'is-live');
        SoundFX.pop();
    } catch (err) {
        setBoothStatus('Ready');
        showBoothNotice(err && err.name === 'NotAllowedError'
            ? 'Camera permission denied. Allow access in browser settings, or tap Upload / Try Sample!'
            : 'Camera unavailable right now. Upload a photo or tap "Try Sample"!');
    }
}

function stopCamera(silent = false) {
    if (boothState.stream) {
        boothState.stream.getTracks().forEach(t => t.stop());
        boothState.stream = null;
    }
    const video = boothEls.video();
    const camLabel = boothEls.camLabel();
    const switchBtn = boothEls.switchCamBtn();
    if (video) { video.srcObject = null; video.style.display = 'none'; }
    if (camLabel) camLabel.textContent = 'Camera';
    if (switchBtn) switchBtn.classList.remove('show');
    updateLivePreviewStyles();
    if (!silent) hasActiveBoothPhoto() ? showCanvasOutput() : showIdlePlaceholder();
}

function toggleCamera() {
    if (boothState.isBusy) return;
    boothState.stream ? stopCamera() : startCamera();
}

async function switchCameraFacing() {
    boothState.facingMode = boothState.facingMode === 'user' ? 'environment' : 'user';
    boothState.mirrored = boothState.facingMode === 'user';
    await startCamera();
}

function drawImageCover(ctx, source, sxW, sxH, dx, dy, dW, dH, mirror = false) {
    const srcRatio = sxW / sxH;
    const dstRatio = dW / dH;
    let drawW, drawH, offsetX, offsetY;
    if (srcRatio > dstRatio) {
        drawH = sxH; drawW = sxH * dstRatio; offsetX = (sxW - drawW) / 2; offsetY = 0;
    } else {
        drawW = sxW; drawH = sxW / dstRatio; offsetX = 0; offsetY = (sxH - drawH) / 2;
    }
    ctx.save();
    ctx.translate(dx, dy);
    if (mirror) { ctx.translate(dW, 0); ctx.scale(-1, 1); }
    ctx.drawImage(source, offsetX, offsetY, drawW, drawH, 0, 0, dW, dH);
    ctx.restore();
}

function captureVideoFrame(targetW = 960, targetH = 720) {
    const video = boothEls.video();
    const off = document.createElement('canvas');
    off.width = targetW; off.height = targetH;
    drawImageCover(off.getContext('2d'), video, video.videoWidth || 640, video.videoHeight || 480, 0, 0, targetW, targetH, boothState.mirrored);
    return off;
}

function triggerBoothFlash() {
    const flash = boothEls.flash();
    if (!flash) return;
    flash.classList.remove('flash-anim');
    void flash.offsetWidth;
    flash.classList.add('flash-anim');
}

async function runCountdown(seconds) {
    if (seconds <= 0) return;
    const el = boothEls.countdown();
    for (let s = seconds; s >= 1; s--) {
        SoundFX.countdownTick(s === 1);
        if (el) {
            el.textContent = String(s);
            el.classList.remove('pop');
            void el.offsetWidth;
            el.classList.add('pop');
        }
        await new Promise(r => setTimeout(r, 820));
    }
    if (el) { el.classList.remove('pop'); el.style.display = 'none'; }
}

async function handleSnap() {
    if (boothState.isBusy) return;
    showBoothNotice('');
    if (!boothState.stream) {
        if (hasActiveBoothPhoto()) { await startCamera(); return; }
        showBoothNotice('Turn on camera, upload a photo, or tap "Try Sample" first! 📸');
        SoundFX.click();
        return;
    }

    boothState.isBusy = true;
    const snapBtn = boothEls.snapBtn();
    if (snapBtn) snapBtn.disabled = true;

    try {
        if (boothState.mode === 'single') {
            setBoothStatus('Strike a pose!', 'is-busy');
            await runCountdown(boothState.timer);
            triggerBoothFlash();
            SoundFX.shutter();
            boothState.singleShot = captureVideoFrame(960, 720);
            boothState.stripAutoFilters = null;
            stopCamera(true);
            showCanvasOutput('developing');
            renderBoothOutput();
            addToSessionReel();
            SoundFX.develop();
            showToast('Captured! Style it with frames, tone & stickers ✨');
        } else {
            boothState.stripShots = [];
            boothState.stripAutoFilters = null;
            const badge = boothEls.shotBadge();
            for (let i = 1; i <= 4; i++) {
                setBoothStatus(`Pose ${i} of 4`, 'is-busy');
                if (badge) { badge.textContent = `Shot ${i} / 4`; badge.classList.add('show'); }
                await runCountdown(i === 1 ? Math.max(boothState.timer, 2) : Math.min(boothState.timer || 2, 3));
                triggerBoothFlash();
                SoundFX.shutter();
                boothState.stripShots.push(captureVideoFrame(800, 600));
                await new Promise(r => setTimeout(r, 360));
            }
            if (badge) badge.classList.remove('show');
            stopCamera(true);
            showDevelopingSequence(true);
        }
    } finally {
        boothState.isBusy = false;
        if (snapBtn) snapBtn.disabled = false;
    }
}

function showDevelopingSequence(isStrip = false) {
    const dev = boothEls.devBadge();
    if (dev) dev.classList.add('show');
    showCanvasOutput(isStrip ? 'strip-printing' : 'developing');
    renderBoothOutput();
    SoundFX.develop();
    addToSessionReel();
    setTimeout(() => { if (dev) dev.classList.remove('show'); }, 1050);
    showToast(isStrip ? 'Your 4-Shot Love Strip printed! 🎞️💖' : 'Photo ready! ✨');
}

function loadImageUrl(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

async function loadSampleMemory() {
    SoundFX.pop();
    showBoothNotice('');
    stopCamera(true);
    try {
        if (boothState.mode === 'strip') {
            const imgs = await Promise.all(SAMPLE_PHOTOS.map(loadImageUrl));
            boothState.stripShots = imgs.map(img => {
                const off = document.createElement('canvas');
                off.width = 800; off.height = 600;
                drawImageCover(off.getContext('2d'), img, img.naturalWidth, img.naturalHeight, 0, 0, 800, 600, false);
                return off;
            });
            boothState.stripAutoFilters = null;
            triggerBoothFlash();
            SoundFX.shutter();
            showDevelopingSequence(true);
        } else {
            const pick = SAMPLE_PHOTOS[Math.floor(Math.random() * SAMPLE_PHOTOS.length)];
            const img = await loadImageUrl(pick);
            const off = document.createElement('canvas');
            off.width = 960; off.height = 720;
            drawImageCover(off.getContext('2d'), img, img.naturalWidth, img.naturalHeight, 0, 0, 960, 720, false);
            boothState.singleShot = off;
            triggerBoothFlash();
            SoundFX.shutter();
            showDevelopingSequence(false);
        }
    } catch {
        showBoothNotice('Could not load sample photo.');
    }
}

function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = (err) => { URL.revokeObjectURL(url); reject(err); };
        img.src = url;
    });
}

async function processUploadedFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => f.type.startsWith('image/'));
    if (files.length === 0) { showBoothNotice('Please select valid image file(s).'); return; }
    showBoothNotice('');
    stopCamera(true);
    try {
        const loaded = await Promise.all(files.slice(0, 4).map(loadImageFromFile));
        if (boothState.mode === 'strip') {
            boothState.stripShots = [];
            boothState.stripAutoFilters = null;
            for (let i = 0; i < 4; i++) {
                const img = loaded[i % loaded.length];
                const off = document.createElement('canvas');
                off.width = 800; off.height = 600;
                drawImageCover(off.getContext('2d'), img, img.naturalWidth, img.naturalHeight, 0, 0, 800, 600, false);
                boothState.stripShots.push(off);
            }
            if (loaded.length === 1) boothState.stripAutoFilters = ['none', 'rosy', 'sunset', 'dream'];
            triggerBoothFlash();
            SoundFX.shutter();
            showDevelopingSequence(true);
        } else {
            const img = loaded[0];
            const off = document.createElement('canvas');
            off.width = 960; off.height = 720;
            drawImageCover(off.getContext('2d'), img, img.naturalWidth, img.naturalHeight, 0, 0, 960, 720, false);
            boothState.singleShot = off;
            triggerBoothFlash();
            SoundFX.shutter();
            showDevelopingSequence(false);
        }
    } catch {
        showBoothNotice('Could not read that image. Please try another file.');
    }
}

function handleFileUpload(event) {
    processUploadedFiles(event.target.files);
    event.target.value = '';
}

const stageEl = document.getElementById('booth-stage');
if (stageEl) {
    ['dragenter', 'dragover'].forEach(n => stageEl.addEventListener(n, (e) => { e.preventDefault(); stageEl.classList.add('drag-over'); }));
    ['dragleave', 'drop'].forEach(n => stageEl.addEventListener(n, (e) => { e.preventDefault(); stageEl.classList.remove('drag-over'); }));
    stageEl.addEventListener('drop', (e) => { if (e.dataTransfer?.files) processUploadedFiles(e.dataTransfer.files); });
    stageEl.addEventListener('pointerdown', (e) => {
        if (e.target === stageEl || e.target === boothEls.canvas()) {
            boothState.selectedStickerId = null;
            renderStickerDom();
        }
    });
}

// Interactive Resizable & Rotatable Stickers
function addSticker(text, isWord = false) {
    SoundFX.pop();
    const id = `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    boothState.stickers.push({
        id, text, isWord,
        x: 0.28 + Math.random() * 0.44,
        y: 0.26 + Math.random() * 0.44,
        scale: 1,
        rot: 0
    });
    boothState.selectedStickerId = id;
    renderStickerDom();
}

function transformSelectedSticker(deltaScale, deltaRot) {
    const stk = boothState.stickers.find(s => s.id === boothState.selectedStickerId);
    if (!stk) { showToast('Tap a placed sticker first to resize/rotate!'); return; }
    SoundFX.click();
    stk.scale = Math.max(0.55, Math.min(2.2, +(stk.scale + deltaScale).toFixed(2)));
    stk.rot = stk.rot + deltaRot;
    renderStickerDom();
}

function deleteSelectedSticker() {
    if (!boothState.selectedStickerId) { showToast('Tap a sticker first to delete!'); return; }
    SoundFX.click();
    boothState.stickers = boothState.stickers.filter(s => s.id !== boothState.selectedStickerId);
    boothState.selectedStickerId = null;
    renderStickerDom();
}

function clearStickers() {
    if (boothState.stickers.length === 0) return;
    SoundFX.click();
    boothState.stickers = [];
    boothState.selectedStickerId = null;
    renderStickerDom();
}

function getActiveContentBox() {
    const layer = boothEls.stickerLayer();
    const canvas = boothEls.canvas();
    if (!layer) return { left: 0, top: 0, width: 1, height: 1 };
    const layerRect = layer.getBoundingClientRect();
    if (!canvas || canvas.style.display === 'none' || !canvas.width || !canvas.height) {
        return { left: 0, top: 0, width: layerRect.width || 1, height: layerRect.height || 1 };
    }
    const cRect = canvas.getBoundingClientRect();
    const scale = Math.min(cRect.width / canvas.width, cRect.height / canvas.height);
    const drawW = canvas.width * scale;
    const drawH = canvas.height * scale;
    return {
        left: (cRect.left - layerRect.left) + (cRect.width - drawW) / 2,
        top: (cRect.top - layerRect.top) + (cRect.height - drawH) / 2,
        width: drawW || 1,
        height: drawH || 1
    };
}

function applyStickerDomTransform(el, stk, box) {
    el.style.left = `${box.left + stk.x * box.width}px`;
    el.style.top = `${box.top + stk.y * box.height}px`;
    el.style.transform = `translate(-50%, -50%) scale(${stk.scale}) rotate(${stk.rot}deg)`;
}

function renderStickerDom() {
    const layer = boothEls.stickerLayer();
    const label = document.getElementById('toolbar-label');
    if (!layer) return;
    layer.innerHTML = '';
    const box = getActiveContentBox();

    const selected = boothState.stickers.find(s => s.id === boothState.selectedStickerId);
    if (label) {
        label.textContent = selected ? `Editing: ${selected.text}` : 'Tap a placed sticker to edit';
    }

    boothState.stickers.forEach(stk => {
        const el = document.createElement('div');
        el.className = `placed-sticker${stk.isWord ? ' is-word' : ''}${stk.id === boothState.selectedStickerId ? ' is-selected' : ''}`;
        el.textContent = stk.text;
        applyStickerDomTransform(el, stk, box);

        let dragging = false;
        el.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            if (boothState.selectedStickerId !== stk.id) {
                boothState.selectedStickerId = stk.id;
                renderStickerDom();
                return;
            }
            dragging = true;
            el.setPointerCapture(e.pointerId);
        });
        el.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const lr = layer.getBoundingClientRect();
            const cur = getActiveContentBox();
            stk.x = Math.max(0.05, Math.min(0.95, (e.clientX - lr.left - cur.left) / cur.width));
            stk.y = Math.max(0.05, Math.min(0.95, (e.clientY - lr.top - cur.top) / cur.height));
            applyStickerDomTransform(el, stk, cur);
        });
        el.addEventListener('pointerup', () => { dragging = false; });
        el.addEventListener('pointercancel', () => { dragging = false; });
        el.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            SoundFX.click();
            boothState.stickers = boothState.stickers.filter(item => item.id !== stk.id);
            if (boothState.selectedStickerId === stk.id) boothState.selectedStickerId = null;
            renderStickerDom();
        });
        layer.appendChild(el);
    });
}

function drawFilteredPhoto(ctx, src, dx, dy, dW, dH, filterKey, applyBeauty) {
    const fStr = getCombinedFilter(filterKey);
    ctx.save();
    ctx.filter = fStr;
    ctx.drawImage(src, dx, dy, dW, dH);
    if (applyBeauty) {
        ctx.globalAlpha = 0.2;
        ctx.filter = `${fStr !== 'none' ? fStr + ' ' : ''}blur(1.4px)`;
        ctx.drawImage(src, dx, dy, dW, dH);
        ctx.globalAlpha = 0.08;
        ctx.filter = 'brightness(1.22)';
        ctx.drawImage(src, dx, dy, dW, dH);
    }
    ctx.restore();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function isDarkColor(hex) {
    const num = parseInt(hex.replace('#', ''), 16);
    return (((num >> 16) & 255) * 0.299 + ((num >> 8) & 255) * 0.587 + (num & 255) * 0.114) < 128;
}

function drawStickersOntoCanvas(ctx, width, height) {
    boothState.stickers.forEach(stk => {
        ctx.save();
        ctx.translate(stk.x * width, stk.y * height);
        ctx.rotate((stk.rot * Math.PI) / 180);
        ctx.scale(stk.scale, stk.scale);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (stk.isWord) {
            const fs = Math.round(Math.min(width, height) * 0.055);
            ctx.font = `700 ${fs}px 'Dancing Script', cursive`;
            const bw = ctx.measureText(stk.text).width + fs * 1.3;
            const bh = fs * 1.75;
            const grad = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
            grad.addColorStop(0, '#ff4d79'); grad.addColorStop(1, '#b80036');
            ctx.fillStyle = grad;
            drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
            ctx.fill();
            ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.fillText(stk.text, 0, 2);
        } else {
            ctx.font = `${Math.round(Math.min(width, height) * 0.095)}px Arial`;
            ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = 10;
            ctx.fillText(stk.text, 0, 0);
        }
        ctx.restore();
    });
}

function renderBoothOutput() {
    const canvas = boothEls.canvas();
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const caption = document.getElementById('booth-caption')?.value.trim() || '';
    const showDate = !!document.getElementById('date-toggle')?.checked;
    const showCut = !!document.getElementById('cutline-toggle')?.checked;
    const applyBeauty = !!document.getElementById('beauty-toggle')?.checked;
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    if (boothState.mode === 'strip' && boothState.stripShots.length > 0) {
        const W = 460, padX = 28, padTop = 30, gap = 22;
        const slotW = W - padX * 2, slotH = Math.round(slotW * 0.72), footerH = 136;
        const H = padTop + slotH * 4 + gap * 3 + footerH;
        canvas.width = W; canvas.height = H;

        ctx.fillStyle = boothState.paperColor;
        ctx.fillRect(0, 0, W, H);
        const dark = isDarkColor(boothState.paperColor);

        ctx.strokeStyle = dark ? 'rgba(245,185,66,0.48)' : 'rgba(184,0,54,0.18)';
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, 10, 10, W - 20, H - 20, 14);
        ctx.stroke();

        for (let i = 0; i < 4; i++) {
            const shot = boothState.stripShots[i % boothState.stripShots.length];
            const y = padTop + i * (slotH + gap);
            const fKey = boothState.stripAutoFilters ? boothState.stripAutoFilters[i] : boothState.filter;
            ctx.save();
            drawRoundedRect(ctx, padX, y, slotW, slotH, 12);
            ctx.clip();
            drawFilteredPhoto(ctx, shot, padX, y, slotW, slotH, fKey, applyBeauty);
            ctx.restore();
            ctx.strokeStyle = dark ? 'rgba(255,255,255,0.2)' : 'rgba(184,0,54,0.16)';
            ctx.lineWidth = 2;
            drawRoundedRect(ctx, padX, y, slotW, slotH, 12);
            ctx.stroke();
        }

        if (showCut) {
            const lineY = H - footerH + 14;
            ctx.save();
            ctx.strokeStyle = dark ? 'rgba(255,227,155,0.42)' : 'rgba(184,0,54,0.32)';
            ctx.setLineDash([6, 6]);
            ctx.beginPath(); ctx.moveTo(26, lineY); ctx.lineTo(W - 26, lineY); ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '14px Arial'; ctx.textAlign = 'center';
            ctx.fillStyle = dark ? '#ffe39b' : '#b80036';
            ctx.fillText('✂  ♥  ✂', W / 2, lineY + 4);
            ctx.restore();
        }

        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = dark ? '#ffe4ec' : '#b80036';
        ctx.font = "700 32px 'Dancing Script', cursive";
        ctx.fillText(caption || 'Forever Yours, Ananya ❤️', W / 2, H - 68);
        if (showDate) {
            ctx.fillStyle = dark ? 'rgba(255,228,236,0.72)' : '#7a4554';
            ctx.font = "600 12px 'Poppins', sans-serif";
            ctx.fillText(`ANANYA'S LOVE BOOTH  •  ${dateStr.toUpperCase()}`, W / 2, H - 34);
        }
        ctx.restore();
        if (boothState.stickers.length > 0) requestAnimationFrame(renderStickerDom);
        return;
    }

    if (!boothState.singleShot) return;
    const W = 960;
    const H = boothState.frame === 'polaroid' ? 840 : 720;
    canvas.width = W; canvas.height = H;
    ctx.clearRect(0, 0, W, H);

    if (boothState.frame === 'polaroid') {
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        drawFilteredPhoto(ctx, boothState.singleShot, 40, 40, W - 80, H - 180, boothState.filter, applyBeauty);
        ctx.save(); ctx.textAlign = 'center';
        ctx.fillStyle = '#b80036'; ctx.font = "700 50px 'Dancing Script', cursive";
        ctx.fillText(caption || 'Forever Yours, Ananya ❤️', W / 2, H - 78);
        if (showDate) { ctx.fillStyle = '#7a4554'; ctx.font = "500 18px 'Poppins', sans-serif"; ctx.fillText(dateStr, W / 2, H - 36); }
        ctx.restore();
    } else {
        drawFilteredPhoto(ctx, boothState.singleShot, 0, 0, W, H, boothState.filter, applyBeauty);

        if (boothState.frame === 'roses' && roseFrameImg.complete && roseFrameImg.naturalWidth > 0) {
            ctx.drawImage(roseFrameImg, 0, 0, W, H);
            if (caption) {
                ctx.save(); ctx.textAlign = 'center'; ctx.font = "700 34px 'Dancing Script', cursive";
                ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(130,0,35,0.75)'; ctx.shadowBlur = 10;
                ctx.fillText(caption, W / 2, 54); ctx.restore();
            }
        } else if (boothState.frame === 'valentine') {
            ctx.save();
            ctx.lineWidth = 30; ctx.strokeStyle = '#b80036'; ctx.strokeRect(15, 15, W - 30, H - 30);
            ctx.lineWidth = 3; ctx.strokeStyle = '#f5b942'; ctx.strokeRect(32, 32, W - 64, H - 64);
            ctx.textAlign = 'center'; ctx.font = '32px Arial';
            ['❤️', '✨', '❤️'].forEach((em, idx) => ctx.fillText(em, 110 + idx * 370, 62));
            if (caption) { ctx.font = "700 38px 'Dancing Script', cursive"; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 10; ctx.fillText(caption, W / 2, H - 56); }
            ctx.restore();
        } else if (boothState.frame === 'blossom') {
            ctx.save();
            ctx.lineWidth = 24; ctx.strokeStyle = '#ffd6e6'; ctx.strokeRect(12, 12, W - 24, H - 24);
            ctx.lineWidth = 3; ctx.strokeStyle = '#ff85a2'; ctx.strokeRect(28, 28, W - 56, H - 56);
            ctx.font = '44px Arial'; ctx.textAlign = 'center';
            ctx.fillText('🌸', 54, 68); ctx.fillText('🌸', W - 54, 68);
            ctx.fillText('🌸', 54, H - 40); ctx.fillText('🌸', W - 54, H - 40);
            if (caption) { ctx.font = "700 40px 'Dancing Script', cursive"; ctx.fillStyle = '#fff'; ctx.shadowColor = '#b80036'; ctx.shadowBlur = 12; ctx.fillText(caption, W / 2, H - 52); }
            ctx.restore();
        } else if (boothState.frame === 'noir') {
            ctx.save();
            ctx.lineWidth = 32; ctx.strokeStyle = '#14080c'; ctx.strokeRect(16, 16, W - 32, H - 32);
            ctx.lineWidth = 2.5; ctx.strokeStyle = '#f5b942'; ctx.strokeRect(36, 36, W - 72, H - 72);
            if (caption) { ctx.textAlign = 'center'; ctx.font = "italic 600 32px 'Playfair Display', serif"; ctx.fillStyle = '#ffe39b'; ctx.shadowColor = '#000'; ctx.shadowBlur = 10; ctx.fillText(caption, W / 2, H - 56); }
            ctx.restore();
        } else if (boothState.frame === 'lace') {
            ctx.save();
            ctx.lineWidth = 22; ctx.strokeStyle = '#ffd1df'; ctx.strokeRect(11, 11, W - 22, H - 22);
            ctx.lineWidth = 5; ctx.strokeStyle = '#ff4d79'; ctx.setLineDash([16, 12]); ctx.strokeRect(24, 24, W - 48, H - 48); ctx.setLineDash([]);
            ctx.font = '44px Arial'; ctx.textAlign = 'center';
            ctx.fillText('💕', 58, 72); ctx.fillText('💕', W - 58, 72); ctx.fillText('🎀', 58, H - 42); ctx.fillText('🎀', W - 58, H - 42);
            if (caption) { ctx.font = "700 40px 'Dancing Script', cursive"; ctx.fillStyle = '#fff'; ctx.shadowColor = '#b80036'; ctx.shadowBlur = 12; ctx.fillText(caption, W / 2, H - 54); }
            ctx.restore();
        } else if (boothState.frame === 'film') {
            ctx.save();
            ctx.fillStyle = '#181014'; ctx.fillRect(0, 0, W, 62); ctx.fillRect(0, H - 62, W, 62);
            ctx.fillStyle = '#fff5f7';
            for (let x = 26; x < W - 26; x += 56) {
                drawRoundedRect(ctx, x, 18, 28, 26, 6); ctx.fill();
                drawRoundedRect(ctx, x, H - 44, 28, 26, 6); ctx.fill();
            }
            if (showDate) { ctx.fillStyle = '#ffb347'; ctx.font = "600 18px 'Poppins', sans-serif"; ctx.textAlign = 'right'; ctx.fillText(dateStr, W - 26, H - 80); }
            if (caption) { ctx.fillStyle = '#fff'; ctx.font = "italic 600 28px 'Playfair Display', serif"; ctx.textAlign = 'left'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8; ctx.fillText(caption, 28, H - 80); }
            ctx.restore();
        } else if (caption) {
            ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 10;
            ctx.font = "700 40px 'Dancing Script', cursive"; ctx.fillText(caption, W / 2, H - 46); ctx.restore();
        }

        if (showDate && boothState.frame !== 'film' && boothState.frame !== 'polaroid') {
            ctx.save(); ctx.textAlign = 'right'; ctx.font = "600 16px 'Poppins', sans-serif";
            ctx.fillStyle = boothState.frame === 'noir' ? '#ffe39b' : 'rgba(255,255,255,0.92)';
            ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6;
            ctx.fillText(dateStr, W - 40, H - 30); ctx.restore();
        }
    }
    if (boothState.stickers.length > 0) requestAnimationFrame(renderStickerDom);
}

function buildExportCanvas() {
    const src = boothEls.canvas();
    const out = document.createElement('canvas');
    out.width = src.width; out.height = src.height;
    const octx = out.getContext('2d');
    octx.drawImage(src, 0, 0);
    drawStickersOntoCanvas(octx, out.width, out.height);
    return out;
}

function downloadPhoto() {
    if (!hasActiveBoothPhoto()) { showToast('Take or upload a photo first! 📸'); return; }
    const link = document.createElement('a');
    link.download = boothState.mode === 'strip' ? `ananya_love_strip_${Date.now()}.png` : `ananya_love_booth_${Date.now()}.png`;
    link.href = buildExportCanvas().toDataURL('image/png');
    link.click();
    SoundFX.celebrate();
    fireConfettiAndHearts();
    showToast('Keepsake saved! 💖');
}

async function sharePhoto() {
    if (!hasActiveBoothPhoto()) { showToast('Take or upload a photo first! 📸'); return; }
    try {
        const out = buildExportCanvas();
        const blob = await new Promise(res => out.toBlob(res, 'image/png'));
        const file = new File([blob], 'ananya_love_booth.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: "Ananya's Love Booth", text: 'Made with love! 💖', files: [file] });
            SoundFX.pop();
        } else {
            downloadPhoto();
        }
    } catch {
        showToast('Saved locally — share it with love! 💕');
    }
}

async function copyPhotoToClipboard() {
    if (!hasActiveBoothPhoto()) { showToast('Take or upload a photo first! 📸'); return; }
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        showToast('Use Save instead on this browser! 💾'); return;
    }
    try {
        const out = buildExportCanvas();
        const blob = await new Promise(res => out.toBlob(res, 'image/png'));
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        SoundFX.pop();
        showToast('Copied! Paste & share it 💕');
    } catch {
        showToast('Could not copy automatically — tap Save instead!');
    }
}

function retakePhoto() {
    SoundFX.click();
    boothState.stickers = []; boothState.selectedStickerId = null; renderStickerDom();
    if (boothState.mode === 'strip') { boothState.stripShots = []; boothState.stripAutoFilters = null; }
    else boothState.singleShot = null;
    startCamera();
}

function clearBooth() {
    SoundFX.click();
    boothState.singleShot = null; boothState.stripShots = []; boothState.stripAutoFilters = null;
    boothState.stickers = []; boothState.selectedStickerId = null; renderStickerDom();
    stopCamera(true);
    showIdlePlaceholder();
}

function addToSessionReel() {
    boothState.reel.unshift({
        dataUrl: buildExportCanvas().toDataURL('image/png'),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    if (boothState.reel.length > 10) boothState.reel.pop();
    renderSessionReel();
}

function renderSessionReel() {
    const wrap = document.getElementById('booth-reel-wrap');
    const reel = document.getElementById('booth-reel');
    const count = document.getElementById('reel-count');
    if (!wrap || !reel) return;
    if (count) count.textContent = String(boothState.reel.length);
    wrap.classList.toggle('show', boothState.reel.length > 0);
    reel.innerHTML = '';
    boothState.reel.forEach((item, idx) => {
        const thumb = document.createElement('button');
        thumb.className = 'reel-thumb';
        thumb.title = `Download keepsake (${item.timestamp})`;
        const img = document.createElement('img');
        img.src = item.dataUrl; img.alt = `Snapshot ${idx + 1}`;
        thumb.appendChild(img);
        thumb.addEventListener('click', () => {
            SoundFX.pop();
            const a = document.createElement('a');
            a.download = `ananya_keepsake_${idx + 1}.png`;
            a.href = item.dataUrl; a.click();
            showToast('Re-downloaded keepsake! 💝');
        });
        reel.appendChild(thumb);
    });
}

function clearReel() {
    SoundFX.click();
    boothState.reel = [];
    renderSessionReel();
}

document.addEventListener('DOMContentLoaded', () => {
    syncSfxButton();
    syncMusicUI(false);
    syncFavUI();
    updateScrollProgress();
    updateTrainOnScroll();
    const mirrorBtn = document.getElementById('btn-mirror');
    if (mirrorBtn) mirrorBtn.classList.toggle('is-active', boothState.mirrored);
});
