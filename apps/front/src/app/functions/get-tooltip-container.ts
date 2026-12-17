export function getTooltipContainer(item: { reference: Element }): Element {
  let { reference } = item;

  // Tooltips must share the trigger's top layer, outside any scrolling panel.
  let container: Element =
    reference.closest('.cdk-overlay-popover, dialog[open]') ??
    reference.ownerDocument.fullscreenElement ??
    reference.ownerDocument.body;

  return container;
}
