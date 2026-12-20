// Phone layout: project cards on the projects page open their details on tap.
// The toggle is hidden above 760px, where cards show everything.
(() => {
  document.querySelectorAll('.project-card').forEach((card) => {
    if (!card.querySelector('.project-details')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'details-toggle';
    button.setAttribute('aria-expanded', 'false');
    button.textContent = 'Details';
    button.addEventListener('click', () => { const open = card.classList.toggle('details-open'); button.setAttribute('aria-expanded', String(open)); });
    card.querySelector('.project-details').before(button);
  });
})();
