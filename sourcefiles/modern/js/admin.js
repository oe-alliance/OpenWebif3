// Vanilla / Bootstrap 5 rewrite of the old jQuery-based admin.js (sidebar, navbar,
// form-control and dropdown chrome of the admin template). See REFACTOR.md.
import Waves from 'node-waves';
import TomSelect from 'tom-select';
import { Dropdown } from 'bootstrap';

function slideUp(el, duration = 300) {
  if (!el) return;
  el.style.overflow = 'hidden';
  const height = el.offsetHeight;
  el.animate([{ height: height + 'px' }, { height: '0px' }], { duration }).onfinish = () => {
    el.style.display = 'none';
    el.style.removeProperty('height');
    el.style.removeProperty('overflow');
  };
}

function slideDown(el, duration = 300) {
  if (!el) return;
  el.style.removeProperty('display');
  let display = getComputedStyle(el).display;
  if (display === 'none') display = 'block';
  el.style.display = display;
  const height = el.offsetHeight;
  el.style.overflow = 'hidden';
  el.style.height = '0px';
  el.animate([{ height: '0px' }, { height: height + 'px' }], { duration }).onfinish = () => {
    el.style.removeProperty('height');
    el.style.removeProperty('overflow');
  };
}

function slideToggle(el, duration = 300) {
  if (!el) return;
  return (getComputedStyle(el).display === 'none') ? slideDown(el, duration) : slideUp(el, duration);
}

function fadeOut(el, duration = 300) {
  if (!el) return;
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration }).onfinish = () => { el.style.display = 'none'; };
}

function fadeIn(el, duration = 300) {
  if (!el) return;
  el.style.removeProperty('display');
  let display = getComputedStyle(el).display;
  if (display === 'none') display = 'block';
  el.style.display = display;
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration });
}

const AdminBSB = {};

AdminBSB.options = {
  leftSideBar: {
    breakpointWidth: 1170,
  },
  dropdownMenu: {
    effectIn: 'fadeIn',
    effectOut: 'fadeOut',
  },
};

/* Left Sidebar =========================================================== */
AdminBSB.leftSideBar = {
  activate() {
    const body = document.body;
    const overlay = document.querySelector('.overlay');

    window.addEventListener('click', (e) => {
      let target = e.target;
      if (target.nodeName.toLowerCase() === 'i') target = target.parentElement;

      if (!target.classList.contains('bars') && this.isOpen() && !target.closest('#leftsidebar')) {
        if (!target.classList.contains('js-right-sidebar')) fadeOut(overlay);
        body.classList.remove('overlay-open');
      }
    });

    document.querySelectorAll('.menu-toggle.toggled').forEach((el) => {
      slideToggle(el.nextElementSibling, 0);
    });

    document.querySelectorAll('.menu .list li.active').forEach((li) => {
      const activeAnchor = li.querySelector('a');
      if (!activeAnchor) return;
      activeAnchor.classList.add('toggled');
      if (activeAnchor.nextElementSibling) activeAnchor.nextElementSibling.style.display = 'block';
    });

    document.querySelectorAll('.menu-toggle').forEach((toggle) => {
      toggle.addEventListener('click', (e) => {
        const content = toggle.nextElementSibling;

        if (toggle.closest('ul')?.classList.contains('list')) {
          const not = e.target.classList.contains('menu-toggle') ? e.target : e.target.closest('.menu-toggle');

          document.querySelectorAll('.menu-toggle.toggled').forEach((other) => {
            if (other === not) return;
            const otherContent = other.nextElementSibling;
            if (otherContent && getComputedStyle(otherContent).display !== 'none') {
              other.classList.toggle('toggled');
              slideUp(otherContent);
            }
          });
        }

        toggle.classList.toggle('toggled');
        slideToggle(content, 320);
      });
    });

    this.checkStatuForResize(true);
    window.addEventListener('resize', () => this.checkStatuForResize(false));

    Waves.attach('.menu .list a', ['waves-block']);
    Waves.init();
  },

  checkStatuForResize(firstTime) {
    const body = document.body;
    const openCloseBar = document.getElementById('leftsidebarin');
    const width = body.clientWidth;

    if (firstTime) {
      const animated = document.querySelectorAll('.content, .sidebar');
      animated.forEach((el) => el.classList.add('no-animate'));
      setTimeout(() => animated.forEach((el) => el.classList.remove('no-animate')), 1000);
    }

    if (width < AdminBSB.options.leftSideBar.breakpointWidth) {
      body.classList.add('ls-closed');
      if (openCloseBar) fadeIn(openCloseBar);
    } else {
      body.classList.remove('ls-closed');
      if (openCloseBar) fadeOut(openCloseBar);
    }
  },

  isOpen() {
    return document.body.classList.contains('overlay-open');
  },
};

/* Right Sidebar ============================================================ */
AdminBSB.rightSideBar = {
  activate() {
    const sidebar = document.getElementById('rightsidebar');
    const overlay = document.querySelector('.overlay');

    window.addEventListener('click', (e) => {
      let target = e.target;
      if (target.nodeName.toLowerCase() === 'i') target = target.parentElement;

      if (!target.classList.contains('js-right-sidebar') && this.isOpen() && !target.closest('#rightsidebar')) {
        if (!target.classList.contains('bars')) fadeOut(overlay);
        sidebar?.classList.remove('open');
      }
    });

    document.querySelectorAll('.js-right-sidebar').forEach((el) => {
      el.addEventListener('click', () => {
        sidebar?.classList.toggle('open');
        if (this.isOpen()) fadeIn(overlay); else fadeOut(overlay);
      });
    });
  },

  // NB: matches the original's slightly inconsistent selector (.right-sidebar, not #rightsidebar)
  isOpen() {
    return document.querySelector('.right-sidebar')?.classList.contains('open') ?? false;
  },
};

/* Navbar ==================================================================== */
AdminBSB.navbar = {
  activate() {
    const body = document.body;
    const overlay = document.querySelector('.overlay');

    document.querySelectorAll('.bars').forEach((el) => {
      el.addEventListener('click', () => {
        body.classList.toggle('overlay-open');
        if (body.classList.contains('overlay-open')) fadeIn(overlay); else fadeOut(overlay);
      });
    });

    document.querySelectorAll('.leftnav [data-close="true"]').forEach((el) => {
      el.addEventListener('click', () => {
        const leftsidebarin = document.getElementById('leftsidebarin');
        const isVisible = leftsidebarin && getComputedStyle(leftsidebarin).display !== 'none';
        if (isVisible) {
          body.classList.toggle('overlay-open');
          fadeOut(overlay);
        }
      });
    });
  },
};

/* Inputs (form-control, incl. textareas) ==================================== */
AdminBSB.input = {
  activate() {
    document.querySelectorAll('.form-control').forEach((input) => {
      input.addEventListener('focus', () => {
        input.parentElement?.classList.add('focused');
      });

      input.addEventListener('focusout', () => {
        const formGroup = input.closest('.form-group');
        const formLine = input.closest('.form-line');
        if (formGroup?.classList.contains('form-float')) {
          if (input.value === '') formLine?.classList.remove('focused');
        } else {
          formLine?.classList.remove('focused');
        }
      });
    });

    document.body.addEventListener('click', (e) => {
      const label = e.target.closest('.form-float .form-line .form-label');
      if (label) label.parentElement?.querySelector('input')?.focus();
    });
  },
};

/* Select ====================================================================
 * Old code used bootstrap-select here for every plain <select> and (via owif.js)
 * choices.js for the specifically tagged multi-selects. Both are now tom-select -
 * skip anything owif.js's preparedSelects() already owns (data-choices-select). */
AdminBSB.select = {
  activate() {
    // called on every page load AND every ajax fragment load - only touch selects that
    // aren't already tom-select instances (re-scanning the whole page each time otherwise
    // throws "Tom Select already initialized on this element")
    document.querySelectorAll('select:not(.ms, .no-default-select, [data-choices-select])').forEach((el) => {
      // dropdown_input moves tom-select's search input into the open dropdown instead of the
      // control itself, so the closed control shows plain placeholder/selected text (not an
      // editable field) - matching the old bootstrap-select/chosen look for these single-value
      // selects. (controlInput: null alone also hides the input, but breaks placeholder
      // rendering entirely - verified live before picking this plugin instead.)
      if (el.tomselect) return;
      if (el.selectedIndex === -1 && !el.multiple) el.selectedIndex = 0; // A script has set an unknown value.
      new TomSelect(el, { plugins: ['dropdown_input'], allowEmptyOption: true, maxOptions: null });
    });
  },
};

/* Dropdown menu (animate.css in/out effects) ================================ */
AdminBSB.dropdownMenu = {
  activate() {
    document.querySelectorAll('.dropdown, .dropup, .btn-group').forEach((el) => {
      el.addEventListener('show.bs.dropdown', () => {
        const d = this.dropdownEffect(el);
        this.dropdownEffectStart(d, d.effectIn);
      });

      el.addEventListener('shown.bs.dropdown', () => {
        const d = this.dropdownEffect(el);
        if (d.effectIn && d.effectOut) this.dropdownEffectEnd(d, () => {});
      });

      el.addEventListener('hide.bs.dropdown', (e) => {
        const d = this.dropdownEffect(el);
        if (d.effectOut && !el.dataset.forceHide) {
          e.preventDefault();
          this.dropdownEffectStart(d, d.effectOut);
          this.dropdownEffectEnd(d, () => {
            const toggleEl = el.querySelector('[data-bs-toggle="dropdown"]');
            el.dataset.forceHide = '1';
            Dropdown.getOrCreateInstance(toggleEl)?.hide();
            delete el.dataset.forceHide;
          });
        }
      });
    });

    Waves.attach('.dropdown-menu li a', ['waves-block']);
    Waves.init();
  },

  dropdownEffect(target) {
    let { effectIn, effectOut } = AdminBSB.options.dropdownMenu;
    const dropdownMenu = target.querySelector('.dropdown-menu');

    if (target.dataset.effectIn !== undefined) effectIn = target.dataset.effectIn;
    if (target.dataset.effectOut !== undefined) effectOut = target.dataset.effectOut;

    return { target, dropdown: target, dropdownMenu, effectIn, effectOut };
  },

  dropdownEffectStart(data, effectToStart) {
    if (!effectToStart) return;
    data.dropdown.classList.add('dropdown-animating');
    data.dropdownMenu?.classList.add('animated', 'dropdown-animated', effectToStart);
  },

  dropdownEffectEnd(data, callback) {
    const handleAnimationEnd = () => {
      data.dropdown.classList.remove('dropdown-animating');
      data.dropdownMenu?.classList.remove('animated', 'dropdown-animated', data.effectIn, data.effectOut);
      if (typeof callback === 'function') callback();
    };
    data.dropdown.addEventListener('animationend', handleAnimationEnd, { once: true });
  },
};

window.AdminBSB = AdminBSB;

document.addEventListener('DOMContentLoaded', () => {
  AdminBSB.leftSideBar.activate();
  AdminBSB.rightSideBar.activate();
  AdminBSB.navbar.activate();
  AdminBSB.dropdownMenu.activate();
  AdminBSB.input.activate();
  AdminBSB.select.activate();
  setTimeout(() => fadeOut(document.querySelector('.page-loader-wrapper')), 50);
});
