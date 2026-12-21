// Single source of truth for whether the try-before-signup prototype route
// and landing CTA are enabled: on in dev, and in production only when
// ALLOW_TRY_PROTOTYPE=1 is set for a local production test.
export function isTryPrototypeEnabled(): boolean {
  return process.env.NODE_ENV !== 'production' || process.env.ALLOW_TRY_PROTOTYPE === '1'
}
