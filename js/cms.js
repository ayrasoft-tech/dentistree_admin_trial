(function () {
  'use strict';

  function fetchJson(path) {
    return fetch(path, { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  function optimizeCloudinaryUrl(url) {
    var marker = '/image/upload/';
    var idx = url.indexOf(marker);
    if (idx === -1) return url;
    var prefix = url.slice(0, idx + marker.length);
    var rest = url.slice(idx + marker.length);
    var firstSegment = rest.split('/')[0] || '';
    // If no existing transformation segment (e.g. starts with v12345 or folder/file), inject f_auto,q_auto,w_1200
    if (/^v\d+$/.test(firstSegment) || firstSegment.indexOf('_') === -1) {
      return prefix + 'f_auto,q_auto,w_1200/' + rest;
    }
    return url;
  }

  function resolveImageUrl(item, fallback, fullSize) {
    var raw = '';
    if (item && typeof item.cloudinaryUrl === 'string' && item.cloudinaryUrl.trim()) {
      raw = item.cloudinaryUrl.trim();
    } else if (item && typeof item.image === 'string' && item.image.trim()) {
      raw = item.image.trim();
    } else if (fallback) {
      raw = fallback;
    }

    if (!raw) return '';
    if (/^(javascript|data|vbscript):/i.test(raw)) return '';

    if (/^https?:\/\//i.test(raw)) {
      if (!fullSize && raw.indexOf('res.cloudinary.com/') !== -1) {
        return optimizeCloudinaryUrl(raw);
      }
      return raw;
    }

    // Normalize leading slash so paths work on both root (Cloudflare Pages) and subpath (GitHub Pages)
    return raw.replace(/^\/+/, '');
  }

  function animateCount(el, target) {
    if (!el) return;
    var end = Number(target);
    if (!Number.isFinite(end) || end < 0) end = 500;

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = String(end);
      return;
    }

    var duration = 1800;
    var frameRate = 1000 / 60;
    var totalFrames = Math.max(1, Math.round(duration / frameRate));
    var frame = 0;

    function countUp() {
      frame += 1;
      var progress = 1 - Math.pow(2, -10 * (frame / totalFrames));
      var current = Math.min(Math.round(end * progress), end);
      el.textContent = String(current);
      if (frame < totalFrames) {
        requestAnimationFrame(countUp);
      } else {
        el.textContent = String(end);
        var stat = el.closest('.stat-banner-num');
        if (stat) stat.classList.add('count-complete');
      }
    }

    requestAnimationFrame(countUp);
  }

  function initSiteStats() {
    var dentistCounter = document.getElementById('dentist-count');
    var statNodes = document.querySelectorAll('[data-stat]');
    if (!dentistCounter && !statNodes.length) return;

    fetchJson('data/site.json')
      .then(function (data) {
        var dentists = Number(data && data.dentistsTrained);
        if (!Number.isFinite(dentists) || dentists < 0) dentists = 500;

        if (dentistCounter) {
          var banner = dentistCounter.closest('.stat-banner');
          if (banner) {
            banner.setAttribute('aria-label', dentists + '+ Dentists Trained');
          }
          animateCount(dentistCounter, dentists);
        }

        statNodes.forEach(function (node) {
          var key = node.getAttribute('data-stat');
          var val = Number(data && data[key]);
          if (!Number.isFinite(val) || val < 0) return;
          var suffix = node.getAttribute('data-suffix') || '';
          node.textContent = String(val) + suffix;
        });
      })
      .catch(function () {
        if (dentistCounter) {
          animateCount(dentistCounter, 500);
        }
      });
  }

  function externalLink(value) {
    var raw = String(value || '').trim();
    if (!/^(https?:\/\/|mailto:|tel:)[^\s<>]+$/i.test(raw)) return null;
    try {
      return new URL(raw);
    } catch {
      return null;
    }
  }

  function workshopEnquiryUrl(workshop) {
    var url = externalLink(workshop.enquiryUrl);
    if (!url) {
      var config = window.DENTISTREE_CONFIG || {};
      var number = String(config.whatsapp || '916363312164').replace(/\D/g, '');
      url = new URL('https://wa.me/' + number);
    }

    // A bare WhatsApp number gets the same pre-filled message as the default link.
    if (url.hostname === 'wa.me' && /^\/\d+\/?$/.test(url.pathname) && !url.searchParams.has('text')) {
      var subject = String(workshop.enquirySubject || '').trim() || workshop.title;
      var date = String(workshop.schedule || '').trim();
      var message = 'Hi, I would like to know more about the ' + subject
        + (date ? ' conducted on ' + date : '') + '.';
      url.searchParams.set('text', message);
    }
    return url.href;
  }

  function richText(html, fallback, includeStats) {
    // Parse in an inert template. Copy only formatted text and validated links.
    var template = document.createElement('template');
    template.innerHTML = html || '';
    var details = document.createDocumentFragment();

    function copyContent(source, target) {
      source.childNodes.forEach(function (node) {
        if (node.nodeType === Node.TEXT_NODE) {
          var parts = includeStats ? node.data.split('{{dentistsTrained}}') : [node.data];
          parts.forEach(function (text, index) {
            if (index) {
              var count = document.createElement('span');
              count.dataset.stat = 'dentistsTrained';
              count.textContent = '500';
              target.appendChild(count);
            }
            target.append(text);
          });
          return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE || node.matches('script, style, iframe, svg, math, object')) return;

        var tag = node.localName;
        var link = tag === 'a' && externalLink(node.getAttribute('href'));
        if (link || /^(p|br|h[1-6]|ul|ol|li|strong|b|em|i|u|s|blockquote|hr|code|pre|sub|sup)$/.test(tag)) {
          var element = document.createElement(tag);
          if (link) element.href = link.href;
          copyContent(node, element);
          target.appendChild(element);
        } else {
          copyContent(node, target);
        }
      });
    }

    copyContent(template.content, details);
    if (!details.textContent.trim()) details.textContent = fallback || '';
    return details;
  }

  function initDoctors() {
    var list = document.getElementById('doctor-profiles');
    if (!list) return;
    var template = document.getElementById('doctor-profile');

    function setText(root, selector, value) {
      var element = root.querySelector(selector);
      element.textContent = String(value || '').trim();
      if (!element.textContent) element.remove();
    }

    function setButton(root, label, url) {
      var button = root.querySelector('.btn');
      var text = String(label || '').trim();
      if (!text) {
        button.remove();
        return;
      }
      var link = String(url || '').trim();
      var external = externalLink(link);
      if (external) button.href = external.href;
      else if (/^\/?contact(?:\.html)?(?:[?#][^\s<>]*)?$/.test(link)) button.href = link.replace(/^\//, '');
      button.replaceChildren(text + ' ', button.querySelector('span'));
    }

    function createProfile(person, index) {
      var profile = template.content.firstElementChild.cloneNode(true);
      var portrait = profile.querySelector('.doctor-cutout-wrap');
      var src = resolveImageUrl(person, '');
      if (src) {
        var img = portrait.querySelector('img');
        img.alt = String(person.imageAlt || '').trim() || [person.name, person.role].filter(Boolean).join(', ');
        img.loading = index === 0 ? 'eager' : 'lazy';
        if (index % 4) img.classList.add('cutout-delay-' + (index % 4));
        if (index >= 2) portrait.querySelector('.doctor-cutout-ring-2').remove();
        var backup = resolveImageUrl({ image: person.image }, '');
        img.addEventListener('error', function () {
          if (backup && backup !== src) {
            img.src = backup;
            backup = '';
          } else {
            portrait.remove();
          }
        });
        img.src = src;
      } else {
        portrait.remove();
      }

      setText(profile, '.eyebrow', person.role);
      setText(profile, 'h2', person.name);
      setText(profile, '.doctor-role', person.qualifications);
      setText(profile, '.doctor-credentials', person.credentials);
      profile.querySelector('.doctor-bio').appendChild(richText(person.bio, '', true));
      setText(profile, '.quote', person.quote);
      setButton(profile, person.appointmentLabel, person.appointmentUrl);
      return profile;
    }

    list.setAttribute('aria-busy', 'true');
    fetchJson('data/doctors.json')
      .then(function (data) {
        var people = Array.isArray(data.doctors) ? data.doctors : [];
        var profiles = people.filter(function (person) {
          return person && person.active !== false && typeof person.name === 'string' && person.name.trim();
        }).map(createProfile);

        var hero = document.querySelector('.page-hero');
        if (data.hero) {
          var intro = data.hero;
          if (intro.breadcrumb) setText(hero, '.breadcrumb span', intro.breadcrumb);
          setText(hero, '.eyebrow', intro.eyebrow);
          var heading = hero.querySelector('h1');
          if (intro.heading || intro.highlight) heading.textContent = intro.heading || '';
          if (intro.highlight) {
            var emphasis = document.createElement('em');
            emphasis.textContent = intro.highlight;
            heading.append(' ', emphasis);
          }
          setText(hero, '.lead', intro.introduction);
        }

        var section = document.querySelector('.cta-section');
        var cta = data.cta;
        if (!cta || cta.active === false || !(cta.eyebrow || cta.heading || cta.description || cta.buttonLabel)) {
          section.remove();
        } else {
          setText(section, '.eyebrow', cta.eyebrow);
          setText(section, 'h2', cta.heading);
          setText(section, 'p', cta.description);
          setButton(section, cta.buttonLabel, cta.buttonUrl);
        }

        if (profiles.length) {
          list.replaceChildren(...profiles);
          list.dispatchEvent(new Event('cms:render', { bubbles: true }));
          initSiteStats();
        }
      })
      .catch(function () {
        // Keep the static introduction and contact link if the data is unavailable.
      })
      .finally(function () {
        list.removeAttribute('aria-busy');
      });
  }

  function initWorkshops() {
    var listEl = document.getElementById('workshops');
    if (!listEl) return;

    var template = document.getElementById('workshop-card');
    var dialog = document.getElementById('workshop-details');
    var brochure = dialog.querySelector('.brochure-viewport img');
    var momentsSection = document.getElementById('workshop-moments');

    function createCard(workshop) {
      var card = template.content.firstElementChild.cloneNode(true);
      var thumbnail = card.querySelector('.workshop-thumbnail');
      var original = resolveImageUrl(workshop, '', true);
      var img = card.querySelector('img');
      thumbnail.setAttribute('aria-label', 'View brochure for ' + workshop.title);
      thumbnail.disabled = !original;
      img.addEventListener('error', function () {
        thumbnail.disabled = true;
        original = '';
        img.alt = '';
        img.src = 'images/teeth screw.jpg';
      }, { once: true });
      img.src = resolveImageUrl(workshop, '') || 'images/teeth screw.jpg';
      img.alt = String(workshop.imageAlt || '').trim() || workshop.title;
      card.querySelector('h3').textContent = workshop.title;
      card.querySelector('p').textContent = workshop.description || '';

      var schedule = card.querySelector('.workshop-schedule');
      schedule.textContent = String(workshop.schedule || '').trim();
      if (!schedule.textContent) schedule.remove();

      card.querySelector('.register').href = workshopEnquiryUrl(workshop);
      var learnButton = card.querySelector('.workshop-learn');
      learnButton.setAttribute('aria-label', 'Learn More about ' + workshop.title);
      function showDetails(expanded) {
        dialog.classList.toggle('has-brochure', Boolean(original));
        dialog.classList.toggle('is-expanded', expanded && Boolean(original));
        if (original) {
          brochure.alt = img.alt;
          brochure.src = original;
        }
        dialog.querySelector('h2').textContent = workshop.title;
        var copy = dialog.querySelector('.faq-copy');
        copy.replaceChildren(richText(workshop.learnMoreDescription, workshop.description || workshop.title));
        dialog.showModal();
        dialog.scrollTop = 0;
        dialog.querySelector('.workshop-body').scrollTop = 0;
        copy.scrollTop = 0;
      }
      thumbnail.addEventListener('click', function () { showDetails(true); });
      learnButton.addEventListener('click', function () { showDetails(false); });
      return card;
    }

    fetchJson('data/workshops.json')
      .then(function (data) {
        var workshops = Array.isArray(data.workshops) ? data.workshops : [];
        var cards = workshops.filter(function (w) {
          return w && w.active !== false && w.title;
        }).map(createCard);

        if (cards.length) {
          listEl.replaceChildren(...cards);
        } else {
          listEl.querySelector('.workshop-empty').prepend('New hands-on workshop dates will be announced soon. ');
        }

        if (!momentsSection || !Array.isArray(data.moments)) return;
        var moments = momentsSection.querySelector('.moments');
        data.moments.forEach(function (moment) {
          var src = resolveImageUrl(moment, '');
          if (!src) return;

          var box = document.createElement('div');
          box.className = 'moment moment--photo';
          var caption = String(moment.caption || '').trim();
          var img = document.createElement('img');
          img.src = src;
          img.alt = caption || 'DentisTree workshop moment';
          img.loading = 'lazy';
          box.appendChild(img);

          if (caption) {
            var cap = document.createElement('span');
            cap.className = 'moment-caption';
            cap.textContent = caption;
            box.appendChild(cap);
          }
          moments.appendChild(box);
        });
        momentsSection.hidden = !moments.childElementCount;
      })
      .catch(function () {
        // The contact link remains available if the workshop data cannot load.
      });
  }

  function initGallery() {
    var root = document.getElementById('smile-gallery');
    if (!root) return;

    var filtersEl = document.getElementById('gallery-filters');
    var gridEl = document.getElementById('gallery-grid');
    var emptyEl = document.getElementById('gallery-empty');
    var modal = document.getElementById('gallery-lightbox');
    var modalImg = modal && modal.querySelector('.cms-lightbox-img');
    var modalCat = modal && modal.querySelector('.cms-lightbox-cat');
    var modalTitle = modal && modal.querySelector('.cms-lightbox-title');
    var modalCaption = modal && modal.querySelector('.cms-lightbox-caption');
    var closeBtn = modal && modal.querySelector('.lightbox-close');
    var prevBtn = modal && modal.querySelector('[data-lightbox-prev]');
    var nextBtn = modal && modal.querySelector('[data-lightbox-next]');

    var allItems = [];
    var filteredItems = [];
    var currentIndex = 0;
    var activeCategory = 'All';
    var lastFocused = null;

    function showLightbox(index) {
      if (!modal || !filteredItems.length) return;
      currentIndex = (index + filteredItems.length) % filteredItems.length;
      var item = filteredItems[currentIndex];
      if (modalImg) {
        modalImg.src = resolveImageUrl(item, '');
        modalImg.alt = item.title || 'DentisTree smile gallery photograph';
      }
      if (modalCat) {
        modalCat.textContent = item.category || '';
        modalCat.style.display = item.category ? 'inline-block' : 'none';
      }
      if (modalTitle) modalTitle.textContent = item.title || '';
      if (modalCaption) modalCaption.textContent = item.caption || '';

      var showNav = filteredItems.length > 1;
      if (prevBtn) prevBtn.style.display = showNav ? '' : 'none';
      if (nextBtn) nextBtn.style.display = showNav ? '' : 'none';

      if (!modal.classList.contains('open')) {
        lastFocused = document.activeElement;
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        if (closeBtn) closeBtn.focus();
      }
    }

    function closeLightbox() {
      if (!modal || !modal.classList.contains('open')) return;
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (modalImg) modalImg.src = '';
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (prevBtn) prevBtn.addEventListener('click', function () { showLightbox(currentIndex - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { showLightbox(currentIndex + 1); });
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeLightbox();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (!modal || !modal.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showLightbox(currentIndex - 1);
      else if (e.key === 'ArrowRight') showLightbox(currentIndex + 1);
    });

    function renderGrid() {
      if (!gridEl) return;
      filteredItems = activeCategory === 'All'
        ? allItems.slice()
        : allItems.filter(function (item) { return item.category === activeCategory; });

      gridEl.replaceChildren();

      if (!filteredItems.length) {
        if (emptyEl) emptyEl.hidden = false;
        return;
      }
      if (emptyEl) emptyEl.hidden = true;

      filteredItems.forEach(function (item, idx) {
        var card = document.createElement('article');
        card.className = 'cms-gallery-card';

        var trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'cms-gallery-trigger';
        trigger.setAttribute('aria-label', 'View ' + (item.title || 'gallery image'));
        trigger.addEventListener('click', function () { showLightbox(idx); });

        var mediaWrap = document.createElement('div');
        mediaWrap.className = 'cms-gallery-media';

        var img = document.createElement('img');
        img.src = resolveImageUrl(item, '');
        img.alt = item.title || 'DentisTree gallery photograph';
        img.loading = 'lazy';
        mediaWrap.appendChild(img);

        if (item.category) {
          var badge = document.createElement('span');
          badge.className = 'cms-gallery-badge';
          badge.textContent = item.category;
          mediaWrap.appendChild(badge);
        }

        var info = document.createElement('div');
        info.className = 'cms-gallery-info';

        var title = document.createElement('h3');
        title.textContent = item.title || 'Untitled';
        info.appendChild(title);

        if (item.caption) {
          var cap = document.createElement('p');
          cap.textContent = item.caption;
          info.appendChild(cap);
        }

        trigger.appendChild(mediaWrap);
        trigger.appendChild(info);
        card.appendChild(trigger);
        gridEl.appendChild(card);
      });
    }

    function renderFilters() {
      if (!filtersEl) return;
      filtersEl.replaceChildren();

      var categories = ['All'];
      allItems.forEach(function (item) {
        if (item.category && categories.indexOf(item.category) === -1) {
          categories.push(item.category);
        }
      });

      if (categories.length <= 2) {
        filtersEl.hidden = true;
        return;
      }

      filtersEl.hidden = false;
      categories.forEach(function (cat) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cms-filter-btn' + (cat === activeCategory ? ' active' : '');
        btn.textContent = cat;
        btn.setAttribute('aria-pressed', String(cat === activeCategory));
        btn.addEventListener('click', function () {
          activeCategory = cat;
          renderFilters();
          renderGrid();
        });
        filtersEl.appendChild(btn);
      });
    }

    fetchJson('data/gallery.json')
      .then(function (data) {
        var raw = (data && Array.isArray(data.items)) ? data.items : [];
        allItems = raw.filter(function (item) {
          return item && item.published !== false && Boolean(resolveImageUrl(item, ''));
        });
        renderFilters();
        renderGrid();
      })
      .catch(function () {
        if (emptyEl) emptyEl.hidden = false;
      });
  }

  initSiteStats();
  initDoctors();
  initWorkshops();
  initGallery();
})();
