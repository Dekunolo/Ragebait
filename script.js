// Le visionnage terminé est mémorisé pour conserver l’accès entre les pages.
const sectionUnlockKey = "5n-sections-unlocked";
let sectionsUnlocked = localStorage.getItem(sectionUnlockKey) === "true";
const mainNav = document.querySelector(".nav");
let sectionGate;

const updateSectionsAccess = () => {
  document.body.classList.toggle("sections-locked", !sectionsUnlocked);
  if (sectionGate) sectionGate.hidden = sectionsUnlocked;

  const videoStatus = document.querySelector("#video-status");
  if (videoStatus && sectionsUnlocked) {
    videoStatus.textContent = "Les sections sont débloquées.";
  }
};

if (mainNav) {
  sectionGate = document.createElement("aside");
  sectionGate.className = "section-gate";
  sectionGate.setAttribute("aria-label", "Débloquer les sections");
  sectionGate.innerHTML = `
    <p class="section-gate-label">Accès aux 5 étapes</p>
    <p>Regardez la vidéo du pied de page jusqu’au bout pour débloquer les sections.</p>
    <a class="section-gate-watch" href="index.html#video">Regarder la vidéo</a>
    <a class="section-gate-wheel" href="index.html#accueil">Non, je préfère tourner ma roue</a>
  `;
  mainNav.append(sectionGate);
}

updateSectionsAccess();

// Empêche les liens directs vers les étapes tant que la vidéo n’est pas terminée.
document.addEventListener("click", (event) => {
  if (sectionsUnlocked || !(event.target instanceof Element)) return;

  const link = event.target.closest("a[href]");
  if (!link || !/^(noter|nommer|neutraliser|naviguer|nourrir)\.html(?:$|[#?])/i.test(link.getAttribute("href"))) {
    return;
  }

  event.preventDefault();
  if (sectionGate) sectionGate.hidden = false;
}, true);

// Ouvre et referme le menu de navigation mobile.
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      // Referme le menu après la sélection d’une rubrique.
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

if (mainNav) {
  // Ajoute les réglages de thème et de taille de texte partagés par les pages.
  const themeToggle = document.createElement("button");
  themeToggle.className = "theme-toggle";
  themeToggle.type = "button";
  themeToggle.innerHTML = '<span class="theme-icon" aria-hidden="true"></span><span class="theme-label"></span>';
  mainNav.insertBefore(themeToggle, navLinks);

  const textSizeControl = document.createElement("div");
  textSizeControl.className = "text-size-control";
  textSizeControl.innerHTML = `
    <div class="text-size-slider" role="meter" aria-label="Taille du texte" aria-valuemin="80" aria-valuemax="130" aria-valuenow="100" aria-valuetext="Taille normale">
      <span></span>
    </div>
    <button class="text-charge-button" type="button"></button>
  `;
  mainNav.insertBefore(textSizeControl, navLinks);

  // Valeurs et état du réglage par maintien du bouton.
  const textSizeSlider = textSizeControl.querySelector(".text-size-slider");
  const textSizeFill = textSizeSlider.querySelector("span");
  const chargeButton = textSizeControl.querySelector(".text-charge-button");
  const minTextSize = 70;
  const maxTextSize = 130;
  const defaultTextSize = 100;
  const maxChargeDuration = 2500;
  let textSize = Number(localStorage.getItem("5n-text-size"));
  let nextTextSizeDirection = localStorage.getItem("5n-text-size-direction");
  let chargeStartedAt = 0;
  let chargeFrame = 0;
  let isCharging = false;

  if (!Number.isFinite(textSize) || textSize < minTextSize || textSize > maxTextSize) {
    textSize = defaultTextSize;
  }
  if (nextTextSizeDirection !== "smaller" && nextTextSizeDirection !== "larger") {
    nextTextSizeDirection = "smaller";
  }

  // Applique la taille choisie et met à jour son indicateur accessible.
  const updateTextSize = () => {
    document.documentElement.style.setProperty("--text-scale", String(textSize / 100));
    localStorage.setItem("5n-text-size", String(textSize));

    const position = ((textSize - minTextSize) / (maxTextSize - minTextSize)) * 100;
    textSizeSlider.setAttribute("aria-valuenow", String(Math.round(textSize)));
    textSizeSlider.setAttribute("aria-valuetext", textSize < 99
      ? "Texte plus petit"
      : textSize > 101 ? "Texte plus grand" : "Taille normale");
    textSizeFill.style.width = `${position}%`;
  };

  const updateChargeButton = () => {
    const directionLabel = nextTextSizeDirection === "smaller" ? "réduire" : "agrandir";
    chargeButton.textContent = nextTextSizeDirection === "smaller" ? "−" : "+";
    chargeButton.setAttribute("aria-label", isCharging
      ? `Charge en cours. Relâcher pour ${directionLabel} le texte`
      : `Maintenir pour ${directionLabel} le texte`);
    chargeButton.title = isCharging
      ? `Relâcher pour ${directionLabel} le texte`
      : `Maintenir pour ${directionLabel} le texte`;
  };

  // Anime la progression tant que le bouton reste maintenu.
  const updateChargeProgress = (now) => {
    if (!isCharging) return;
    const progress = Math.min((now - chargeStartedAt) / maxChargeDuration, 1);
    chargeButton.style.setProperty("--charge-progress", `${progress * 100}%`);
    if (progress < 1) chargeFrame = requestAnimationFrame(updateChargeProgress);
  };

  // Démarre puis termine l’ajustement, à la souris ou au clavier.
  const startCharging = (pointerEvent) => {
    if (isCharging) return;
    if (pointerEvent && pointerEvent.button !== 0) return;
    pointerEvent?.preventDefault();
    isCharging = true;
    chargeStartedAt = performance.now();
    chargeButton.classList.add("charging");
    updateChargeButton();
    chargeFrame = requestAnimationFrame(updateChargeProgress);
  };

  const stopCharging = (cancelled = false) => {
    if (!isCharging) return;
    isCharging = false;
    cancelAnimationFrame(chargeFrame);
    chargeButton.classList.remove("charging");
    chargeButton.style.setProperty("--charge-progress", "0%");

    const duration = performance.now() - chargeStartedAt;
    if (!cancelled && duration >= 150) {
      const amount = Math.min(duration / maxChargeDuration, 1) * 30;
      textSize = Math.max(minTextSize, Math.min(maxTextSize,
        defaultTextSize + (nextTextSizeDirection === "larger" ? amount : -amount)));
      nextTextSizeDirection = nextTextSizeDirection === "smaller" ? "larger" : "smaller";
      localStorage.setItem("5n-text-size-direction", nextTextSizeDirection);
      updateTextSize();
    }

    updateChargeButton();
  };

  updateTextSize();
  updateChargeButton();

  chargeButton.addEventListener("pointerdown", (event) => {
    startCharging(event);
    if (isCharging) chargeButton.setPointerCapture(event.pointerId);
  });
  chargeButton.addEventListener("pointerup", () => stopCharging());
  chargeButton.addEventListener("pointercancel", () => stopCharging(true));
  chargeButton.addEventListener("lostpointercapture", () => stopCharging(true));
  chargeButton.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      startCharging();
    }
  });
  chargeButton.addEventListener("keyup", (event) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      stopCharging();
    }
  });
  chargeButton.addEventListener("blur", () => stopCharging(true));

  // Restaure et met à jour le thème clair/sombre avec effet de lampe torche.
  const isFlashlightOn = localStorage.getItem("5n-flashlight") === "on";

  const updateTheme = (enabled) => {
    document.body.classList.toggle("flashlight-mode", enabled);
    themeToggle.setAttribute("aria-pressed", String(enabled));
    themeToggle.setAttribute("aria-label", enabled
      ? "Désactiver le mode sombre et revenir au mode clair"
      : "Activer le mode sombre");
    themeToggle.title = enabled ? "Revenir au mode clair" : "Activer le mode sombre";
    themeToggle.querySelector(".theme-icon").textContent = enabled ? "☼" : "☾";
    themeToggle.querySelector(".theme-label").textContent = enabled ? "Mode clair" : "mode sombre";
    localStorage.setItem("5n-flashlight", enabled ? "on" : "off");
  };

  updateTheme(isFlashlightOn);

  themeToggle.addEventListener("click", (event) => {
    if (event.clientX || event.clientY) {
      document.documentElement.style.setProperty("--flashlight-x", `${event.clientX}px`);
      document.documentElement.style.setProperty("--flashlight-y", `${event.clientY}px`);
    }

    updateTheme(!document.body.classList.contains("flashlight-mode"));
  });

  document.addEventListener("pointermove", (event) => {
    if (!document.body.classList.contains("flashlight-mode")) return;
    document.documentElement.style.setProperty("--flashlight-x", `${event.clientX}px`);
    document.documentElement.style.setProperty("--flashlight-y", `${event.clientY}px`);
  });
}

// Roue de la page d’accueil : rotation, étapes déployées et navigation.
const wheel = document.querySelector("#wheel");

if (wheel) {
  // État de rotation et éléments de la roue utilisés pour chaque étape.
  const names = ["Noter", "Nommer", "Neutraliser", "Naviguer", "Nourrir"];
  const links = ["noter.html", "nommer.html", "neutraliser.html", "naviguer.html", "nourrir.html"];
  const steps = Array.from(wheel.querySelectorAll(".orbit-word"));
  const center = document.querySelector("#wheel-center");
  const card = document.querySelector("#deployed-card");
  const cardName = document.querySelector("#deployed-name");
  const cardLink = document.querySelector("#deployed-link");
  const instruction = document.querySelector("#wheel-instruction");

  let checkpoint = 0;
  let dragProgress = 0;
  let dragging = false;
  let lastAngle = 0;

  const setWheel = (rotation) => {
    wheel.style.transform = `rotate(${rotation}deg)`;
  };

  // Met à jour l’étape active, son texte et le lien vers sa page.
  const deploy = (count) => {
    steps.forEach((step, index) => {
      step.classList.toggle("deployed", index === count - 1);
    });
    wheel.dataset.resistance = String(count);

    wheel.setAttribute("aria-valuenow", String(count));
    wheel.setAttribute("aria-valuetext", count
      ? `Étape ${String(count).padStart(2, "0")} sur ${names.length} : ${names[count - 1]}`
      : "Aucune étape déployée");

    if (count > 0) {
      instruction?.classList.add("hidden");
      center.innerHTML = `<span>Étape ${String(count).padStart(2, "0")}</span><strong>${names[count - 1]}</strong>`;
    } else {
      instruction?.classList.remove("hidden");
      center.innerHTML = "<span>Commencer</span><strong>Tournez pour découvrir</strong>";
    }

    if (count === 0) {
      card.classList.remove("visible");
    } else {
      cardName.textContent = names[count - 1];
      cardLink.href = links[count - 1];
      card.classList.add("visible");
      card.firstElementChild.textContent = "Ouvrir cette étape";
    }
  };

  // Calcule l’angle du pointeur autour du centre de la roue.
  const getPointerAngle = (event) => {
    const rect = wheel.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180 / Math.PI;
  };

  // Rotation à la souris ou au doigt, avec une résistance croissante.
  wheel.addEventListener("pointerdown", (event) => {
    if (checkpoint >= names.length) return;
    dragging = true;
    dragProgress = 0;
    lastAngle = getPointerAngle(event);
    wheel.classList.add("dragging");
    wheel.setPointerCapture(event.pointerId);
  });

  wheel.addEventListener("pointermove", (event) => {
    if (!dragging) return;

    const angle = getPointerAngle(event);
    let delta = angle - lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastAngle = angle;

    const incrementalTurn = (pointerDelta) => {
      const resistance = 1 + checkpoint * 0.55;
      return pointerDelta * (0.16 / resistance);
    };

    dragProgress += incrementalTurn(delta);
    if (dragProgress < 0) dragProgress = 0;
    if (dragProgress > 72) dragProgress = 72;

    setWheel(checkpoint * 72 + dragProgress);

  });

  const releaseWheel = () => {
    if (!dragging) return;
    dragging = false;
    wheel.classList.remove("dragging");

    if (dragProgress >= 72) {
      checkpoint += 1;
      dragProgress = 0;
      setWheel(checkpoint * 72);
      deploy(checkpoint);
    } else {
      setWheel(checkpoint * 72);
    }
  };

  wheel.addEventListener("pointerup", releaseWheel);
  wheel.addEventListener("pointercancel", releaseWheel);

  // Les flèches permettent aussi de parcourir la roue au clavier.
  wheel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" && checkpoint < names.length) {
      event.preventDefault();
      checkpoint += 1;
      setWheel(checkpoint * 72);
      deploy(checkpoint);
    }
    if (event.key === "ArrowLeft" && checkpoint > 0) {
      event.preventDefault();
      checkpoint -= 1;
      setWheel(checkpoint * 72);
      deploy(checkpoint);
    }
  });

  // Ouvre l’étape sélectionnée seulement si le visionnage est terminé.
  steps.forEach((step) => {
    step.addEventListener("click", () => {
      const stepIndex = Number(step.dataset.step);
      if (stepIndex === checkpoint - 1) {
        if (sectionsUnlocked) {
          window.location.href = step.dataset.page;
        } else if (sectionGate) {
          sectionGate.hidden = false;
        }
      }
    });
  });

  deploy(0);
}

// Le lecteur YouTube débloque les étapes lorsque son état passe à « terminé ».
const videoContainer = document.querySelector("#footer-video-player");
const videoStatus = document.querySelector("#video-status");

if (videoContainer) {
  window.onYouTubeIframeAPIReady = () => {
    new window.YT.Player(videoContainer.querySelector("#footer-video-frame"), {
      videoId: videoContainer.dataset.videoId,
      playerVars: { playsinline: 1, rel: 0, start: 475 },
      events: {
        onStateChange: (event) => {
          if (event.data === window.YT.PlayerState.ENDED) {
            sectionsUnlocked = true;
            localStorage.setItem(sectionUnlockKey, "true");
            updateSectionsAccess();
          }
        },
        onError: () => {
          videoStatus.textContent = "La vidéo n’a pas pu être chargée. Vérifiez votre connexion, puis actualisez la page.";
        }
      }
    });
  };

  const playerApi = document.createElement("script");
  playerApi.src = "https://www.youtube.com/iframe_api";
  playerApi.async = true;
  playerApi.onerror = () => {
    videoStatus.textContent = "La vidéo n’a pas pu être chargée. Vérifiez votre connexion, puis actualisez la page.";
  };
  document.head.append(playerApi);
}