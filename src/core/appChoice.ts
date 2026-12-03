/**
 * Whether a dig searches the App Store, decided from what we already know, with the reason shown to the user
 * (who can change it). Searching apps adds minutes and, for a web or desktop product, mostly noise; apps found
 * only there never enter the rate. Pure.
 */
import type { ProductProfile } from './facts';

export interface AppChoice {
  include: boolean;
  /** One line for the dig form, e.g. "your page links to an App Store app". */
  reason: string;
}

const MOBILE = /\b(ios|iphone|ipad|android|app store|google play|mobile app|play store)\b/i;

export function chooseAppSearch(input: { page?: { appId?: number; googlePlay?: readonly string[]; profile?: Pick<ProductProfile, 'platforms'> }; deck?: boolean }): AppChoice {
  const p = input.page;
  if (p) {
    if (p.appId) return { include: true, reason: 'your page links to its App Store app' };
    if (p.googlePlay?.length) return { include: true, reason: 'your page links to Google Play' };
    const mobile = p.profile?.platforms.find((x) => MOBILE.test(`${x.value} ${x.quote}`));
    if (mobile) return { include: true, reason: `your page mentions ${mobile.value}` };
    return { include: false, reason: 'your page links to no app and mentions no phone platform' };
  }
  if (input.deck) return { include: true, reason: 'a deck does not say whether it is an app, so apps are included' };
  return { include: true, reason: 'no product page read yet, so apps are included' };
}
