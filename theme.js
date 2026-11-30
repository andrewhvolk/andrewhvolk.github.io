// Apply a saved light or dark choice on pages that do not set it in their <head>
// (hub pages do; older lesson, review, and lab pages do not).
// Pages that declare <meta name="color-scheme" content="light"> were designed for light mode
// only (a few interactive tools); they always stay light and hide the theme button.
function isLightOnlyPage() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    return !!meta && meta.getAttribute('content').trim() === 'light';
}

(function applySavedTheme() {
    if (isLightOnlyPage()) {
        document.documentElement.setAttribute('data-theme', 'light');
        return;
    }
    if (document.documentElement.hasAttribute('data-theme')) return;
    let saved = null;
    try {
        saved = localStorage.getItem('theme');
    } catch (error) {
        saved = null;
    }
    if (saved === 'dark' || saved === 'light') {
        document.documentElement.setAttribute('data-theme', saved);
    }
})();

const mobileNavMediaQuery = window.matchMedia('(max-width: 768px)');

const menuToggleLabel = (expanded) => expanded ? 'Close navigation menu' : 'Open navigation menu';
const submenuToggleLabel = (expanded) => expanded ? 'Close submenu' : 'Open submenu';

function getFocusableElements(container) {
    if (!container) return [];

    return Array.from(
        container.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((element) => !element.hasAttribute('hidden') && !element.closest('[hidden]'));
}

function closeOtherDropdowns(currentDropdown, navRoot) {
    navRoot.querySelectorAll('.dropdown[data-mobile-open="true"]').forEach((dropdown) => {
        if (dropdown !== currentDropdown) {
            dropdown.dataset.mobileOpen = 'false';
            const trigger = dropdown.querySelector('.dropdown-trigger');
            if (trigger) {
                trigger.setAttribute('aria-expanded', 'false');
                trigger.setAttribute('aria-label', submenuToggleLabel(false));
            }
        }
    });
}

function setupGlobalNav(navRoot, index) {
    const menuGroups = Array.from(navRoot.querySelectorAll(':scope .top-nav-links, :scope .top-nav-utilities, :scope .nav-links'));
    if (menuGroups.length === 0) return;

    const primaryMenu = menuGroups[0];
    const navId = primaryMenu.id || `global-nav-menu-${index + 1}`;
    primaryMenu.id = navId;
    menuGroups.forEach((group) => {
        group.dataset.navMenu = 'true';
    });

    const existingToggle = navRoot.querySelector(':scope .menu-toggle, :scope .nav-toggle');
    const toggleButton = existingToggle || document.createElement('button');

    if (!existingToggle) {
        toggleButton.type = 'button';
        toggleButton.className = 'menu-toggle global-nav-toggle';
        toggleButton.innerHTML = '<span class="menu-toggle__label">Menu</span><span class="menu-toggle__icon" aria-hidden="true"></span>';

        const topNavActions = navRoot.querySelector(':scope .top-nav-actions');
        const navContainer = navRoot.querySelector(':scope .nav-container, :scope .top-nav-inner');
        if (topNavActions) {
            topNavActions.insertBefore(toggleButton, primaryMenu);
        } else if (navContainer) {
            navContainer.insertBefore(toggleButton, primaryMenu);
        }
    }

    toggleButton.setAttribute('aria-controls', navId);
    toggleButton.setAttribute('aria-expanded', 'false');
    toggleButton.setAttribute('aria-label', menuToggleLabel(false));

    const closeOpenDropdowns = () => {
        navRoot.querySelectorAll('.dropdown[data-mobile-open="true"], .dropdown[data-desktop-open="true"]').forEach((dropdown) => {
            dropdown.dataset.mobileOpen = 'false';
            dropdown.dataset.desktopOpen = 'false';
            const trigger = dropdown.querySelector('.dropdown-trigger');
            if (trigger) {
                trigger.setAttribute('aria-expanded', 'false');
                trigger.setAttribute('aria-label', submenuToggleLabel(false));
            }
        });
    };

    const setMenuExpanded = (expanded, { focusTarget } = {}) => {
        menuGroups.forEach((group) => {
            group.dataset.open = expanded ? 'true' : 'false';
        });
        navRoot.dataset.menuOpen = expanded ? 'true' : 'false';
        toggleButton.setAttribute('aria-expanded', String(expanded));
        toggleButton.setAttribute('aria-label', menuToggleLabel(expanded));

        if (!expanded) {
            closeOpenDropdowns();
        }

        if (focusTarget === 'first') {
            const firstFocusable = menuGroups.flatMap((group) => getFocusableElements(group))[0];
            firstFocusable?.focus();
        } else if (focusTarget === 'toggle') {
            toggleButton.focus();
        }
    };

    toggleButton.addEventListener('click', () => {
        const expanded = toggleButton.getAttribute('aria-expanded') === 'true';
        setMenuExpanded(!expanded, { focusTarget: !expanded ? 'first' : 'toggle' });
    });

    menuGroups.forEach((group) => {
        group.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;

            const openDropdown = event.target.closest('.dropdown[data-mobile-open="true"], .dropdown[data-desktop-open="true"]');
            if (openDropdown) {
                event.preventDefault();
                openDropdown.dataset.mobileOpen = 'false';
                openDropdown.dataset.desktopOpen = 'false';
                const trigger = openDropdown.querySelector('.dropdown-trigger');
                if (trigger) {
                    trigger.setAttribute('aria-expanded', 'false');
                    trigger.setAttribute('aria-label', submenuToggleLabel(false));
                    trigger.focus();
                }
                return;
            }

            if (toggleButton.getAttribute('aria-expanded') === 'true') {
                event.preventDefault();
                setMenuExpanded(false, { focusTarget: 'toggle' });
            }
        });
    });

    document.addEventListener('click', (event) => {
        if (!navRoot.contains(event.target)) {
            setMenuExpanded(false);
        }
    });

    navRoot.querySelectorAll('.dropdown').forEach((dropdown, dropdownIndex) => {
        const trigger = dropdown.querySelector('.dropdown-trigger');
        const menu = dropdown.querySelector('.dropdown-menu');
        if (!trigger || !menu) return;

        const menuId = menu.id || `${navId}-submenu-${dropdownIndex + 1}`;
        menu.id = menuId;
        dropdown.dataset.mobileOpen = 'false';
        dropdown.dataset.desktopOpen = 'false';
        trigger.setAttribute('aria-controls', menuId);
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-label', submenuToggleLabel(false));

        const setDropdownExpanded = (expanded, { focusFirstItem = false, returnFocus = false } = {}) => {
            if (mobileNavMediaQuery.matches) {
                closeOtherDropdowns(dropdown, navRoot);
                dropdown.dataset.mobileOpen = expanded ? 'true' : 'false';
            } else {
                dropdown.dataset.desktopOpen = expanded ? 'true' : 'false';
            }
            trigger.setAttribute('aria-expanded', String(expanded));
            trigger.setAttribute('aria-label', submenuToggleLabel(expanded));

            if (focusFirstItem && expanded) {
                const [firstItem] = getFocusableElements(menu);
                firstItem?.focus();
            }

            if (returnFocus) {
                trigger.focus();
            }
        };

        trigger.addEventListener('click', (event) => {
            event.preventDefault();
            const expanded = trigger.getAttribute('aria-expanded') === 'true';
            setDropdownExpanded(!expanded);
        });

        trigger.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                setDropdownExpanded(true, { focusFirstItem: true });
            }

            if (event.key === 'Escape') {
                event.preventDefault();
                setDropdownExpanded(false, { returnFocus: true });
            }
        });

        dropdown.addEventListener('mouseenter', () => {
            if (!mobileNavMediaQuery.matches) {
                setDropdownExpanded(true);
            }
        });

        dropdown.addEventListener('mouseleave', () => {
            if (!mobileNavMediaQuery.matches) {
                setDropdownExpanded(false);
            }
        });

        dropdown.addEventListener('focusout', (event) => {
            if (mobileNavMediaQuery.matches) return;

            if (!dropdown.contains(event.relatedTarget)) {
                setDropdownExpanded(false);
            }
        });

        menu.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                setDropdownExpanded(false, { returnFocus: true });
            }
        });

        menu.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => {
                if (mobileNavMediaQuery.matches) {
                    setDropdownExpanded(false);
                    setMenuExpanded(false);
                }
            });
        });
    });

    const handleViewportChange = () => {
        if (!mobileNavMediaQuery.matches) {
            menuGroups.forEach((group) => {
                group.dataset.open = 'true';
            });
            navRoot.dataset.menuOpen = 'false';
            toggleButton.setAttribute('aria-expanded', 'false');
            toggleButton.setAttribute('aria-label', menuToggleLabel(false));
            closeOpenDropdowns();
        } else {
            menuGroups.forEach((group) => {
                group.dataset.open = 'false';
            });
            navRoot.dataset.menuOpen = 'false';
            toggleButton.setAttribute('aria-expanded', 'false');
            toggleButton.setAttribute('aria-label', menuToggleLabel(false));
            closeOpenDropdowns();
        }
    };

    handleViewportChange();
    if (typeof mobileNavMediaQuery.addEventListener === 'function') {
        mobileNavMediaQuery.addEventListener('change', handleViewportChange);
    } else {
        mobileNavMediaQuery.addListener(handleViewportChange);
    }
}

// 2. Wait for the page to load, then attach the button click logic
document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn && isLightOnlyPage()) toggleBtn.style.display = 'none';

    // Bridge data-theme to the review-page .light class used by review pages
    const syncReviewTheme = (theme) => {
        if (document.body.classList.contains('review-page')) {
            document.body.classList.toggle('light', theme === 'light');
        }
    };

    // Sync on load
    syncReviewTheme(document.documentElement.getAttribute('data-theme'));

    if (toggleBtn) {
        // Function to update the emoji icon
        const updateIcon = () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            toggleBtn.innerHTML = currentTheme === 'dark' ? '☀️' : '🌙';
            toggleBtn.setAttribute('aria-label', currentTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
        };

        // Set initial icon
        updateIcon();

        // Listen for clicks
        toggleBtn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

            // Apply new theme
            document.documentElement.setAttribute('data-theme', newTheme);

            // Bridge to review-page light class
            syncReviewTheme(newTheme);

            // Dispatch event so page-specific JS can react (e.g. refresh lucide icons)
            document.dispatchEvent(new CustomEvent('theme-changed', { detail: { theme: newTheme } }));

            // Save to local storage safely
            try {
                localStorage.setItem('theme', newTheme);
            } catch (error) {
                console.warn("Could not save theme to localStorage.");
            }

            // Update the button icon
            updateIcon();
        });
    }

    document.querySelectorAll('.top-nav, nav.navbar').forEach(setupGlobalNav);
});

const math130FallSchedule = [
    ['Week 1', 'Aug 24', 'Mon', 'Intro; initial knowledge check and ALEKS setup complete'],
    ['Week 1', 'Aug 26', 'Wed', 'Targeted Chapter R review'],
    ['Week 1', 'Aug 28', 'Fri', 'Factor-first review, rational-expression bridge, and guided ALEKS practice'],
    ['Week 2', 'Aug 31', 'Mon', 'Chapter R review'],
    ['Week 2', 'Sep 2', 'Wed', '1.1-1.2; ALEKS R.1-R.5 due; Quiz 1 on paper (Canvas master date 2:10 PM)'],
    ['Week 2', 'Sep 4', 'Fri', '1.2'],
    ['Week 3', 'Sep 7', 'Mon', '1.4'],
    ['Week 3', 'Sep 9', 'Wed', '2.1; ALEKS R.6 and 1.1/1.2/1.4 due; Quiz 2 on paper (Canvas master date 2:10 PM)'],
    ['Week 3', 'Sep 11', 'Fri', '2.2'],
    ['Week 4', 'Sep 14', 'Mon', '2.4'],
    ['Week 4', 'Sep 16', 'Wed', '2.5; ALEKS 2.1/2.2/2.4 due; Quiz 3 on paper (Canvas master date 2:10 PM)'],
    ['Week 4', 'Sep 18', 'Fri', '2.4-2.5: parallel/perpendicular line equations, circle review, and Test 1 practice; excludes 3.1'],
    ['Week 5', 'Sep 21', 'Mon', 'Review; assign take-home Quiz 4 focused on 2.4 and 2.5 with earlier topics; due Sep 23 at 3:15 PM'],
    ['Week 5', 'Sep 23', 'Wed', 'Test 1 review; ALEKS 2.5/3.1 due at 2:10 PM; take-home Quiz 4 due at 3:15 PM'],
    ['Week 5', 'Sep 25', 'Fri', 'Test 1 in class; material through 2.5, excluding all of 3.1'],
    ['Week 6', 'Sep 28', 'Mon', '4.2'],
    ['Week 6', 'Sep 30', 'Wed', '4.3; Quiz 5 on paper (Canvas master date 2:10 PM)'],
    ['Week 6', 'Oct 2', 'Fri', '4.3; ALEKS 4.2 due at 2:10 PM; Section 4.3 opens at 2:11 PM'],
    ['Week 7', 'Oct 5', 'Mon', 'Geometry: Polygon'],
    ['Week 7', 'Oct 7', 'Wed', 'Geometry: Polygon; ALEKS 4.3 due at 2:10 PM; Quiz 6 on paper; Geometry opens at 2:11 PM'],
    ['Week 7', 'Oct 9', 'Fri', 'Geometry: Polygon'],
    ['Week 8', 'Oct 12', 'Mon', 'Geometry: Polygon'],
    ['Week 8', 'Oct 14', 'Wed', 'Geometry: Circles; Quiz 7 on paper (Canvas master date 2:10 PM)'],
    ['Week 8', 'Oct 16', 'Fri', 'Fall Break'],
    ['Week 9', 'Oct 19', 'Mon', 'Geometry: Circles'],
    ['Week 9', 'Oct 21', 'Wed', 'Geometry: Circles; Quiz 8 on paper (Canvas master date 2:10 PM)'],
    ['Week 9', 'Oct 23', 'Fri', 'Geometry: Circles'],
    ['Week 10', 'Oct 26', 'Mon', 'Geometry: Circles'],
    ['Week 10', 'Oct 28', 'Wed', 'Test 2 review; take-home Quiz 9 on circles due at the start of class (Canvas master date 2:10 PM)'],
    ['Week 10', 'Oct 30', 'Fri', 'ALEKS Geometry due; Test 2 on paper (Canvas master date 2:10 PM)'],
    ['Week 11', 'Nov 2', 'Mon', '5.1'],
    ['Week 11', 'Nov 4', 'Wed', '5.2'],
    ['Week 11', 'Nov 6', 'Fri', '5.2'],
    ['Week 12', 'Nov 9', 'Mon', '5.3'],
    ['Week 12', 'Nov 11', 'Wed', '5.3; ALEKS 5.1/5.2 due; Quiz 10 (5.1-5.2) on paper (Canvas master date 2:10 PM)'],
    ['Week 12', 'Nov 13', 'Fri', '5.3'],
    ['Week 13', 'Nov 16', 'Mon', '5.7, 7.1'],
    ['Week 13', 'Nov 18', 'Wed', '7.1; ALEKS 5.3/5.7 due; Quiz 11 on paper (Canvas master date 2:10 PM)'],
    ['Week 13', 'Nov 20', 'Fri', '7.1'],
    ['Break', 'Nov 23', 'Mon', 'Thanksgiving Break'],
    ['Break', 'Nov 25', 'Wed', 'Thanksgiving Break'],
    ['Break', 'Nov 27', 'Fri', 'Thanksgiving Break'],
    ['Week 14', 'Nov 30', 'Mon', '7.1: climb, descent, and bearings; start 8.4: vectors, addition, scalar multiples, component form (ALEKS 7.1 extended to Dec 2)'],
    ['Week 14', 'Dec 2', 'Wed', 'Quiz 12 (Section 7.1) on paper at 3:15 PM, then 8.4: components from magnitude and direction; ALEKS 7.1 due at 2:10 PM'],
    ['Week 14', 'Dec 4', 'Fri', 'No in-person class: virtual lesson on adding vectors by magnitude and direction (8.4); take-home Quiz 13 posted'],
    ['Week 15', 'Dec 7', 'Mon', 'Test 3 review; take-home Quiz 13 due at 3:15 PM; ALEKS 8.4 due at 2:10 PM'],
    ['Week 15', 'Dec 9', 'Wed', 'Test 3 in class, full period (3:15-4:05 PM)'],
    ['Week 15', 'Dec 11', 'Fri', 'Final exam review in class'],
    ['Finals', 'Dec 14', 'Mon', 'Final Exam in class, full period (3:15-4:05 PM)']
];

const math130CanvasDueDates = [
    ['2026-09-02T14:10:00', 'Sep 2 at 2:10 PM', 'ALEKS R.1-R.5; Quiz 1 on paper'],
    ['2026-09-09T14:10:00', 'Sep 9 at 2:10 PM', 'ALEKS R.6 and 1.1/1.2/1.4; Quiz 2 on paper'],
    ['2026-09-16T14:10:00', 'Sep 16 at 2:10 PM', 'ALEKS 2.1/2.2/2.4; Quiz 3 on paper'],
    ['2026-09-23T14:10:00', 'Sep 23 at 2:10 PM', 'ALEKS 2.5/3.1'],
    ['2026-09-23T15:15:00', 'Sep 23 at 3:15 PM', 'Quiz 4 take-home test review; focus on 2.4 and 2.5 plus earlier topics'],
    // Date-only in-class assessment: keep the reminder visible through Friday.
    ['2026-09-25T23:59:59', 'Friday, Sep 25 in class', 'Test 1 on paper; excludes all of Section 3.1'],
    ['2026-09-30T14:10:00', 'Sep 30 at 2:10 PM', 'Quiz 5 on paper'],
    ['2026-10-02T14:10:00', 'Oct 2 at 2:10 PM', 'ALEKS 4.2 due; Section 4.3 opens at 2:11 PM'],
    ['2026-10-07T14:10:00', 'Oct 7 at 2:10 PM', 'ALEKS 4.3 due; Quiz 6 on paper; Geometry opens at 2:11 PM'],
    ['2026-10-07T14:11:00', 'Oct 7 at 2:11 PM', 'ALEKS Geometry module opens'],
    ['2026-10-14T14:10:00', 'Oct 14 at 2:10 PM', 'Quiz 7 on paper'],
    ['2026-10-21T14:10:00', 'Oct 21 at 2:10 PM', 'Quiz 8 on paper'],
    ['2026-10-28T14:10:00', 'Oct 28 at 2:10 PM', 'Take-home Quiz 9 on circles due at the start of class'],
    ['2026-10-30T14:10:00', 'Oct 30 at 2:10 PM', 'ALEKS Geometry; Test 2 on paper'],
    ['2026-11-11T14:10:00', 'Nov 11 at 2:10 PM', 'ALEKS 5.1/5.2; Quiz 10 (5.1-5.2) on paper'],
    ['2026-11-18T14:10:00', 'Nov 18 at 2:10 PM', 'ALEKS 5.3/5.7; Quiz 11 on paper'],
    ['2026-12-02T14:10:00', 'Dec 2 at 2:10 PM', 'ALEKS 7.1 (extended)'],
    ['2026-12-02T15:15:00', 'Dec 2 at 3:15 PM', 'Quiz 12 (Section 7.1) on paper at the start of class'],
    // Information row: no deadline, but students need to know class is virtual.
    ['2026-12-04T15:15:00', 'Friday, Dec 4', 'No in-person class: virtual lesson on vectors; take-home Quiz 13 posted'],
    ['2026-12-07T14:10:00', 'Dec 7 at 2:10 PM', 'ALEKS 8.4'],
    ['2026-12-07T15:15:00', 'Dec 7 at 3:15 PM', 'Take-home Quiz 13 (Test 3 readiness) due at the start of class'],
    ['2026-12-09T15:15:00', 'Dec 9 at 3:15 PM', 'Test 3 in class, full period'],
    ['2026-12-11T15:15:00', 'Friday, Dec 11 in class', 'Final exam review'],
    ['2026-12-14T15:15:00', 'Dec 14 at 3:15 PM', 'Final Exam in class, full period']
];

const math130FallUnits = [
    {
        key: 'unit1',
        starts: '2026-08-24T00:00:00',
        ends: '2026-09-25T23:59:59',
        label: 'Unit 1 / Test 1',
        dates: 'Aug 24-Sep 25',
        assessment: 'Test 1: Friday, Sep 25 in class',
        href: '/130Test1.html',
        title: 'Foundations, algebra, functions, and coordinate skills',
        topics: 'Intro; Chapter R review; 1.1-1.2; 1.4; 2.1; 2.2; 2.4; 2.5; Quizzes 1-4; review. Test 1 excludes 3.1.',
        coverage: 'Quiz 4 is a take-home Test 1 review focused on 2.4 and 2.5 plus earlier topics. Test 1 stops before 3.1.',
        range: [0, 14]
    },
    {
        key: 'unit2',
        starts: '2026-09-26T00:00:00',
        ends: '2026-10-30T23:59:59',
        label: 'Unit 2 / Test 2',
        dates: 'Sep 28-Oct 30',
        assessment: 'Test 2: Oct 30 at 2:10 PM',
        href: '/130Test2.html',
        title: 'Interest, logarithms, polygons, and circles',
        topics: '4.2; 4.3; polygon geometry; circle geometry; Quizzes 5-9; Test 2 review.',
        coverage: 'Test 2 preparation ends with Unit 2E. Quiz 9 (circles) is part of Unit 2 and of Test 2 preparation.',
        range: [15, 29]
    },
    {
        key: 'unit3',
        starts: '2026-10-31T00:00:00',
        ends: '2026-12-09T23:59:59',
        label: 'Unit 3 / Test 3',
        dates: 'Nov 2-Dec 9',
        assessment: 'Test 3: Dec 9 at 3:15 PM, in class, full period',
        href: '/130Test3.html',
        title: 'Trigonometry, applications, and vectors',
        topics: '5.1; 5.2; 5.3; 5.7; 7.1; Thanksgiving break; 8.4; applications; Quizzes 10-13; review.',
        coverage: 'An optional right-triangle-trig bridge opens this unit. Quiz 12 (Dec 2) covers Section 7.1 applications. Quiz 13 is a take-home cumulative Test 3 readiness check, posted Dec 4 and due at the start of class Dec 7.',
        range: [30, 46]
    },
    {
        key: 'final',
        starts: '2026-12-10T00:00:00',
        ends: '2026-12-14T23:59:59',
        label: 'Final Exam Review',
        dates: 'Dec 11-Dec 14',
        assessment: 'Final Exam: Dec 14 at 3:15 PM, in class, full period',
        href: '/130Test4.html',
        secondaryHref: '/math130_final_lecture.html',
        secondaryLabel: 'Open Guided Final Review',
        title: 'Cumulative final exam preparation',
        topics: 'Final review day, cumulative organization, formula recall, and targeted practice.',
        coverage: 'Cumulative retrieval begins during Units 2 and 3; Dec 11 is the final organized review rather than the first cumulative pass.',
        range: [47, 48]
    }
];

const math130FallPageMap = {
    '/courses/math130.html': { type: 'dashboard', key: 'dashboard', title: 'MATH 130 Dashboard' },
    '/130Test1.html': { type: 'unit', key: 'unit1', title: 'Test 1 Review', prev: '/courses/math130.html', next: '/130Test2.html' },
    '/130Test2.html': { type: 'unit', key: 'unit2', title: 'Test 2 Review', prev: '/130Test1.html', next: '/130Test3.html' },
    '/130Test3.html': { type: 'unit', key: 'unit3', title: 'Test 3 Review', prev: '/130Test2.html', next: '/130Test4.html' },
    '/130Test4.html': { type: 'unit', key: 'final', title: 'Final Exam Practice Lab', prev: '/130Test3.html', next: '/math130_final_lecture.html', finalPage: true },
    '/130quiz10.html': { type: 'support', key: 'unit3', title: 'Quiz 10 Practice (5.1-5.2)', prev: '/130Test3.html', next: '/130Q10.html' },
    '/130Q10.html': { type: 'support', key: 'unit3', title: 'Section 5.3 Notes', prev: '/130quiz10.html', next: '/130-section-5-3-practice.html' },
    '/130-section-5-3-practice.html': { type: 'support', key: 'unit3', title: 'Section 5.3 Practice', prev: '/130Q10.html', next: '/130Test3.html' },
    '/math130_final_lecture.html': { type: 'support', key: 'final', title: 'Final Exam Lecture Prep', prev: '/130Test4.html', next: '/courses/math130.html', finalPage: true }
};

function getMath130PageConfig() {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    return math130FallPageMap[path] || null;
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"]/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    }[char]));
}

function replaceVisibleText(root, replacements) {
    const skipTags = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'KBD', 'SAMP']);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            const parent = node.parentElement;
            if (!parent || skipTags.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
            if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
        }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
        let text = node.nodeValue;
        replacements.forEach(([from, to]) => {
            text = text.split(from).join(to);
        });
        node.nodeValue = text;
    });
}

function showMathRuntimeWarning(message) {
    const existingWarning = document.querySelector('.math-runtime-warning');
    if (existingWarning) {
        existingWarning.textContent = message;
        return;
    }

    const warning = document.createElement('div');
    warning.className = 'math-runtime-warning';
    warning.setAttribute('role', 'status');
    warning.textContent = message;
    warning.style.cssText = [
        'margin: 1rem auto',
        'padding: 0.85rem 1rem',
        'max-width: min(100% - 2rem, 980px)',
        'border: 1px solid #f59e0b',
        'border-radius: 0.65rem',
        'background: #fff7ed',
        'color: #7c2d12',
        'font-weight: 700',
        'line-height: 1.4'
    ].join(';');

    const header = document.querySelector('.review-page-header, .page-shell-header, .course-header, .page-hero, .math-review-page > header, .page > header');
    if (header) {
        header.insertAdjacentElement('afterend', warning);
        return;
    }

    const target = document.querySelector('main, .math-review-page, .page, .container, #app-container');
    if (target) {
        target.prepend(warning);
        return;
    }

    document.body.prepend(warning);
}

window.showMathRuntimeWarning = window.showMathRuntimeWarning || showMathRuntimeWarning;

function ensureMath130FallStyles() {
    if (document.getElementById('math130-fall-2026-styles')) return;
    const style = document.createElement('style');
    style.id = 'math130-fall-2026-styles';
    style.textContent = `
        .math130-fall-flow {
            box-sizing: border-box;
            width: 100%;
            max-width: var(--site-content-width, min(1180px, calc(100vw - 2rem)));
            margin: clamp(1rem, 2.5vw, 1.75rem) auto;
            padding: clamp(1rem, 2vw, 1.35rem);
            border: 1px solid var(--border-subtle, #e2e8f0);
            border-radius: var(--site-card-radius, 0.75rem);
            background: linear-gradient(180deg, var(--bg-surface, #fff), color-mix(in srgb, var(--primary-main, #2563eb) 6%, var(--bg-surface, #fff)));
            box-shadow: var(--site-shadow-soft, 0 18px 40px rgba(15, 23, 42, 0.08));
            color: var(--text-main, #0f172a);
        }
        .math130-fall-flow--compact {
            margin-top: 0.9rem;
            margin-bottom: 0.9rem;
        }
        .math130-fall-flow__header {
            display: grid;
            gap: 0.5rem;
            margin-bottom: 1rem;
        }
        .math130-fall-flow__kicker {
            margin: 0;
            color: var(--primary-main, #2563eb);
            font-family: var(--type-meta-family, inherit);
            font-size: 0.78rem;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
        }
        .math130-fall-flow h2,
        .math130-fall-flow h3 {
            margin-top: 0;
        }
        .math130-fall-flow__lede {
            margin: 0;
            color: var(--text-muted, #64748b);
            max-width: 76ch;
        }
        .math130-fall-flow__notice {
            display: grid;
            gap: 0.4rem;
            margin-bottom: 1rem;
            padding: 0.9rem 1rem;
            border-left: 4px solid var(--primary-main, #2563eb);
            border-radius: 0.6rem;
            background: color-mix(in srgb, var(--primary-main, #2563eb) 8%, var(--bg-surface, #fff));
        }
        .math130-fall-flow__notice p {
            margin: 0;
        }
        .math130-fall-flow__notice-label {
            color: var(--primary-main, #2563eb);
            font-size: 0.78rem;
            font-weight: 800;
            letter-spacing: 0.06em;
            text-transform: uppercase;
        }
        .math130-fall-flow__grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
            gap: 1rem;
        }
        .math130-fall-flow__card {
            display: grid;
            gap: 0.55rem;
            padding: 1rem;
            border: 1px solid var(--border-subtle, #e2e8f0);
            border-radius: 0.75rem;
            background: var(--bg-surface, #fff);
        }
        .math130-fall-flow__meta,
        .math130-fall-flow__assessment {
            color: var(--text-muted, #64748b);
            font-size: 0.88rem;
            font-weight: 700;
        }
        .math130-fall-flow__topics {
            color: var(--text-muted, #64748b);
            line-height: 1.55;
        }
        .math130-fall-flow__actions {
            display: flex;
            flex-wrap: wrap;
            gap: 0.65rem;
            margin-top: 1rem;
        }
        .math130-fall-flow__link {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-height: 42px;
            padding: 0.55rem 0.9rem;
            border-radius: 0.65rem;
            background: var(--primary-main, #2563eb);
            color: #fff;
            font-weight: 700;
            text-decoration: none;
        }
        .math130-fall-flow__link--secondary {
            background: transparent;
            color: var(--primary-main, #2563eb);
            border: 1px solid color-mix(in srgb, var(--primary-main, #2563eb) 45%, var(--border-subtle, #e2e8f0));
        }
        .math130-fall-flow details {
            margin-top: 1rem;
        }
        .math130-fall-flow summary {
            cursor: pointer;
            color: var(--primary-main, #2563eb);
            font-weight: 800;
        }
        .math130-fall-flow__table-wrap {
            overflow-x: auto;
            margin-top: 0.8rem;
            border: 1px solid var(--border-subtle, #e2e8f0);
            border-radius: 0.75rem;
        }
        .math130-fall-flow__table {
            width: 100%;
            border-collapse: collapse;
            min-width: 620px;
            background: var(--bg-surface, #fff);
        }
        .math130-fall-flow__table th,
        .math130-fall-flow__table td {
            padding: 0.65rem 0.8rem;
            border-bottom: 1px solid var(--border-subtle, #e2e8f0);
            text-align: left;
            vertical-align: top;
        }
        .math130-fall-flow__table th {
            font-size: 0.78rem;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: var(--text-muted, #64748b);
        }
        .math130-fall-flow__table tr:last-child td {
            border-bottom: 0;
        }
        .math130-fall-flow__table tr[data-assessment="true"] td {
            font-weight: 700;
        }
        .math130-fall-flow__table tr[data-quiz="true"] td {
            color: var(--primary-main, #2563eb);
        }
        .math130-fall-flow__table tr[data-major-assessment="true"] td {
            font-weight: 800;
            color: var(--danger-main, #b91c1c);
        }
        .math130-fall-flow__table tr[data-break="true"] td {
            color: var(--warning-main, #d97706);
            font-weight: 700;
        }
        .math130-fall-flow__mini-schedule {
            margin: 0.8rem 0 0;
            padding-left: 1.25rem;
            color: var(--text-muted, #64748b);
            line-height: 1.55;
        }
        @media (max-width: 720px) {
            .math130-fall-flow {
                width: min(100vw - 1rem, 100%);
                border-radius: 0.65rem;
                margin-block: 0.75rem;
            }
            .math130-fall-flow__actions {
                flex-direction: column;
            }
            .math130-fall-flow__link {
                width: 100%;
            }
        }
    `;
    document.head.appendChild(style);
}

function math130RowsForUnit(unit) {
    if (!unit.range) return [];
    return math130FallSchedule.slice(unit.range[0], unit.range[1] + 1);
}

function buildMath130UnitCard(unit) {
    return `
        <article class="math130-fall-flow__card">
            <div class="math130-fall-flow__meta">${escapeHtml(unit.label)} | ${escapeHtml(unit.dates)}</div>
            <h3>${escapeHtml(unit.title)}</h3>
            <p class="math130-fall-flow__assessment">${escapeHtml(unit.assessment)}</p>
            <p class="math130-fall-flow__topics">${escapeHtml(unit.topics)}</p>
            <a class="math130-fall-flow__link" href="${escapeHtml(unit.href)}">Open ${escapeHtml(unit.label)}</a>
            ${unit.secondaryHref ? `<a class="math130-fall-flow__link math130-fall-flow__link--secondary" href="${escapeHtml(unit.secondaryHref)}">${escapeHtml(unit.secondaryLabel)}</a>` : ''}
        </article>`;
}

function buildMath130ScheduleTable(rows = math130FallSchedule) {
    const body = rows.map(([week, date, day, topic]) => {
        const quiz = /Quiz/.test(topic);
        const majorAssessment = /(?:Test [123]|Final Exam) on paper/.test(topic);
        const assessment = quiz || majorAssessment;
        const breakRow = /Break/.test(topic);
        return `<tr data-assessment="${assessment ? 'true' : 'false'}" data-quiz="${quiz ? 'true' : 'false'}" data-major-assessment="${majorAssessment ? 'true' : 'false'}" data-break="${breakRow ? 'true' : 'false'}"><td>${escapeHtml(week)}</td><td>${escapeHtml(date)}</td><td>${escapeHtml(day)}</td><td>${escapeHtml(topic)}</td></tr>`;
    }).join('');
    return `
        <div class="math130-fall-flow__table-wrap">
            <table class="math130-fall-flow__table">
                <thead><tr><th>Week</th><th>Date</th><th>Day</th><th>Topic / Assignment</th></tr></thead>
                <tbody>${body}</tbody>
            </table>
        </div>`;
}

function getMath130NextCanvasDue(now = new Date()) {
    return math130CanvasDueDates.find(([isoDate]) => new Date(isoDate) >= now) || null;
}

function getMath130NextCanvasDueForUnit(unit, now = new Date()) {
    if (!unit?.starts || !unit?.ends) return null;
    const unitStart = new Date(unit.starts);
    const unitEnd = new Date(unit.ends);
    return math130CanvasDueDates.find(([isoDate]) => {
        const due = new Date(isoDate);
        return due >= now && due >= unitStart && due <= unitEnd;
    }) || null;
}

function math130PageLabel(href) {
    return ({
        '/courses/math130.html': 'MATH 130 dashboard',
        '/130Test1.html': 'Unit 1 / Test 1',
        '/130Test2.html': 'Unit 2 / Test 2',
        '/130Test3.html': 'Unit 3 / Test 3',
        '/130Test4.html': 'Final practice',
        '/math130_final_lecture.html': 'Guided final review'
    })[href] || 'Related page';
}

function getMath130ActiveUnit(now = new Date()) {
    return math130FallUnits.find((unit) => unit.starts && unit.ends && now >= new Date(unit.starts) && now <= new Date(unit.ends))
        || math130FallUnits.find((unit) => unit.starts && now < new Date(unit.starts))
        || math130FallUnits[math130FallUnits.length - 1];
}

function buildMath130DashboardFlow() {
    const section = document.createElement('section');
    section.id = 'math130-fall-2026-flow';
    section.className = 'math130-fall-flow';
    section.setAttribute('aria-labelledby', 'math130-fall-2026-flow-title');
    const nextDue = getMath130NextCanvasDue();
    const activeUnit = getMath130ActiveUnit();
    const nextDueCopy = nextDue
        ? `<strong>Next Canvas master deadline:</strong> ${escapeHtml(nextDue[1])} - ${escapeHtml(nextDue[2])}.`
        : '<strong>All listed Fall 2026 Canvas deadlines have passed.</strong>';
    section.innerHTML = `
        <div class="math130-fall-flow__header">
            <p class="math130-fall-flow__kicker">This week in MATH 130</p>
            <h2 id="math130-fall-2026-flow-title">Continue with ${escapeHtml(activeUnit.label)}.</h2>
            <p class="math130-fall-flow__lede">Open the current unit for the next lesson, ALEKS priority, practice, and checkpoint.</p>
        </div>
        <div class="math130-fall-flow__notice" role="status">
            <p class="math130-fall-flow__notice-label">Next action</p>
            <p>${nextDueCopy}</p>
        </div>
        <div class="math130-fall-flow__actions">
            <a class="math130-fall-flow__link" href="${escapeHtml(activeUnit.href)}#tab-slides">Continue ${escapeHtml(activeUnit.label)}</a>
            <a class="math130-fall-flow__link math130-fall-flow__link--secondary" href="https://canvas.liberty.edu/" target="_blank" rel="noopener noreferrer">Check Canvas</a>
        </div>
        <details>
            <summary>Full Fall 2026 calendar</summary>
            ${buildMath130ScheduleTable()}
        </details>`;
    return section;
}

function buildMath130PageFlow(config) {
    const unit = math130FallUnits.find((entry) => entry.key === config.key);
    if (!unit) return null;
    const rows = math130RowsForUnit(unit);
    const nextDue = getMath130NextCanvasDueForUnit(unit);
    const nextDueCopy = nextDue
        ? `<strong>Next deadline:</strong> ${escapeHtml(nextDue[1])} — ${escapeHtml(nextDue[2])}.`
        : `<strong>Assessment:</strong> ${escapeHtml(unit.assessment)}.`;
    const previousLink = config.prev && config.prev !== '/courses/math130.html'
        ? `<a class="math130-fall-flow__link math130-fall-flow__link--secondary" href="${escapeHtml(config.prev)}">Previous: ${escapeHtml(math130PageLabel(config.prev))}</a>`
        : '';
    const nextLink = config.next
        ? `<a class="math130-fall-flow__link math130-fall-flow__link--secondary" href="${escapeHtml(config.next)}">Next: ${escapeHtml(math130PageLabel(config.next))}</a>`
        : '';
    const section = document.createElement('section');
    section.id = 'math130-fall-2026-flow';
    section.className = 'math130-fall-flow math130-fall-flow--compact';
    section.setAttribute('aria-labelledby', 'math130-fall-2026-flow-title');
    section.innerHTML = `
        <div class="math130-fall-flow__header">
            <p class="math130-fall-flow__kicker">Current assessment window</p>
            <h2 id="math130-fall-2026-flow-title">${escapeHtml(unit.label)} · ${escapeHtml(unit.dates)}</h2>
            <p class="math130-fall-flow__lede">${nextDueCopy}</p>
        </div>
        <div class="math130-fall-flow__actions">
            <a class="math130-fall-flow__link" href="/courses/math130.html">MATH 130 dashboard</a>
            ${previousLink}
            ${nextLink}
        </div>
        <details>
            <summary>Dates and coverage details</summary>
            <p class="math130-fall-flow__lede"><strong>Topics:</strong> ${escapeHtml(unit.topics)}</p>
            <p class="math130-fall-flow__lede"><strong>Planned coverage:</strong> ${escapeHtml(unit.coverage)} Canvas or an in-class announcement can adjust it.</p>
            ${buildMath130ScheduleTable(rows)}
        </details>`;
    return section;
}

function insertMath130FallFlow(config) {
    if (document.getElementById('math130-fall-2026-flow')) return;
    const flow = config.type === 'dashboard' ? buildMath130DashboardFlow() : buildMath130PageFlow(config);
    if (!flow) return;

    if (config.type === 'dashboard') {
        const main = document.querySelector('main');
        const canvasSection = document.getElementById('canvas-title')?.closest('section');
        if (canvasSection) {
            canvasSection.insertAdjacentElement('afterend', flow);
        } else if (main) {
            main.prepend(flow);
        }
        return;
    }

    const header = document.querySelector('.review-page-header, .page-shell-header, .course-header, .page-hero');
    if (header) {
        header.insertAdjacentElement('afterend', flow);
        return;
    }

    const pageHeader = document.querySelector('.page > header');
    if (pageHeader) {
        pageHeader.insertAdjacentElement('afterend', flow);
        return;
    }

    const main = document.querySelector('main, .container, #app-container, .page');
    if (main) {
        main.prepend(flow);
        return;
    }

    const firstBodyChild = Array.from(document.body.children).find((element) => !element.matches('script, style'));
    if (firstBodyChild) {
        firstBodyChild.insertAdjacentElement('beforebegin', flow);
    } else {
        document.body.prepend(flow);
    }
}

function applyMath130FallTextUpdates(config) {
    const replacements = [
        ['Spring 2026', 'Fall 2026'],
        ['Functions, equations, graphing, and technical modeling.', 'Interest, logarithms, polygons, circles, and geometry review.'],
        ['Functions, equations, and graphing', 'Interest, logarithms, and geometry'],
        ['advanced functions, equations, graphing, and specialized applications', 'interest, logarithms, polygon geometry, circle geometry, and applications'],
        ['Trigonometry, vectors, and mid-course review.', 'Trigonometry, applications, vectors, and Test 3 review.'],
        ['Unit 4 / Final Exam', 'Final Exam Review'],
        ['Open Unit 4', 'Open Final Review'],
        ['View Unit 4 Resources', 'View Final Review Resources']
    ];
    if (config.finalPage) {
        replacements.push(['Test 4 + Quiz 13 Final Prep', 'Final Exam Prep']);
        replacements.push(['Test 4 Blueprint Practice Lab', 'Final Exam Blueprint Practice Lab']);
        replacements.push(['Test 4 Practice', 'Final Exam Practice']);
        replacements.push(['Test 4', 'Final Exam']);
        replacements.push(['Quiz 13', 'cumulative review']);
    }
    replaceVisibleText(document.body, replacements);
    document.title = document.title
        .replace('Spring 2026', 'Fall 2026')
        .replace('Test 4 Blueprint Practice Lab', 'Final Exam Blueprint Practice Lab')
        .replace('Test 4 + Quiz 13', 'Final Exam')
        .replace('Test 4', config.finalPage ? 'Final Exam' : 'Test 4');
}

function setupMath130Fall2026Flow() {
    const config = getMath130PageConfig();
    if (!config) return;
    // Course hub pages (_layouts/course.html) already show the schedule; skip the injected flow.
    if (document.body.classList.contains('hub')) return;
    document.body.classList.add('math130-fall-2026-enhanced');
    ensureMath130FallStyles();
    applyMath130FallTextUpdates(config);
    // Dates and the previous/next unit links live on the course page (/courses/math130.html),
    // so the review pages no longer get the injected "current assessment window" panel.
    // insertMath130FallFlow(config) is kept for reference but not called.
}

document.addEventListener('DOMContentLoaded', setupMath130Fall2026Flow);

// Course hub pages built from _data/<course>.yml (see _layouts/course.html).
// Opens and labels the current module, and trims "Coming up" to the next dates.
function localDateKey(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function setupCourseHub() {
    const hub = document.querySelector('.course-hub');
    if (!hub) return;
    const today = localDateKey();

    const modules = Array.from(hub.querySelectorAll('.course-module[data-last-date]'));
    const current = modules.find((module) => module.dataset.lastDate >= today);
    if (current) {
        current.open = true;
        const badge = current.querySelector('.course-module__badge');
        if (badge) badge.hidden = false;
        const jump = document.querySelector('[data-jump-this-week]');
        if (jump) {
            jump.href = `#${current.id}`;
            jump.hidden = false;
        }
    }

    const upcoming = hub.querySelector('[data-upcoming]');
    if (upcoming) {
        const list = upcoming.querySelector('ul');
        const items = Array.from(list.querySelectorAll('li[data-date]'))
            .sort((a, b) => a.dataset.date.localeCompare(b.dataset.date));
        let shown = 0;
        items.forEach((item) => {
            const keep = item.dataset.date >= today && shown < 6;
            if (!keep) {
                item.remove();
                return;
            }
            shown += 1;
            if (item.dataset.date === today) {
                item.classList.add('is-today');
                const time = item.querySelector('time');
                if (time) time.textContent = 'Today';
            }
            list.appendChild(item);
        });
        if (!shown) upcoming.hidden = true;
    }
}

document.addEventListener('DOMContentLoaded', setupCourseHub);

// Math Club page (club/index.html, built from _data/club.yml).
// The build sorts events into upcoming and a collapsed "Past events" list; this moves any
// event that has passed since the last build into the past list, newest first.
function setupClubEvents() {
    const list = document.querySelector('[data-club-events]');
    if (!list) return;
    const today = localDateKey();
    const past = document.querySelector('[data-club-past]');
    const pastList = past && past.querySelector('[data-club-past-list]');
    let shown = 0;
    list.querySelectorAll('li[data-date]').forEach((item) => {
        if (item.dataset.date < today) {
            if (pastList) {
                item.classList.add('is-past');
                pastList.prepend(item);
            } else {
                item.remove();
            }
            return;
        }
        shown += 1;
        if (item.dataset.date === today) {
            item.classList.add('is-today');
            const time = item.querySelector('time');
            if (time) time.textContent = 'Today';
        }
    });
    if (pastList) {
        const count = pastList.querySelectorAll('li').length;
        const label = past.querySelector('[data-club-past-count]');
        if (label) label.textContent = String(count);
        past.hidden = count === 0;
    }
    list.hidden = shown === 0;
    const empty = document.querySelector('[data-club-events-empty]');
    if (empty) empty.hidden = shown > 0;
}

document.addEventListener('DOMContentLoaded', setupClubEvents);
