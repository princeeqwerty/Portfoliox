(function () {
  'use strict';

  var root = document.documentElement;
  var EMAIL = 'princerobilla.codex@gmail.com';

  function $(selector, context) {
    return (context || document).querySelector(selector);
  }

  function $$(selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  }

  var liveStatus = $('#live-status');

  function announce(message) {
    if (!liveStatus) return;
    liveStatus.textContent = '';
    window.setTimeout(function () {
      liveStatus.textContent = message;
    }, 30);
  }

  /* ---------- Dialogs ---------- */

  var dialogsSupported =
    typeof HTMLDialogElement !== 'undefined' &&
    typeof HTMLDialogElement.prototype.showModal === 'function';

  function anyDialogOpen() {
    return $$('dialog[open]').length > 0;
  }

  function syncScrollLock() {
    if (anyDialogOpen()) root.classList.add('modal-open');
    else root.classList.remove('modal-open');
  }

  function openDialog(dialog, opener) {
    if (!dialog) return;
    dialog._opener = opener || document.activeElement;
    if (dialogsSupported) {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    syncScrollLock();
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (dialogsSupported && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    syncScrollLock();
  }

  function isOutside(dialog, event) {
    var rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }

  $$('dialog').forEach(function (dialog) {
    dialog.addEventListener('close', function () {
      syncScrollLock();
      var opener = dialog._opener;
      dialog._opener = null;
      if (opener && document.contains(opener) && typeof opener.focus === 'function' && !anyDialogOpen()) {
        opener.focus({ preventScroll: true });
      }
    });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog && isOutside(dialog, event)) closeDialog(dialog);
    });
  });

  $$('[data-close]').forEach(function (button) {
    button.addEventListener('click', function () {
      var dialog = button.closest('dialog');
      if (dialog) closeDialog(dialog);
    });
  });

  /* ---------- Case study dialogs ---------- */

  var caseDialogs = {
    screener: $('#case-screener'),
    rice: $('#case-rice'),
    attendance: $('#case-attendance'),
    tictactoe: $('#case-tictactoe'),
  };

  function openCase(key, opener) {
    if (caseDialogs[key]) openDialog(caseDialogs[key], opener);
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var caseLink = target.closest('a[data-case]');
    if (caseLink) {
      event.preventDefault();
      openCase(caseLink.getAttribute('data-case'), caseLink);
      return;
    }

    var card = target.closest('.project[data-case]');
    if (card && !target.closest('a, button')) {
      var selection = window.getSelection ? String(window.getSelection()) : '';
      if (selection.trim()) return;
      openCase(card.getAttribute('data-case'), card.querySelector('a[data-case]'));
    }
  });

  /* ---------- Résumé dialog ---------- */

  var cvDialog = $('#cv-dialog');

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var trigger = target.closest('[data-cv]');
    if (trigger && cvDialog && dialogsSupported) {
      event.preventDefault();
      var opener = trigger;
      if (drawer && drawer.open) {
        opener = drawerOpenButton || trigger;
        closeDialog(drawer);
      }
      openDialog(cvDialog, opener);
    }
  });

  /* ---------- Mobile drawer ---------- */

  var drawer = $('#nav-drawer');
  var drawerOpenButton = $('[data-drawer-open]');

  if (drawerOpenButton && drawer) {
    drawerOpenButton.addEventListener('click', function () {
      openDialog(drawer, drawerOpenButton);
      drawerOpenButton.setAttribute('aria-expanded', 'true');
    });
    drawer.addEventListener('close', function () {
      drawerOpenButton.setAttribute('aria-expanded', 'false');
    });
  }

  if (drawer) {
    $$('.drawer-nav a', drawer).forEach(function (link) {
      link.addEventListener('click', function () {
        closeDialog(drawer);
      });
    });
  }

  /* ---------- Theme ---------- */

  var themeMeta = $('meta[name="theme-color"]');

  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    var dark = theme === 'dark';
    if (dark) root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    if (themeMeta) themeMeta.setAttribute('content', dark ? '#17130F' : '#F5EFE4');
    var label = dark ? 'Switch to light theme' : 'Switch to dark theme';
    $$('[data-theme-toggle]').forEach(function (button) {
      button.setAttribute('aria-label', label);
      var text = button.querySelector('[data-theme-label]');
      if (text) text.textContent = label;
    });
  }

  function toggleTheme() {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem('portfolio-theme', next);
    } catch (error) {
      /* Storage may be blocked. The toggle still works for this visit. */
    }
  }

  applyTheme(currentTheme());

  $$('[data-theme-toggle]').forEach(function (button) {
    button.addEventListener('click', toggleTheme);
  });

  /* ---------- Scroll spy ---------- */

  var navLinks = $$('a[data-nav]');
  var spySections = ['work', 'about', 'contact']
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);
  var spyTicking = false;

  function updateSpy() {
    spyTicking = false;
    var active = null;
    if (spySections.length) {
      var marker = window.scrollY + Math.min(220, Math.max(110, window.innerHeight * 0.3));
      spySections.forEach(function (section) {
        if (section.offsetTop <= marker) active = section.id;
      });
      var atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) active = spySections[spySections.length - 1].id;
    }
    navLinks.forEach(function (link) {
      if (active && link.getAttribute('data-nav') === active) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function requestSpy() {
    if (spyTicking) return;
    spyTicking = true;
    window.requestAnimationFrame(updateSpy);
  }

  window.addEventListener('scroll', requestSpy, { passive: true });
  window.addEventListener('resize', requestSpy);
  updateSpy();

  /* ---------- Project filters ---------- */

  var filterButtons = $$('[data-filter]');
  var projectCards = $$('.project[data-categories]');
  var filterStatus = $('#filter-status');

  function applyFilter(filter) {
    var visible = 0;
    projectCards.forEach(function (card) {
      var categories = (card.getAttribute('data-categories') || '').split(/\s+/);
      var show = filter === 'all' || categories.indexOf(filter) !== -1;
      card.hidden = !show;
      if (show) visible += 1;
    });
    filterButtons.forEach(function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-filter') === filter ? 'true' : 'false');
    });
    if (filterStatus) {
      filterStatus.textContent =
        filter === 'all'
          ? 'Showing all ' + projectCards.length + ' projects'
          : 'Showing ' + visible + ' of ' + projectCards.length + ' projects';
    }
  }

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      applyFilter(button.getAttribute('data-filter'));
    });
  });

  /* ---------- Copy email ---------- */

  var copyTimers = new Map();

  function legacyCopy(text) {
    try {
      var field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.top = '-1000px';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(field);
      return ok;
    } catch (error) {
      return false;
    }
  }

  function copyText(text, trigger, labelSelector, okMessage, failMessage) {
    function finish(ok) {
      if (ok) {
        announce(okMessage);
        if (trigger) {
          var label = trigger.querySelector(labelSelector);
          if (label) {
            if (!label.hasAttribute('data-original')) {
              label.setAttribute('data-original', label.textContent);
            }
            label.textContent = 'Copied!';
            window.clearTimeout(copyTimers.get(trigger));
            copyTimers.set(
              trigger,
              window.setTimeout(function () {
                label.textContent = label.getAttribute('data-original');
              }, 2200)
            );
          }
        }
      } else {
        announce(failMessage);
        var emailLink = $('#email-link');
        if (emailLink) emailLink.focus();
      }
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          finish(true);
        },
        function () {
          finish(legacyCopy(text));
        }
      );
    } else {
      finish(legacyCopy(text));
    }
  }

  function copyEmail(trigger) {
    copyText(
      EMAIL,
      trigger,
      '[data-copy-label]',
      'Email address copied.',
      'Could not copy. The email address is ' + EMAIL + '.'
    );
  }

  function portfolioUrl() {
    var canonical = $('link[rel="canonical"]');
    if (canonical && canonical.href) return canonical.href;
    return window.location.origin + window.location.pathname;
  }

  function ojtDetailsText() {
    return [
      'Prince Rode D. Robilla',
      'BS Information Systems, Mindanao State University - Main Campus',
      '',
      'OJT placement details',
      'Availability: Starting January 2027',
      'Required hours: 486 hours, Monday to Friday, 8 hours a day, on-site',
      'Target roles: Data analysis, IT support, web systems, and AI-assisted tooling',
      'Documents ready: Official OJT Application Form, School Endorsement Letter, and Résumé/CV, ready to send on request',
      '',
      'Email: ' + EMAIL,
      'GitHub: https://github.com/princeeqwerty',
      'LinkedIn: https://www.linkedin.com/in/prince-rode-robilla-549917345/',
      'Portfolio: ' + portfolioUrl(),
    ].join('\n');
  }

  function copyOjtDetails(trigger) {
    copyText(
      ojtDetailsText(),
      trigger,
      '[data-copy-ojt-label]',
      'OJT placement details copied.',
      'Could not copy the OJT details. The email address is ' + EMAIL + '.'
    );
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var button = target.closest('[data-copy]');
    if (button) {
      event.preventDefault();
      copyEmail(button);
    }

    var ojtButton = target.closest('[data-copy-ojt]');
    if (ojtButton) {
      event.preventDefault();
      copyOjtDetails(ojtButton);
    }
  });

  /* ---------- Command palette ---------- */

  var palette = $('#palette');
  var paletteInput = $('#palette-input');
  var paletteList = $('#palette-list');
  var paletteEmpty = $('#palette-empty');
  var paletteTrigger = $('[data-palette-open]');
  var copyFeedbackTarget = $('.contact-buttons [data-copy]') || $('[data-copy]');
  var copyOjtFeedbackTarget = $('.ojt-card [data-copy-ojt]') || $('[data-copy-ojt]');

  function goToSection(id) {
    var section = document.getElementById(id);
    if (!section) return;
    var heading = section.querySelector('h2');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }

  var actions = {
    goWork: function () {
      goToSection('work');
    },
    goAbout: function () {
      goToSection('about');
    },
    goContact: function () {
      goToSection('contact');
    },
    screener: function () {
      openCase('screener', paletteTrigger);
    },
    rice: function () {
      openCase('rice', paletteTrigger);
    },
    attendance: function () {
      openCase('attendance', paletteTrigger);
    },
    tictactoe: function () {
      openCase('tictactoe', paletteTrigger);
    },
    copy: function () {
      copyEmail(copyFeedbackTarget);
    },
    copyOjt: function () {
      copyOjtDetails(copyOjtFeedbackTarget);
    },
    cv: function () {
      openDialog(cvDialog, paletteTrigger);
    },
    github: function () {
      window.open('https://github.com/princeeqwerty', '_blank', 'noopener,noreferrer');
    },
    linkedin: function () {
      window.open('https://www.linkedin.com/in/prince-rode-robilla-549917345/', '_blank', 'noopener,noreferrer');
    },
    theme: function () {
      toggleTheme();
    },
  };

  var commands = [
    { group: 'Jump to', label: 'Selected work', tag: 'Section', keywords: 'work projects portfolio case studies', run: actions.goWork },
    { group: 'Jump to', label: 'About', tag: 'Section', keywords: 'about bio skills education experience', run: actions.goAbout },
    { group: 'Jump to', label: 'Contact', tag: 'Section', keywords: 'contact email hire ojt', run: actions.goContact },
    { group: 'Projects', label: 'Psychological Distress Screener', tag: 'Case study', keywords: 'screener thesis phq-9 gad-7 counselling cloudflare d1', run: actions.screener },
    { group: 'Projects', label: 'Rice Price Movement Prediction', tag: 'Case study', keywords: 'rice data analysis python machine learning xgboost isy122', run: actions.rice },
    { group: 'Projects', label: 'Q-attendance', tag: 'Case study', keywords: 'attendance quasar vue firebase ccc181 team', run: actions.attendance },
    { group: 'Projects', label: 'Tic Tac Toe', tag: 'Case study', keywords: 'tic tac toe game javascript html css', run: actions.tictactoe },
    { group: 'Actions', label: 'Copy email', tag: 'Action', keywords: 'copy email address clipboard mail', run: actions.copy },
    { group: 'Actions', label: 'Copy OJT details', tag: 'Action', keywords: 'copy ojt internship placement availability hours requirements summary', run: actions.copyOjt },
    { group: 'Actions', label: 'View résumé', tag: 'Action', keywords: 'resume cv pdf download', run: actions.cv },
    { group: 'Actions', label: 'Open GitHub', tag: 'Link', keywords: 'github code repositories profile', run: actions.github },
    { group: 'Actions', label: 'Open LinkedIn', tag: 'Link', keywords: 'linkedin profile network connect', run: actions.linkedin },
    { group: 'Actions', label: 'Toggle light or dark theme', tag: 'Action', keywords: 'theme dark light mode color', run: actions.theme },
  ];

  var visibleCommands = [];
  var activeIndex = -1;

  function setActive(index, scroll) {
    if (index < 0 || index >= visibleCommands.length) return;
    if (activeIndex >= 0 && visibleCommands[activeIndex]) {
      visibleCommands[activeIndex].element.setAttribute('aria-selected', 'false');
    }
    activeIndex = index;
    var current = visibleCommands[index];
    current.element.setAttribute('aria-selected', 'true');
    paletteInput.setAttribute('aria-activedescendant', current.element.id);
    if (scroll !== false && current.element.scrollIntoView) {
      current.element.scrollIntoView({ block: 'nearest' });
    }
  }

  function runCommand(command) {
    if (!command) return;
    closeDialog(palette);
    window.setTimeout(function () {
      command.run();
    }, 0);
  }

  function renderPalette(query) {
    var q = (query || '').trim().toLowerCase();
    visibleCommands = commands.filter(function (command) {
      if (!q) return true;
      var haystack = (command.label + ' ' + command.keywords + ' ' + command.group + ' ' + command.tag).toLowerCase();
      return haystack.indexOf(q) !== -1;
    });

    paletteList.textContent = '';
    activeIndex = -1;
    var lastGroup = null;

    visibleCommands.forEach(function (command, index) {
      if (command.group !== lastGroup) {
        var category = document.createElement('li');
        category.className = 'palette-cat';
        category.setAttribute('role', 'presentation');
        category.setAttribute('aria-hidden', 'true');
        category.textContent = command.group;
        paletteList.appendChild(category);
        lastGroup = command.group;
      }

      var item = document.createElement('li');
      item.className = 'palette-option';
      item.id = 'palette-option-' + index;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', 'false');

      var label = document.createElement('span');
      label.textContent = command.label;
      var tag = document.createElement('span');
      tag.className = 'palette-option-tag';
      tag.textContent = command.tag;
      item.appendChild(label);
      item.appendChild(tag);

      item.addEventListener('mousemove', function () {
        if (activeIndex !== index) setActive(index, false);
      });
      item.addEventListener('click', function () {
        runCommand(command);
      });

      command.element = item;
      paletteList.appendChild(item);
    });

    paletteEmpty.hidden = visibleCommands.length !== 0;
    if (visibleCommands.length) setActive(0, true);
    else paletteInput.setAttribute('aria-activedescendant', '');
  }

  function openPalette() {
    if (!palette || !paletteInput || palette.open) return;
    openDialog(palette, paletteTrigger || document.activeElement);
    paletteInput.value = '';
    renderPalette('');
    paletteInput.focus();
  }

  function isEditable(element) {
    if (!element || !element.tagName) return false;
    var tag = element.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element.isContentEditable;
  }

  if (paletteTrigger) {
    paletteTrigger.addEventListener('click', openPalette);
  }

  if (palette && paletteInput && paletteList) {
    paletteInput.addEventListener('input', function () {
      renderPalette(paletteInput.value);
    });

    paletteInput.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (visibleCommands.length) setActive((activeIndex + 1) % visibleCommands.length);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (visibleCommands.length) setActive((activeIndex - 1 + visibleCommands.length) % visibleCommands.length);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (visibleCommands[activeIndex]) runCommand(visibleCommands[activeIndex]);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        closeDialog(palette);
      }
    });
  }

  document.addEventListener('keydown', function (event) {
    var key = event.key ? event.key.toLowerCase() : '';

    if ((event.metaKey || event.ctrlKey) && !event.altKey && key === 'k') {
      event.preventDefault();
      if (palette && palette.open) {
        closeDialog(palette);
      } else if (!anyDialogOpen()) {
        openPalette();
      }
      return;
    }

    if (key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      if (isEditable(event.target) || anyDialogOpen()) return;
      event.preventDefault();
      openPalette();
      return;
    }

    if (event.key === 'Escape' && !dialogsSupported) {
      $$('dialog[open]').forEach(function (dialog) {
        closeDialog(dialog);
      });
    }
  });

  /* ---------- Live GitHub metadata ---------- */

  var dateFormatter = null;
  try {
    dateFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (error) {
    dateFormatter = null;
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function formatUpdated(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return null;
    try {
      // en-GB gives "Sept" for September; the page style uses three letters.
      if (dateFormatter) return 'Updated ' + dateFormatter.format(date).replace('Sept', 'Sep');
    } catch (error) {
      /* Fall through to the plain date. */
    }
    return 'Updated ' + date.getDate() + ' ' + MONTHS[date.getMonth()] + ' ' + date.getFullYear();
  }

  // GitHub Pages has no worker, so the browser calls the GitHub REST API
  // when the /api/github route is not there. The static HTML values stay in
  // place if both sources fail.
  var GITHUB_SLUGS = {
    rice: 'princeeqwerty/ISY122-PROJECT-DATAANALYSIS',
    attendance: 'MSU-Students/q-attendance',
    tictactoe: 'princeeqwerty/TIC-TAC-TOE-sample',
  };

  function displayLanguage(raw) {
    if (typeof raw !== 'string') return null;
    var cleaned = raw.trim();
    return cleaned || null;
  }

  function applyRepoMeta(data) {
    if (!data || !data.repos) return;
    Object.keys(data.repos).forEach(function (key) {
      var repo = data.repos[key];
      if (!repo) return;
      $$('[data-repo="' + key + '"] [data-repo-field]').forEach(function (field) {
        var name = field.getAttribute('data-repo-field');
        if (name === 'language' && typeof repo.language === 'string' && repo.language) {
          field.textContent = repo.language;
        } else if (name === 'stars' && typeof repo.stars === 'number') {
          field.textContent = repo.stars + (repo.stars === 1 ? ' star' : ' stars');
        } else if (name === 'updated' && repo.pushedAt) {
          var text = formatUpdated(repo.pushedAt);
          if (text) field.textContent = text;
        }
      });
    });
  }

  function fetchGithubApiMeta() {
    var keys = Object.keys(GITHUB_SLUGS);
    return Promise.all(
      keys.map(function (key) {
        return fetch('https://api.github.com/repos/' + GITHUB_SLUGS[key], {
          headers: { Accept: 'application/vnd.github+json' },
        })
          .then(function (response) {
            if (!response.ok) throw new Error('GitHub API unavailable');
            return response.json();
          })
          .then(function (repo) {
            if (!repo) return null;
            return {
              language: displayLanguage(repo.language),
              stars: typeof repo.stargazers_count === 'number' ? repo.stargazers_count : null,
              pushedAt: typeof repo.pushed_at === 'string' ? repo.pushed_at : null,
            };
          })
          .catch(function () {
            return null;
          });
      })
    ).then(function (results) {
      var repos = {};
      keys.forEach(function (key, index) {
        repos[key] = results[index];
      });
      return { repos: repos };
    });
  }

  function loadRepoMeta() {
    if (typeof fetch !== 'function') return;
    fetch('api/github', { headers: { Accept: 'application/json' } })
      .then(function (response) {
        if (!response.ok) throw new Error('GitHub metadata unavailable');
        return response.json();
      })
      .then(applyRepoMeta)
      .catch(function () {
        return fetchGithubApiMeta()
          .then(applyRepoMeta)
          .catch(function () {
            /* Static fallback values in the HTML stay in place. */
          });
      });
  }

  loadRepoMeta();
})();

/* ---------- Pointer effects: ink ring, press waves, spotlight, magnet ---------- */
(function () {
  'use strict';

  if (typeof window.PointerEvent === 'undefined' || typeof window.matchMedia !== 'function') return;

  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function topDialog() {
    var open = document.querySelectorAll('dialog[open]');
    return open.length ? open[open.length - 1] : null;
  }

  var pageLayer = document.createElement('div');
  pageLayer.className = 'ink-layer';
  pageLayer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(pageLayer);

  function localLayer(dialog) {
    if (!dialog._inkLayer) {
      var layer = document.createElement('div');
      layer.className = 'ink-layer ink-layer--local';
      layer.setAttribute('aria-hidden', 'true');
      dialog.appendChild(layer);
      dialog._inkLayer = layer;
    }
    return dialog._inkLayer;
  }

  var pointerX = -200;
  var pointerY = -200;
  var pointerTarget = null;
  var moveRaf = 0;
  var magnetEl = null;

  function clearMagnet() {
    if (magnetEl) {
      magnetEl.style.removeProperty('--mag-x');
      magnetEl.style.removeProperty('--mag-y');
    }
    magnetEl = null;
  }

  function flushMove() {
    moveRaf = 0;
    var target = pointerTarget;
    if (!target || !target.closest) return;
    if (reduceQuery.matches) {
      clearMagnet();
      return;
    }

    var primary = target.closest('.btn-primary');
    if (primary !== magnetEl) {
      clearMagnet();
      magnetEl = primary;
    }
    if (magnetEl && !magnetEl.disabled) {
      var rect = magnetEl.getBoundingClientRect();
      var mx = clamp((pointerX - (rect.left + rect.width / 2)) * 0.2, -4, 4);
      var my = clamp((pointerY - (rect.top + rect.height / 2)) * 0.24, -3, 3);
      magnetEl.style.setProperty('--mag-x', mx.toFixed(2) + 'px');
      magnetEl.style.setProperty('--mag-y', my.toFixed(2) + 'px');
    }

    var spot = null;
    var figure = target.closest('.project-figure');
    if (figure) {
      spot = { el: figure, source: figure };
    } else {
      var plate = target.closest('.plate');
      if (plate) {
        var img = plate.querySelector('img');
        if (img) spot = { el: plate, source: img };
      }
    }
    if (spot) {
      var box = spot.source.getBoundingClientRect();
      spot.el.style.setProperty('--mx', Math.round(pointerX - box.left) + 'px');
      spot.el.style.setProperty('--my', Math.round(pointerY - box.top) + 'px');
    }
  }

  function onPointerMove(event) {
    if (event.pointerType === 'touch') return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    pointerTarget = event.target;
    if (!moveRaf) moveRaf = window.requestAnimationFrame(flushMove);
  }

  /* Ripples */

  function spawnInk(event) {
    var top = topDialog();
    var layer = pageLayer;
    var x = event.clientX;
    var y = event.clientY;

    if (top && event.target !== top) {
      var rect = top.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        layer = localLayer(top);
        x -= rect.left;
        y -= rect.top;
      }
    }

    while (layer.childElementCount >= 6) layer.firstElementChild.remove();

    var ripple = document.createElement('span');
    ripple.className = 'ink-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    layer.appendChild(ripple);
    if (typeof ripple.animate !== 'function') {
      ripple.remove();
      return;
    }

    var offset = 32;
    var start = 'translate3d(' + (x - offset) + 'px,' + (y - offset) + 'px,0) scale(0.2)';
    var end = 'translate3d(' + (x - offset) + 'px,' + (y - offset) + 'px,0) scale(1.9)';
    var anim = ripple.animate(
      [
        { transform: start, opacity: 0.5 },
        { transform: end, opacity: 0 },
      ],
      { duration: 560, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
    );
    anim.onfinish = function () {
      ripple.remove();
    };
    anim.oncancel = function () {
      ripple.remove();
    };
    window.setTimeout(function () {
      if (ripple.parentNode) ripple.remove();
    }, 800);
  }

  function spawnPress(el, event) {
    var rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    var old = el.getElementsByClassName('press-ripple');
    while (old.length) old[0].remove();

    var size = Math.max(rect.width, rect.height) * 2.2;
    var wave = document.createElement('span');
    wave.className = 'press-ripple';
    wave.setAttribute('aria-hidden', 'true');
    wave.style.width = size + 'px';
    wave.style.height = size + 'px';
    wave.style.left = event.clientX - rect.left - size / 2 + 'px';
    wave.style.top = event.clientY - rect.top - size / 2 + 'px';
    el.appendChild(wave);
    wave.addEventListener('animationend', function () {
      wave.remove();
    });
    window.setTimeout(function () {
      if (wave.parentNode) wave.remove();
    }, 800);
  }

  function onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (reduceQuery.matches) return;

    var target = event.target;
    spawnInk(event);
    var press = target && target.closest ? target.closest('.btn, .pill, .icon-btn, .palette-option') : null;
    if (press && !press.disabled) spawnPress(press, event);
  }

  function onPointerGone() {
    pointerTarget = null;
    clearMagnet();
  }

  document.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.documentElement.addEventListener('pointerleave', function (event) {
    if (event.pointerType !== 'touch') onPointerGone();
  }, { passive: true });
  window.addEventListener('blur', onPointerGone);

  if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', onPointerGone);
  else if (reduceQuery.addListener) reduceQuery.addListener(onPointerGone);
})();

/* ---------- Architectural dot-grid canvas ---------- */
(function () {
  'use strict';

  if (typeof window.matchMedia !== 'function') return;
  var canvas = document.getElementById('dot-grid');
  if (!canvas || typeof canvas.getContext !== 'function') return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var root = document.documentElement;
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  var SPACING = 28;
  var PROXIMITY = 140;
  var DOT_RADIUS = 1.15;
  var PULL = 9;
  var WAVE_SPEED = 0.62;
  var WAVE_LIFE = 950;
  var WAVE_BAND = 58;
  var WAVE_PUSH = 5;
  var MAX_WAVES = 4;
  var TAU = Math.PI * 2;

  var PALETTES = {
    light: {
      base: [27, 23, 18],
      baseA: 0.16,
      hi: [100, 116, 139],
      hiA: 0.6,
      wave: [148, 163, 184],
      waveA: 0.72
    },
    dark: {
      base: [241, 233, 219],
      baseA: 0.11,
      hi: [167, 139, 250],
      hiA: 0.55,
      wave: [139, 92, 246],
      waveA: 0.82
    }
  };

  var palette = root.getAttribute('data-theme') === 'dark' ? PALETTES.dark : PALETTES.light;

  var canvasW = 0;
  var canvasH = 0;
  var dots = [];
  var active = [];
  var waves = [];
  var pointer = { x: -999, y: -999, inside: false };
  var rafId = 0;
  var lastNow = 0;
  var hidden = false;
  var resizeTimer = 0;

  function mix(a, b, t) {
    return a + (b - a) * t;
  }

  function layout() {
    canvasW = Math.max(1, window.innerWidth);
    canvasH = Math.max(1, window.innerHeight);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvasW * dpr);
    canvas.height = Math.round(canvasH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var cols = Math.max(1, Math.floor(canvasW / SPACING));
    var rows = Math.max(1, Math.floor(canvasH / SPACING));
    var startX = (canvasW - (cols - 1) * SPACING) / 2;
    var startY = (canvasH - (rows - 1) * SPACING) / 2;

    dots = [];
    for (var r = 0; r < rows; r++) {
      var y = startY + r * SPACING;
      for (var c = 0; c < cols; c++) {
        dots.push({ x: startX + c * SPACING, y: y, ox: 0, oy: 0, g: 0 });
      }
    }
  }

  function render(now, dt) {
    ctx.clearRect(0, 0, canvasW, canvasH);

    var ease = dt > 0 ? 1 - Math.exp(-dt / 55) : 0;
    var settling = false;

    for (var w = waves.length - 1; w >= 0; w--) {
      var ageW = now - waves[w].start;
      if (ageW > WAVE_LIFE) waves.splice(w, 1);
    }
    var hasWaves = waves.length > 0;

    active.length = 0;
    ctx.beginPath();

    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];

      var tx = 0;
      var ty = 0;
      var tg = 0;
      if (pointer.inside) {
        var pdx = d.x - pointer.x;
        var pdy = d.y - pointer.y;
        var pdist = Math.sqrt(pdx * pdx + pdy * pdy);
        if (pdist < PROXIMITY) {
          var f = 1 - pdist / PROXIMITY;
          f = f * f;
          tg = f;
          if (pdist > 0.001) {
            tx = (pdx / pdist) * PULL * f;
            ty = (pdy / pdist) * PULL * f;
          }
        }
      }
      if (ease > 0) {
        d.ox += (tx - d.ox) * ease;
        d.oy += (ty - d.oy) * ease;
        d.g += (tg - d.g) * ease;
      }

      var waveGlow = 0;
      var waveDx = 0;
      var waveDy = 0;
      if (hasWaves) {
        for (var k = 0; k < waves.length; k++) {
          var wave = waves[k];
          var age = now - wave.start;
          if (age < 0 || age > WAVE_LIFE) continue;
          var wr = age * WAVE_SPEED;
          var wdx = d.x - wave.x;
          var wdy = d.y - wave.y;
          var wdist = Math.sqrt(wdx * wdx + wdy * wdy);
          var delta = wdist - wr;
          if (delta > -WAVE_BAND && delta < WAVE_BAND) {
            var wf = 1 - Math.abs(delta) / WAVE_BAND;
            wf = wf * wf * (3 - 2 * wf);
            var strength = wf * (1 - age / WAVE_LIFE);
            waveGlow += strength;
            if (wdist > 0.001) {
              waveDx += (wdx / wdist) * WAVE_PUSH * strength;
              waveDy += (wdy / wdist) * WAVE_PUSH * strength;
            }
          }
        }
      }

      var glow = d.g + waveGlow;
      if (glow > 1) glow = 1;

      if (glow < 0.012 && Math.abs(d.ox) < 0.02 && Math.abs(d.oy) < 0.02 && Math.abs(waveDx) < 0.02 && Math.abs(waveDy) < 0.02) {
        ctx.moveTo(d.x + DOT_RADIUS, d.y);
        ctx.arc(d.x, d.y, DOT_RADIUS, 0, TAU);
      } else {
        var hov = d.g > 1 ? 1 : d.g;
        var wv = waveGlow > 1 ? 1 : waveGlow;
        active.push(d, hov, wv, waveDx, waveDy);
      }

      if (Math.abs(d.ox) > 0.05 || Math.abs(d.oy) > 0.05 || d.g > 0.012) settling = true;
    }

    ctx.fillStyle =
      'rgba(' + palette.base[0] + ',' + palette.base[1] + ',' + palette.base[2] + ',' + palette.baseA + ')';
    ctx.fill();

    for (var a = 0; a < active.length; a += 5) {
      var ad = active[a];
      var hov = active[a + 1];
      var wv = active[a + 2];
      var ax = ad.x + ad.ox + active[a + 3];
      var ay = ad.y + ad.oy + active[a + 4];
      var ag = hov + wv;
      if (ag > 1) ag = 1;
      var ar = DOT_RADIUS * (1 + 1.05 * ag);
      var wShare = wv / (wv + hov + 0.0001);
      var cr = mix(mix(palette.base[0], palette.hi[0], hov), mix(palette.base[0], palette.wave[0], wv), wShare);
      var cg = mix(mix(palette.base[1], palette.hi[1], hov), mix(palette.base[1], palette.wave[1], wv), wShare);
      var cb = mix(mix(palette.base[2], palette.hi[2], hov), mix(palette.base[2], palette.wave[2], wv), wShare);
      var aaHover = palette.baseA + (palette.hiA - palette.baseA) * hov;
      var aaWave = palette.baseA + (palette.waveA - palette.baseA) * wv;
      var aa = Math.max(aaHover, aaWave);
      ctx.beginPath();
      ctx.arc(ax, ay, ar, 0, TAU);
      ctx.fillStyle =
        'rgba(' + Math.round(cr) + ',' + Math.round(cg) + ',' + Math.round(cb) + ',' + aa.toFixed(3) + ')';
      ctx.fill();
    }

    return hasWaves || settling;
  }

  function frame(now) {
    rafId = 0;
    var dt = lastNow ? Math.min(50, now - lastNow) : 16.67;
    lastNow = now;
    if (render(now, dt)) {
      rafId = window.requestAnimationFrame(frame);
    } else {
      lastNow = 0;
    }
  }

  function start() {
    if (rafId || hidden || reduceQuery.matches) return;
    rafId = window.requestAnimationFrame(frame);
  }

  function repaintStatic() {
    if (rafId) return;
    render(performance.now(), 0);
  }

  function setPointer(event) {
    if (event.pointerType === 'touch' || reduceQuery.matches) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.inside = true;
    start();
    queueEdges();
  }

  function clearPointer() {
    if (!pointer.inside) return;
    pointer.inside = false;
    start();
    queueEdges();
  }

  function addWave(x, y) {
    if (reduceQuery.matches) return;
    waves.push({ x: x, y: y, start: performance.now() });
    if (waves.length > MAX_WAVES) waves.shift();
    start();
  }

  /* Ambient edge glow: slight scroll drift and cursor pull. */

  var edgePull = 0;
  var edgeRaf = 0;
  var edgeApplied = false;

  function resetEdges() {
    if (edgeApplied) {
      root.style.removeProperty('--edge-pull');
      root.style.removeProperty('--edge-shift');
      edgeApplied = false;
    }
  }

  function updateEdges() {
    edgeRaf = 0;
    if (reduceQuery.matches) {
      resetEdges();
      return;
    }
    var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    var progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    if (progress < 0) progress = 0;
    if (progress > 1) progress = 1;
    var shift = (progress - 0.5) * 28;
    if (pointer.inside) {
      edgePull += ((pointer.x / (canvasW || 1) - 0.5) * 14 - edgePull) * 0.22;
    } else {
      edgePull = 0;
    }
    root.style.setProperty('--edge-shift', shift.toFixed(2) + 'px');
    root.style.setProperty('--edge-pull', edgePull.toFixed(2) + 'px');
    edgeApplied = true;
  }

  function queueEdges() {
    if (reduceQuery.matches || edgeRaf) return;
    edgeRaf = window.requestAnimationFrame(updateEdges);
  }

  function applyTheme() {
    palette = root.getAttribute('data-theme') === 'dark' ? PALETTES.dark : PALETTES.light;
    if (!rafId) render(performance.now(), 0);
  }

  function applyMotionPreference() {
    if (reduceQuery.matches) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (edgeRaf) {
        window.cancelAnimationFrame(edgeRaf);
        edgeRaf = 0;
      }
      lastNow = 0;
      waves = [];
      pointer.inside = false;
      edgePull = 0;
      resetEdges();
      for (var i = 0; i < dots.length; i++) {
        dots[i].ox = 0;
        dots[i].oy = 0;
        dots[i].g = 0;
      }
    } else {
      queueEdges();
    }
    render(performance.now(), 0);
  }

  document.addEventListener('pointermove', setPointer, { passive: true });
  document.addEventListener('pointerdown', function (event) {
    addWave(event.clientX, event.clientY);
  }, { passive: true });
  root.addEventListener('pointerleave', function (event) {
    if (event.pointerType !== 'touch') clearPointer();
  }, { passive: true });
  window.addEventListener('blur', clearPointer);
  window.addEventListener('scroll', queueEdges, { passive: true });

  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      layout();
      repaintStatic();
      queueEdges();
    }, 120);
  });

  document.addEventListener('visibilitychange', function () {
    hidden = document.hidden;
    if (hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastNow = 0;
      pointer.inside = false;
    } else if (!reduceQuery.matches) {
      repaintStatic();
      start();
    }
  });

  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(applyTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }

  if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', applyMotionPreference);
  else if (reduceQuery.addListener) reduceQuery.addListener(applyMotionPreference);

  layout();
  render(performance.now(), 0);
  queueEdges();
})();
