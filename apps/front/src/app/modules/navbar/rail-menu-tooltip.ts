export const railMenuTooltip = {
  // CDK popovers sit above document.body and can contain clipped submenus.
  appendTo: (reference: Element): Element =>
    reference.closest('.cdk-overlay-popover') ?? reference.ownerDocument.body
};
