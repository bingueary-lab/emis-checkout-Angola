# Anti-content protection

## Implementation

The static checkout uses `js/anti-content-protection.js` and `css/anti-content-protection.css`.

The module provides:

- A centralized global `window.AntiScreenshot` service.
- A full-page protection overlay activated for page suspension, app/window changes, print attempts and monitored capture streams.
- Context-menu and drag prevention inside the checkout.
- Manual-selection/copy prevention for protected payment areas.
- Print suppression.
- Detection and monitoring of `navigator.mediaDevices.getDisplayMedia()` streams initiated after this script loads.
- Native bridges through `window.AntiScreenshot.setNativeCaptureRisk(active, reason)`.
- Platform detection is exposed as `window.AntiScreenshot.platform` for Android, iOS, macOS, Windows, Linux and other environments.

## Real browser limits

The module does not claim to prevent OS screenshots or screen recordings:

- A normal web page cannot block Print Screen or Android/iOS system capture APIs.
- Key events are browser-dependent and OS capture can bypass JavaScript.
- Browsers do not expose a standard API to detect arbitrary third-party screenshot or recording tools.
- `getDisplayMedia()` can only report capture initiated and exposed through that API.
- Mobile browser web content does not receive reliable screenshot-recording notifications.
- iOS Safari can expose page visibility/lifecycle changes, so the page is hidden while suspended or not foregrounded.

## Native application requirement

For stronger Android protection, integrate the JavaScript API with an Android WebView and apply `FLAG_SECURE` to protected native windows or activities. This is the real native prevention mechanism.

For iOS, native integration can use `UIScreen.isCaptured` and screen-capture notifications, hide protected views when capture begins, and call `setNativeCaptureRisk(true/false)`. Native screen protection for WebView content requires platform-specific implementation and cannot be added honestly in this static web file.
