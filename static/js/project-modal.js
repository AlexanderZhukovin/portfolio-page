/*
 * Project details modal.
 * The modal opens immediately with a skeleton; htmx then swaps in the details
 * (see the hx-* attributes on the project cards). When the modal closes it is
 * reset to the skeleton, so the next project never flashes the previous one.
 */
(() => {
  'use strict';

  const modal = document.getElementById('project-modal');
  const dialog = document.getElementById('project-modal-dialog');
  const skeleton = document.getElementById('project-modal-skeleton');
  const error = document.getElementById('project-modal-error');
  if (!modal || !dialog || !skeleton) return;

  const show = (template) => dialog.replaceChildren(template.content.cloneNode(true));

  // Track open state from Bootstrap's events. (The .show class is only added
  // after the backdrop fades in, so a fast response would arrive before it.)
  let isOpen = false;
  modal.addEventListener('show.bs.modal', () => { isOpen = true; });
  modal.addEventListener('hide.bs.modal', () => { isOpen = false; });
  modal.addEventListener('hidden.bs.modal', () => show(skeleton));

  // Response arrived after the modal was closed: drop it, keep the skeleton.
  document.body.addEventListener('htmx:beforeSwap', (event) => {
    if (event.detail.target === dialog && !isOpen) {
      event.detail.shouldSwap = false;
    }
  });

  // Request failed (server error or no connection): replace the skeleton with a message.
  const onError = (event) => {
    if (error && event.detail && event.detail.target === dialog) show(error);
  };
  document.body.addEventListener('htmx:responseError', onError);
  document.body.addEventListener('htmx:sendError', onError);
})();
