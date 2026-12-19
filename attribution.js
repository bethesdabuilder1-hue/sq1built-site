(function () {
  var KEY = "sq1_attr";
  var FIELDS = ["landing_page", "referrer_url", "utm_source", "utm_medium", "utm_campaign"];

  function read() {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || "null");
    } catch (e) {
      return null;
    }
  }

  function write(data) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function param(name) {
    try {
      return new URLSearchParams(window.location.search).get(name) || "";
    } catch (e) {
      return "";
    }
  }

  function capture() {
    var data = read();
    var paramsPresent = param("utm_source") || param("utm_medium") || param("utm_campaign");
    if (!data) {
      var referrer = document.referrer || "";
      data = {
        landing_page: window.location.href,
        referrer_url: referrer,
        utm_source: param("utm_source"),
        utm_medium: param("utm_medium"),
        utm_campaign: param("utm_campaign")
      };
      write(data);
      return data;
    }
    if (paramsPresent) {
      if (param("utm_source")) data.utm_source = param("utm_source");
      if (param("utm_medium")) data.utm_medium = param("utm_medium");
      if (param("utm_campaign")) data.utm_campaign = param("utm_campaign");
      write(data);
    }
    if (!data.referrer_url && document.referrer) {
      try {
        var ref = new URL(document.referrer);
        if (ref.origin === window.location.origin) {
          data.referrer_url = document.referrer;
          write(data);
        }
      } catch (e) {}
    }
    return data;
  }

  function fill(data) {
    data = data || read() || capture();
    for (var i = 0; i < FIELDS.length; i++) {
      var name = FIELDS[i];
      var nodes = document.querySelectorAll('input[name="' + name + '"]');
      for (var j = 0; j < nodes.length; j++) {
        nodes[j].value = data[name] || "";
      }
    }
  }

  var data = capture();
  window.sq1AttributionFill = function () { fill(read() || data); };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { fill(data); });
  } else {
    fill(data);
  }

  document.addEventListener("submit", function () { fill(read() || data); }, true);
})();
