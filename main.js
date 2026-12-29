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
      /* festive logo: cap fitted in the search icon (replaces the floating hat) */
      if (logoLink) {
        var lc = logoLink.querySelector('.logo-color');
        if (lc && !lc.getAttribute('data-twf')) {
          lc.setAttribute('data-twf', '1');
          lc.src = 'data:image/webp;base64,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';
          lc.style.height = window.matchMedia('(max-width:720px)').matches ? '40px' : '45px';
          lc.style.width = 'auto';
        }
      }
      if (false && logoLink && !logoLink.querySelector('.twf-hat')) {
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

/* ===== Email sign-up box (footer) ===== */
(function () {
  var wrap = document.querySelector('footer .container');
  if (!wrap || document.getElementById('twf-sub')) return;
  var st = document.createElement('style');
  st.textContent = '.twf-sub{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px 32px;padding:22px 24px;margin:0 0 32px;border:1px solid rgba(255,255,255,.18);border-radius:14px;background:rgba(255,255,255,.06)}' +
    '.twf-sub-txt{flex:1 1 280px;color:#fff}.twf-sub-txt strong{display:block;font-size:18px;margin-bottom:4px}.twf-sub-txt span{font-size:14px;opacity:.82;line-height:1.5}' +
    '.twf-sub-form{display:flex;gap:10px;flex:1 1 340px;max-width:460px}.twf-sub-form input[type=email]{flex:1;min-width:0;padding:12px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:#fff;color:#222;font-size:15px}' +
    '.twf-sub-form button{padding:12px 20px;border:0;border-radius:10px;background:#7b3fc4;color:#fff;font-weight:600;font-size:15px;cursor:pointer}.twf-sub-form button[disabled]{opacity:.6;cursor:default}' +
    '.twf-sub-hp{position:absolute;left:-9999px;opacity:0;height:0;width:0}.twf-sub-msg{flex-basis:100%;margin:0;font-size:14px;color:#fff;min-height:0}.twf-sub-msg.err{color:#ffb4b4}' +
    '@media(max-width:600px){.twf-sub-form{flex-direction:column;max-width:none}}';
  document.head.appendChild(st);
  var d = document.createElement('div');
  d.id = 'twf-sub';
  d.className = 'twf-sub';
  d.innerHTML = '<div class="twf-sub-txt"><strong>Get visa &amp; travel updates</strong><span>Policy changes, processing times and practical tips from Taste Wayfinders. No spam. Unsubscribe anytime.</span></div>' +
    '<form class="twf-sub-form" novalidate><input type="text" name="website" class="twf-sub-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
    '<input type="email" name="email" placeholder="Your email address" aria-label="Email address" autocomplete="email" required><button type="submit">Subscribe</button></form>' +
    '<p class="twf-sub-msg" role="status" aria-live="polite"></p>';
  wrap.insertBefore(d, wrap.firstChild);
  var form = d.querySelector('form'), msg = d.querySelector('.twf-sub-msg'), btn = form.querySelector('button');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.elements.email.value.trim();
    msg.className = 'twf-sub-msg';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.className = 'twf-sub-msg err'; msg.textContent = 'Please enter a valid email address.'; return; }
    btn.disabled = true; msg.textContent = 'Subscribing...';
    fetch('/.netlify/functions/submit-subscriber', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, website: form.elements.website.value, source: location.pathname })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (x.ok && x.j && x.j.ok) { form.style.display = 'none'; msg.textContent = 'Thank you! You are subscribed. We will keep our emails useful.'; }
        else { btn.disabled = false; msg.className = 'twf-sub-msg err'; msg.textContent = (x.j && x.j.error) || 'Something went wrong. Please try again.'; }
      }).catch(function () { btn.disabled = false; msg.className = 'twf-sub-msg err'; msg.textContent = 'Network error. Please try again.'; });
  });
})();

/* twf-reviews: show approved client reviews on the home page */
(function(){
  var p=location.pathname.replace(/\/+$/,'');
  if(p!==''&&p!=='/index'&&p!=='/index.html') return;
  var foot=document.querySelector('footer'); if(!foot) return;
  fetch('/.netlify/functions/get-reviews').then(function(r){return r.json();}).then(function(j){
    var list=(j&&j.reviews)||[]; if(!list.length) return;
    function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
    var sec=document.createElement('section'); sec.id='twf-reviews'; sec.style.cssText='padding:56px 0;background:#faf7fd;';
    var cards=list.map(function(x){
      var stars=''; for(var i=1;i<=5;i++) stars+= i<=x.rating?'\u2605':'\u2606';
      return '<div style="background:#fff;border:1px solid #e6dff0;border-radius:14px;padding:20px;display:flex;flex-direction:column;gap:10px;">'+
        '<div style="color:#f5a623;font-size:20px;letter-spacing:2px;">'+stars+'</div>'+
        '<p style="margin:0;line-height:1.55;">\u201C'+esc(x.comment)+'\u201D</p>'+
        '<div style="font-weight:700;margin-top:auto;">'+esc(x.name)+(x.service?'<span style="font-weight:500;color:#6b6578;"> \u00B7 '+esc(x.service)+'</span>':'')+'</div></div>';
    }).join('');
    sec.innerHTML='<div class="container"><h2 style="text-align:center;margin:0 0 24px;">What our clients say</h2>'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px;">'+cards+'</div></div>';
    foot.parentNode.insertBefore(sec,foot);
  }).catch(function(){});
})();
