// API Base URL - Update this with your Render backend URL
const API_BASE = 'https://your-backend-service.onrender.com/api';

// Set minimum date to today
const today = new Date().toISOString().split('T')[0];
document.getElementById('preferredDate').min = today;

// Form submission
document.getElementById('bookingForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const data = Object.fromEntries(formData);
    const submitBtn = this.querySelector('button[type="submit"]');
    const messageDiv = document.getElementById('message');
    
    // Show loading state
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Booking...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE}/bookings/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            messageDiv.className = 'message success';
            messageDiv.innerHTML = `
                <i class="fas fa-check-circle"></i>
                ${result.message}
                <br><small>Booking ID: ${result.bookingId}</small>
            `;
            this.reset();
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        messageDiv.className = 'message error';
        messageDiv.innerHTML = `
            <i class="fas fa-exclamation-circle"></i>
            Error: ${error.message}
        `;
    } finally {
        submitBtn.innerHTML = '<i class="fas fa-calendar-check"></i> Book Service';
        submitBtn.disabled = false;
    }
});