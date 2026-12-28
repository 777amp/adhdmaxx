/** WebView settings every guest runs with. */
export const GUEST_PROPS = {
  injectedJavaScriptBeforeContentLoadedForMainFrameOnly: false,
  originWhitelist: ['*'],
  onShouldStartLoadWithRequest: (r: { url: string }) => r.url === 'about:blank',
  incognito: true,
  setSupportMultipleWindows: false,
  javaScriptCanOpenWindowsAutomatically: false,
  sharedCookiesEnabled: false,
  allowFileAccess: false,
  mediaCapturePermissionGrantType: 'deny' as const,
  allowsLinkPreview: false,
  hideKeyboardAccessoryView: true,
};
