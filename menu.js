// Default menu items
const defaultMenuItems = [
    { name: "Idli", price: 5, image: "" },
    { name: "Dosa", price: 20, image: "" },
    { name: "Vada", price: 10, image: "" },
    { name: "Poori", price: 25, image: "" }
];

// Menu items state
let menuItems = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    loadMenuItems();
    renderMenu();
    attachEventListeners();
});

// Load menu items from localStorage
function loadMenuItems() {
    const stored = localStorage.getItem('menuItems');
    if (stored) {
        menuItems = JSON.parse(stored);
    } else {
        menuItems = [...defaultMenuItems];
        saveMenuItems();
    }
}

// Save menu items to localStorage
function saveMenuItems() {
    localStorage.setItem('menuItems', JSON.stringify(menuItems));
}

// Convert image file to Base64
function convertImageToBase64(file, callback) {
    if (!file) {
        callback(null);
        return;
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(file.type)) {
        alert('Invalid file type. Please select a JPG, PNG, or JPEG image.');
        callback(null);
        return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        alert('Image size too large. Please select an image smaller than 5MB.');
        callback(null);
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        callback(e.target.result);
    };
    reader.onerror = function() {
        alert('Error reading image file.');
        callback(null);
    };
    reader.readAsDataURL(file);
}

// Show image preview
function showImagePreview(fileInput, previewContainer) {
    const file = fileInput.files[0];
    if (file) {
        convertImageToBase64(file, function(base64) {
            if (base64) {
                previewContainer.innerHTML = `<img src="${base64}" alt="Preview" class="preview-image">`;
            }
        });
    } else {
        previewContainer.innerHTML = '';
    }
}

// Render menu items table
function renderMenu() {
    const menuBody = document.getElementById('menuBody');
    menuBody.innerHTML = '';

    if (menuItems.length === 0) {
        menuBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: #95a5a6; padding: 40px;">No menu items. Add your first dish above.</td></tr>';
        return;
    }

    menuItems.forEach((item, index) => {
        const row = document.createElement('tr');
        const imageSrc = item.image || `https://via.placeholder.com/120x120?text=${encodeURIComponent(item.name)}`;
        
        row.innerHTML = `
            <td class="image-cell">
                <img src="${imageSrc}" alt="${item.name}" class="menu-thumbnail" onerror="this.src='https://via.placeholder.com/120x120?text=${encodeURIComponent(item.name)}'">
            </td>
            <td><strong>${item.name}</strong></td>
            <td class="price-cell">₹${item.price.toFixed(2)}</td>
            <td>
                <button class="btn-edit" onclick="editDish(${index})">Edit</button>
                <button class="btn-delete" onclick="deleteDish(${index})">Delete</button>
            </td>
        `;
        menuBody.appendChild(row);
    });
}

// Add new dish
function addDish(event) {
    event.preventDefault();
    
    const nameInput = document.getElementById('dishName');
    const priceInput = document.getElementById('dishPrice');
    const imageInput = document.getElementById('dishImage');
    
    const name = nameInput.value.trim();
    const price = parseFloat(priceInput.value);

    if (!name || isNaN(price) || price < 0) {
        alert('Please enter valid dish name and price.');
        return;
    }

    const file = imageInput.files[0];
    
    if (file) {
        // Convert image to Base64
        convertImageToBase64(file, function(base64) {
            if (base64) {
                menuItems.push({ name, price, image: base64 });
                saveMenuItems();
                renderMenu();
                resetAddForm();
            }
        });
    } else {
        // No image provided, use placeholder
        menuItems.push({ name, price, image: "" });
        saveMenuItems();
        renderMenu();
        resetAddForm();
    }
}

// Reset add form
function resetAddForm() {
    document.getElementById('dishName').value = '';
    document.getElementById('dishPrice').value = '';
    document.getElementById('dishImage').value = '';
    document.getElementById('addImagePreview').innerHTML = '';
    document.getElementById('dishName').focus();
}

// Edit dish
function editDish(index) {
    const item = menuItems[index];
    if (!item) return;

    document.getElementById('editDishName').value = item.name;
    document.getElementById('editDishPrice').value = item.price;
    document.getElementById('editDishIndex').value = index;
    document.getElementById('editCurrentImageData').value = item.image || '';
    
    // Show current image if exists
    const currentImage = document.getElementById('editCurrentImage');
    const previewContainer = document.getElementById('editImagePreview');
    
    if (item.image) {
        currentImage.src = item.image;
        currentImage.style.display = 'block';
        previewContainer.innerHTML = `<img src="${item.image}" alt="Current image" class="preview-image">`;
    } else {
        currentImage.style.display = 'none';
        previewContainer.innerHTML = '<p style="color: #95a5a6; font-size: 0.9em;">No image (placeholder will be used)</p>';
    }
    
    document.getElementById('editModal').classList.add('active');
}

// Save edited dish
function saveEditedDish(event) {
    event.preventDefault();
    
    const index = parseInt(document.getElementById('editDishIndex').value);
    const name = document.getElementById('editDishName').value.trim();
    const price = parseFloat(document.getElementById('editDishPrice').value);
    const imageInput = document.getElementById('editDishImage');
    const currentImageData = document.getElementById('editCurrentImageData').value;

    if (!name || isNaN(price) || price < 0) {
        alert('Please enter valid dish name and price.');
        return;
    }

    const file = imageInput.files[0];
    
    if (file) {
        // New image uploaded, convert to Base64
        convertImageToBase64(file, function(base64) {
            if (base64) {
                menuItems[index] = { name, price, image: base64 };
                saveMenuItems();
                renderMenu();
                closeEditModal();
            }
        });
    } else {
        // No new image, keep current image
        menuItems[index] = { name, price, image: currentImageData };
        saveMenuItems();
        renderMenu();
        closeEditModal();
    }
}

// Delete dish
function deleteDish(index) {
    if (confirm(`Are you sure you want to delete "${menuItems[index].name}"?`)) {
        menuItems.splice(index, 1);
        saveMenuItems();
        renderMenu();
    }
}

// Close edit modal
function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
    document.getElementById('editDishForm').reset();
    document.getElementById('editImagePreview').innerHTML = '';
    document.getElementById('editCurrentImage').style.display = 'none';
}

// Attach event listeners
function attachEventListeners() {
    document.getElementById('addDishForm').addEventListener('submit', addDish);
    document.getElementById('editDishForm').addEventListener('submit', saveEditedDish);
    document.getElementById('cancelEdit').addEventListener('click', closeEditModal);

    // Image preview for add form
    document.getElementById('dishImage').addEventListener('change', function() {
        showImagePreview(this, document.getElementById('addImagePreview'));
    });

    // Image preview for edit form
    document.getElementById('editDishImage').addEventListener('change', function() {
        showImagePreview(this, document.getElementById('editImagePreview'));
    });

    // Close modal when clicking outside
    document.getElementById('editModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeEditModal();
        }
    });
}
