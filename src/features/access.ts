import * as LocalAuthentication from 'expo-local-authentication';

export const isPreview = false;

export async function authenticate() {
  if (await LocalAuthentication.getEnrolledLevelAsync() === LocalAuthentication.SecurityLevel.NONE) {
    return 'Set up a device passcode or biometrics to open the workspace.';
  }
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Unlock Ivory Fleet',
    fallbackLabel: 'Use device passcode',
    disableDeviceFallback: false,
    biometricsSecurityLevel: 'strong',
  });
  if (result.success) return '';
  if (result.error === 'not_enrolled' || result.error === 'passcode_not_set') {
    return 'Enroll strong biometrics or set a device passcode, then try again.';
  }
  return 'Device verification did not complete. Try again to unlock.';
}
