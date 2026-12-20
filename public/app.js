(function () {
  var gsap = window.gsap;

  // Entrance animation for every marked block.
  if (gsap) {
    gsap.utils.toArray('.reveal').forEach(function (el, i) {
      gsap.from(el, { y: 24, opacity: 0, duration: 0.85, delay: 0.06 * i, ease: 'power3.out' });
    });

    // Count-up for balances and amounts.
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var target = parseFloat(el.getAttribute('data-count')) || 0;
      var box = { v: 0 };
      var paint = function () {
        el.textContent = box.v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      };
      paint();
      gsap.to(box, {
        v: target, duration: 1.3, ease: 'power2.out', delay: 0.15,
        onUpdate: paint,
        onComplete: function () {
          el.textContent = target.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        },
      });
    });
  }

  // Pointer tilt on the 3D card.
  var card = document.getElementById('card3d');
  if (card && window.matchMedia('(hover: hover)').matches) {
    var host = card.parentElement;
    host.addEventListener('pointermove', function (e) {
      var r = host.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - 0.5;
      var dy = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'rotateX(' + (9 - dy * 16).toFixed(2) + 'deg) rotateY(' + (-14 + dx * 18).toFixed(2) + 'deg)';
    });
    host.addEventListener('pointerleave', function () {
      card.style.transform = 'rotateX(9deg) rotateY(-14deg)';
    });
  }
})();
