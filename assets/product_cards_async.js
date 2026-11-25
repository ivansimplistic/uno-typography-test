if (!customElements.get('product-cards-async')) {
  class ProductCardsAsync extends HTMLElement {
    constructor() {
      super();
      this.loadProducts();
    }

    async loadProducts() {
      const awaitRoot = this.closest('[data-await-async-sources]');
      const itemsContent = this.closest('.items-wrapper');
      const url = this.dataset.url;
      const limit = parseInt(this.dataset.limit, 10) || 10;
      let shown = 0;

      if (!url) {
        this.remove();
        $s.asyncCards.settleSliderSource(awaitRoot);
        return;
      }

      try {
        const text = await $s.get({ url });
        if (!text || !itemsContent) return;

        const cardsHtml = [];
        const productsLoaded = {};
        const parser = new DOMParser();
        const html = itemsContent.classList.contains('keen-slider')
          ? text
          : text.replaceAll('keen-slider-slide', 'grid-item');
        const doc = parser.parseFromString(html, 'text/html');

        doc.querySelectorAll('.product-card').forEach((card) => {
          if (shown >= limit || productsLoaded[card.dataset.productId]) return;
          shown++;
          productsLoaded[card.dataset.productId] = 1;

          $s.asyncCards.applyColorScheme(card, this.dataset.cardsColorScheme, this.dataset.contentColorScheme);
          if (this.hasAttribute('data-card-title-heading')) $s.asyncCards.applyTitleHeading(card);
          const slide = card.parentNode;
          $s.asyncCards.stampFilterLabel(slide, this);
          cardsHtml.push(slide.outerHTML);
        });

        if (shown > 0) {
          this.insertAdjacentHTML('beforebegin', cardsHtml.join(''));
          $s.asyncCards.notifyFiltersUpdated(this);
        }
      } finally {
        this.remove();
        $s.asyncCards.settleSliderSource(awaitRoot);
      }
    }
  }

  customElements.define('product-cards-async', ProductCardsAsync);
}
