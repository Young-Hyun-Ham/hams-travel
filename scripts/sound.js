import { appState, saveState } from "./state.js";
import { showToast } from "./ui.js";

let synth = null;

export function playTickSound(pitch = "C5") {
  if (!appState.soundEnabled || typeof Tone === "undefined") return;
  try {
    if (Tone.context.state !== "running") Tone.start();
    if (!synth) {
      synth = new Tone.Synth({
        oscillator: { type: "triangle" },
        envelope: { attack: 0.005, decay: 0.06, sustain: 0, release: 0.05 }
      }).toDestination();
      synth.volume.value = -12;
    }
    synth.triggerAttackRelease(pitch, "32n");
  } catch (e) {}
}

export function playWinFanfare() {
  if (!appState.soundEnabled || typeof Tone === "undefined") return;
  try {
    if (Tone.context.state !== "running") Tone.start();
    const poly = new Tone.PolySynth(Tone.Synth).toDestination();
    poly.volume.value = -10;
    const now = Tone.now();
    poly.triggerAttackRelease(["C5", "E5", "G5"], "8n", now);
    poly.triggerAttackRelease(["D5", "F#5", "A5"], "8n", now + 0.14);
    poly.triggerAttackRelease(["C5", "E5", "G5", "C6"], "2n", now + 0.28);
  } catch (e) {}
}

function toggleSound() {
  appState.soundEnabled = !appState.soundEnabled;
  saveState();
  updateSoundUI();
  showToast(appState.soundEnabled ? "효과음이 켜졌습니다 🔊" : "효과음이 꺼졌습니다 🔇");
}

function updateSoundUI() {
  const previousIcon = document.getElementById("soundIcon");
  const icon = document.createElement("i");
  icon.id = previousIcon.id;
  const label = document.getElementById("soundLabel");
  if (appState.soundEnabled) {
    icon.setAttribute("data-lucide", "volume-2");
    icon.className = "w-4 h-4 text-emerald-600";
    label.textContent = "효과음 ON";
  } else {
    icon.setAttribute("data-lucide", "volume-x");
    icon.className = "w-4 h-4 text-slate-400";
    label.textContent = "효과음 OFF";
  }
  previousIcon.replaceWith(icon);
  lucide.createIcons();
}

export function initSound() {
  document.getElementById("soundToggleBtn").addEventListener("click", toggleSound);
  updateSoundUI();
}
