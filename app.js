const dialog = document.getElementById('connectDialog');
document.getElementById('connectBtn').addEventListener('click', () => dialog.showModal());
document.getElementById('pauseBtn').addEventListener('click', (event) => {
  const button = event.currentTarget;
  const paused = button.dataset.paused === 'true';
  button.dataset.paused = String(!paused);
  button.textContent = paused ? 'Pause demo' : 'Resume demo';
  const status = document.querySelector('.pill');
  status.innerHTML = paused ? '<i></i> Online' : 'Paused';
  status.style.color = paused ? 'var(--green)' : '#f2c879';
  status.style.borderColor = paused ? '#285846' : '#66512c';
});
