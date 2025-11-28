// API Base URL - Update this with your Render backend URL
const API_BASE = 'https://your-backend-service.onrender.com/api';

let currentUser = null;
let authToken = null;

// DOM Elements
const loginPage = document.getElementById('loginPage');
const dashboard = document.getElementById('dashboard');
const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logoutBtn');

// Check for existing login
document.addEventListener('DOMContentLoaded', function() {
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('user');
    
    if (savedToken && savedUser) {
        authToken = savedToken;
        currentUser = JSON.parse(savedUser);
        showDashboard();
        loadDashboardData();
    }
});

// Login
loginForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const data = {
        username: formData.get('username'),
        password: formData.get('password')
    };
    
    const messageDiv = document.getElementById('loginMessage');
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            authToken = result.token;
            currentUser = result.user;
            
            // Save to localStorage
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('user', JSON.stringify(currentUser));
            
            showDashboard();
            loadDashboardData();
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        messageDiv.className = 'message error';
        messageDiv.innerHTML = `
            <i class="fas fa-exclamation-circle"></i>
            Login failed: ${error.message}
        `;
    }
});

// Logout
logoutBtn.addEventListener('click', function() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    authToken = null;
    currentUser = null;
    showLogin();
});

// Show/Hide Pages
function showDashboard() {
    loginPage.style.display = 'none';
    dashboard.style.display = 'block';
}

function showLogin() {
    loginPage.style.display = 'flex';
    dashboard.style.display = 'none';
}

// Tab Navigation
document.querySelectorAll('.sidebar-link').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        
        // Update active tab
        document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
        this.classList.add('active');
        
        // Show corresponding content
        const tabId = this.getAttribute('data-tab');
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
        document.getElementById(tabId).classList.add('active');
        
        // Load data for the tab
        if (tabId === 'issues-tab') {
            loadIssues();
        } else if (tabId === 'bookings-tab') {
            loadBookings();
        } else if (tabId === 'analytics-tab') {
            loadAnalytics();
        }
    });
});

// Load Dashboard Data
async function loadDashboardData() {
    await loadStats();
    await loadRecentActivity();
}

async function loadStats() {
    try {
        const [issuesRes, bookingsRes] = await Promise.all([
            fetch(`${API_BASE}/issues`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            }),
            fetch(`${API_BASE}/bookings`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            })
        ]);
        
        const issuesData = await issuesRes.json();
        const bookingsData = await bookingsRes.json();
        
        if (issuesData.success && bookingsData.success) {
            const issues = issuesData.issues;
            const bookings = bookingsData.bookings;
            
            // Update stats
            document.getElementById('pendingIssues').textContent = 
                issues.filter(i => i.status === 'pending').length;
            document.getElementById('totalIssues').textContent = issues.length;
            document.getElementById('pendingBookings').textContent = 
                bookings.filter(b => b.status === 'pending').length;
            document.getElementById('completedJobs').textContent = 
                issues.filter(i => i.status === 'completed').length;
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadRecentActivity() {
    try {
        const [issuesRes, bookingsRes] = await Promise.all([
            fetch(`${API_BASE}/issues`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            }),
            fetch(`${API_BASE}/bookings`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            })
        ]);
        
        const issuesData = await issuesRes.json();
        const bookingsData = await bookingsRes.json();
        
        if (issuesData.success && bookingsData.success) {
            const activities = [
                ...issuesData.issues.slice(0, 5).map(issue => ({
                    type: 'issue',
                    title: `New issue reported: ${issue.issueType}`,
                    description: `By ${issue.customerName} - ${issue.address}`,
                    time: new Date(issue.createdAt).toLocaleString(),
                    item: issue
                })),
                ...bookingsData.bookings.slice(0, 5).map(booking => ({
                    type: 'booking',
                    title: `New booking: ${booking.serviceType}`,
                    description: `By ${booking.customerName} for ${booking.preferredDate}`,
                    time: new Date(booking.createdAt).toLocaleString(),
                    item: booking
                }))
            ].sort((a, b) => new Date(b.item.createdAt) - new Date(a.item.createdAt))
             .slice(0, 10);
            
            const activityList = document.getElementById('recentActivity');
            activityList.innerHTML = activities.map(activity => `
                <div class="activity-item">
                    <div class="activity-header">
                        <strong>${activity.title}</strong>
                        <small>${activity.time}</small>
                    </div>
                    <p>${activity.description}</p>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading activities:', error);
    }
}

// Load Issues
async function loadIssues() {
    try {
        const response = await fetch(`${API_BASE}/issues`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayIssues(data.issues);
        }
    } catch (error) {
        console.error('Error loading issues:', error);
    }
}

function displayIssues(issues) {
    const statusFilter = document.getElementById('issueStatusFilter').value;
    const urgencyFilter = document.getElementById('issueUrgencyFilter').value;
    
    let filteredIssues = issues;
    
    if (statusFilter) {
        filteredIssues = filteredIssues.filter(issue => issue.status === statusFilter);
    }
    
    if (urgencyFilter) {
        filteredIssues = filteredIssues.filter(issue => issue.urgency === urgencyFilter);
    }
    
    const issuesList = document.getElementById('issuesList');
    issuesList.innerHTML = filteredIssues.map(issue => `
        <div class="issue-item">
            <div class="issue-header">
                <div class="issue-title">${issue.issueType} - ${issue.customerName}</div>
                <div class="issue-meta">
                    <span class="status-badge status-${issue.status.replace(' ', '-')}">
                        ${issue.status}
                    </span>
                    <span class="urgency-badge urgency-${issue.urgency}">
                        ${issue.urgency}
                    </span>
                </div>
            </div>
            <p><strong>Description:</strong> ${issue.description}</p>
            <p><strong>Address:</strong> ${issue.address}</p>
            <p><strong>Contact:</strong> ${issue.phone} | ${issue.email}</p>
            <p><strong>Reported:</strong> ${new Date(issue.createdAt).toLocaleString()}</p>
            
            ${issue.images && issue.images.length > 0 ? `
                <div class="image-gallery">
                    ${issue.images.map(img => `
                        <img src="${API_BASE.replace('/api', '')}/uploads/${img}" 
                             alt="Issue image" class="gallery-image"
                             onclick="viewImage('${API_BASE.replace('/api', '')}/uploads/${img}')">
                    `).join('')}
                </div>
            ` : ''}
            
            <div class="issue-actions">
                <button class="btn btn-primary btn-small" onclick="viewIssue('${issue._id}')">
                    View Details
                </button>
                <select onchange="updateIssueStatus('${issue._id}', this.value)" class="status-select">
                    <option value="pending" ${issue.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="assigned" ${issue.status === 'assigned' ? 'selected' : ''}>Assigned</option>
                    <option value="in progress" ${issue.status === 'in progress' ? 'selected' : ''}>In Progress</option>
                    <option value="completed" ${issue.status === 'completed' ? 'selected' : ''}>Completed</option>
                </select>
            </div>
        </div>
    `).join('');
}

// Load Bookings
async function loadBookings() {
    try {
        const response = await fetch(`${API_BASE}/bookings`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayBookings(data.bookings);
        }
    } catch (error) {
        console.error('Error loading bookings:', error);
    }
}

function displayBookings(bookings) {
    const statusFilter = document.getElementById('bookingStatusFilter').value;
    
    let filteredBookings = bookings;
    
    if (statusFilter) {
        filteredBookings = filteredBookings.filter(booking => booking.status === statusFilter);
    }
    
    const bookingsList = document.getElementById('bookingsList');
    bookingsList.innerHTML = filteredBookings.map(booking => `
        <div class="booking-item">
            <div class="booking-header">
                <div class="booking-title">${booking.serviceType} - ${booking.customerName}</div>
                <div class="booking-meta">
                    <span class="status-badge status-${booking.status}">
                        ${booking.status}
                    </span>
                </div>
            </div>
            <p><strong>Description:</strong> ${booking.description}</p>
            <p><strong>Address:</strong> ${booking.address}</p>
            <p><strong>Contact:</strong> ${booking.phone} ${booking.email ? '| ' + booking.email : ''}</p>
            <p><strong>Scheduled:</strong> ${new Date(booking.preferredDate).toLocaleDateString()} at ${booking.preferredTime}</p>
            <p><strong>Booked:</strong> ${new Date(booking.createdAt).toLocaleString()}</p>
            
            <div class="booking-actions">
                <button class="btn btn-primary btn-small" onclick="viewBooking('${booking._id}')">
                    View Details
                </button>
                <select onchange="updateBookingStatus('${booking._id}', this.value)" class="status-select">
                    <option value="pending" ${booking.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="confirmed" ${booking.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                    <option value="completed" ${booking.status === 'completed' ? 'selected' : ''}>Completed</option>
                </select>
            </div>
        </div>
    `).join('');
}

// Update issue status
async function updateIssueStatus(issueId, newStatus) {
    try {
        const response = await fetch(`${API_BASE}/issues/${issueId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ status: newStatus })
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadIssues();
            loadDashboardData(); // Refresh stats
        }
    } catch (error) {
        console.error('Error updating issue:', error);
    }
}

// Update booking status
async function updateBookingStatus(bookingId, newStatus) {
    try {
        const response = await fetch(`${API_BASE}/bookings/${bookingId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ status: newStatus })
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadBookings();
            loadDashboardData(); // Refresh stats
        }
    } catch (error) {
        console.error('Error updating booking:', error);
    }
}

// View issue details
async function viewIssue(issueId) {
    try {
        const response = await fetch(`${API_BASE}/issues/${issueId}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const issue = data.issue;
            const modal = document.getElementById('issueModal');
            const content = document.getElementById('issueDetailContent');
            
            content.innerHTML = `
                <div class="issue-detail">
                    <h3>${issue.issueType}</h3>
                    <div class="detail-grid">
                        <div><strong>Customer:</strong> ${issue.customerName}</div>
                        <div><strong>Phone:</strong> ${issue.phone}</div>
                        <div><strong>Email:</strong> ${issue.email}</div>
                        <div><strong>Address:</strong> ${issue.address}</div>
                        <div><strong>Urgency:</strong> <span class="urgency-badge urgency-${issue.urgency}">${issue.urgency}</span></div>
                        <div><strong>Status:</strong> <span class="status-badge status-${issue.status.replace(' ', '-')}">${issue.status}</span></div>
                        <div><strong>Reported:</strong> ${new Date(issue.createdAt).toLocaleString()}</div>
                        ${issue.estimatedCost > 0 ? `<div><strong>Estimated Cost:</strong> $${issue.estimatedCost}</div>` : ''}
                        ${issue.actualCost > 0 ? `<div><strong>Actual Cost:</strong> $${issue.actualCost}</div>` : ''}
                    </div>
                    <div class="detail-section">
                        <h4>Issue Description</h4>
                        <p>${issue.description}</p>
                    </div>
                    ${issue.images && issue.images.length > 0 ? `
                        <div class="detail-section">
                            <h4>Attached Images</h4>
                            <div class="image-gallery">
                                ${issue.images.map(img => `
                                    <img src="${API_BASE.replace('/api', '')}/uploads/${img}" 
                                         alt="Issue image" class="gallery-image"
                                         onclick="viewImage('${API_BASE.replace('/api', '')}/uploads/${img}')">
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
            `;
            
            modal.style.display = 'block';
        }
    } catch (error) {
        console.error('Error loading issue details:', error);
    }
}

// View booking details
async function viewBooking(bookingId) {
    try {
        const response = await fetch(`${API_BASE}/bookings/${bookingId}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const booking = data.booking;
            const modal = document.getElementById('bookingModal');
            const content = document.getElementById('bookingDetailContent');
            
            content.innerHTML = `
                <div class="booking-detail">
                    <h3>${booking.serviceType}</h3>
                    <div class="detail-grid">
                        <div><strong>Customer:</strong> ${booking.customerName}</div>
                        <div><strong>Phone:</strong> ${booking.phone}</div>
                        <div><strong>Email:</strong> ${booking.email || 'N/A'}</div>
                        <div><strong>Address:</strong> ${booking.address}</div>
                        <div><strong>Preferred Date:</strong> ${new Date(booking.preferredDate).toLocaleDateString()}</div>
                        <div><strong>Preferred Time:</strong> ${booking.preferredTime}</div>
                        <div><strong>Status:</strong> <span class="status-badge status-${booking.status}">${booking.status}</span></div>
                        <div><strong>Booked:</strong> ${new Date(booking.createdAt).toLocaleString()}</div>
                        ${booking.quoteAmount > 0 ? `<div><strong>Quote Amount:</strong> $${booking.quoteAmount}</div>` : ''}
                    </div>
                    <div class="detail-section">
                        <h4>Service Description</h4>
                        <p>${booking.description}</p>
                    </div>
                </div>
            `;
            
            modal.style.display = 'block';
        }
    } catch (error) {
        console.error('Error loading booking details:', error);
    }
}

// View image in full size
function viewImage(src) {
    window.open(src, '_blank');
}

// Close modals
document.querySelectorAll('.close').forEach(closeBtn => {
    closeBtn.addEventListener('click', function() {
        this.closest('.modal').style.display = 'none';
    });
});

window.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
    }
});

// Filter event listeners
document.getElementById('issueStatusFilter').addEventListener('change', loadIssues);
document.getElementById('issueUrgencyFilter').addEventListener('change', loadIssues);
document.getElementById('bookingStatusFilter').addEventListener('change', loadBookings);

// Load analytics (basic implementation)
async function loadAnalytics() {
    // This would typically involve more complex charting libraries
    // For now, we'll just show basic information
    const issuesByTypeChart = document.getElementById('issuesByTypeChart');
    const monthlyTrendsChart = document.getElementById('monthlyTrendsChart');
    
    issuesByTypeChart.innerHTML = '<p>Analytics charts would be implemented with a charting library like Chart.js</p>';
    monthlyTrendsChart.innerHTML = '<p>Monthly trends visualization would go here</p>';
}