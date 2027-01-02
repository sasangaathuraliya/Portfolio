// Extras on the main page: the Formula One side pop-up and panel, and the movement effects.
// The blur text reveal follows an idea from 21st.dev.
(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const all = (selector) => document.querySelectorAll(selector);

    // ---------- Formula One pop-up and panel ----------
    const prompt = document.getElementById('f1-prompt');
    const tab = document.getElementById('f1-tab');
    const panel = document.getElementById('f1-panel');
    const sheet = panel.querySelector('.f1-sheet');
    const closeButton = panel.querySelector('[data-f1="close"]');
    const about = document.getElementById('about-me');
    const behind = [...all('.navbar, main, footer'), prompt, tab];
    let answered = false;   // closed or opened since the page loaded: show only the small tab from then on
    let opener = null;
    let goingBack = false;

    function answer() {
        answered = true;
    }

    function updatePrompt() {
        const reached = about.getBoundingClientRect().top < innerHeight * 0.6;
        prompt.classList.toggle('is-open', reached && !answered);
        tab.classList.toggle('is-open', reached && answered);
        // at the very bottom, phones hide the big pop-up so the footer line stays readable
        document.body.classList.toggle('at-end', document.querySelector('.footer').getBoundingClientRect().top < innerHeight - 20);
    }

    function openPanel(event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return; // "open in new tab" still works
        event.preventDefault();
        opener = event.currentTarget;
        // the car page is only loaded when someone asks for it
        if (!sheet.querySelector('iframe')) {
            const frame = document.createElement('iframe');
            frame.title = 'Formula One car in 3D';
            frame.src = 'car.html?panel';
            frame.addEventListener('load', () => {
            sheet.dispatchEvent(new Event('transitionend')); // the panel may already be big
                // when index.html is opened as a file, the browser does not allow this
                try {
                    frame.contentWindow.addEventListener('keydown', (e) => {
                        if (e.key === 'Escape') closePanel();
                    });
                } catch { /* the close button still works */ }
            });
            sheet.append(frame);
        }
        history.pushState({ layer: 'f1' }, ''); // so the phone's Back button closes the panel
        panel.classList.add('is-open');
        behind.forEach((element) => { element.inert = true; });
        document.body.style.overflow = 'hidden';
        closeButton.focus({ preventScroll: true });
        answer();
    }

    // on a computer the panel can be made wider: a button, or drag its left edge
    const size = document.createElement('button');
    const edge = document.createElement('div');
    size.type = 'button';
    size.className = 'f1-size';
    edge.className = 'f1-edge';
    edge.setAttribute('aria-hidden', 'true');
    sheet.append(size, edge);

    const big = () => sheet.getBoundingClientRect().width > Math.min(920, innerWidth) + 1;
    function label() {
        size.textContent = big() ? 'Smaller' : 'Bigger';
        // when big, the car page drops its heading so the car itself can grow
        try { sheet.querySelector('iframe')?.contentDocument?.documentElement.classList.toggle('is-big', big()); }
        catch { /* opened from a file: only the panel gets wider */ }
    }
    sheet.addEventListener('transitionend', label);
    addEventListener('resize', label);
    function setWidth(share) { // share of the window: 0.8 is 80%
        sheet.style.setProperty('--f1-width', `${Math.min(Math.max(share, 0.4), 0.95) * 100}vw`);
    }
    size.addEventListener('click', () => {
        if (big()) sheet.style.removeProperty('--f1-width');
        else setWidth(innerWidth < 1200 ? 0.95 : 0.8);
        label();
    });
    edge.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        edge.setPointerCapture(e.pointerId);
        sheet.classList.add('is-sizing');
    });
    edge.addEventListener('pointermove', (e) => {
        if (edge.hasPointerCapture(e.pointerId)) setWidth((document.documentElement.clientWidth - e.clientX) / innerWidth);
    });
    edge.addEventListener('lostpointercapture', () => { sheet.classList.remove('is-sizing'); label(); });
    label();

    function hidePanel() {
        panel.classList.remove('is-open');
        behind.forEach((element) => { element.inert = false; });
        document.body.style.overflow = '';
        updatePrompt();
        if (opener) (opener === tab ? tab : tab.classList.contains('is-open') ? tab : opener).focus({ preventScroll: true });
    }

    function closePanel() {
        if (!panel.classList.contains('is-open') || goingBack) return;
        if (history.state && history.state.layer === 'f1') {
            goingBack = true;
            history.back();
        } else {
            hidePanel();
        }
    }

    all('[data-f1="open"]').forEach((link) => link.addEventListener('click', openPanel));
    prompt.querySelector('[data-f1="dismiss"]').addEventListener('click', () => { answer(); updatePrompt(); });
    closeButton.addEventListener('click', closePanel);
    panel.addEventListener('click', (e) => { if (e.target === panel) closePanel(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });
    addEventListener('popstate', () => {
        goingBack = false;
        if (panel.classList.contains('is-open')) hidePanel();
    });

    // ---------- Show the question at the right scroll position, at most once per frame ----------
    let waiting = false;

    function onScroll() {
        waiting = false;
        updatePrompt();
    }

    function queueScroll() {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(onScroll);
    }

    addEventListener('scroll', queueScroll, { passive: true });
    addEventListener('resize', queueScroll, { passive: true });
    addEventListener('load', queueScroll);
    queueScroll();

    // Visitors who ask their device for less motion get the page as it was
    if (calm || !('IntersectionObserver' in window)) return;

    // ---------- Appear while scrolling ----------
    // Things fade in once, the first time the visitor reaches them, and then stay.
    // The very tall top margin counts anything above the screen as already reached, so scrolling
    // back up never fades it, even after a refresh half way down or a jump from the menu.
    const toReveal = new Set();
    const arrive = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            target.classList.add('fx-in');
            arrive.unobserve(target);
        }
    }, { rootMargin: '100000px 0px -40px 0px' });

    function watch(element, ...classes) {
        toReveal.add(element);
        element.classList.add(...classes);
    }

    function reveal(selector, ...extra) {
        all(selector).forEach((element) => {
            // neighbours arrive one after another
            const place = [...element.parentElement.children].indexOf(element);
            element.style.setProperty('--fx-delay', `${(place % 4) * 0.09}s`);
            watch(element, 'fx', ...extra);
            // hand the element back to its own styles once it has arrived
            element.addEventListener('transitionend', (e) => {
                if (e.target !== element || e.propertyName !== 'opacity') return;
                if (element.classList.contains('fx-in')) element.classList.remove('fx', ...extra);
            });
        });
    }

    all('.section-title').forEach((title) => watch(title, 'fx'));
    reveal('.aboutme-row:not(.reverse) .aboutme-text, .aboutme-row.reverse .aboutme-images', 'fx-left');
    reveal('.aboutme-row:not(.reverse) .aboutme-images, .aboutme-row.reverse .aboutme-text', 'fx-right');
    reveal('.resume-card');
    reveal('.resume-entry');
    reveal('.project-card');
    reveal('.award');
    reveal('.project-filters .filter-btn');
    reveal('.contact-link');

    const subtitle = document.querySelector('.aboutme-subtitle');
    if (subtitle) {
        let count = 0;
        subtitle.querySelectorAll('.subtitle-line').forEach((line) => {
            const words = line.textContent.split(' ');
            line.textContent = '';
            words.forEach((word, i) => {
                const piece = document.createElement('span');
                piece.className = 'fx-word';
                piece.textContent = word;
                piece.style.setProperty('--fx-delay', `${count++ * 0.05}s`);
                line.append(piece, i < words.length - 1 ? ' ' : '');
            });
        });
        watch(subtitle);
    }

    // start once the loading screen is gone, so nothing appears unseen behind it
    function startWatching() {
        for (const element of toReveal) arrive.observe(element);
    }
    if (document.body.classList.contains('loading')) addEventListener('siteLoaded', startWatching, { once: true });
    else startWatching();

    // ---------- Follow the mouse (computers only) ----------
    if (!mouse) return;

    all('.hero-image, .aboutme-images').forEach((photo) => {
        photo.classList.add('fx-tilt');
        photo.addEventListener('pointermove', (e) => {
            const box = photo.getBoundingClientRect();
            const x = (e.clientX - box.left) / box.width - 0.5;
            const y = (e.clientY - box.top) / box.height - 0.5;
            photo.style.transform = `perspective(900px) rotateX(${-y * 9}deg) rotateY(${x * 9}deg)`;
        });
        photo.addEventListener('pointerleave', () => { photo.style.transform = ''; });
    });

    all('.hero-buttons .btn, .contact-link').forEach((button) => {
        button.classList.add('fx-magnet');
        button.addEventListener('pointermove', (e) => {
            const box = button.getBoundingClientRect();
            const x = e.clientX - (box.left + box.width / 2);
            const y = e.clientY - (box.top + box.height / 2);
            button.style.translate = `${x * 0.25}px ${y * 0.25}px`;
        });
        button.addEventListener('pointerleave', () => { button.style.translate = ''; });
    });

})();
