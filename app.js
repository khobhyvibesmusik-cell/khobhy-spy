
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://pdmpcjyeuqmqfmdhihbm.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_41LuhZ2OrpMqZTpuXbYyew_bJ5XbPfq';

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const authSection = document.getElementById('authSection');
const dashboardSection = document.getElementById('dashboardSection');
const authForm = document.getElementById('authForm');
const authTitle = document.getElementById('authTitle');
const authDescription = document.getElementById('authDescription');
const authSubmit = document.getElementById('authSubmit');
const authMessage = document.getElementById('authMessage');
const switchAuth = document.getElementById('switchAuth');
const authSwitchText = document.getElementById('authSwitchText');
const passwordInput = document.getElementById('password');

let isSignUp = false;

function showMessage(message, isError = false) {
  authMessage.textContent = message;
  authMessage.style.color = isError ? '#ff9292' : 'var(--green)';
}

function setAuthMode(signUp) {
  isSignUp = signUp;
  authTitle.textContent = signUp ? 'Create your account' : 'Welcome back';
  authDescription.textContent = signUp
    ? 'Create an account to get started.'
    : 'Sign in to access your device safety dashboard.';
  authSubmit.textContent = signUp ? 'Create account' : 'Sign in';
  passwordInput.autocomplete = signUp ? 'new-password' : 'current-password';
  authSwitchText.firstChild.textContent = signUp
    ? 'Already have an account? '
    : "Don't have an account? ";
  switchAuth.textContent = signUp ? 'Sign in' : 'Create account';
  showMessage('');
}

switchAuth.addEventListener('click', () => {
  setAuthMode(!isSignUp);
});

function showDashboard(user) {
  authSection.hidden = true;
  dashboardSection.hidden = false;
  document.getElementById('accountEmail').textContent =
    `Signed in as: ${user.email || 'Account email unavailable'}`;
}

function showLogin() {
  dashboardSection.hidden = true;
  authSection.hidden = false;
}

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = passwordInput.value;

  authSubmit.disabled = true;
  authSubmit.textContent = 'Please wait...';
  showMessage('');

  try {
    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password
      });

      if (error) throw error;

      if (data.session) {
        showDashboard(data.user);
      } else {
        showMessage('Account created. Check your email for the verification link before signing in.');
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      showDashboard(data.user);
    }
  } catch (error) {
    showMessage(error.message || 'Something went wrong. Please try again.', true);
  } finally {
    authSubmit.disabled = false;
    authSubmit.textContent = isSignUp ? 'Create account' : 'Sign in';
  }
});

document.getElementById('signOutBtn').addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  showLogin();
  authForm.reset();
  setAuthMode(false);
});

async function restoreSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    showMessage('Could not check your sign-in session.', true);
    return;
  }

  if (data.session?.user) {
    showDashboard(data.session.user);
  } else {
    showLogin();
  }
}

supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user) {
    showDashboard(session.user);
  } else {
    showLogin();
  }
});

restoreSession();
