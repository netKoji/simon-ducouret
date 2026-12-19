/* Variante : le mouvement. Chargé dans <head>, sans « defer » : il doit être là avant le premier affichage.
   Peu de choses, et chacune sert à quelque chose :
   1. les textes et les photos se dévoilent doucement en entrant à l'écran (attribut data-r dans les pages) ;
   2. d'une page à l'autre, la photo cliquée s'agrandit jusqu'à devenir la première photo du projet,
      et rapetisse à sa place au retour (attribut data-projet) ;
   3. la photo d'ouverture, l'en-tête et le survol des photos se règlent dans la feuille de style.
   Rien ne tourne en boucle, rien ne suit la souris. Qui a demandé à réduire les animations n'en voit aucune,
   et sans ce script le site s'affiche tel quel, sans mouvement. */
(function () {
  "use strict";

  var html = document.documentElement;
  if (!window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  html.classList.add("mouvement");

  /* ---------- La photo qui passe d'une page à l'autre ---------- */

  // « …/realisations/ilot-en-inox.html » → « ilot-en-inox » ; une autre page → null.
  function projetDe(adresse) {
    var m = /\/realisations\/([^\/?#]+)\.html/.exec(adresse || "");
    return m ? m[1] : null;
  }
  // L'accueil et la page Réalisations montrent les vignettes des projets.
  function pageDeVignettes(adresse) {
    try { return /\/(index\.html|realisations\.html)?$/.test(new URL(adresse, location.href).pathname); }
    catch (e) { return false; }
  }
  // La photo d'un projet sur cette page : sa vignette, ou sur sa fiche sa première photo.
  function photoDe(projet) {
    return projet ? document.querySelector('[data-projet="' + projet + '"]') : null;
  }
  function aLEcran(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  }
  function nommer(el) {
    if (!el || !aLEcran(el)) return null;
    el.style.viewTransitionName = "photo";
    return el;
  }
  function effacerLesNoms() {
    document.querySelectorAll("[data-projet]").forEach(function (el) { el.style.viewTransitionName = ""; });
  }

  // Dernier lien suivi : pour les navigateurs qui ne disent pas où l'on va.
  var dernierLien = "";
  document.addEventListener("click", function (ev) {
    var lien = ev.target.closest && ev.target.closest("a[href]");
    if (lien) dernierLien = lien.href;
  }, true);

  // Sur la page qu'on quitte.
  window.addEventListener("pageswap", function (ev) {
    if (!ev.viewTransition) return;
    var cible = (ev.activation && ev.activation.entry && ev.activation.entry.url) || dernierLien;
    var vers = projetDe(cible), ici = projetDe(location.href);
    effacerLesNoms();
    if (vers && pageDeVignettes(location.href)) nommer(photoDe(vers));
    else if (ici && pageDeVignettes(cible)) nommer(photoDe(ici));
  });

  // Sur la page d'arrivée, juste avant son premier affichage.
  window.addEventListener("pagereveal", function (ev) {
    effacerLesNoms();
    if (!ev.viewTransition) return;
    ev.viewTransition.ready.catch(function () {});
    var avant = (window.navigation && navigation.activation && navigation.activation.from && navigation.activation.from.url) || document.referrer;
    var ici = projetDe(location.href), de = projetDe(avant);
    var photo = null;
    if (ici && pageDeVignettes(avant)) photo = nommer(photoDe(ici));
    else if (de && pageDeVignettes(location.href)) photo = nommer(photoDe(de));
    if (photo) photo.classList.add("revele", "morphe"); // déjà en place : pas de dévoilement par-dessus
    ev.viewTransition.finished.catch(function () {}).then(effacerLesNoms);
  });

  /* ---------- Dévoilement à l'entrée à l'écran ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    try {
      var guetteur = new IntersectionObserver(function (entrees) {
        var rang = 0;
        entrees.forEach(function (x) {
          if (!x.isIntersecting) return;
          x.target.style.setProperty("--i", Math.min(rang++, 4));
          x.target.classList.add("revele");
          guetteur.unobserve(x.target);
        });
      }, { rootMargin: "0px 0px -7% 0px" });
      document.querySelectorAll("[data-r]").forEach(function (el) {
        if (!el.classList.contains("revele")) guetteur.observe(el);
      });
    } catch (e) {
      html.classList.remove("mouvement"); // au moindre souci, tout s'affiche sans mouvement
    }
  });
})();
