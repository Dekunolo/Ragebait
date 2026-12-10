const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

const wheel = document.querySelector("#wheel");

if (wheel) {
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

  const deploy = (count) => {
    steps.forEach((step, index) => {
      step.classList.toggle("deployed", index < count);
    });
    wheel.dataset.resistance = String(count);

    wheel.setAttribute("aria-valuenow", String(count));
    wheel.setAttribute("aria-valuetext", count
      ? `${count} étape${count > 1 ? "s" : ""} déployée${count > 1 ? "s" : ""} : ${names[count - 1]}`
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
    } else if (count < names.length) {
      cardName.textContent = names[count];
      cardLink.href = links[count];
      card.classList.add("visible");
      card.firstElementChild.textContent = "Étape suivante";
    } else {
      cardName.textContent = "Vous avez parcouru les 5 N";
      cardLink.href = "nourrir.html";
      card.firstElementChild.textContent = "Dernière étape";
      card.classList.add("visible");
    }
  };

  const getPointerAngle = (event) => {
    const rect = wheel.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180 / Math.PI;
  };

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

  steps.forEach((step) => {
    step.addEventListener("click", () => {
      const stepIndex = Number(step.dataset.step);
      if (stepIndex < checkpoint) {
        window.location.href = step.dataset.page;
      }
    });
  });

  deploy(0);
}