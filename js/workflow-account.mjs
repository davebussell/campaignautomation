import { getUser, login, signup, logout, handleAuthCallback, requestPasswordRecovery, updateUser } from '@netlify/identity';

export async function mountAccount(root, {resume, onLogout}) {
  let user = null, mode = 'login', busy = false;
  const form = root.querySelector('form');
  const email = form.elements.email, password = form.elements.password;
  const message = root.querySelector('[role=status]');
  const signout = root.querySelector('[data-logout]');
  const choose = root.querySelector('[data-account-modes]');
  const button = form.querySelector('button[type=submit]');
  const show = (text = '') => {
    root.hidden = false;
    form.hidden = !!user && mode !== 'reset';
    signout.hidden = !user;
    choose.hidden = mode === 'reset' || !!user;
    email.closest('label').hidden = mode === 'reset';
    email.required = mode !== 'reset';
    password.closest('label').hidden = mode === 'recover';
    password.required = mode !== 'recover';
    password.autocomplete = mode === 'signup' || mode === 'reset' ? 'new-password' : 'current-password';
    button.textContent = {login:'Sign in',signup:'Create free account',recover:'Send reset link',reset:'Save new password'}[mode];
    message.textContent = text || (user && mode !== 'reset' ? 'Signed in.' : 'Sign in to save your workflow.');
  };
  root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    if (busy) return;
    mode = b.dataset.mode; password.value = ''; show(); email.focus();
  }));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    busy = true; button.disabled = true;
    try {
      if (mode === 'signup') {
        await signup(email.value.trim(), password.value);
        show('Check your inbox and verify your email. Open that link in this browser to save your workflow.');
      } else if (mode === 'recover') {
        await requestPasswordRecovery(email.value.trim());
        show('If an account is registered at that address, check your inbox for a reset link.');
      } else {
        if (mode === 'reset') await updateUser({password:password.value});
        else await login(email.value.trim(), password.value);
        user = await getUser(); mode = 'login';
        show(user ? 'Signed in.' : 'Verify your email before signing in.');
        if (user) await resume();
      }
    } catch {
      show(mode === 'login' ? 'Could not sign in. Confirm your email and check your password, or request a reset.' : 'Could not complete that request. Try again in a moment.');
    } finally { password.value = ''; busy = false; button.disabled = false; }
  });
  signout.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    try { await logout(); user = null; mode = 'login'; onLogout(); show('Signed out.'); }
    catch { show('Could not sign out. Try again.'); }
    finally { busy = false; }
  });
  try {
    if (/(?:^#|&)(?:confirmation_token|recovery_token|access_token|email_change_token)=/.test(location.hash)) {
      const callback = await handleAuthCallback();
      if (callback?.type === 'recovery') mode = 'reset';
    }
    user = await getUser();
    show();
  } catch { show('Account access is temporarily unavailable. The public workflow template is still available.'); }
  return {
    async canSave() {
      if (mode === 'reset') { show('Set a new password before saving your workflow.'); return false; }
      try { user = await getUser(); } catch { user = null; }
      if (!user) show('Sign in or create a free account to save this workflow.');
      return !!user;
    },
    focus() { (mode === 'reset' ? password : email).focus(); },
    requireSignIn() { user = null; mode = 'login'; show('Your session couldn’t be verified. Sign in and try again.'); }
  };
}
