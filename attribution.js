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

  function sameOrigin(url) {
    try {
      return new URL(url, window.location.href).origin === window.location.origin;
    } catch (e) {
      return false;
    }
  }

  var data = read();
  var paramsPresent = param("utm_source") || param("utm_medium") || param("utm_campaign");

  if (!data) {
    data = {
      landing_page: window.location.href,
      referrer_url: document.referrer || "",
      utm_source: param("utm_source"),
      utm_medium: param("utm_medium"),
      utm_campaign: param("utm_campaign")
    };
    write(data);
  } else {
    var changed = false;
    if (document.referrer && sameOrigin(document.referrer)) {
      data.referrer_url = document.referrer;
      changed = true;
    }
    if (paramsPresent) {
      ["utm_source", "utm_medium", "utm_campaign"].forEach(function (name) {
        var value = param(name);
        if (value && data[name] !== value) {
          data[name] = value;
          changed = true;
        }
      });
    }
    if (changed) write(data);
  }

  function fillForms() {
    var forms = document.querySelectorAll("form");
    for (var i = 0; i < forms.length; i++) {
      var form = forms[i];
      for (var j = 0; j < FIELDS.length; j++) {
        var name = FIELDS[j];
        var input = form.querySelector('input[name="' + name + '"]');
        if (!input) {
          input = document.createElement("input");
          input.type = "hidden";
          input.name = name;
          form.appendChild(input);
        }
        input.value = data[name] || "";
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", fillForms);
  } else {
    fillForms();
  }

  document.addEventListener("reset", function () {
    setTimeout(fillForms, 0);
  }, true);
})();
