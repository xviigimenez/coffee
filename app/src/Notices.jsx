// Notices above the Log screen: storage trouble, and installing the app.
// Adapted from Nextodo's Notices.jsx.

import { useEffect, useState } from 'react'
import { canPromptInstall, isInstalled, isIOS, isTouch, onInstallPromptChange, promptInstall } from './platform.js'
import { loadFlag, saveFlag } from './storage.js'

function Notice({ title, children, onDismiss, action }) {
  return (
    <div className="notice" role="status">
      <p><strong>{title}</strong> {children}</p>
      {action}
      {onDismiss && <button type="button" onClick={onDismiss} aria-label="Dismiss">OK</button>}
    </div>
  )
}

export default function Notices({ problem, saveFailed }) {
  const [installDismissed, setInstallDismissed] = useState(() => loadFlag('installNotice'))
  const [canInstall, setCanInstall] = useState(canPromptInstall)
  useEffect(() => onInstallPromptChange(setCanInstall), [])

  if (saveFailed) {
    return <Notice title="Your last change was not saved.">The browser refused to store it; its storage may be full.</Notice>
  }
  if (problem === 'unavailable') {
    return <Notice title="This browser won't let Coffeen save.">Brews logged here disappear when it closes (a private window?).</Notice>
  }
  if (problem === 'unreadable') {
    return <Notice title="Your saved brews couldn't be read.">A copy was kept aside on this device, untouched. Tell Claude before logging more.</Notice>
  }

  if (isInstalled || installDismissed || !(isTouch || isIOS)) return null
  const dismiss = () => {
    setInstallDismissed(true)
    saveFlag('installNotice')
  }
  if (isIOS) {
    return (
      <Notice title="Add Coffeen to your Home Screen." onDismiss={dismiss}>
        In the browser, iPhone may delete your brews after seven days without a visit. Tap Share, then Add to Home Screen.
      </Notice>
    )
  }
  return (
    <Notice
      title="Install Coffeen on this phone."
      onDismiss={dismiss}
      action={canInstall && <button type="button" onClick={() => promptInstall().then((ok) => ok && dismiss())}>Install</button>}
    >
      It opens in one tap, works without internet, and keeps your brews safer.
      {!canInstall && ' In the browser menu, choose Add to Home screen.'}
    </Notice>
  )
}
