// Admin Panel Script - Account Management System

// Firebase Configuration (from google-services.json)
const firebaseConfig = {
  apiKey: "AIzaSyBF7Tnmnsh_9CKIQCqXx83Olyh_Ykaeo5I",
  authDomain: "smartlogin-bf2f7.firebaseapp.com",
  databaseURL: "https://smartlogin-bf2f7-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "smartlogin-bf2f7",
  storageBucket: "smartlogin-bf2f7.firebasestorage.app",
  messagingSenderId: "367310515550",
  appId: "1:367310515550:android:daeff0b582f215d8a8f3cf"
};

// Initialize Firebase
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const database = firebase.database();

// State
let currentTab = 'pending';
let pendingAccounts = [];
let approvedAccounts = [];
let rejectedAccounts = [];
let allUsers = [];

// DOM Elements
const pendingGrid = document.getElementById('pendingGrid');
const approvedGrid = document.getElementById('approvedGrid');
const rejectedGrid = document.getElementById('rejectedGrid');
const allUsersGrid = document.getElementById('allUsersGrid');
const pendingCount = document.getElementById('pendingCount');
const approvedCount = document.getElementById('approvedCount');
const rejectedCount = document.getElementById('rejectedCount');
const allUsersCount = document.getElementById('allUsersCount');
const modal = document.getElementById('confirmModal');
const modalTitle = document.getElementById('modalTitle');
const modalMessage = document.getElementById('modalMessage');
const modalInfo = document.getElementById('modalInfo');
const confirmBtn = document.getElementById('confirmBtn');
const cancelBtn = document.getElementById('cancelBtn');
const closeModal = document.getElementById('closeModal');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');
const logoutBtn = document.getElementById('logoutBtn');
const adminEmail = document.getElementById('adminEmail');

// Tab buttons
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Search inputs
const searchPending = document.getElementById('searchPending');
const searchApproved = document.getElementById('searchApproved');
const searchRejected = document.getElementById('searchRejected');
const searchAllUsers = document.getElementById('searchAllUsers');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  console.log('Admin panel initializing...');
  setupEventListeners();
  checkAdminAuth();
  // loadAccounts and loadAllUsers will be called after successful auth
});

// Check if user is admin
function checkAdminAuth() {
  auth.onAuthStateChanged((user) => {
    if (!user) {
      console.log('No user authenticated, showing login form');
      // Show login form instead of redirecting
      showLoginForm();
      return;
    }
    
    console.log('User authenticated:', user.email);
    
    // For hardcoded admin (bypass Firebase admin check for testing)
    // This allows the hardcoded admin to access without database entry
    if (user.email === 'ctu-barili@gmail.com') {
      console.log('Hardcoded admin detected, granting access');
      hideLoginForm();
      adminEmail.textContent = user.email || 'Admin';
      // Load accounts after successful auth
      console.log('Loading accounts...');
      loadAccounts();
      loadAllUsers();
      return;
    }
    
    // Check if user is admin in database
    database.ref('admins/' + user.uid).once('value', (snapshot) => {
      if (!snapshot.exists() || !snapshot.val().isAdmin) {
        console.log('User is not an admin');
        showToast('Access denied. Admin privileges required.', 'error');
        setTimeout(() => {
          auth.signOut();
          showLoginForm();
        }, 2000);
        return;
      }
      
      console.log('User is admin, granting access');
      // User is admin
      hideLoginForm();
      adminEmail.textContent = user.email || 'Admin';
      // Load accounts after successful auth
      console.log('Loading accounts...');
      loadAccounts();
      loadAllUsers();
    });
  });
}

// Show logout confirmation modal
function showLogoutConfirmation() {
  // Create modal overlay
  const modal = document.createElement('div');
  modal.id = 'logoutModal';
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
  `;

  modal.innerHTML = `
    <div style="background: white; padding: 2rem; border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,0.3); max-width: 400px; width: 90%; text-align: center;">
      <div style="margin-bottom: 1.5rem;">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#F39C12" stroke-width="2" style="margin: 0 auto 1rem;">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
          <polyline points="16 17 21 12 16 7"></polyline>
          <line x1="21" y1="12" x2="9" y2="12"></line>
        </svg>
        <h3 style="color: #15373F; margin: 0 0 0.5rem 0; font-size: 1.5rem; font-weight: 600;">Confirm Logout</h3>
        <p style="color: #666; margin: 0; font-size: 1rem; line-height: 1.5;">Are you sure you want to logout from the admin panel?</p>
      </div>

      <div style="display: flex; gap: 1rem; justify-content: center;">
        <button id="cancelLogout" style="flex: 1; padding: 0.8rem 1.5rem; background: #E0E0E0; color: #666; border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.3s;">
          Cancel
        </button>
        <button id="confirmLogout" style="flex: 1; padding: 0.8rem 1.5rem; background: #E74C3C; color: white; border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.3s;">
          Logout
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // Add button event listeners
  document.getElementById('cancelLogout').addEventListener('click', () => {
    document.body.removeChild(modal);
  });

  document.getElementById('confirmLogout').addEventListener('click', () => {
    document.body.removeChild(modal);
    auth.signOut().then(() => {
      showLoginForm();
    });
  });

  // Close modal when clicking outside
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      document.body.removeChild(modal);
    }
  });

  // Add hover effects
  const cancelBtn = document.getElementById('cancelLogout');
  const confirmBtn = document.getElementById('confirmLogout');

  cancelBtn.addEventListener('mouseenter', () => {
    cancelBtn.style.background = '#D0D0D0';
  });
  cancelBtn.addEventListener('mouseleave', () => {
    cancelBtn.style.background = '#E0E0E0';
  });

  confirmBtn.addEventListener('mouseenter', () => {
    confirmBtn.style.background = '#C0392B';
  });
  confirmBtn.addEventListener('mouseleave', () => {
    confirmBtn.style.background = '#E74C3C';
  });
}

// Show login form
function showLoginForm() {
  // Hide main content
  document.querySelector('.main-content').style.display = 'none';
  
  // Reset login form state if it exists
  const existingLoginBtn = document.getElementById('adminLoginBtn');
  const existingLoginBtnText = document.getElementById('loginBtnText');
  const existingLoginSpinner = document.getElementById('loginSpinner');
  const existingLoginError = document.getElementById('loginError');
  const existingEmailInput = document.getElementById('adminEmailInput');
  const existingPasswordInput = document.getElementById('adminPasswordInput');
  
  if (existingLoginBtn && existingLoginBtnText && existingLoginSpinner) {
    existingLoginBtn.disabled = false;
    existingLoginBtnText.textContent = 'Login';
    existingLoginSpinner.style.display = 'none';
    if (existingLoginError) {
      existingLoginError.style.display = 'none';
    }
  }
  
  // Clear input fields if they exist
  if (existingEmailInput) {
    existingEmailInput.value = '';
  }
  if (existingPasswordInput) {
    existingPasswordInput.value = '';
  }
  
  // Show or create login form
  let loginContainer = document.getElementById('adminLogin');
  if (!loginContainer) {
    loginContainer = document.createElement('div');
    loginContainer.id = 'adminLogin';
    loginContainer.style.cssText = `
      position: fixed;
      inset: 0;
      background: linear-gradient(135deg, #007BA7, #15373F);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      z-index: 9999;
      padding: 2rem;
    `;
    
    loginContainer.innerHTML = `
      <div style="width: 100%; max-width: 400px; text-align: center; margin-bottom: 1.5rem;">
        <img src="../assets/mainlog.png" alt="CTU-Barili Logo" style="width: 150px; height: 150px; margin-bottom: 0.5rem; object-fit: contain; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));">
        <h2 style="color: white; margin: 0; font-size: 1.8rem; font-weight: 700; letter-spacing: 1px; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">CTU-BARILI ATTENDANCE SYSTEM</h2>
      </div>
      
      <div style="background: white; padding: 2.5rem; border-radius: 16px; box-shadow: 0 8px 32px rgba(0,0,0,0.2); max-width: 400px; width: 90%;">
        <div style="text-align: center; margin-bottom: 2rem;">
          <h3 style="color: #15373F; margin: 0; font-size: 1.4rem; font-weight: 600;">Admin Login</h3>
          <p style="color: #666; margin: 0.5rem 0 0 0; font-size: 0.9rem;">Enter your admin credentials to continue</p>
        </div>
        
        <div style="margin-bottom: 1.5rem;">
          <label style="display: block; color: #15373F; font-weight: 600; margin-bottom: 0.5rem; font-size: 0.9rem;">Email</label>
          <input type="email" id="adminEmailInput" placeholder="Enter your Email" autocomplete="off" style="width: 100%; padding: 0.8rem; border: 2px solid #E0E0E0; border-radius: 8px; font-size: 1rem; outline: none; transition: border-color 0.3s;">
        </div>
        
        <div style="margin-bottom: 2rem;">
          <label style="display: block; color: #15373F; font-weight: 600; margin-bottom: 0.5rem; font-size: 0.9rem;">Password</label>
          <div style="position: relative;">
            <input type="password" id="adminPasswordInput" placeholder="Enter your Password" autocomplete="off" style="width: 100%; padding: 0.8rem; padding-right: 3rem; border: 2px solid #E0E0E0; border-radius: 8px; font-size: 1rem; outline: none; transition: border-color 0.3s;">
            <button type="button" id="passwordToggle" style="position: absolute; right: 0.8rem; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: #666; padding: 0.2rem; transition: color 0.3s;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </button>
          </div>
        </div>
        
        <button id="adminLoginBtn" style="width: 100%; padding: 1rem; background: #007BA7; color: white; border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.3s; display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
          <span id="loginBtnText">Login</span>
          <div id="loginSpinner" style="display: none; width: 18px; height: 18px; border: 2px solid white; border-top-color: transparent; border-radius: 50%; animation: spin 1s linear infinite;"></div>
        </button>
        
        <div id="loginError" style="display: none; margin-top: 1rem; padding: 0.8rem; background: rgba(231, 76, 60, 0.1); color: #E74C3C; border-radius: 8px; font-size: 0.9rem;"></div>
        
        <div style="margin-top: 1.5rem; text-align: center; color: #666; font-size: 0.85rem;">
          <p>Need help? Contact your system administrator</p>
        </div>
      </div>
    `;
    
    document.body.appendChild(loginContainer);
    
    // Clear any auto-filled values
    document.getElementById('adminEmailInput').value = '';
    document.getElementById('adminPasswordInput').value = '';
    
    // Add focus styles
    const inputs = loginContainer.querySelectorAll('input');
    inputs.forEach(input => {
      input.addEventListener('focus', () => {
        input.style.borderColor = '#007BA7';
      });
      input.addEventListener('blur', () => {
        input.style.borderColor = '#E0E0E0';
      });
      // Login on Enter key
      input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          handleAdminLogin();
        }
      });
    });
    
    // Add hover effect to button
    const loginBtn = document.getElementById('adminLoginBtn');
    loginBtn.addEventListener('mouseenter', () => {
      loginBtn.style.background = '#006491';
      loginBtn.style.transform = 'translateY(-2px)';
      loginBtn.style.boxShadow = '0 4px 12px rgba(0, 123, 167, 0.3)';
    });
    loginBtn.addEventListener('mouseleave', () => {
      loginBtn.style.background = '#007BA7';
      loginBtn.style.transform = 'translateY(0)';
      loginBtn.style.boxShadow = 'none';
    });
    
    // Add spin animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);
    
    // Handle login
    document.getElementById('adminLoginBtn').addEventListener('click', handleAdminLogin);
    
    // Password toggle functionality
    const passwordToggle = document.getElementById('passwordToggle');
    const passwordInput = document.getElementById('adminPasswordInput');
    let isPasswordVisible = false;
    
    passwordToggle.addEventListener('click', () => {
      isPasswordVisible = !isPasswordVisible;
      passwordInput.type = isPasswordVisible ? 'text' : 'password';
      
      // Update icon
      passwordToggle.innerHTML = isPasswordVisible ? 
        `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
          <line x1="1" y1="1" x2="23" y2="23"></line>
        </svg>` :
        `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>`;
    });
  }
  
  loginContainer.style.display = 'flex';
}

// Hide login form
function hideLoginForm() {
  const loginContainer = document.getElementById('adminLogin');
  if (loginContainer) {
    loginContainer.style.display = 'none';
  }
  document.querySelector('.main-content').style.display = 'block';
}

// Handle admin login
async function handleAdminLogin() {
  const email = document.getElementById('adminEmailInput').value.trim();
  const password = document.getElementById('adminPasswordInput').value;
  const loginBtn = document.getElementById('adminLoginBtn');
  const loginBtnText = document.getElementById('loginBtnText');
  const loginSpinner = document.getElementById('loginSpinner');
  const loginError = document.getElementById('loginError');
  
  // Validate credentials
  const VALID_EMAIL = 'ctu-barili@gmail.com';
  const VALID_PASSWORD = 'ctubarili123';
  
  if (!email || !password) {
    loginError.textContent = 'Please enter both email and password';
    loginError.style.display = 'block';
    return;
  }
  
  // Check if credentials match
  if (email !== VALID_EMAIL || password !== VALID_PASSWORD) {
    loginError.textContent = 'Invalid email or password. Access denied.';
    loginError.style.display = 'block';
    return;
  }
  
  // Show loading
  loginBtn.disabled = true;
  loginBtnText.textContent = 'Logging in...';
  loginSpinner.style.display = 'block';
  loginError.style.display = 'none';
  
  try {
    // Check if credentials match the hardcoded admin
    if (email !== VALID_EMAIL || password !== VALID_PASSWORD) {
      loginError.textContent = 'Invalid email or password. Access denied.';
      loginError.style.display = 'block';
      loginBtn.disabled = false;
      loginBtnText.textContent = 'Login';
      loginSpinner.style.display = 'none';
      return;
    }

    console.log('Authenticating with Firebase...');
    
    // Authenticate with Firebase Auth
    // This will trigger the onAuthStateChanged listener
    const userCredential = await auth.signInWithEmailAndPassword(email, password);
    console.log('Firebase authentication successful:', userCredential.user.email);
    
    // The onAuthStateChanged listener will handle the rest
    // (hide login form, show dashboard, load accounts)
    
  } catch (error) {
    console.error('Login error:', error);
    
    let errorMessage = 'Login failed. Please try again.';
    if (error.code === 'auth/user-not-found') {
      errorMessage = 'No account found with this email.';
    } else if (error.code === 'auth/wrong-password') {
      errorMessage = 'Incorrect password.';
    } else if (error.code === 'auth/invalid-email') {
      errorMessage = 'Invalid email address.';
    } else if (error.code === 'auth/too-many-requests') {
      errorMessage = 'Too many failed attempts. Please try again later.';
    }
    
    loginError.textContent = errorMessage;
    loginError.style.display = 'block';
    
    loginBtn.disabled = false;
    loginBtnText.textContent = 'Login';
    loginSpinner.style.display = 'none';
  }
}

// Setup Event Listeners
function setupEventListeners() {
  // Tab switching
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const tab = button.dataset.tab;
      switchTab(tab);
    });
  });

  // Modal controls
  closeModal.addEventListener('click', hideModal);
  cancelBtn.addEventListener('click', hideModal);
  
  // Click outside modal to close
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      hideModal();
    }
  });

  // Logout
  logoutBtn.addEventListener('click', () => {
    showLogoutConfirmation();
  });

  // Search functionality
  searchPending.addEventListener('input', (e) => {
    filterAccounts('pending', e.target.value);
  });

  searchApproved.addEventListener('input', (e) => {
    filterAccounts('approved', e.target.value);
  });

  searchRejected.addEventListener('input', (e) => {
    filterAccounts('rejected', e.target.value);
  });

  searchAllUsers.addEventListener('input', (e) => {
    filterAccounts('all-users', e.target.value);
  });
}

// Switch Tab
function switchTab(tab) {
  currentTab = tab;
  
  // Update tab buttons
  tabButtons.forEach(btn => {
    if (btn.dataset.tab === tab) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
  
  // Update tab content
  tabContents.forEach(content => {
    if (content.id === `${tab}-content`) {
      content.classList.add('active');
    } else {
      content.classList.remove('active');
    }
  });
}

// Load Accounts from Firebase
function loadAccounts() {
  console.log('Setting up Firebase listeners for accounts...');
  
  // Listen to pendingUsers node
  database.ref('pendingUsers').on('value', (snapshot) => {
    console.log('Pending users snapshot received');
    pendingAccounts = [];
    if (snapshot.exists()) {
      console.log('Pending users exist, processing...');
      snapshot.forEach((childSnapshot) => {
        const account = {
          uid: childSnapshot.key,
          ...childSnapshot.val(),
          status: 'pending'
        };
        pendingAccounts.push(account);
      });
    } else {
      console.log('No pending users found');
    }
    console.log('Pending accounts count:', pendingAccounts.length);
    pendingCount.textContent = pendingAccounts.length;
    renderAccounts('pending');
  }, (error) => {
    console.error('Error loading pending users:', error);
  });

  // Listen to regular users (approved)
  database.ref('user').on('value', (snapshot) => {
    console.log('Approved users snapshot received');
    approvedAccounts = [];
    if (snapshot.exists()) {
      console.log('Approved users exist, processing...');
      snapshot.forEach((childSnapshot) => {
        const userData = childSnapshot.val();
        // Only include users with accountStatus = 'approved' or no status (legacy accounts)
        if (!userData.accountStatus || userData.accountStatus === 'approved') {
          const account = {
            uid: childSnapshot.key,
            ...userData,
            status: 'approved'
          };
          approvedAccounts.push(account);
        }
      });
    } else {
      console.log('No approved users found');
    }
    console.log('Approved accounts count:', approvedAccounts.length);
    approvedCount.textContent = approvedAccounts.length;
    renderAccounts('approved');
  }, (error) => {
    console.error('Error loading approved users:', error);
  });

  // Listen to rejectedUsers node
  database.ref('rejectedUsers').on('value', (snapshot) => {
    console.log('Rejected users snapshot received');
    rejectedAccounts = [];
    if (snapshot.exists()) {
      console.log('Rejected users exist, processing...');
      snapshot.forEach((childSnapshot) => {
        const account = {
          uid: childSnapshot.key,
          ...childSnapshot.val(),
          status: 'rejected'
        };
        rejectedAccounts.push(account);
      });
    } else {
      console.log('No rejected users found');
    }
    console.log('Rejected accounts count:', rejectedAccounts.length);
    rejectedCount.textContent = rejectedAccounts.length;
    renderAccounts('rejected');
  }, (error) => {
    console.error('Error loading rejected users:', error);
  });
}

// Load All Users from Database (including pending and rejected)
function loadAllUsers() {
  console.log('Setting up Firebase listeners for all users...');
  
  // Store data from each source
  let approvedUsers = [];
  let pendingUsers = [];
  let rejectedUsers = [];

  // Function to rebuild allUsers array and render
  function updateAllUsers() {
    allUsers = [...approvedUsers, ...pendingUsers, ...rejectedUsers];
    console.log('Updating all users display. Total:', allUsers.length);
    renderAccounts('all-users');
    allUsersCount.textContent = allUsers.length;
  }

  // Listen to approved users with real-time updates
  database.ref('user').on('value', (snapshot) => {
    console.log('All users - approved snapshot received');
    approvedUsers = [];
    if (snapshot.exists()) {
      snapshot.forEach((childSnapshot) => {
        const userData = childSnapshot.val();
        const user = {
          uid: childSnapshot.key,
          email: userData.email || userData.userEmail || 'No email',
          name: userData.name || userData.userName || userData.displayName || 'Unknown User',
          accountStatus: userData.accountStatus || 'approved',
          createdAt: userData.createdAt || userData.timestamp,
          lastLogin: userData.lastLogin,
          userType: userData.userType || 'Faculty Instructor',
          status: 'active'
        };
        approvedUsers.push(user);
      });
    }
    updateAllUsers();
  });

  // Listen to pending users with real-time updates
  database.ref('pendingUsers').on('value', (pendingSnapshot) => {
    pendingUsers = [];
    if (pendingSnapshot.exists()) {
      pendingSnapshot.forEach((childSnapshot) => {
        const userData = childSnapshot.val();
        const user = {
          uid: childSnapshot.key,
          email: userData.userEmail || userData.email || 'No email',
          name: userData.userName || userData.displayName || userData.name || 'Unknown User',
          accountStatus: 'pending',
          createdAt: userData.createdAt || userData.timestamp,
          lastLogin: userData.lastLogin,
          userType: userData.userType || 'Faculty Instructor',
          status: 'pending'
        };
        pendingUsers.push(user);
      });
    }
    updateAllUsers();
  });

  // Listen to rejected users with real-time updates
  database.ref('rejectedUsers').on('value', (rejectedSnapshot) => {
    rejectedUsers = [];
    if (rejectedSnapshot.exists()) {
      rejectedSnapshot.forEach((childSnapshot) => {
        const userData = childSnapshot.val();
        const user = {
          uid: childSnapshot.key,
          email: userData.userEmail || userData.email || 'No email',
          name: userData.userName || userData.displayName || userData.name || 'Unknown User',
          accountStatus: 'rejected',
          createdAt: userData.createdAt || userData.timestamp,
          lastLogin: userData.lastLogin,
          userType: userData.userType || 'Faculty Instructor',
          status: 'rejected'
        };
        rejectedUsers.push(user);
      });
    }
    updateAllUsers();
  });
}

// Render Accounts
function renderAccounts(type) {
  console.log(`Rendering accounts for type: ${type}`);
  let grid, accounts;
  
  switch(type) {
    case 'pending':
      grid = pendingGrid;
      accounts = pendingAccounts;
      break;
    case 'approved':
      grid = approvedGrid;
      accounts = approvedAccounts;
      break;
    case 'rejected':
      grid = rejectedGrid;
      accounts = rejectedAccounts;
      break;
    case 'all-users':
      grid = allUsersGrid;
      accounts = allUsers;
      break;
  }

  if (!grid) {
    console.error(`Grid not found for type: ${type}`);
    return;
  }

  console.log(`Rendering ${accounts.length} accounts for ${type}`);

  if (accounts.length === 0) {
    grid.innerHTML = renderEmptyState(type);
    return;
  }

  grid.innerHTML = accounts.map(account => renderAccountCard(account, type)).join('');
  
  // Add event listeners to buttons
  attachButtonListeners(type);
}

// Render Account Card
function renderAccountCard(account, type) {
  const initial = (account.name || account.userName || account.displayName || account.email || '?')[0].toUpperCase();
  const name = account.name || account.userName || account.displayName || 'Unknown User';
  const email = account.email || account.userEmail || 'No email';
  const created = account.createdAt ? new Date(account.createdAt).toLocaleDateString() : 'Unknown';

  let statusBadge = '';
  let actions = '';
  let detailsHtml = '';

  if (type === 'pending') {
    statusBadge = '<span class="account-status status-pending">⏳ Pending</span>';
    detailsHtml = `
      <div class="detail-row">
        <span class="detail-label">Created:</span>
        <span class="detail-value">${created}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">User ID:</span>
        <span class="detail-value">${account.uid.substring(0, 8)}...</span>
      </div>
    `;
    actions = `
      <div class="account-actions">
        <button class="btn btn-approve" data-uid="${account.uid}" data-action="approve">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          Approve
        </button>
        <button class="btn btn-reject" data-uid="${account.uid}" data-action="reject">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
          Reject
        </button>
      </div>
    `;
  } else if (type === 'approved') {
    statusBadge = '<span class="account-status status-approved">✓ Approved</span>';
    detailsHtml = `
      <div class="detail-row">
        <span class="detail-label">Created:</span>
        <span class="detail-value">${created}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">User ID:</span>
        <span class="detail-value">${account.uid.substring(0, 8)}...</span>
      </div>
    `;
    actions = `
      <div class="account-actions">
        <button class="btn btn-revoke" data-uid="${account.uid}" data-action="revoke">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          Revoke Access
        </button>
      </div>
    `;
  } else if (type === 'rejected') {
    statusBadge = '<span class="account-status status-rejected">✕ Rejected</span>';
    detailsHtml = `
      <div class="detail-row">
        <span class="detail-label">Created:</span>
        <span class="detail-value">${created}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">User ID:</span>
        <span class="detail-value">${account.uid.substring(0, 8)}...</span>
      </div>
    `;
    actions = `
      <div class="account-actions">
        <button class="btn btn-approve" data-uid="${account.uid}" data-action="approve-rejected">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          Approve
        </button>
        <button class="btn btn-delete" data-uid="${account.uid}" data-action="delete">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
          Delete
        </button>
      </div>
    `;
  } else if (type === 'all-users') {
    const userType = account.userType || 'Faculty Instructor';
    const accountStatus = account.accountStatus || 'approved';
    const lastLogin = account.lastLogin ? new Date(account.lastLogin).toLocaleDateString() : 'Never';

    statusBadge = `<span class="account-status status-${accountStatus.toLowerCase()}">${accountStatus}</span>`;
    detailsHtml = `
      <div class="detail-row">
        <span class="detail-label">Type:</span>
        <span class="detail-value">${userType}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Last Login:</span>
        <span class="detail-value">${lastLogin}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Created:</span>
        <span class="detail-value">${created}</span>
      </div>
    `;
    actions = `
      <div class="account-actions">
      </div>
    `;
  }

  return `
    <div class="account-card" data-uid="${account.uid}">
      <div class="account-header">
        <div class="account-avatar">${initial}</div>
        <div class="account-info">
          <div class="account-name">${name}</div>
          <div class="account-email">${email}</div>
          ${statusBadge}
        </div>
      </div>
      <div class="account-details">
        ${detailsHtml}
      </div>
      ${actions}
    </div>
  `;
}

// Render Empty State
function renderEmptyState(type) {
  let message = '';
  let icon = '';

  if (type === 'pending') {
    icon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>';
    message = '<h3>No Pending Requests</h3><p>All account requests have been processed.</p>';
  } else if (type === 'approved') {
    icon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
    message = '<h3>No Approved Teachers</h3><p>No teachers have been approved yet.</p>';
  } else if (type === 'rejected') {
    icon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
    message = '<h3>No Rejected Requests</h3><p>No account requests have been rejected.</p>';
  } else if (type === 'all-users') {
    icon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';
    message = '<h3>No Users Found</h3><p>No authenticated users found in the database.</p>';
  }

  return `
    <div class="empty-state">
      <div class="empty-icon">${icon}</div>
      ${message}
    </div>
  `;
}

// Attach Button Listeners
function attachButtonListeners(type) {
  const gridId = type === 'all-users' ? 'allUsersGrid' : `${type}Grid`;
  const buttons = document.querySelectorAll(`#${gridId} .btn`);
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const uid = button.dataset.uid;
      const action = button.dataset.action;
      const account = [...pendingAccounts, ...approvedAccounts, ...rejectedAccounts, ...allUsers].find(acc => acc.uid === uid);
      
      handleAction(action, account);
    });
  });
}

// Handle Actions
function handleAction(action, account) {
  let title = '';
  let message = '';
  let confirmText = '';
  let confirmAction = null;

  switch(action) {
    case 'approve':
      title = 'Approve Account';
      message = 'Are you sure you want to approve this account?';
      confirmText = 'Approve';
      confirmAction = () => approveAccount(account);
      break;
    case 'reject':
      title = 'Reject Account';
      message = 'Are you sure you want to reject this account request?';
      confirmText = 'Reject';
      confirmAction = () => rejectAccount(account);
      break;
    case 'revoke':
      title = 'Revoke Access';
      message = 'Are you sure you want to revoke access for this teacher? This will move them to rejected users.';
      confirmText = 'Revoke';
      confirmAction = () => revokeAccount(account);
      break;
    case 'approve-rejected':
      title = 'Approve Rejected Account';
      message = 'Are you sure you want to approve this previously rejected account?';
      confirmText = 'Approve';
      confirmAction = () => approveRejectedAccount(account);
      break;
    case 'delete':
      title = 'Delete Account';
      message = 'Are you sure you want to permanently delete this rejected account? This cannot be undone.';
      confirmText = 'Delete';
      confirmAction = () => deleteAccount(account);
      break;
  }

  showModal(title, message, account, confirmAction, confirmText);
}

// Approve Account (from pending)
async function approveAccount(account) {
  try {
    hideModal();
    
    // Move from pendingUsers to user node
    await database.ref('user/' + account.uid).set({
      userUid: account.uid,
      userEmail: account.userEmail,
      userName: account.userName || account.displayName,
      displayName: account.userName || account.displayName,
      userPassword: account.userPassword,
      accountStatus: 'approved',
      approvedAt: Date.now(),
      createdAt: account.createdAt || Date.now()
    });

    // Remove from pendingUsers
    await database.ref('pendingUsers/' + account.uid).remove();

    showToast(`Account approved: ${account.userName || account.userEmail}`, 'success');
  } catch (error) {
    console.error('Error approving account:', error);
    showToast('Error approving account: ' + error.message, 'error');
  }
}

// Reject Account (from pending)
async function rejectAccount(account) {
  try {
    hideModal();
    
    // Move from pendingUsers to rejectedUsers
    await database.ref('rejectedUsers/' + account.uid).set({
      ...account,
      accountStatus: 'rejected',
      rejectedAt: Date.now()
    });

    // Remove from pendingUsers
    await database.ref('pendingUsers/' + account.uid).remove();

    showToast(`Account rejected: ${account.userName || account.userEmail}`, 'success');
  } catch (error) {
    console.error('Error rejecting account:', error);
    showToast('Error rejecting account: ' + error.message, 'error');
  }
}

// Revoke Account (from approved)
async function revokeAccount(account) {
  try {
    hideModal();
    
    // Move from user to rejectedUsers
    await database.ref('rejectedUsers/' + account.uid).set({
      ...account,
      accountStatus: 'revoked',
      revokedAt: Date.now()
    });

    // Remove from user node
    await database.ref('user/' + account.uid).remove();

    showToast(`Access revoked: ${account.userName || account.userEmail}`, 'success');
  } catch (error) {
    console.error('Error revoking account:', error);
    showToast('Error revoking account: ' + error.message, 'error');
  }
}

// Approve Rejected Account
async function approveRejectedAccount(account) {
  try {
    hideModal();
    
    // Move from rejectedUsers to user
    await database.ref('user/' + account.uid).set({
      userUid: account.uid,
      userEmail: account.userEmail,
      userName: account.userName || account.displayName,
      displayName: account.userName || account.displayName,
      userPassword: account.userPassword,
      accountStatus: 'approved',
      approvedAt: Date.now(),
      createdAt: account.createdAt || Date.now()
    });

    // Remove from rejectedUsers
    await database.ref('rejectedUsers/' + account.uid).remove();

    showToast(`Account approved: ${account.userName || account.userEmail}`, 'success');
  } catch (error) {
    console.error('Error approving rejected account:', error);
    showToast('Error approving account: ' + error.message, 'error');
  }
}

// Delete Account (permanently)
async function deleteAccount(account) {
  try {
    hideModal();
    
    // Remove from rejectedUsers
    await database.ref('rejectedUsers/' + account.uid).remove();

    showToast(`Account deleted permanently: ${account.userName || account.userEmail}`, 'success');
  } catch (error) {
    console.error('Error deleting account:', error);
    showToast('Error deleting account: ' + error.message, 'error');
  }
}

// Filter Accounts
function filterAccounts(type, query) {
  const searchTerm = query.toLowerCase().trim();
  let accounts = [];

  switch(type) {
    case 'pending':
      accounts = pendingAccounts;
      break;
    case 'approved':
      accounts = approvedAccounts;
      break;
    case 'rejected':
      accounts = rejectedAccounts;
      break;
  }

  if (searchTerm === '') {
    renderAccounts(type);
    return;
  }

  const filtered = accounts.filter(account => {
    const name = (account.userName || account.displayName || '').toLowerCase();
    const email = (account.userEmail || '').toLowerCase();
    return name.includes(searchTerm) || email.includes(searchTerm);
  });

  const grid = type === 'pending' ? pendingGrid : 
               type === 'approved' ? approvedGrid : 
               rejectedGrid;

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.35-4.35"></path>
          </svg>
        </div>
        <h3>No Results Found</h3>
        <p>No accounts match your search: "${query}"</p>
      </div>
    `;
  } else {
    grid.innerHTML = filtered.map(account => renderAccountCard(account, type)).join('');
    attachButtonListeners(type);
  }
}

// Show Modal
function showModal(title, message, account, onConfirm, confirmText = 'Confirm') {
  modalTitle.textContent = title;
  modalMessage.textContent = message;
  
  // Add account info
  modalInfo.innerHTML = `
    <p><strong>Name:</strong> ${account.userName || account.displayName || 'Unknown'}</p>
    <p><strong>Email:</strong> ${account.userEmail || 'No email'}</p>
  `;

  confirmBtn.textContent = confirmText;
  confirmBtn.onclick = onConfirm;

  modal.classList.add('show');
}

// Hide Modal
function hideModal() {
  modal.classList.remove('show');
}

// Show Toast
function showToast(message, type = 'success') {
  toastMessage.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 4000);
}
