let currentUser = null;
const STORAGE_KEY = 'ipt_demo_v1';

window.db = {
    accounts: [],
    departments: [],
    employees: [],
    requests: []
};



function navigateTo(hash) {
    window.location.hash = hash;
}

function handleRouting() {
    const hash = window.location.hash || '#/';
    const route = hash.substring(2);
    
    console.log('Routing to:', route);
    
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // Protected routes
    const protectedRoutes = ['profile', 'my-requests', 'employees', 'departments', 'accounts'];
    const adminRoutes = ['employees', 'departments', 'accounts'];
    
    // Authentication check
    if (protectedRoutes.includes(route) && !currentUser) {
        showToast('Please log in to access this page', 'warning');
        navigateTo('#/login');
        return;
    }
    
    // Authorization check
    if (adminRoutes.includes(route) && (!currentUser || currentUser.role !== 'Admin')) {
        showToast('Access denied. Admin privileges required.', 'danger');
        navigateTo('#/');
        return;
    }
    
    // Route mapping
    let pageId;
    switch (route) {
        case '':
        case '/':
            pageId = 'home-page';
            break;
        case 'register':
            pageId = 'register-page';
            break;
        case 'verify-email':
            pageId = 'verify-email-page';
            displayVerifyEmail();
            break;
        case 'login':
            pageId = 'login-page';
            break;
        case 'profile':
            pageId = 'profile-page';
            renderProfile();
            break;
        case 'employees':
            pageId = 'employees-page';
            renderEmployeesTable();
            break;
        case 'departments':
            pageId = 'departments-page';
            renderDepartmentsTable();
            break;
        case 'accounts':
            pageId = 'accounts-page';
            renderAccountsTable();
            break;
        case 'my-requests':
            pageId = 'my-requests-page';
            renderMyRequests();
            break;
        default:
            pageId = 'home-page';
            showToast('Page not found', 'warning');
    }
    
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add('active');
    }
}

// ==========================================
// AUTHENTICATION FUNCTIONS
// ==========================================

function setAuthState(isAuth, user = null) {
    currentUser = user;
    const body = document.body;
    
    if (isAuth && user) {
        body.classList.remove('not-authenticated');
        body.classList.add('authenticated');
        
        if (user.role === 'Admin') {
            body.classList.add('is-admin');
        } else {
            body.classList.remove('is-admin');
        }
        
        const usernameDisplay = document.getElementById('nav-username');
        if (usernameDisplay) {
            const firstName = user.firstName || 'User';
            const lastName = user.lastName || '';
            usernameDisplay.textContent = `${firstName} ${lastName}`.trim();
        }
        
        console.log('Authenticated as:', user.email, 'Role:', user.role);
    } else {
        body.classList.remove('authenticated', 'is-admin');
        body.classList.add('not-authenticated');
        console.log('Not authenticated');
    }
}

function handleRegister(e) {
    e.preventDefault();
    
    const firstName = document.getElementById('reg-fname').value.trim();
    const lastName = document.getElementById('reg-lname').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const password = document.getElementById('reg-password').value;
    
    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'danger');
        return;
    }
    
    const existingAccount = window.db.accounts.find(acc => acc.email === email);
    if (existingAccount) {
        showToast('An account with this email already exists', 'danger');
        return;
    }
    
    const newAccount = {
        id: generateId(),
        firstName,
        lastName,
        email,
        password,
        role: 'User',
        verified: false,
        createdAt: new Date().toISOString()
    };
    
    window.db.accounts.push(newAccount);
    saveToStorage();
    
    localStorage.setItem('unverified_email', email);
    
    showToast('Account created! Please verify your email.', 'success');
    navigateTo('#/verify-email');
}

function displayVerifyEmail() {
    const email = localStorage.getItem('unverified_email');
    const displayEl = document.getElementById('verify-email-display');
    if (displayEl && email) {
        displayEl.textContent = email;
    }
}

function simulateVerification() {
    const email = localStorage.getItem('unverified_email');
    
    if (!email) {
        showToast('No pending verification found', 'warning');
        return;
    }
    
    const account = window.db.accounts.find(acc => acc.email === email);
    
    if (account) {
        account.verified = true;
        saveToStorage();
        localStorage.removeItem('unverified_email');
        
        showToast('Email verified successfully!', 'success');
        
        setTimeout(() => {
            const successMsg = document.getElementById('login-success-msg');
            if (successMsg) {
                successMsg.classList.remove('d-none');
            }
            navigateTo('#/login');
        }, 1000);
    } else {
        showToast('Account not found', 'danger');
    }
}

function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;
    const errorDiv = document.getElementById('login-error');
    
    console.log('Attempting login with:', email);
    console.log('Available accounts:', window.db.accounts);
    
    const account = window.db.accounts.find(acc => 
        acc.email === email && 
        acc.password === password && 
        acc.verified === true
    );
    
    console.log('Found account:', account);
    
    if (account) {
        localStorage.setItem('auth_token', email);
        setAuthState(true, account);
        showToast(`Welcome back, ${account.firstName || 'User'}!`, 'success');
        navigateTo('#/profile');
    } else {
        errorDiv.textContent = 'Invalid email, password, or email not verified.';
        errorDiv.classList.remove('d-none');
    }
}

function handleLogout() {
    localStorage.removeItem('auth_token');
    setAuthState(false);
    showToast('Logged out successfully', 'info');
    navigateTo('#/');
}

function checkExistingAuth() {
    const token = localStorage.getItem('auth_token');
    
    if (token) {
        const account = window.db.accounts.find(acc => acc.email === token);
        
        if (account && account.verified) {
            setAuthState(true, account);
        } else {
            localStorage.removeItem('auth_token');
        }
    }
}

// ==========================================
// DATA PERSISTENCE
// ==========================================

function loadFromStorage() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        
        if (stored) {
            window.db = JSON.parse(stored);
            console.log('Loaded data from storage');
        } else {
            seedInitialData();
            console.log('Seeded initial data');
        }
    } catch (error) {
        console.error('Error loading from storage:', error);
        seedInitialData();
    }
}

function saveToStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(window.db));
        console.log('Saved to storage');
    } catch (error) {
        console.error('Error saving to storage:', error);
        showToast('Failed to save data', 'danger');
    }
}

function seedInitialData() {
    window.db = {
        accounts: [
            {
                id: generateId(),
                firstName: 'Admin',
                lastName: 'User',
                email: 'admin@example.com',
                password: 'Password123!',
                role: 'Admin',
                verified: true,
                createdAt: new Date().toISOString()
            }
        ],
        departments: [
            {
                id: generateId(),
                name: 'Engineering',
                description: 'Software team',
                createdAt: new Date().toISOString()
            },
            {
                id: generateId(),
                name: 'HR',
                description: 'Human Resources',
                createdAt: new Date().toISOString()
            }
        ],
        employees: [],
        requests: []
    };
    
    saveToStorage();
}



function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

function showToast(message, type = 'info') {
    const toastEl = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    
    if (toastEl && toastMessage) {
        toastMessage.textContent = message;
        
        const toastHeader = toastEl.querySelector('.toast-header');
        toastHeader.className = `toast-header bg-${type} text-white`;
        
        const toast = new bootstrap.Toast(toastEl, { delay: 3000 });
        toast.show();
    }
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}



function renderProfile() {
    if (!currentUser) return;
    
    const container = document.getElementById('profile-content');
    
    // Get first and last name, with fallback if undefined
    const firstName = currentUser.firstName || 'User';
    const lastName = currentUser.lastName || '';
    
    container.innerHTML = `
        <h4>${firstName} ${lastName}</h4>
        
        <div class="mb-2">
            <strong>Email:</strong> ${currentUser.email}
        </div>
        
        <div class="mb-3">
            <strong>Role:</strong> 
            <span class="badge bg-${currentUser.role === 'Admin' ? 'danger' : 'primary'}">
                ${currentUser.role}
            </span>
        </div>
        
        <button class="btn btn-primary" onclick="alert('Edit profile feature coming soon!')">
            Edit Profile
        </button>
    `;
}



function renderAccountsTable() {
    const container = document.getElementById('accounts-table-container');
    
    if (window.db.accounts.length === 0) {
        container.innerHTML = '<p class="text-muted">No accounts found.</p>';
        return;
    }
    
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Verified</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    window.db.accounts.forEach(account => {
        html += `
            <tr>
                <td>${account.firstName} ${account.lastName}</td>
                <td>${account.email}</td>
                <td>
                    <span class="badge bg-${account.role === 'Admin' ? 'danger' : 'primary'}">
                        ${account.role}
                    </span>
                </td>
                <td>${account.verified ? '✅' : '❌'}</td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="editAccount('${account.id}')">Edit</button>
                    <button class="btn btn-sm btn-warning" onclick="resetAccountPassword('${account.id}')">Reset Password</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteAccount('${account.id}')"
                            ${account.email === currentUser.email ? 'disabled' : ''}>Delete</button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table></div>';
    container.innerHTML = html;
    
    document.getElementById('add-account-btn').onclick = () => showAccountForm();
}

function showAccountForm(accountId = null) {
    const formContainer = document.getElementById('account-form-container');
    const account = accountId ? window.db.accounts.find(a => a.id === accountId) : null;
    
    const html = `
        <div class="card">
            <div class="card-body">
                <h5 class="card-title">${account ? 'Edit' : 'Add/Edit'} Account</h5>
                <form id="account-form">
                    <input type="hidden" id="account-id" value="${accountId || ''}">
                    
                    <div class="row">
                        <div class="col-md-6 mb-3">
                            <label class="form-label">First Name</label>
                            <input type="text" class="form-control" id="account-fname" 
                                   value="${account ? account.firstName : ''}" required>
                        </div>
                        <div class="col-md-6 mb-3">
                            <label class="form-label">Last Name</label>
                            <input type="text" class="form-control" id="account-lname" 
                                   value="${account ? account.lastName : ''}" required>
                        </div>
                    </div>
                    
                    <div class="mb-3">
                        <label class="form-label">Email</label>
                        <input type="email" class="form-control" id="account-email" 
                               value="${account ? account.email : ''}" required>
                    </div>
                    
                    ${!account ? `
                        <div class="mb-3">
                            <label class="form-label">Password</label>
                            <input type="password" class="form-control" id="account-password" 
                                   minlength="6" required>
                        </div>
                    ` : ''}
                    
                    <div class="mb-3">
                        <label class="form-label">Role</label>
                        <select class="form-select" id="account-role" required>
                            <option value="User" ${account && account.role === 'User' ? 'selected' : ''}>User</option>
                            <option value="Admin" ${account && account.role === 'Admin' ? 'selected' : ''}>Admin</option>
                        </select>
                    </div>
                    
                    <div class="mb-3 form-check">
                        <input type="checkbox" class="form-check-input" id="account-verified" 
                               ${account && account.verified ? 'checked' : ''}>
                        <label class="form-check-label" for="account-verified">Verified</label>
                    </div>
                    
                    <div class="d-flex gap-2">
                        <button type="submit" class="btn btn-primary">Save</button>
                        <button type="button" class="btn btn-secondary" onclick="hideAccountForm()">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    formContainer.innerHTML = html;
    formContainer.classList.remove('d-none');
    
    document.getElementById('account-form').addEventListener('submit', handleAccountSubmit);
}

function hideAccountForm() {
    const formContainer = document.getElementById('account-form-container');
    formContainer.classList.add('d-none');
    formContainer.innerHTML = '';
}

function handleAccountSubmit(e) {
    e.preventDefault();
    
    const accountId = document.getElementById('account-id').value;
    const firstName = document.getElementById('account-fname').value.trim();
    const lastName = document.getElementById('account-lname').value.trim();
    const email = document.getElementById('account-email').value.trim().toLowerCase();
    const role = document.getElementById('account-role').value;
    const verified = document.getElementById('account-verified').checked;
    
    if (accountId) {
        const account = window.db.accounts.find(a => a.id === accountId);
        if (account) {
            if (email !== account.email) {
                const emailExists = window.db.accounts.find(a => a.email === email && a.id !== accountId);
                if (emailExists) {
                    showToast('Email already in use', 'danger');
                    return;
                }
            }
            
            account.firstName = firstName;
            account.lastName = lastName;
            account.email = email;
            account.role = role;
            account.verified = verified;
            
            saveToStorage();
            showToast('Account updated successfully', 'success');
        }
    } else {
        const password = document.getElementById('account-password').value;
        
        const emailExists = window.db.accounts.find(a => a.email === email);
        if (emailExists) {
            showToast('Email already in use', 'danger');
            return;
        }
        
        const newAccount = {
            id: generateId(),
            firstName,
            lastName,
            email,
            password,
            role,
            verified,
            createdAt: new Date().toISOString()
        };
        
        window.db.accounts.push(newAccount);
        saveToStorage();
        showToast('Account created successfully', 'success');
    }
    
    hideAccountForm();
    renderAccountsTable();
}

function editAccount(accountId) {
    showAccountForm(accountId);
}

function resetAccountPassword(accountId) {
    const newPassword = prompt('Enter new password (min 6 characters):');
    
    if (!newPassword) return;
    
    if (newPassword.length < 6) {
        showToast('Password must be at least 6 characters', 'danger');
        return;
    }
    
    const account = window.db.accounts.find(a => a.id === accountId);
    if (account) {
        account.password = newPassword;
        saveToStorage();
        showToast('Password reset successfully', 'success');
    }
}

function deleteAccount(accountId) {
    const account = window.db.accounts.find(a => a.id === accountId);
    if (!account) return;
    
    if (account.email === currentUser.email) {
        showToast('Cannot delete your own account', 'danger');
        return;
    }
    
    if (!confirm(`Delete ${account.firstName} ${account.lastName}?`)) return;
    
    window.db.accounts = window.db.accounts.filter(a => a.id !== accountId);
    window.db.employees = window.db.employees.filter(e => e.userId !== accountId);
    
    saveToStorage();
    showToast('Account deleted successfully', 'success');
    renderAccountsTable();
}



function renderDepartmentsTable() {
    const container = document.getElementById('departments-table-container');
    
    if (window.db.departments.length === 0) {
        container.innerHTML = '<p class="text-muted">No departments found.</p>';
        return;
    }
    
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Description</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    window.db.departments.forEach(dept => {
        html += `
            <tr>
                <td>${dept.name}</td>
                <td>${dept.description}</td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="editDepartment('${dept.id}')">Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteDepartment('${dept.id}')">Delete</button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table></div>';
    container.innerHTML = html;
    
    document.getElementById('add-department-btn').onclick = addDepartment;
}

function addDepartment() {
    const name = prompt('Department name:');
    if (!name) return;
    
    const description = prompt('Description:');
    if (!description) return;
    
    const newDept = {
        id: generateId(),
        name: name.trim(),
        description: description.trim(),
        createdAt: new Date().toISOString()
    };
    
    window.db.departments.push(newDept);
    saveToStorage();
    showToast('Department added', 'success');
    renderDepartmentsTable();
}

function editDepartment(deptId) {
    const dept = window.db.departments.find(d => d.id === deptId);
    if (!dept) return;
    
    const name = prompt('Department name:', dept.name);
    if (!name) return;
    
    const description = prompt('Description:', dept.description);
    if (!description) return;
    
    dept.name = name.trim();
    dept.description = description.trim();
    
    saveToStorage();
    showToast('Department updated', 'success');
    renderDepartmentsTable();
}

function deleteDepartment(deptId) {
    const dept = window.db.departments.find(d => d.id === deptId);
    if (!dept) return;
    
    if (!confirm(`Delete ${dept.name}?`)) return;
    
    const employeesInDept = window.db.employees.filter(e => e.departmentId === deptId);
    if (employeesInDept.length > 0) {
        showToast(`Cannot delete. ${employeesInDept.length} employee(s) assigned.`, 'danger');
        return;
    }
    
    window.db.departments = window.db.departments.filter(d => d.id !== deptId);
    saveToStorage();
    showToast('Department deleted', 'success');
    renderDepartmentsTable();
}



function renderEmployeesTable() {
    const container = document.getElementById('employees-table-container');
    
    if (window.db.employees.length === 0) {
        container.innerHTML = '<p class="text-muted">No employees.</p>';
        document.getElementById('add-employee-btn').onclick = () => showEmployeeForm();
        return;
    }
    
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Position</th>
                        <th>Dept</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    window.db.employees.forEach(emp => {
        const user = window.db.accounts.find(a => a.id === emp.userId);
        const dept = window.db.departments.find(d => d.id === emp.departmentId);
        
        html += `
            <tr>
                <td>${emp.employeeId}</td>
                <td>${user ? `${user.firstName} ${user.lastName}` : emp.userEmail}</td>
                <td>${emp.position}</td>
                <td>${dept ? dept.name : 'N/A'}</td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="editEmployee('${emp.id}')">Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteEmployee('${emp.id}')">Delete</button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table></div>';
    container.innerHTML = html;
    
    document.getElementById('add-employee-btn').onclick = () => showEmployeeForm();
}

function showEmployeeForm(employeeId = null) {
    const formContainer = document.getElementById('employee-form-container');
    const employee = employeeId ? window.db.employees.find(e => e.id === employeeId) : null;
    
    let deptOptions = '';
    window.db.departments.forEach(dept => {
        const selected = employee && employee.departmentId === dept.id ? 'selected' : '';
        deptOptions += `<option value="${dept.id}" ${selected}>${dept.name}</option>`;
    });
    
    const html = `
        <div class="card">
            <div class="card-body">
                <h5 class="card-title">${employee ? 'Edit' : 'Add/Edit'} Employee</h5>
                <form id="employee-form">
                    <input type="hidden" id="employee-id" value="${employeeId || ''}">
                    
                    <div class="mb-3">
                        <label class="form-label">Employee ID</label>
                        <input type="text" class="form-control" id="employee-empid" 
                               value="${employee ? employee.employeeId : ''}" required>
                    </div>
                    
                    <div class="mb-3">
                        <label class="form-label">User Email</label>
                        <input type="email" class="form-control" id="employee-email" 
                               value="${employee ? employee.userEmail : ''}" required>
                        <div class="form-text">Must match existing account</div>
                    </div>
                    
                    <div class="mb-3">
                        <label class="form-label">Position</label>
                        <input type="text" class="form-control" id="employee-position" 
                               value="${employee ? employee.position : ''}" required>
                    </div>
                    
                    <div class="mb-3">
                        <label class="form-label">Department</label>
                        <select class="form-select" id="employee-dept" required>
                            <option value="">Select...</option>
                            ${deptOptions}
                        </select>
                    </div>
                    
                    <div class="mb-3">
                        <label class="form-label">Hire Date</label>
                        <input type="date" class="form-control" id="employee-hiredate" 
                               value="${employee ? employee.hireDate : ''}" required>
                    </div>
                    
                    <div class="d-flex gap-2">
                        <button type="submit" class="btn btn-primary">Save</button>
                        <button type="button" class="btn btn-secondary" onclick="hideEmployeeForm()">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    formContainer.innerHTML = html;
    formContainer.classList.remove('d-none');
    
    document.getElementById('employee-form').addEventListener('submit', handleEmployeeSubmit);
}

function hideEmployeeForm() {
    const formContainer = document.getElementById('employee-form-container');
    formContainer.classList.add('d-none');
    formContainer.innerHTML = '';
}

function handleEmployeeSubmit(e) {
    e.preventDefault();
    
    const employeeId = document.getElementById('employee-id').value;
    const empId = document.getElementById('employee-empid').value.trim();
    const email = document.getElementById('employee-email').value.trim().toLowerCase();
    const position = document.getElementById('employee-position').value.trim();
    const deptId = document.getElementById('employee-dept').value;
    const hireDate = document.getElementById('employee-hiredate').value;
    
    const userAccount = window.db.accounts.find(a => a.email === email);
    if (!userAccount) {
        showToast('Email does not match any account', 'danger');
        return;
    }
    
    if (employeeId) {
        const employee = window.db.employees.find(e => e.id === employeeId);
        if (employee) {
            employee.employeeId = empId;
            employee.userId = userAccount.id;
            employee.userEmail = email;
            employee.position = position;
            employee.departmentId = deptId;
            employee.hireDate = hireDate;
            
            saveToStorage();
            showToast('Employee updated', 'success');
        }
    } else {
        const newEmployee = {
            id: generateId(),
            employeeId: empId,
            userId: userAccount.id,
            userEmail: email,
            position,
            departmentId: deptId,
            hireDate,
            createdAt: new Date().toISOString()
        };
        
        window.db.employees.push(newEmployee);
        saveToStorage();
        showToast('Employee added', 'success');
    }
    
    hideEmployeeForm();
    renderEmployeesTable();
}

function editEmployee(employeeId) {
    showEmployeeForm(employeeId);
}

function deleteEmployee(employeeId) {
    if (!confirm('Delete this employee?')) return;
    
    window.db.employees = window.db.employees.filter(e => e.id !== employeeId);
    saveToStorage();
    showToast('Employee deleted', 'success');
    renderEmployeesTable();
}



function renderMyRequests() {
    if (!currentUser) return;
    
    const container = document.getElementById('requests-container');
    const userRequests = window.db.requests.filter(r => r.employeeEmail === currentUser.email);
    
    if (userRequests.length === 0) {
        container.innerHTML = `
            <p class="text-muted">You have no requests yet.</p>
            <button class="btn btn-primary" onclick="showNewRequestModal()">Create One</button>
        `;
        document.getElementById('new-request-btn').onclick = showNewRequestModal;
        return;
    }
    
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Items</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    userRequests.forEach(req => {
        const statusClass = 
            req.status === 'Pending' ? 'badge-pending' :
            req.status === 'Approved' ? 'badge-approved' : 'badge-rejected';
        
        const itemsList = req.items.map(item => `${item.name} (${item.quantity})`).join(', ');
        
        html += `
            <tr>
                <td>${formatDate(req.createdAt)}</td>
                <td>${req.type}</td>
                <td>${itemsList}</td>
                <td><span class="badge ${statusClass}">${req.status}</span></td>
            </tr>
        `;
    });
    
    html += '</tbody></table></div>';
    container.innerHTML = html;
    
    document.getElementById('new-request-btn').onclick = showNewRequestModal;
}

function showNewRequestModal() {
    const modal = new bootstrap.Modal(document.getElementById('newRequestModal'));
    document.getElementById('new-request-form').reset();
    
    const itemsContainer = document.getElementById('request-items-container');
    itemsContainer.innerHTML = `
        <div class="request-item-row mb-2">
            <div class="row g-2">
                <div class="col-7">
                    <input type="text" class="form-control item-name" placeholder="Item name" required>
                </div>
                <div class="col-3">
                    <input type="number" class="form-control item-qty" placeholder="Qty" min="1" value="1" required>
                </div>
                <div class="col-2">
                    <button type="button" class="btn btn-outline-danger w-100 remove-item-btn" style="display: none;">×</button>
                </div>
            </div>
        </div>
    `;
    
    modal.show();
}

function updateRemoveButtons() {
    const rows = document.querySelectorAll('.request-item-row');
    rows.forEach((row, index) => {
        const removeBtn = row.querySelector('.remove-item-btn');
        if (rows.length > 1) {
            removeBtn.style.display = 'block';
        } else {
            removeBtn.style.display = 'none';
        }
    });
}

function handleRequestSubmit() {
    const type = document.getElementById('request-type').value;
    
    if (!type) {
        showToast('Please select a type', 'warning');
        return;
    }
    
    const rows = document.querySelectorAll('.request-item-row');
    const items = [];
    
    for (let row of rows) {
        const name = row.querySelector('.item-name').value.trim();
        const qty = parseInt(row.querySelector('.item-qty').value);
        
        if (!name) {
            showToast('Fill in all item names', 'warning');
            return;
        }
        
        items.push({ name, quantity: qty });
    }
    
    if (items.length === 0) {
        showToast('Add at least one item', 'warning');
        return;
    }
    
    const newRequest = {
        id: generateId(),
        type,
        items,
        status: 'Pending',
        employeeEmail: currentUser.email,
        createdAt: new Date().toISOString()
    };
    
    window.db.requests.push(newRequest);
    saveToStorage();
    showToast('Request submitted', 'success');
    
    const modal = bootstrap.Modal.getInstance(document.getElementById('newRequestModal'));
    modal.hide();
    
    renderMyRequests();
}



document.addEventListener('DOMContentLoaded', function() {
    console.log('App initialized');
    
    loadFromStorage();
    checkExistingAuth();
    
    if (!window.location.hash) {
        window.location.hash = '#/';
    }
    
    handleRouting();
    window.addEventListener('hashchange', handleRouting);
    
    // Forms
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    const verifyBtn = document.getElementById('simulate-verify-btn');
    if (verifyBtn) {
        verifyBtn.addEventListener('click', simulateVerification);
    }
    
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            handleLogout();
        });
    }
    
    // Request modal
    const addItemBtn = document.getElementById('add-item-btn');
    if (addItemBtn) {
        addItemBtn.addEventListener('click', function() {
            const container = document.getElementById('request-items-container');
            
            const newRow = document.createElement('div');
            newRow.className = 'request-item-row mb-2';
            newRow.innerHTML = `
                <div class="row g-2">
                    <div class="col-7">
                        <input type="text" class="form-control item-name" placeholder="Item name" required>
                    </div>
                    <div class="col-3">
                        <input type="number" class="form-control item-qty" placeholder="Qty" min="1" value="1" required>
                    </div>
                    <div class="col-2">
                        <button type="button" class="btn btn-outline-danger w-100 remove-item-btn">×</button>
                    </div>
                </div>
            `;
            
            container.appendChild(newRow);
            updateRemoveButtons();
            
            newRow.querySelector('.remove-item-btn').addEventListener('click', function() {
                newRow.remove();
                updateRemoveButtons();
            });
        });
    }
    
    const submitBtn = document.getElementById('submit-request-btn');
    if (submitBtn) {
        submitBtn.addEventListener('click', handleRequestSubmit);
    }
    
    console.log('Ready');
});