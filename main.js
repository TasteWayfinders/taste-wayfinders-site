// ---------- Meta Pixel (single install point: main.js is loaded once on every page) ----------
// Tracks PageView on load, Lead after a confirmed form submission, and Contact when a
// visitor taps a WhatsApp / phone / email link. No form fields or personal data are sent.
(function () {
  if (window.__twfPixelLoaded) return; // never initialise twice
  window.__twfPixelLoaded = true;
  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window, document,'script',
  'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', '1764990068113578');
  fbq('track', 'PageView');

  // Contact: WhatsApp, phone and email links (event delegation also covers the chat widget's
  // dynamically-added "Talk to a real person" link).
  document.addEventListener('click', function (e) {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || typeof window.fbq !== 'function') return;
    const href = (a.getAttribute('href') || '').toLowerCase();
    let method = null;
    if (href.indexOf('wa.me/') !== -1 || href.indexOf('api.whatsapp.com') !== -1) method = 'whatsapp';
    else if (href.indexOf('tel:') === 0) method = 'phone';
    else if (href.indexOf('mailto:') === 0) method = 'email';
    if (method) window.fbq('track', 'Contact', { content_name: method });
  });
})();

// ---------- Header scroll state ----------
const header = document.getElementById('siteHeader');
if (header) {
  const onScroll = () => {
    if (window.scrollY > 40) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
  };
  document.addEventListener('scroll', onScroll);
  onScroll();
}

// ---------- Mobile menu ----------
const burger = document.getElementById('burger');
const mobileMenu = document.getElementById('mobileMenu');
const mobileMenuClose = document.getElementById('mobileMenuClose');
if (burger && mobileMenu) {
  function closeMenu() {
    burger.classList.remove('open');
    mobileMenu.classList.remove('open');
  }
  burger.addEventListener('click', () => {
    burger.classList.toggle('open');
    mobileMenu.classList.toggle('open');
  });
  if (mobileMenuClose) mobileMenuClose.addEventListener('click', closeMenu);
  mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));

  // Swipe up to close (menu slides down from the top, so swiping up dismisses it)
  let touchStartY = 0;
  mobileMenu.addEventListener('touchstart', (e) => {
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  mobileMenu.addEventListener('touchend', (e) => {
    const deltaY = e.changedTouches[0].clientY - touchStartY;
    if (deltaY < -60) closeMenu(); // swiped up at least 60px
  }, { passive: true });
}

// ---------- Scroll reveal ----------
const revealEls = document.querySelectorAll('.reveal');
if (revealEls.length) {
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach(el => io.observe(el));
    // Safety net: force-reveal everything after 2.5s in case of any edge case
    setTimeout(() => revealEls.forEach(el => el.classList.add('in')), 2500);
  } else {
    // Fallback for browsers without IntersectionObserver: just show content
    revealEls.forEach(el => el.classList.add('in'));
  }
}

// ---------- Reusable Netlify Forms AJAX submit ----------
// Usage: wireUpForm('contactForm', { successMessage: '...', onSuccess: (formData) => {} })
function wireUpForm(formId, opts) {
  opts = opts || {};
  const form = document.getElementById(formId);
  if (!form) return;
  const status = form.querySelector('.form-status');
  const submitBtn = form.querySelector('button[type="submit"]');

  function encodeFormData(data) {
    return Object.keys(data)
      .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(data[key]))
      .join('&');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (form.checkValidity && !form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const formData = Object.fromEntries(new FormData(form).entries());
    if (submitBtn) submitBtn.disabled = true;
    if (status) status.textContent = 'Sending…';

    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: encodeFormData(formData)
    })
      .then((res) => {
        if (!res.ok) throw new Error('Form not registered by Netlify yet');
        // Meta Pixel: Lead fires only here, after the server confirmed the submission.
        // Only the form's id is sent (e.g. "applyForm") — never any field values.
        if (typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: formId });
        if (status) status.textContent = opts.successMessage || "Thanks — we've received this. We'll be in touch soon.";
        form.reset();
        // Pass the submitted data along, in case the caller needs it after reset()
        // (e.g. to also save it somewhere else, like Airtable).
        if (opts.onSuccess) opts.onSuccess(formData);
      })
      .catch(() => {
        if (status) status.textContent = 'Something went wrong. Please email us directly at info@tastetravels.net.';
      })
      .finally(() => {
        if (submitBtn) submitBtn.disabled = false;
      });
  });
}

// ---------- Prefill "Apply Now" service field from URL, e.g. apply.html?service=UK+Tourist+Visa ----------
function prefillServiceFromQuery(selectId) {
  const params = new URLSearchParams(window.location.search);
  const service = params.get('service');
  const select = document.getElementById(selectId);
  const heading = document.getElementById('applyHeading');
  if (service) {
    if (heading) heading.textContent = 'Apply — ' + service;
    if (select) {
      let found = false;
      for (const opt of select.options) {
        if (opt.value === service) { opt.selected = true; found = true; break; }
      }
      if (!found) {
        const opt = document.createElement('option');
        opt.value = service;
        opt.textContent = service;
        opt.selected = true;
        select.insertBefore(opt, select.firstChild);
      }
    }
  }
}

// ---------- Motivational slideshow ----------
function initSlideshow() {
  const wrap = document.querySelector('.motiv-slideshow');
  if (!wrap) return;
  const slides = wrap.querySelectorAll('.motiv-slide');
  const dotsWrap = wrap.querySelector('.motiv-dots');
  let current = 0;
  let timer;

  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    if (i === 0) dot.classList.add('active');
    dot.setAttribute('aria-label', 'Go to slide ' + (i + 1));
    dot.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(dot);
  });
  const dots = dotsWrap.querySelectorAll('button');

  function goTo(i) {
    slides[current].classList.remove('active');
    dots[current].classList.remove('active');
    current = (i + slides.length) % slides.length;
    slides[current].classList.add('active');
    dots[current].classList.add('active');
  }
  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }
  function startTimer() { timer = setInterval(next, 5500); }
  function stopTimer() { clearInterval(timer); }

  const nextBtn = wrap.querySelector('.motiv-arrow.next');
  const prevBtn = wrap.querySelector('.motiv-arrow.prev');
  if (nextBtn) nextBtn.addEventListener('click', () => { next(); stopTimer(); startTimer(); });
  if (prevBtn) prevBtn.addEventListener('click', () => { prev(); stopTimer(); startTimer(); });

  wrap.addEventListener('mouseenter', stopTimer);
  wrap.addEventListener('mouseleave', startTimer);

  startTimer();
}
document.addEventListener('DOMContentLoaded', initSlideshow);

// ---------- Site-wide nav login state ----------
// This is the ONLY place netlifyIdentity.init() should be called — pages can
// hook into login/logout via window.onIdentityLogin / window.onIdentityLogout.
function initNavAuthState() {
  // Netlify's "Pretty URLs" strips ".html" from links at deploy time, so a link
  // written as href="account.html" in the source can render live as href="/account".
  // Matching on the raw href string breaks the moment that happens — so instead we
  // resolve each link to its real path and compare against both possible forms.
  function isAccountLink(a) {
    try {
      const path = new URL(a.getAttribute('href'), window.location.origin).pathname;
      return path === '/account' || path === '/account.html';
    } catch (e) {
      return false;
    }
  }
  const loginLinks = Array.from(document.querySelectorAll('.nav-cta a, .mobile-menu a')).filter(isAccountLink);

  function labelFor(user) {
    return (user.user_metadata && user.user_metadata.full_name) ? user.user_metadata.full_name.split(' ')[0] : user.email;
  }
  function applyLoggedIn(user) {
    loginLinks.forEach(a => { a.textContent = labelFor(user); });
    if (typeof window.onIdentityLogin === 'function') window.onIdentityLogin(user);
  }
  function applyLoggedOut() {
    loginLinks.forEach(a => { a.textContent = 'Log in'; });
    if (typeof window.onIdentityLogout === 'function') window.onIdentityLogout();
  }

  if (typeof netlifyIdentity === 'undefined') {
    if (typeof window.onIdentityUnavailable === 'function') window.onIdentityUnavailable();
    return;
  }

  // Instant check so the nav doesn't flash "Log in" while the network round-trip
  // to confirm the session is still in flight.
  let sourcedFromCache = false;
  try {
    const cached = JSON.parse(localStorage.getItem('gotrue.user'));
    if (cached && cached.email) { applyLoggedIn(cached); sourcedFromCache = true; }
  } catch (e) { /* no cached session, that's fine */ }

  netlifyIdentity.on('init', user => {
    if (user) applyLoggedIn(user);
    else if (!sourcedFromCache) applyLoggedOut();
    // If we already showed a cached session, don't let an inconclusive server
    // check silently revert it — an explicit 'logout' event will still update the nav.
  });
  netlifyIdentity.on('login', user => { applyLoggedIn(user); netlifyIdentity.close(); });
  netlifyIdentity.on('logout', () => applyLoggedOut());
  netlifyIdentity.init();
}
document.addEventListener('DOMContentLoaded', initNavAuthState);

// ---------- Chat assistant widget ----------
// Guided-topics assistant: tap a question for a pre-written answer, or type
// your own and we match it against the same topics by keyword. No AI model
// behind this — it's intentionally simple and honest about what it can do,
// with "Talk to a real person" always one tap away on WhatsApp.
(function () {
  const TOPICS = [
    {
      keywords: ['start', 'apply', 'begin', 'application'],
      q: 'How do I start my application?',
      a: "Head to our Apply page and tell us your destination and the service you need — we'll follow up with next steps within one business day.",
      cta: { label: 'Go to Apply page', href: 'apply.html' }
    },
    {
      keywords: ['document', 'documents', 'paperwork', 'passport'],
      q: 'What documents do I need?',
      a: "It depends on your visa type, but most applications need a valid passport, proof of funds, and supporting documents like an invitation or admission letter. We'll send you the exact checklist once we know your destination."
    },
    {
      keywords: ['time', 'long', 'how long', 'processing', 'wait'],
      q: 'How long does the process take?',
      a: 'Processing times vary by country and service — anywhere from a few days to a few weeks. Well give you a realistic timeline during your consultation.'
    },
    {
      keywords: ['country', 'countries', 'uk', 'canada', 'schengen', 'cover'],
      q: 'Which countries do you cover?',
      a: 'We regularly help with the UK, Canada, Schengen countries, and relocation-by-investment programmes — plus general travel planning almost anywhere.'
    },
    {
      keywords: ['not sure', 'decided', "don't know", 'unsure', 'options'],
      q: "What if I haven't decided yet?",
      a: "That's completely fine — tell us your situation on our Apply page and we'll help you figure out the right path.",
      cta: { label: 'Tell us your situation', href: 'apply.html' }
    },
    {
      keywords: ['price', 'cost', 'fee', 'fees', 'much', 'pay'],
      q: 'How much does it cost?',
      a: "Our visa consultation is ₦20,000 for a one-on-one session. Professional processing fees depend on your case and are quoted after your consultation, so you always know the cost before you commit.",
      cta: { label: 'Book a consultation', href: 'consultation.html' }
    }
  ];

  const WHATSAPP_URL = 'https://wa.me/2349152395723';

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function buildWidget() {
    const bubble = document.createElement('button');
    bubble.className = 'twf-chat-bubble';
    bubble.setAttribute('aria-label', 'Open chat assistant');
    bubble.innerHTML =
      '<svg class="twf-chat-open-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>' +
      '<svg class="twf-chat-close-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

    const panel = document.createElement('div');
    panel.className = 'twf-chat-panel';
    panel.innerHTML =
      '<div class="twf-chat-head">' +
        '<strong>Taste Wayfinders Assistant</strong>' +
        '<span>Automated \u00b7 usually replies instantly</span>' +
      '</div>' +
      '<div class="twf-chat-body" id="twfChatBody">' +
        '<div class="twf-chat-msg">Hi! I\'m the Taste Wayfinders assistant. Ask me a question, or tap a topic below.</div>' +
        '<div class="twf-chat-topics" id="twfChatTopics"></div>' +
      '</div>' +
      '<a href="' + WHATSAPP_URL + '" target="_blank" rel="noopener" class="twf-chat-human">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' +
        'Talk to a real person' +
      '</a>' +
      '<div class="twf-chat-input-row">' +
        '<input type="text" id="twfChatInput" placeholder="Ask a question…" autocomplete="off">' +
        '<button id="twfChatSend" aria-label="Send">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' +
        '</button>' +
      '</div>';

    document.body.appendChild(panel);
    document.body.appendChild(bubble);

    const topicsWrap = panel.querySelector('#twfChatTopics');
    TOPICS.forEach(function (t) {
      const btn = document.createElement('button');
      btn.textContent = t.q;
      btn.addEventListener('click', function () { askTopic(t); });
      topicsWrap.appendChild(btn);
    });

    bubble.addEventListener('click', function () {
      const isOpen = panel.classList.toggle('open');
      bubble.classList.toggle('open', isOpen);
      bubble.setAttribute('aria-label', isOpen ? 'Close chat assistant' : 'Open chat assistant');
    });

    const body = panel.querySelector('#twfChatBody');
    const input = panel.querySelector('#twfChatInput');
    const sendBtn = panel.querySelector('#twfChatSend');

    function addMessage(text, isUser, cta) {
      const msg = document.createElement('div');
      msg.className = 'twf-chat-msg' + (isUser ? ' twf-user' : '');
      msg.innerHTML = escapeHtml(text);
      if (cta) {
        const link = document.createElement('a');
        link.href = cta.href;
        link.textContent = cta.label + ' \u2192';
        link.style.cssText = 'display:inline-block;margin-top:8px;font-weight:700;color:var(--violet);text-decoration:none;';
        msg.appendChild(document.createElement('br'));
        msg.appendChild(link);
      }
      body.appendChild(msg);
      body.scrollTop = body.scrollHeight;
    }

    function askTopic(t) {
      addMessage(t.q, true);
      setTimeout(function () { addMessage(t.a, false, t.cta); }, 300);
    }

    function handleFreeText() {
      const value = input.value.trim();
      if (!value) return;
      addMessage(value, true);
      input.value = '';
      const lower = value.toLowerCase();
      const match = TOPICS.find(function (t) {
        return t.keywords.some(function (k) { return lower.indexOf(k) !== -1; });
      });
      setTimeout(function () {
        if (match) {
          addMessage(match.a, false, match.cta);
        } else {
          addMessage(
            "I'm not totally sure on that one — tap \u201cTalk to a real person\u201d above and our team will help directly.",
            false
          );
        }
      }, 300);
    }

    sendBtn.addEventListener('click', handleFreeText);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') handleFreeText();
    });
  }

  document.addEventListener('DOMContentLoaded', buildWidget);
})();

// ---------- WhatsApp button + consultation links (added site-wide) ----------
(function () {
  function init() {
    if (document.getElementById('twfWaFloat')) return;
    var topic = (document.title || '').split('|')[0].trim() || 'your services';
    var msg = encodeURIComponent('Hello Taste Wayfinders, I would like to ask about: ' + topic);
    var st = document.createElement('style');
    st.textContent = '#twfWaFloat{position:fixed;left:16px;bottom:18px;z-index:9998;display:flex;align-items:center;gap:8px;background:#25D366;color:#fff;text-decoration:none;font:600 14px "Plus Jakarta Sans",sans-serif;padding:11px 16px 11px 12px;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,.25)}#twfWaFloat:hover{filter:brightness(.95)}#twfWaFloat svg{width:24px;height:24px}@media(max-width:560px){#twfWaFloat span{display:none}#twfWaFloat{padding:12px}}';
    document.head.appendChild(st);
    var a = document.createElement('a');
    a.id = 'twfWaFloat';
    a.href = 'https://wa.me/2349152395723?text=' + msg;
    a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', 'Chat with us on WhatsApp');
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 01-12.400 7.400L3 20.500l1.700-5.400A8.500 8.500 0 1121 11.500z"/><path d="M9 8.500c.3 2.600 2.900 5.200 5.600 5.700l1.400-1.300-2-1-.8.800c-1-.4-2-1.400-2.400-2.400l.8-.8-1-2z" fill="#fff" stroke="none"/></svg><span>Chat on WhatsApp</span>';
    document.body.appendChild(a);

    function addLink(container) {
      if (!container || container.querySelector('a[href="consultation.html"]')) return;
      var l = document.createElement('a');
      l.href = 'consultation.html'; l.textContent = 'Book a Consultation';
      var anchor = container.querySelector('a[href$="#contact"]');
      container.insertBefore(l, anchor || null);
    }
    addLink(document.querySelector('.nav-links'));
    addLink(document.getElementById('mobileMenu'));
    var fl = document.querySelector('.footer-col ul');
    if (fl && !fl.querySelector('a[href="consultation.html"]')) {
      [['consultation.html', 'Book a Consultation'], ['eligibility.html', 'Free Visa Readiness Check'], ['checklists.html', 'Document Checklists'], ['results.html', 'Recent Approvals'], ['guides.html', 'Visa Guides'], ['citizenship.html', 'Grenada Citizenship']].forEach(function (x) {
        var li = document.createElement('li');
        li.innerHTML = '<a href="' + x[0] + '">' + x[1] + '</a>';
        fl.appendChild(li);
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

(function(){ try{ function fix(){ document.querySelectorAll('.footer-bottom a').forEach(function(a){ var t=(a.textContent||'').trim(); if(t==='Privacy Policy') a.setAttribute('href','privacy.html'); else if(t==='Terms') a.setAttribute('href','terms.html'); }); } if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',fix); else fix(); }catch(e){} })();


/* FESTIVE: seasonal sparkles and greeting (1 Dec to 6 Jan) */
(function () {
  try {
    var n = new Date(), m = n.getMonth(), d = n.getDate();
    var nowT = Date.now();
    if (nowT < 1796079600000 || nowT >= 1799190000000) return;
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var path = location.pathname;
    function init() {
      if (document.getElementById('twfFest') || document.getElementById('twfGreet')) return;
      if (!calm) {
        var w = document.createElement('div');
        w.id = 'twfFest';
        w.setAttribute('aria-hidden', 'true');
        for (var i = 0; i < 26; i++) {
          var s = document.createElement('i');
          var z = 3 + Math.random() * 5;
          s.style.left = (Math.random() * 100) + '%';
          s.style.width = z + 'px';
          s.style.height = z + 'px';
          s.style.animationDuration = (9 + Math.random() * 10) + 's';
          s.style.animationDelay = (-Math.random() * 16) + 's';
          s.className = i % 3 === 0 ? 'g' : (i % 3 === 1 ? '' : 'w');
          if (i % 5 === 0) {
            s.className = 'f';
            s.textContent = '\u2744';
            s.style.width = 'auto';
            s.style.height = 'auto';
            s.style.fontSize = (9 + Math.random() * 9) + 'px';
          }
          w.appendChild(s);
        }
        document.body.appendChild(w);
      }
      var logoLink = document.querySelector('header a[aria-label="Taste Wayfinders home"]');
      if (logoLink && !logoLink.querySelector('.twf-hat')) {
        var hat = document.createElement('span');
        hat.className = 'twf-hat';
        hat.setAttribute('aria-hidden', 'true');
        hat.innerHTML = '<svg viewBox="0 0 40 34" width="100%" height="100%"><path d="M5 27C5 13 14 4 25 5C32 6 36 11 37 17L38 27Z" fill="#D7263D"/><path d="M5 27C5 19 8 13 13 9C11 15 12 22 15 27Z" fill="#B71C30"/><rect x="2" y="24" width="37" height="9" rx="4.5" fill="#fff"/><circle cx="36.5" cy="17.5" r="4.6" fill="#fff"/></svg>';
        logoLink.appendChild(hat);
      }
      var hdr = document.querySelector('header');
      if (hdr && !document.getElementById('twfTrees')) {
        var tw = document.createElement('div');
        tw.id = 'twfTrees';
        tw.setAttribute('aria-hidden', 'true');
        var orn = ['#E8AC4E', '#FF8069', '#fff', '#E8AC4E'];
        var pts = [[15, 10], [10, 20], [20, 24], [14, 30], [8, 31]];
        var th = '';
        for (var t = 0; t < 26; t++) {
          var g = '';
          for (var k = 0; k < pts.length; k++) {
            g += '<circle class="gl" cx="' + pts[k][0] + '" cy="' + pts[k][1] + '" r="1.6" fill="' + orn[(t + k) % 4] + '" style="animation-delay:' + (((t * 7 + k * 3) % 18) / 10) + 's"/>';
          }
          th += '<svg viewBox="0 0 30 40"><rect x="13" y="34" width="4" height="6" fill="#6B4423"/><polygon points="15,6 25,17 5,17" fill="#1F7A6D"/><polygon points="15,13 27,27 3,27" fill="#23917F"/><polygon points="15,21 29,35 1,35" fill="#2BA58F"/><polygon points="15,0 16.8,4.2 21,4.6 17.8,7.4 18.8,11.6 15,9.4 11.2,11.6 12.2,7.4 9,4.6 13.2,4.2" fill="#E8AC4E"/>' + g + '</svg>';
        }
        tw.innerHTML = th;
        hdr.appendChild(tw);
      }
      if (/consultation|account|apply|eligibility/.test(path)) return;
      var seen = false;
      try { seen = sessionStorage.getItem('twfFestSeen') === '1'; } catch (e) {}
      if (seen) return;
      var c = document.createElement('div');
      c.id = 'twfGreet';
      c.setAttribute('role', 'status');
      c.innerHTML = '<button type="button" aria-label="Dismiss greeting">&times;</button><strong>Season’s Greetings from Taste Wayfinders</strong><span>Planning your 2027 travel or visa application? Start with a consultation.</span><a href="consultation.html">Book a consultation</a>';
      document.body.appendChild(c);
      c.querySelector('button').addEventListener('click', function () {
        c.classList.remove('show');
        try { sessionStorage.setItem('twfFestSeen', '1'); } catch (e) {}
        setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 600);
      });
      setTimeout(function () { c.classList.add('show'); }, 2500);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  } catch (e) {}
})();


/* FESTIVE HERO: chalet scene, baubles, festive pill (1 Dec 2026 to 6 Jan 2027, Lagos time) */
(function () {
  try {
    var now = Date.now();
    if (now < 1796079600000 || now >= 1799190000000) return;
    function build() {
      var hero = document.querySelector('.hero');
      if (!hero || hero.querySelector('.twf-xmas')) return;
      hero.classList.add('twf-xmas-on');
      var pine = '<symbol id="twfP" viewBox="0 0 40 70"><rect x="17" y="62" width="6" height="8" fill="#2a1a12"/><polygon points="20,0 34,26 6,26" fill="#16463f"/><polygon points="20,14 38,46 2,46" fill="#1a524a"/><polygon points="20,30 40,66 0,66" fill="#1e5d54"/><polygon points="20,0 26,11 14,11" fill="#f4effa"/><polygon points="20,14 27,27 13,27" fill="#f4effa"/><polygon points="20,30 28,45 12,45" fill="#f4effa"/></symbol>';
      var house = '<symbol id="twfH" viewBox="0 0 120 90"><rect x="10" y="42" width="100" height="46" fill="#3a2316"/><rect x="88" y="14" width="11" height="22" fill="#3a2316"/><rect x="86" y="11" width="15" height="5" fill="#f4effa"/><polygon points="0,46 60,6 120,46" fill="#f4effa"/><polygon points="9,46 60,16 111,46 120,46 60,6 0,46" fill="#d9cfe9"/><rect x="22" y="54" width="17" height="19" fill="#ffc857" class="win"/><rect x="51" y="54" width="17" height="19" fill="#ffc857" class="win"/><rect x="80" y="54" width="17" height="19" fill="#ffc857" class="win"/><rect x="10" y="84" width="100" height="6" fill="#f4effa"/></symbol>';
      var peaks = [[110, 84], [320, 78], [560, 90], [820, 80], [1070, 92]];
      var caps = '';
      for (var i = 0; i < peaks.length; i++) {
        var x = peaks[i][0], y = peaks[i][1];
        caps += '<polygon points="' + x + ',' + y + ' ' + (x - 22) + ',' + (y + 24) + ' ' + (x - 8) + ',' + (y + 18) + ' ' + (x + 3) + ',' + (y + 27) + ' ' + (x + 12) + ',' + (y + 19) + ' ' + (x + 23) + ',' + (y + 25) + '" fill="#efe9f8" opacity=".85"/>';
      }
      var pines = '';
      var pp = [[8, 48], [52, 40], [92, 52], [250, 38], [520, 36], [640, 46], [684, 38], [905, 42], [1120, 52], [1160, 44], [1078, 36]];
      for (var j = 0; j < pp.length; j++) {
        pines += '<use href="#twfP" x="' + pp[j][0] + '" y="' + (150 - pp[j][1]) + '" width="' + (pp[j][1] * 0.57) + '" height="' + pp[j][1] + '"/>';
      }
      var houses = '';
      var hh = [[150, 96], [410, 84], [770, 100], [1000, 88]];
      for (var k = 0; k < hh.length; k++) {
        var hw = hh[k][1], hht = hw * 0.75;
        houses += '<use href="#twfH" x="' + hh[k][0] + '" y="' + (147 - hht * 0.978) + '" width="' + hw + '" height="' + hht + '"/>';
      }
      var scene = '<svg class="twf-scene" viewBox="0 0 1200 170" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="twfSnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf8f3"/><stop offset="1" stop-color="#e3d9f1"/></linearGradient>' + pine + house + '</defs>' +
        '<path d="M0 170V100L110 84L200 100L320 78L440 100L560 90L690 104L820 80L950 100L1070 92L1200 104V170Z" fill="#5a3d8a" opacity=".5"/>' + caps +
        '<path d="M0 170V128C150 112 300 138 460 124C640 110 780 136 950 122C1070 112 1140 124 1200 118V170Z" fill="#2e1b4f"/>' +
        pines + houses +
        '<path d="M0 170V150C200 140 380 156 600 148C820 140 1000 156 1200 146V170Z" fill="url(#twfSnow)"/></svg>';
      var wrap = document.createElement('div');
      wrap.className = 'twf-xmas';
      wrap.setAttribute('aria-hidden', 'true');
      var bauble = function (cls) { return '<span class="b ' + cls + '"></span>'; };
      wrap.innerHTML = scene + '<div class="twf-baubles">' + bauble('b1') + bauble('b2') + bauble('b3') + bauble('b4') + '</div>';
      var cf = hero.querySelector('.color-field');
      if (cf && cf.nextSibling) hero.insertBefore(wrap, cf.nextSibling); else hero.insertBefore(wrap, hero.firstChild);
      var all = hero.querySelectorAll('*');
      for (var q = 0; q < all.length; q++) {
        var e = all[q];
        if (e.children.length === 0 && /Africa to the world/.test(e.textContent)) {
          e.textContent = 'Merry Christmas & a Happy New Year';
          break;
        }
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  } catch (e) {}
})();
