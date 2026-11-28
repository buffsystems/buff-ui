/*
  The person's account and their cloud machine (#964): sign-in, the e-mail code, registration,
  the signed-in section, the machine's not-live states and its usage. Importing this module
  registers the area's strings.
*/
import '../../strings/account.ts'

export { CodeScreen, ForgotScreen, RegisterScreen, SignInScreen } from './sign-in.tsx'
export { AccountScreen, CloudStateScreen, CloudUsageScreen } from './cloud.tsx'
export { DevicesScreen, type DeviceRow } from './devices.tsx'
export type { CloudSubscription, CloudUsage, CloudWindow } from './cloud.tsx'
export { DeleteAccountScreen } from './delete.tsx'
