function setTheme() {
    // Set the theme before first paint (saved choice, else system preference)
    let t = null;
    try { t = localStorage.getItem('theme'); } catch (e) {}
    if (t !== 'light' && t !== 'dark') {
    t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.dataset.theme = t;
    document.documentElement.dataset.bsTheme = t; // Bootstrap components follow the theme
};

setTheme();
