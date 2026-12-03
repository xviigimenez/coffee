// The sign-in page, in the app's look (design A, "Memento"). It is served by
// the proxy before the app is reachable, so it carries its own styles and
// uses only files the proxy leaves open (the icon and the two fonts).

export function loginPage({ wrong = false } = {}) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#14100D">
<meta name="robots" content="noindex, nofollow">
<title>Coffeen</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<style>
  @font-face { font-family: 'IM Fell English'; font-weight: 400; font-display: swap; src: url('fonts/im-fell-english-latin.woff2') format('woff2'); }
  @font-face { font-family: 'Work Sans'; font-weight: 300 700; font-display: swap; src: url('fonts/work-sans-latin.woff2') format('woff2'); }
  :root { color-scheme: dark; }
  * { box-sizing: border-box; margin: 0; }
  html, body { height: 100%; }
  body {
    background: #14100D; color: #EDE3D1;
    font: 16px/1.5 'Work Sans', system-ui, sans-serif;
    display: grid; place-items: center;
    padding: max(24px, env(safe-area-inset-top)) 20px max(24px, env(safe-area-inset-bottom));
  }
  main { width: 100%; max-width: 360px; display: flex; flex-direction: column; align-items: center; gap: 20px; text-align: center; }
  img { width: 96px; height: 96px; }
  h1 { font: 400 40px/1 'IM Fell English', serif; }
  p { font: italic 400 17px/1.3 'IM Fell English', serif; color: #A89A86; }
  form { width: 100%; display: flex; flex-direction: column; gap: 12px; margin-top: 8px; }
  label { position: absolute; left: -9999px; }
  input {
    height: 52px; padding: 0 16px; border-radius: 14px; border: 1px solid #3A2F27;
    background: #201915; color: #EDE3D1; font: inherit; font-size: 17px;
  }
  input:focus { outline: 2px solid #E0703A; outline-offset: 1px; }
  button {
    height: 54px; border: 0; border-radius: 16px; background: #E0703A; color: #14100D;
    font: 600 17px 'Work Sans', system-ui, sans-serif; cursor: pointer;
  }
  .wrong { color: #F0915F; font: 400 15px 'Work Sans', system-ui, sans-serif; }
</style>
</head>
<body>
<main>
  <img src="icon.svg" alt="">
  <h1>Coffeen</h1>
  <p>for those who'd take coffee to the coffin</p>
  <form method="post" action="/login">
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Password" required autofocus>
    ${wrong ? '<span class="wrong" role="alert">That password is not right.</span>' : ''}
    <button type="submit">Come in</button>
  </form>
</main>
</body>
</html>`
}
