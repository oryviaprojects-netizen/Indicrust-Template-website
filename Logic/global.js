document.addEventListener("DOMContentLoaded", () => {

    const navPlaceholder = document.getElementById('navbar-placeholder');
    const footerPlaceholder = document.getElementById('footer-placeholder');

    // 1. LOAD NAVBAR INSTANTLY (Zero Flicker Cache)
    const cachedNav = sessionStorage.getItem('whickedNavbar');

    if (cachedNav) {
        navPlaceholder.innerHTML = cachedNav;
        initNavLogic();
    } else {
        fetch('../Components/navbar.html')
            .then(res => res.text())
            .then(data => {
                sessionStorage.setItem('whickedNavbar', data);
                navPlaceholder.innerHTML = data;
                initNavLogic();
            });
    }

    // 2. LOAD FOOTER INSTANTLY
    const cachedFooter = sessionStorage.getItem('whickedFooter');

    if (cachedFooter && footerPlaceholder) {
        footerPlaceholder.innerHTML = cachedFooter;
        updateFooterYear();
    } else if (footerPlaceholder) {
        fetch('../Components/footer.html')
            .then(res => res.text())
            .then(data => {
                sessionStorage.setItem('whickedFooter', data);
                footerPlaceholder.innerHTML = data;
                updateFooterYear();
            });
    }

    // ==========================================
    // LOGIC FUNCTIONS
    // ==========================================

  function initNavLogic() {
        const toggle = document.querySelector('.menu-toggle');
        const nav = document.querySelector('#site-nav');
        const links = nav?.querySelectorAll('a');

        if (toggle && nav) {
            toggle.addEventListener('click', () => {
                const isOpen = toggle.classList.contains('open');
                isOpen ? closeMenu() : openMenu();
            });
        }

        function openMenu() {
            nav.classList.remove('closing');
            nav.classList.add('open');
            toggle.classList.add('open');
            toggle.setAttribute('aria-expanded', 'true');
            document.body.classList.add('nav-open');
        }

        // Added an optional 'onComplete' callback to fire after the animation ends
        function closeMenu(onComplete) {
            nav.classList.remove('open');
            nav.classList.add('closing');
            toggle.classList.remove('open');
            toggle.setAttribute('aria-expanded', 'false');
            document.body.classList.remove('nav-open');

            // Wait for the clip-path animation to finish
            nav.addEventListener('transitionend', function cleanup(e) {
                if (e.propertyName === 'clip-path') {
                    nav.classList.remove('closing');
                    nav.removeEventListener('transitionend', cleanup);
                    
                    // If a callback was passed (like navigating to a new page), run it now
                    if (onComplete && typeof onComplete === 'function') {
                        onComplete();
                    }
                }
            });
        }

        // Dynamic Active State Detection
        const currentPath = window.location.pathname.split('/').pop().split('#')[0] || 'index.html';

        links?.forEach((link) => {
            const fullHref = link.getAttribute('href');
            const linkPath = fullHref.split('#')[0];
            const isBlank = link.getAttribute('target') === '_blank';

            if (linkPath === currentPath) {
                link.classList.add('active');
            }

            link.addEventListener('click', (e) => {
                if (toggle?.classList.contains('open')) {
                    
                    // If it opens a new tab (WhatsApp) or is just an anchor link on the same page
                    if (isBlank || fullHref.startsWith('#') || linkPath === currentPath) {
                        closeMenu(); // Just close normally, let browser handle the rest
                    } else {
                        // INTERCEPT NAV: It's a new page. Stop the browser from jumping instantly.
                        e.preventDefault();
                        
                        // Close the menu, and pass the page jump as a callback
                        closeMenu(() => {
                            window.location.href = fullHref;
                        });
                    }
                }
            });
        });
    }

    function updateFooterYear() {
        const yearEl = document.querySelector('#year');
        if (yearEl) {
            yearEl.textContent = new Date().getFullYear();
        }
    }
});