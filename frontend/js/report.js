// API Base URL - Update this with your Render backend URL
const API_BASE = 'https://your-backend-service.onrender.com/api';

// Image preview functionality
document.getElementById('images').addEventListener('change', function(e) {
    const preview = document.getElementById('imagePreview');
    preview.innerHTML = '';
    
    const files = e.target.files;
    if (files.length > 5) {
        alert('Maximum 5 images allowed');
        this.value = '';
        return;
    }
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.size > 5 * 1024 * 1024) {
            alert('File size must be less than 5MB');
            this.value = '';
            preview.innerHTML = '';
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            const img = document.createElement('img');
            img.src = e.target.result;
            img.className = 'preview-image';
            preview.appendChild(img);
        }
        reader.readAsDataURL(file);
    }
});

// Form submission
document.getElementById('issueForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const submitBtn = this.querySelector('button[type="submit"]');
    const messageDiv = document.getElementById('message');
    
    // Show loading state
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE}/issues/report`, {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            messageDiv.className = 'message success';
            messageDiv.innerHTML = `
                <i class="fas fa-check-circle"></i>
                ${result.message}
                <br><small>Reference ID: ${result.issueId}</small>
            `;
            this.reset();
            document.getElementById('imagePreview').innerHTML = '';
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
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Issue Report';
        submitBtn.disabled = false;
    }
});