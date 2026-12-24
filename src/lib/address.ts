/** Whether an address means "this device": on a phone, that is the phone and not the arcade's PC. */
export function isThisDevice(hostname: string): boolean {
  return /^(localhost|.*\.localhost|127\..*|0\.0\.0\.0|\[::1?\])$/i.test(hostname)
}
