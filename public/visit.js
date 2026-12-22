// Visit measurement for the Kadoa dataset sites; the same file ships in all nine.
//
// 1. First touch: records where the visit came from under the key and in the format that www.kadoa.com's contact and
//    signup forms read (kadoa-backend apps/dashboard/utils/firstTouch.ts). Kept in this tab's sessionStorage; nothing is
//    sent until the visitor submits a form.
// 2. Page views and clicks on "contact sales" links, through the Vercel Web Analytics script www.kadoa.com serves.
//    It sets no cookies. Kadoa's own team is left out.
//
// Runs only on www.kadoa.com, where the sites are proxied: elsewhere (local, previews) there is no endpoint.
(function () {
  if (window.location.hostname !== "www.kadoa.com") return;

  try {
    var KEY = "kadoa-first-touch";
    if (window.sessionStorage.getItem(KEY) === null) {
      var landing = new URL(window.location.href);
      var from = document.referrer ? new URL(document.referrer).hostname : "";
      var utm = function (name) {
        return landing.searchParams.get(name);
      };
      window.sessionStorage.setItem(
        KEY,
        JSON.stringify({
          utmSource: utm("utm_source"),
          utmMedium: utm("utm_medium"),
          utmCampaign: utm("utm_campaign"),
          utmContent: utm("utm_content"),
          utmTerm: utm("utm_term"),
          referrerHost: from && from !== landing.hostname ? from : null,
          landingPath: landing.pathname,
        }),
      );
    }
  } catch (error) {
    console.warn("[visit] session storage unavailable; the visit stays unattributed:", error && error.name);
  }

  window.va =
    window.va ||
    function () {
      (window.vaq = window.vaq || []).push(arguments);
    };
  window.va("beforeSend", function (event) {
    return document.cookie.split("; ").includes("kadoa-internal-user=1") ? null : event;
  });
  document.addEventListener("click", function (event) {
    var link = event.target instanceof Element ? event.target.closest('a[href*="/contact/sales"]') : null;
    if (!link) return;
    var params = new URL(link.href).searchParams;
    window.va("event", {
      name: "Dataset contact click",
      data: { dataset: params.get("dataset") || window.location.pathname.split("/")[1], cta: params.get("cta") || "" },
    });
  });

  var script = document.createElement("script");
  script.defer = true;
  script.src = "/_vercel/insights/script.js";
  document.head.appendChild(script);
})();
