if(!customElements.get('recommended-products')) {
  class RecommendedProducts extends HTMLElement {
    constructor() {
      super();
      if (this.dataset.load!='manual') {
        this.loadRecommendations();
      }
    }

    async loadRecommendations() {
      const isAsyncSource = this.hasAttribute('data-async-source');
      const awaitRoot = isAsyncSource ? this.closest('[data-await-async-sources]') : null;
      let templateRootElement = null;
      let itemsContent = null;

      if (isAsyncSource) {
        itemsContent = this.closest('.items-wrapper');
      } else {
        const templateContent = this.querySelector('template').content.cloneNode(true);
        templateRootElement = templateContent.querySelector('.products-carousel-root');
        itemsContent = templateRootElement.querySelector('.items-wrapper');
      }

      const productIds = this.dataset.productIds;
      const limit = this.dataset.limit;
      const intent = this.dataset.intent;
      const recommendationsUrl = this.dataset.recommendationsUrl || routes.product_recommendations_url;

      let queries = [];
      const ids = productIds && productIds.replaceAll(' ','').split(',') || [];
      for (let i = 0; i < ids.length; i++) {
        queries.splice(i, 0, {id: ids[i], intent: (intent=='related' ? 'related' : 'complementary')});
        if (i==0 && intent == 'mixed') {
          queries.push({id: ids[i], intent: 'related'});
        }
      }
      queries.forEach(x=>{x.url = recommendationsUrl + `?product_id=${x.id}&limit=${limit}&section_id=recommended_products_view&intent=${x.intent}` })
      var urls = queries.map(x=>{ return x.url});

      const data = urls.length > 0 ? await $s.getDataFromUrls(urls) : {};

      var cardsHtml = [];
      var parser = new DOMParser();
      var productsLoaded = {};
      var shown = 0;
      var sectionEl = this.closest('.shopify-section');

      queries.forEach(x=>{
        var url = x.url;
        var text = data[url];
        if(text && text.indexOf('data-recommendation-type')>-1) {
          var html = itemsContent && itemsContent.classList.contains('keen-slider') ? text : text.replaceAll('keen-slider-slide', 'grid-item');
          if (sectionEl) {
            html = html.replaceAll('recommended_products_view', sectionEl.id);
          }
          var doc = parser.parseFromString(html, 'text/html');
          doc.querySelectorAll('.product-card').forEach(card=>{
            if(shown < limit && !productsLoaded[card.dataset.productId]) {
              shown++;
              productsLoaded[card.dataset.productId] = 1;
              $s.asyncCards.applyColorScheme(card, this.dataset.cardsColorScheme, this.dataset.contentColorScheme);
              if (this.hasAttribute('data-card-title-heading')) $s.asyncCards.applyTitleHeading(card);
              const slide = card.parentNode;
              $s.asyncCards.stampFilterLabel(slide, this);
              cardsHtml.push(slide.outerHTML);
            }
          });
        }
      });
      if (this.dataset.shuffle) {
        const shuffle = (array) => {
          for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
          }
          return array;
        };
        cardsHtml = shuffle(cardsHtml);
      }

      if (isAsyncSource) {
        if (shown>0 && itemsContent) {
          this.insertAdjacentHTML('beforebegin', cardsHtml.join(''));
        }
        $s.asyncCards.notifyFiltersUpdated(this);
        this.remove();
        $s.asyncCards.settleSliderSource(awaitRoot);
        return;
      }

      itemsContent.innerHTML = cardsHtml.join('');
      if (shown>0) {
        this.style.display = '';
        $s.dispatchEvent(this, 'recommendations:show');
      } else {
        this.style.display = 'none';
        $s.dispatchEvent(this, 'recommendations:hide');
      }
      this.querySelector('.products-carousel-root')?.remove();
      this.insertAdjacentElement('beforeend', templateRootElement);
    }
  }
  customElements.define('recommended-products', RecommendedProducts);
}
