// Default menu items
const defaultMenuItems = [
    { name: "Idli", price: 5, image: "" },
    { name: "Dosa", price: 20, image: "" },
    { name: "Vada", price: 10, image: "" },
    { name: "Poori", price: 25, image: "" }
];

// Cart State
let cart = [];
let menuItems = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    loadMenuItems();
    loadCartFromStorage();
    renderMenu();
    renderCart();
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

// Render menu items
function renderMenu() {
    const menuGrid = document.getElementById('menuGrid');
    menuGrid.innerHTML = '';

    if (menuItems.length === 0) {
        menuGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #95a5a6; padding: 40px;">No menu items available. Please add items from the Menu Management page.</p>';
        return;
    }

    menuItems.forEach((item, index) => {
        const menuItem = document.createElement('div');
        menuItem.className = 'menu-item';
        menuItem.onclick = () => addToCart(index);
        
        // Use Base64 image if available, otherwise use placeholder
        const imageSrc = item.image && item.image.trim() !== '' 
            ? item.image 
            : `https://via.placeholder.com/120x120?text=${encodeURIComponent(item.name)}`;
        
        menuItem.innerHTML = `
            <div class="menu-item-image">
                <img src="${imageSrc}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/120x120?text=${encodeURIComponent(item.name)}'">
            </div>
            <h3>${item.name}</h3>
            <div class="menu-item-price">₹${item.price.toFixed(2)}</div>
        `;
        menuGrid.appendChild(menuItem);
    });
}

// Add item to cart (clicking dish increases quantity)
function addToCart(itemIndex) {
    const item = menuItems[itemIndex];
    if (!item) return;

    const existingItem = cart.find(cartItem => cartItem.index === itemIndex);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            index: itemIndex,
            name: item.name,
            price: item.price,
            quantity: 1
        });
    }

    saveCartToStorage();
    renderCart();
}

// Remove item from cart
function removeFromCart(itemIndex) {
    cart = cart.filter(item => item.index !== itemIndex);
    saveCartToStorage();
    renderCart();
}

// Update item quantity
function updateQuantity(itemIndex, change) {
    const item = cart.find(cartItem => cartItem.index === itemIndex);
    if (!item) return;

    item.quantity += change;
    
    if (item.quantity <= 0) {
        removeFromCart(itemIndex);
    } else {
        saveCartToStorage();
        renderCart();
    }
}

// Render cart table
function renderCart() {
    const cartBody = document.getElementById('cartBody');
    
    if (cart.length === 0) {
        cartBody.innerHTML = '<tr><td colspan="5" class="empty-cart">Your cart is empty</td></tr>';
        updateBillSummary();
        return;
    }

    cartBody.innerHTML = '';
    
    cart.forEach(item => {
        const row = document.createElement('tr');
        const lineTotal = (item.price * item.quantity).toFixed(2);
        
        row.innerHTML = `
            <td><strong>${item.name}</strong></td>
            <td>
                <div class="quantity-control" style="display: flex; align-items: center; gap: 10px; justify-content: center;">
                    <button class="quantity-btn" onclick="updateQuantity(${item.index}, -1)">-</button>
                    <span class="quantity-display" style="min-width: 30px; text-align: center; font-weight: 600;">${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity(${item.index}, 1)">+</button>
                </div>
            </td>
            <td>₹${item.price.toFixed(2)}</td>
            <td><strong>₹${lineTotal}</strong></td>
            <td>
                <button class="btn-remove" onclick="removeFromCart(${item.index})">Remove</button>
            </td>
        `;
        cartBody.appendChild(row);
    });

    updateBillSummary();
}

// Update bill summary
function updateBillSummary() {
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    document.getElementById('total').textContent = `₹${total.toFixed(2)}`;
}

// Clear bill
function clearBill() {
    if (cart.length === 0) return;
    
    if (confirm('Are you sure you want to clear the bill?')) {
        cart = [];
        saveCartToStorage();
        renderCart();
    }
}

// Show receipt modal
function showReceipt() {
    if (cart.length === 0) {
        alert('Your cart is empty. Please add items to generate a receipt.');
        return;
    }

    const receiptBody = document.getElementById('receiptBody');
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Set receipt date
    const now = new Date();
    const dateString = now.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    document.getElementById('receiptDate').textContent = dateString;

    // Render receipt items
    receiptBody.innerHTML = '';
    cart.forEach(item => {
        const receiptItem = document.createElement('div');
        receiptItem.className = 'receipt-item';
        const itemTotal = (item.price * item.quantity).toFixed(2);
        
        receiptItem.innerHTML = `
            <div class="receipt-item-name">
                <div>${item.name}</div>
            </div>
            <div class="receipt-item-details">
                <div>${item.quantity} x ₹${item.price.toFixed(2)}</div>
                <div style="font-weight: 600; color: #2c3e50; margin-top: 5px;">₹${itemTotal}</div>
            </div>
        `;
        receiptBody.appendChild(receiptItem);
    });

    // Update receipt summary
    document.getElementById('receiptTotal').textContent = `₹${total.toFixed(2)}`;

    // Show modal
    document.getElementById('receiptModal').classList.add('active');
}

// Close receipt modal
function closeReceipt() {
    document.getElementById('receiptModal').classList.remove('active');
}

// Print receipt
function printReceipt() {
    window.print();
}

// Save bill to localStorage (silent save - no alerts)
function saveBill() {
    if (cart.length === 0) {
        return; // Silent return if cart is empty
    }

    // Get all bills from localStorage
    let bills = [];
    const storedBills = localStorage.getItem('bills');
    if (storedBills) {
        bills = JSON.parse(storedBills);
    }

    // Create items object in the format { "Idli": 3, "Dosa": 1 }
    const items = {};
    cart.forEach(item => {
        items[item.name] = item.quantity;
    });

    // Calculate total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Generate timestamp in format "YYYY-MM-DD HH:MM:SS"
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const timestamp = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;

    // Create new bill
    const newBill = {
        id: bills.length > 0 ? Math.max(...bills.map(b => b.id)) + 1 : 1,
        items: items,
        total: total,
        timestamp: timestamp
    };

    // Add to bills array
    bills.push(newBill);

    // Save to localStorage
    localStorage.setItem('bills', JSON.stringify(bills));

    // Clear cart after saving
    cart = [];
    saveCartToStorage();
    renderCart();
    // Totals are automatically updated via renderCart() -> updateBillSummary()
}

// Attach event listeners
function attachEventListeners() {
    document.getElementById('clearBill').addEventListener('click', clearBill);
    document.getElementById('saveBill').addEventListener('click', saveBill);
    document.getElementById('printReceipt').addEventListener('click', showReceipt);
    document.getElementById('closeReceipt').addEventListener('click', closeReceipt);
    document.getElementById('printReceiptBtn').addEventListener('click', printReceipt);

    // Close modal when clicking outside
    document.getElementById('receiptModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeReceipt();
        }
    });

    // Reload menu when page becomes visible (in case menu was updated in another tab)
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden) {
            loadMenuItems();
            renderMenu();
        }
    });
}

// Local Storage Functions
function saveCartToStorage() {
    localStorage.setItem('restaurantCart', JSON.stringify(cart));
}

function loadCartFromStorage() {
    const savedCart = localStorage.getItem('restaurantCart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
    }
}
