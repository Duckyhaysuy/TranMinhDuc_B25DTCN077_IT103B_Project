// Small toast/notification helper
function ensureNotificationContainer(){
  let container = document.getElementById('notification-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'notification-container';
    document.body.appendChild(container);
  }
  return container;
}

function showNotification(message, type='info', duration=3000){
  const container = ensureNotificationContainer();
  const n = document.createElement('div');
  n.className = 'notification ' + (type || 'info');
  n.innerHTML = `<span class="msg">${message}</span><span class="close-btn">&times;</span>`;

  const closeBtn = n.querySelector('.close-btn');
  closeBtn.addEventListener('click', () => {
    hide(n);
  });

  container.appendChild(n);

  // trigger show animation
  requestAnimationFrame(() => n.classList.add('show'));

  const hide = (el) => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 200);
  };

  if (duration > 0) {
    setTimeout(() => hide(n), duration);
  }
  return n;
}

// export for module systems if any (no harm)
if (typeof window !== 'undefined') window.showNotification = showNotification;
