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

const deviceForm = document.getElementById('deviceForm');
const deviceNameInput = document.getElementById('deviceName');
const deviceTypeInput = document.getElementById('deviceType');
const registerDeviceBtn = document.getElementById('registerDeviceBtn');
const deviceMessage = document.getElementById('deviceMessage');
const deviceList = document.getElementById('deviceList');
const deviceCount = document.getElementById('deviceCount');
const deviceListStatus = document.getElementById('deviceListStatus');

let isSignUp = false;
let currentUser = null;

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.style.color = isError ? '#ff9292' : 'var(--green)';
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

  showMessage(authMessage, '');
}

switchAuth.addEventListener('click', () => {
  setAuthMode(!isSignUp);
});

function showDashboard(user) {
  currentUser = user;

  authSection.hidden = true;
  dashboardSection.hidden = false;

  document.getElementById('accountEmail').textContent =
    `Signed in as: ${user.email || 'Account email unavailable'}`;

  loadDevices();
}

function showLogin() {
  currentUser = null;
  dashboardSection.hidden = true;
  authSection.hidden = false;
}

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = passwordInput.value;

  authSubmit.disabled = true;
  authSubmit.textContent = 'Please wait...';
  showMessage(authMessage, '');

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
        showMessage(
          authMessage,
          'Account created. Check your email for the verification link before signing in.'
        );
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
    showMessage(
      authMessage,
      error.message || 'Something went wrong. Please try again.',
      true
    );
  } finally {
    authSubmit.disabled = false;
    authSubmit.textContent = isSignUp ? 'Create account' : 'Sign in';
  }
});

// REGISTER A DEVICE
deviceForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!currentUser) {
    showMessage(deviceMessage, 'Please sign in first.', true);
    return;
  }

  const deviceName = deviceNameInput.value.trim();
  const deviceType = deviceTypeInput.value;

  if (!deviceName || !deviceType) {
    showMessage(deviceMessage, 'Please complete both fields.', true);
    return;
  }

  registerDeviceBtn.disabled = true;
  registerDeviceBtn.textContent = 'Saving...';

  try {
    const { error } = await supabase
      .from('devices')
      .insert({
        user_id: currentUser.id,
        device_name: deviceName,
        device_type: deviceType
      });

    if (error) throw error;

    deviceForm.reset();

    showMessage(deviceMessage, 'Device record saved successfully.');

    await loadDevices();

  } catch (error) {
    showMessage(
      deviceMessage,
      error.message || 'Could not save this device.',
      true
    );
  } finally {
    registerDeviceBtn.disabled = false;
    registerDeviceBtn.textContent = 'Register device';
  }
});

// LOAD SAVED DEVICE RECORDS
async function loadDevices() {
  if (!currentUser) return;

  deviceListStatus.textContent = 'Loading...';
  deviceList.replaceChildren();

  try {
    const { data, error } = await supabase
      .from('devices')
      .select('id, device_name, device_type, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    deviceCount.textContent = data.length;
    deviceListStatus.textContent = `${data.length} saved`;

    if (data.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.className = 'muted';
      emptyMessage.textContent = 'No devices registered yet.';
      deviceList.appendChild(emptyMessage);
      return;
    }

    data.forEach((device) => {
      const card = document.createElement('div');
      card.className = 'device';
      card.style.marginBottom = '12px';

      const icon = document.createElement('div');
      icon.className = 'phone-icon';
      icon.textContent = device.device_type === 'Tablet' ? '▤' : '▣';

      const info = document.createElement('div');
      info.className = 'device-info';

      const name = document.createElement('strong');
      name.textContent = device.device_name;

      const type = document.createElement('span');
      type.textContent = `${device.device_type} · Manually registered`;

      info.append(name, type);

      const deleteButton = document.createElement('button');
      deleteButton.className = 'secondary';
      deleteButton.type = 'button';
      deleteButton.textContent = 'Delete';
      deleteButton.addEventListener('click', () => {
        deleteDevice(device.id, deleteButton);
      });

      card.append(icon, info, deleteButton);
      deviceList.appendChild(card);
    });

  } catch (error) {
    deviceListStatus.textContent = 'Error';

    const errorMessage = document.createElement('p');
    errorMessage.className = 'muted';
    errorMessage.textContent = `Could not load devices: ${error.message}`;

    deviceList.appendChild(errorMessage);
  }
}

// DELETE A DEVICE RECORD
async function deleteDevice(deviceId, button) {
  if (!currentUser) return;

  const confirmed = window.confirm(
    'Are you sure you want to delete this saved device record?'
  );

  if (!confirmed) return;

  button.disabled = true;
  button.textContent = 'Deleting...';

  try {
    const { error } = await supabase
      .from('devices')
      .delete()
      .eq('id', deviceId);

    if (error) throw error;

    showMessage(deviceMessage, 'Device record deleted.');
    await loadDevices();

  } catch (error) {
    showMessage(
      deviceMessage,
      error.message || 'Could not delete this record.',
      true
    );

    button.disabled = false;
    button.textContent = 'Delete';
  }
}

// SIGN OUT
document.getElementById('signOutBtn').addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  showLogin();
  authForm.reset();
  deviceForm.reset();
  setAuthMode(false);
});

// RESTORE EXISTING LOGIN SESSION
async function restoreSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    showMessage(authMessage, 'Could not check your sign-in session.', true);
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
