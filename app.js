
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://pdmpcjyeuqmqfmdhihbm.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_41LuhZ2OrpMqZTpuXbYyew_bJ5XbPfq';

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);

let isSignUp = false;
let currentUser = null;
let locationWatchId = null;

const authSection = $('authSection');
const dashboardSection = $('dashboardSection');
const authForm = $('authForm');
const authTitle = $('authTitle');
const authDescription = $('authDescription');
const authSubmit = $('authSubmit');
const authMessage = $('authMessage');
const switchAuth = $('switchAuth');
const authSwitchText = $('authSwitchText');
const passwordInput = $('password');

const deviceForm = $('deviceForm');
const deviceNameInput = $('deviceName');
const deviceTypeInput = $('deviceType');
const registerDeviceBtn = $('registerDeviceBtn');
const deviceMessage = $('deviceMessage');
const deviceList = $('deviceList');
const deviceCount = $('deviceCount');
const deviceListStatus = $('deviceListStatus');

const deviceDialog = $('deviceDialog');

const enableLocationBtn = $('enableLocationBtn');
const stopLocationBtn = $('stopLocationBtn');
const locationStatus = $('locationStatus');
const locationPermission = $('locationPermission');
const locationMessage = $('locationMessage');
const locationOverview = $('locationOverview');
const locationOverviewText = $('locationOverviewText');

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.style.color = isError ? '#ff9292' : 'var(--green)';
}

function formatDate(value) {
  if (!value) return 'Date unavailable';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Date unavailable';

  return new Intl.DateTimeFormat('en-GH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

// AUTHENTICATION
function setAuthMode(signUp) {
  isSignUp = signUp;

  authTitle.textContent = signUp ? 'Create your account' : 'Welcome back';

  authDescription.textContent = signUp
    ? 'Create an account to get started.'
    : 'Sign in to access your device safety dashboard.';

  authSubmit.textContent = signUp ? 'Create account' : 'Sign in';

  passwordInput.autocomplete = signUp
    ? 'new-password'
    : 'current-password';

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

  $('accountEmail').textContent =
    `Signed in as: ${user.email || 'Account email unavailable'}`;

  loadDevices();
}

function showLogin() {
  stopLocationSharing();

  currentUser = null;
  authSection.hidden = false;
  dashboardSection.hidden = true;

  deviceCount.textContent = '0';
  deviceListStatus.textContent = 'No devices';
  deviceList.replaceChildren();

  if (deviceDialog.open) deviceDialog.close();
}

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = $('email').value.trim();
  const password = passwordInput.value;

  authSubmit.disabled = true;
  authSubmit.textContent = 'Please wait...';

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
        showMessage(authMessage, 'Account created. Check your email for verification.');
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
    showMessage(authMessage, error.message, true);
  } finally {
    authSubmit.disabled = false;
    authSubmit.textContent = isSignUp ? 'Create account' : 'Sign in';
  }
});

// DEVICE REGISTRATION
deviceForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!currentUser) {
    showMessage(deviceMessage, 'Please sign in first.', true);
    return;
  }

  const deviceName = deviceNameInput.value.trim();
  const deviceType = deviceTypeInput.value;

  if (!deviceName || !deviceType) {
    showMessage(deviceMessage, 'Complete both fields.', true);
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
    showMessage(deviceMessage, error.message, true);
  } finally {
    registerDeviceBtn.disabled = false;
    registerDeviceBtn.textContent = 'Register device';
  }
});

// DEVICE PROFILE
function openDeviceProfile(device) {
  $('profileDeviceName').textContent = device.device_name;
  $('profileDeviceType').textContent = device.device_type;
  $('profileName').textContent = device.device_name;
  $('profileType').textContent = device.device_type;
  $('profileDate').textContent = formatDate(device.created_at);

  deviceDialog.showModal();
}

$('closeDeviceDialog').addEventListener('click', () => {
  deviceDialog.close();
});

$('closeProfileButton').addEventListener('click', () => {
  deviceDialog.close();
});

// LOAD REGISTERED DEVICES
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
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'No devices registered yet.';
      deviceList.appendChild(empty);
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

      const date = document.createElement('span');
      date.textContent = `Registered: ${formatDate(device.created_at)}`;

      info.append(name, type, date);

      const actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.flexDirection = 'column';
      actions.style.gap = '7px';

      const profileButton = document.createElement('button');
      profileButton.className = 'primary';
      profileButton.type = 'button';
      profileButton.textContent = 'View profile';
      profileButton.addEventListener('click', () => {
        openDeviceProfile(device);
      });

      const deleteButton = document.createElement('button');
      deleteButton.className = 'secondary';
      deleteButton.type = 'button';
      deleteButton.textContent = 'Delete';
      deleteButton.addEventListener('click', () => {
        deleteDevice(device.id, deleteButton);
      });

      actions.append(profileButton, deleteButton);
      card.append(icon, info, actions);
      deviceList.appendChild(card);
    });
  } catch (error) {
    deviceListStatus.textContent = 'Error';

    const message = document.createElement('p');
    message.className = 'muted';
    message.textContent = `Could not load devices: ${error.message}`;

    deviceList.appendChild(message);
  }
}

// DELETE DEVICE
async function deleteDevice(deviceId, button) {
  if (!currentUser) return;

  if (!window.confirm('Delete this registered device record?')) return;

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
    showMessage(deviceMessage, error.message, true);
    button.disabled = false;
    button.textContent = 'Delete';
  }
}

// LOCATION PERMISSION
function updateLocationInterface(status, permission, message = '') {
  locationStatus.textContent = status;
  locationPermission.textContent = permission;

  locationOverview.textContent = status;
  locationOverviewText.textContent =
    status === 'On' ? 'Sharing on this device' : 'Requires owner permission';

  enableLocationBtn.disabled = status === 'On';
  stopLocationBtn.disabled = status !== 'On';

  showMessage(locationMessage, message);
}

function enableLocationSharing() {
  if (!currentUser) {
    showMessage(locationMessage, 'Please sign in first.', true);
    return;
  }

  if (!navigator.geolocation) {
    updateLocationInterface('Unavailable', 'Not supported',
      'This browser does not support location access.');
    return;
  }

  if (!window.isSecureContext) {
    updateLocationInterface('Unavailable', 'Secure connection required',
      'Open KHOBHY SPY using its HTTPS website address.');
    return;
  }

  enableLocationBtn.disabled = true;
  showMessage(locationMessage, 'Waiting for your browser permission...');

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const accuracy = Math.round(position.coords.accuracy);

      updateLocationInterface(
        'On',
        'Granted',
        `Permission granted on this device. Location accuracy: approximately ${accuracy} metres. No location has been uploaded or saved.`
      );
    },
    (error) => {
      let message = 'Location permission was not granted.';

      if (error.code === error.PERMISSION_DENIED) {
        message = 'Location access was denied. You can review browser permissions in your device settings.';
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        message = 'Your device could not determine its location.';
      } else if (error.code === error.TIMEOUT) {
        message = 'The location request timed out. You can try again.';
      }

      updateLocationInterface('Off', 'Not granted', message);
    },
    {
      enableHighAccuracy: false,
      timeout: 15000,
      maximumAge: 0
    }
  );
}

function stopLocationSharing() {
  if (locationWatchId !== null) {
    navigator.geolocation.clearWatch(locationWatchId);
    locationWatchId = null;
  }

  if (locationStatus) {
    updateLocationInterface('Off', 'Stopped',
      'Location access is no longer active through this page.');
  }
}

enableLocationBtn.addEventListener('click', enableLocationSharing);
stopLocationBtn.addEventListener('click', stopLocationSharing);

// SIGN OUT
$('signOutBtn').addEventListener('click', async () => {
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

// RESTORE LOGIN SESSION
async function restoreSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    showMessage(authMessage, 'Could not check your session.', true);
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
