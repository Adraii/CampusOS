/**
 * CampusOS — UI Interactivity Controller (Vanilla JS ES6+)
 * Hybrid SSR Client Layer: Theme Switching (Circular Reveal), Drawer, Modals, 
 * Edit Populate, Interactive Charts, & Flash Alerts
 * Tidak bergantung pada localStorage untuk data inti; seluruh simpan data menggunakan POST PHP / fetch().
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // ==========================================================================
  // 1. DUAL THEME SWITCHER WITH CIRCULAR REVEAL ANIMATION
  // ==========================================================================
  const themeToggleBtn = document.getElementById('themeToggleBtn');

  function getActiveTheme() {
    return document.documentElement.getAttribute('data-theme') || 'dark';
  }

  function applyTheme(targetTheme) {
    document.documentElement.setAttribute('data-theme', targetTheme);
    try {
      localStorage.setItem('campusos-theme', targetTheme);
    } catch (e) {
      // localStorage may fail in strict private modes
    }
  }

  function toggleThemeWithAnimation(event) {
    const currentTheme = getActiveTheme();
    const targetTheme = currentTheme === 'dark' ? 'light' : 'dark';

    // If View Transitions API is not supported, switch immediately
    if (!document.startViewTransition) {
      applyTheme(targetTheme);
      return;
    }

    // Coordinates for the circular reveal originating from the toggle button
    let x = window.innerWidth / 2;
    let y = 0;
    if (event) {
      const rect = (event.currentTarget || event.target).getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      applyTheme(targetTheme);
    });

    transition.ready.then(() => {
      const clipPath = [
        `circle(0px at ${x}px ${y}px)`,
        `circle(${endRadius}px at ${x}px ${y}px)`
      ];

      document.documentElement.animate(
        {
          clipPath: clipPath
        },
        {
          duration: 380,
          easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    });
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', toggleThemeWithAnimation);
  }

  // ==========================================================================
  // 2. MOBILE SIDEBAR DRAWER
  // ==========================================================================
  const appSidebar = document.getElementById('appSidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const mobileNavToggle = document.getElementById('mobileNavToggle');

  function toggleMobileDrawer(forceState) {
    if (!appSidebar || !sidebarBackdrop) return;
    const isOpen = typeof forceState === 'boolean'
      ? forceState
      : !appSidebar.classList.contains('is-open');

    appSidebar.classList.toggle('is-open', isOpen);
    sidebarBackdrop.classList.toggle('is-visible', isOpen);
    document.body.classList.toggle('no-scroll', isOpen);
  }

  if (mobileNavToggle) {
    mobileNavToggle.addEventListener('click', (e) => {
      e.preventDefault();
      toggleMobileDrawer(true);
    });
  }

  if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener('click', () => {
      toggleMobileDrawer(false);
    });
  }

  window.addEventListener('resize', () => {
    if (window.innerWidth > 860 && appSidebar && appSidebar.classList.contains('is-open')) {
      toggleMobileDrawer(false);
    }
  });

  // ==========================================================================
  // 3. DECLARATIVE MODAL SYSTEM (data-open-modal / data-close-modal)
  // ==========================================================================
  function openModalById(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');

    const firstInput = modal.querySelector('input:not([type="hidden"]), select, textarea');
    if (firstInput) {
      setTimeout(() => firstInput.focus(), 60);
    }
  }

  function closeModalElement(modal) {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }

  document.querySelectorAll('[data-open-modal]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = trigger.getAttribute('data-open-modal');
      if (targetId) openModalById(targetId);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((closer) => {
    closer.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = closer.getAttribute('data-close-modal');
      const modal = targetId ? document.getElementById(targetId) : closer.closest('.modal-backdrop');
      closeModalElement(modal);
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        closeModalElement(backdrop);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.is-open').forEach((modal) => {
        closeModalElement(modal);
      });
    }
  });

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val ?? '';
  };

  // ==========================================================================
  // 4. EDIT TASK MODAL POPULATOR (views/tasks/index.php)
  // ==========================================================================
  document.querySelectorAll('[data-edit-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const raw = btn.getAttribute('data-edit-task');
      if (!raw) return;

      try {
        const task = JSON.parse(raw);
        setVal('editTaskId', task.id);
        setVal('editTaskTitle', task.title);
        setVal('editTaskCourseId', task.course_id || '');
        setVal('editTaskDeadlineDate', task.deadline_date);
        setVal('editTaskDeadlineTime', (task.deadline_time || '23:59').substring(0, 5));
        setVal('editTaskEstimatedHours', task.estimated_hours || '2.0');
        setVal('editTaskPriority', task.priority || 'medium');
        setVal('editTaskStatus', task.status || 'pending');
        setVal('editTaskDescription', task.description || '');

        openModalById('taskEditModal');
      } catch (err) {
        console.warn('[CampusOS] Gagal mem-parse data tugas untuk edit:', err);
      }
    });
  });

  // ==========================================================================
  // 5. EDIT COURSE MODAL POPULATOR (views/academic/index.php)
  // ==========================================================================
  document.querySelectorAll('[data-edit-course]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const raw = btn.getAttribute('data-edit-course');
      if (!raw) return;

      try {
        const course = JSON.parse(raw);
        setVal('editCourseId', course.id);
        setVal('editCourseCode', course.course_code);
        setVal('editCourseName', course.course_name);
        setVal('editCourseLecturer', course.lecturer || '');
        setVal('editCourseCredits', course.credits || 3);
        setVal('editCourseColor', course.color_hex || '#3B82F6');

        openModalById('courseEditModal');
      } catch (err) {
        console.warn('[CampusOS] Gagal mem-parse data mata kuliah untuk edit:', err);
      }
    });
  });

  // ==========================================================================
  // 6. EDIT EVENT MODAL POPULATOR (views/calendar/index.php)
  // ==========================================================================
  document.querySelectorAll('[data-edit-event]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const raw = btn.getAttribute('data-edit-event');
      if (!raw) return;

      try {
        const eventItem = JSON.parse(raw);
        setVal('editEventId', eventItem.id);
        setVal('editEventTitle', eventItem.title);
        setVal('editEventCategory', eventItem.category || 'personal');
        setVal('editEventDate', eventItem.event_date);
        setVal('editEventStartTime', (eventItem.start_time || '').substring(0, 5));
        setVal('editEventEndTime', (eventItem.end_time || '').substring(0, 5));
        setVal('editEventLocation', eventItem.location || '');
        setVal('editEventNotes', eventItem.notes || '');

        openModalById('eventEditModal');
      } catch (err) {
        console.warn('[CampusOS] Gagal mem-parse data agenda untuk edit:', err);
      }
    });
  });

  // ==========================================================================
  // 7. EDIT TRANSACTION MODAL POPULATOR (views/finance/index.php)
  // ==========================================================================
  document.querySelectorAll('[data-edit-transaction]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const raw = btn.getAttribute('data-edit-transaction');
      if (!raw) return;

      try {
        const tx = JSON.parse(raw);
        setVal('editTxId', tx.id);
        setVal('editTxType', tx.type || 'expense');
        setVal('editTxCategory', tx.category || '');
        setVal('editTxAmount', tx.amount || 0);
        setVal('editTxDate', tx.transaction_date || '');
        setVal('editTxDescription', tx.description || '');

        openModalById('transactionEditModal');
      } catch (err) {
        console.warn('[CampusOS] Gagal mem-parse data transaksi untuk edit:', err);
      }
    });
  });

  // ==========================================================================
  // 8. INTERACTIVE CSS BAR CHART (DASHBOARD)
  // ==========================================================================
  const barCols = document.querySelectorAll('.bar-col[data-day-label]');
  const chartSummaryText = document.getElementById('chartActiveSummary');

  barCols.forEach((col) => {
    col.addEventListener('click', () => {
      barCols.forEach((c) => c.classList.remove('is-active'));
      col.classList.add('is-active');

      if (chartSummaryText) {
        const day = col.getAttribute('data-day-label') || '';
        const hours = col.getAttribute('data-hours') || '0';
        chartSummaryText.textContent = `${day}: ${hours} jam sesi belajar & kuliah`;
      }
    });
  });

  // ==========================================================================
  // 9. FLASH ALERT AUTO-DISMISS & MANUAL CLOSE
  // ==========================================================================
  const flashBanner = document.getElementById('flashAlertBanner');
  if (flashBanner) {
    const closeBtn = flashBanner.querySelector('[data-dismiss-alert]');
    const dismiss = () => {
      flashBanner.style.transition = 'opacity 250ms ease, transform 250ms ease';
      flashBanner.style.opacity = '0';
      flashBanner.style.transform = 'translateY(-6px)';
      setTimeout(() => flashBanner.remove(), 260);
    };

    if (closeBtn) {
      closeBtn.addEventListener('click', dismiss);
    }

    setTimeout(dismiss, 5500);
  }

  // ==========================================================================
  // 10. CUSTOM CONFIRMATION MODAL (GLOBAL DATA-CONFIRM INTERCEPTOR)
  // ==========================================================================
  const confirmModal = document.getElementById('campusos-confirm-modal');
  const confirmTitleEl = document.getElementById('confirmModalTitle');
  const confirmMessageEl = document.getElementById('confirmModalMessage');
  const confirmIconEl = document.getElementById('confirmModalIcon');
  const confirmOkBtn = document.getElementById('confirmModalConfirmBtn');
  const confirmCancelBtn = document.getElementById('confirmModalCancelBtn');
  const confirmCloseBtn = document.getElementById('confirmModalCloseBtn');

  let pendingConfirmCallback = null;

  function closeConfirmModal() {
    if (!confirmModal) return;
    pendingConfirmCallback = null;
    closeModalElement(confirmModal);
  }

  function openConfirmModal(options, onConfirm) {
    if (!confirmModal) {
      if (typeof onConfirm === 'function') onConfirm();
      return;
    }

    const variant = options.variant === 'primary' ? 'primary' : 'danger';
    const title = options.title || (variant === 'primary' ? 'Konfirmasi Aksi' : 'Konfirmasi Hapus');
    const label = options.label || (variant === 'primary' ? 'Ya, Lanjutkan' : 'Ya, Hapus');
    const message = options.message || 'Apakah Anda yakin ingin melanjutkan tindakan ini?';

    if (confirmTitleEl) confirmTitleEl.textContent = title;
    if (confirmMessageEl) confirmMessageEl.textContent = message;

    if (confirmIconEl) {
      confirmIconEl.classList.toggle('is-primary', variant === 'primary');
    }

    if (confirmOkBtn) {
      confirmOkBtn.textContent = label;
      confirmOkBtn.className = variant === 'primary' ? 'btn-lime' : 'btn-danger';
    }

    pendingConfirmCallback = typeof onConfirm === 'function' ? onConfirm : null;

    confirmModal.classList.add('is-open');
    confirmModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');

    setTimeout(() => {
      if (variant === 'primary' && confirmOkBtn) {
        confirmOkBtn.focus();
      } else if (confirmCancelBtn) {
        confirmCancelBtn.focus();
      }
    }, 50);
  }

  if (confirmOkBtn) {
    confirmOkBtn.addEventListener('click', () => {
      const callback = pendingConfirmCallback;
      closeConfirmModal();
      if (typeof callback === 'function') {
        callback();
      }
    });
  }

  if (confirmCancelBtn) {
    confirmCancelBtn.addEventListener('click', closeConfirmModal);
  }

  if (confirmCloseBtn) {
    confirmCloseBtn.addEventListener('click', closeConfirmModal);
  }

  if (confirmModal) {
    confirmModal.addEventListener('click', (e) => {
      if (e.target === confirmModal) {
        pendingConfirmCallback = null;
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && confirmModal && confirmModal.classList.contains('is-open')) {
      pendingConfirmCallback = null;
    }
  });

  // Intercept klik pada tautan/tombol bertanda [data-confirm]
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('a[data-confirm], button[data-confirm], input[type="submit"][data-confirm]');
    if (!trigger) return;

    const message = trigger.getAttribute('data-confirm');
    if (!message) return;

    e.preventDefault();

    const options = {
      message: message,
      title: trigger.getAttribute('data-confirm-title'),
      label: trigger.getAttribute('data-confirm-label'),
      variant: trigger.getAttribute('data-confirm-variant') || 'danger'
    };

    if (trigger.tagName === 'A') {
      const targetHref = trigger.href;
      const targetAttr = trigger.getAttribute('target');
      openConfirmModal(options, () => {
        if (targetAttr === '_blank') {
          window.open(targetHref, '_blank', 'noopener');
        } else {
          window.location.href = targetHref;
        }
      });
    } else {
      const parentForm = trigger.closest('form');
      if (parentForm) {
        if (parentForm.reportValidity && !parentForm.reportValidity()) {
          return;
        }
        openConfirmModal(options, () => {
          HTMLFormElement.prototype.submit.call(parentForm);
        });
      }
    }
  });

  // Intercept submit pada <form data-confirm="...">
  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form || !form.matches || !form.matches('form[data-confirm]')) return;

    const message = form.getAttribute('data-confirm');
    if (!message) return;

    e.preventDefault();

    const options = {
      message: message,
      title: form.getAttribute('data-confirm-title'),
      label: form.getAttribute('data-confirm-label'),
      variant: form.getAttribute('data-confirm-variant') || 'danger'
    };

    openConfirmModal(options, () => {
      HTMLFormElement.prototype.submit.call(form);
    });
  });

  // ==========================================================================
  // 11. INTERACTIVE ONBOARDING TOUR (SPOTLIGHT & POPOVER)
  // ==========================================================================
  function initOnboardingTour() {
    const overlay = document.getElementById('tourOverlay');
    const spotlight = document.getElementById('tourSpotlight');
    const popover = document.getElementById('tourPopover');
    const triggerBtn = document.getElementById('onboardingTourTrigger');
    const stepBadge = document.getElementById('tourStepBadge');
    const stepTitle = document.getElementById('tourStepTitle');
    const stepDesc = document.getElementById('tourStepDesc');
    const dotsContainer = document.getElementById('tourProgressDots');
    const prevBtn = document.getElementById('tourPrevBtn');
    const nextBtn = document.getElementById('tourNextBtn');
    const skipBtn = document.getElementById('tourSkipBtn');
    const closeBtn = document.getElementById('tourCloseBtn');

    if (!overlay || !spotlight || !popover) return;

    const steps = [
      {
        selector: '#appSidebar',
        title: 'Menu Utama',
        text: 'Kelola mata kuliah, kalender, daftar tugas, smart planner, dan keuangan dari sini.'
      },
      {
        selector: '.kpi-grid-4',
        title: 'Ringkasan Harian',
        text: 'Pantau total SKS, tugas aktif, dan sisa anggaran bulanan secara sekilas.'
      },
      {
        selector: '[aria-label="Jadwal Hari Ini dan Rekomendasi Smart Planner"], .bento-grid-split, .calendar-layout, .bento-card',
        title: 'Fokus Hari Ini',
        text: 'Lihat kelas yang harus dihadiri dan tenggat tugas terdekat.'
      },
      {
        selector: '#topbarQuickActions',
        title: 'Mulai Mengisi Data',
        text: 'Gunakan tombol tambah cepat untuk mencatat jadwal atau tugas pertamamu.'
      }
    ];

    let activeIndex = 0;
    let isOpen = false;

    function resolveTarget(selectorList) {
      const candidates = selectorList.split(',').map((s) => s.trim());
      for (const sel of candidates) {
        const el = document.querySelector(sel);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            return el;
          }
        }
      }
      return null;
    }

    function positionStep(index) {
      const step = steps[index];
      if (!step) return;

      const targetEl = resolveTarget(step.selector);

      if (window.innerWidth <= 860) {
        toggleMobileDrawer(step.selector === '#appSidebar');
      }

      if (stepBadge) stepBadge.textContent = `Langkah ${index + 1} dari ${steps.length}`;
      if (stepTitle) stepTitle.textContent = step.title;
      if (stepDesc) stepDesc.textContent = step.text;

      if (dotsContainer) {
        dotsContainer.innerHTML = steps
          .map((_, i) => `<span class="tour-dot ${i === index ? 'is-active' : ''}"></span>`)
          .join('');
      }

      if (prevBtn) {
        prevBtn.style.display = index === 0 ? 'none' : 'inline-flex';
      }
      if (nextBtn) {
        nextBtn.textContent = index === steps.length - 1 ? 'Selesai' : 'Lanjut';
      }

      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      requestAnimationFrame(() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const pad = 6;
        const gap = 14;

        if (targetEl) {
          const rect = targetEl.getBoundingClientRect();
          spotlight.style.opacity = '1';
          spotlight.style.top = `${Math.max(4, rect.top - pad)}px`;
          spotlight.style.left = `${Math.max(4, rect.left - pad)}px`;
          spotlight.style.width = `${Math.min(vw - 8, rect.width + pad * 2)}px`;
          spotlight.style.height = `${Math.min(vh - 8, rect.height + pad * 2)}px`;

          const popRect = popover.getBoundingClientRect();
          const popW = popRect.width || 340;
          const popH = popRect.height || 200;

          let top;
          let left;

          if (vw <= 640) {
            left = Math.max(12, (vw - popW) / 2);
            top = vh - popH - 16;
          } else if (rect.right + gap + popW <= vw - 12 && rect.width < vw * 0.45) {
            left = rect.right + gap;
            top = Math.min(vh - popH - 16, Math.max(16, rect.top));
          } else if (rect.bottom + gap + popH <= vh - 12) {
            top = rect.bottom + gap;
            left = Math.min(vw - popW - 16, Math.max(16, rect.left));
          } else if (rect.top - gap - popH >= 12) {
            top = rect.top - gap - popH;
            left = Math.min(vw - popW - 16, Math.max(16, rect.left));
          } else {
            left = Math.max(16, (vw - popW) / 2);
            top = Math.max(16, (vh - popH) / 2);
          }

          popover.style.top = `${Math.round(top)}px`;
          popover.style.left = `${Math.round(left)}px`;
        } else {
          spotlight.style.opacity = '0';
          const popRect = popover.getBoundingClientRect();
          popover.style.top = `${Math.max(16, Math.round((vh - (popRect.height || 200)) / 2))}px`;
          popover.style.left = `${Math.max(16, Math.round((vw - (popRect.width || 340)) / 2))}px`;
        }
      });
    }

    function openTour(startIndex = 0) {
      activeIndex = startIndex;
      isOpen = true;
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('no-scroll');
      positionStep(activeIndex);
      if (nextBtn) setTimeout(() => nextBtn.focus(), 60);
    }

    function finishTour() {
      isOpen = false;
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('no-scroll');
      if (window.innerWidth <= 860) {
        toggleMobileDrawer(false);
      }
      try {
        localStorage.setItem('campusos-tour-done', '1');
      } catch (e) {
        // ignore storage errors
      }
    }

    if (triggerBtn) {
      triggerBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openTour(0);
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (activeIndex > 0) {
          activeIndex--;
          positionStep(activeIndex);
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (activeIndex < steps.length - 1) {
          activeIndex++;
          positionStep(activeIndex);
        } else {
          finishTour();
        }
      });
    }

    if (skipBtn) skipBtn.addEventListener('click', finishTour);
    if (closeBtn) closeBtn.addEventListener('click', finishTour);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) {
        finishTour();
      }
    });

    window.addEventListener('resize', () => {
      if (isOpen) positionStep(activeIndex);
    });

    // Otomatis buka tur hanya jika belum selesai DAN akun pengguna masih kosong (SKS=0, Tugas=0)
    let tourDone = false;
    try {
      tourDone = localStorage.getItem('campusos-tour-done') === '1';
    } catch (e) {
      tourDone = false;
    }

    const isEmptyUser = document.body.getAttribute('data-is-empty-user') === '1';
    if (!tourDone && isEmptyUser) {
      setTimeout(() => openTour(0), 350);
    }
  }

  initOnboardingTour();
});
