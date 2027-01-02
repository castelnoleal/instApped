/* instApped builder: phone previews keep a real phone's proportions.
   The app inside a phone frame is laid out at a phone's width (380 px) and scaled down to fit the frame,
   so a small preview shows the same layout as a phone, only smaller, instead of a squeezed one. */
(function (root) {
  "use strict";
  var DEVICE_W = 380;
  function apply(box) {
    var f = box.querySelector(":scope > iframe"); if (!f) return;
    var cs = getComputedStyle(box);
    var w = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var h = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    if (w <= 0 || h <= 0) return;
    // Size the browsing context before scaling the entire device to fit.
    if (f.id === "prevFrame") {
      var wide = box.closest(".wide");
      var width = wide ? w : 390;
      var height = wide ? h : Math.max(724, Math.min(844, h * width / Math.min(width,w)));
      var scale = Math.min(1,w/width,h/height);
      f.style.width = width+"px";
      f.style.height = height+"px";
      f.style.transformOrigin = "center";
      f.style.transform = "translate(-50%,-50%) scale("+scale+")";
      f.style.borderRadius = wide ? "0" : "14px";
      f.dataset.scale = String(scale);
      return;
    }
    var k = Math.min(1, w / DEVICE_W), vw = k < 1 ? DEVICE_W : w;
    f.style.width = vw + "px";
    f.style.height = (h / k) + "px";
    f.style.transform = k < 1 ? "scale(" + k + ")" : "";
    f.style.transformOrigin = "0 0";
    f.style.borderRadius = Math.round(28 / k) + "px";
    f.setAttribute("data-scale", k.toFixed(3));
  }
  var ro = typeof ResizeObserver === "function" ? new ResizeObserver(function (list) { list.forEach(function (e) { apply(e.target); }); }) : null;
  function fit(box) { if (!box || box.__iabFit) return; box.__iabFit = true; box.classList.add("fitted"); apply(box); if (ro) ro.observe(box); else window.addEventListener("resize", function () { apply(box); }); }
  function fitAll(sel, scope) { Array.prototype.forEach.call((scope || document).querySelectorAll(sel), fit); }
  root.IABuilderFit = { fit: fit, fitAll: fitAll, apply: apply, DEVICE_W: DEVICE_W };
})(window);
