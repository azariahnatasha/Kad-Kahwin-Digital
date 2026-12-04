const invitation = document.querySelector(".invitation");
const openingPage = document.querySelector(".opening-page");
const invitationOpen = document.querySelector(".invitation-open");
const weddingMusic = document.querySelector("#wedding-music");
const musicToggle = document.querySelector(".music-toggle");
const invitationPages = [...document.querySelectorAll(".invitation-page")];
const scrollControls = document.querySelector(".scroll-controls");
const scrollUp = document.querySelector(".scroll-control--up");
const scrollDown = document.querySelector(".scroll-control--down");

const currentPageIndex = () => {
  const scrollTop = Math.max(0, invitation.scrollTop);
  if (scrollTop > 0 && scrollTop + invitation.clientHeight >= invitation.scrollHeight - 1) {
    return invitationPages.length - 1;
  }
  const nextPageIndex = invitationPages.findIndex((page) => page.offsetTop > scrollTop + 1);
  return nextPageIndex === -1 ? invitationPages.length - 1 : nextPageIndex - 1;
};

const updateScrollControls = () => {
  const pageIndex = currentPageIndex();
  scrollUp.hidden = pageIndex <= 0;
  scrollDown.hidden = pageIndex >= invitationPages.length - 1;
};

const scrollToPage = (pageIndex) => {
  const safeIndex = Math.max(0, Math.min(invitationPages.length - 1, pageIndex));
  invitation.scrollTo({
    top: invitationPages[safeIndex].offsetTop,
    behavior: "smooth",
  });
};

scrollUp.addEventListener("click", () => scrollToPage(currentPageIndex() - 1));
scrollDown.addEventListener("click", () => scrollToPage(currentPageIndex() + 1));
invitation.addEventListener("scroll", updateScrollControls, { passive: true });
window.addEventListener("resize", updateScrollControls);
updateScrollControls();

invitationOpen.addEventListener("click", () => {
  removeFirstInteractionListeners();
  playMusic();
  invitation.scrollTop = 0;
  invitation.classList.remove("is-locked");
  openingPage.classList.add("is-opening");

  window.setTimeout(() => {
    openingPage.hidden = true;
  }, 850);
});

weddingMusic.volume = 0.28;

const updateMusicControl = () => {
  const isPlaying = !weddingMusic.paused;
  musicToggle.classList.toggle("is-playing", isPlaying);
  musicToggle.setAttribute("aria-pressed", String(isPlaying));
  musicToggle.setAttribute("aria-label", isPlaying ? "Hentikan muzik" : "Mainkan muzik");
};

const playMusic = () => {
  const playAttempt = weddingMusic.play();
  if (playAttempt) {
    playAttempt.catch(() => updateMusicControl());
  }
};

const removeFirstInteractionListeners = () => {
  document.removeEventListener("pointerdown", startMusicOnFirstInteraction);
  document.removeEventListener("keydown", startMusicOnFirstInteraction);
};

const startMusicOnFirstInteraction = (event) => {
  if (event.target.closest?.(".music-toggle")) return;
  playMusic();
  removeFirstInteractionListeners();
};

document.addEventListener("pointerdown", startMusicOnFirstInteraction, { passive: true });
document.addEventListener("keydown", startMusicOnFirstInteraction);

musicToggle.addEventListener("click", () => {
  removeFirstInteractionListeners();
  if (weddingMusic.paused) playMusic();
  else weddingMusic.pause();
});

weddingMusic.addEventListener("play", updateMusicControl);
weddingMusic.addEventListener("pause", updateMusicControl);
updateMusicControl();

const pageRevealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  });
}, {
  root: invitation,
  threshold: 0.45,
});

document.querySelectorAll(".page-two, .page-three").forEach((page) => {
  pageRevealObserver.observe(page);
});

const gallery = document.querySelector(".photo-gallery");
const galleryTrack = gallery.querySelector(".photo-gallery-track");
const galleryDots = [...gallery.querySelectorAll(".photo-gallery-dots button")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let galleryRevealed = false;
let galleryVisible = false;
let galleryHovered = false;
let galleryDragging = false;
let autoplayTimer;
let autoSwipeFrame = null;
let loopPhoto;

const currentPhotoIndex = () => {
  const index = Math.max(0, Math.round(galleryTrack.scrollLeft / galleryTrack.clientWidth));
  return loopPhoto && index === galleryDots.length ? 0 : Math.min(galleryDots.length - 1, index);
};

const stopAutoSwipe = () => {
  if (autoSwipeFrame === null) return;
  window.cancelAnimationFrame(autoSwipeFrame);
  autoSwipeFrame = null;
  loopPhoto?.remove();
  loopPhoto = undefined;
  galleryTrack.classList.remove("is-auto-swiping");
};

const showPhoto = (index) => {
  stopAutoSwipe();
  galleryTrack.scrollTo({
    left: index * galleryTrack.clientWidth,
    behavior: reducedMotion.matches ? "instant" : "smooth",
  });
};

const scheduleAutoplay = () => {
  window.clearTimeout(autoplayTimer);
  if (reducedMotion.matches || !galleryRevealed || !galleryVisible || galleryHovered || galleryDragging ||
      document.hidden || autoSwipeFrame !== null ||
      gallery.querySelector(".photo-gallery-dots :focus-visible")) return;

  autoplayTimer = window.setTimeout(advancePhoto, 1000);
};

function advancePhoto() {
  const next = currentPhotoIndex() + 1;
  galleryTrack.classList.add("is-auto-swiping");

  if (next === galleryDots.length) {
    // Swipe onto a copy of the first slide, then swap back to the original.
    loopPhoto = galleryTrack.firstElementChild.cloneNode();
    loopPhoto.setAttribute("aria-hidden", "true");
    loopPhoto.alt = "";
    galleryTrack.append(loopPhoto);
  }

  const start = galleryTrack.scrollLeft;
  const target = next * galleryTrack.clientWidth;
  let startTime;
  const animate = (time) => {
    startTime ??= time;
    const progress = Math.min(1, (time - startTime) / 600);
    const eased = (1 - Math.cos(progress * Math.PI)) / 2;
    galleryTrack.scrollLeft = start + (target - start) * eased;

    if (progress < 1) {
      autoSwipeFrame = window.requestAnimationFrame(animate);
      return;
    }

    if (loopPhoto) galleryTrack.scrollLeft = 0;
    stopAutoSwipe();
    scheduleAutoplay();
  };
  autoSwipeFrame = window.requestAnimationFrame(animate);
}

const galleryObserver = new IntersectionObserver(([entry]) => {
  galleryVisible = entry.intersectionRatio >= 0.5;
  scheduleAutoplay();
}, { root: invitation, threshold: 0.5 });
galleryObserver.observe(galleryTrack);

gallery.addEventListener("animationend", (event) => {
  if (event.target !== gallery || event.animationName !== "pageThreeGalleryReveal") return;
  galleryRevealed = true;
  scheduleAutoplay();
});

gallery.addEventListener("pointerenter", (event) => {
  if (event.pointerType !== "mouse") return;
  galleryHovered = true;
  scheduleAutoplay();
});
gallery.addEventListener("pointerleave", () => {
  galleryHovered = false;
  scheduleAutoplay();
});
gallery.addEventListener("focusin", scheduleAutoplay);
gallery.addEventListener("focusout", () => window.requestAnimationFrame(scheduleAutoplay));
document.addEventListener("visibilitychange", scheduleAutoplay);

galleryTrack.addEventListener("pointerdown", () => {
  galleryDragging = true;
  stopAutoSwipe();
  scheduleAutoplay();
});

const finishGalleryDrag = () => {
  if (!galleryDragging) return;
  galleryDragging = false;
  scheduleAutoplay();
};
window.addEventListener("pointerup", finishGalleryDrag);
window.addEventListener("pointercancel", finishGalleryDrag);

galleryTrack.addEventListener("wheel", () => {
  stopAutoSwipe();
  scheduleAutoplay();
}, { passive: true });

galleryDots.forEach((dot, index) => {
  dot.addEventListener("click", () => {
    showPhoto(index);
    scheduleAutoplay();
  });
});

galleryTrack.addEventListener("scroll", () => {
  const index = currentPhotoIndex();
  galleryDots.forEach((dot, dotIndex) => {
    if (dotIndex === index) dot.setAttribute("aria-current", "true");
    else dot.removeAttribute("aria-current");
  });
  scheduleAutoplay();
}, { passive: true });

gallery.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const focusedIndex = galleryDots.indexOf(event.target);
  if (focusedIndex === -1) return;
  event.preventDefault();
  const next = focusedIndex + (event.key === "ArrowRight" ? 1 : -1);
  if (next < 0 || next >= galleryDots.length) return;
  galleryDots[next].focus({ preventScroll: true });
  showPhoto(next);
});

// Decorative petals shared by all invitation pages.
const petalCount = 16;

document.querySelectorAll(".petal-layer").forEach((layer) => {
  for (let index = 0; index < petalCount; index += 1) {
    const petal = document.createElement("span");
    const startX = Math.random() * 100;
    const sway = 8 + Math.random() * 18;
    const direction = Math.random() > 0.5 ? 1 : -1;

    petal.className = "petal";
    petal.style.setProperty("--petal-size", `${7 + Math.random() * 8}px`);
    petal.style.setProperty("--petal-opacity", `${0.32 + Math.random() * 0.32}`);
    petal.style.setProperty("--fall-duration", `${10 + Math.random() * 8}s`);
    petal.style.setProperty("--fall-delay", `${-Math.random() * 16}s`);
    petal.style.setProperty("--start-x", `${startX}vw`);
    petal.style.setProperty("--middle-x", `${startX + sway * direction}vw`);
    petal.style.setProperty("--end-x", `${startX - sway * direction * 0.45}vw`);
    layer.append(petal);
  }
});
