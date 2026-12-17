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

  function resolveImageUrl(item, fallback) {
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
      if (raw.indexOf('res.cloudinary.com/') !== -1) {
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

  function initWorkshops() {
    var listEl = document.getElementById('workshops');
    var momentsEl = document.getElementById('workshop-moments');
    if (!listEl && !momentsEl) return;

    var crownFaq = document.getElementById('crown-bridge-faq');
    var learnButton = listEl && listEl.querySelector('.workshop-learn');
    if (learnButton && crownFaq) {
      listEl.addEventListener('click', function (event) {
        if (!event.target.closest('.workshop-learn')) return;
        crownFaq.showModal();
        crownFaq.scrollTop = 0;
      });
    }

    fetchJson('data/workshops.json')
      .then(function (data) {
        if (listEl && data && Array.isArray(data.workshops)) {
          var activeWorkshops = data.workshops.filter(function (w) {
            return w && w.active !== false && w.title;
          });

          listEl.replaceChildren();

          if (!activeWorkshops.length) {
            var empty = document.createElement('div');
            empty.className = 'workshop-empty';
            empty.textContent = 'New hands-on workshop dates will be announced soon. Contact us to enquire about upcoming batches.';
            listEl.appendChild(empty);
          } else {
            activeWorkshops.forEach(function (w) {
              var card = document.createElement('article');
              card.className = 'workshop-card';

              var imgSrc = resolveImageUrl(w, 'images/teeth screw.jpg');
              var img = document.createElement('img');
              img.src = imgSrc;
              img.alt = (w.imageAlt && String(w.imageAlt).trim()) || String(w.title);
              img.loading = 'lazy';

              var body = document.createElement('div');
              var title = document.createElement('h3');
              title.textContent = String(w.title);
              body.appendChild(title);

              if (w.schedule && String(w.schedule).trim()) {
                var schedule = document.createElement('span');
                schedule.className = 'workshop-schedule';
                schedule.textContent = String(w.schedule).trim();
                body.appendChild(schedule);
              }

              if (w.description) {
                var desc = document.createElement('p');
                desc.textContent = String(w.description);
                body.appendChild(desc);
              }

              var directUrl = '';
              if (w.enquiryUrl && String(w.enquiryUrl).trim()) {
                directUrl = String(w.enquiryUrl).trim();
              } else if (w.enquirySubject && /^https?:\/\//i.test(String(w.enquirySubject).trim())) {
                directUrl = String(w.enquirySubject).trim();
              }

              var link = document.createElement('a');
              link.className = 'register';
              if (directUrl && /^(https?:\/\/|mailto:|tel:)/i.test(directUrl)) {
                link.href = directUrl;
                if (/^https?:\/\//i.test(directUrl)) {
                  link.target = '_blank';
                  link.rel = 'noopener noreferrer';
                }
              } else {
                var subject = (w.enquirySubject && String(w.enquirySubject).trim()) || String(w.title);
                link.href = 'contact.html?subject=' + encodeURIComponent(subject);
              }
              link.textContent = 'Enquire →';

              card.appendChild(img);
              card.appendChild(body);
              if (learnButton && crownFaq && /^crown\s*(?:&|and)\s*bridge workshop$/i.test(String(w.title).trim())) {
                var actions = document.createElement('div');
                actions.className = 'workshop-actions';
                link.textContent = 'Enquire Now →';
                actions.append(learnButton.cloneNode(true), link);
                card.appendChild(actions);
              } else {
                card.appendChild(link);
              }
              listEl.appendChild(card);
            });
          }
        }

        if (momentsEl && data && Array.isArray(data.moments) && data.moments.length) {
          momentsEl.replaceChildren();
          data.moments.forEach(function (m) {
            if (!m) return;
            var imgSrc = resolveImageUrl(m, '');
            var box = document.createElement('div');
            box.className = imgSrc ? 'moment moment--photo' : 'moment';

            if (imgSrc) {
              var img = document.createElement('img');
              img.src = imgSrc;
              img.alt = (m.caption && String(m.caption).trim()) || 'DentisTree workshop moment';
              img.loading = 'lazy';
              box.appendChild(img);

              if (m.caption && String(m.caption).trim()) {
                var cap = document.createElement('span');
                cap.className = 'moment-caption';
                cap.textContent = String(m.caption).trim();
                box.appendChild(cap);
              }
            } else {
              box.textContent = (m.caption && String(m.caption).trim()) || 'Workshop photo placeholder';
            }

            momentsEl.appendChild(box);
          });
        }
      })
      .catch(function () {
        // Keep static HTML fallback if JSON cannot be loaded (e.g., file:// preview)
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
  initWorkshops();
  initGallery();
})();
