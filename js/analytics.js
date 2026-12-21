/* Ironguard IT — conversion event stub.
   Pushes events into window.dataLayer so a tag manager or GA4 gtag snippet can
   consume them the day one is added. Collects no personal information —
   only which controls were used, on which page (blueprint: track CTA clicks,
   form starts, form submissions, and phone/email clicks; nothing sensitive). */

(function () {
  'use strict';

  window.dataLayer = window.dataLayer || [];

  /* Google Ads conversion plumbing. The gtag loader (GA4, G-PZR9WW3QEG) is on
     every page; registering the Ads account here lets the same loader deliver
     Ads conversions without touching each page. */
  var ADS_ID = 'AW-18483507018';
  /* The "Submit lead form" conversion (label HXECCJbj-4odEMrez-1E) is sent from
     main.js only, after the contact form is accepted. */
  /* Google Ads is paused (November 2026), so its tag is not loaded: it added
     about 65 KB of script and a third-party cookie to every page for nothing.
     Set ADS_ENABLED to true before any campaign runs again. */
  var ADS_ENABLED = false;
  window.IG_ADS_ENABLED = ADS_ENABLED;
  if (ADS_ENABLED && typeof window.gtag === 'function') {
    window.gtag('config', ADS_ID);
  }

  /* HubSpot tracking code (portal 246960342, the CRM of record). It lets HubSpot
     show which pages a known contact viewed and where visitors come from.
     Not loaded when the browser sends Global Privacy Control. */
  /* Starting the form is a tap or a key press, so the tracker is loaded before
     any inquiry is sent and the inquiry stays tied to the visit. */
  function loadHubSpot() {
    if (navigator.globalPrivacyControl || document.getElementById('hs-script-loader')) return;
    var hs = document.createElement('script');
    hs.id = 'hs-script-loader';
    hs.async = true;
    hs.defer = true;
    hs.src = 'https://js-na2.hs-scripts.com/246960342.js';
    document.head.appendChild(hs);
  }
  window.IG_loadHubSpot = loadHubSpot;
  /* Google tag loader (GA4). The small inline snippet in each page's head queues
     the page view; this fetches the tag itself. */
  function loadGoogleTag() {
    if (document.getElementById('gtag-loader')) return;
    var g = document.createElement('script');
    g.id = 'gtag-loader';
    g.async = true;
    g.src = 'https://www.googletagmanager.com/gtag/js?id=G-PZR9WW3QEG';
    document.head.appendChild(g);
  }

  /* Both tags load on the visitor's first tap, key press or scroll, or five
     seconds after the page has finished loading, whichever comes first. They
     were measured (Dec 21 2026) as the only scripts that hold up the page while
     it starts; nothing the visitor sees depends on them. */
  var tagsLoaded = false;
  var FIRST = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
  function loadTags() {
    if (tagsLoaded) return;
    tagsLoaded = true;
    FIRST.forEach(function (t) { window.removeEventListener(t, loadTags, true); });
    loadGoogleTag();
    loadHubSpot();
  }
  window.IG_loadTags = loadTags;
  FIRST.forEach(function (t) { window.addEventListener(t, loadTags, { capture: true, passive: true }); });
  var later = function () { setTimeout(loadTags, 5000); };
  if (document.readyState === 'complete') { later(); } else { window.addEventListener('load', later); }

  function track(event, params) {
    var payload = Object.assign({ page: location.pathname }, params || {});
    /* gtag (GA4) is the live pipeline; the dataLayer object push remains for a
       future tag manager. Both fire so neither integration starves the other. */
    if (typeof window.gtag === 'function') {
      window.gtag('event', event, payload);
    }
    window.dataLayer.push(Object.assign({ event: event }, payload));
  }

  // CTA, mailto, and tel clicks
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('outlook.office.com/book') !== -1 || href.indexOf('bookings.cloud.microsoft') !== -1) {
      /* A click on a booking link is intent, not a lead: it goes to GA4 only.
         It must never be sent to Google Ads as a conversion — the scheduler
         is on another domain, so a click says nothing about a booking. */
      track('booking_click', { label: a.textContent.trim() });
    } else if (a.classList.contains('btn')) {
      track('cta_click', { label: a.textContent.trim(), href: href });
    } else if (href.indexOf('mailto:') === 0) {
      track('email_click', { href: href });
    } else if (href.indexOf('tel:') === 0) {
      track('phone_click', { href: href });
    } else if (a.closest('.proof-links')) {
      /* Case-study links beside pricing and the contact form (GA4 only). */
      track('proof_click', { label: ((a.querySelector('.tag') || a).textContent || '').trim(), href: href });
    }
  });

  // Form start (first input) and submit attempts
  var form = document.querySelector('#plan-form');
  if (form) {
    var started = false;
    form.addEventListener('input', function () {
      if (!started) { started = true; loadHubSpot(); track('form_start'); }
    });
    form.addEventListener('submit', function () {
      track('form_submit');
    });
  }
})();
