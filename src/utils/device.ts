import { useEffect, useState } from 'react';

const MOBILE_OR_TABLET_UA =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Silk|PlayBook|Kindle/i;

/**
 * Returns true strictly when running on a mobile phone or tablet device.
 * Desktop laptops and workstations return false so biometric authentication
 * stays scoped to mobile and tablet form factors.
 */
export function isMobileOrTabletDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  // Client Hints API when available (Chromium mobile / tablet)
  const navWithUAData = navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
  };
  if (navWithUAData.userAgentData?.mobile === true) {
    return true;
  }

  const ua = navigator.userAgent || '';
  if (MOBILE_OR_TABLET_UA.test(ua)) {
    return true;
  }

  // iPadOS 13+ reports Macintosh in the userAgent but exposes multi-touch points
  const isIpadDesktopUA =
    navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
  if (isIpadDesktopUA) {
    return true;
  }

  // Touch-first viewport (tablet/phone portrait or landscape emulation)
  const hasCoarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  if (hasCoarsePointer && window.innerWidth <= 1024) {
    return true;
  }

  return false;
}

/**
 * Reactive hook that updates when orientation, pointer type, or viewport size changes.
 */
export function useIsMobileOrTablet(): boolean {
  const [isMobileOrTablet, setIsMobileOrTablet] = useState<boolean>(() =>
    isMobileOrTabletDevice()
  );

  useEffect(() => {
    const update = () => setIsMobileOrTablet(isMobileOrTabletDevice());
    update();

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    const pointerMq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;
    if (pointerMq?.addEventListener) {
      pointerMq.addEventListener('change', update);
    }

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      if (pointerMq?.removeEventListener) {
        pointerMq.removeEventListener('change', update);
      }
    };
  }, []);

  return isMobileOrTablet;
}
