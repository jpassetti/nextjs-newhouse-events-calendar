/* IE11-compatible enhancement. Event content and QR images are already in the HTML. */
(function () {
  var slides = document.querySelectorAll('.portrait-slide');
  var index = 0;
  window.setInterval(function () {
    if (slides.length < 2 || window.innerWidth >= window.innerHeight) return;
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
