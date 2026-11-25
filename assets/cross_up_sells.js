var crossUpSellPopupTemplate = null;
async function showCrossUpSellPopup(formData, params, submitHandler) {
  var data = Object.fromEntries(formData);
  function getMainItem(data) {
    var item = {properties:{}};
    for (key in data) {
      if (key.indexOf('items[') == -1) {
        item[key] = data[key];
        if (key.indexOf('properties[') > -1) {
          var prop = key.split('[')[1].split(']')[0];
          item.properties[prop] = data[key];
        }
      }
    }
    return item;
  }

  function getNextItemIndex(data) {
    var maxIndex = 0;
    for (key in data) {
      if (key.indexOf('items[') > -1) {
        var index = key.split('[')[1].split(']')[0];
        maxIndex = Math.max(maxIndex, index/1+1);
      }
    }
    return maxIndex;
  }

  var config = params.dataset;
  config.purchaseType = config.purchaseType || 'match';
  
  //async start loading cart before getting products "synchronously";
  if (config.verifyItemInCartFunction) {
    var promiseGetCart = $s.getDataFromUrls(routes.cart_url + '.json');
  }

  var htmlItems = '';
  var itemsQuantity = 0;
  var formContainer = null;
  var useProductButton = config.crosssellProductAddButton=='true' && config.crosssellAllowMultipleSelection!='true';
  var variantOptions = [];
  var sourceSubscription = false; //'selling_plan'
  var destinySubscription = false;
  var mainItem = getMainItem(data);
  var nextItemIndex = getNextItemIndex(data);
  var popupTemplatePromise = crossUpSellPopupTemplate ? null : $s.get({
    url: routes.root_url + '?section_id=cross_up_sells_popup',
    success: (data)=>{
      crossUpSellPopupTemplate = new DOMParser().parseFromString(data, 'text/html').querySelector('.shopify-section').innerHTML;
    }
  });

  if (mainItem) {
    if (mainItem.selling_plan) {
      sourceSubscription = 'selling_plan';
    }
  }

  var products = [];
  products = await $s.getProducts(config.productHandles.split(','))
  
  var productsArray = Object.keys(products).map(x=>products[x]);

  //replace product id and variant ids with subscription id product if necessary.
  productsArray.forEach(function(product) {
    var meta = product.metafields ? product.metafields.subscriptions : null;
    if (product.selling_plan_groups && product.selling_plan_groups.length > 0) {
      // new selling plans integration
      if (product.requires_selling_plan
        || (sourceSubscription && config.purchaseType=='match')
        || (config.purchaseType=='subscription')
          ) {
        //set selling plan ids & price
        destinySubscription = product.subscription_type = 'selling_plan';
        //match selling plan option
        let plan;
        let planAlternate;
        let possibleFrequencyMatch = mainItem.selling_plan_frequency.match(/[0-9]{1,2} day|[0-9]{1,2} month|[0-9]{1,2} week|daily|monthly|weekly/gi);
        for (let i=0; i<product.selling_plan_groups.length; i++) {
          const group = product.selling_plan_groups[i];
          for (let j=0; j<group.selling_plans.length; j++) {
            if (group.selling_plans[j].name==mainItem.selling_plan_frequency) {
              plan = group.selling_plans[j];
              break;
            } else if (possibleFrequencyMatch && group.selling_plans[j].name.toLowerCase().indexOf(possibleFrequencyMatch[0].toLowerCase()) > -1) {
              planAlternate = group.selling_plans[j];
            }
          }
        }
        if (!plan && planAlternate) {
          plan = planAlternate;
        }
        product.variants.forEach(function(variant) {
          let spAlloc = plan ? variant.selling_plan_allocations.find(x=>x.selling_plan_id==plan.id) : variant.selling_plan_allocations[0]
          variant.original_price = variant.price;
          variant.price = spAlloc.price;
          variant.selling_plan_id = spAlloc.selling_plan_id;
        })
      }

    }
  });



  if (config.verifyItemInCartFunction) {
    var cart = JSON.parse((await promiseGetCart));
    var itemIsInCart = new Function('return '+config.verifyItemInCartFunction)();
    if (itemIsInCart(productsArray, cart)) {
      submitHandler(formData);
      return; //product(s) already in cart
    }
  }

  for (var dataProp in data) {
    if (dataProp.indexOf('swatch-')==0) {
      variantOptions.push(data[dataProp]);
    }
  }

  //
  var variantsTargetMap = JSON.parse(config.variantsTarget);
  for (var handle in products) {
    if (products[handle] && products[handle].available) {
      var product = products[handle];
      itemsQuantity++;
      //variant matching
      var variant = null;
      if (variantsTargetMap[''+mainItem.id]) {
        variant = product.variants.find((x)=>x.id==variantsTargetMap[''+mainItem.id]);
      }

      if (variant == null) {
        //match variant with same options values
        variant = product.variants.find((x)=>{
          return x.options.length==variantOptions.length
            && x.options.every((val, index) => val === variantOptions[index]);
        });

      }

      if (variant == null) {
        //if no match, use the first available variant
        variant = product.variants.find((x)=>x.available);
      }

      var inputControl = '';
      if (config.crosssellAllowMultipleSelection=='true') {
        inputControl = `<input tabindex="-1" type="checkbox" id="chk-cross-up-sell-${handle}" class="checkbox-custom input-include" value="${variant.id}" />
        <label tabindex="0" for="chk-cross-up-sell-${handle}" class="checkbox-custom-label"><div class="span">Add</div></label>`;
      } else {
        inputControl = `<input tabindex="-1" type="radio" name="cross-up-sell-selector" id="chk-cross-up-sell-${handle}" class="radio-custom input-include" value="${variant.id}" />
        <label tabindex="0" for="chk-cross-up-sell-${handle}" class="radio-custom-label"><div class="span">Add</div></label>`;
      }
      var imageUrl = '';
      if (variant.image_id) {
        let image = product.images.find(x=>x.id==variant.image_id);
        imageUrl = image.src;
      } else {
        imageUrl = variant.featured_image ? variant.featured_image.src : (product.images[0].src || product.images[0]);
      }
      
      var item = `
        <div class="item keen-slider-slide">
          <div class="product-card common-card">
            <div class="img-wrap"><img class="img lazyload" data-sizes="auto" data-src="${$s.imgUrlFilter(imageUrl, '360x')}360w, ${$s.imgUrlFilter(imageUrl, '540x')} 540w, ${$s.imgUrlFilter(imageUrl, '720x')} 720w, ${$s.imgUrlFilter(imageUrl, '900x')} 900w" alt="" /></div>
            <div class="info">
              <div class="title">${product.title}</div>
              <div class="price">${$s.formatMoney(variant.price).replace('.00', '')}</div>
            </div>
            ${inputControl}
            `+ (useProductButton ? `<button type="button" class="btn btn-select">Add</button>` : ``)+`
          </div>
        </div>
      `;
      htmlItems += item;
    }
  }

  if (itemsQuantity==0) {
    submitHandler(formData);
    return; //no products available
  }

  if (popupTemplatePromise) {
    await popupTemplatePromise;
  }
  var headContentHtml = `<div class="message h5"></div>`;
  var html = `<div data-items-quantity="${itemsQuantity}" class="cross-up-sell-form scheme color-scheme-1 products-slider `
      + (config.crosssellAllowMultipleSelection=='true' ? 'multiple-selection' : 'single-selection') 
      + (useProductButton ? ' product-button' : '') 
      + ' mode-' + config.mode
      + (config.crosssellGwp=='true' ? ' is-gwp' : '') 
      + `">
      ` + crossUpSellPopupTemplate.replace('[headContentHtml]', headContentHtml).replace('[itemsHtml]', htmlItems) + `
      <div class="actions">
        `+ (!useProductButton ? `<button type="button" class="btn btn-yes one-half small--one-whole">Add</button>` : ``)+`
        <button type="button" class="btn v2 btn-no one-half small--one-whole">No, thanks</button>
      </div>
    </div>`;

  var answer = ''; // default value on close, '' to do nothing, 'no' to add original data on close
  async function onModalClose() {
    if (answer=='no') {
      submitHandler(formData);
    } else if(answer=='yes') {
      //get id, quantity and properties of original item/s;
      var quantity = data.quantity || 1;
      var newIds = [];
      document.querySelectorAll('.cross-up-sell-form .input-include:checked').forEach(function(chk) {
        newIds.push(chk.value);
      })
      if (config.mode=='up') {
        formData.set('id', newIds[0]);
        formData.set('properties[_crossupsell]', newIds[0]);
      } else {
        var isBundle = config.crosssellMakeBundle=='true';
        var crossQuantity = isBundle && config.crosssellGwp!='true' ? mainItem.quantity : 1;
        var crossProperties = config.crosssellDuplicateProperties=='true' ? Object.assign({}, mainItem.properties) : {};
        var newItem = {quantity: crossQuantity};
        crossProperties._crossupsell = 'cross';
        if (config.discountCode) {
          crossProperties._discount_code = config.discountCode;
        }
        if (isBundle) {
          mainItem.properties = mainItem.properties || {};
          var bundleId = mainItem.properties['_bundle_id'] || Math.floor(Math.random()*8999+1000) + new Date().toISOString().match(/[0-9]/g).join('');
          if (!mainItem.properties['_bundle_id']) {
            formData.append('properties[_bundle_id]', bundleId);
            formData.append('properties[_bundle_item]', 'main');
          }
          crossProperties['_bundle_id'] = bundleId;
          crossProperties['_bundle_item'] = config.crosssellGwp=='true' ? 'related_single' : 'related_multiple';
        }
        newItem['properties'] = crossProperties;
        newIds.forEach(function(id) {
          var item = Object.assign({}, newItem);
          item.id = id;
          if (destinySubscription=='selling_plan') {
            let product = productsArray.find(p=>p.variants.find(v=>v.id==item.id));
            if (product.subscription_type) {
              let variant = product.variants.find(v=>v.id==item.id);
              //set same as source subscription parameters or use settings from the target product
              item.selling_plan = variant.selling_plan_id;
            }
          }
          for (var att in item) {
            if (att == 'properties') {
              for (var prop in item[att]) {
                formData.append('items['+nextItemIndex+'][properties['+prop+']]', item[att][prop]);
              }
            } else {
              formData.append('items['+nextItemIndex+']['+att+']', item[att]);
            }
          }
          nextItemIndex++
        })
      }
      submitHandler(formData);
    }
  }

  $s.closeModal();
  var modal = $s.openModal(html, 'cross-up-sell-modal', {close: onModalClose});
  formContainer = document.querySelector('.cross-up-sell-form');
  
  var sliderWrapper = formContainer.querySelector('.keen-slider');
  var breakpoints = {};
  breakpoints['(max-width: '+ window.breakpoints.medium +')'] = {
    slidesPerView:  1.8,
  }
  breakpoints['(max-width: '+ window.breakpoints.small +')'] = {
    slidesPerView:  1.3,
  }
  var slider = new KeenSlider(sliderWrapper, {
    centered: true,
    mode: "free-snap",
    loop: true,
    slidesPerView: 3,
    dots: '.keen-dots',
    spacing: 20,
    breakpoints: breakpoints
  }); 

  function actionNo() {
    answer = 'no'
    modal.close();
  }
  function actionYes() {
    if (formContainer.querySelectorAll('.input-include:checked').length == 0) {
      if (itemsQuantity==1) {
        formContainer.querySelector('.input-include').checked = true;
      } else {
        //must select one product
        return false;
      }
    }

    if (config.redirectToCheckout=='true') {
      //automatically redirect to checkout
      var origSuccess = $s.addToCartSuccess;
      var origFail = $s.addToCartFail;
      $s.addToCartSuccess = function() {
        restoreCallbacks();
        $s.checkout();
      };
      $s.addToCartFail = function() {
        restoreCallbacks();
        $s.addToCartFail.apply(this, arguments);
      }
      function restoreCallbacks() {
        $s.addToCartSuccess = origSuccess;
        $s.addToCartFail = origFail;
      }
    }

    answer = 'yes';
    modal.close();
    return true;
  }
  var elMessage = formContainer.querySelector('.message');
  var btnNo = formContainer.querySelector('.btn-no');
  var btnYes = formContainer.querySelector('.btn-yes');
  var btnsSelect = formContainer.querySelectorAll('.btn-select');
  var chksInclude = formContainer.querySelectorAll('.input-include');

  elMessage.innerHTML = config.message;
  btnNo.addEventListener('click', actionNo);
  if (btnYes) {
    btnYes.addEventListener('click', actionYes);
  }
  btnsSelect.forEach(function(btn) {
    btn.addEventListener('click', function() {
      btn.closest('.item').querySelector('.input-include').checked = true;
      actionYes();
    })
  });

  //modal opened, all ready
  $s.hideLoadingOverlay();
  if (config.crosssellGwp=='true') {
    //automatically add products if possible, otherwise continue without adding.
    formContainer.querySelectorAll('.input-include').forEach(e=>e.checked = true);
    if (!actionYes()) {
      actionNo();
    }
  }
}

