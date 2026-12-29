/* Ironguard IT — interactions
   Blueprint Section 6 rules: fast, run-once, reduced-motion aware,
   and nothing may delay a click, hide content, or shift layout. */

(function () {
  'use strict';

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var menu = document.querySelector('.nav-mobile');

  if (toggle && menu) {
    var firstLink = menu.querySelector('a, button');

    function openMenu(fromKeyboard) {
      menu.classList.add('open');
      document.body.classList.add('menu-open'); // lock background scroll
      toggle.setAttribute('aria-expanded', 'true');
      // Keyboard users get focus moved into the menu; touch/mouse users don't
      // see a focus ring jump onto the first link.
      if (firstLink && fromKeyboard) firstLink.focus();
    }
    function closeMenu(returnFocus) {
      menu.classList.remove('open');
      document.body.classList.remove('menu-open');
      toggle.setAttribute('aria-expanded', 'false');
      if (returnFocus) toggle.focus();           // focus returns on close
    }

    toggle.addEventListener('click', function (e) {
      if (menu.classList.contains('open')) closeMenu(e.detail === 0);
      else openMenu(e.detail === 0);   // detail 0 = keyboard activation
    });

    // Close on Escape (keyboard accessible)
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) closeMenu(true);
    });

    // Close after choosing a destination
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu(false);
    });
  }

  /* ---------- Dropdown menus (desktop) and grouped menu (phone) ----------
     Desktop: opens on hover, click/tap or keyboard; Escape and outside clicks close it.
     Phone: each group is a button that expands its links in place. */
  document.documentElement.classList.add('nav-js');
  var navItems = Array.prototype.slice.call(document.querySelectorAll('.nav-desktop .nav-item'));
  var hoverable = window.matchMedia && window.matchMedia('(hover: hover)').matches;

  function setOpen(item, open) {
    item.classList.toggle('open', open);
    var t = item.querySelector('.nav-trigger');
    if (t) t.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function closeAll(except) { navItems.forEach(function (it) { if (it !== except) setOpen(it, false); }); }

  navItems.forEach(function (item) {
    var trigger = item.querySelector('.nav-trigger');
    var timer;
    trigger.addEventListener('click', function () {
      // A mouse click right after hover-open keeps the menu open instead of toggling it shut.
      var open = item.dataset.hover === '1' ? true : !item.classList.contains('open');
      item.dataset.hover = '';
      closeAll(item); setOpen(item, open);
    });
    if (hoverable) {
      item.addEventListener('mouseenter', function () { clearTimeout(timer); closeAll(item); item.dataset.hover = item.classList.contains('open') ? '' : '1'; setOpen(item, true); });
      item.addEventListener('mouseleave', function () { item.dataset.hover = ''; timer = setTimeout(function () { setOpen(item, false); }, 160); });
    }
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && item.classList.contains('open')) { setOpen(item, false); trigger.focus(); }
      if (e.key === 'ArrowDown' && document.activeElement === trigger) {
        e.preventDefault(); setOpen(item, true);
        var first = item.querySelector('.nav-dd a'); if (first) first.focus();
      }
    });
    item.addEventListener('focusout', function (e) {
      if (!item.contains(e.relatedTarget)) setOpen(item, false);
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-item')) closeAll(null);
  });

  Array.prototype.forEach.call(document.querySelectorAll('.mnav-toggle'), function (btn) {
    btn.addEventListener('click', function () {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (panel) panel.hidden = !open;
    });
  });

  /* ---------- Section reveal: 12px upward fade, runs once ---------- */
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealEls = document.querySelectorAll('.reveal');

  if (!reduced && 'IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target); // run once
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    // Content is never hidden when motion is off or IO is unavailable
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Contact form: inline validation + clear confirmation ----------
     NOTE: The primary CTA destination (calendar, form handler, phone, or a
     routed combination) is an open item in the blueprint. Until that is
     decided, submission composes a pre-filled email to the Ironguard inbox
     so the inquiry path works without a backend. Swap the mailto for the
     real handler before launch. */
  var form = document.querySelector('#plan-form');
  if (form) {
    var INBOX = form.getAttribute('data-inbox') || 'contact@ironguardit.com';

    function fieldWrap(input) { return input.closest('.form-field'); }

    function validateField(input) {
      var wrap = fieldWrap(input);
      /* a required text box must hold more than spaces */
      var ok = input.checkValidity() && !(input.required && input.tagName === 'TEXTAREA' && !input.value.trim());
      if (wrap) wrap.classList.toggle('invalid', !ok);
      return ok;
    }

    form.querySelectorAll('input, select, textarea').forEach(function (input) {
      input.addEventListener('change', function () { validateField(input); });
      input.addEventListener('blur', function () { validateField(input); });
      input.addEventListener('input', function () {
        if (fieldWrap(input) && fieldWrap(input).classList.contains('invalid')) {
          validateField(input);
        }
      });
    });

    /* ---------- Who is writing: a prospect or a seller ----------
       One choice at the top of the form, preselected for a prospect, so a
       real inquiry costs no extra click. Someone offering a product or service
       can say so: their note is labelled "[Vendor offer]", is not counted as a
       lead and is not sent to the CRM. The promise to reply within one
       business day is for prospects, so it is hidden for sellers. */
    var isVendor = false;
    var applyPurpose = function () {};
    var purposeSet = null;
    (function () {
      var proof = form.querySelector('.form-proof');
      var set = document.createElement('fieldset');
      purposeSet = set;
      set.className = 'form-purpose';
      set.innerHTML =
        '<legend>I am writing about</legend>' +
        '<div class="form-purpose-options">' +
        '<label><input type="radio" name="purpose" value="support" checked><span>IT support for my company</span></label>' +
        '<label><input type="radio" name="purpose" value="vendor"><span>A product or service I offer</span></label>' +
        '</div>' +
        '<p class="form-purpose-note" role="status"></p>';
      if (proof && proof.parentNode === form) form.insertBefore(set, proof.nextSibling);
      else form.insertBefore(set, form.firstChild);
      function wrapOf(el) { return el ? el.closest('.form-field') : null; }
      var note = set.querySelector('.form-purpose-note');
      var size = form.querySelector('#f-size');
      var driver = form.querySelector('#f-driver');
      var detailsBox = form.querySelector('#f-details');
      var detailsLabel = form.querySelector('label[for="f-details"]');
      var detailsLabelHtml = detailsLabel ? detailsLabel.innerHTML : '';
      /* a seller must say what is offered; the message for that is added once */
      var detailsWrap = wrapOf(detailsBox);
      var offerMsg = null;
      if (detailsWrap) {
        offerMsg = document.createElement('p');
        offerMsg.className = 'error-msg';
        offerMsg.textContent = 'Please say what you are offering.';
        offerMsg.hidden = true;
        detailsWrap.appendChild(offerMsg);
      }
      function apply() {
        var picked = set.querySelector('input[name="purpose"]:checked');
        isVendor = !!picked && picked.value === 'vendor';
        if (proof) proof.hidden = isVendor;
        [size, driver].forEach(function (el) {
          var w = wrapOf(el);
          if (w) { w.hidden = isVendor; w.classList.remove('invalid'); }
        });
        if (size) size.required = !isVendor;
        if (detailsBox) detailsBox.required = isVendor;
        if (offerMsg) offerMsg.hidden = !isVendor;
        if (detailsWrap && !isVendor) detailsWrap.classList.remove('invalid');
        if (detailsLabel) detailsLabel.innerHTML = isVendor ? 'What are you offering?' : detailsLabelHtml;
        note.textContent = isVendor ? 'Thanks. We reply to offers only when there is a fit.' : '';
        /* page text written for prospects (the reply-time promise) is hidden for sellers */
        document.documentElement.classList.toggle('is-seller', isVendor);
      }
      applyPurpose = apply;
      set.addEventListener('change', apply);
      /* after Back the browser can restore the chosen option without a change event */
      window.addEventListener('pageshow', apply);
      apply();
    })();

    var loadedAt = Date.now();

    /* ---------- Bot check (Cloudflare Turnstile) ----------
       The site is static, so the address the form posts to is public, and the
       hidden-field and timing checks only stop bots that use this page.
       Turnstile gives each visitor a one-time token that is sent with the
       inquiry. A small Cloudflare Worker (CHECK_ENDPOINT below) confirms the
       token and labels the inquiry verified or unverified before it is
       emailed. TURNSTILE_SITEKEY is the public site key; the secret key lives
       only on the Worker. With an empty key the form works as before.
       Rule: the check never stops or delays an inquiry beyond a moment. The
       inquiry is sent when the visitor presses the button, with the token if
       there is one and with the reason if there is not. Cloudflare may show
       its own box above the button; ticking it is optional. */
    var TURNSTILE_SITEKEY = '0x4AAAAAAHG6wvUK2B-ZsfGg';
    var ts = { requested: false, failed: false, token: '', interactive: false, widget: null };
    var sending = false;

    function loadBotCheck() {
      if (!TURNSTILE_SITEKEY || ts.requested) return;
      ts.requested = true;
      var submit = form.querySelector('button[type="submit"]');
      if (!submit) { ts.failed = true; return; }
      var box = document.createElement('div');
      box.className = 'form-check';
      submit.parentNode.insertBefore(box, submit);
      window.igTurnstileReady = function () {
        try {
          ts.widget = window.turnstile.render(box, {
            sitekey: TURNSTILE_SITEKEY,
            action: 'contact',
            theme: 'dark',
            /* 'flexible' needs 300px; on narrower forms use the compact box */
            size: box.clientWidth && box.clientWidth < 300 ? 'compact' : 'flexible',
            appearance: 'interaction-only',
            callback: function (token) { ts.token = token; ts.failed = false; ts.interactive = false; },
            'before-interactive-callback': function () { ts.interactive = true; },
            'after-interactive-callback': function () { ts.interactive = false; },
            'expired-callback': function () { ts.token = ''; },
            'unsupported-callback': function () { ts.token = ''; ts.failed = true; },
            'error-callback': function () { ts.token = ''; ts.failed = true; return true; }
          });
        } catch (err) { ts.failed = true; }
      };
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=igTurnstileReady';
      s.async = true;
      s.onerror = function () { ts.failed = true; };
      document.head.appendChild(s);
    }

    /* Load the check only when the visitor starts on the form, so pages where
       nobody uses the form make no request to Cloudflare. */
    form.addEventListener('focusin', loadBotCheck);

    /* Calls done(token, why) at once when the answer is known, and otherwise
       after at most 1.5 seconds. token is '' when there is none; why says so:
       'off' (no key), 'failed' (could not load or errored), 'interactive'
       (Cloudflare showed its box and it was not ticked), 'timeout'. */
    function withBotCheck(done) {
      if (!TURNSTILE_SITEKEY) { done('', 'off'); return; }
      loadBotCheck();
      var waited = 0, finished = false;
      function finish(token, why) { if (finished) return; finished = true; done(token, why); }
      /* A visitor who leaves during the short wait still has the inquiry sent */
      window.addEventListener('pagehide', function () { finish(ts.token, ts.token ? '' : 'left'); });
      (function poll() {
        if (finished) return;
        if (ts.token) { finish(ts.token, ''); return; }
        if (ts.failed) { finish('', 'failed'); return; }
        if (ts.interactive) { finish('', 'interactive'); return; }
        if (waited >= 1500) { finish('', 'timeout'); return; }
        waited += 150;
        setTimeout(poll, 150);
      })();
    }

    function onSubmit(e) {
      e.preventDefault();
      applyPurpose();   /* read the choice as it is shown now */

      /* Spam protection: hidden honeypot field + minimum-time gate.
         Bots that fill every field or submit instantly get a silent success. */
      var honeypot = form.querySelector('[name="website"]');
      var tooFast = (Date.now() - loadedAt) < 3000;
      var isSpam = (honeypot && honeypot.value !== '') || tooFast;

      var allValid = true;
      var firstInvalid = null;
      form.querySelectorAll('input:not([name="website"]), select, textarea').forEach(function (input) {
        if (input.closest('[hidden]')) return;   /* fields hidden for sellers are not required */
        if (!validateField(input)) {
          allValid = false;
          if (!firstInvalid) firstInvalid = input;
        }
      });

      if (!allValid) {
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var name, email, size, driver, details, interest;
      function collect() {
        name = form.querySelector('#f-name').value.trim();
        email = form.querySelector('#f-email').value.trim();
        size = (!isVendor && form.querySelector('#f-size')) ? form.querySelector('#f-size').value : '';
        driver = (!isVendor && form.querySelector('#f-driver')) ? form.querySelector('#f-driver').value : '';
        details = form.querySelector('#f-details') ? form.querySelector('#f-details').value.trim() : '';
        /* Campaign landing pages mark what the visitor asked for (data-interest).
           It travels in the details text so the existing email flow needs no change. */
        interest = form.getAttribute('data-interest') || '';
        if (interest && !isVendor) { details = '[Interest: ' + interest + '] ' + details; }
        /* Carry the first-touch source in the same text, so the inquiry email
           (and anything that reads it) knows which campaign produced the lead. */
        try {
          var src = JSON.parse(sessionStorage.getItem('ig_attr') || '{}');
          if (src.utm_source || src.utm_campaign) {
            details = '[Source: ' + (src.utm_source || '-') + ' / ' + (src.utm_medium || '-') + ' / ' + (src.utm_campaign || '-') + ' | landed on ' + (src.landing || '-') + '] ' + details;
          }
        } catch (e3) { /* attribution is best effort */ }
        /* last, so the seller marker is always the first thing in the text */
        if (isVendor) { details = '[Vendor offer] ' + details; }
      }
      collect();

      /* Submission posts to a Power Automate flow that emails the inquiry.
         Spam (honeypot/too-fast) gets the same thank-you without a send.
         If the endpoint is unreachable, fall back to the mailto draft so
         no inquiry is ever silently dropped. */
      /* CHECK_ENDPOINT is a small Cloudflare Worker that confirms the bot-check
         token, labels the inquiry verified or unverified, and passes it to the
         flow. If it cannot be reached, is slow or answers with an error, the
         inquiry goes straight to the flow as before, labelled "sent directly". */
      var CHECK_ENDPOINT = 'https://forms.ironguardit.com/';
      var ENDPOINT = 'https://default579ee38616f74687a68658259001b2.ee.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/07/workflows/35676cc09af445cc99e87d829a618ee4/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=VXwfeCbA_oX56ZxP-PLXvHfeexLxeQKATzv-wOsykPY';

      function showThanks(viaEmailDraft) {
        try { if (ts.widget !== null && window.turnstile) window.turnstile.remove(ts.widget); } catch (e4) {}
        var prefix = document.querySelector('.article-body') ? '../' : '';
        if (isVendor) {
          form.innerHTML =
            '<h3 style="color: var(--white); font-family: var(--font-head); font-size: 22px; margin-bottom: 12px;">Got it' +
            (name ? ', ' + name.split(' ')[0] : '') + '.</h3>' +
            '<p style="color: #ccd3d9;">' + (viaEmailDraft
              ? 'Your email draft is open and ready to send. '
              : 'Your note is in. ') +
            'We reply to offers only when there is a fit.</p>' +
            '<p style="color: #ccd3d9; margin-top: 12px;">Looking for IT support instead? Email <a href="mailto:' + INBOX + '" style="color: var(--trust-light);">' + INBOX + '</a>.</p>';
          form.setAttribute('aria-live', 'polite');
          return;
        }
        form.innerHTML =
          '<h3 style="color: var(--white); font-family: var(--font-head); font-size: 22px; margin-bottom: 12px;">Got it' +
          (name ? ', ' + name.split(' ')[0] : '') + '.</h3>' +
          '<p style="color: #ccd3d9;">' + (viaEmailDraft
            ? 'Your email draft is open and ready to send. '
            : 'Your inquiry is in — ') +
          'A real person reads every inquiry, and we reply within one business day — no sales queue, no drip campaign.</p>' +
          '<p style="margin-top: 16px;"><a class="btn btn-primary" href="https://bookings.cloud.microsoft/book/IronguardITFreeConsultation@Ironguardit.com/?ismsaljsauthenabled" target="_blank" rel="noopener">Pick a time now &mdash; schedule online</a></p>' +
          '<p style="margin-top: 12px;"><a href="' + prefix + 'thank-you.html" style="color: var(--trust-light);">What happens next &rarr;</a></p>';
        form.setAttribute('aria-live', 'polite');
      }

      function trackLead(method) {
        /* a seller's note is not a lead: one plain event, no lead or Ads conversion */
        if (isVendor) {
          if (typeof window.gtag === 'function') window.gtag('event', 'vendor_offer', { page: location.pathname });
          return;
        }
        /* GA4 form_submit + Google Ads "Submit lead form" conversion.
           This is the ONLY place the Ads lead conversion is sent.
           Never called on the spam path — only real submissions count. */
        if (typeof window.gtag === 'function') {
          window.gtag('event', 'form_submit', { form_destination: method, page: location.pathname });
          /* Sent only while Google Ads is switched on in analytics.js. */
          if (window.IG_ADS_ENABLED) {
            window.gtag('event', 'conversion', {
              send_to: 'AW-18483507018/HXECCJbj-4odEMrez-1E',
              value: 1.0,
              currency: 'USD'
            });
          }
        }
      }

      function mailtoFallback() {
        trackLead('mailto_fallback');
        var subject = 'Ironguard inquiry — ' + (email.split('@')[1] || name);
        var body =
          'Name: ' + name + '\n' +
          'Work email: ' + email + '\n' +
          'Company size: ' + size + '\n' +
          (driver ? 'What is driving this: ' + driver + '\n' : '') +
          (details ? '\nWhat needs an owner:\n' + details + '\n' : '');
        if (isVendor) {
          subject = 'Vendor offer \u2014 ' + (email.split('@')[1] || name);
          body = 'Name: ' + name + '\n' + 'Email: ' + email + '\n' + '\nWhat is offered:\n' + details + '\n';
        }
        window.location.href =
          'mailto:' + INBOX +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(body);
        showThanks(true);
      }

      /* Tell HubSpot who this visitor is, so the inquiry is tied to their page
         history. Real submissions only; no-op if the HubSpot script is absent. */
      function identifyInHubSpot() {
        if (isVendor) return;   /* sellers are not added to the CRM as leads */
        try {
          var attr = {};
          try { attr = JSON.parse(sessionStorage.getItem('ig_attr') || '{}'); } catch (e2) {}
          var _hsq = window._hsq = window._hsq || [];
          _hsq.push(['identify', {
            email: email,
            firstname: name.split(' ')[0] || '',
            lastname: name.split(' ').slice(1).join(' '),
            company_size: size,
            inquiry_driver: driver,
            service_interest: interest,
            conversion_page: location.pathname,
            first_touch_source: attr.utm_source || '',
            first_touch_medium: attr.utm_medium || '',
            first_touch_campaign: attr.utm_campaign || '',
            first_touch_landing_page: attr.landing || ''
          }]);
          _hsq.push(['trackPageView']);
        } catch (e) { /* best effort */ }
      }

      if (isSpam) { showThanks(false); return; }
      if (sending) return;
      sending = true;
      if (purposeSet) purposeSet.disabled = true;   /* the choice cannot change mid-send */

      var sendBtn = form.querySelector('button[type="submit"]');
      var statusEl = form.querySelector('.form-status');
      if (sendBtn) sendBtn.disabled = true;
      if (statusEl) statusEl.textContent = 'Sending\u2026';

      /* The inquiry always goes to the flow, with the values as they were when
         the button was pressed. Without a token it carries the reason, so the
         flow can flag it instead of dropping it. Only if the flow cannot be
         reached does the visitor get the email draft. */
      withBotCheck(function (token, why) {
        identifyInHubSpot();
        function build(text) {
          return JSON.stringify({
            name: name, email: email, size: size,
            driver: driver, details: text, page: location.pathname,
            attribution: (function () {
              try { return JSON.parse(sessionStorage.getItem('ig_attr') || '{}'); }
              catch (e) { return {}; }
            })(),
            turnstileToken: token || '',
            botCheck: token ? 'token' : (why || 'none')
          });
        }
        /* keepalive lets the send finish if the visitor leaves. Browsers allow
           about 64 KB of such sends in total, and a failed first try still
           counts, so two copies must fit: longer messages go without it. */
        function post(url, payload, ms) {
          var small = true;
          try { small = new Blob([payload]).size < 30000; } catch (e5) { small = payload.length < 10000; }
          var opts = { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: small, body: payload };
          var timer = null;
          try {
            if (ms && window.AbortController) {
              var ac = new AbortController();
              opts.signal = ac.signal;
              timer = setTimeout(function () { try { ac.abort(); } catch (e7) {} }, ms);
            }
          } catch (e6) {}
          return fetch(url, opts).then(function (res) {
            if (timer) clearTimeout(timer);
            if (!res.ok) throw new Error('status ' + res.status);
            return res;
          }, function (err) { if (timer) clearTimeout(timer); throw err; });
        }
        /* The same short reference goes in both copies, so if a slow first
           try and the direct send both arrive, the two are seen to be one. */
        var ref = '';
        try { ref = Math.random().toString(36).slice(2, 8); } catch (e8) {}
        var tail = ref ? '\n(ref ' + ref + ')' : '';
        var first = CHECK_ENDPOINT
          ? post(CHECK_ENDPOINT, build(details + tail), 12000)
          : Promise.reject(new Error('no check'));
        first.catch(function () {
          return post(ENDPOINT, build('[Unverified: sent directly] ' + details + tail));
                }).then(function () { trackLead('power_automate'); showThanks(false); })
          .catch(function () { mailtoFallback(); });
      });
    }
    form.addEventListener('submit', onSubmit);
    /* A seller's note must not be picked up as a lead by the other scripts that
       listen to this form (the CRM's form capture, the analytics submit count).
       This runs before them, stops them for sellers only, and sends the note. */
    document.addEventListener('submit', function (e) {
      if (e.target !== form) return;
      applyPurpose();
      if (!isVendor) return;
      e.stopImmediatePropagation();
      onSubmit(e);
    }, true);
  }

  /* ---------- First-touch attribution (for CRM lead records) ---------- */
  try {
    if (!sessionStorage.getItem('ig_attr')) {
      var q = new URLSearchParams(location.search);
      var attr = {
        utm_source: q.get('utm_source') || '',
        utm_medium: q.get('utm_medium') || '',
        utm_campaign: q.get('utm_campaign') || '',
        utm_term: q.get('utm_term') || '',
        gclid: q.get('gclid') || '',
        referrer: document.referrer || '',
        landing: location.pathname
      };
      sessionStorage.setItem('ig_attr', JSON.stringify(attr));
    }
  } catch (e) { /* storage blocked: attribution is best-effort */ }

  /* ---------- Phone bottom bar: step aside while the page's own buttons show ----------
     While a block of the page's own action buttons is on screen (the hero,
     the closing call to action), the bar is tucked away so it neither doubles
     "Book a Meeting" nor covers the button beneath. On the two pages whose
     hero has no booking button, booking is in the menu while the hero shows. */
  var stickyBar = document.querySelector('.sticky-bar');
  var actionBlocks = [].slice.call(document.querySelectorAll('.hero-actions'));
  if (stickyBar && actionBlocks.length && 'IntersectionObserver' in window) {
    var seen = [];
    var first = true;
    var placeBar = function () {
      /* never tuck the bar away from under keyboard focus (a tap or click does not count) */
      var keyboardFocus = false;
      try { keyboardFocus = !!stickyBar.querySelector(':focus-visible'); }
      catch (e) { keyboardFocus = stickyBar.contains(document.activeElement); }
      var away = seen.length > 0 && !keyboardFocus;
      stickyBar.classList.toggle('is-away', away);
    };
    var barObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var i = seen.indexOf(en.target);
        if (en.isIntersecting && i === -1) seen.push(en.target);
        if (!en.isIntersecting && i !== -1) seen.splice(i, 1);
      });
      /* on the first reading the bar takes its place without sliding */
      if (first) { stickyBar.classList.add('no-slide'); }
      placeBar();
      if (first) {
        first = false;
        setTimeout(function () { stickyBar.classList.remove('no-slide'); }, 60);
      }
    }, { threshold: 0, rootMargin: '-80px 0px 0px 0px' });   /* any part of the block showing counts; the fixed header covers the top 80px */
    actionBlocks.forEach(function (el) { barObserver.observe(el); });
    stickyBar.addEventListener('focusout', function () { setTimeout(placeBar, 0); });
  }

  /* ---------- Footer year ---------- */
  var yearEl = document.querySelector('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
