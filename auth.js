// auth.js - Shared authentication helper for all pages
// Fixed version with proper session management

// ============================================
// SESSION STORAGE KEYS (Tab-specific)
// ============================================
const SESSION_KEY = {
    TOKEN: "session_token",
    USER: "session_user",
    ROLE: "session_role",
    TIMESTAMP: "session_timestamp"
};

// ============================================
// LOCAL STORAGE KEYS (Persistent)
// ============================================
const LOCAL_KEY = {
    TOKEN: "token",
    USER: "loggedInUser",
    ROLE: "userRole",
    REDIRECT: "redirectAfterLogin"
};

// ============================================
// HELPER FUNCTIONS
// ============================================

// Get current session ID (unique per tab/window)
function getSessionId() {
    let sessionId = sessionStorage.getItem("session_id");
    if (!sessionId) {
        sessionId = "tab_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
        sessionStorage.setItem("session_id", sessionId);
    }
    return sessionId;
}

// Get stored token
function getToken() {
    // First check sessionStorage (tab-specific)
    const sessionToken = sessionStorage.getItem(SESSION_KEY.TOKEN);
    if (sessionToken) return sessionToken;
    
    // Fallback to localStorage
    return localStorage.getItem(LOCAL_KEY.TOKEN);
}

// Get logged in user data
function getLoggedInUser() {
    // First check sessionStorage (tab-specific)
    const sessionUser = sessionStorage.getItem(SESSION_KEY.USER);
    if (sessionUser) {
        try {
            return JSON.parse(sessionUser);
        } catch (e) {
            return null;
        }
    }
    
    // Fallback to localStorage
    const userStr = localStorage.getItem(LOCAL_KEY.USER);
    if (!userStr) return null;
    try {
        return JSON.parse(userStr);
    } catch (e) {
        return null;
    }
}

// Get user role
function getUserRole() {
    const sessionRole = sessionStorage.getItem(SESSION_KEY.ROLE);
    if (sessionRole) return sessionRole;
    
    const user = getLoggedInUser();
    return user ? user.role : null;
}

// Check if user is logged in
function isLoggedIn() {
    return getToken() !== null && getLoggedInUser() !== null;
}

// Save login data to both storages
function saveLoginData(token, user) {
    console.log("Saving login data for user:", user.name, "role:", user.role);
    
    // Save to sessionStorage (tab-specific)
    sessionStorage.setItem(SESSION_KEY.TOKEN, token);
    sessionStorage.setItem(SESSION_KEY.USER, JSON.stringify(user));
    sessionStorage.setItem(SESSION_KEY.ROLE, user.role);
    sessionStorage.setItem(SESSION_KEY.TIMESTAMP, Date.now().toString());
    
    // Save to localStorage (persistent for new tabs)
    localStorage.setItem(LOCAL_KEY.TOKEN, token);
    localStorage.setItem(LOCAL_KEY.USER, JSON.stringify(user));
    localStorage.setItem(LOCAL_KEY.ROLE, user.role);
    
    console.log("Login data saved successfully");
}

// Clear session data
function clearSessionData() {
    console.log("Clearing session data");
    
    // Clear sessionStorage (current tab only)
    sessionStorage.removeItem(SESSION_KEY.TOKEN);
    sessionStorage.removeItem(SESSION_KEY.USER);
    sessionStorage.removeItem(SESSION_KEY.ROLE);
    sessionStorage.removeItem(SESSION_KEY.TIMESTAMP);
    sessionStorage.removeItem("session_id");
    
    // Clear localStorage (all tabs)
    localStorage.removeItem(LOCAL_KEY.TOKEN);
    localStorage.removeItem(LOCAL_KEY.USER);
    localStorage.removeItem(LOCAL_KEY.ROLE);
    localStorage.removeItem(LOCAL_KEY.REDIRECT);
}

// Check if session is still valid (FIXED - less strict)
function isSessionValid() {
    const localToken = localStorage.getItem(LOCAL_KEY.TOKEN);
    const sessionToken = sessionStorage.getItem(SESSION_KEY.TOKEN);
    
    // If no token at all, session is invalid
    if (!localToken) {
        console.log("No local token found");
        return false;
    }
    
    // If this tab has no session token but localStorage has one, restore it
    if (!sessionToken && localToken) {
        console.log("Restoring session from localStorage");
        const localUser = localStorage.getItem(LOCAL_KEY.USER);
        if (localUser) {
            const user = JSON.parse(localUser);
            sessionStorage.setItem(SESSION_KEY.TOKEN, localToken);
            sessionStorage.setItem(SESSION_KEY.USER, localUser);
            sessionStorage.setItem(SESSION_KEY.ROLE, user.role);
            sessionStorage.setItem(SESSION_KEY.TIMESTAMP, Date.now().toString());
        }
        return true;
    }
    
    // If tokens match or this is a new tab restoring session, it's valid
    return true;
}

// Handle session conflict (when another tab logs in with different user)
function handleSessionConflict() {
    const localUserStr = localStorage.getItem(LOCAL_KEY.USER);
    const sessionUserStr = sessionStorage.getItem(SESSION_KEY.USER);
    
    if (!localUserStr || !sessionUserStr) return false;
    
    try {
        const localUser = JSON.parse(localUserStr);
        const sessionUser = JSON.parse(sessionUserStr);
        
        if (localUser.id !== sessionUser.id) {
            console.log(`Session conflict detected: ${sessionUser.name} vs ${localUser.name}`);
            return true;
        }
    } catch (e) {
        return false;
    }
    return false;
}

// Sync session with localStorage (FIXED)
function syncSession() {
    const localToken = localStorage.getItem(LOCAL_KEY.TOKEN);
    const sessionToken = sessionStorage.getItem(SESSION_KEY.TOKEN);
    
    // If localStorage has token but session doesn't, restore it
    if (localToken && !sessionToken) {
        console.log("Syncing session from localStorage");
        const localUser = localStorage.getItem(LOCAL_KEY.USER);
        if (localUser) {
            const user = JSON.parse(localUser);
            sessionStorage.setItem(SESSION_KEY.TOKEN, localToken);
            sessionStorage.setItem(SESSION_KEY.USER, localUser);
            sessionStorage.setItem(SESSION_KEY.ROLE, user.role);
            sessionStorage.setItem(SESSION_KEY.TIMESTAMP, Date.now().toString());
        }
        return true;
    }
    
    // If localStorage has no token but session does, clear session
    if (!localToken && sessionToken) {
        console.log("Clearing session - no local token");
        sessionStorage.removeItem(SESSION_KEY.TOKEN);
        sessionStorage.removeItem(SESSION_KEY.USER);
        sessionStorage.removeItem(SESSION_KEY.ROLE);
        sessionStorage.removeItem(SESSION_KEY.TIMESTAMP);
        return false;
    }
    
    return true;
}

// ============================================
// MAIN AUTHENTICATION FUNCTIONS
// ============================================

// Verify token with server
async function verifyToken() {
    const token = getToken();
    if (!token) return false;
    
    try {
        const response = await fetch('/api/verify-token', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        const result = await response.json();
        return result.valid === true;
    } catch (error) {
        console.error("Token verification failed:", error);
        return false;
    }
}

// Redirect to login if not authenticated (FIXED)
function requireAuth() {
    if (!isLoggedIn()) {
        console.log("Not logged in, redirecting to login");
        localStorage.setItem(LOCAL_KEY.REDIRECT, window.location.pathname);
        window.location.href = "login.html";
        return false;
    }
    
    // Sync session from localStorage if needed
    syncSession();
    
    return true;
}

// Redirect based on role (prevent unauthorized access)
function requireRole(allowedRoles) {
    if (!requireAuth()) return false;
    
    const userRole = getUserRole();
    const user = getLoggedInUser();
    
    if (!userRole || !allowedRoles.includes(userRole?.toLowerCase())) {
        alert(`Access denied. You are logged in as ${userRole || 'unknown'}. This page requires ${allowedRoles.join(' or ')} access.`);
        
        // Redirect to appropriate dashboard based on role
        if (userRole?.toLowerCase() === 'admin') {
            window.location.href = "admin_analytic.html";
        } else if (userRole?.toLowerCase() === 'collector') {
            window.location.href = "collector_pickup.html";
        } else if (userRole?.toLowerCase() === 'user') {
            window.location.href = "dashboard.html";
        } else {
            window.location.href = "login.html";
        }
        return false;
    }
    return true;
}

// Logout function
function logout() {
    if (confirm("Are you sure you want to logout?")) {
        clearSessionData();
        window.location.href = "login.html";
    }
}

// Make authenticated API request (automatically adds token)
async function authFetch(url, options = {}) {
    const token = getToken();
    
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(url, {
        ...options,
        headers
    });
    
    // If unauthorized, redirect to login
    if (response.status === 401) {
        clearSessionData();
        window.location.href = "login.html";
        throw new Error("Session expired. Please login again.");
    }
    
    return response;
}

// ================================
// FETCH TOTAL POINTS FROM BOTH SOURCES
// ================================
function fetchTotalPoints() {
    return new Promise((resolve, reject) => {
        try {
            const user = getLoggedInUser();
            if (!user || !user.id) {
                resolve(0);
                return;
            }

            const token = localStorage.getItem('token');
            fetch(`/api/user/total-points/${user.id}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            .then(response => response.json())
            .then(result => {
                if (result.success) {
                    resolve(result.total_points);
                } else {
                    resolve(0);
                }
            })
            .catch(error => {
                console.error("Error fetching total points:", error);
                resolve(0);
            });
        } catch (error) {
            console.error("Error in fetchTotalPoints:", error);
            resolve(0);
        }
    });
}

// ================================
// UPDATE SIDEBAR USER POINTS (TOTAL FROM BOTH SOURCES)
// ================================
function updateSidebarUserPoints() {
    fetchTotalPoints().then(totalPoints => {
        const sidebarPoints = document.getElementById('sidebarUserPoints');
        if (sidebarPoints) {
            sidebarPoints.innerText = totalPoints;
        }
    }).catch(error => {
        console.error("Error updating sidebar points:", error);
    });
}

// ================================
// UPDATE ANY POINTS DISPLAY ON CURRENT PAGE
// ================================
function updatePagePointsDisplay() {
    fetchTotalPoints().then(totalPoints => {
        // Update sidebar points
        const sidebarPoints = document.getElementById('sidebarUserPoints');
        if (sidebarPoints) {
            sidebarPoints.innerText = totalPoints;
        }
        
        // Update any other points displays on the page
        const userPointsText = document.getElementById('userPointsText');
        if (userPointsText) {
            userPointsText.innerText = totalPoints.toLocaleString();
        }
        
        const pointsEarnedElement = document.getElementById('pointsEarned');
        if (pointsEarnedElement) {
            pointsEarnedElement.innerText = totalPoints;
        }
        
        const totalPointsDisplay = document.getElementById('totalPointsDisplay');
        if (totalPointsDisplay) {
            totalPointsDisplay.innerText = totalPoints;
        }
        
        const sidebarUserPoints = document.getElementById('sidebarUserPoints');
        if (sidebarUserPoints) {
            sidebarUserPoints.innerText = totalPoints;
        }
    }).catch(error => {
        console.error("Error updating page points:", error);
    });
}

// ================================
// DISPLAY USER INFO - WITH TOTAL POINTS
// ================================
function displayUserInfo() {
    try {
        const user = getLoggedInUser();
        
        if (!user) {
            console.warn("No user logged in");
            return null;
        }

        // Update sidebar elements
        const userNameElement = document.getElementById('sidebarUserName');
        const userInitialElement = document.getElementById('sidebarUserInitial');
        const userRoleElement = document.getElementById('sidebarUserRole');
        
        if (userNameElement) {
            userNameElement.innerText = user.name || user.full_name || "User";
        }
        
        if (userInitialElement) {
            const name = user.name || user.full_name || "User";
            userInitialElement.innerText = name.charAt(0).toUpperCase();
        }
        
        if (userRoleElement) {
            userRoleElement.innerText = user.role || "Member";
        }
        
        // Fetch and display total points from both sources
        updateSidebarUserPoints();
        
        // Also update any other points displays on the page
        updatePagePointsDisplay();
        
        return user;
        
    } catch (error) {
        console.error("Error displaying user info:", error);
        return null;
    }
}

// Setup multi-tab session monitoring (call this on each protected page)
// Setup multi-tab session monitoring (call this on each protected page)
function setupSessionMonitor() {
    let lastUserId = getLoggedInUser()?.id;
    let lastToken = getToken();
    let currentPage = window.location.pathname.split('/').pop();
    
    // Check if current page is an admin page
    const isAdminPage = currentPage.startsWith('admin_');
    
    // If this is an admin page, use less strict monitoring
    const monitoringMode = isAdminPage ? 'relaxed' : 'strict';
    
    console.log(`Session monitor initialized for ${currentPage} (${monitoringMode} mode)`);
    
    // Check for session changes when tab becomes visible
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            const currentToken = getToken();
            
            // If no token exists and this is a protected page, redirect to login
            if (!currentToken) {
                const page = window.location.pathname.split('/').pop();
                if (page !== 'login.html' && page !== 'register.html') {
                    window.location.href = 'login.html';
                }
                return;
            }
            
            // For admin pages, only check if the SAME user logged out
            if (isAdminPage) {
                // Check if this specific admin's session is still valid
                const user = getLoggedInUser();
                if (user && user.id && lastUserId) {
                    // If the same user ID is still valid, don't reload
                    if (lastUserId === user.id) {
                        return;
                    }
                }
                // Only reload if the user completely changed
                if (lastUserId && user && user.id && lastUserId !== user.id) {
                    console.log("Admin user changed in another tab, reloading...");
                    lastUserId = user.id;
                    location.reload();
                }
            } else {
                // For user/collector pages, allow different users in different tabs
                const currentUserId = getLoggedInUser()?.id;
                if (currentUserId && currentUserId !== lastUserId) {
                    console.log("User changed in another tab, reloading...");
                    lastUserId = currentUserId;
                    location.reload();
                }
            }
        }
    });
    
    // Also check when window gains focus
    window.addEventListener('focus', () => {
        const currentToken = getToken();
        
        if (!currentToken) {
            const page = window.location.pathname.split('/').pop();
            if (page !== 'login.html' && page !== 'register.html') {
                window.location.href = 'login.html';
            }
            return;
        }
        
        // For admin pages, use relaxed checks
        if (isAdminPage) {
            const user = getLoggedInUser();
            if (lastUserId && user && user.id && lastUserId !== user.id) {
                console.log("Admin user changed (focus), reloading...");
                lastUserId = user.id;
                location.reload();
            }
        } else {
            const currentUserId = getLoggedInUser()?.id;
            if (currentUserId && currentUserId !== lastUserId) {
                console.log("User changed (focus), reloading...");
                lastUserId = currentUserId;
                location.reload();
            }
        }
    });
    
    // Update lastUserId periodically - but less frequently for admin
    const checkInterval = isAdminPage ? 10000 : 3000; // 10 seconds for admin, 3 seconds for others
    setInterval(() => {
        const currentToken = getToken();
        
        if (!currentToken) {
            const page = window.location.pathname.split('/').pop();
            if (page !== 'login.html' && page !== 'register.html') {
                window.location.href = 'login.html';
            }
            return;
        }
        
        // For admin pages, only update if user changed
        if (isAdminPage) {
            const user = getLoggedInUser();
            if (user && user.id && lastUserId !== user.id) {
                console.log("Admin user ID changed, reloading page...");
                lastUserId = user.id;
                location.reload();
            }
        } else {
            const currentUserId = getLoggedInUser()?.id;
            if (currentUserId && currentUserId !== lastUserId) {
                console.log("User ID changed, reloading page...");
                lastUserId = currentUserId;
                location.reload();
            }
        }
    }, checkInterval);
}

// ============================================
// MAKE FUNCTIONS GLOBALLY AVAILABLE
// ============================================
window.getToken = getToken;
window.getLoggedInUser = getLoggedInUser;
window.getUserRole = getUserRole;
window.isLoggedIn = isLoggedIn;
window.verifyToken = verifyToken;
window.requireAuth = requireAuth;
window.requireRole = requireRole;
window.logout = logout;
window.authFetch = authFetch;
window.displayUserInfo = displayUserInfo;
window.saveLoginData = saveLoginData;
window.clearSessionData = clearSessionData;
window.setupSessionMonitor = setupSessionMonitor;
window.getSessionId = getSessionId;
window.fetchTotalPoints = fetchTotalPoints;
window.updateSidebarUserPoints = updateSidebarUserPoints;
window.updatePagePointsDisplay = updatePagePointsDisplay;

console.log("auth.js loaded successfully");