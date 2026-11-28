// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    populateYearDropdown();
    setDefaultDates();
    attachEventListeners();
});

// Track last applied filter for re-render after deletions
let lastFilter = {
    type: 'daily',
    dailyDate: null,
    monthlyDate: null,
    yearlyDate: null
};

// Get all bills from localStorage
function getBills() {
    const storedBills = localStorage.getItem('bills');
    if (storedBills) {
        return JSON.parse(storedBills);
    }
    return [];
}

// Parse timestamp to Date object
function parseTimestamp(timestamp) {
    // Format: "YYYY-MM-DD HH:MM:SS"
    const [datePart, timePart] = timestamp.split(' ');
    const [year, month, day] = datePart.split('-').map(Number);
    const [hour, minute, second] = timePart.split(':').map(Number);
    return new Date(year, month - 1, day, hour, minute, second);
}

// Get date string in YYYY-MM-DD format
function getDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Get bills by specific date
function getBillsByDate(date) {
    const bills = getBills();
    const targetDateString = getDateString(date);
    
    return bills.filter(bill => {
        const billDate = parseTimestamp(bill.timestamp);
        const billDateString = getDateString(billDate);
        return billDateString === targetDateString;
    });
}

// Get bills by month and year
function getBillsByMonth(month, year) {
    const bills = getBills();
    
    return bills.filter(bill => {
        const billDate = parseTimestamp(bill.timestamp);
        return billDate.getMonth() === month && billDate.getFullYear() === year;
    });
}

// Get bills by year
function getBillsByYear(year) {
    const bills = getBills();
    
    return bills.filter(bill => {
        const billDate = parseTimestamp(bill.timestamp);
        return billDate.getFullYear() === year;
    });
}

// Aggregate items from bills
function aggregateItems(bills) {
    const itemsAggregate = {};
    
    bills.forEach(bill => {
        for (const itemName in bill.items) {
            if (itemsAggregate[itemName]) {
                itemsAggregate[itemName] += bill.items[itemName];
            } else {
                itemsAggregate[itemName] = bill.items[itemName];
            }
        }
    });
    
    return itemsAggregate;
}

// Calculate totals from bills
function calculateTotals(bills) {
    let totalItems = 0;
    let totalMoney = 0;
    
    bills.forEach(bill => {
        // Count total items
        for (const itemName in bill.items) {
            totalItems += bill.items[itemName];
        }
        // Sum total money
        totalMoney += bill.total;
    });
    
    return {
        totalItems: totalItems,
        totalMoney: totalMoney,
        billCount: bills.length
    };
}

// Populate year dropdown with available years from bills
function populateYearDropdown() {
    const bills = getBills();
    const years = new Set();
    
    bills.forEach(bill => {
        const billDate = parseTimestamp(bill.timestamp);
        years.add(billDate.getFullYear());
    });
    
    // If no bills, add current year
    if (years.size === 0) {
        years.add(new Date().getFullYear());
    }
    
    // Add a few years around current year
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 2; i <= currentYear + 2; i++) {
        years.add(i);
    }
    
    const yearSelect = document.getElementById('yearlyDate');
    const sortedYears = Array.from(years).sort((a, b) => b - a);
    
    yearSelect.innerHTML = '';
    sortedYears.forEach(year => {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearSelect.appendChild(option);
    });
}

// Set default dates
function setDefaultDates() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    
    document.getElementById('dailyDate').value = `${year}-${month}-${day}`;
    document.getElementById('monthlyDate').value = `${year}-${month}`;
    document.getElementById('yearlyDate').value = year;
}

// Generate report based on selected filter
function generateReport() {
    const filterType = document.querySelector('input[name="filterType"]:checked').value;
    let bills = [];
    let periodLabel = '';
    
    if (filterType === 'daily') {
        const dateInput = document.getElementById('dailyDate').value;
        if (!dateInput) {
            alert('Please select a date');
            return;
        }
        const selectedDate = new Date(dateInput + 'T00:00:00');
        bills = getBillsByDate(selectedDate);
        periodLabel = selectedDate.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        lastFilter = { type: 'daily', dailyDate: dateInput, monthlyDate: null, yearlyDate: null };
    } else if (filterType === 'monthly') {
        const monthInput = document.getElementById('monthlyDate').value;
        if (!monthInput) {
            alert('Please select a month');
            return;
        }
        const [year, month] = monthInput.split('-').map(Number);
        bills = getBillsByMonth(month - 1, year);
        const monthDate = new Date(year, month - 1, 1);
        periodLabel = monthDate.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long'
        });
        lastFilter = { type: 'monthly', dailyDate: null, monthlyDate: monthInput, yearlyDate: null };
    } else if (filterType === 'yearly') {
        const year = parseInt(document.getElementById('yearlyDate').value);
        bills = getBillsByYear(year);
        periodLabel = year.toString();
        lastFilter = { type: 'yearly', dailyDate: null, monthlyDate: null, yearlyDate: year.toString() };
    }
    
    // Render the report
    renderReport(bills, periodLabel, filterType);
}

// Render report with summary, items list, and bill details
function renderReport(bills, periodLabel, filterType) {
    const reportResults = document.getElementById('reportResults');
    reportResults.style.display = 'block';
    
    // Calculate totals
    const totals = calculateTotals(bills);
    
    // Aggregate items
    const itemsAggregate = aggregateItems(bills);
    
    // Update summary card
    document.getElementById('selectedPeriod').textContent = periodLabel;
    document.getElementById('reportTotalItems').textContent = totals.totalItems;
    document.getElementById('reportTotalMoney').textContent = `₹${totals.totalMoney.toFixed(2)}`;
    document.getElementById('reportBillCount').textContent = totals.billCount;
    
    // Update report title
    const titleMap = {
        'daily': 'Daily Report',
        'monthly': 'Monthly Report',
        'yearly': 'Yearly Report'
    };
    document.getElementById('reportTitle').textContent = titleMap[filterType];
    
    // Render items sold list
    renderItemsList(itemsAggregate);
    
    // Render bill details table
    renderBillDetailsTable(bills);
    
    // Scroll to results
    reportResults.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Render items sold list
function renderItemsList(itemsAggregate) {
    const itemsList = document.getElementById('itemsList');
    
    if (Object.keys(itemsAggregate).length === 0) {
        itemsList.innerHTML = '<p style="text-align: center; color: #95a5a6; padding: 20px;">No items sold in this period.</p>';
        return;
    }
    
    itemsList.innerHTML = '';
    const sortedItems = Object.keys(itemsAggregate).sort();
    
    sortedItems.forEach(itemName => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'item-sold-item';
        itemDiv.innerHTML = `
            <span class="item-name">${itemName}</span>
            <span class="item-quantity">— ${itemsAggregate[itemName]} sold</span>
        `;
        itemsList.appendChild(itemDiv);
    });
}

// Render bill details table
function renderBillDetailsTable(bills) {
    const billDetailsBody = document.getElementById('billDetailsBody');
    
    if (bills.length === 0) {
        billDetailsBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: #95a5a6; padding: 40px;">No bills found for this period.</td></tr>';
        return;
    }
    
    // Sort bills by timestamp (newest first)
    const sortedBills = [...bills].sort((a, b) => {
        const dateA = parseTimestamp(a.timestamp);
        const dateB = parseTimestamp(b.timestamp);
        return dateB - dateA;
    });
    
    billDetailsBody.innerHTML = '';
    
    sortedBills.forEach(bill => {
        const row = document.createElement('tr');
        
        // Format time from timestamp
        const billDate = parseTimestamp(bill.timestamp);
        const timeString = billDate.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        
        // Format items summary (e.g., "Idli:2, Dosa:1")
        const itemsSummary = Object.keys(bill.items)
            .map(itemName => `${itemName}:${bill.items[itemName]}`)
            .join(', ');
        
        row.innerHTML = `
            <td>${timeString}</td>
            <td>${itemsSummary}</td>
            <td><strong>₹${bill.total.toFixed(2)}</strong></td>
            <td><button class="delete-bill-btn" data-bill-id="${bill.id}">🗑️</button></td>
        `;
        billDetailsBody.appendChild(row);
    });
}

// Delete bill by id and refresh current view
function deleteBillById(billId) {
    const bills = getBills();
    const updated = bills.filter(b => b.id !== billId);
    localStorage.setItem('bills', JSON.stringify(updated));
    // Re-run current filter to refresh UI
    regenerateCurrentFilter();
}

// Regenerate report based on lastFilter
function regenerateCurrentFilter() {
    if (!lastFilter) {
        generateReport();
        return;
    }

    if (lastFilter.type === 'daily' && lastFilter.dailyDate) {
        document.getElementById('dailyDate').value = lastFilter.dailyDate;
        document.querySelector('input[name="filterType"][value="daily"]').checked = true;
    } else if (lastFilter.type === 'monthly' && lastFilter.monthlyDate) {
        document.getElementById('monthlyDate').value = lastFilter.monthlyDate;
        document.querySelector('input[name="filterType"][value="monthly"]').checked = true;
    } else if (lastFilter.type === 'yearly' && lastFilter.yearlyDate) {
        document.getElementById('yearlyDate').value = lastFilter.yearlyDate;
        document.querySelector('input[name="filterType"][value="yearly"]').checked = true;
    }

    generateReport();
}

// Print report
function printReport() {
    window.print();
}

// Attach event listeners
function attachEventListeners() {
    document.getElementById('generateReport').addEventListener('click', generateReport);
    document.getElementById('printReport').addEventListener('click', printReport);
    
    // Delete bill via event delegation
    document.getElementById('billDetailsBody').addEventListener('click', function(e) {
        const btn = e.target.closest('.delete-bill-btn');
        if (btn && btn.dataset.billId) {
            const billId = parseInt(btn.dataset.billId, 10);
            if (!isNaN(billId)) {
                deleteBillById(billId);
            }
        }
    });
    
    // Show/hide filter inputs based on radio selection
    const filterRadios = document.querySelectorAll('input[name="filterType"]');
    filterRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            // Hide all filter inputs
            document.querySelectorAll('.filter-input').forEach(input => {
                input.style.display = 'none';
            });
            
            // Show relevant input
            if (this.value === 'daily') {
                document.getElementById('dailyDate').style.display = 'block';
            } else if (this.value === 'monthly') {
                document.getElementById('monthlyDate').style.display = 'block';
            } else if (this.value === 'yearly') {
                document.getElementById('yearlyDate').style.display = 'block';
            }
        });
    });
    
    // Initialize display
    document.getElementById('monthlyDate').style.display = 'none';
    document.getElementById('yearlyDate').style.display = 'none';
}
