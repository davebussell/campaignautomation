import {
  getSettings, getUser, login, signup, logout, handleAuthCallback, requestPasswordRecovery, updateUser
} from '@netlify/identity';
import {track} from './workflow-events.mjs';

export async function mountAccount(root, {resume, onLogout, fragment}) {
  let user = null, mode = 'login', busy = false;
  const form = root.querySelector('form');
  const email = form.elements.email, password = form.elements.password;
  const message = root.querySelector('[role=status]');
  const signout = root.querySelector('[data-logout]');
  const choose = root.querySelector('[data-account-modes]');
  const button = form.querySelector('button[type=submit]');
  const signupButton = root.querySelector('[data-mode=signup]');
  const show = (text = '') => {
    form.hidden = !!user && mode !== 'reset';
    signout.hidden = !user;
    choose.hidden = mode === 'reset' || !!user;
    email.closest('label').hidden = mode === 'reset';
    email.disabled = mode === 'reset';
    email.required = mode !== 'reset';
    password.closest('label').hidden = mode === 'recover';
    password.disabled = mode === 'recover';
    password.required = mode !== 'recover';
    password.autocomplete = mode === 'signup' || mode === 'reset' ? 'new-password' : 'current-password';
    button.textContent = {login:'Sign in', signup:'Create free account', recover:'Send reset link', reset:'Save new password'}[mode];
    message.textContent = text || (mode === 'reset' ? 'Choose a new password.' :
      user ? 'Signed in.' : 'Sign in to save your workflow.');
  };
  const clear = () => {
    user = null;
    mode = 'login';
    form.reset();
    onLogout();
  };
  root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    if (busy) return;
    mode = b.dataset.mode;
    password.value = '';
    show();
    email.focus();
  }));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || form.hidden) return;
    busy = true;
    button.disabled = true;
    try {
      if (mode === 'signup') {
        await signup(email.value.trim(), password.value);
        mode = 'login';
        show('Verify your email in this browser. Then return to this tab and select Save workflow.');
      } else if (mode === 'recover') {
        await requestPasswordRecovery(email.value.trim());
        show('If an account is registered at that address, check your inbox for a reset link.');
      } else {
        if (mode === 'reset') await updateUser({password:password.value});
        else await login(email.value.trim(), password.value);
        user = await getUser();
        mode = 'login';
        show(user ? 'Signed in.' : 'Verify your email before signing in.');
        if (user) await resume();
      }
    } catch {
      show(mode === 'login' ? 'Could not sign in. Confirm your email and check your password, or request a reset.' : 'Could not complete that request. Try again in a moment.');
    } finally {
      password.value = '';
      busy = false;
      button.disabled = false;
    }
  });
  signout.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    try { await logout(); clear(); show('Signed out.'); }
    catch { show('Could not sign out. Try again.'); }
    finally { busy = false; }
  });
  // Keep credentials hidden when this deploy has no email verification service.
  try {
    const settings = await getSettings();
    if (settings.autoconfirm !== false || !settings.providers.email) throw new Error();
    signupButton.hidden = !!settings.disableSignup;
  } catch {
    message.textContent = 'Account saving is temporarily unavailable. You can still build a workflow on this page.';
    return null;
  }
  let notice = '';
  if (fragment) {
    try {
      // Identity parses the fragment synchronously, before its first network await.
      history.replaceState(null, '', location.pathname + fragment);
      const pending = handleAuthCallback();
      history.replaceState(null, '', location.pathname);
      const result = await pending;
      if (result?.type === 'recovery') mode = 'reset';
      if (result?.type === 'confirmation') {
        notice = 'Email verified. Open the tab with your plan and choose Save workflow.';
        track('inbound_email_verified');
      }
    } catch {
      history.replaceState(null,'',location.pathname);
      notice = 'That link could not be verified. Check your latest email or request another reset.';
    }
  }
  user = await getUser();
  show(notice);
  async function sync() {
    if (busy || mode === 'reset') return;
    const next = await getUser();
    if (next?.id === user?.id) return;
    if (user) clear();
    user = next;
    show();
    if (user) await resume();
  }
  window.addEventListener('focus', sync);
  window.addEventListener('pageshow', (event) => { if (event.persisted) sync(); });
  return {
    signedIn: () => !!user && mode !== 'reset',
    async canSave() {
      if (busy) return false;
      if (mode === 'reset') { show('Set a new password before saving your workflow.'); return false; }
      const prior = user;
      await sync();
      if (prior && prior.id !== user?.id) return false;
      if (!user) show('Sign in to save this workflow.');
      return !!user;
    },
    focus() { (mode === 'reset' ? password : email).focus(); },
    requireSignIn() { clear(); show('Your session expired. Sign in again.'); }
  };
}
