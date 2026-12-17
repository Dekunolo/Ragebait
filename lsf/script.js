// Le visionnage terminé est mémorisé pour conserver l’accès entre les pages.
const sectionUnlockKey = "5n-sections-unlocked";
const sectionUnlockMethodKey = "5n-sections-unlock-method";
const wheelUnlockChoiceKey = "5n-wheel-unlock-chosen";
const wheelProgressKey = "5n-wheel-unlock-progress";
const popupDismissedAtKey = "5n-unlock-popup-dismissed-at";
const popupIntervalMs = 10_000;
let sectionsUnlocked = localStorage.getItem(sectionUnlockKey) === "true";
let wheelUnlockChosen = !sectionsUnlocked && localStorage.getItem(wheelUnlockChoiceKey) === "true";
const mainNav = document.querySelector(".nav");
const brandLink = mainNav?.querySelector(".brand");
if (brandLink) {
  brandLink.href = window.location.href;
  brandLink.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const savedProgress = Number(localStorage.getItem(wheelProgressKey));
    const unlockMethod = localStorage.getItem(sectionUnlockMethodKey);
    const unlockedByWheel = localStorage.getItem(sectionUnlockKey) === "true"
      && (unlockMethod === "wheel" || (!unlockMethod && savedProgress === 5));

    localStorage.setItem(wheelProgressKey, "0");
    if (unlockedByWheel) {
      localStorage.removeItem(sectionUnlockKey);
      localStorage.removeItem(sectionUnlockMethodKey);
      localStorage.setItem(wheelUnlockChoiceKey, "true");
    }
    sessionStorage.removeItem(popupDismissedAtKey);
    window.location.reload();
  });
}

let sectionGate;
let sectionGateOverlay;
let sectionGateTimer;

const showSectionGate = () => {
  if (sectionsUnlocked || !sectionGateOverlay) return;
  sectionGateOverlay.hidden = false;
  sectionGate.querySelector("a")?.focus({ preventScroll: true });
};

// Programme la prochaine apparition tant que l’accès n’est pas débloqué.
const scheduleSectionGate = (delay) => {
  window.clearTimeout(sectionGateTimer);
  if (sectionsUnlocked || !sectionGateOverlay) return;

  sectionGateTimer = window.setTimeout(() => {
    showSectionGate();
    scheduleSectionGate(popupIntervalMs);
  }, delay);
};

const dismissSectionGate = () => {
  if (!sectionGateOverlay || sectionsUnlocked) return;
  sectionGateOverlay.hidden = true;
  sessionStorage.setItem(popupDismissedAtKey, String(Date.now()));
  scheduleSectionGate(popupIntervalMs);
};

const updateSectionsAccess = () => {
  document.body.classList.toggle("sections-locked", !sectionsUnlocked);
  if (sectionsUnlocked) {
    if (sectionGateOverlay) sectionGateOverlay.hidden = true;
    window.clearTimeout(sectionGateTimer);
  }

  const videoStatus = document.querySelector("#video-status");
  if (videoStatus && sectionsUnlocked) {
    videoStatus.textContent = "Les sections sont débloquées.";
  }
};

if (mainNav) {
  sectionGateOverlay = document.createElement("div");
  sectionGateOverlay.className = "section-gate-overlay";
  sectionGateOverlay.hidden = true;
  sectionGate = document.createElement("section");
  sectionGate.className = "section-gate";
  sectionGate.setAttribute("role", "dialog");
  sectionGate.setAttribute("aria-modal", "true");
  sectionGate.setAttribute("aria-labelledby", "section-gate-title");
  sectionGate.innerHTML = `
    <p class="section-gate-label">Accès aux 5 étapes</p>
    <h2 id="section-gate-title">Débloquez les cinq étapes</h2>
    <p>Regardez la vidéo du pied de page jusqu’au bout pour débloquer les sections.</p>
    <a class="section-gate-watch" href="index.html#video">Regarder la vidéo</a>
    <a class="section-gate-wheel" href="index.html#accueil">Je ne soutiens pas les petits createurs</a>
  `;
  const switcher = document.querySelector(".language-switch");
  const brand = mainNav.querySelector(".brand");
  if (switcher && brand) {
    const currentLanguage = switcher.querySelector('a[aria-current="page"]');
    const languageLabel = switcher.getAttribute("aria-label")
      || switcher.querySelector("strong")?.textContent.trim()
      || "Language";
    const languageToggle = document.createElement("button");
    languageToggle.className = "language-switch-toggle";
    languageToggle.type = "button";
    languageToggle.textContent = currentLanguage?.textContent.trim() || languageLabel;
    languageToggle.setAttribute("aria-label", languageLabel);
    languageToggle.setAttribute("aria-expanded", "false");

    const languageOptions = document.createElement("div");
    languageOptions.className = "language-switch-options";
    languageOptions.id = "language-switch-options";
    languageOptions.hidden = true;
    languageToggle.setAttribute("aria-controls", languageOptions.id);
    switcher.querySelectorAll("a").forEach((link) => languageOptions.append(link));
    switcher.replaceChildren(languageToggle, languageOptions);
    switcher.classList.add("language-switch-header");
    brand.insertAdjacentElement("afterend", switcher);

    const closeLanguageOptions = () => {
      languageOptions.hidden = true;
      languageToggle.setAttribute("aria-expanded", "false");
    };

    languageToggle.addEventListener("click", () => {
      languageOptions.hidden = !languageOptions.hidden;
      languageToggle.setAttribute("aria-expanded", String(!languageOptions.hidden));
    });
    document.addEventListener("click", (event) => {
      if (!switcher.contains(event.target)) closeLanguageOptions();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeLanguageOptions();
    });
  }
  sectionGateOverlay.append(sectionGate);
  document.body.append(sectionGateOverlay);

  sectionGate.querySelector(".section-gate-wheel").addEventListener("click", () => {
    if (sectionsUnlocked) return;

    const wheel = document.querySelector("#wheel");
    const storedProgress = wheel
      ? Number(wheel.getAttribute("aria-valuenow"))
      : Number(localStorage.getItem(wheelProgressKey) || 0);
    const progress = Number.isInteger(storedProgress) && storedProgress >= 0 && storedProgress <= 5
      ? storedProgress
      : 0;

    wheelUnlockChosen = true;
    localStorage.setItem(wheelUnlockChoiceKey, "true");
    localStorage.setItem(wheelProgressKey, String(progress));
    updateSectionsAccess();
    document.dispatchEvent(new Event("5n-wheel-unlock-selected"));
  });

  sectionGate.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      dismissSectionGate();
    }
  });
}

updateSectionsAccess();

if (!sectionsUnlocked && sectionGateOverlay) {
  const lastDismissedAt = Number(sessionStorage.getItem(popupDismissedAtKey));
  const elapsed = Date.now() - lastDismissedAt;
  const initialDelay = Number.isFinite(lastDismissedAt) && lastDismissedAt > 0
    ? Math.min(popupIntervalMs, Math.max(0, popupIntervalMs - elapsed))
    : 0;

  if (initialDelay === 0) {
    showSectionGate();
    scheduleSectionGate(popupIntervalMs);
  } else {
    scheduleSectionGate(initialDelay);
  }
}

// Synchronise la fermeture de la fenêtre entre plusieurs onglets ouverts.
window.addEventListener("storage", (event) => {
  if (event.key !== sectionUnlockKey || event.newValue !== "true") return;
  sectionsUnlocked = true;
  wheelUnlockChosen = false;
  updateSectionsAccess();
});

// Empêche les liens directs vers les étapes tant que la vidéo n’est pas terminée.
document.addEventListener("click", (event) => {
  if (sectionsUnlocked || !(event.target instanceof Element)) return;

  const link = event.target.closest("a[href]");
  if (!link || !/^(noter|nommer|neutraliser|naviguer|nourrir)\.html(?:$|[#?])/i.test(link.getAttribute("href"))) {
    return;
  }

  event.preventDefault();
  showSectionGate();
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
  const centerLabel = document.querySelector("#wheel-center-label");
  const centerName = document.querySelector("#wheel-center-name");
  const card = document.querySelector("#deployed-card");
  const cardName = document.querySelector("#deployed-name");
  const cardLink = document.querySelector("#deployed-link");
  const instruction = document.querySelector("#wheel-instruction");
  const instructionText = document.querySelector("#wheel-instruction-text");
  const progressRing = document.querySelector("#wheel-progress-ring");

  const savedProgress = Number(localStorage.getItem(wheelProgressKey));
  const canRestoreCompletedWheel = sectionsUnlocked && savedProgress === names.length;
  const canRestoreWheelChallenge = wheelUnlockChosen
    && Number.isInteger(savedProgress)
    && savedProgress >= 0
    && savedProgress <= names.length;
  let checkpoint = canRestoreWheelChallenge || canRestoreCompletedWheel ? savedProgress : 0;
  let dragProgress = 0;
  let dragging = false;
  let lastAngle = 0;

  const setWheel = (rotation) => {
    wheel.style.transform = `rotate(${rotation}deg)`;
  };

  const unlockSectionsWithWheel = () => {
    sectionsUnlocked = true;
    wheelUnlockChosen = false;
    localStorage.setItem(sectionUnlockKey, "true");
    localStorage.setItem(sectionUnlockMethodKey, "wheel");
    localStorage.setItem(wheelProgressKey, String(names.length));
    localStorage.removeItem(wheelUnlockChoiceKey);
    if (instructionText) instructionText.textContent = "Les cinq étapes sont débloquées !";
    // Une fois le parcours terminé, l’étape proposée en premier est « Noter ».
    cardName.textContent = names[0];
    cardLink.href = links[0];
    updateSectionsAccess();
  };

  document.addEventListener("5n-wheel-unlock-selected", () => {
    instruction?.classList.remove("hidden");
    if (instructionText) instructionText.textContent = `Étapes tournées : ${checkpoint} sur ${names.length}`;
    if (checkpoint === names.length) unlockSectionsWithWheel();
  });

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
      if (wheelUnlockChosen) {
        instruction?.classList.remove("hidden");
        if (instructionText) instructionText.textContent = `Étapes tournées : ${count} sur ${names.length}`;
      } else {
        instruction?.classList.add("hidden");
      }
      centerLabel.textContent = `Étape ${String(count).padStart(2, "0")}`;
      centerName.textContent = names[count - 1];
    } else {
      instruction?.classList.remove("hidden");
      if (instructionText) {
        instructionText.textContent = wheelUnlockChosen
          ? `Étapes tournées : 0 sur ${names.length}`
          : "Attrapez la roue et tournez-la";
      }
      centerLabel.textContent = "Commencer";
      centerName.textContent = "Tournez pour découvrir";
    }

    progressRing?.classList.toggle("visible", count > 0);
    progressRing?.style.setProperty("--wheel-ring-scale", String(0.92 + Math.max(0, count - 1) * 0.08));

    if (count === 0) {
      card.classList.remove("visible");
    } else {
      cardName.textContent = names[count - 1];
      cardLink.href = links[count - 1];
      card.classList.add("visible");
      card.firstElementChild.textContent = "Ouvrir cette étape";
    }

    if (count === names.length && canRestoreCompletedWheel) {
      cardName.textContent = names[0];
      cardLink.href = links[0];
    }

    if (wheelUnlockChosen) {
      localStorage.setItem(wheelProgressKey, String(count));
      if (count === names.length) unlockSectionsWithWheel();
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
      const resistance = 1 + checkpoint * 0.5 + Math.abs(dragProgress) * 0.05;
      return pointerDelta * (0.08 / resistance);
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
        } else {
          showSectionGate();
        }
      }
    });
  });

  setWheel(checkpoint * 72);
  deploy(checkpoint);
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
            wheelUnlockChosen = false;
            localStorage.setItem(sectionUnlockKey, "true");
            localStorage.setItem(sectionUnlockMethodKey, "video");
            localStorage.removeItem(wheelUnlockChoiceKey);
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

(() => {
 const panel=document.querySelector(".lsf-panel"); if(!panel)return;
 const nodes=Array.from(document.querySelectorAll("main h1, main h2, main p, main .detail-nav a, footer p, .nav-links a, main .orbit-word")).filter(n=>!n.closest(".language-switch,.lsf-panel"));
 const select=panel.querySelector("select"), img=panel.querySelector("img"), letter=panel.querySelector(".lsf-letter"), position=panel.querySelector(".lsf-position");
 const src={"A": "images/A.jpg", "B": "images/B.jpg", "C": "images/C.jpg", "D": "images/D.jpg", "E": "images/E.jpg", "F": "images/F.jpg", "G": "images/G.jpg", "H": "images/H.jpg", "I": "images/I.jpg", "J": "images/J.jpg", "K": "https://upload.wikimedia.org/wikipedia/commons/9/93/LSF_LettreK.jpg", "L": "images/L.jpg", "M": "https://upload.wikimedia.org/wikipedia/commons/b/bd/LSF_LettreM.jpg", "N": "https://upload.wikimedia.org/wikipedia/commons/a/aa/LSF_LettreN.jpg", "O": "https://upload.wikimedia.org/wikipedia/commons/e/e0/LSF_LettreO.jpg", "P": "https://upload.wikimedia.org/wikipedia/commons/c/c7/LSF_LettreP.jpg", "Q": "https://upload.wikimedia.org/wikipedia/commons/0/05/LSF_LettreQ.jpg", "R": "https://upload.wikimedia.org/wikipedia/commons/7/7a/LSF_LettreR.jpg", "S": "https://upload.wikimedia.org/wikipedia/commons/2/27/LSF_LettreS.jpg", "T": "https://upload.wikimedia.org/wikipedia/commons/e/e0/LSF_LettreT.jpg", "U": "https://upload.wikimedia.org/wikipedia/commons/1/1e/LSF_LettreU.jpg", "V": "https://upload.wikimedia.org/wikipedia/commons/1/15/LSF_LettreV.jpg", "W": "https://upload.wikimedia.org/wikipedia/commons/a/ae/LSF_LettreW.jpg", "X": "https://upload.wikimedia.org/wikipedia/commons/a/a7/LSF_LettreX.jpg", "Y": "https://upload.wikimedia.org/wikipedia/commons/2/2e/LSF_LettreY.jpg", "Z": "https://upload.wikimedia.org/wikipedia/commons/a/af/LSF_LettreZ.jpg"};
 const sentences=[...new Set(nodes.map(n=>n.textContent.trim().replace(/\s+/g," ")).filter(Boolean))];
 for(const [i,s] of sentences.entries()){let o=new Option(s,s);select.append(o);}
 let index=0, text="", letters=[];
 function reset(){text=select.value.toUpperCase().replace(/Œ/g,"OE").normalize("NFD").replace(/[\u0300-\u036f]/g,"");letters=Array.from(text).map((c,i)=>({c,i})).filter(v=>/[A-Z]/.test(v.c));index=0;show();}
 function show(){if(!letters.length)return;const {c,i}=letters[index];letter.textContent=c;img.hidden=false;panel.querySelector(".lsf-fallback").hidden=true;panel.querySelector(".lsf-fallback a").href="https://commons.wikimedia.org/wiki/File:LSF_Lettre"+c+".jpg";img.alt="Signe manuel de la lettre "+c;img.src=src[c];position.replaceChildren(document.createTextNode(text.slice(0,i)),Object.assign(document.createElement("mark"),{textContent:c}),document.createTextNode(text.slice(i+1)));panel.querySelector(".lsf-counter").textContent=(index+1)+" / "+letters.length;panel.querySelector("[data-prev]").disabled=index===0;panel.querySelector("[data-next]").disabled=index===letters.length-1;}
 img.addEventListener("error",()=>{img.hidden=true;panel.querySelector(".lsf-fallback").hidden=false;});
 panel.querySelector("details").addEventListener("toggle",()=>{if(panel.querySelector("details").open&&!letters.length)reset();});
 select.addEventListener("change",reset);
 panel.querySelector("[data-prev]").addEventListener("click",()=>{index=Math.max(0,index-1);show();});
 panel.querySelector("[data-next]").addEventListener("click",()=>{index=Math.min(letters.length-1,index+1);show();});
 panel.querySelector("[data-reset]").addEventListener("click",reset);
})();
