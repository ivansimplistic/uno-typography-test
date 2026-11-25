if(!customElements.get('deferred-content')) {
  class DeferredContent extends HTMLElement {
    constructor() {
      super();
      if (window.Shopify && Shopify.designMode) {
        this.loadContent();
        return;
      }
      let mode = this.dataset.mode || 'load';
      if (mode == 'scroll') {
        const offset = this.dataset.offset || '50%';
        const observer = new IntersectionObserver((entries, observer) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              observer.disconnect();
              this.loadContent();
            }
          });
        }, {
          root: null, // viewport
          rootMargin: `${offset} 0px ${offset} 0px`, // top, right, bottom, left
          threshold: 0 // trigger as soon as any part is visible within margin
        });
        
        observer.observe(this);
      } else if (mode == 'load' && document.readyState != 'complete') {
        window.addEventListener('load', this.loadContent.bind(this));
      } else {
        this.loadContent();
      }
    }
  
    loadContent() {
      const template = this.querySelector('template');
      if (!template) {
        return;
      }
      this.after(template.content);
      this.remove();
    }
  }
  
  customElements.define('deferred-content', DeferredContent);}
