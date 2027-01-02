// DOM Elements
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('nav-menu');
const backToTopBtn = document.getElementById('back-to-top');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scrollBehavior = reduceMotion ? 'auto' : 'smooth';

// Navigation Toggle
function setMenuOpen(open) {
    hamburger.classList.toggle('active', open);
    navMenu.classList.toggle('active', open);
    hamburger.setAttribute('aria-expanded', String(open));
}
hamburger.addEventListener('click', () => {
    setMenuOpen(!navMenu.classList.contains('active'));
});

// A tap outside the open menu, or Esc, closes it
document.addEventListener('click', (e) => {
    if (!navMenu.contains(e.target) && !hamburger.contains(e.target)) setMenuOpen(false);
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navMenu.classList.contains('active')) {
        setMenuOpen(false);
        hamburger.focus();
    }
});

// Close mobile menu when clicking on a link
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        setMenuOpen(false);
    });
});

// Back to Top Button
function toggleBackToTop() {
    if (window.scrollY > 400) {
        backToTopBtn.classList.add('show');
    } else {
        backToTopBtn.classList.remove('show');
    }
}

backToTopBtn.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: scrollBehavior
    });
});

// Intersection Observer for Animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('show');
        }
    });
}, observerOptions);

// Observe elements for animations
function observeElements() {
    // Skill items
    document.querySelectorAll('.skill-item').forEach(item => {
        observer.observe(item);
    });



    // General fade-in elements
    document.querySelectorAll('.fade-in, .slide-in-left, .slide-in-right').forEach(element => {
        observer.observe(element);
    });
}

// Project Filtering - Integrated with pagination system
// This will be handled by the pagination system below

// Smooth scrolling for navigation links
let arrival; // waits for the scroll to finish
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            const offsetTop = target.offsetTop - 80; // Account for fixed navbar
            window.scrollTo({
                top: offsetTop,
                behavior: scrollBehavior
            });

            // Pictures that load on the way push the section down: correct once on arrival,
            // unless the visitor has taken over the scrolling
            arrival?.abort();
            if (Math.abs(offsetTop - window.scrollY) < 2) return; // no scroll, so no arrival
            arrival = new AbortController();
            const { signal } = arrival;
            ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(type =>
                addEventListener(type, () => arrival.abort(), { passive: true, signal }));
            addEventListener('scrollend', () => {
                arrival.abort();
                window.scrollTo({ top: target.offsetTop - 80, behavior: scrollBehavior });
            }, { signal });
        }
    });
});

// Staggered animation for project cards
function staggerProjectCards() {
    const visibleCards = document.querySelectorAll('.project-card[style*="block"], .project-card:not([style*="none"])');
    visibleCards.forEach((card, index) => {
        card.style.animationDelay = `${index * 0.1}s`;
    });
}


// Active navigation link highlighting with a stretching underline
const navUnderline = document.createElement('div');
navUnderline.className = 'nav-underline';
navMenu.appendChild(navUnderline);

let underlineLeft = 0;
let underlineWidth = 0;
let underlineBusy = false;
let underlinePending = null;
let navLockUntil = 0;

function setUnderline(left, width, duration) {
    navUnderline.style.transition = duration ? `left ${duration}ms ease, width ${duration}ms ease` : 'none';
    navUnderline.style.left = left + 'px';
    navUnderline.style.width = width + 'px';
}

function placeUnderline(link) {
    if (!link) return;
    underlineLeft = link.offsetLeft;
    underlineWidth = link.offsetWidth;
    setUnderline(underlineLeft, underlineWidth, 0);
}

function moveUnderline(link) {
    if (!link) return;
    if (underlineBusy) {
        underlinePending = link;
        return;
    }
    const newLeft = link.offsetLeft;
    const newWidth = link.offsetWidth;
    if (newLeft === underlineLeft && newWidth === underlineWidth) return;

    underlineBusy = true;
    if (newLeft >= underlineLeft) {
        // Stretch to the right, then shrink onto the new link
        setUnderline(underlineLeft, (newLeft - underlineLeft) + newWidth, 300);
    } else {
        // Stretch to the left, then shrink onto the new link
        setUnderline(newLeft, (underlineLeft - newLeft) + underlineWidth, 300);
    }
    setTimeout(() => {
        setUnderline(newLeft, newWidth, 150);
        setTimeout(() => {
            underlineLeft = newLeft;
            underlineWidth = newWidth;
            underlineBusy = false;
            if (underlinePending) {
                const next = underlinePending;
                underlinePending = null;
                moveUnderline(next);
            }
        }, 150);
    }, 300);
}

function setActiveNavLink(link) {
    const navLinks = document.querySelectorAll('.nav-link');
    if (link && link.classList.contains('active')) return;
    navLinks.forEach(l => l.classList.remove('active'));
    if (link) {
        link.classList.add('active');
        moveUnderline(link);
    }
}

function updateActiveNavLink() {
    if (Date.now() < navLockUntil) return; // a menu click is scrolling to its section
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop - 100;
        if (window.scrollY >= sectionTop) {
            current = section.getAttribute('id');
        }
    });

    const activeLink = Array.from(navLinks).find(l => l.getAttribute('href') === `#${current}`);
    setActiveNavLink(activeLink || null);
}

document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        navLockUntil = Date.now() + 900;
        setActiveNavLink(link);
    });
});

function positionUnderlineInitially() {
    const active = document.querySelector('.nav-link.active') || document.querySelector('.nav-link');
    if (active && !document.querySelector('.nav-link.active')) active.classList.add('active');
    placeUnderline(active);
}
document.addEventListener('DOMContentLoaded', positionUnderlineInitially);
window.addEventListener('load', positionUnderlineInitially);
window.addEventListener('resize', positionUnderlineInitially);
// Typing effect for hero title
function typeWriter(element, text, speed = 100) {
    let i = 0;
    element.innerHTML = '';
    
    function type() {
        if (i < text.length) {
            element.innerHTML += text.charAt(i);
            i++;
            setTimeout(type, speed);
        }
    }
    
    type();
}

// Initialize typing effect when page loads: line 1, then line 2
window.addEventListener('DOMContentLoaded', () => {
    if (reduceMotion) return; // leave the name in place instead of typing it
    const lines = Array.from(document.querySelectorAll('.hero-title .title-line'));
    const texts = lines.map(l => l.textContent);
    lines.forEach(l => { l.textContent = ''; });
    let current = 0;
    function typeNext() {
        if (current >= lines.length) return;
        const line = lines[current];
        const text = texts[current];
        let i = 0;
        (function type() {
            if (i < text.length) {
                line.textContent += text.charAt(i++);
                setTimeout(type, 80);
            } else {
                current++;
                setTimeout(typeNext, 250);
            }
        })();
    }
    window.addEventListener('siteLoaded', () => setTimeout(typeNext, 300), { once: true });
});

// Scroll event listeners
window.addEventListener('scroll', () => {
    toggleBackToTop();
    updateActiveNavLink();
});

// Initialize observers and animations
document.addEventListener('DOMContentLoaded', () => {
    observeElements();
    staggerProjectCards();
});

// Resize event for responsive adjustments
window.addEventListener('resize', () => {
    // Close mobile menu on resize
    if (window.innerWidth > 768) {
        setMenuOpen(false);
    }
});

// Performance optimization - throttle scroll events
function throttle(func, wait, options) {
    let context, args, result;
    let timeout = null;
    let previous = 0;
    if (!options) options = {};
    
    const later = function() {
        previous = options.leading === false ? 0 : Date.now();
        timeout = null;
        result = func.apply(context, args);
        if (!timeout) context = args = null;
    };
    
    return function() {
        const now = Date.now();
        if (!previous && options.leading === false) previous = now;
        const remaining = wait - (now - previous);
        context = this;
        args = arguments;
        
        if (remaining <= 0 || remaining > wait) {
            if (timeout) {
                clearTimeout(timeout);
                timeout = null;
            }
            previous = now;
            result = func.apply(context, args);
            if (!timeout) context = args = null;
        } else if (!timeout && options.trailing !== false) {
            timeout = setTimeout(later, remaining);
        }
        return result;
    };
}

// Apply throttling to scroll events
const throttledScroll = throttle(() => {
    toggleBackToTop();
    updateActiveNavLink();
}, 16); // ~60fps

window.removeEventListener('scroll', () => {
    toggleBackToTop();
    updateActiveNavLink();
});

window.addEventListener('scroll', throttledScroll);

// Add loading animation
window.addEventListener('load', () => {
    document.body.classList.add('loaded');
});

// Easter egg - Konami code
let konamiCode = [];
const konamiSequence = [
    'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
    'KeyB', 'KeyA'
];

document.addEventListener('keydown', (e) => {
    konamiCode.push(e.code);
    
    if (konamiCode.length > konamiSequence.length) {
        konamiCode.shift();
    }
    
    if (konamiCode.join(',') === konamiSequence.join(',')) {
        // Easter egg activated
        document.body.style.animation = 'rainbow 2s infinite';
        setTimeout(() => {
            document.body.style.animation = '';
        }, 10000);
        konamiCode = [];
    }
});

// Add rainbow animation for easter egg
const style = document.createElement('style');
style.textContent = `
    @keyframes rainbow {
        0% { filter: hue-rotate(0deg); }
        100% { filter: hue-rotate(360deg); }
    }
`;
document.head.appendChild(style);



// Add click handlers to academic and client project cards
document.addEventListener('DOMContentLoaded', () => {
    const academicCards = document.querySelectorAll('.project-card[data-category="academic"]');
    const clientCards = document.querySelectorAll('.project-card[data-category="clients"]');
    const nonAcademicCards = document.querySelectorAll('.project-card[data-category="non-academic"]');

    academicCards.forEach(card => {
        card.addEventListener('click', () => {
            const projectType = card.getAttribute('data-project');
            if (projectType) {
                openProjectModal(projectType);
            }
        });
    });
    
    clientCards.forEach(card => {
        card.addEventListener('click', () => {
            const projectType = card.getAttribute('data-project');
            if (projectType) {
                openProjectModal(projectType);
            }
        });
    });

    nonAcademicCards.forEach(card => {
        card.addEventListener('click', () => {
            const projectType = card.getAttribute('data-project');
            if (projectType) {
                openProjectModal(projectType);
            }
        });
    });
});

// Keyboard access: cards and pop-up pictures behave like buttons
function makeButton(element, label) {
    element.setAttribute('tabindex', '0');
    element.setAttribute('role', 'button');
    element.setAttribute('aria-label', label);
    element.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        element.click();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.project-card[data-project]').forEach(card => {
        makeButton(card, card.querySelector('h3').textContent.trim() + ': open details');
    });
    document.querySelectorAll('.project-images .project-image').forEach(picture => {
        makeButton(picture, 'Enlarge image: ' + picture.querySelector('img').alt);
    });
    document.querySelectorAll('.modal-overlay, .image-viewer-overlay').forEach(overlay => {
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        // The close button sits directly in the scrolling box, so CSS can keep it in view
        const closeButton = overlay.querySelector('.close-btn');
        if (closeButton) overlay.querySelector('.modal-content').prepend(closeButton);
        const title = overlay.querySelector('.modal-title');
        if (title) {
            title.id = overlay.id + 'Title';
            overlay.setAttribute('aria-labelledby', title.id);
        } else {
            overlay.setAttribute('aria-label', 'Image viewer');
        }
    });
});

// The element to return focus to when each dialog closes
let modalOpener = null;
let viewerOpener = null;

// Each open pop-up adds a history step, so the phone's Back button closes it
// instead of leaving the site
let backPending = false;

// True when going back will do the closing (popstate below then closes it)
function closeByGoingBack(layer) {
    if (!history.state || history.state.layer !== layer) return false;
    if (!backPending) {
        backPending = true;
        history.back();
    }
    return true;
}

window.addEventListener('popstate', () => {
    backPending = false;
    const viewer = document.getElementById('imageViewer');
    const modal = document.querySelector('.modal-overlay.show');
    if (viewer && viewer.classList.contains('show')) closeImageViewer();
    else if (modal) closeProjectModal(modal.id);
});

// Tab stays inside whichever dialog is on top
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const dialog = document.querySelector('.image-viewer-overlay.show') || document.querySelector('.modal-overlay.show');
    if (!dialog) return;
    const items = Array.from(dialog.querySelectorAll('button, a[href], [tabindex="0"]'));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const outside = !dialog.contains(document.activeElement);
    if (e.shiftKey && (outside || document.activeElement === first)) {
        e.preventDefault();
        last.focus();
    } else if (!e.shiftKey && (outside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
    }
});

// Project modal functions
function openProjectModal(projectType) {
    const modalId = projectType + 'Modal';
    const modal = document.getElementById(modalId);
    if (modal) {
        modalOpener = document.activeElement;
        if (!modal.classList.contains('show')) history.pushState({ layer: 'modal' }, '');
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        modal.querySelector('.close-btn').focus({ preventScroll: true });
    }
}

function closeProjectModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        if (closeByGoingBack('modal')) return;
        modal.classList.remove('show');
        document.body.style.overflow = '';
        if (modalOpener) modalOpener.focus({ preventScroll: true });
    }
}

// Image viewer functionality for individual projects
let currentImageIndex = 0;
let currentImageSet = [];

const imageSets = {
    // Academic Project Images
    automotiveLabImages: [
        'src/Projects/Academic Projects/Automotive Laboratory Rack/1.png',
        'src/Projects/Academic Projects/Automotive Laboratory Rack/2.png',
        'src/Projects/Academic Projects/Automotive Laboratory Rack/3.png',
        'src/Projects/Academic Projects/Automotive Laboratory Rack/4.png'
    ],
    dashboardPanelImages: [
        'src/Projects/Academic Projects/Dashboard Panel for Engine Test Bench/1.JPG',
        'src/Projects/Academic Projects/Dashboard Panel for Engine Test Bench/2.JPG',
        'src/Projects/Academic Projects/Dashboard Panel for Engine Test Bench/Screenshot 2024-10-16 100713.png'
    ],
    engineTestBenchImages: [
        'src/Projects/Academic Projects/Engine Test Bench Sample Design/Screenshot 2025-07-30 054031.png',
        'src/Projects/Academic Projects/Engine Test Bench Sample Design/Screenshot 2025-07-30 054052.png',
        'src/Projects/Academic Projects/Engine Test Bench Sample Design/Screenshot 2025-07-30 054115.png'
    ],
    sinkTubImages: [
        'src/Projects/Academic Projects/Sink & Tub with Cupboard/Screenshot 2024-10-09 095250.png',
        'src/Projects/Academic Projects/Sink & Tub with Cupboard/Screenshot 2024-10-09 095520.png',
        'src/Projects/Academic Projects/Sink & Tub with Cupboard/Screenshot 2024-10-09 095706.png',
        'src/Projects/Academic Projects/Sink & Tub with Cupboard/Screenshot 2024-10-09 095901.png',
        'src/Projects/Academic Projects/Sink & Tub with Cupboard/Screenshot 2024-10-09 100048.png',
        'src/Projects/Academic Projects/Sink & Tub with Cupboard/Screenshot 2024-10-09 100202.png',
        'src/Projects/Academic Projects/Sink & Tub with Cupboard/Screenshot 2024-10-09 095737.png',
        'src/Projects/Academic Projects/Sink & Tub with Cupboard/Screenshot 2024-10-09 100237.png',

    ],
    pulleySystemImages: [
        'src/Projects/Academic Projects/Pulley for Gear Mechanism System/Screenshot 2025-07-30 054356.jpg',
        'src/Projects/Academic Projects/Pulley for Gear Mechanism System/Screenshot 2025-07-30 054409.jpg'
    ],
    f1CarImages: [
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/1.jpg',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/2.jpg',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/3.jpg',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/4.jpg',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/5.jpg',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/6.jpg',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/7.png',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/9.png',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/10.png',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/11.png',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/12.png',
        'src/Projects/Academic Projects/F1 Car for Simulation Purposes/13.png'

    ],
    inlineEngineImages: [
        'src/Projects/Academic Projects/Inline Four Cylinder Engine Sample Design/1.jpg',
        'src/Projects/Academic Projects/Inline Four Cylinder Engine Sample Design/2.jpg',
        'src/Projects/Academic Projects/Inline Four Cylinder Engine Sample Design/3.jpg',
        'src/Projects/Academic Projects/Inline Four Cylinder Engine Sample Design/4.jpg',


    ],
    plasticBoatImages: [
        'src/Projects/Academic Projects/Plastic Extractor Boat/1.jpg',
        'src/Projects/Academic Projects/Plastic Extractor Boat/2.jpg',
        'src/Projects/Academic Projects/Plastic Extractor Boat/3.jpg',
        'src/Projects/Academic Projects/Plastic Extractor Boat/4.jpg',
        'src/Projects/Academic Projects/Plastic Extractor Boat/5.jpg',
        'src/Projects/Academic Projects/Plastic Extractor Boat/6.jpg',
        'src/Projects/Academic Projects/Plastic Extractor Boat/7.png',
        'src/Projects/Academic Projects/Plastic Extractor Boat/8.jpg',
        'src/Projects/Academic Projects/Plastic Extractor Boat/9.png',
        'src/Projects/Academic Projects/Plastic Extractor Boat/10.png',
        'src/Projects/Academic Projects/Plastic Extractor Boat/11.png',
        'src/Projects/Academic Projects/Plastic Extractor Boat/12.jpg',
        'src/Projects/Academic Projects/Plastic Extractor Boat/13.png',
        'src/Projects/Academic Projects/Plastic Extractor Boat/14.png',
    ],
    shockWheelImages: [
        'src/Projects/Academic Projects/Shock Spoke Wheel Mechanism/1.jpg',
        'src/Projects/Academic Projects/Shock Spoke Wheel Mechanism/2.jpg',
        'src/Projects/Academic Projects/Shock Spoke Wheel Mechanism/3.jpg',
        'src/Projects/Academic Projects/Shock Spoke Wheel Mechanism/4.jpg',
        'src/Projects/Academic Projects/Shock Spoke Wheel Mechanism/5.jpg',
        'src/Projects/Academic Projects/Shock Spoke Wheel Mechanism/6.jpg',
        'src/Projects/Academic Projects/Shock Spoke Wheel Mechanism/7.jpg',
        'src/Projects/Academic Projects/Shock Spoke Wheel Mechanism/8.jpg',
        'src/Projects/Academic Projects/Shock Spoke Wheel Mechanism/9.jpg',
        'src/Projects/Academic Projects/Shock Spoke Wheel Mechanism/10.jpg',
    ],
    // Client Project Images
    sinhalaCakeCutterImages: [
        'src/Projects/Client Projects/Sinhala Letter Cake Cutter/2.jpg',
        'src/Projects/Client Projects/Sinhala Letter Cake Cutter/3.png',
        'src/Projects/Client Projects/Sinhala Letter Cake Cutter/4.jpg',
        'src/Projects/Client Projects/Sinhala Letter Cake Cutter/5.jpg',
        'src/Projects/Client Projects/Sinhala Letter Cake Cutter/6.jpg',
        'src/Projects/Client Projects/Sinhala Letter Cake Cutter/7.jpg',
        'src/Projects/Client Projects/Sinhala Letter Cake Cutter/9.jpg',
        'src/Projects/Client Projects/Sinhala Letter Cake Cutter/10.jpg',
        'src/Projects/Client Projects/Sinhala Letter Cake Cutter/11.jpg',
    ],
    tableDecorationStandImages: [
        'src/Projects/Client Projects/Table Decoration Stand/Screenshot 2025-07-30 052452.jpg',
        'src/Projects/Client Projects/Table Decoration Stand/Screenshot 2025-07-30 052510.png',
        'src/Projects/Client Projects/Table Decoration Stand/Screenshot 2025-07-30 052528.jpg'
    ],
    tracRideEnclosureImages: [
        'src/Projects/Client Projects/TracRide Enclosure/Screenshot 2025-07-30 051820.png',
        'src/Projects/Client Projects/TracRide Enclosure/Screenshot 2025-07-30 051833.jpg',
        'src/Projects/Client Projects/TracRide Enclosure/Screenshot 2025-07-30 052110.png'
    ],
    tunnelSuckingMechanismImages: [
        'src/Projects/Client Projects/Tunnel for Sucking Mechanism/Screenshot 2025-07-30 052826.png',
        'src/Projects/Client Projects/Tunnel for Sucking Mechanism/Screenshot 2025-07-30 052843.png',
        'src/Projects/Client Projects/Tunnel for Sucking Mechanism/Screenshot 2025-07-30 052917.jpg',
        'src/Projects/Client Projects/Tunnel for Sucking Mechanism/Screenshot 2025-07-30 052925.png'
    ],
    // Final-year projects
    biomorphicChassisImages: [
        'src/Projects/Academic Projects/FYRP/Image9.jpg',
        'src/Projects/Academic Projects/FYRP/Image11.jpg',
        'src/Projects/Academic Projects/FYRP/Image12.jpg',
        'src/Projects/Academic Projects/FYRP/Image13.jpg',
        'src/Projects/Academic Projects/FYRP/Image14.jpg',
        'src/Projects/Academic Projects/FYRP/Image15.jpg',
        'src/Projects/Academic Projects/FYRP/Image16.jpg',
        'src/Projects/Academic Projects/FYRP/Image17.jpg'
    ],
    phoneSimImages: [
        'src/Projects/Academic Projects/FYGP/Screenshot 2026-09-23 215031.jpg',
        'src/Projects/Academic Projects/FYGP/Screenshot 2026-09-23 230033.png',
        'src/Projects/Academic Projects/FYGP/Screenshot 2026-09-28 060808.png',
        'src/Projects/Academic Projects/FYGP/Screenshot 2026-09-28 060816.png',
        'src/Projects/Academic Projects/FYGP/Screenshot 2026-09-28 060835.png',
        'src/Projects/Academic Projects/FYGP/Screenshot 2026-09-28 060926.png',
        'src/Projects/Academic Projects/FYGP/Screenshot 2026-09-28 060934.png',
        'src/Projects/Academic Projects/FYGP/Screenshot 2026-09-28 060945.png',
        'src/Projects/Academic Projects/FYGP/Screenshot 2026-09-28 060954.png'
    ],
    airDuctImages: [
        'src/Projects/Client Projects/Air Duct Design for Electric Tray Dryer/Screenshot 2026-08-22 214853.jpg',
        'src/Projects/Client Projects/Air Duct Design for Electric Tray Dryer/Screenshot 2026-08-22 214901.png',
        'src/Projects/Client Projects/Air Duct Design for Electric Tray Dryer/Screenshot 2026-08-22 214910.jpg',
        'src/Projects/Client Projects/Air Duct Design for Electric Tray Dryer/Screenshot 2026-08-22 214916.png',
        'src/Projects/Client Projects/Air Duct Design for Electric Tray Dryer/Screenshot 2026-08-22 214923.jpg'
    ],
    enclosureImages: [
        'src/Projects/Client Projects/Enclosure Design for IoT Indoor Air Quality Monitoring System/Screenshot 2026-08-24 203939.png',
        'src/Projects/Client Projects/Enclosure Design for IoT Indoor Air Quality Monitoring System/Screenshot 2026-08-24 203946.jpg',
        'src/Projects/Client Projects/Enclosure Design for IoT Indoor Air Quality Monitoring System/Screenshot 2026-08-24 203953.jpg',
        'src/Projects/Client Projects/Enclosure Design for IoT Indoor Air Quality Monitoring System/Screenshot 2026-08-24 204023.png',
        'src/Projects/Client Projects/Enclosure Design for IoT Indoor Air Quality Monitoring System/Screenshot 2026-08-24 204032.png',
        'src/Projects/Client Projects/Enclosure Design for IoT Indoor Air Quality Monitoring System/Screenshot 2026-08-24 204042.jpg'
    ],
    thermalCollectorImages: [
        'src/Projects/Client Projects/Thermal Collector/Screenshot 2025-07-30 054802.png',
        'src/Projects/Client Projects/Thermal Collector/Screenshot 2025-07-30 054818.jpg',
        'src/Projects/Client Projects/Thermal Collector/Screenshot 2025-07-30 054823.jpg',
        'src/Projects/Client Projects/Thermal Collector/1.jpg',
        'src/Projects/Client Projects/Thermal Collector/2.jpg'
        

    ],
    // Non-Academic Project Images
    athwalaImages: [
        'src/Projects/Non Academics Projects/Athwala/FB_IMG_1698923686844.jpg',
        'src/Projects/Non Academics Projects/Athwala/1713629779179.jpg',
    ],
    ecoGenesisImages: [
        'src/Projects/Non Academics Projects/EcoGenesis/1704603432519.jpg',
        'src/Projects/Non Academics Projects/EcoGenesis/1704603433265.jpg',
    ],
    numinousImages: [
        'src/Projects/Non Academics Projects/Numinous/FB_IMG_1691297349251.jpg',
        'src/Projects/Non Academics Projects/Numinous/20231223_110520(0).jpg',
        'src/Projects/Non Academics Projects/Numinous/FB_IMG_1712589167063.jpg',
        'src/Projects/Non Academics Projects/Numinous/FB_IMG_1731750823558.jpg',
        'src/Projects/Non Academics Projects/Numinous/FB_IMG_1760948064072.jpg',
    ],
    starSeekersImages: [
        'src/Projects/Non Academics Projects/Star Seekers/FB_IMG_1698068896944.jpg',
        'src/Projects/Non Academics Projects/Star Seekers/FB_IMG_1698069024908.jpg',
        'src/Projects/Non Academics Projects/Star Seekers/FB_IMG_1698069095526.jpg',
        'src/Projects/Non Academics Projects/Star Seekers/FB_IMG_1709050190237.jpg',
        'src/Projects/Non Academics Projects/Star Seekers/FB_IMG_1709050214703.jpg',
    ],
};

function openImageViewer(element, imageSetName) {
    const img = element.querySelector('img');
    const imageSrc = img.src;
    currentImageSet = imageSets[imageSetName] || [];
    currentImageIndex = currentImageSet.findIndex(src => decodeURIComponent(imageSrc).endsWith(src));
    
    if (currentImageIndex === -1) {
        currentImageIndex = 0;
    }
    
    const viewer = document.getElementById('imageViewer');
    const viewerImg = document.getElementById('viewerImage');
    const counter = document.getElementById('imageCounter');
    
    viewerImg.src = currentImageSet[currentImageIndex];
    counter.textContent = `${currentImageIndex + 1} / ${currentImageSet.length}`;
    viewerOpener = document.activeElement;
    if (!viewer.classList.contains('show')) history.pushState({ layer: 'viewer' }, '');
    viewer.classList.add('show');
    viewer.querySelector('.image-viewer-close').focus({ preventScroll: true });
}

function closeImageViewer() {
    const viewer = document.getElementById('imageViewer');
    if (!viewer.classList.contains('show')) return;
    if (closeByGoingBack('viewer')) return;
    viewer.classList.remove('show');
    if (viewerOpener) viewerOpener.focus({ preventScroll: true });
}

function nextImage() {
    if (currentImageSet.length > 0) {
        currentImageIndex = (currentImageIndex + 1) % currentImageSet.length;
        updateImageViewer();
    }
}

function previousImage() {
    if (currentImageSet.length > 0) {
        currentImageIndex = (currentImageIndex - 1 + currentImageSet.length) % currentImageSet.length;
        updateImageViewer();
    }
}

function updateImageViewer() {
    const viewerImg = document.getElementById('viewerImage');
    const counter = document.getElementById('imageCounter');
    
    if (currentImageSet.length > 0) {
        viewerImg.src = currentImageSet[currentImageIndex];
        counter.textContent = `${currentImageIndex + 1} / ${currentImageSet.length}`;
    }
}

// Close image viewer with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        // Esc closes only the viewer, leaving the project pop-up open behind it
        if (document.querySelector('.image-viewer-overlay.show')) e.stopImmediatePropagation();
        closeImageViewer();
    } else if (e.key === 'ArrowLeft') {
        previousImage();
    } else if (e.key === 'ArrowRight') {
        nextImage();
    }
});

// Close image viewer when clicking outside
document.addEventListener('DOMContentLoaded', () => {
    const imageViewer = document.getElementById('imageViewer');
    if (imageViewer) {
        imageViewer.addEventListener('click', (e) => {
            if (e.target.id === 'imageViewer') {
                closeImageViewer();
            }
        });
    }
});

// --- Project Pagination ---
(function() {
    const projectsPerPage = 4;
    const projectGrid = document.querySelector('.projects-grid');
    const paginationContainer = document.querySelector('.project-pagination');
    if (!projectGrid || !paginationContainer) return;

    // Category-specific pagination state
    const paginationState = {
        academic: { currentPage: 0, totalPages: 0 },
        'non-academic': { currentPage: 0, totalPages: 0 },
        clients: { currentPage: 0, totalPages: 0 }
    };

    // Get current active filter
    function getCurrentFilter() {
        const activeFilter = document.querySelector('.filter-btn.active');
        return activeFilter ? activeFilter.getAttribute('data-filter') : 'academic';
    }

    // Get cards for current category
    function getCurrentCategoryCards() {
        const currentFilter = getCurrentFilter();
        return Array.from(document.querySelectorAll(`.project-card[data-category="${currentFilter}"]`));
    }

    function renderPaginationDots() {
        const currentFilter = getCurrentFilter();
        const state = paginationState[currentFilter];
        
        // Remove all dots
        Array.from(paginationContainer.querySelectorAll('.pagination-dot')).forEach(dot => dot.remove());
        
        // Create dots for current category
        for (let i = 0; i < state.totalPages; i++) {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.setAttribute('aria-label', 'Page ' + (i + 1));
            dot.className = 'pagination-dot' + (i === state.currentPage ? ' active' : '');
            dot.addEventListener('click', () => {
                state.currentPage = i;
                showCurrentPage();
            });
            // Insert after left arrow, before right arrow
            paginationContainer.insertBefore(dot, paginationContainer.querySelector('.pagination-arrow.right'));
        }
    }

    function showCurrentPage() {
        const currentFilter = getCurrentFilter();
        const state = paginationState[currentFilter];
        const categoryCards = getCurrentCategoryCards();

        // Where the arrows are on the screen now, to keep them there after the swap
        const before = paginationContainer.getBoundingClientRect().top;

        // Hide all cards and section headers first
        document.querySelectorAll('.project-card').forEach(card => {
            card.style.display = 'none';
            card.classList.remove('show');
        });

        document.querySelectorAll('.project-section-header').forEach(header => {
            header.style.display = 'none';
        });

        document.querySelectorAll('.projects-grid').forEach(grid => {
            grid.style.display = 'none';
        });

        // Show grid for current category
        const categoryGrid = document.querySelector(`.projects-grid[data-category="${currentFilter}"]`) ||
                             document.querySelector(`.${currentFilter}-grid`);

        if (categoryGrid) {
            categoryGrid.style.display = 'flex';
        }

        // Show only cards for current category and page
        categoryCards.forEach((card, idx) => {
            if (idx >= state.currentPage * projectsPerPage && idx < (state.currentPage + 1) * projectsPerPage) {
                card.style.display = 'flex';
                card.style.setProperty('--delay', ((idx - state.currentPage * projectsPerPage) * 0.12) + 's');
                void card.offsetWidth; // restart the animation
                card.classList.add('show');
            }
        });

        // Show message if no projects in category
        const activeGrid = categoryGrid || document.querySelector('.projects-grid');
        let noProjectsMessage = activeGrid ? activeGrid.querySelector('.no-projects-message') : null;

        if (categoryCards.length === 0) {
            if (activeGrid) {
                if (!noProjectsMessage) {
                    noProjectsMessage = document.createElement('div');
                    noProjectsMessage.className = 'no-projects-message';
                    noProjectsMessage.innerHTML = `
                        <div style="text-align: center; padding: 2rem; color: var(--muted);">
                            <h3>No projects available in this category</h3>
                            <p>Check back later for new projects!</p>
                        </div>
                    `;
                    activeGrid.appendChild(noProjectsMessage);
                }
                noProjectsMessage.style.display = 'block';
            }
        } else {
            if (noProjectsMessage) {
                noProjectsMessage.style.display = 'none';
            }
        }

        fitCardText();
        renderPaginationDots();
        updateArrowStates();

        // A page with fewer cards is shorter: move the screen with it, so the arrows do not jump
        if (before > 0 && before < window.innerHeight) {
            window.scrollBy({ top: paginationContainer.getBoundingClientRect().top - before, behavior: 'instant' });
        }
    }

    function updateArrowStates() {
        const currentFilter = getCurrentFilter();
        const state = paginationState[currentFilter];
        
        const leftArrow = paginationContainer.querySelector('.pagination-arrow.left');
        const rightArrow = paginationContainer.querySelector('.pagination-arrow.right');
        
        if (leftArrow) leftArrow.disabled = state.currentPage === 0;
        if (rightArrow) rightArrow.disabled = state.currentPage === state.totalPages - 1;
    }

    function updatePaginationForCategory(category) {
        const categoryCards = Array.from(document.querySelectorAll(`.project-card[data-category="${category}"]`));
        paginationState[category].totalPages = Math.ceil(categoryCards.length / projectsPerPage);
        paginationState[category].currentPage = 0; // Reset to first page when switching categories
        
        // Hide pagination if no projects in category
        const paginationContainer = document.querySelector('.project-pagination');
        if (categoryCards.length === 0) {
            paginationContainer.style.display = 'none';
        } else {
            paginationContainer.style.display = 'flex';
        }
    }

    // Arrow event listeners
    const leftArrow = paginationContainer.querySelector('.pagination-arrow.left');
    const rightArrow = paginationContainer.querySelector('.pagination-arrow.right');
    
    if (leftArrow) {
        leftArrow.addEventListener('click', () => {
            const currentFilter = getCurrentFilter();
            const state = paginationState[currentFilter];
            if (state.currentPage > 0) {
                state.currentPage--;
                showCurrentPage();
            }
        });
    }
    
    if (rightArrow) {
        rightArrow.addEventListener('click', () => {
            const currentFilter = getCurrentFilter();
            const state = paginationState[currentFilter];
            if (state.currentPage < state.totalPages - 1) {
                state.currentPage++;
                showCurrentPage();
            }
        });
    }

    // Finger swipe: left/right on the cards moves between pages, same as the arrows
    let touchStartX = 0;
    let touchStartY = 0;
    document.querySelectorAll('.projects-grid').forEach(grid => {
        grid.addEventListener('touchstart', e => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        grid.addEventListener('touchend', e => {
            const dx = e.changedTouches[0].clientX - touchStartX;
            const dy = e.changedTouches[0].clientY - touchStartY;
            // Ignore short or mostly vertical moves so normal page scrolling still works
            if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
            const arrow = dx < 0 ? rightArrow : leftArrow;
            if (arrow && !arrow.disabled) arrow.click();
        }, { passive: true });
    });

    // Initialize pagination for all categories
    function initializePagination() {
        updatePaginationForCategory('academic');
        updatePaginationForCategory('non-academic');
        updatePaginationForCategory('clients');
        showCurrentPage();
    }

    // Listen for filter changes
    document.addEventListener('DOMContentLoaded', () => {
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                // Update active filter
                filterButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                
                // Reset pagination for new category
                const category = button.getAttribute('data-filter');
                updatePaginationForCategory(category);
                showCurrentPage();
            });
        });
        
        // Initialize pagination
        initializePagination();
    });


    // Initial render
    initializePagination();
})();
// Close a project modal by clicking the dark background or pressing Esc
document.addEventListener('click', (e) => {
    if (e.target.classList && e.target.classList.contains('modal-overlay')) {
        closeProjectModal(e.target.id);
    }
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.show').forEach(m => closeProjectModal(m.id));
    }
});

// Loading screen: hide as soon as the top of the page is ready (font and hero photo),
// without waiting for everything further down, then start the hero intro
(function() {
    const loader = document.getElementById('page-loader');
    let done = false;

    function hideLoader() {
        if (done) return;
        done = true;
        if (loader) {
            loader.classList.add('hidden');
            setTimeout(() => loader.remove(), 600);
        }
        document.body.classList.remove('loading');
        window.dispatchEvent(new Event('siteLoaded'));
    }

    const photo = document.querySelector('.hero-photo');
    Promise.all([photo && photo.decode(), document.fonts && document.fonts.ready])
        .catch(() => {})
        .then(hideLoader);
    setTimeout(hideLoader, 2500); // fallback so it can never get stuck
})();

// Fit each visible card's description to the free space; "..." appears only when text is cut
function fitCardText() {
    document.querySelectorAll('.project-card').forEach(card => {
        if (card.style.display === 'none') return;
        const p = card.querySelector('.project-content p');
        if (!p) return;
        // one card per row (phones): the stylesheet sets the length, no height to fill
        if (window.matchMedia('(max-width: 768px)').matches) {
            p.style.cssText = '';
            return;
        }
        p.style.flex = '1 1 0';
        p.style.height = 'auto';
        const lineHeight = parseFloat(getComputedStyle(p).lineHeight);
        if (!lineHeight || !p.clientHeight) return;
        const lines = Math.max(1, Math.floor(p.clientHeight / lineHeight));
        p.style.webkitLineClamp = lines;
        p.style.lineClamp = lines;
        p.style.flex = 'none';
        p.style.height = (lines * lineHeight) + 'px';
    });
}
window.addEventListener('load', fitCardText);
window.addEventListener('resize', fitCardText);

// Many computers have no mail app set up, so mailto: does nothing there.
// With a mouse or trackpad, open a new Gmail message instead; phones keep mailto:.
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
        const address = link.getAttribute('href').slice('mailto:'.length);
        link.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(address);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
    });
}
