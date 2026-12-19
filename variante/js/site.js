/* Site de Simon Ducouret. Aucune dépendance.
   Sans JavaScript le site reste lisible : menus, pages, photos et liens fonctionnent. */
(function () {
  "use strict";

  var anime = document.documentElement.classList.contains("anime");

  // Fondu entre deux pages : s'il est abandonné (onglet en arrière-plan), ce n'est pas une erreur.
  window.addEventListener("pagereveal", function (ev) {
    if (!ev.viewTransition) return;
    ev.viewTransition.ready.catch(function () {});
    ev.viewTransition.finished.catch(function () {});
  });

  /* ---------- En-tête : s'efface à la descente, revient dès qu'on remonte ---------- */
  (function () {
    var entete = document.querySelector(".entete");
    if (!entete) return;
    var dernier = window.scrollY;
    var attente = false;
    function regler() {
      attente = false;
      var y = window.scrollY;
      if (y < 160 || y < dernier - 4) entete.classList.remove("cachee");
      else if (y > dernier + 4) entete.classList.add("cachee");
      dernier = y;
    }
    window.addEventListener("scroll", function () {
      if (!attente) { attente = true; requestAnimationFrame(regler); }
    }, { passive: true });
  })();

  /* ---------- Mouvement : les photos se lèvent en entrant à l'écran ---------- */
  if (anime) {
    var guetteur = new IntersectionObserver(function (entrees) {
      var rang = 0;
      entrees.forEach(function (x) {
        if (!x.isIntersecting) return;
        x.target.style.setProperty("--i", rang++);
        x.target.classList.add("vu");
        guetteur.unobserve(x.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    document.querySelectorAll(".carte-photo, .vue, .a-propos figure").forEach(function (cible) {
      cible.classList.add("a-voir");
      guetteur.observe(cible);
    });

    // Le pic-vert du logo donne trois coups de bec à l'arrivée sur l'accueil.
    var pic = document.querySelector(".ouverture") && document.querySelector(".entete .pic");
    if (pic) {
      setTimeout(function () {
        pic.classList.add("toque");
        pic.addEventListener("animationend", function () { pic.classList.remove("toque"); }, { once: true });
      }, 1500);
    }
  }

  /* ---------- Visionneuse : les photos d'une fiche projet en plein écran ---------- */
  (function () {
    var liens = Array.prototype.slice.call(document.querySelectorAll("a.vue"));
    if (!liens.length || !window.HTMLDialogElement) return;

    var boite = document.createElement("dialog");
    boite.className = "visionneuse";
    boite.setAttribute("aria-label", "Photo en grand");
    boite.innerHTML =
      '<button class="visionneuse-fermer" type="button" aria-label="Fermer"><span class="croix" aria-hidden="true"></span></button>' +
      '<figure><img alt=""></figure>' +
      '<div class="visionneuse-bas"><p class="visionneuse-legende"></p>' +
      '<div class="visionneuse-nav">' +
      '<button class="visionneuse-avant" type="button" aria-label="Photo précédente"><span class="fleche" aria-hidden="true"></span></button>' +
      '<span class="visionneuse-compte" aria-live="polite"></span>' +
      '<button class="visionneuse-apres" type="button" aria-label="Photo suivante"><span class="fleche" aria-hidden="true"></span></button>' +
      "</div></div>";
    document.body.appendChild(boite);

    var image = boite.querySelector("img");
    var cadre = boite.querySelector("figure");
    var compte = boite.querySelector(".visionneuse-compte");
    var toutes = liens;
    var rang = 0;

    // On ne fait défiler que les photos de la fiche d'où part le clic.
    function ouvrir(lien) {
      var fiche = lien.closest(".fiche") || document;
      var titre = fiche.querySelector("h1");
      liens = Array.prototype.slice.call(fiche.querySelectorAll("a.vue"));
      boite.querySelector(".visionneuse-legende").textContent = titre ? titre.textContent : "";
      boite.querySelector(".visionneuse-nav").hidden = liens.length < 2;
      montrer(liens.indexOf(lien));
      boite.showModal();
    }

    function montrer(n) {
      rang = (n + liens.length) % liens.length;
      var vignette = liens[rang].querySelector("img");
      image.classList.add("charge");
      image.alt = vignette ? vignette.alt : "";
      image.src = liens[rang].href;
      compte.textContent = (rang + 1) + " / " + liens.length;
    }
    image.addEventListener("load", function () { image.classList.remove("charge"); });

    toutes.forEach(function (lien) {
      lien.addEventListener("click", function (ev) {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; // ouverture dans un nouvel onglet : on laisse faire
        ev.preventDefault();
        ouvrir(lien);
      });
    });

    boite.querySelector(".visionneuse-fermer").addEventListener("click", function () { boite.close(); });
    boite.querySelector(".visionneuse-avant").addEventListener("click", function () { montrer(rang - 1); });
    boite.querySelector(".visionneuse-apres").addEventListener("click", function () { montrer(rang + 1); });
    cadre.addEventListener("click", function (ev) { if (ev.target === cadre) boite.close(); });
    boite.addEventListener("keydown", function (ev) {
      if (liens.length < 2) return;
      if (ev.key === "ArrowLeft") montrer(rang - 1);
      if (ev.key === "ArrowRight") montrer(rang + 1);
    });

    // Au doigt : glisser à gauche ou à droite pour changer de photo.
    var depart = null;
    cadre.addEventListener("touchstart", function (ev) { depart = ev.changedTouches[0].clientX; }, { passive: true });
    cadre.addEventListener("touchend", function (ev) {
      if (depart === null || liens.length < 2) return;
      var ecart = ev.changedTouches[0].clientX - depart;
      depart = null;
      if (Math.abs(ecart) > 45) montrer(rang + (ecart < 0 ? 1 : -1));
    }, { passive: true });
  })();

  /* ---------- Formulaire de contact ---------- */
  (function () {
    var formulaire = document.getElementById("message");
    if (!formulaire) return;

    // Le visiteur choisit d'être rappelé ou de recevoir un e-mail : seul le champ utile est affiché, demandé et envoyé.
    var moyens = formulaire.querySelectorAll("[data-moyen]");
    function reglerMoyen() {
      var voulu = formulaire.querySelector('input[name="reponse"]:checked').value;
      moyens.forEach(function (bloc) {
        var actif = bloc.getAttribute("data-moyen") === voulu;
        var champ = bloc.querySelector("input");
        bloc.hidden = !actif;
        champ.required = actif;
        champ.disabled = !actif;
      });
    }
    formulaire.querySelectorAll('input[name="reponse"]').forEach(function (r) { r.addEventListener("change", reglerMoyen); });
    reglerMoyen();

    // Pièce jointe : la taille maximale annoncée sous le champ est vérifiée avant l'envoi.
    var piece = formulaire.elements.piece_jointe;
    var limite = formulaire.querySelector("[data-taille-max]");
    var tailleMax = (limite ? parseFloat(limite.textContent) : 10) || 10;
    function verifierPiece() {
      var fichier = piece.files && piece.files[0];
      piece.setCustomValidity(fichier && fichier.size > tailleMax * 1048576
        ? "Ce fichier dépasse " + tailleMax + " Mo. Choisissez un fichier plus léger, ou envoyez-le ensuite par e-mail."
        : "");
    }
    piece.addEventListener("change", function () { verifierPiece(); piece.reportValidity(); });

    function merci(maquette) {
      var bloc = document.createElement("div");
      bloc.className = "merci";
      bloc.setAttribute("role", "status");
      bloc.tabIndex = -1;
      var titre = document.createElement("h2");
      titre.textContent = formulaire.getAttribute("data-merci-titre");
      var texte = document.createElement("p");
      texte.textContent = formulaire.getAttribute("data-merci-texte");
      if (maquette) {
        var note = document.createElement("p");
        note.className = "note";
        note.textContent = "Maquette : le formulaire n’est pas encore relié à une boîte mail, rien n’a été envoyé. Voici ce que le visiteur lira après l’envoi :";
        bloc.appendChild(note);
      }
      bloc.appendChild(titre);
      bloc.appendChild(texte);
      formulaire.replaceWith(bloc);
      bloc.focus({ preventScroll: true });
      bloc.scrollIntoView({ block: "center", behavior: anime ? "smooth" : "auto" });
    }

    // En cas d'échec : la saisie reste en place et un lien ouvre un e-mail déjà rempli.
    function echec() {
      var alerte = formulaire.querySelector(".erreur");
      if (!alerte) {
        alerte = document.createElement("p");
        alerte.className = "erreur";
        alerte.setAttribute("role", "alert");
        formulaire.querySelector(".envoi").before(alerte);
      }
      var c = formulaire.elements;
      var lien = document.createElement("a");
      lien.href = "mailto:" + formulaire.getAttribute("data-email") +
        "?subject=" + encodeURIComponent("Projet à " + c.commune.value) +
        "&body=" + encodeURIComponent(c.message.value + "\n\n" + c.prenom.value + ", " + c.commune.value);
      lien.textContent = formulaire.getAttribute("data-email");
      alerte.textContent = "";
      alerte.append("Votre message n’a pas pu être envoyé. Ce que vous avez écrit est conservé : vous pouvez réessayer, ou m’écrire directement à ", lien, ".");
    }

    formulaire.addEventListener("submit", function (ev) {
      ev.preventDefault();
      verifierPiece();
      if (!formulaire.reportValidity()) return;
      if (formulaire.elements.site_web.value) return; // champ piège : seuls les robots le remplissent

      // L'adresse d'envoi se règle dans contenu/site.js (contact.envoi). Vide : mode maquette, rien ne part.
      var adresse = formulaire.getAttribute("action");
      if (!adresse) { merci(true); return; }

      var bouton = formulaire.querySelector(".bouton");
      var donnees = new FormData(formulaire);
      bouton.disabled = true;
      bouton.textContent = "Envoi en cours…";
      fetch(adresse, { method: "POST", body: donnees, headers: { Accept: "application/json" } })
        .then(function (reponse) {
          if (!reponse.ok) throw new Error("Réponse " + reponse.status);
          merci(false);
        })
        .catch(function () {
          bouton.disabled = false;
          bouton.textContent = "Envoyer";
          echec();
        });
    });
  })();
})();
