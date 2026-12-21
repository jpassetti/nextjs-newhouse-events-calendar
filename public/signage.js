/* IE11-compatible enhancement. Event content and QR images are already in the HTML. */
(function () {
  var slides = document.querySelectorAll('.portrait-slide');
  var landscapeCards = document.querySelectorAll('.landscape-card-wrapper .event-card');
  var landscapeSlides = document.querySelectorAll('.landscape-slide');
  var index = 0;
  var landscapeIndex = 0;

  function getPhotoFocusPercent(card, attribute) {
    var value = card.getAttribute(attribute);
    var percent;

    if (value === null || value === '') return 50;
    percent = Number(value);
    if (!isFinite(percent) || percent < 0 || percent > 100) return 50;
    return percent;
  }

  function reportImageError(source) {
    if (window.console && window.console.error) {
      window.console.error('Signage image failed to load: ' + source);
    }
  }

  function setLandscapeImageTreatment(card, cardIndex) {
    var image = card.querySelector('.event-image img');
    if (!image) return;

    function applyBackground(source, naturalWidth, naturalHeight) {
      if (window.innerWidth < window.innerHeight || !naturalWidth || !naturalHeight) return;
      source = source.replace(/(["\\])/g, '\\$1');
      var position = getPhotoFocusPercent(card, 'data-photo-focus-x') + '% ' +
        getPhotoFocusPercent(card, 'data-photo-focus-y') + '%';
      var selector = '.landscape-rotator .landscape-card-wrapper:nth-child(' + (cardIndex + 1) + ') .event-card';
      var style = document.createElement('style');
      var rules;

      if (naturalHeight > naturalWidth) {
        rules = [
          selector + ' .event-image-container{left:0;right:auto;width:40%;background-image:url("' + source + '");background-position:' + position + ';background-repeat:no-repeat;background-size:contain;}',
          selector + ' .event-details{left:auto;right:0;width:60%;}',
        ].join('\n');
      } else {
        rules = [
          selector + ' .event-image-container{left:0;right:auto;width:60%;background-image:url("' + source + '");background-position:' + position + ';background-repeat:no-repeat;background-size:cover;}',
          selector + ' .event-details{left:auto;right:0;width:40%;}',
        ].join('\n');
      }

      style.type = 'text/css';
      if (style.styleSheet) style.styleSheet.cssText = rules;
      else style.appendChild(document.createTextNode(rules));
      document.getElementsByTagName('head')[0].appendChild(style);
    }

    function applyFallbackImage() {
      image.onload = function () { applyBackground(image.src, image.naturalWidth, image.naturalHeight); };
      image.onerror = function () { reportImageError(image.src); };

      if (image.complete) {
        if (image.naturalWidth && image.naturalHeight) applyBackground(image.src, image.naturalWidth, image.naturalHeight);
        else reportImageError(image.src);
      }
    }

    var signageImageUrl = card.getAttribute('data-signage-photo-url');
    if (window.innerWidth >= window.innerHeight && signageImageUrl && signageImageUrl !== image.src) {
      var signageImage = new Image();
      signageImage.onload = function () {
        applyBackground(signageImage.src, signageImage.naturalWidth, signageImage.naturalHeight);
      };
      signageImage.onerror = function () {
        reportImageError(signageImage.src);
        applyFallbackImage();
      };
      signageImage.src = signageImageUrl;
    } else {
      applyFallbackImage();
    }
  }

  for (var cardIndex = 0; cardIndex < landscapeCards.length; cardIndex++) {
    setLandscapeImageTreatment(landscapeCards[cardIndex], cardIndex);
  }

  window.setInterval(function () {
    if (window.innerWidth >= window.innerHeight) {
      if (landscapeSlides.length < 2) return;
      landscapeSlides[landscapeIndex].style.display = 'none';
      landscapeIndex = (landscapeIndex + 1) % landscapeSlides.length;
      landscapeSlides[landscapeIndex].style.display = 'block';
      return;
    }

    if (slides.length < 2) return;
    slides[index].style.display = 'none';
    index = (index + 1) % slides.length;
    slides[index].style.display = 'block';
  }, 10000);

  window.setTimeout(function () {
    // An expired ISR page is served once while regeneration runs in the background.
    // Warm it first, then reload after one minute to pick up the regenerated HTML.
    var request = new XMLHttpRequest();
    request.open('GET', window.location.href, true);
    request.send();
    window.setTimeout(function () { window.location.reload(); }, 60000);
  }, 3600000);
}());
