const story = document.querySelector("#story");
const scene = document.querySelector("#scene");
const art = document.querySelector("#art");
const target = document.querySelector("#target");
const line = document.querySelector("#line");
const hint = document.querySelector("#hint");
const replay = document.querySelector("#replay");
const rev = document.querySelector("#rev");
const revFill = document.querySelector("#rev-fill");

const frames = {
  driving: {
    file: "tigo driving.png",
    alt: "Tigo drives his black Nissan 370Z through Tokyo at night."
  },
  mirror: {
    file: "rearview mirror.png",
    alt: "A police cruiser fills Tigo's rearview mirror."
  },
  roadside: {
    file: "police coming.png",
    alt: "A gorilla police officer approaches the parked Nissan."
  },
  conversation: {
    file: "conversation.png",
    alt: "Tigo rests one paw on the window while the officer looks down at him."
  },
  argue: {
    file: "tigo argue.png",
    alt: "Tigo turns one paw upward and gives the officer an innocent look."
  },
  pedal: {
    file: "gaspedal.png",
    alt: "Tigo's left foot is on the clutch and his right foot is on the gas."
  },
  escape: {
    file: "tigo escape.png",
    alt: "Tigo shifts gears and drives away. The officer is left holding the ticket."
  }
};

// Preload the illustrations and keep their original proportions.
for (const frame of Object.values(frames)) {
  frame.image = new Image();
  frame.image.src = "./pictures/" + frame.file;
}

let currentFrame = frames.driving;

// The picture and its hotspot scale together.
// Center the entire illustration within the available viewport.
function fitScene() {
  const image = currentFrame.image;
  const ratio = image.naturalWidth > 0
    ? image.naturalWidth / image.naturalHeight
    : 16 / 9;

  const width = Math.min(story.clientWidth, story.clientHeight * ratio);
  const height = width / ratio;

  scene.style.width = width + "px";
  scene.style.height = height + "px";
  scene.style.left = (story.clientWidth - width) / 2 + "px";
  scene.style.top = (story.clientHeight - height) / 2 + "px";
}

window.addEventListener("resize", fitScene);
art.addEventListener("load", fitScene);

// Change the illustration and clear the previous caption.
function showFrame(name, caption = "") {
  currentFrame = frames[name];
  scene.dataset.scene = name;

  art.classList.remove("zoom-in");
  art.src = currentFrame.image.src;
  art.alt = currentFrame.alt;

  clearHold();
  target.hidden = true;
  hint.textContent = "";
  line.textContent = caption;

  fitScene();
}

// Press-and-hold interaction for the gas pedal.
const HOLD_MS = 1500;
let revLevel = 0;
let holding = false;
let revFrame = null;

function updateRev() {
  revFill.style.width = revLevel * 100 + "%";
  rev.setAttribute("aria-valuenow", Math.round(revLevel * 100));
  rev.classList.toggle("redline", revLevel > 0.75);
}

// Remove hold listeners so other scenes can use normal clicks.
function clearHold() {
  if (revFrame) cancelAnimationFrame(revFrame);
  revFrame = null;
  holding = false;
  revLevel = 0;
  updateRev();
  rev.hidden = true;
  scene.classList.remove("revving");
  target.onpointerdown = null;
  target.onpointerup = null;
  target.onpointercancel = null;
  target.onlostpointercapture = null;
  target.onkeydown = null;
  target.onkeyup = null;
  target.oncontextmenu = null;
}

// Hold until the bar fills. Releasing early lets the bar drain.
function setHoldHotspot(label, x, y, width, height, action, visibleHint = label) {
  setHotspot(label, x, y, width, height, () => {}, visibleHint);
  target.onclick = null;
  rev.hidden = false;

  let last = null;

  const tick = (now) => {
    const dt = last === null ? 0 : now - last;
    last = now;

    revLevel += holding ? dt / HOLD_MS : -dt / (HOLD_MS / 2);
    revLevel = Math.min(1, Math.max(0, revLevel));
    updateRev();

    if (revLevel >= 1) {
      revFrame = null;
      action();
      return;
    }

    if (holding || revLevel > 0) {
      revFrame = requestAnimationFrame(tick);
    } else {
      revFrame = null;
    }
  };

  const press = (event) => {
    event.preventDefault();
    holding = true;
    scene.classList.add("revving");

    if (!revFrame) {
      last = null;
      revFrame = requestAnimationFrame(tick);
    }
  };

  const release = () => {
    holding = false;
    scene.classList.remove("revving");
  };

  target.onpointerdown = (event) => {
    if (target.setPointerCapture) target.setPointerCapture(event.pointerId);
    press(event);
  };
  target.onpointerup = release;
  target.onpointercancel = release;
  target.onlostpointercapture = release;
  target.oncontextmenu = (event) => event.preventDefault();

  // Keyboard users can hold Space or Enter.
  target.onkeydown = (event) => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat) press(event);
  };
  target.onkeyup = (event) => {
    if (event.key === " " || event.key === "Enter") release();
  };
}

// Position one clickable area over an object in the artwork.
function setHotspot(label, x, y, width, height, action, visibleHint = label) {
  fitScene();

  target.style.left = x + "%";
  target.style.top = y + "%";
  target.style.width = width + "%";
  target.style.height = height + "%";

  target.setAttribute("aria-label", label);
  hint.textContent = visibleHint;
  target.hidden = false;

  target.onclick = () => {
    target.hidden = true;
    hint.textContent = "";
    action();
  };
}

function startStory() {
  replay.hidden = true;
  showFrame("driving", "tokyo night driving...");

  setHotspot(
    "Click the rearview mirror",
    52.6, 28, 8, 5,
    lookInMirror,
    "(click the rearview mirror)"
  );
}

function lookInMirror() {
  line.textContent = "";
  art.classList.add("zoom-in");

  setTimeout(() => {
    showFrame("mirror");
    setTimeout(showRoadside, 2200);
  }, 550);
}

function showRoadside() {
  showFrame("roadside");

  setHotspot(
    "Click the driver's window.",
    54.5, 37, 7, 9,
    showConversation
  );
}

function showConversation() {
  showFrame("conversation");

  setTimeout(() => {
    setHotspot("Click the officer.", 74, 24, 12, 23, officerSpeaks);
  }, 1000);
}

function officerSpeaks() {
  line.textContent =
    "Officer: “A hundred miles an hour. That’s a thousand-dollar fine.”";

  setHotspot("Hear Tigo's reply", 46, 49, 12, 15, tigoReplies, "");
}

function tigoReplies() {
  showFrame("argue", "I wasn’t speeding…");
  setTimeout(showPedal, 2200);
}

function showPedal() {
  showFrame("pedal");

  setHoldHotspot(
    "Press and hold the gas pedal.",
    87, 23, 10, 24,
    showEscape,
    "(press and hold the gas pedal)"
  );
}

function showEscape() {
  showFrame("escape", "I just tapped the gas a few more times.");
  replay.hidden = false;
  replay.focus();
}

replay.addEventListener("click", startStory);
startStory();