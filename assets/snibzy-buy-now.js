document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-sn-buy-now]');
  if (!button || button.disabled) return;

  const form = button.closest('form');
  if (!form) return;

  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = 'Preparing checkout…';

  try {
    const response = await fetch(button.dataset.cartAddUrl, {
      method: 'POST',
      body: new FormData(form),
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.description || 'Could not add this item. Please try again.');
    }
    window.location.assign('/checkout');
  } catch (error) {
    button.disabled = false;
    button.textContent = originalLabel;
    let message = form.querySelector('[data-sn-buy-error]');
    if (!message) {
      message = document.createElement('p');
      message.setAttribute('data-sn-buy-error', '');
      message.setAttribute('role', 'alert');
      message.style.cssText = 'width:100%;margin:0;color:#b90009;font-size:13px';
      form.append(message);
    }
    message.textContent = error.message;
  }
});
