/**
 * Pill filters from [data-filter-label] (Featured Products Tabs pattern).
 * Groups by label. A blank label uses Others. All, when enabled, shows every slide.
 */
if (!customElements.get('slider-block-filters')) {
  const ALL = {};

  class SliderBlockFilters extends HTMLElement {
    constructor() {
      super();
      this.activeFilter = null;
      this.addEventListener('slider-filters:updated', () => {
        this.buildFilters();
        this.applyActiveFilter();
      });
      if (window.Shopify?.designMode) {
        this.addEventListener('shopify:block:select', (e) => {
          const el = e.target.closest('[data-filter-label]');
          if (!el) return;
          const mount = this.querySelector('[data-slider-filters]');
          const othersLabel = mount?.dataset.filtersOthersLabel || '';
          this.setFilter(this.resolveFilterLabel(el, othersLabel));
        });
      }
    }

    connectedCallback() {
      this.buildFilters();
      this.applyActiveFilter();
      this.pinFirstFilter();
      this._pinFirstFilter = () => this.pinFirstFilter();
      window.addEventListener('pageshow', this._pinFirstFilter);
    }

    disconnectedCallback() {
      window.removeEventListener('pageshow', this._pinFirstFilter);
    }

    pinFirstFilter() {
      const inputs = [...this.querySelectorAll('[data-slider-filters] input')];
      if (!inputs.length) return;
      const first = inputs[0];
      const restored = !first.checked;
      if (restored) {
        first.checked = true;
        first.dispatchEvent(new Event('change'));
      }
      const active = document.activeElement;
      if (active && active !== first && inputs.includes(active)) active.blur();
    }

    escapeHtml(value) {
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    resolveFilterLabel(el, othersLabel) {
      return el.dataset.filterLabel || othersLabel || '';
    }

    collectFilters(othersLabel) {
      const filters = [];
      const seen = {};
      this.querySelectorAll('[data-filter-label]').forEach((el) => {
        if (el.hasAttribute('data-async-source')) return;
        const label = this.resolveFilterLabel(el, othersLabel);
        if (!label || seen[label]) return;
        seen[label] = true;
        filters.push(label);
      });
      return filters;
    }

    buildFilters() {
      const mount = this.querySelector('[data-slider-filters]');
      if (!mount) return;

      const othersLabel = mount.dataset.filtersOthersLabel || '';
      const filters = this.collectFilters(othersLabel);
      const allLabel = mount.hasAttribute('data-filters-show-all') && filters.length >= 2 ? (mount.dataset.filtersAllLabel || '') : '';
      const hadPills = !!mount.querySelector('input');
      const previous = this.activeFilter;
      const previousStillExists = hadPills && (previous === ALL ? !!allLabel : filters.includes(previous));
      this.activeFilter = previousStillExists ? previous : (allLabel ? ALL : (filters[0] || null));
      if (filters.length < 2) {
        mount.innerHTML = '';
        mount.hidden = true;
        return;
      }

      const name = `slider-filter-${this.dataset.sliderId}`;
      const tabStyle = this.dataset.tabStyle || 'v1';
      const groupLabel = this.escapeHtml(mount.dataset.filtersLabel || '');
      const pills = allLabel ? [ALL, ...filters] : filters;
      mount.hidden = false;
      mount.innerHTML = `
        <div class="main-feature tabs tabs-outer one-line-desktop one-line-mobile">
          <div class="tabs-inner flex align-items-center">
            <div class="tabs-wrap collection-selector-wrapper flex" role="group" aria-label="${groupLabel}">
              ${pills.map((label, i) => `
                <div class="collection-item util-tab-wrap">
                  <input type="radio" class="visually-hidden" id="${name}-${i}" name="${name}"${label === ALL ? ' data-filter-all' : ` value="${this.escapeHtml(label)}"`}${label === this.activeFilter ? ' checked' : ''}>
                  <label class="util-tab ${tabStyle}" for="${name}-${i}">${this.escapeHtml(label === ALL ? allLabel : label)}</label>
                </div>
              `).join('')}
            </div>
          </div>
        </div>`;

      mount.querySelectorAll(`[name="${name}"]`).forEach((input) => {
        input.addEventListener('change', () => {
          if (input.checked) this.setFilter(input.hasAttribute('data-filter-all') ? ALL : input.value);
        });
      });
    }

    setFilter(filterLabel) {
      const inputs = [...this.querySelectorAll('[data-slider-filters] input')];
      const key = (el) => el.hasAttribute('data-filter-all') ? ALL : el.value;
      const prevInput = inputs.find((el) => key(el) === this.activeFilter);
      const input = inputs.find((el) => key(el) === filterLabel);
      const slider = this.querySelector('component-carousel')?.sliderObj;
      if (slider) {
        const current = slider.details().relativeSlide || 0;
        if (prevInput) prevInput._currentSlide = current;
        // Abort free-mode momentum before slides are shown/hidden.
        slider.moveToSlideRelative(current, true, 0);
      }
      this.activeFilter = filterLabel;
      if (input) input.checked = true;
      this.applyActiveFilter();
      if (slider && input) {
        slider.moveToSlideRelative(input?._currentSlide || 0, true, 0);
      }
    }

    applyActiveFilter() {
      const mount = this.querySelector('[data-slider-filters]');
      const othersLabel = mount?.dataset.filtersOthersLabel || '';
      this.activeFilter = this.activeFilter || this.collectFilters(othersLabel)[0];
      if (!this.activeFilter) return;

      this.querySelectorAll('[data-filter-label]').forEach((el) => {
        if (el.hasAttribute('data-async-source')) return;
        el.style.display = this.activeFilter === ALL || this.resolveFilterLabel(el, othersLabel) === this.activeFilter ? '' : 'none';
      });

      const slider = this.querySelector('component-carousel')?.sliderObj;
      if (slider) {
        // Recalc after show/hide (needed on first paint when the active group is small).
        slider.refresh();
      }
    }
  }

  customElements.define('slider-block-filters', SliderBlockFilters);
}
