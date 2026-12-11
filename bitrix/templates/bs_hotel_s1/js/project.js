/**
 * ModalBanner — промо-баннер по центру окна.
 *
 * ПАМЯТЬ ИНДИВИДУАЛЬНАЯ: на каждый баннер своя cookie.
 *   имя      = data-cookie-prefix + data-banner-id   →  modal_banner_12
 *   значение = timestamp (мс), до которого баннер скрыт
 *   expires  = тот же момент — браузер сам удалит куку, и баннер снова покажется
 * Никакого общего списка: сроки жизни разных баннеров не влияют друг на друга.
 *
 * ПЕРЕХОД ПО ССЫЛКЕ: клик по баннеру считается закрытием.
 *   • кука пишется синхронно, до перехода — успеет сохраниться при _self;
 *   • переход не блокируется: _blank откроет новую вкладку, _self уведёт текущую;
 *   • модалка закрывается, прокрутка страницы возвращается;
 *   • клик доступен и до появления крестика;
 *   • средняя кнопка мыши (auxclick) обрабатывается так же;
 *   • при возврате «Назад» из bfcache состояние сбрасывается начисто.
 *
 * Когда писать куку — data-remember-on: close (по умолчанию) или show.
 * Срок жизни — data-cookie-ttl (секунды) или data-cookie-days (дни, можно дробные).
 * Значение 0 — сессионная cookie (до закрытия браузера).
 * Отсчёт до появления крестика — отдельный, data-close-delay, у каждого баннера свой.
 *
 * Приоритет: опция конструктора → data-атрибут → значение по умолчанию.
 *
 * data-атрибуты на root:
 *   data-banner-id     — ID баннера (обязателен)
 *   data-close-delay   — сек до появления крестика (5)
 *   data-countdown     — Y/N, кольцо-таймер (Y)
 *   data-remember-on   — show | close (close)
 *   data-cookie-prefix — префикс имени куки (modal_banner_)
 *   data-cookie-ttl    — срок жизни куки в секундах
 *   data-cookie-days   — срок жизни куки в днях (30), если нет data-cookie-ttl
 *
 * Использование:
 *   const banner = new ModalBanner(document.querySelector('.modalBanner'));
 *   banner.show();            // покажет, если его кука ещё не жива
 *   banner.show(true);        // принудительно
 *   banner.close();           // закрыть и записать куку на её срок
 *   banner.getCookieName();   // 'modal_banner_12'
 *   banner.getRemaining();    // мс до следующего показа
 *   banner.clearCookie();     // снять запрет с этого баннера
 *   banner.reload(); banner.destroy();
 *
 * Статика (без создания экземпляра):
 *   ModalBanner.remaining(id, prefix)  // мс до показа
 *   ModalBanner.isHidden(id, prefix)
 *   ModalBanner.expiry(id, prefix)     // timestamp
 *   ModalBanner.forget(id, prefix)     // удалить куку
 *
 * События на root (всплывают до document):
 *   modalBanner:show / :ready / :close   detail: {id, delay, cookie, ttl, until}
 *   modalBanner:click                    detail: {..., href, target}
 *
 * PHP: $hidden = (int)($_COOKIE['modal_banner_12'] ?? 0) > time() * 1000;
 */
class ModalBanner {
    static _instances = new WeakMap();
    static _scrollLocks = 0;
    static DEFAULT_PREFIX = 'modal_banner_';

    /* ---------- статические помощники по кукам ---------- */

    static cookieName(id, prefix = ModalBanner.DEFAULT_PREFIX) {
        return prefix + id;
    }

    static _read(name) {
        const re = new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)');
        const m = document.cookie.match(re);
        return m ? decodeURIComponent(m[1]) : '';
    }

    static expiry(id, prefix = ModalBanner.DEFAULT_PREFIX) {
        if (!id) return 0;
        const raw = ModalBanner._read(ModalBanner.cookieName(id, prefix));
        if (!raw) return 0;
        const ts = parseInt(raw, 10);
        return Number.isFinite(ts) ? ts : Number.MAX_SAFE_INTEGER;
    }

    static remaining(id, prefix = ModalBanner.DEFAULT_PREFIX) {
        return Math.max(0, ModalBanner.expiry(id, prefix) - Date.now());
    }

    static isHidden(id, prefix = ModalBanner.DEFAULT_PREFIX) {
        return ModalBanner.remaining(id, prefix) > 0;
    }

    static forget(id, prefix = ModalBanner.DEFAULT_PREFIX) {
        if (!id) return;
        document.cookie = ModalBanner.cookieName(id, prefix) +
            '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax';
    }

    /* ---------- экземпляр ---------- */

    constructor(root, options = {}) {
        this.root = typeof root === 'string' ? document.querySelector(root) : root;
        if (!this.root) return;
        if (ModalBanner._instances.has(this.root)) return ModalBanner._instances.get(this.root);

        this._figure = this.root.querySelector('.modalBanner__figure');
        this._closeBtn = this.root.querySelector('.modalBanner__close');
        if (!this._figure || !this._closeBtn) return;

        this.options = Object.assign({
            autoShow: true,
            closeDelay: null,
            countdown: null,
            rememberOn: null,
            cookiePrefix: null,
            cookieTtl: null,
            cookieDays: null
        }, options);

        this._state = 'idle';          // idle | loading | open | closing
        this._closeReady = false;
        this._scrollLocked = false;
        this._destroyed = false;
        this._timers = [];
        this._prevFocus = null;
        this._cfg = this._readConfig();

        this._rafId = null;
        this._timerEl = null;
        this._ringEl = null;
        this._countEl = null;
        this._ringLength = 2 * Math.PI * 17;
        this._countdownStart = 0;

        this._onRootClick = this._onRootClick.bind(this);
        this._onAuxClick = this._onAuxClick.bind(this);
        this._onCloseClick = this._onCloseClick.bind(this);
        this._onKeydown = this._onKeydown.bind(this);
        this._onNudgeEnd = this._onNudgeEnd.bind(this);
        this._onPageShow = this._onPageShow.bind(this);
        this._onPageHide = this._onPageHide.bind(this);

        this.root.addEventListener('click', this._onRootClick);
        this.root.addEventListener('auxclick', this._onAuxClick);
        this._closeBtn.addEventListener('click', this._onCloseClick);
        this._figure.addEventListener('animationend', this._onNudgeEnd);
        window.addEventListener('pageshow', this._onPageShow);
        window.addEventListener('pagehide', this._onPageHide);

        ModalBanner._instances.set(this.root, this);

        if (this.options.autoShow) this.show();
    }

    /* ---------- конфиг ---------- */

    _readConfig() {
        const attr = (name) => this.root.getAttribute(name);
        const num = (value, fallback) => {
            const n = parseFloat(value);
            return Number.isFinite(n) ? n : fallback;
        };
        const bool = (value, fallback) => {
            if (value === null || value === undefined || value === '') return fallback;
            const v = String(value).trim().toLowerCase();
            if (['n', 'no', 'false', '0', 'off'].includes(v)) return false;
            if (['y', 'yes', 'true', '1', 'on'].includes(v)) return true;
            return fallback;
        };

        const id = parseInt(attr('data-banner-id'), 10) || 0;
        const prefix = this.options.cookiePrefix || attr('data-cookie-prefix') || ModalBanner.DEFAULT_PREFIX;

        const ttlSeconds = num(this.options.cookieTtl ?? attr('data-cookie-ttl'), null);
        const days = num(this.options.cookieDays ?? attr('data-cookie-days'), 30);

        const sessionCookie = ttlSeconds === 0 || (ttlSeconds === null && days === 0);
        const ttl = sessionCookie ? 0 : Math.max(1, ttlSeconds !== null ? ttlSeconds : days * 86400) * 1000;

        const rememberRaw = this.options.rememberOn ?? attr('data-remember-on');
        const rememberOn = String(rememberRaw ?? 'close').trim().toLowerCase() === 'show' ? 'show' : 'close';

        return {
            id: id,
            delay: Math.max(0, num(this.options.closeDelay ?? attr('data-close-delay'), 5)) * 1000,
            countdown: bool(this.options.countdown ?? attr('data-countdown'), true),
            rememberOn: rememberOn,
            prefix: prefix,
            cookieName: id ? ModalBanner.cookieName(id, prefix) : '',
            ttl: ttl
        };
    }

    getCookieName() { return this._cfg.cookieName; }
    getRemaining() { return ModalBanner.remaining(this._cfg.id, this._cfg.prefix); }
    isHidden() { return this.getRemaining() > 0; }

    _remember() {
        if (!this._cfg.id) return 0;

        const until = this._cfg.ttl > 0
            ? Date.now() + this._cfg.ttl
            : Number.MAX_SAFE_INTEGER;

        document.cookie = this._cfg.cookieName + '=' + until +
            (this._cfg.ttl > 0 ? '; expires=' + new Date(until).toUTCString() : '') +
            '; path=/; SameSite=Lax' +
            (window.location.protocol === 'https:' ? '; Secure' : '');

        return until;
    }

    clearCookie() {
        ModalBanner.forget(this._cfg.id, this._cfg.prefix);
        return this;
    }

    /* ---------- служебное ---------- */

    _later(fn, ms) {
        const t = window.setTimeout(fn, ms);
        this._timers.push(t);
        return t;
    }

    _clearTimers() {
        this._timers.forEach((t) => window.clearTimeout(t));
        this._timers = [];
        this._stopCountdown();
    }

    _safeFocus(el) {
        try { el.focus({ preventScroll: true }); }
        catch (e) { try { el.focus(); } catch (e2) {} }
    }

    _emit(type, extra) {
        try {
            this.root.dispatchEvent(new CustomEvent(type, {
                bubbles: true,
                detail: Object.assign({
                    id: this._cfg.id,
                    delay: this._cfg.delay,
                    cookie: this._cfg.cookieName,
                    ttl: this._cfg.ttl
                }, extra || {})
            }));
        } catch (e) {}
    }

    _lockScroll() {
        if (this._scrollLocked) return;
        this._scrollLocked = true;
        if (ModalBanner._scrollLocks === 0) {
            const gap = window.innerWidth - document.documentElement.clientWidth;
            document.documentElement.style.setProperty('--mb-scrollbar', gap + 'px');
            document.documentElement.classList.add('modalBanner-lock');
        }
        ModalBanner._scrollLocks++;
    }

    _unlockScroll() {
        if (!this._scrollLocked) return;
        this._scrollLocked = false;
        ModalBanner._scrollLocks = Math.max(0, ModalBanner._scrollLocks - 1);
        if (ModalBanner._scrollLocks === 0) {
            document.documentElement.classList.remove('modalBanner-lock');
            document.documentElement.style.removeProperty('--mb-scrollbar');
        }
    }

    /* ---------- кольцо до появления крестика ---------- */

    _ensureTimer() {
        if (this._timerEl) return;
        const timer = document.createElement('div');
        timer.className = 'modalBanner__timer';
        timer.setAttribute('aria-hidden', 'true');
        const C = this._ringLength.toFixed(2);
        timer.innerHTML =
            '<svg class="modalBanner__timer-svg" viewBox="0 0 42 42">' +
            '<circle class="modalBanner__timer-track" cx="21" cy="21" r="17"/>' +
            '<circle class="modalBanner__timer-progress" cx="21" cy="21" r="17" ' +
            'stroke-dasharray="' + C + '" stroke-dashoffset="0"/>' +
            '</svg>' +
            '<span class="modalBanner__timer-count"></span>';
        this._figure.appendChild(timer);
        this._timerEl = timer;
        this._ringEl = timer.querySelector('.modalBanner__timer-progress');
        this._countEl = timer.querySelector('.modalBanner__timer-count');
    }

    _startCountdown(duration) {
        this._ensureTimer();
        this._stopCountdown();
        const bannerId = this._cfg.id;
        this._countdownStart = performance.now();
        this._timerEl.classList.remove('modalBanner__timer--done');
        this._timerEl.classList.add('modalBanner__timer--active');
        this._ringEl.style.strokeDashoffset = '0';
        this._countEl.textContent = String(Math.ceil(duration / 1000));

        const tick = (now) => {
            if (this._state !== 'open' || this._cfg.id !== bannerId) { this._rafId = null; return; }
            const elapsed = now - this._countdownStart;
            const remaining = Math.max(0, duration - elapsed);
            const progress = duration > 0 ? Math.min(1, elapsed / duration) : 1;
            this._ringEl.style.strokeDashoffset = (this._ringLength * progress).toFixed(2);
            const sec = String(Math.ceil(remaining / 1000));
            if (this._countEl.textContent !== sec) this._countEl.textContent = sec;
            if (remaining <= 0) {
                this._rafId = null;
                this._armClose();
                return;
            }
            this._rafId = window.requestAnimationFrame(tick);
        };
        this._rafId = window.requestAnimationFrame(tick);
    }

    _stopCountdown() {
        if (this._rafId !== null) {
            window.cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
    }

    _hideTimer() {
        this._stopCountdown();
        if (this._timerEl) {
            this._timerEl.classList.remove('modalBanner__timer--active', 'modalBanner__timer--done');
        }
    }

    /* ---------- показ / закрытие ---------- */

    show(force = false) {
        if (this._destroyed || this._state === 'loading') return this;
        if (this._state === 'open' || this._state === 'closing') {
            if (!force) return this;
            this._hardReset();
        }

        this._cfg = this._readConfig();

        // кука этого баннера ещё жива — не показываем
        if (!force && this.isHidden()) return this;

        const media = this.root.querySelector('.modalBanner__media');
        const src = media && (media.getAttribute('data-src') || media.getAttribute('src'));
        if (!src) return this;

        this._state = 'loading';
        let done = false;
        const finish = (ok) => {
            if (done) return;
            done = true;
            media.onload = null;
            media.onerror = null;
            if (this._state !== 'loading') return;
            this._state = 'idle';
            if (ok) this._open();
        };

        if (media.getAttribute('src') === src && media.complete && media.naturalWidth > 0) {
            finish(true);
            return this;
        }
        media.onload = () => finish(true);
        media.onerror = () => finish(false);
        media.src = src;
        if (media.complete && media.naturalWidth > 0) finish(true);

        return this;
    }

    _open() {
        this._state = 'open';
        this._closeReady = false;
        this._closeBtn.disabled = true;
        this._closeBtn.classList.remove('modalBanner__close--ready');
        this._prevFocus = document.activeElement;

        this.root.hidden = false;
        void this.root.offsetWidth;
        this.root.classList.add('modalBanner--open');

        this._lockScroll();
        this._safeFocus(this.root);
        document.addEventListener('keydown', this._onKeydown, true);

        if (this._cfg.countdown && this._cfg.delay > 0 && typeof window.requestAnimationFrame === 'function') {
            this._startCountdown(this._cfg.delay);
        } else {
            this._hideTimer();
            this._later(() => this._armClose(), this._cfg.delay);
        }

        if (this._cfg.rememberOn === 'show') this._emit('modalBanner:show', { until: this._remember() });
        else this._emit('modalBanner:show');
    }

    _armClose() {
        if (this._state !== 'open') return;
        this._stopCountdown();
        this._closeReady = true;
        this._closeBtn.disabled = false;
        this._closeBtn.classList.add('modalBanner__close--ready');
        if (this._timerEl) {
            this._timerEl.classList.remove('modalBanner__timer--active');
            this._timerEl.classList.add('modalBanner__timer--done');
        }
        this._emit('modalBanner:ready');
    }

    close() {
        this._close(false);
        return this;
    }

    _close(skipCookie) {
        if (this._state !== 'open') return;
        this._state = 'closing';
        this._clearTimers();
        this._hideTimer();
        const until = skipCookie ? 0 : this._remember();
        document.removeEventListener('keydown', this._onKeydown, true);

        this.root.classList.remove('modalBanner--open');
        this.root.classList.add('modalBanner--closing');
        this._emit('modalBanner:close', { until: until });

        this._later(() => {
            this.root.hidden = true;
            this.root.classList.remove('modalBanner--closing');
            this._closeBtn.classList.remove('modalBanner__close--ready');
            this._closeBtn.disabled = true;
            this._closeReady = false;
            this._unlockScroll();
            this._state = 'idle';
            if (this._prevFocus && document.contains(this._prevFocus)) this._safeFocus(this._prevFocus);
        }, 260);
    }

    _hardReset() {
        this._clearTimers();
        this._hideTimer();
        document.removeEventListener('keydown', this._onKeydown, true);
        this.root.classList.remove('modalBanner--open', 'modalBanner--closing');
        this.root.hidden = true;
        this._closeBtn.classList.remove('modalBanner__close--ready');
        this._closeBtn.disabled = true;
        this._closeReady = false;
        this._unlockScroll();
        this._state = 'idle';
    }

    reload() {
        if (this._destroyed) return this;
        this._hardReset();
        const media = this.root.querySelector('.modalBanner__media');
        if (media) media.removeAttribute('src');
        this._cfg = this._readConfig();
        return this;
    }

    destroy() {
        if (this._destroyed) return;
        this._hardReset();
        this._destroyed = true;
        this.root.removeEventListener('click', this._onRootClick);
        this.root.removeEventListener('auxclick', this._onAuxClick);
        this._closeBtn.removeEventListener('click', this._onCloseClick);
        this._figure.removeEventListener('animationend', this._onNudgeEnd);
        window.removeEventListener('pageshow', this._onPageShow);
        window.removeEventListener('pagehide', this._onPageHide);
        ModalBanner._instances.delete(this.root);
        if (this.root.parentNode) this.root.parentNode.removeChild(this.root);
        this.root = null;
        this._figure = null;
        this._closeBtn = null;
        this._timerEl = null;
        this._ringEl = null;
        this._countEl = null;
    }

    /* ---------- взаимодействия ---------- */

    _nudge() {
        if (this._state !== 'open') return;
        this._figure.classList.remove('modalBanner__figure--nudge');
        void this._figure.offsetWidth;
        this._figure.classList.add('modalBanner__figure--nudge');
    }

    _onNudgeEnd() {
        this._figure.classList.remove('modalBanner__figure--nudge');
    }

    _onCloseClick() {
        this.close();
    }

    /**
     * Клик по баннеру со ссылкой: пишем куку ДО перехода, закрываем модалку,
     * но сам переход не трогаем — браузер отработает href/target как обычно.
     */
    _activateLink(e) {
        const link = e.target && e.target.closest ? e.target.closest('.modalBanner__link') : null;
        if (!link || !this.root.contains(link)) return false;
        const until = this._remember();
        this._emit('modalBanner:click', {
            until: until,
            href: link.href,
            target: link.target || '_self'
        });
        this._close(true);
        return true;
    }

    _onRootClick(e) {
        if (this._activateLink(e)) return;
        if (e.target === this.root) this._nudge();   // фон: закрытие только по крестику
    }

    _onAuxClick(e) {
        if (e.button === 1) this._activateLink(e);   // средняя кнопка = новая вкладка
    }

    // уход со страницы: снимаем блокировку прокрутки и прячем модалку,
    // чтобы снимок для bfcache не сохранил «залипшее» состояние
    _onPageHide() {
        if (this._destroyed) return;
        this._hardReset();
    }

    // возврат «Назад» из bfcache: чистое состояние без автопоказа
    _onPageShow(e) {
        if (this._destroyed) return;
        if (e && e.persisted) this._hardReset();
    }

    _onKeydown(e) {
        if (this._state !== 'open') return;

        if (e.key === 'Escape' || e.key === 'Esc') {
            e.preventDefault();
            if (this._closeReady) this.close(); else this._nudge();
            return;
        }
        if (e.key !== 'Tab') return;

        const link = this.root.querySelector('.modalBanner__link');
        const focusables = [];
        if (link) focusables.push(link);
        if (this._closeReady) focusables.push(this._closeBtn);

        if (!focusables.length) {
            e.preventDefault();
            this._safeFocus(this.root);
            return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (e.shiftKey) {
            if (active === first || active === this.root || !this.root.contains(active)) {
                e.preventDefault();
                this._safeFocus(last);
            }
        } else if (active === last || !this.root.contains(active)) {
            e.preventDefault();
            this._safeFocus(first);
        }
    }
}

document.addEventListener('DOMContentLoaded', function(){
    const modalBanner = new ModalBanner(document.querySelector('.modalBanner'));
});