/* ==========================================================================
   CET138 ePortfolio — main.js
   Hand-written vanilla JavaScript. Every feature checks that its markup is
   on the current page before it runs, so one file can serve all six pages.
   ========================================================================== */
(function () {
  'use strict';

  const byId = (id) => document.getElementById(id);

  /* ------------------------------------------------------------------------
     Navigation: a small mobile menu toggle. Desktop CSS ignores data-open.
     ------------------------------------------------------------------------ */
  function initNav() {
    const header = document.querySelector('[data-header]');
    const toggle = document.querySelector('[data-nav-toggle]');
    const nav = byId('site-nav');
    if (!header || !toggle || !nav) return;

    const setOpen = (open) => {
      header.dataset.open = String(open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    setOpen(false);
    toggle.addEventListener('click', () => setOpen(header.dataset.open !== 'true'));
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && header.dataset.open === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (header.dataset.open === 'true' && !header.contains(event.target)) setOpen(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 980 && header.dataset.open === 'true') setOpen(false);
    });
  }

  // The four sample responses are local. No requests leave the browser.
  function initJourney() {
    const choices = byId('journeyForm');
    if (!choices) return;

    const scenarios = {
      ok: {
        request: 'GET /api/participants/42',
        status: '200 OK',
        result: 'The database found Maya Gurung’s record. She rode 18.4 km at 212 W.',
        json: { id: 42, firstName: 'Maya', lastName: 'Gurung', distanceKm: 18.4, powerW: 212 }
      },
      missing: {
        request: 'GET /api/participants/999',
        status: '404 Not Found',
        result: 'The server accepted 999 as a valid ID, but the database found no matching participant.',
        json: { error: 'participant not found' }
      },
      invalid: {
        request: 'GET /api/participants/abc',
        status: '400 Bad Request',
        result: 'The server expects a positive whole number. It rejected “abc” before querying the database.',
        json: { error: 'id must be a positive integer' }
      },
      unauthorised: {
        request: 'PATCH /api/participants/42',
        status: '401 Unauthorized',
        result: 'A guest tried to change the reading to 240 W. The server requires an admin login, so the database still holds 212 W.',
        json: { error: 'admin login required' }
      }
    };

    function showResponse() {
      const scenario = scenarios[choices.querySelector('input:checked').value];
      byId('reqPathText').textContent = scenario.request;
      byId('reqStatus').textContent = scenario.status;
      byId('reqResultText').textContent = scenario.result;
      byId('reqJson').textContent = JSON.stringify(scenario.json, null, 2);
    }

    choices.addEventListener('change', showResponse);
    showResponse();
  }

  // Course registration demo. All values stay in the browser.
  function initBooking() {
    const form = byId('bookingForm');
    if (!form) return;

    const stages = document.querySelectorAll('#lab-booking [data-stage]');
    const hint = byId('stageHint');
    const shot = byId('registerShot');
    const image = shot.querySelector('img');
    const confirmation = byId('confirmation');
    const submit = form.querySelector('button');
    const name = byId('bookName');
    const email = byId('bookEmail');
    const hints = {
      structure: hint.textContent,
      validation: 'Try a one-letter name or an email without @. The browser checks all three fields when you submit.',
      submission: 'JavaScript reads the form values with FormData and displays them here without sending them to a server.'
    };
    const descriptions = {
      structure: image.alt,
      validation: 'All fields are required. The name needs at least two characters and the email input uses type="email".',
      submission: 'The submit handler calls preventDefault(), reads name, email and course from FormData and shows the confirmation.'
    };
    let stage;

    function checkName() {
      const short = name.required && name.value && name.value.trim().length < 2;
      name.setCustomValidity(short ? 'Enter at least two characters.' : '');
    }

    function showStage(next) {
      stage = next;
      const validate = stage !== 'structure';
      stages.forEach(button => button.setAttribute('aria-pressed', button.dataset.stage === stage));
      hint.textContent = hints[stage];
      shot.dataset.stage = stage;
      shot.href = image.src = 'assets/register-' + stage + '.png';
      image.alt = descriptions[stage];
      byId('snippetLabel').textContent = stage === 'submission' ? 'JavaScript snippet' : 'HTML snippet';
      for (const field of [name, email, byId('course')]) field.required = validate;
      email.type = validate ? 'email' : 'text';
      if (validate) name.minLength = 2;
      else name.removeAttribute('minlength');
      checkName();
      submit.textContent = validate ? 'Submit' : 'Continue';
      form.hidden = false;
      confirmation.hidden = true;
    }

    stages.forEach(button => button.addEventListener('click', () => {
      if (stage !== button.dataset.stage) showStage(button.dataset.stage);
    }));
    name.addEventListener('input', checkName);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (stage === 'structure') {
        showStage('validation');
        form.reportValidity();
        return;
      }
      showStage('submission');
      const data = new FormData(form);
      for (const key of ['name', 'email', 'course']) {
        byId(key + 'Result').textContent = data.get(key);
      }
      form.hidden = true;
      confirmation.querySelector('h4').focus();
    });
    confirmation.querySelector('button').addEventListener('click', () => {
      form.reset();
      confirmation.querySelectorAll('dd').forEach(field => field.textContent = '');
      showStage('structure');
      name.focus();
    });
    showStage('structure');
    submit.disabled = false;
  }

  // CSS box model preview
  function initBoxModel() {
    const box = byId('bmBox');
    if (!box) return;

    const stage = byId('bmStage');
    const controls = { bmWidth: 'width', bmPadding: 'padding', bmBorder: 'borderWidth', bmMargin: 'margin' };
    for (const [id, property] of Object.entries(controls)) {
      const input = byId(id);
      function update() {
        box.style[property] = input.value + 'px';
        byId(id + 'Out').textContent = input.value + ' px';
        stage.setAttribute('aria-label', 'Box preview with ' + box.style.width + ' width, ' +
          box.style.padding + ' padding, ' + box.style.borderWidth + ' border and ' + box.style.margin + ' margin.');
      }
      input.addEventListener('input', update);
      update();
    }
  }

  /* Chapter 3b — Selector specificity */
  function initColourExample() {
    const lab = byId('lab-specificity');
    if (!lab) return;
    const buttons = lab.querySelectorAll('[data-colour]');
    const image = lab.querySelector('img');
    buttons.forEach((button, index) => {
      const colour = button.dataset.colour;
      button.style.setProperty('--swatch', colour);
      button.addEventListener('click', () => {
        buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        lab.style.setProperty('--note-colour', colour);
        image.src = image.parentElement.href = 'assets/colour-' + index + '.png';
        image.alt = '.note { color: ' + colour + '; } p { color: #333333; }';
      });
    });
  }

  /* ------------------------------------------------------------------------
     Chapter 3c — Flexbox vs Grid layout switcher.
     ------------------------------------------------------------------------ */
  function initLayoutDemo() {
    const demo = byId('layoutDemo');
    if (!demo) return;

    const CSS_SNIPPETS = {
      flex: '.layout-demo {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 12px;\n}\n.layout-item {\n  flex: 1 1 140px;\n}',
      'grid-2': '.layout-demo {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 12px;\n}',
      'grid-auto': '.layout-demo {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));\n  gap: 12px;\n}'
    };
    const radios = [...document.querySelectorAll('input[name="layoutMode"]')];
    const codeEl = byId('layoutCode');
    const computedEl = byId('layoutComputed');
    const descriptions = {
      flex: {
        288: 'Each item fills its own row.',
        410: 'Two items per row.',
        552: 'Three items share the first row. Bootstrap fills the second.'
      },
      'grid-2': 'Two equal columns in both rows.',
      'grid-auto': {
        288: 'Two items per row.',
        410: 'Three columns. Bootstrap occupies the first column of the second row.',
        552: 'All four items fit on one row.'
      }
    };

    function updateLayout() {
      const mode = radios.find(radio => radio.checked)?.value || 'flex';
      const available = demo.parentElement.parentElement.clientWidth;
      const width = available >= 512 ? 552 : available >= 380 ? 410 : 288;
      const preview = 'assets/result-' + mode + '-' + width + '.png';
      if (demo.getAttribute('src') !== preview) {
        demo.src = preview;
        demo.parentElement.href = preview;
        const detail = mode === 'grid-2' ? descriptions[mode] : descriptions[mode][width];
        demo.alt = 'HTML, CSS, JavaScript and Bootstrap. ' + detail;
      }
      const screenshot = 'assets/layout-' + mode + '.png';
      if (codeEl.getAttribute('src') !== screenshot) {
        codeEl.src = screenshot;
        codeEl.parentElement.href = screenshot;
        codeEl.alt = CSS_SNIPPETS[mode];
      }
      computedEl.textContent = 'Chrome preview · ' + width + ' px container';
    }

    radios.forEach(radio => radio.addEventListener('change', updateLayout));
    new ResizeObserver(updateLayout).observe(demo.parentElement.parentElement);
    updateLayout();
  }

  // Each capture has a half-line inset above and below the code.
  function highlight(lab, first, last = first) {
    const shot = lab.querySelector('.lesson-shot');
    const lines = shot.querySelector('img').alt.split('\n').length + 1;
    shot.style.setProperty('--line-top', (first - 0.5) * 100 / lines + '%');
    shot.style.setProperty('--line-height', first ? (last - first + 1) * 100 / lines + '%' : '0');
  }

  function initBootstrapLab() {
    const grid = byId('lesson-grid');
    if (!grid) return;
    const stylesheet = '<link rel="stylesheet" href="vendor/bootstrap/bootstrap.min.css">';
    function options(lab, select) {
      const buttons = lab.querySelectorAll('.heading-options button');
      buttons.forEach((button, i) => button.onclick = () => {
        buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
        select(i);
      });
      select(0);
    }

    const frame = grid.querySelector('iframe');
    const viewport = frame.parentElement;
    function fit() {
      const scale = Math.min(1, viewport.clientWidth / frame.width);
      frame.style.transform = 'scale(' + scale + ')';
      const height = frame.contentDocument?.body?.offsetHeight;
      if (height) {
        frame.height = height;
        viewport.style.height = Math.ceil(height * scale) + 'px';
      }
    }
    frame.onload = fit;
    new ResizeObserver(fit).observe(viewport);
    frame.srcdoc = '<!doctype html>' + stylesheet +
      '<style>body{padding:8px;font-size:max(16px,3.1vw)}.row>div{padding:1em 0;text-align:center;background:#f3f1eb;background-clip:padding-box;border-inline:4px solid transparent}</style>' +
      grid.querySelector('img').alt;
    options(grid, i => {
      frame.width = [375, 768, 1024][i];
      frame.style.width = frame.width + "px";
      grid.querySelector(".lesson-shot").style.setProperty("--token-width", i ? "14%" : "10.5%");
      const rule = ['col-12', 'col-sm-6', 'col-lg-3'][i];
      grid.querySelector('output').textContent = frame.width + ' px · ' + rule + ' · ' + ['1 column','2 columns','4 columns'][i];
      highlight(grid, 2);
      grid.querySelector('.lesson-shot').style.setProperty('--column', [0, 7, 16][i]);
      fit();
    });

    const forms = byId('lesson-plain');
    const image = forms.querySelector('img');
    const plain = image.alt;
    const styled = forms.querySelector('template').innerHTML;
    const formFrame = forms.querySelector('iframe');
    const message = forms.querySelector('output');
    formFrame.onload = () => {
      const form = formFrame.contentDocument.querySelector('form');
      if (!form) return;
      form.onsubmit = event => {
        event.preventDefault();
        message.textContent = 'Valid email. No subscription was sent.';
      };
      form.oninput = () => message.textContent = '';
    };
    options(forms, i => {
      const email = formFrame.contentDocument?.querySelector('input')?.value || '';
      image.src = image.parentElement.href = 'assets/lesson-' + (i ? 'styled' : 'plain') + '-0.png';
      image.alt = i ? styled : plain;
      message.textContent = '';
      formFrame.srcdoc = '<!doctype html>' + (i ? stylesheet : '') +
        '<style>body{margin:0}</style>' + image.alt;
      formFrame.addEventListener('load', () => {
        formFrame.contentDocument.querySelector('input').value = email;
      }, {once:true});
      highlight(forms, 2, i ? 7 : 4);
    });

    const dialog = byId('registration');
    const lesson = byId('lesson-dialog');
    dialog.addEventListener('show.bs.modal', () => highlight(lesson, 1, 4));
    lesson.querySelectorAll('.faq').forEach(button => {
      button.onclick = () => highlight(lesson, 6, 12);
    });
    dialog.querySelector('form').onsubmit = event => {
      event.preventDefault();
      lesson.querySelector('output').textContent = 'Practice registration complete.';
      event.target.reset();
      window.bootstrap.Modal.getInstance(dialog).hide();
    };
  }

  function initScriptExamples() {
    const lab = byId('lesson-heading');
    if (!lab) return;
    const title = lab.querySelector('h4');
    const [rename, paint, toggle, reset] = lab.querySelectorAll('button');
    const initial = title.textContent;
    rename.onclick = () => {
      title.textContent = 'Registration open';
      highlight(lab, 3, 5);
    };
    paint.onclick = () => {
      title.style.color = '#0f72b8';
      highlight(lab, 7, 9);
    };
    toggle.onclick = () => {
      title.hidden = !title.hidden;
      toggle.textContent = title.hidden ? 'Show' : 'Hide';
      rename.disabled = paint.disabled = title.hidden;
      highlight(lab, 11, 13);
    };
    reset.onclick = () => {
      if (title.hidden) toggle.click();
      title.textContent = initial;
      title.style.color = '';
      highlight(lab, 0);
    };

    const validation = byId('lesson-validate');
    const form = validation.querySelector('form');
    const [name, email] = form.querySelectorAll('input');
    const feedback = form.querySelector('output');
    function check(name, email) {
      if (!name.value.trim()) {
        return "Enter your name.";
      }
      if (!email.value) {
        return "Enter your email address.";
      }
      if (email.validity.typeMismatch) {
        return "Check your email address.";
      }
      return "Registration complete.";
    }
    form.oninput = () => {
      feedback.textContent = '';
      [name, email].forEach(field => field.removeAttribute('aria-invalid'));
      highlight(validation, 0);
    };
    form.onsubmit = event => {
      event.preventDefault();
      feedback.textContent = check(name, email);
      const line = !name.value.trim() ? 2 : !email.value ? 5 : email.validity.typeMismatch ? 8 : 11;
      highlight(validation, line, line === 11 ? line : line + 2);
      if (line !== 11) {
        const field = line === 2 ? name : email;
        field.setAttribute('aria-invalid', 'true');
        field.focus();
      }
    };

    const basket = byId('lesson-basket');
    const list = basket.querySelector('.basket-lines');
    let cart;
    function change(item, amount) {
      item.qty = Math.max(1, item.qty + amount);
      highlight(basket, 1, 4);
      render();
    }
    function remove(item) {
      cart = cart.filter(row => row !== item);
      highlight(basket, 6, 9);
      render();
    }
    function total() {
      return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    }
    function render() {
      const focus = [...list.querySelectorAll('button')].indexOf(document.activeElement);
      list.replaceChildren();
      if (!cart.length) list.textContent = 'Your cart is empty.';
      for (const item of cart) {
        const row = document.createElement('div');
        row.className = 'basket-row';
        row.innerHTML = '<div><strong></strong><small></small></div><div class="quantity"><button>−</button><span></span><button>+</button></div><button>Remove</button>';
        row.querySelector('strong').textContent = item.name;
        row.querySelector('small').textContent = '£' + item.price + ' each';
        row.querySelector('span').textContent = item.qty;
        const [minus, plus, drop] = row.querySelectorAll('button');
        [minus, plus, drop].forEach((button,i) => button.setAttribute('aria-label', ['Decrease ','Increase ','Remove '][i] + item.name));
        minus.disabled = item.qty === 1;
        minus.onclick = () => change(item, -1);
        plus.onclick = () => change(item, 1);
        drop.onclick = () => remove(item);
        list.append(row);
      }
      basket.querySelector('output').textContent = '£' + total().toFixed(2);
      if (focus >= 0) {
        const next = list.querySelectorAll('button')[focus];
        (next?.disabled ? next.parentElement.querySelector("button:last-child") : next || restore).focus();
      }
    }
    const restore = basket.querySelector('.restore-cart');
    restore.onclick = () => {
      cart = [{name:'Notebook', price:6, qty:1}, {name:'Pencil set', price:3, qty:2}];
      highlight(basket, 11, 14);
      render();
    };
    restore.onclick();
  }

  /* ------------------------------------------------------------------------
     Chapter 3d — CSS design tokens playground.
     Controls write to CSS custom properties on the preview, while the script
     reports live values and checks WCAG contrast against the paper colour.
     ------------------------------------------------------------------------ */
  function initTokenLab() {
    const preview = byId('tokenPreview');
    if (!preview) return;

    const PRESETS = {
      blue: { base: '#0f72b8', strong: '#0a4f80', soft: '#d9ecfb', name: 'Blue' },
      cobalt: { base: '#2551b8', strong: '#1a3b8a', soft: '#dbe5fb', name: 'Cobalt' },
      terracotta: { base: '#b4451f', strong: '#843014', soft: '#f6e1d4', name: 'Terracotta' },
      plum: { base: '#6f42c1', strong: '#52309a', soft: '#eadff8', name: 'Plum' }
    };
    const PAPER = '#f5f2eb';
    const radiusInput = byId('tpRadius');
    const scaleInput = byId('tpScale');
    const outputs = {
      radius: byId('tpRadiusOut'),
      scale: byId('tpScaleOut'),
      contrast: byId('tpContrast'),
      radiusReadout: byId('tpRadiusReadout'),
      scaleReadout: byId('tpScaleReadout')
    };
    const codeEl = byId('tokenCode');
    const accentInputs = [...document.querySelectorAll('input[name="tpAccent"]')];
    const resetBtn = byId('tpReset');

    const rgb = (hex) => {
      const value = hex.replace('#', '');
      return [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
    };
    const luminance = (hex) => {
      const channels = rgb(hex).map((channel) => (
        channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4)
      ));
      return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    };
    const contrast = (a, b) => {
      const la = luminance(a);
      const lb = luminance(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };

    // VS Code captures have a 14px top inset and 28px lines at 3x resolution.
    const context = codeEl.getContext('2d');
    const shots = Array.from({ length: 13 }, (_, index) => {
      const image = new Image();
      image.src = 'assets/tokens-' + index + '.png';
      return image;
    });
    let renderId = 0;
    async function renderSnippet(accent, radius, scale) {
      const id = ++renderId;
      const base = shots[radius / 2];
      const colours = shots[accent];
      const type = shots[Math.round((scale - 0.9) * 20)];
      await Promise.all([base.decode(), colours.decode(), type.decode()]);
      if (id !== renderId) return;
      context.drawImage(base, 0, 0);
      function copyLines(image, first, count) {
        const y = 42 + (first - 1) * 84;
        context.drawImage(image, 0, y, codeEl.width, count * 84, 0, y, codeEl.width, count * 84);
      }
      copyLines(colours, 2, 2);
      copyLines(type, 5, 1);
    }

    function updateTokens() {
      const checked = accentInputs.find((input) => input.checked) || accentInputs[0];
      const preset = PRESETS[checked.value] || PRESETS.blue;
      const radius = Number(radiusInput.value);
      const scale = Number(scaleInput.value) / 100;

      preview.style.setProperty('--tp-accent', preset.base);
      preview.style.setProperty('--tp-accent-strong', preset.strong);
      preview.style.setProperty('--tp-accent-soft', preset.soft);
      preview.style.setProperty('--tp-radius', radius + 'px');
      preview.style.setProperty('--tp-scale', String(scale));

      outputs.radius.textContent = radius + ' px';
      outputs.scale.textContent = Math.round(scale * 100) + '%';
      outputs.radiusReadout.textContent = radius + ' px';
      outputs.scaleReadout.textContent = scale.toFixed(2);
      outputs.contrast.textContent = contrast(preset.base, PAPER).toFixed(1) + ' : 1';

      renderSnippet(Object.keys(PRESETS).indexOf(checked.value), radius, scale);
      codeEl.setAttribute('aria-label', [
        '.card {',
        '  --accent: ' + preset.base + ';',
        '  --accent-strong: ' + preset.strong + ';',
        '  --radius: ' + radius + 'px;',
        '  --type-scale: ' + scale.toFixed(2) + ';',
        '  border-radius: var(--radius);',
        '  font-size: calc(1rem * var(--type-scale));',
        '}',
        '.card .button {',
        '  border-radius: calc(var(--radius) * 0.65);',
        '  background: var(--accent);',
        '}'
      ].join('\n'));
    }

    accentInputs.forEach((input) => input.addEventListener('change', updateTokens));
    radiusInput.addEventListener('input', updateTokens);
    scaleInput.addEventListener('input', updateTokens);
    resetBtn.addEventListener('click', () => {
      accentInputs.forEach((input) => { input.checked = input.value === 'blue'; });
      radiusInput.value = '14';
      scaleInput.value = '100';
      updateTokens();
    });

    updateTokens();
  }

  /* ------------------------------------------------------------------------
     HTML examples and reference
     ------------------------------------------------------------------------ */
  function initHtmlLesson() {
    if (!byId('headingPreview')) return;
    const options = document.querySelectorAll('#lab-tags [data-element]');
    let tag = 'h1';

    function renderHeading() {
      const text = "Welcome to my website";
      byId('headingImage').alt = 'HTML body containing <' + tag + '>' + text + '</' + tag + '>';
      byId('headingPreview').srcdoc = `<!doctype html><html lang="en"><head><title>Preview</title></head><body><${tag}>${text}</${tag}></body></html>`;
    }

    function chooseElement(next) {
      tag = next;
      options.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.element === tag)));
      byId('headingImage').src = 'assets/heading-' + tag + '.png';
      byId('headingResult').textContent = tag === 'p'
        ? '<p> marks a paragraph of body text. It has no heading level.'
        : tag === 'h1' ? '<h1> identifies the main heading of this page.'
        : '<' + tag + '> introduces a level ' + tag[1] + ' heading under an <h' + (Number(tag[1]) - 1) + '> heading.';
      renderHeading();
    }
    options.forEach(button => button.addEventListener('click', () => chooseElement(button.dataset.element)));
    chooseElement('h1');

    const timetable = byId('demoSchedule').tBodies[0];
    const original = timetable.cloneNode(true);
    // Screenshot filenames encode the row and column switches, in that order.
    function showTimetableSnippet(rows, columns, changed) {
      const shot = byId('scheduleShot');
      const image = byId('scheduleSource');
      const path = 'assets/timetable-' + Number(rows) + Number(columns) + '.png';
      shot.href = image.src = path;
      image.alt = 'VS Code showing ' + (rows ? 'rowspan="2"' : 'two HTML lab cells') +
        ' and ' + (columns ? 'colspan="5"' : 'five lunch cells');
      shot.dataset.changed = changed || 'both';
      shot.style.setProperty('--lab-lines', rows ? 1 : 2);
      shot.style.setProperty('--lunch-lines', columns ? 1 : 5);
    }
    function updateTimetable(event) {
      const rows = byId('mergeLab').checked;
      const columns = byId('mergeLunch').checked;
      timetable.replaceChildren(...original.cloneNode(true).childNodes);
      if (!rows) {
        const lab = timetable.rows[0].cells[1];
        lab.removeAttribute('rowspan');
        timetable.rows[1].cells[1].before(lab.cloneNode(true), document.createTextNode('\n                      '));
      }
      if (!columns) {
        const lunch = timetable.rows[2].cells[1];
        lunch.removeAttribute('colspan');
        for (let day = 1; day < 5; day++) {
          lunch.after(document.createTextNode('\n                      '), lunch.cloneNode(true));
        }
      }
      showTimetableSnippet(rows, columns, event?.target.id);
    }
    byId('mergeLab').addEventListener('change', updateTimetable);
    byId('mergeLunch').addEventListener('change', updateTimetable);
    updateTimetable();
  }

  /* ------------------------------------------------------------------------
     Command palette (Cmd/Ctrl+K or "/") — a keyboard-first quick switcher
     for projects and sections. Built on a native <dialog>, with a combobox /
     listbox pattern, live filtering, arrow-key navigation and focus return.
     ------------------------------------------------------------------------ */
  function initCommandPalette() {
    const nav = byId('site-nav');
    if (!nav || typeof HTMLDialogElement !== 'function') return;
    if (document.querySelector('.cmdk-trigger')) return;

    const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || '');
    const shortcut = isMac ? '⌘K' : 'Ctrl K';
    const pageFile = window.location.pathname.split('/').pop() || 'index.html';

    const ITEMS = [
      { group: 'Projects', title: 'Full stack', meta: 'Full stack development · live demo', href: 'full-stack.html', keywords: 'request journey full stack api http json server database client fetch validation 400 401 404' },
      { group: 'Projects', title: 'HTML', meta: 'HTML · tags, forms, tables', href: 'html.html', keywords: 'html foundations registration course heading paragraph tags elements attributes forms tables validation labels fieldsets accessibility semantics timetable rowspan colspan ticket' },
      { group: 'Projects', title: 'CSS', meta: 'CSS · 4 live demos', href: 'css.html', keywords: 'css box model specificity flexbox grid design tokens custom properties layout cascade contrast' },
      { group: 'Projects', title: 'Bootstrap', meta: 'Bootstrap 5.3 · 3 live demos', href: 'bootstrap.html', keywords: 'bootstrap grid modal forms collapse registration breakpoints responsive' },
      { group: 'Projects', title: 'JavaScript', meta: 'JavaScript · 3 live demos', href: 'javascript.html', keywords: 'javascript DOM form validation shopping cart revision planner localstorage event flow bubble capture tasks json storage' },
      { group: 'Portfolio', title: 'Selected work', meta: 'Home · five projects', href: 'index.html#topics', keywords: 'selected work projects showcase cards home' },
      { group: 'Portfolio', title: 'Skills in use', meta: 'Home · what this site demonstrates', href: 'index.html#skills', keywords: 'skills built with demonstrated evidence html css bootstrap javascript full stack' },
      { group: 'Portfolio', title: 'How I build', meta: 'Home · approach', href: 'index.html#how', keywords: 'approach how i build process semantic design system behaviour' },
      { group: 'Portfolio', title: 'About me', meta: 'Home · background', href: 'index.html#about', keywords: 'about background education bio contact deep bikram' },
      { group: 'Elsewhere', title: 'GitHub', meta: 'github.com/deepbikram', href: 'https://github.com/deepbikram', keywords: 'github code source external', external: true }
    ];

    // Add the current case study's section links when the page has a TOC.
    const tocLinks = [...document.querySelectorAll('.page-toc a[href^="#"]')];
    if (tocLinks.length) {
      const pageName = document.title.split('—')[0].trim();
      const onPage = tocLinks.map((link) => ({
        group: 'On this page',
        title: link.textContent.trim(),
        meta: pageName,
        href: pageFile + link.getAttribute('href'),
        keywords: (pageName + ' ' + link.textContent).toLowerCase()
      }));
      ITEMS.splice(5, 0, ...onPage);
    }

    const GROUP_ORDER = ['Projects', 'On this page', 'Portfolio', 'Elsewhere'];
    ITEMS.sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group));

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'cmdk-trigger';
    trigger.setAttribute('data-cmdk-open', '');
    trigger.setAttribute('aria-label', 'Search projects and sections');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.title = 'Search (' + shortcut + ')';
    trigger.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
    const menuButton = document.querySelector('[data-nav-toggle]');
    const compact = window.matchMedia('(max-width: 980px)');
    function placeSearch() {
      if (compact.matches) menuButton.before(trigger);
      else nav.insertBefore(trigger, nav.querySelector('.nav-github'));
    }
    placeSearch();
    compact.addEventListener('change', placeSearch);

    const dialog = document.createElement('dialog');
    dialog.className = 'cmdk';
    dialog.setAttribute('aria-labelledby', 'cmdk-title');
    dialog.innerHTML = '<div class="cmdk-panel">'
      + '<h2 class="visually-hidden" id="cmdk-title">Search projects and sections</h2>'
      + '<div class="cmdk-search">'
      + '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
      + '<input id="cmdk-input" type="search" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="cmdk-list" aria-label="Search projects and sections" placeholder="Search projects, topics or sections…" autocomplete="off" autocapitalize="off" spellcheck="false">'
      + '<button type="button" class="cmdk-close" aria-label="Close search"><kbd>Esc</kbd></button>'
      + '</div>'
      + '<ul class="cmdk-list" id="cmdk-list" role="listbox" aria-label="Search results"></ul>'
      + '<div class="cmdk-footer">'
      + '<span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>'
      + '<span><kbd>↵</kbd> open</span>'
      + '<span><kbd>Esc</kbd> close</span>'
      + '</div>'
      + '</div>';
    document.body.append(dialog);

    const input = dialog.querySelector('#cmdk-input');
    const list = dialog.querySelector('#cmdk-list');
    const closeBtn = dialog.querySelector('.cmdk-close');
    let visible = [];
    let activeIndex = 0;
    let lastFocus = null;

    const matches = (item, query) => {
      if (!query) return true;
      const haystack = (item.title + ' ' + item.meta + ' ' + item.keywords).toLowerCase();
      return query.split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
    };

    function setActive(index) {
      if (!visible.length) {
        activeIndex = -1;
        input.removeAttribute('aria-activedescendant');
        return;
      }
      activeIndex = (index + visible.length) % visible.length;
      const options = [...list.querySelectorAll('.cmdk-item')];
      options.forEach((option, position) => {
        const active = position === activeIndex;
        option.classList.toggle('is-active', active);
        option.setAttribute('aria-selected', String(active));
        if (active) {
          input.setAttribute('aria-activedescendant', option.id);
          option.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    function render(query) {
      const normalised = query.trim().toLowerCase();
      visible = ITEMS.filter((item) => matches(item, normalised));
      list.textContent = '';

      if (!visible.length) {
        const empty = document.createElement('li');
        empty.className = 'cmdk-empty';
        empty.textContent = 'No projects or sections match “' + query.trim() + '”.';
        list.append(empty);
        setActive(-1);
        return;
      }

      let currentGroup = '';
      visible.forEach((item, index) => {
        if (item.group !== currentGroup) {
          currentGroup = item.group;
          const heading = document.createElement('li');
          heading.className = 'cmdk-group';
          heading.setAttribute('role', 'presentation');
          heading.textContent = currentGroup;
          list.append(heading);
        }
        const option = document.createElement('li');
        option.className = 'cmdk-item';
        option.id = 'cmdk-opt-' + index;
        option.setAttribute('role', 'option');
        option.dataset.index = String(index);

        const mainSpan = document.createElement('span');
        mainSpan.className = 'cmdk-item-main';
        const title = document.createElement('span');
        title.className = 'cmdk-item-title';
        title.textContent = item.title;
        const meta = document.createElement('span');
        meta.className = 'cmdk-item-meta';
        meta.textContent = item.meta;
        mainSpan.append(title, meta);
        option.append(mainSpan);

        if (item.external) {
          const mark = document.createElement('span');
          mark.className = 'cmdk-item-arrow';
          mark.setAttribute('aria-hidden', 'true');
          mark.textContent = '↗';
          option.append(mark);
        }
        list.append(option);
      });
      setActive(0);
    }

    function choose(index) {
      const item = visible[index];
      if (!item) return;
      if (item.external) {
        window.open(item.href, '_blank', 'noopener,noreferrer');
        dialog.close();
        return;
      }
      window.location.href = item.href;
    }

    function openPalette() {
      if (menuButton.getAttribute('aria-expanded') === 'true') menuButton.click();
      lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : trigger;
      input.value = '';
      render('');
      if (!dialog.open) dialog.showModal();
      input.focus();
    }

    function closePalette() {
      if (dialog.open) dialog.close();
    }

    trigger.addEventListener('click', openPalette);
    closeBtn.addEventListener('click', closePalette);
    dialog.addEventListener('close', () => {
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closePalette();
    });

    input.addEventListener('input', () => render(input.value));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') { event.preventDefault(); setActive(activeIndex + 1); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(activeIndex - 1); }
      else if (event.key === 'Home') { event.preventDefault(); setActive(0); }
      else if (event.key === 'End') { event.preventDefault(); setActive(visible.length - 1); }
      else if (event.key === 'Enter') { event.preventDefault(); choose(activeIndex); }
      else if (event.key === 'Escape') { event.preventDefault(); closePalette(); }
    });
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePalette();
      }
    });
    list.addEventListener('mousemove', (event) => {
      const option = event.target.closest('.cmdk-item');
      if (option) setActive(Number(option.dataset.index));
    });
    list.addEventListener('click', (event) => {
      const option = event.target.closest('.cmdk-item');
      if (option) choose(Number(option.dataset.index));
    });

    document.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === 'k') {
        event.preventDefault();
        if (dialog.open) closePalette(); else openPalette();
        return;
      }
      if (event.key === '/' && !dialog.open) {
        const target = event.target;
        const editing = target instanceof HTMLElement && (
          target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
        );
        if (!editing) {
          event.preventDefault();
          openPalette();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Chapter sub-navigation: scrollspy for the sticky "On this page" bar.
     Uses native scroll-target-group + :target-current where supported, with
     an IntersectionObserver fallback, and keeps aria-current in sync.
     ------------------------------------------------------------------------ */
  function initScrollspy() {
    const toc = document.querySelector('.page-toc');
    if (!toc) return;

    const links = [...toc.querySelectorAll('a[href^="#"]')];
    const targets = links
      .map((link) => document.getElementById(link.getAttribute('href').slice(1)))
      .filter(Boolean);
    if (!targets.length) return;

    targets.forEach((target) => {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    });

    const setActive = (id) => {
      links.forEach((link) => {
        const active = link.getAttribute('href') === '#' + id;
        link.classList.toggle('target-current', active);
        if (active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };

    toc.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (link) setActive(link.getAttribute('href').slice(1));
    });

    let native = false;
    if (window.CSS && CSS.supports('scroll-target-group: auto')) {
      try {
        toc.querySelector('a:target-current');
        native = true;
      } catch (error) {
        native = false;
      }
    }

    if (native) {
      const sync = () => {
        try {
          const current = toc.querySelector('a:target-current');
          if (current) setActive(current.getAttribute('href').slice(1));
        } catch (error) {
          /* keep the state set by the last click */
        }
      };
      document.addEventListener('scrollend', sync);
      let frame = 0;
      let settle = 0;
      window.addEventListener('scroll', () => {
        window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(sync);
        window.clearTimeout(settle);
        settle = window.setTimeout(sync, 90);
      }, { passive: true });
      sync();
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
    targets.forEach((target) => observer.observe(target));
  }

  /* ------------------------------------------------------------------------
     Start everything that exists on this page.
     ------------------------------------------------------------------------ */
  initNav();
  initCommandPalette();
  initScrollspy();
  initJourney();
  initBooking();
  initHtmlLesson();
  initBoxModel();
  initColourExample();
  initLayoutDemo();
  initTokenLab();
  initBootstrapLab();
  initScriptExamples();
})();
