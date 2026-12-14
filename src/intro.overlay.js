const NEMO_MANIFESTO =
  '“I am not what you call a civilised man! I have done with society entirely, for reasons which I alone have the right of appreciating. I do not, therefore, obey its laws, and I desire you never to allude to them before me again!”';

export function mountIntroOverlay(onEnterGame) {
  if (typeof document === 'undefined' || !document.body) return;

  const existing = document.querySelector('#nemo-intro-curtain');
  if (existing) existing.remove();

  const curtain = document.createElement('section');
  curtain.id = 'nemo-intro-curtain';
  curtain.className = 'nemo-curtain';
  curtain.setAttribute('aria-label', 'Captain Nemo Prologue');

  curtain.innerHTML = `
    <div class="nemo-curtain__vignette"></div>
    <div class="nemo-curtain__chamber">
      <div class="nemo-curtain__eyebrow">TWENTY THOUSAND LEAGUES • PROLOGUE</div>
      <blockquote class="nemo-curtain__quote">${NEMO_MANIFESTO}</blockquote>
      <div class="nemo-curtain__author">— CAPTAIN NEMO, <em>THE NAUTILUS</em></div>
      <div class="nemo-curtain__prompt-wrap">
        <button type="button" class="nemo-curtain__enter-btn" id="nemo-enter-btn">
          Press <kbd>ENTER</kbd> to Descend
        </button>
      </div>
    </div>
  `;

  let entered = false;

  function enterAbyss() {
    if (entered) return;
    entered = true;

    window.removeEventListener('keydown', handleKeyDown, true);
    curtain.classList.add('is-opening');

    window.setTimeout(() => {
      curtain.remove();
      if (typeof onEnterGame === 'function') {
        onEnterGame();
      }
    }, 680);
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      enterAbyss();
    }
  }

  const btn = curtain.querySelector('#nemo-enter-btn');
  if (btn) {
    btn.addEventListener('click', enterAbyss);
  }

  window.addEventListener('keydown', handleKeyDown, true);
  document.body.appendChild(curtain);

  if (btn && typeof btn.focus === 'function') {
    window.requestAnimationFrame(() => btn.focus({ preventScroll: true }));
  }
}