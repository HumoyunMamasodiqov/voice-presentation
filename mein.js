
document.addEventListener("DOMContentLoaded", function () {
  const slides = document.querySelectorAll(".slide");
  const startBtn = document.getElementById("startBtn");
  const stopBtn = document.getElementById("stopBtn");
  const nextBtn = document.getElementById("nextBtn");
  const prevBtn = document.getElementById("prevBtn");
  const statusDiv = document.getElementById("status");
  const transcriptDiv = document.getElementById("transcript");
  const progressBar = document.getElementById("progressBar");

  let currentSlide = 0;
  let currentSpan = 0;
  let currentChar = 0;
  let recognition;
  let slideInterval;
  let highlightInterval;
  const SLIDE_INTERVAL = 5000000;

  function showSlide(n) {
    currentSlide = (n + slides.length) % slides.length;

    slides.forEach((slide) => slide.classList.remove("active"));

    slides[currentSlide].classList.add("active");

    updateProgressBar();

    clearHighlight();
    resetTracking();

    resetSlideTimer();
  }

  function updateProgressBar() {
    const progress = ((currentSlide + 1) / slides.length) * 100;
    progressBar.style.width = progress + "%";
  }

  function nextSlide() {
    showSlide(currentSlide + 1);
  }
  function prevSlide() {
    showSlide(currentSlide - 1);
  }

  function resetSlideTimer() {
    clearInterval(slideInterval);
    slideInterval = setInterval(nextSlide, SLIDE_INTERVAL);
  }

  function resetTracking() {
    currentSpan = 0;
    currentChar = 0;
    prepareSpansForHighlight();
  }

  function prepareSpansForHighlight() {
    const activeSlide = slides[currentSlide];
    const spans = activeSlide.querySelectorAll(".slide-text span");

    spans.forEach((span) => {
      if (!span.dataset.original) {
        span.dataset.original = span.textContent;
        span.innerHTML = span.textContent
          .split("")
          .map((char) => `<span class="char">${char}</span>`)
          .join("");
      }
    });
  }

  function clearHighlight() {
    document
      .querySelectorAll(".highlight, .current-char")
      .forEach((el) => {
        el.classList.remove("highlight", "current-char");
      });
  }

  function highlightNextChar() {
    const activeSlide = slides[currentSlide];
    const spans = activeSlide.querySelectorAll(".slide-text span");

    if (currentSpan >= spans.length) return;

    const span = spans[currentSpan];
    const chars = span.querySelectorAll(".char");

    document.querySelectorAll(".current-char").forEach((el) => {
      el.classList.remove("current-char");
      el.classList.add("highlight");
    });

    if (currentChar < chars.length) {
      chars[currentChar].classList.add("current-char");
      chars[currentChar].scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "nearest",
      });
      currentChar++;
    } else {
      currentSpan++;
      currentChar = 0;
    }
  }

  function startRecognition() {
    if (!("webkitSpeechRecognition" in window)) {
      statusDiv.textContent =
        "Holat: Brauzeringiz nutqni aniqlashni qo'llab-quvvatlamaydi";
      return;
    }

    recognition = new webkitSpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "uz-UZ";

    recognition.onstart = () => {
      statusDiv.textContent = "Holat: Tinglanmoqda...";
      transcriptDiv.textContent = "";
    };

    recognition.onerror = (event) => {
      statusDiv.textContent = "Holat: Xatolik: " + event.error;
    };

    recognition.onend = () => {
      statusDiv.textContent = "Holat: To'xtatilgan";
    };

    recognition.onresult = (event) => {
      let interim = "";
      let final = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcript;
        } else {
          interim += transcript;
        }
      }

      transcriptDiv.textContent = final || interim;

      if (
        final.toLowerCase().includes("salom") ||
        final.toLowerCase().includes("next page") ||
        final.toLowerCase().includes("next slide") ||
        final.toLowerCase().includes("keyingi")
      ) {
        nextSlide();
      } else if (
        final.toLowerCase().includes("oldingi slayd") ||
        final.toLowerCase().includes("previous page") ||
        final.toLowerCase().includes("prev slide") ||
        final.toLowerCase().includes("oldingi")
      ) {
        prevSlide();
      } else if (final) {
        checkText(final);
      } else if (interim) {
        checkPartialText(interim);
      }
    };

    recognition.start();
    resetSlideTimer();
  }

  function stopRecognition() {
    if (recognition) {
      recognition.stop();
    }
    clearInterval(slideInterval);
    clearInterval(highlightInterval);
    statusDiv.textContent = "Holat: To'xtatilgan";
  }

  function checkText(text) {
    const activeSlide = slides[currentSlide];
    const spans = activeSlide.querySelectorAll(".slide-text span");
    const lowerText = text.toLowerCase();

    spans.forEach((span, spanIndex) => {
      const spanText = span.dataset.original.toLowerCase();
      if (lowerText.includes(spanText)) {
        currentSpan = spanIndex;
        currentChar = spanText.length;
        highlightCurrentState();
      }
    });
  }

  function checkPartialText(text) {
    const activeSlide = slides[currentSlide];
    const spans = activeSlide.querySelectorAll(".slide-text span");
    const lowerText = text.toLowerCase();

    if (currentSpan < spans.length) {
      const currentSpanText =
        spans[currentSpan].dataset.original.toLowerCase();
      const currentPart = currentSpanText.substring(0, currentChar);

      if (lowerText.startsWith(currentPart)) {
        const newPos = lowerText.length;
        if (newPos > currentChar) {
          currentChar = newPos;
          highlightCurrentState();
        }
      }
    }

    spans.forEach((span, spanIndex) => {
      const spanText = span.dataset.original.toLowerCase();
      if (lowerText.startsWith(spanText.substring(0, 3))) {
        currentSpan = spanIndex;
        currentChar = 0;
        highlightCurrentState();
      }
    });
  }
  function highlightCurrentState() {
    clearInterval(highlightInterval);
    highlightInterval = setInterval(highlightNextChar, 100);
  }
  startBtn.addEventListener("click", startRecognition);
  stopBtn.addEventListener("click", stopRecognition);
  nextBtn.addEventListener("click", nextSlide);
  prevBtn.addEventListener("click", prevSlide);

  document.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      nextSlide();
    } else if (event.key === "ArrowLeft") {
      prevSlide();
    }
  });
});
