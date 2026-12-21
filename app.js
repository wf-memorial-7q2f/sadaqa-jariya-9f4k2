/* صدقة جارية على روح الأستاذ الدكتور وليد حسن فهمي */
(() => {
    'use strict';

    const SB_URL = 'https://omcbauyrnzfnqfxqiqja.supabase.co';
    const SB_KEY = 'sb_publishable_Pz0Xhl6SDo9QP0qWHxH4ow_8-4i8HbR';
    const POPULAR = [36, 67, 55, 56, 18, 1, 112, 113, 114];

    const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    const ar = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
    const $ = (id) => document.getElementById(id);

    const store = {
        get(key, fallback) {
            try {
                const raw = window.localStorage.getItem(key);
                return raw === null ? fallback : JSON.parse(raw);
            } catch {
                return fallback;
            }
        },
        set(key, value) {
            try {
                window.localStorage.setItem(key, JSON.stringify(value));
            } catch {
                /* التخزين غير متاح: نكمل في الذاكرة */
            }
        }
    };

    const buzz = (ms) => {
        try {
            if (navigator.vibrate) navigator.vibrate(ms);
        } catch {
            /* لا اهتزاز */
        }
    };

    /* ---------- content ---------- */

    const loadJSON = (path) => fetch(path, { cache: 'force-cache' }).then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
    });

    function renderContent(data) {
        $('bio').innerHTML = data.bio.map((text) => `<p>${text}</p>`).join('');

        $('adhkar').innerHTML = data.adhkar.map((text) => `<p class="dhikr">${text}</p>`).join('');

        $('duaText').innerHTML = data.dua.map((text) => `<p>${text}</p>`).join('');

        $('timeline').innerHTML = data.timeline
            .map((item) => `<li><span class="year">${item.year}</span><span>${item.text}</span></li>`)
            .join('');

        $('works').innerHTML = data.works
            .map(
                (work) => `<li>
                    <p class="work-title">${work.title}</p>
                    <p class="work-meta">${work.meta}</p>
                    <a href="${work.href}" target="_blank" rel="noopener noreferrer">المصدر</a>
                </li>`
            )
            .join('');
    }

    /* ---------- quran reader ---------- */

    let surahIndex = [];
    let bismillah = '';
    let current = null;
    let picked = Number(store.get('wf.surah', 36)) || 36;
    const surahCache = new Map();

    function renderChips() {
        $('surahChips').innerHTML = POPULAR.map((n) => {
            const surah = surahIndex.find((s) => s.n === n);
            if (!surah) return '';
            return `<button class="chip" type="button" data-surah="${n}" aria-pressed="${n === picked}">${surah.name.replace(/^سُورَةُ\s*/, '')}</button>`;
        }).join('');
    }

    function renderSurah(data) {
        current = data;
        const ayahs = data.ayahs
            .map((text, i) => `<span class="ayah">${text}<span class="ayah-num">${ar(i + 1)}</span> </span>`)
            .join('');
        $('mushaf').innerHTML = `
            <p class="surah-name">${data.name}</p>
            ${data.bism ? `<p class="bism">${bismillah}</p>` : ''}
            <p class="ayat">${ayahs}</p>`;
        $('mushaf').scrollTop = 0;
        $('mushafMeta').innerHTML = `${ar(data.count)} آية · <a href="https://quran.com/${data.n}" target="_blank" rel="noopener noreferrer">افتحها في المصحف</a>`;
        renderChips();
    }

    async function openSurah(n) {
        if (!Number.isInteger(n) || n < 1 || n > 114) return;
        picked = n;
        store.set('wf.surah', n);
        renderChips();
        if (surahCache.has(n)) {
            renderSurah(surahCache.get(n));
            return;
        }
        $('mushaf').innerHTML = '<p class="mushaf-loading">جارٍ فتح المصحف…</p>';
        try {
            const data = await loadJSON(`data/surahs/${n}.json`);
            surahCache.set(n, data);
            if (picked === n) renderSurah(data);
        } catch {
            $('mushaf').innerHTML = '<p class="mushaf-loading">تعذّر فتح السورة الآن. تحقّق من الاتصال ثم أعد المحاولة.</p>';
        }
    }

    function normalize(text) {
        return text
            .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '')
            .replace(/[أإآٱ]/g, 'ا')
            .replace(/ى/g, 'ي')
            .replace(/ة/g, 'ه')
            .trim();
    }

    function searchSurah(raw) {
        const value = raw.trim();
        const note = $('surahNote');
        if (!value) {
            note.textContent = 'اكتب رقم السورة أو جزءاً من اسمها.';
            note.hidden = false;
            return;
        }
        const latin = Number(value.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))));
        if (Number.isInteger(latin) && latin >= 1 && latin <= 114) {
            note.hidden = true;
            openSurah(latin);
            return;
        }
        const wanted = normalize(value);
        const found = surahIndex.find((s) => normalize(s.name).includes(wanted));
        if (found) {
            note.hidden = true;
            openSurah(found.n);
        } else {
            note.textContent = 'لم أجد سورة بهذا الاسم. جرّب رقم السورة من ١ إلى ١١٤.';
            note.hidden = false;
        }
    }

    async function initReader() {
        try {
            const data = await loadJSON('data/index.json');
            surahIndex = data.index;
            bismillah = data.bismillah;
        } catch {
            $('mushaf').innerHTML = '<p class="mushaf-loading">تعذّر تحميل المصحف الآن.</p>';
            return;
        }
        renderChips();
        openSurah(picked);

        $('surahChips').addEventListener('click', (event) => {
            const chip = event.target.closest('[data-surah]');
            if (chip) openSurah(Number(chip.dataset.surah));
        });

        $('surahForm').addEventListener('submit', (event) => {
            event.preventDefault();
            searchSurah($('surahQuery').value);
        });
    }

    /* ---------- counters ---------- */

    function makeCounter(key, nodes) {
        let value = Number(store.get(key, 0)) || 0;
        const paint = () => nodes.forEach((node) => {
            node.textContent = ar(value);
        });
        const bump = (delta) => {
            value = Math.max(0, value + delta);
            store.set(key, value);
            paint();
            return value;
        };
        paint();
        return { bump, get value() { return value; } };
    }

    let readCounter;
    let ameenCounter;
    let tasbih;

    function initCounters() {
        readCounter = makeCounter('wf.read', [$('readCount')]);
        ameenCounter = makeCounter('wf.ameen', [$('ameenCount')]);
        tasbih = makeCounter('wf.tasbih', [$('tasbihCount'), $('beadCount'), $('fabCount')]);

        $('readBtn').addEventListener('click', () => {
            readCounter.bump(1);
            buzz(8);
        });
        $('readReset').addEventListener('click', () => readCounter.bump(-readCounter.value));

        $('ameenBtn').addEventListener('click', () => {
            ameenCounter.bump(1);
            buzz(8);
        });
        $('ameenReset').addEventListener('click', () => ameenCounter.bump(-ameenCounter.value));

        $('tasbihCountBtn').addEventListener('click', () => {
            tasbih.bump(1);
            buzz(8);
        });
        $('tasbihReset').addEventListener('click', () => tasbih.bump(-tasbih.value));
        $('beadReset').addEventListener('click', () => tasbih.bump(-tasbih.value));
    }

    /* ---------- floating tasbih ---------- */

    function initTasbih() {
        const fab = $('tasbihFab');
        const wrap = $('tasbihSheet');
        const bead = $('beadBtn');
        let lastFocus = null;

        const open = () => {
            lastFocus = document.activeElement;
            wrap.hidden = false;
            document.body.style.overflow = 'hidden';
            fab.setAttribute('aria-expanded', 'true');
            bead.focus({ preventScroll: true });
        };
        const close = () => {
            wrap.hidden = true;
            document.body.style.overflow = '';
            fab.setAttribute('aria-expanded', 'false');
            if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        };

        fab.addEventListener('click', () => {
            fab.classList.add('pulse');
            window.setTimeout(() => fab.classList.remove('pulse'), 420);
            open();
        });

        wrap.addEventListener('click', (event) => {
            if (event.target.closest('[data-close]')) close();
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !wrap.hidden) close();
        });

        bead.addEventListener('click', () => {
            tasbih.bump(1);
            buzz(10);
            bead.classList.add('tap');
            window.setTimeout(() => bead.classList.remove('tap'), 150);
        });
    }

    /* ---------- tributes ---------- */

    const mountedAt = Date.now();

    function formatDate(iso) {
        try {
            const date = new Date(iso);
            return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
        } catch {
            return '';
        }
    }

    function initTributes() {
        const list = $('tributeList');
        const empty = $('tributeEmpty');
        const note = $('tributeNote');
        const form = $('tributeForm');
        const nameField = $('tributeName');
        const bodyField = $('tributeBody');
        const honey = $('tributeHoney');
        const submit = $('tributeSubmit');
        let items = null;
        let sending = false;

        const say = (message) => {
            note.textContent = message;
            note.hidden = false;
        };

        const row = (item) => {
            const li = document.createElement('li');
            li.className = 'tribute';
            const head = document.createElement('div');
            head.className = 'tribute-head';
            const name = document.createElement('span');
            name.className = 'tribute-name';
            name.textContent = item.name;
            const date = document.createElement('span');
            date.className = 'tribute-date';
            date.textContent = formatDate(item.created_at);
            head.append(name, date);
            const body = document.createElement('p');
            body.className = 'tribute-body';
            body.textContent = item.body;
            li.append(head, body);
            return li;
        };

        const paint = () => {
            list.textContent = '';
            (items || []).forEach((item) => list.append(row(item)));
            empty.hidden = Boolean(items && items.length);
        };

        const load = async () => {
            try {
                const response = await fetch(
                    `${SB_URL}/rest/v1/comments?select=id,name,body,created_at&order=created_at.desc&limit=60`,
                    { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } }
                );
                if (!response.ok) throw new Error(String(response.status));
                items = await response.json();
                paint();
            } catch {
                items = [];
                paint();
                say('تعذّر تحميل الكلمات الآن. تحقّق من الاتصال ثم أعد تحميل الصفحة.');
            }
        };

        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (sending) return;
            note.hidden = true;

            const name = nameField.value.trim();
            const body = bodyField.value.trim();

            if (honey.value.trim()) return;
            if (name.length < 2) return say('اكتب اسمك، ولو باسم واحد.');
            if (body.length < 3) return say('اكتب كلمتك أولاً.');
            if (body.length > 600) return say('الكلمة أطول من المسموح. اختصرها قليلاً.');
            if (/(https?:\/\/|www\.|t\.me\/|\.ly\/)/i.test(body)) return say('لا تُقبل الروابط في الكلمات.');
            if (Date.now() - mountedAt < 4000) return say('انتظر لحظة ثم أعد الإرسال.');

            const last = Number(store.get('wf.lastpost', 0)) || 0;
            if (Date.now() - last < 60000) return say('أرسلتَ كلمة قريباً. انتظر دقيقة قبل أخرى.');
            if ((items || []).some((item) => item.body === body)) return say('هذه الكلمة موجودة بالفعل.');

            sending = true;
            submit.disabled = true;
            submit.textContent = 'جارٍ النشر';
            try {
                const response = await fetch(`${SB_URL}/rest/v1/comments`, {
                    method: 'POST',
                    headers: {
                        apikey: SB_KEY,
                        Authorization: `Bearer ${SB_KEY}`,
                        'Content-Type': 'application/json',
                        Prefer: 'return=representation'
                    },
                    body: JSON.stringify({ name, body })
                });
                if (!response.ok) throw new Error(String(response.status));
                const rows = await response.json();
                items = [...rows, ...(items || [])];
                paint();
                nameField.value = '';
                bodyField.value = '';
                store.set('wf.lastpost', Date.now());
                say('نُشرت كلمتك، جزاك الله خيراً.');
                buzz(12);
            } catch {
                say('تعذّر نشر الكلمة الآن. تحقّق من الاتصال ثم أعد المحاولة.');
            } finally {
                sending = false;
                submit.disabled = false;
                submit.textContent = 'أرسل الكلمة';
            }
        });

        load();
    }

    /* ---------- reveal on scroll ---------- */

    function initReveal() {
        const sections = [...document.querySelectorAll('.section')];
        if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            sections.forEach((section) => section.classList.add('reveal', 'in'));
            return;
        }
        sections.forEach((section) => section.classList.add('reveal'));
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('in');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
        );
        sections.forEach((section) => observer.observe(section));
    }

    /* ---------- the tasbih bar steps aside for form controls ---------- */

    function initDock() {
        const dock = document.querySelector('.fab-dock');
        if (!dock) return;
        const sel = '.tribute-form input:not(.honey), .tribute-form textarea, .tribute-form button';
        let queued = false;

        function check() {
            queued = false;
            const rect = dock.getBoundingClientRect();
            const band = window.innerHeight - (rect.height || 68);
            let hit = false;
            document.querySelectorAll(sel).forEach((el) => {
                const r = el.getBoundingClientRect();
                if (!r.width || !r.height) return;
                if (r.bottom > band - 6 && r.top < window.innerHeight) hit = true;
            });
            dock.classList.toggle('is-tucked', hit);
        }

        function onScroll() {
            if (queued) return;
            queued = true;
            window.requestAnimationFrame(check);
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', check);
        check();
    }

    /* ---------- boot ---------- */

    initCounters();
    initTasbih();
    initDock();
    initTributes();
    initReveal();
    initReader();
    loadJSON('data/content.json').then(renderContent).catch(() => {
        /* تبقى الأقسام فارغة إن تعذّر التحميل */
    });
})();
