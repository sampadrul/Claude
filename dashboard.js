// Dashboard JavaScript for SMS Photo Manager

// State
let phoneNumbers = [];
let allPhotos = [];

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    await loadPhoneNumbers();
    await refreshGallery();
});

// Load phone numbers from API
async function loadPhoneNumbers() {
    try {
        const response = await fetch('/api/phone-numbers');
        phoneNumbers = await response.json();

        displayPhoneNumbers();
        updateRecipientSelect();
        updateFilterSelect();
    } catch (error) {
        console.error('Error loading phone numbers:', error);
        showError('Failed to load phone numbers');
    }
}

// Display phone numbers in the list
function displayPhoneNumbers() {
    const phoneList = document.getElementById('phoneList');

    if (phoneNumbers.length === 0) {
        phoneList.innerHTML = `
            <div class="empty-state">
                <p>No phone numbers added yet.</p>
                <p>Add a phone number above to get started!</p>
            </div>
        `;
        return;
    }

    phoneList.innerHTML = phoneNumbers.map(phone => `
        <div class="phone-item">
            <div class="phone-info">
                <div class="phone-number">${phone.number}</div>
                ${phone.name !== phone.number ? `<div class="phone-name">${phone.name}</div>` : ''}
                <div class="phone-stats">${phone.photoCount || 0} photo(s) received</div>
            </div>
            <button class="btn-danger" onclick="deletePhoneNumber('${phone.id}')">Delete</button>
        </div>
    `).join('');
}

// Update recipient select dropdown
function updateRecipientSelect() {
    const select = document.getElementById('recipientSelect');
    select.innerHTML = '<option value="">Select a phone number...</option>' +
        phoneNumbers.map(phone => `
            <option value="${phone.number}">${phone.name} (${phone.number})</option>
        `).join('');
}

// Update filter select dropdown
function updateFilterSelect() {
    const select = document.getElementById('filterPhone');
    select.innerHTML = '<option value="">All Photos</option>' +
        phoneNumbers.map(phone => `
            <option value="${phone.number}">${phone.name} (${phone.number})</option>
        `).join('');
}

// Add phone number
async function addPhoneNumber() {
    const phoneInput = document.getElementById('phoneInput');
    const nameInput = document.getElementById('nameInput');

    const number = phoneInput.value.trim();
    const name = nameInput.value.trim();

    if (!number) {
        alert('Please enter a phone number');
        return;
    }

    // Basic phone number validation
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(number)) {
        alert('Please enter a valid phone number (e.g., +1234567890)');
        return;
    }

    try {
        const response = await fetch('/api/phone-numbers', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ number, name })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to add phone number');
        }

        // Clear inputs
        phoneInput.value = '';
        nameInput.value = '';

        // Reload phone numbers
        await loadPhoneNumbers();

    } catch (error) {
        console.error('Error adding phone number:', error);
        alert(error.message);
    }
}

// Delete phone number
async function deletePhoneNumber(id) {
    if (!confirm('Are you sure you want to delete this phone number?')) {
        return;
    }

    try {
        const response = await fetch(`/api/phone-numbers/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Failed to delete phone number');
        }

        await loadPhoneNumbers();
    } catch (error) {
        console.error('Error deleting phone number:', error);
        alert('Failed to delete phone number');
    }
}

// Send photo request
async function sendPhotoRequest() {
    const recipientSelect = document.getElementById('recipientSelect');
    const messageText = document.getElementById('messageText');
    const statusDiv = document.getElementById('sendStatus');

    const to = recipientSelect.value;
    const message = messageText.value.trim();

    if (!to) {
        alert('Please select a recipient');
        return;
    }

    if (!message) {
        alert('Please enter a message');
        return;
    }

    statusDiv.className = 'status-message';
    statusDiv.textContent = 'Sending...';
    statusDiv.style.display = 'block';

    try {
        const response = await fetch('/api/send-sms', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ to, message })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to send SMS');
        }

        const result = await response.json();

        statusDiv.className = 'status-message success';
        statusDiv.textContent = `✅ Message sent successfully to ${to}!`;

        // Clear after 5 seconds
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 5000);

    } catch (error) {
        console.error('Error sending SMS:', error);
        statusDiv.className = 'status-message error';
        statusDiv.textContent = `❌ Error: ${error.message}`;
    }
}

// Load and display photos
async function refreshGallery() {
    const filterPhone = document.getElementById('filterPhone').value;
    const galleryDiv = document.getElementById('photoGallery');

    galleryDiv.innerHTML = '<div class="loading">Loading photos</div>';

    try {
        const url = filterPhone
            ? `/api/photos?phoneNumber=${encodeURIComponent(filterPhone)}`
            : '/api/photos';

        const response = await fetch(url);
        const data = await response.json();

        allPhotos = data.photos;

        displayGallery();
        updateStats();

    } catch (error) {
        console.error('Error loading photos:', error);
        galleryDiv.innerHTML = `
            <div class="empty-state">
                <p>Error loading photos</p>
            </div>
        `;
    }
}

// Display photos in gallery
function displayGallery() {
    const galleryDiv = document.getElementById('photoGallery');

    if (allPhotos.length === 0) {
        galleryDiv.innerHTML = `
            <div class="empty-state">
                <p>No photos received yet.</p>
                <p>Send a photo request to get started!</p>
            </div>
        `;
        return;
    }

    galleryDiv.innerHTML = allPhotos.map(photo => {
        const date = new Date(photo.receivedAt);
        const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();

        return `
            <div class="photo-card" onclick="openModal('${photo.url}', '${photo.fromName}', '${formattedDate}')">
                <img src="${photo.url}" alt="${photo.fileName}" loading="lazy">
                <div class="photo-details">
                    <div class="photo-from">📱 ${photo.fromName}</div>
                    <div class="photo-date">📅 ${formattedDate}</div>
                    <div class="photo-filename">📄 ${photo.fileName}</div>
                </div>
            </div>
        `;
    }).join('');
}

// Update gallery statistics
function updateStats() {
    const totalPhotosSpan = document.getElementById('totalPhotos');
    const totalSendersSpan = document.getElementById('totalSenders');

    const uniqueSenders = new Set(allPhotos.map(p => p.fromNumber)).size;

    totalPhotosSpan.textContent = `Total: ${allPhotos.length} photo${allPhotos.length !== 1 ? 's' : ''}`;
    totalSendersSpan.textContent = `From: ${uniqueSenders} sender${uniqueSenders !== 1 ? 's' : ''}`;
}

// Filter gallery by phone number
function filterGallery() {
    refreshGallery();
}

// Open image modal
function openModal(url, name, date) {
    const modal = document.getElementById('imageModal');
    const modalImg = document.getElementById('modalImage');
    const caption = document.getElementById('modalCaption');

    modal.style.display = 'block';
    modalImg.src = url;
    caption.innerHTML = `<strong>${name}</strong><br>${date}`;
}

// Close modal
function closeModal() {
    const modal = document.getElementById('imageModal');
    modal.style.display = 'none';
}

// Helper function to show errors
function showError(message) {
    alert(message);
}

// Allow Enter key to submit forms
document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const activeElement = document.activeElement;

        if (activeElement.id === 'phoneInput' || activeElement.id === 'nameInput') {
            addPhoneNumber();
        }
    }
});
