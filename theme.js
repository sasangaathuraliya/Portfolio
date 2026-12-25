/* The light and dark switch. It is made here, so there is no dead button without JavaScript.
   A small script in each page's head applies the saved choice before anything is drawn. */
(() => {
    const root = document.documentElement;
    // the car page inside the side panel follows the main page, so it needs no switch of its own
    const home = root.classList.contains('in-panel') ? null : document.querySelector('.nav-container, .car-page');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.setAttribute('role', 'switch');
    button.setAttribute('aria-label', 'Light mode');
    button.innerHTML = `<span class="theme-knob"></span>
        <svg class="theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
        <svg class="theme-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;

    const show = (light) => {
        if (light) root.dataset.theme = 'light';
        else delete root.dataset.theme;
        button.setAttribute('aria-checked', String(light));
    };

    button.addEventListener('click', () => {
        const light = root.dataset.theme !== 'light';
        try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch { /* private window */ }
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (document.startViewTransition && !still) document.startViewTransition(() => show(light));
        else show(light);
    });

    // another tab, or the page around the side panel, changed the choice
    addEventListener('storage', (e) => { if (e.key === 'theme') show(e.newValue === 'light'); });

    show(root.dataset.theme === 'light');
    // on a phone the switch sits just before the menu button
    if (home) home.insertBefore(button, home.querySelector('.hamburger'));
})();
