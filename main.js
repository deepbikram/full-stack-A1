/* ==========================================================================
   CET138 ePortfolio — main.js
   Hand-written vanilla JavaScript. Every feature checks that its markup is
   on the current page before it runs, so one file can serve all six pages.
   ========================================================================== */
(function () {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reduceMotion ? Math.min(ms, 40) : ms));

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

  /* ------------------------------------------------------------------------
     Chapter 1 — Full stack request journey simulator.
     A set of scripted scenarios, shown one step at a time through Browser,
     Server and Database. Entirely local: no network request is made.
     ------------------------------------------------------------------------ */
  function initJourney() {
    const form = byId('journeyForm');
    if (!form) return;

    const select = byId('reqScenario');
    const sendBtn = byId('reqSend');
    const resetBtn = byId('reqReset');
    const path = byId('reqPath');
    const log = byId('reqLog');
    const empty = byId('reqEmpty');
    const response = byId('reqResponse');
    const methodEl = byId('reqMethod');
    const pathEl = byId('reqPathText');
    const statusPill = byId('reqStatus');
    const typeEl = byId('reqType');
    const jsonEl = byId('reqJson');
    const resultIcon = byId('reqResultIcon');
    const resultTitle = byId('reqResultTitle');
    const resultText = byId('reqResultText');
    const liveStatus = byId('reqLiveStatus');

    const SCENARIOS = {
      ok: {
        method: 'GET',
        path: '/api/participants/42',
        status: '200 OK',
        tone: 'ok',
        type: 'application/json',
        json: { id: 42, firstName: 'Maya', lastName: 'Gurung', distanceKm: 18.4, powerW: 212 },
        steps: [
          { node: 'browser', state: 'Sending', title: 'Browser', text: 'sends GET /api/participants/42 with the header Accept: application/json.' },
          { node: 'server', state: 'Checking', title: 'Server', text: 'matches the route and validates the input — 42 is a positive whole number.' },
          { node: 'database', state: 'Querying', title: 'Database', text: 'runs SELECT id, first_name, last_name, distance_km, power_w FROM participant WHERE id = 42; and returns 1 row.' },
          { node: 'server', state: 'Responding', title: 'Server', text: 'sends 200 OK with Content-Type: application/json and a JSON body.' },
          { node: 'browser', state: 'Rendering', title: 'Browser', text: 'parses the JSON and paints the participant card on the page.' }
        ],
        result: { badge: 'OK', title: 'Participant found', text: 'The browser shows Maya Gurung — 18.4 km, 212 W.' }
      },
      missing: {
        method: 'GET',
        path: '/api/participants/999',
        status: '404 Not Found',
        tone: 'muted',
        type: 'application/json',
        json: { error: 'participant not found' },
        steps: [
          { node: 'browser', state: 'Sending', title: 'Browser', text: 'sends GET /api/participants/999.' },
          { node: 'server', state: 'Checking', title: 'Server', text: 'route matches and 999 passes validation, so the request continues.' },
          { node: 'database', state: 'Querying', title: 'Database', text: 'searches the participant table for id = 999; the query succeeds but returns 0 rows.' },
          { node: 'server', state: 'Responding', title: 'Server', text: 'sends 404 Not Found with a JSON error message.' },
          { node: 'browser', state: 'Rendering', title: 'Browser', text: 'explains that no participant with that ID exists.' }
        ],
        result: { badge: '404', title: 'No matching record', text: 'The page tells the user that participant 999 does not exist.' }
      },
      invalid: {
        method: 'GET',
        path: '/api/participants/abc',
        status: '400 Bad Request',
        tone: 'warn',
        type: 'application/json',
        json: { error: 'id must be a positive integer' },
        steps: [
          { node: 'browser', state: 'Sending', title: 'Browser', text: 'sends GET /api/participants/abc — a value that should have been caught by a number input.' },
          { node: 'server', state: 'Rejecting', title: 'Server', text: 'validation fails because "abc" is not a whole number. The request stops here.' },
          { node: 'database', state: 'Skipped', title: 'Database', text: 'skipped — invalid input never reaches a SQL query.', skip: true },
          { node: 'server', state: 'Responding', title: 'Server', text: 'sends 400 Bad Request explaining what was wrong.' },
          { node: 'browser', state: 'Rendering', title: 'Browser', text: 'shows a clear message beside the input instead of crashing.' }
        ],
        result: { badge: '400', title: 'Invalid request', text: 'The user is told that the participant ID must be a positive whole number.' }
      },
      unauthorised: {
        method: 'PATCH',
        path: '/api/participants/42',
        status: '401 Unauthorized',
        tone: 'danger',
        type: 'application/json',
        json: { error: 'admin login required' },
        steps: [
          { node: 'browser', state: 'Sending', title: 'Browser', text: 'sends PATCH /api/participants/42 with a JSON body {"powerW": 240} but no admin session cookie.' },
          { node: 'server', state: 'Rejecting', title: 'Server', text: 'checks authentication before anything else. There is no valid admin session, so it refuses.' },
          { node: 'database', state: 'Skipped', title: 'Database', text: 'skipped — only a signed-in admin may edit a score.', skip: true },
          { node: 'server', state: 'Responding', title: 'Server', text: 'sends 401 Unauthorized. Nothing in the database changed.' },
          { node: 'browser', state: 'Rendering', title: 'Browser', text: 'redirects to the login page, or explains that an admin must sign in.' }
        ],
        result: { badge: '401', title: 'Login required', text: 'The edit is refused and the score stays unchanged.' }
      }
    };

    const NODE_NAMES = { browser: 'Browser', server: 'Server', database: 'Database' };
    let runToken = 0;

    function resetNodes() {
      path.querySelectorAll('.path-node').forEach((node) => {
        node.classList.remove('is-active', 'is-done', 'is-skipped');
        const state = node.querySelector('[data-state]');
        if (state) state.textContent = 'Idle';
      });
    }

    function updatePreview() {
      const scenario = SCENARIOS[select.value];
      methodEl.textContent = scenario.method;
      methodEl.dataset.method = scenario.method;
      pathEl.textContent = scenario.path;
    }

    function resetJourney() {
      runToken += 1;
      resetNodes();
      log.textContent = '';
      empty.hidden = false;
      response.hidden = true;
      liveStatus.textContent = '';
      sendBtn.disabled = false;
      sendBtn.textContent = 'Send request';
      resetBtn.disabled = false;
      updatePreview();
    }

    async function runJourney() {
      const scenario = SCENARIOS[select.value];
      const token = ++runToken;

      resetNodes();
      log.textContent = '';
      empty.hidden = false;
      response.hidden = true;
      liveStatus.textContent = 'Sending request…';
      sendBtn.disabled = true;
      sendBtn.textContent = 'Sending…';
      resetBtn.disabled = false;

      for (let index = 0; index < scenario.steps.length; index += 1) {
        await wait(430);
        if (token !== runToken) return;

        const step = scenario.steps[index];
        const node = path.querySelector('[data-node="' + step.node + '"]');
        path.querySelectorAll('.path-node').forEach((item) => item.classList.remove('is-active'));

        if (node) {
          if (step.skip) {
            node.classList.remove('is-done');
            node.classList.add('is-skipped');
          } else {
            node.classList.add('is-active');
            if (!node.classList.contains('is-skipped')) node.classList.add('is-done');
          }
          const state = node.querySelector('[data-state]');
          if (state) state.textContent = step.state;
        }

        const item = document.createElement('li');
        if (step.skip) item.className = 'is-skip';
        const strong = document.createElement('strong');
        strong.textContent = NODE_NAMES[step.node] + ': ';
        item.append(strong, document.createTextNode(step.text));
        log.append(item);
        empty.hidden = true;
      }

      if (token !== runToken) return;

      path.querySelectorAll('.path-node').forEach((item) => item.classList.remove('is-active'));
      statusPill.textContent = scenario.status;
      statusPill.dataset.tone = scenario.tone;
      typeEl.textContent = 'Content-Type: ' + scenario.type;
      jsonEl.textContent = JSON.stringify(scenario.json, null, 2);
      resultIcon.textContent = scenario.result.badge;
      resultTitle.textContent = scenario.result.title;
      resultText.textContent = scenario.result.text;
      response.hidden = false;
      liveStatus.textContent = 'Request complete. ' + scenario.status + '. ' + scenario.result.title + ': ' + scenario.result.text;
      sendBtn.disabled = false;
      sendBtn.textContent = 'Send again';
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      runJourney();
    });
    resetBtn.addEventListener('click', resetJourney);
    select.addEventListener('change', resetJourney);

    resetJourney();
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
      confirmation.hidden = false;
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

  /* ------------------------------------------------------------------------
     Chapter 3a — CSS box model laboratory.
     Real CSS properties are applied to a real element, then the browser's
     own layout measurements are used to fill the readouts.
     ------------------------------------------------------------------------ */
  function initBoxModel() {
    const box = byId('bmBox');
    if (!box) return;

    const content = byId('bmContent');
    const stage = byId('bmStage');
    const sizingInputs = [...document.querySelectorAll('input[name="bmSizing"]')];
    const controls = {
      width: { input: byId('bmWidth'), out: byId('bmWidthOut') },
      padding: { input: byId('bmPadding'), out: byId('bmPaddingOut') },
      border: { input: byId('bmBorder'), out: byId('bmBorderOut') },
      margin: { input: byId('bmMargin'), out: byId('bmMarginOut') }
    };
    const stat = {
      declared: byId('bmDeclared'),
      content: byId('bmContentWidth'),
      border: byId('bmBorderWidth'),
      total: byId('bmTotalWidth')
    };
    const formula = byId('bmFormula');
    const reset = byId('bmReset');
    const DEFAULTS = { width: 200, padding: 16, border: 4, margin: 10, sizing: 'border-box' };

    function updateBox() {
      const width = Number(controls.width.input.value);
      const padding = Number(controls.padding.input.value);
      const border = Number(controls.border.input.value);
      const margin = Number(controls.margin.input.value);
      const sizingInput = sizingInputs.find((input) => input.checked);
      const sizing = sizingInput ? sizingInput.value : 'border-box';

      box.style.boxSizing = sizing;
      box.style.width = width + 'px';
      box.style.padding = padding + 'px';
      box.style.borderWidth = border + 'px';
      box.style.margin = margin + 'px';

      controls.width.out.textContent = width + ' px';
      controls.padding.out.textContent = padding + ' px';
      controls.border.out.textContent = border + ' px';
      controls.margin.out.textContent = margin + ' px';

      // Measure what the browser actually laid out.
      const contentWidth = Math.round(content.getBoundingClientRect().width);
      const borderBoxWidth = Math.round(box.getBoundingClientRect().width);
      const totalWidth = borderBoxWidth + 2 * margin;

      stat.declared.textContent = width + ' px';
      stat.content.textContent = contentWidth + ' px';
      stat.border.textContent = borderBoxWidth + ' px';
      stat.total.textContent = totalWidth + ' px';

      if (sizing === 'border-box') {
        formula.textContent = 'border-box: content = ' + width + ' − 2 × (' + padding + ' + ' + border + ') = ' + contentWidth
          + ' px. The border box stays ' + borderBoxWidth + ' px wide.';
      } else {
        formula.textContent = 'content-box: content = ' + contentWidth + ' px. Border box = ' + width + ' + 2 × ('
          + padding + ' + ' + border + ') = ' + borderBoxWidth + ' px.';
      }

      if (stage) {
        stage.setAttribute('aria-label', 'Box model preview using ' + sizing + ' with a ' + width
          + ' pixel declared width: content ' + contentWidth + ' pixels, border box ' + borderBoxWidth
          + ' pixels, total space ' + totalWidth + ' pixels including margin.');
      }
    }

    Object.values(controls).forEach(({ input }) => input.addEventListener('input', updateBox));
    sizingInputs.forEach((input) => input.addEventListener('change', updateBox));
    reset.addEventListener('click', () => {
      controls.width.input.value = DEFAULTS.width;
      controls.padding.input.value = DEFAULTS.padding;
      controls.border.input.value = DEFAULTS.border;
      controls.margin.input.value = DEFAULTS.margin;
      sizingInputs.forEach((input) => { input.checked = input.value === DEFAULTS.sizing; });
      updateBox();
    });

    updateBox();
  }

  /* ------------------------------------------------------------------------
     Chapter 3b — CSS specificity duel.
     Each round is written into an iframe, so the browser itself resolves the
     cascade. We read the winning colour back with getComputedStyle.
     ------------------------------------------------------------------------ */
  function initDuel() {
    const frame = byId('duelFrame');
    if (!frame) return;

    const COLOURS = { brick: '#b4451f', cobalt: '#2551b8', forest: '#0e5a45' };
    const RGB = {
      'rgb(180, 69, 31)': 'brick',
      'rgb(37, 81, 184)': 'cobalt',
      'rgb(14, 90, 69)': 'forest'
    };
    const LABELS = { brick: 'Brick #B4451F', cobalt: 'Cobalt #2551B8', forest: 'Forest #0E5A45' };

    const ROUNDS = [
      {
        html: '<p class="note" id="target">Which colour applies?</p>',
        css: '.note { color: #2551b8; }\np { color: #b4451f; }',
        answer: 'cobalt',
        explain: '.note scores (0,1,0) because it uses one class selector. p scores (0,0,1) with one type selector. A class beats an element even when the element rule comes later.'
      },
      {
        html: '<p class="note" id="target">Which colour applies?</p>',
        css: '#target { color: #0e5a45; }\np.note { color: #b4451f; }\n.note { color: #2551b8; }',
        answer: 'forest',
        explain: '#target scores (1,0,0) — one ID. p.note (0,1,1) and .note (0,1,0) are both weaker, even though they appear later. An inline style attribute would beat the ID unless a rule used !important.'
      },
      {
        html: '<div class="card">\n  <p id="target">Which colour applies?</p>\n</div>',
        css: '.card { color: #2551b8; }\np { color: #b4451f; }',
        answer: 'brick',
        explain: 'The paragraph has its own p rule, so it is painted Brick. The Cobalt value on .card is only inherited by children that have no colour rule of their own — inherited values carry no specificity.'
      }
    ];

    const stepEl = byId('duelStep');
    const scoreEl = byId('duelScore');
    const cssEl = byId('duelCss');
    const htmlEl = byId('duelHtml');
    const optionsEl = byId('duelOptions');
    const feedback = byId('duelFeedback');
    const nextBtn = byId('duelNext');
    const restartBtn = byId('duelRestart');

    let index = 0;
    let score = 0;
    let answered = false;

    function computedWinner(fallback) {
      try {
        const doc = frame.contentDocument;
        const target = doc && doc.getElementById('target');
        if (target) {
          const rgb = getComputedStyle(target).color;
          if (RGB[rgb]) return RGB[rgb];
        }
      } catch (error) {
        /* If the iframe cannot be read, fall back to the known answer. */
      }
      return fallback;
    }

    function loadRound() {
      const round = ROUNDS[index];
      answered = false;
      stepEl.textContent = 'Round ' + (index + 1) + ' of ' + ROUNDS.length;
      scoreEl.textContent = 'Score: ' + score;
      cssEl.textContent = round.css;
      htmlEl.textContent = 'HTML: ' + round.html;
      frame.title = 'Live preview for cascade round ' + (index + 1);

      frame.srcdoc = '<!doctype html><html lang="en"><head><meta charset="utf-8"><style>'
        + 'html,body{height:100%;margin:0}body{display:grid;place-items:center;padding:12px;box-sizing:border-box;'
        + 'font:700 1.15rem/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;background:#fffdf8;color:#16211d;text-align:center}'
        + round.css + '</style></head><body>' + round.html + '</body></html>';

      optionsEl.querySelectorAll('.duel-opt').forEach((button) => {
        button.disabled = false;
        button.classList.remove('is-correct', 'is-wrong');
      });
      feedback.className = 'duel-feedback';
      feedback.textContent = '';
      nextBtn.hidden = true;
      restartBtn.hidden = true;
    }

    function chooseColour(button) {
      if (answered) return;
      answered = true;
      const round = ROUNDS[index];
      const chosen = button.dataset.color;
      const computed = computedWinner(round.answer);
      const correct = chosen === computed;
      if (correct) score += 1;
      scoreEl.textContent = 'Score: ' + score;

      optionsEl.querySelectorAll('.duel-opt').forEach((option) => {
        option.disabled = true;
        if (option.dataset.color === computed) option.classList.add('is-correct');
      });
      if (!correct) button.classList.add('is-wrong');

      feedback.className = 'duel-feedback ' + (correct ? 'is-correct' : 'is-wrong');
      feedback.textContent = '';
      const strong = document.createElement('strong');
      strong.textContent = (correct ? 'Correct — ' : 'Not quite — ') + LABELS[computed] + ' wins.';
      feedback.append(strong, document.createTextNode(' ' + round.explain));

      if (index === ROUNDS.length - 1) {
        restartBtn.hidden = false;
        nextBtn.hidden = true;
        restartBtn.focus();
      } else {
        nextBtn.hidden = false;
        nextBtn.focus();
      }
    }

    function focusFirstOption() {
      const first = optionsEl.querySelector('.duel-opt');
      if (first) first.focus();
    }

    optionsEl.addEventListener('click', (event) => {
      const button = event.target.closest('.duel-opt');
      if (button) chooseColour(button);
    });
    nextBtn.addEventListener('click', () => {
      if (index < ROUNDS.length - 1) index += 1;
      loadRound();
      focusFirstOption();
    });
    restartBtn.addEventListener('click', () => {
      index = 0;
      score = 0;
      loadRound();
      focusFirstOption();
    });

    loadRound();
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
    const items = [...demo.querySelectorAll('.layout-item')];

    function updateLayout() {
      const selected = radios.find((radio) => radio.checked);
      const mode = selected ? selected.value : 'flex';
      demo.dataset.layout = mode;
      codeEl.textContent = CSS_SNIPPETS[mode] || CSS_SNIPPETS.flex;
      const display = getComputedStyle(demo).display;
      const rows = new Set(items.map((item) => item.offsetTop)).size;
      computedEl.textContent = 'Computed display: ' + display + ' — ' + items.length + ' items across ' + rows
        + (rows === 1 ? ' row.' : ' rows.');
    }

    radios.forEach((radio) => radio.addEventListener('change', updateLayout));
    window.addEventListener('resize', updateLayout);
    updateLayout();
  }

  /* ------------------------------------------------------------------------
     Chapter 4 — Bootstrap breakpoint meter, theme switch and modal content.
     Bootstrap's own bundle handles the modal; we only fill in its text.
     ------------------------------------------------------------------------ */
  function initBootstrapLab() {
    const sandbox = byId('bsSandbox');
    if (!sandbox) return;

    const meter = byId('bpMeter');
    const readout = byId('bpReadout');
    const pills = meter ? [...meter.querySelectorAll('[data-bp]')] : [];
    const BREAKPOINTS = [
      { key: 'xs', min: 0 },
      { key: 'sm', min: 576 },
      { key: 'md', min: 768 },
      { key: 'lg', min: 992 },
      { key: 'xl', min: 1200 },
      { key: 'xxl', min: 1400 }
    ];

    function updateMeter() {
      const width = window.innerWidth;
      let current = BREAKPOINTS[0];
      BREAKPOINTS.forEach((bp) => { if (width >= bp.min) current = bp; });

      pills.forEach((pill) => {
        const active = pill.dataset.bp === current.key;
        pill.classList.toggle('text-bg-primary', active);
        pill.classList.toggle('text-bg-light', !active);
        pill.classList.toggle('border', !active);
        if (active) pill.setAttribute('aria-current', 'true');
        else pill.removeAttribute('aria-current');
      });

      const perRow = width >= 992 ? 4 : width >= 576 ? 2 : 1;
      const span = 12 / perRow;
      if (readout) {
        readout.textContent = width + ' px viewport — ' + current.key
          + ' breakpoint. Every card uses col-12 col-sm-6 col-lg-3: here each spans ' + span
          + ' of 12 columns, so ' + perRow + (perRow === 1 ? ' card sits' : ' cards sit') + ' on each row.';
      }
    }

    updateMeter();
    window.addEventListener('resize', updateMeter);

    const themeBtn = byId('bsThemeToggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const makeDark = sandbox.getAttribute('data-bs-theme') !== 'dark';
        sandbox.setAttribute('data-bs-theme', makeDark ? 'dark' : 'light');
        themeBtn.setAttribute('aria-pressed', String(makeDark));
        themeBtn.textContent = makeDark ? 'Switch to light theme' : 'Switch to dark theme';
      });
    }

    const modal = byId('sessionModal');
    if (modal) {
      modal.addEventListener('show.bs.modal', (event) => {
        const trigger = event.relatedTarget;
        const data = trigger && trigger.dataset ? trigger.dataset : {};
        byId('sessionModalTitle').textContent = data.title || 'Taster session';
        byId('sessionModalLevel').textContent = data.level || 'All levels';
        byId('sessionModalTime').textContent = data.time || 'See timetable';
        byId('sessionModalRoom').textContent = data.room || 'Studio A';
        byId('sessionModalSummary').textContent = data.summary || 'Details for this taster session.';
      });
    }

    // Extra Bootstrap plugins shown in the component gallery.
    const toastBtn = byId('bsToastBtn');
    const toastEl = byId('bsToast');
    if (toastBtn && toastEl && window.bootstrap && window.bootstrap.Toast) {
      toastBtn.addEventListener('click', () => {
        window.bootstrap.Toast.getOrCreateInstance(toastEl).show();
      });
    }
    const tipTrigger = sandbox.querySelector('[data-bs-toggle="tooltip"]');
    if (tipTrigger && window.bootstrap && window.bootstrap.Tooltip) {
      new window.bootstrap.Tooltip(tipTrigger);
    }
  }

  /* ------------------------------------------------------------------------
     Chapter 5a — Revision planner with localStorage.
     State lives in one array (tasks). render() rebuilds the list from it, and
     save() writes the same array to localStorage as JSON.
     ------------------------------------------------------------------------ */
  function initPlanner() {
    const form = byId('taskForm');
    if (!form) return;

    const STORAGE_KEY = 'cet138.planner.v1';
    const input = byId('taskInput');
    const errorEl = byId('taskError');
    const list = byId('taskList');
    const empty = byId('taskEmpty');
    const countEl = byId('taskCount');
    const progress = byId('taskProgress');
    const bar = byId('taskProgressBar');
    const filterBtns = [...document.querySelectorAll('[data-filter]')];
    const clearBtn = byId('clearDone');
    const resetBtn = byId('taskReset');
    const statusEl = byId('taskStatus');
    const jsonEl = byId('taskJson');

    const TRASH_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg>';

    function makeId() {
      return 't-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    }

    function starterTasks() {
      return [
        { id: makeId(), text: 'Revise the CSS box model', done: true },
        { id: makeId(), text: 'Try the HTML form validation lab', done: false },
        { id: makeId(), text: 'Read about JavaScript events', done: false }
      ];
    }

    function isTaskArray(value) {
      return Array.isArray(value) && value.every((task) =>
        task && typeof task.id === 'string' && typeof task.text === 'string' && typeof task.done === 'boolean');
    }

    function setStatus(message, tone) {
      if (!statusEl) return;
      statusEl.textContent = message;
      if (tone) statusEl.dataset.tone = tone;
      else delete statusEl.dataset.tone;
    }

    function loadTasks() {
      let raw = null;
      try {
        raw = window.localStorage.getItem(STORAGE_KEY);
      } catch (error) {
        return starterTasks();
      }
      if (raw === null) {
        const seeded = starterTasks();
        try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded)); } catch (error) { /* ignore */ }
        return seeded;
      }
      try {
        const parsed = JSON.parse(raw);
        if (isTaskArray(parsed)) return parsed;
        throw new Error('Unexpected stored format');
      } catch (error) {
        return starterTasks();
      }
    }

    let tasks = loadTasks();
    let filter = 'all';

    function save() {
      if (jsonEl) jsonEl.textContent = JSON.stringify(tasks, null, 2);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        setStatus('Saved in this browser.');
      } catch (error) {
        setStatus('Storage is unavailable — changes last for this visit.', 'error');
      }
    }

    function render() {
      const visible = tasks.filter((task) =>
        filter === 'all' || (filter === 'active' ? !task.done : task.done));

      list.textContent = '';
      visible.forEach((task) => {
        const item = document.createElement('li');
        item.className = 'task-item' + (task.done ? ' is-done' : '');
        item.dataset.id = task.id;

        const label = document.createElement('label');
        label.className = 'task-check';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.done;
        checkbox.dataset.action = 'toggle';
        const text = document.createElement('span');
        text.className = 'task-text';
        text.textContent = task.text;
        label.append(checkbox, text);

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'task-delete';
        remove.dataset.action = 'delete';
        remove.setAttribute('aria-label', 'Delete task: ' + task.text);
        remove.title = 'Delete task';
        remove.innerHTML = TRASH_ICON;

        item.append(label, remove);
        list.append(item);
      });

      const done = tasks.filter((task) => task.done).length;
      const active = tasks.length - done;
      if (countEl) countEl.textContent = active + (active === 1 ? ' active task' : ' active tasks') + ' · ' + done + ' done';
      if (empty) {
        empty.hidden = visible.length !== 0;
        if (tasks.length === 0) empty.textContent = 'No tasks yet. Add one above to get started.';
        else if (filter === 'active') empty.textContent = 'Nothing left to do — every task is ticked off.';
        else empty.textContent = 'No completed tasks yet. Tick one off when it is done.';
      }

      const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
      if (bar) bar.style.transform = 'scaleX(' + (percent / 100) + ')';
      if (progress) {
        progress.setAttribute('aria-valuenow', String(percent));
        progress.setAttribute('aria-valuetext', done + ' of ' + tasks.length + ' tasks done');
      }
      if (clearBtn) clearBtn.disabled = done === 0;
      filterBtns.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = input.value.trim().replace(/\s+/g, ' ');
      if (text.length < 3) {
        errorEl.textContent = 'Write at least 3 characters so the task is clear.';
        input.focus();
        return;
      }
      if (text.length > 80) {
        errorEl.textContent = 'Keep tasks to 80 characters or fewer.';
        input.focus();
        return;
      }
      if (tasks.some((task) => task.text.toLowerCase() === text.toLowerCase())) {
        errorEl.textContent = 'That task is already on your list.';
        input.focus();
        return;
      }
      tasks.unshift({ id: makeId(), text, done: false });
      input.value = '';
      errorEl.textContent = '';
      if (filter === 'done') filter = 'all';
      render();
      save();
      input.focus();
    });

    input.addEventListener('input', () => { errorEl.textContent = ''; });

    // One change listener on the list handles every checkbox (event delegation).
    list.addEventListener('change', (event) => {
      const box = event.target.closest('input[data-action="toggle"]');
      if (!box) return;
      const item = box.closest('.task-item');
      const task = item ? tasks.find((entry) => entry.id === item.dataset.id) : null;
      if (!task) return;
      task.done = box.checked;
      render();
      save();
      const sameBox = list.querySelector('.task-item[data-id="' + task.id + '"] input[data-action="toggle"]');
      if (sameBox) sameBox.focus();
      else {
        const pressed = filterBtns.find((button) => button.dataset.filter === filter);
        if (pressed) pressed.focus();
      }
    });

    list.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action="delete"]');
      if (!button) return;
      const item = button.closest('.task-item');
      if (!item) return;
      tasks = tasks.filter((task) => task.id !== item.dataset.id);
      render();
      save();
      const nextDelete = list.querySelector('button[data-action="delete"]');
      if (nextDelete) nextDelete.focus();
      else input.focus();
    });

    filterBtns.forEach((button) => {
      button.addEventListener('click', () => {
        filter = button.dataset.filter || 'all';
        render();
      });
    });

    clearBtn.addEventListener('click', () => {
      tasks = tasks.filter((task) => !task.done);
      render();
      save();
      input.focus();
    });

    resetBtn.addEventListener('click', () => {
      tasks = starterTasks();
      filter = 'all';
      errorEl.textContent = '';
      render();
      save();
      setStatus('Starter tasks restored and saved.');
    });

    render();
    save();
  }

  /* ------------------------------------------------------------------------
     Chapter 5b — Event flow visualiser (capturing, bubbling, stopPropagation).
     Both capture and bubble listeners are attached to the outer and middle
     divs; each handler ignores calls that do not belong to the chosen mode.
     The button only has one bubble listener, which runs at the target phase
     in either mode.
     ------------------------------------------------------------------------ */
  function initEventFlow() {
    const outer = byId('evOuter');
    const middle = byId('evMiddle');
    const button = byId('evButton');
    const logEl = byId('evLog');
    const explainEl = byId('evExplain');
    const clearBtn = byId('evClear');
    const stopBox = byId('evStop');
    const modeRadios = [...document.querySelectorAll('input[name="evMode"]')];
    if (!outer || !middle || !button || !logEl) return;

    const LABELS = { outer: 'outer div', middle: 'middle div', button: 'button' };
    const zones = { outer, middle, button };
    let entries = [];
    let stopped = false;
    let timer = null;

    function currentMode() {
      const checked = modeRadios.find((radio) => radio.checked);
      return checked ? checked.value : 'bubble';
    }

    function flash(node) {
      node.classList.add('is-fired');
      window.setTimeout(() => node.classList.remove('is-fired'), 420);
    }

    function handleZone(event, name, listenerPhase) {
      // Only the listener that belongs to the selected demonstration mode logs.
      if (name !== 'button' && listenerPhase !== currentMode()) return;
      entries.push({ name, target: name === 'button' });
      flash(zones[name]);
      if (name === 'middle' && stopBox && stopBox.checked) {
        stopped = true;
        event.stopPropagation();
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(renderLog, 0);
    }

    function renderLog() {
      const mode = currentMode();
      logEl.textContent = '';

      if (entries.length === 0) {
        const hint = document.createElement('li');
        hint.className = 'ev-log-empty';
        hint.textContent = 'No event yet. Click the button to trace its path.';
        logEl.append(hint);
      } else {
        entries.forEach((entry, position) => {
          const item = document.createElement('li');
          item.className = 'ev-entry';
          const order = document.createElement('span');
          order.className = 'ev-order';
          order.textContent = String(position + 1);
          const name = document.createElement('strong');
          name.textContent = LABELS[entry.name];
          const phase = document.createElement('span');
          phase.className = 'ev-phase';
          phase.textContent = entry.target ? 'target phase' : (mode === 'capture' ? 'capturing phase' : 'bubbling phase');
          item.append(order, name, phase);
          logEl.append(item);
        });

        if (stopped) {
          const note = document.createElement('li');
          note.className = 'ev-stop';
          note.textContent = mode === 'capture'
            ? 'stopPropagation() ran in the middle div: the event never reached the button.'
            : 'stopPropagation() ran in the middle div: the event never reached the outer div.';
          logEl.append(note);
        }
      }

      if (explainEl) {
        if (entries.length === 0) {
          explainEl.textContent = mode === 'capture'
            ? 'Capture mode selected: listeners run from the outside in (outer div → middle div → button). Click the button to test it.'
            : 'Bubbling mode selected: listeners run from the target outwards (button → middle div → outer div). Click the button to test it.';
        } else if (stopped && mode === 'capture') {
          explainEl.textContent = 'Capturing travels from the outside in. The outer div fired first, then the middle div called stopPropagation() — so the button never received the click.';
        } else if (stopped) {
          explainEl.textContent = 'Bubbling travels from the target outwards. The button fired first, then the middle div called stopPropagation() — so the outer div never received the event.';
        } else if (mode === 'capture') {
          explainEl.textContent = 'Capture listeners run from the outside in: outer div → middle div → button. The button is reached last, at its target phase.';
        } else {
          explainEl.textContent = 'The event starts at the button (target phase) and bubbles outwards: button → middle div → outer div. This default flow is what makes event delegation on a parent element possible.';
        }
      }
    }

    // Registered first: resets the trace before any logging handler runs, because
    // a capture listener on the outer div is reached before every other handler.
    outer.addEventListener('click', () => {
      entries = [];
      stopped = false;
    }, true);

    outer.addEventListener('click', (event) => handleZone(event, 'outer', 'capture'), true);
    outer.addEventListener('click', (event) => handleZone(event, 'outer', 'bubble'), false);
    middle.addEventListener('click', (event) => handleZone(event, 'middle', 'capture'), true);
    middle.addEventListener('click', (event) => handleZone(event, 'middle', 'bubble'), false);
    button.addEventListener('click', (event) => handleZone(event, 'button', 'bubble'), false);

    function resetTrace() {
      entries = [];
      stopped = false;
      renderLog();
    }

    modeRadios.forEach((radio) => radio.addEventListener('change', resetTrace));
    if (stopBox) stopBox.addEventListener('change', resetTrace);
    if (clearBtn) clearBtn.addEventListener('click', resetTrace);

    renderLog();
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
      emerald: { base: '#0e5f48', strong: '#0a4535', soft: '#d9ebe2', name: 'Emerald' },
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

    function updateTokens() {
      const checked = accentInputs.find((input) => input.checked) || accentInputs[0];
      const preset = PRESETS[checked.value] || PRESETS.emerald;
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

      codeEl.textContent = [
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
      ].join('\n');
    }

    accentInputs.forEach((input) => input.addEventListener('change', updateTokens));
    radiusInput.addEventListener('input', updateTokens);
    scaleInput.addEventListener('input', updateTokens);
    resetBtn.addEventListener('click', () => {
      accentInputs.forEach((input) => { input.checked = input.value === 'emerald'; });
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
      { group: 'Projects', title: 'Request Journey', meta: 'Full stack development · live demo', href: 'full-stack.html', keywords: 'request journey full stack api http json server database client fetch validation 400 401 404' },
      { group: 'Projects', title: 'HTML Foundations', meta: 'HTML · tags, forms, tables', href: 'html.html', keywords: 'html foundations workshop booking tags elements attributes forms tables validation labels fieldsets accessibility semantics native ticket' },
      { group: 'Projects', title: 'CSS Lab', meta: 'CSS · 4 live demos', href: 'css.html', keywords: 'css box model specificity flexbox grid design tokens custom properties layout cascade contrast' },
      { group: 'Projects', title: 'Bootstrap Sandbox', meta: 'Bootstrap 5.3 · live demo', href: 'bootstrap.html', keywords: 'bootstrap grid modal tabs accordion dropdown toast tooltip alert dark theme breakpoints responsive' },
      { group: 'Projects', title: 'Revision Planner', meta: 'JavaScript · 2 live demos', href: 'javascript.html', keywords: 'javascript revision planner localstorage event flow bubble capture tasks json storage' },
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
  initDuel();
  initLayoutDemo();
  initTokenLab();
  initBootstrapLab();
  initPlanner();
  initEventFlow();
})();
