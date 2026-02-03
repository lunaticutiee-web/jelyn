// Inventory System - PHP API Version
// =========================================

// ========== API Endpoints ==========
const API = {
    auth: 'api/auth.php',
    tools: 'api/tools.php',
    employees: 'api/employees.php',
    logs: 'api/logs.php',
    bulk: 'api/bulk.php',
};

// ========== Helpers ==========
function nowISO() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function todayYMD() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ========== API Functions ==========
async function apiCall(endpoint, action, data = null, method = 'GET') {
    let url = `${endpoint}?action=${action}`;
    let options = {
        method: method,
        headers: {
            'Content-Type': 'application/json',
        },
    };

    if (data && method === 'POST') {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(url, options);
        const result = await response.json();
        
        if (!result.success && result.error) {
            throw new Error(result.error);
        }
        
        return result;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// ========== Authentication ==========
async function login(idNumber, password) {
    const result = await apiCall(API.auth, 'login', {
        id_number: idNumber,
        password: password,
    }, 'POST');
    return result.user;
}

async function signup(name, idNumber, password) {
    await apiCall(API.auth, 'signup', {
        name: name,
        id_number: idNumber,
        password: password,
    }, 'POST');
}

async function logout() {
    await apiCall(API.auth, 'logout', null, 'POST');
}

async function checkAuth() {
    try {
        const result = await apiCall(API.auth, 'check');
        return result.success ? result.user : null;
    } catch {
        return null;
    }
}

// ========== Tools Functions ==========
async function getTools(mode = 'all', search = '') {
    const result = await apiCall(API.tools, 'list', null, 'GET');
    let tools = result.tools;

    if (mode === 'damage') {
        tools = tools.filter(t => t.status === 'damage');
    } else if (mode === 'calibrate') {
        const today = todayYMD();
        tools = tools.filter(t => t.calibrate_due && t.calibrate_due >= today);
    }

    if (search) {
        const q = search.toLowerCase();
        tools = tools.filter(t =>
            [t.equipment_name, t.model, t.tool_number, t.calibrate_due].filter(Boolean).join(' ').toLowerCase().includes(q)
        );
    }

    return tools;
}

async function addTool(data) {
    const result = await apiCall(API.tools, 'add', data, 'POST');
    return result;
}

async function updateTool(toolId, calibrateDue, status) {
    await apiCall(API.tools, 'update', {
        id: toolId,
        calibrate_due: calibrateDue,
        status: status,
    }, 'POST');
}

async function deleteTool(toolId) {
    await apiCall(API.tools, 'delete', { id: toolId }, 'POST');
}

async function getToolStats() {
    const result = await apiCall(API.tools, 'stats', null, 'GET');
    return result.stats;
}

async function getCalibrateDueTools(limit = 5) {
    const result = await apiCall(API.tools, 'calibrate_due', { limit }, 'GET');
    return result.tools;
}

async function importToolsCSV(file) {
    const formData = new FormData();
    formData.append('csv_file', file);

    const url = `${API.tools}?action=import_csv`;
    const response = await fetch(url, {
        method: 'POST',
        body: formData,
    });

    const result = await response.json();
    if (!result.success) {
        throw new Error(result.error || 'Import failed');
    }
    return result;
}

// ========== Employees Functions ==========
async function getEmployees(search = '') {
    const result = await apiCall(API.employees, 'list', null, 'GET');
    let employees = result.employees;

    if (search) {
        const q = search.toLowerCase();
        employees = employees.filter(e =>
            [e.name, e.id_number].join(' ').toLowerCase().includes(q)
        );
    }

    return employees;
}

async function addEmployee(data) {
    const result = await apiCall(API.employees, 'add', data, 'POST');
    return result;
}

async function deleteEmployee(employeeId) {
    await apiCall(API.employees, 'delete', { id: employeeId }, 'POST');
}

async function importEmployeesCSV(file) {
    const formData = new FormData();
    formData.append('csv_file', file);

    const url = `${API.employees}?action=import_csv`;
    const response = await fetch(url, {
        method: 'POST',
        body: formData,
    });

    const result = await response.json();
    if (!result.success) {
        throw new Error(result.error || 'Import failed');
    }
    return result;
}

// ========== Logs Functions ==========
async function getPairedLogs(search = '') {
    const result = await apiCall(API.logs, 'paired', { search }, 'GET');
    return result.logs;
}

async function getBorrowedTools(employeeId) {
    const result = await apiCall(API.logs, 'borrowed_tools', { employee_id: employeeId }, 'GET');
    return result.tools;
}

async function createBorrowLog(data) {
    await apiCall(API.logs, 'borrow', data, 'POST');
}

async function createReturnLog(data) {
    await apiCall(API.logs, 'return', data, 'POST');
}

async function downloadLogsCSV(search = '') {
    const logs = await getPairedLogs(search);
    downloadCSV(logs.map(l => ({
        id_number: l.employee_id_number,
        tool_name: l.tool_name,
        tool_number: l.tool_number,
        borrow_time: l.borrow_time,
        borrow_status: getConditionLabel(l.borrow_condition),
        borrow_remarks: l.borrow_remarks || '',
        return_time: l.return_time || '',
        return_status: l.return_condition ? getConditionLabel(l.return_condition) : '',
        return_remarks: l.return_remarks || '',
        verified_by: l.verified_by,
    })), 'logs.csv');
}

// ========== Bulk Functions ==========
async function getToolByNumber(toolNumber) {
    const result = await apiCall(API.bulk, 'get_tool_by_number', { tool_number: toolNumber }, 'GET');
    return result.tool;
}

async function getEmployeeByNumber(idNumber) {
    const result = await apiCall(API.bulk, 'get_employee_by_number', { id_number: idNumber }, 'GET');
    return result.employee;
}

// ========== UI State ==========
let currentView = 'dashboard';
let toolListMode = 'all';
let selectedToolIds = new Set();
let currentBarcodeData = null;
let scanMode = 'borrow';
let currentEmployee = null;
let borrowedTools = [];

// ========== Rendering Functions ==========
function renderScanForm() {
    const container = document.getElementById('scan-form-container');
    const verifiedBy = document.getElementById('user-name-display')?.textContent || 'User';

    container.innerHTML = `
    <div class="mode-toggle">
      <button class="btn ${scanMode === 'borrow' ? 'btn-primary' : 'btn-outline'}" onclick="setScanMode('borrow')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg>
        Borrow
      </button>
      <button class="btn ${scanMode === 'return' ? 'btn-success' : 'btn-outline'}" onclick="setScanMode('return')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
        Return
      </button>
    </div>
    ${scanMode === 'borrow' ? renderBorrowForm(verifiedBy) : renderReturnForm(verifiedBy)}
    <div id="scan-message"></div>
  `;
}

function setScanMode(mode) {
    scanMode = mode;
    currentEmployee = null;
    borrowedTools = [];
    renderScanForm();
}

function renderBorrowForm(verifiedBy) {
    return `
    <div class="space-y-3">
      <div class="form-group">
        <label class="label">Tool barcode / Tool number</label>
        <input type="text" class="input" id="scan-tool" placeholder="Scan tool..." onkeydown="if(event.key==='Enter'){document.getElementById('scan-emp').focus();}">
      </div>
      <div class="form-group">
        <label class="label">Employee barcode / ID number</label>
        <input type="text" class="input" id="scan-emp" placeholder="Scan employee...">
      </div>
      <div class="form-group">
        <label class="label">Tool Condition (Required)</label>
        <select class="select" id="borrow-condition">
          <option value="">Select condition...</option>
          <option value="good">Good</option>
          <option value="for_calibration">For Calibration</option>
        </select>
      </div>
      <div class="form-group">
        <label class="label">Borrow Remarks (Optional)</label>
        <input type="text" class="input" id="borrow-remarks" placeholder="Optional remarks for borrow...">
      </div>
      <button class="btn btn-primary w-full" onclick="submitBorrow('${verifiedBy}')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg>
        Submit Borrow
      </button>
    </div>
  `;
}

function renderReturnForm(verifiedBy) {
    let toolOptions = borrowedTools.map(({ tool }) =>
        `<option value="${tool.id}">${tool.equipment_name} (${tool.tool_number})</option>`
    ).join('');

    return `
    <div class="space-y-3">
      <div class="form-group">
        <label class="label">Employee barcode / ID number</label>
        <input type="text" class="input" id="return-emp" placeholder="Scan employee to see borrowed tools..." 
          onkeydown="if(event.key==='Enter'){handleEmployeeScan();}" 
          onblur="handleEmployeeScan()">
      </div>
      ${currentEmployee ? `<p class="text-sm text-muted">Employee: <strong>${currentEmployee.id_number}</strong></p>` : ''}
      ${borrowedTools.length > 0 ? `
        <div class="form-group">
          <label class="label">Select Tool to Return</label>
          <select class="select" id="return-tool">
            <option value="">Select tool...</option>
            ${toolOptions}
          </select>
        </div>
      ` : ''}
      <div class="form-group">
        <label class="label">Return Condition (Required)</label>
        <select class="select" id="return-condition">
          <option value="">Select condition...</option>
          <option value="good">Good</option>
          <option value="calibration_done">Calibration Done</option>
          <option value="damaged">Damaged</option>
        </select>
      </div>
      <div class="form-group">
        <label class="label">Return Remarks (Optional)</label>
        <input type="text" class="input" id="return-remarks" placeholder="Optional remarks for return...">
      </div>
      <button class="btn btn-success w-full" onclick="submitReturn('${verifiedBy}')" ${borrowedTools.length === 0 ? 'disabled' : ''}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
        Submit Return
      </button>
    </div>
  `;
}

async function handleEmployeeScan() {
    const input = document.getElementById('return-emp');
    if (!input) return;
    const idNumber = input.value.trim().toLowerCase();
    if (!idNumber) return;

    try {
        const employee = await getEmployeeByNumber(idNumber);
        currentEmployee = employee;
        borrowedTools = await getBorrowedTools(employee.id);

        if (borrowedTools.length === 0) {
            showScanMessage("error", "This employee has no borrowed tools.");
        }

        renderScanForm();
    } catch (error) {
        showScanMessage("error", "Employee not found.");
    }
}

async function submitBorrow(verifiedBy) {
    const toolBarcode = document.getElementById('scan-tool').value.trim().toLowerCase();
    const employeeBarcode = document.getElementById('scan-emp').value.trim().toLowerCase();
    const condition = document.getElementById('borrow-condition').value;
    const remarks = document.getElementById('borrow-remarks').value;

    if (!toolBarcode || !employeeBarcode) {
        showScanMessage("error", "Scan both Tool and Employee barcodes.");
        return;
    }

    if (!condition) {
        showScanMessage("error", "Select tool condition before borrowing.");
        return;
    }

    try {
        const tool = await getToolByNumber(toolBarcode);
        const employee = await getEmployeeByNumber(employeeBarcode);

        if (tool.calibrate_due && tool.calibrate_due <= todayYMD()) {
            showScanMessage("error", `Blocked: ${tool.equipment_name} is due for calibration (${tool.calibrate_due}).`);
            return;
        }

        await createBorrowLog({
            employee_id: employee.id,
            tool_id: tool.id,
            condition: condition,
            verified_by: verifiedBy,
            borrow_remarks: remarks,
        });

        showScanMessage("success", `Logged: ${employee.id_number} borrowed ${tool.equipment_name}`);
        document.getElementById('scan-tool').value = '';
        document.getElementById('scan-emp').value = '';
        document.getElementById('borrow-condition').value = '';
        document.getElementById('borrow-remarks').value = '';
        renderDashboard();
    } catch (error) {
        showScanMessage("error", error.message);
    }
}

async function submitReturn(verifiedBy) {
    if (!currentEmployee) {
        showScanMessage("error", "Scan employee barcode first.");
        return;
    }

    const toolId = document.getElementById('return-tool').value;
    const condition = document.getElementById('return-condition').value;
    const remarks = document.getElementById('return-remarks').value;

    if (!toolId) {
        showScanMessage("error", "Select a tool to return.");
        return;
    }

    if (!condition) {
        showScanMessage("error", "Select tool condition upon return.");
        return;
    }

    try {
        await createReturnLog({
            employee_id: currentEmployee.id,
            tool_id: toolId,
            condition: condition,
            verified_by: verifiedBy,
            return_remarks: remarks,
        });

        showScanMessage("success", `Logged: ${currentEmployee.id_number} returned the tool`);
        currentEmployee = null;
        borrowedTools = [];
        renderScanForm();
        renderDashboard();
    } catch (error) {
        showScanMessage("error", error.message);
    }
}

function showScanMessage(type, text) {
    const container = document.getElementById('scan-message');
    if (!container) return;
    container.innerHTML = `
    <div class="message message-${type}" style="margin-top: 0.75rem;">
      ${type === 'success' ? '✓' : '⚠'} ${text}
    </div>
  `;
  setTimeout(() => { container.innerHTML = ''; }, 3500);
}

function getConditionLabel(condition) {
    const labels = {
        good: "Good",
        for_calibration: "For Calibration",
        calibration_done: "Calibration Done",
        damaged: "Damaged",
    };
    return labels[condition] || condition || "-";
}

function renderLogsTable(logs, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (logs.length === 0) {
        container.innerHTML = `
      <div class="text-center text-muted" style="padding: 2rem;">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin: 0 auto 0.5rem; opacity: 0.5;"><path d="M16 3l5 5-5 5"/><path d="M21 8H9"/><path d="M8 21l-5-5 5-5"/><path d="M3 16h12"/></svg>
        <p>No logs found</p>
      </div>
    `;
        return;
    }

    const conditionColors = {
        good: "badge-success",
        for_calibration: "badge-warning",
        calibration_done: "badge-primary",
        damaged: "badge-danger",
    };

    let html = `
    <table>
      <thead>
        <tr>
          <th>Employee ID</th>
          <th>Tool Name</th>
          <th>Borrow Time</th>
          <th>Borrow Status</th>
          <th>Borrow Remarks</th>
          <th>Return Time</th>
          <th>Return Status</th>
          <th>Return Remarks</th>
          <th>Verified By</th>
        </tr>
      </thead>
      <tbody>
  `;

    logs.forEach(log => {
        html += `
      <tr>
        <td class="font-mono text-xs">${log.employee_id_number}</td>
        <td>
          <div class="font-bold">${log.tool_name}</div>
          <div class="text-xs text-muted">${log.tool_number}</div>
        </td>
        <td class="text-xs">${log.borrow_time}</td>
        <td><span class="badge ${conditionColors[log.borrow_condition] || ''}">${getConditionLabel(log.borrow_condition)}</span></td>
        <td class="text-xs truncate">${log.borrow_remarks || '-'}</td>
        <td class="text-xs">${log.return_time || '<span class="text-warning font-bold">Pending</span>'}</td>
        <td>${log.return_condition ? `<span class="badge ${conditionColors[log.return_condition] || ''}">${getConditionLabel(log.return_condition)}</span>` : '<span class="text-xs text-muted">-</span>'}</td>
        <td class="text-xs truncate">${log.return_remarks || '-'}</td>
        <td class="text-xs">${log.verified_by || '-'}</td>
      </tr>
    `;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

async function renderCalibrateDueList() {
    const container = document.getElementById('calibrate-due-list');
    if (!container) return;

    try {
        const tools = await getCalibrateDueTools(5);

        if (tools.length === 0) {
            container.innerHTML = '<p class="text-center text-muted" style="padding: 1rem;">No calibration due</p>';
            return;
        }

        let html = tools.map(tool => `
    <div class="flex items-center justify-between" style="padding: 0.5rem 0; border-bottom: 1px solid var(--border);">
      <div>
        <div class="font-bold text-sm">${tool.equipment_name}</div>
        <div class="text-xs text-muted">${tool.tool_number}</div>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-warning text-xs font-bold">${tool.calibrate_due}</span>
        <button class="btn btn-outline btn-sm" onclick="editCalibrateDue('${tool.id}', '${tool.calibrate_due || ''}')">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
      </div>
    </div>
  `).join('');

        container.innerHTML = html;
    } catch (error) {
        console.error('Error rendering calibrate due list:', error);
    }
}

async function renderDashboard() {
    const search = document.getElementById('global-search')?.value || '';

    try {
        // Stats
        const stats = await getToolStats();
        const statTotal = document.getElementById('stat-total');
        const statDamage = document.getElementById('stat-damage');
        const statCalibrate = document.getElementById('stat-calibrate');
        
        if (statTotal) statTotal.textContent = stats.total;
        if (statDamage) statDamage.textContent = stats.damage;
        if (statCalibrate) statCalibrate.textContent = stats.calibrate;

        // Logs
        const pairedLogs = await getPairedLogs(search);
        const filteredLogs = pairedLogs.slice(0, 50);
        renderLogsTable(filteredLogs, 'recent-logs-table');

        // Calibrate due
        renderCalibrateDueList();

        // Scan form
        renderScanForm();
    } catch (error) {
        console.error('Error rendering dashboard:', error);
    }
}

async function renderBorrowers() {
    const search = document.getElementById('borrower-search')?.value || '';
    try {
        const pairedLogs = await getPairedLogs(search);
        renderLogsTable(pairedLogs, 'borrowers-table');
    } catch (error) {
        console.error('Error rendering borrowers:', error);
    }
}

async function renderEmployees() {
    const search = (document.getElementById('employee-search')?.value || '').toLowerCase().trim();
    try {
        let employees = await getEmployees(search);

        const container = document.getElementById('employees-table');
        if (!container) return;
        if (employees.length === 0) {
            container.innerHTML = `
        <div class="text-center text-muted" style="padding: 2rem;">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin: 0 auto 0.5rem; opacity: 0.5;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <p>No employees found</p>
        </div>
      `;
            return;
        }

        let html = `
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>ID Number</th>
              <th>Barcode</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
      `;

        employees.forEach(emp => {
            html += `
        <tr>
          <td class="font-bold">${emp.name}</td>
          <td class="text-muted">${emp.id_number}</td>
          <td>
            <button class="btn btn-outline btn-sm" onclick="showEmployeeBarcode(${emp.id}, '${emp.name}', '${emp.id_number}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 5v14"/><path d="M8 5v14"/><path d="M12 5v14"/><path d="M17 5v14"/><path d="M21 5v14"/></svg>
              Show
            </button>
          </td>
          <td>
            <button class="btn btn-outline btn-sm text-destructive" onclick="confirmDeleteEmployee(${emp.id}, '${emp.name.replace(/'/g, "\\'")}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </td>
        </tr>
      `;
        });

        html += '</tbody></table>';
        container.innerHTML = html;
    } catch (error) {
        console.error('Error rendering employees:', error);
    }
}

async function renderReports() {
    const search = document.getElementById('report-search')?.value || '';
    try {
        const pairedLogs = await getPairedLogs(search);
        renderLogsTable(pairedLogs, 'reports-table');
    } catch (error) {
        console.error('Error rendering reports:', error);
    }
}

// ========== Tool List Modal ==========
async function openToolList(mode) {
    toolListMode = mode;
    selectedToolIds = new Set();
    const searchInput = document.getElementById('tool-list-search');
    if (searchInput) searchInput.value = '';

    const titles = {
        all: 'All Tools',
        damage: 'Damaged Tools',
        calibrate: 'Calibration Due (Today Onwards)',
    };
    const titleEl = document.getElementById('tool-list-title');
    if (titleEl) titleEl.textContent = titles[mode];

    renderToolListModal();
    openModal('tool-list-modal');
}

async function renderToolListModal() {
    const search = (document.getElementById('tool-list-search')?.value || '').toLowerCase().trim();
    try {
        let tools = await getTools(toolListMode, search);

        // Actions
        const actionsEl = document.getElementById('tool-list-actions');
        if (actionsEl) {
            if (selectedToolIds.size > 0) {
                actionsEl.style.display = 'flex';
                actionsEl.classList.add('items-center', 'gap-3');
                const countEl = document.getElementById('selected-count');
                if (countEl) countEl.textContent = `${selectedToolIds.size} selected`;
            } else {
                actionsEl.style.display = 'none';
            }
        }

        const container = document.getElementById('tool-list-table');
        if (!container) return;
        if (tools.length === 0) {
            container.innerHTML = '<p class="text-center text-muted" style="padding: 2rem;">No tools found</p>';
            return;
        }

        let html = `
        <table>
          <thead>
            <tr>
              <th style="width: 2rem;"><input type="checkbox" class="checkbox" onchange="toggleSelectAllTools(this.checked)" ${selectedToolIds.size === tools.length && tools.length > 0 ? 'checked' : ''}></th>
              <th>Tool #</th>
              <th>Name</th>
              <th>Model</th>
              <th>Calibrate Due</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
      `;

        tools.forEach(tool => {
            html += `
        <tr>
          <td><input type="checkbox" class="checkbox" data-tool-id="${tool.id}" ${selectedToolIds.has(String(tool.id)) ? 'checked' : ''} onchange="toggleSelectTool('${tool.id}')"></td>
          <td class="font-mono text-xs">${tool.tool_number}</td>
          <td class="font-bold">${tool.equipment_name}</td>
          <td class="text-muted">${tool.model || '-'}</td>
          <td>
            <span class="${tool.calibrate_due ? 'text-warning' : 'text-muted'} text-xs">${tool.calibrate_due || 'NA'}</span>
            <button class="btn btn-outline btn-sm" style="padding: 0.25rem; margin-left: 0.25rem;" onclick="editCalibrateDue('${tool.id}', '${tool.calibrate_due || ''}'); renderToolListModal();">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
          </td>
          <td>
            <span class="badge ${tool.status === 'damage' ? 'badge-danger' : 'badge-success'}">${tool.status === 'damage' ? 'Damage' : 'Good'}</span>
          </td>
          <td>
            <div class="flex gap-1">
              <button class="btn btn-outline btn-sm" onclick="toggleToolDamage('${tool.id}'); renderToolListModal(); renderDashboard();">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                Toggle
              </button>
              <button class="btn btn-outline btn-sm" onclick="showToolBarcode(${tool.id}, '${tool.equipment_name.replace(/'/g, "\\'")}', '${tool.tool_number}', '${tool.model || ''}')">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
        });

        html += '</tbody></table>';
        container.innerHTML = html;
    } catch (error) {
        console.error('Error rendering tool list modal:', error);
    }
}

function toggleSelectTool(toolId) {
    if (selectedToolIds.has(toolId)) {
        selectedToolIds.delete(toolId);
    } else {
        selectedToolIds.add(toolId);
    }
    renderToolListModal();
}

function toggleSelectAllTools(checked) {
    // Get all visible tools based on current filter
    document.querySelectorAll('#tool-list-table tbody tr').forEach(row => {
        const checkbox = row.querySelector('input[type="checkbox"]');
        if (checkbox && checkbox.dataset.toolId) {
            const toolId = checkbox.dataset.toolId;
            if (checked) {
                selectedToolIds.add(toolId);
            } else {
                selectedToolIds.delete(toolId);
            }
        }
    });
    renderToolListModal();
}

async function printSelectedBarcodes() {
    try {
        const tools = await getTools(toolListMode);
        const selectedTools = tools.filter(t => selectedToolIds.has(String(t.id)));
        
        if (selectedTools.length === 0) return;

        currentBarcodeData = { type: 'batch', tools: selectedTools };
        renderBarcodeModal();
        openModal('barcode-modal');
    } catch (error) {
        console.error('Error printing selected barcodes:', error);
    }
}

// ========== Barcode Functions ==========
function showEmployeeBarcode(empId, empName, empIdNumber) {
    currentBarcodeData = { type: 'employee', data: { name: empName, id_number: empIdNumber } };
    renderBarcodeModal();
    openModal('barcode-modal');
}

function showToolBarcode(toolId, toolName, toolNumber, model) {
    currentBarcodeData = { type: 'tool', data: { name: toolName, tool_number: toolNumber, model: model } };
    renderBarcodeModal();
    openModal('barcode-modal');
}

function renderBarcodeModal() {
    const container = document.getElementById('barcode-container');
    if (!container) return;
    if (!currentBarcodeData) {
        container.innerHTML = '<p class="text-muted">No barcode data</p>';
        return;
    }

    if (currentBarcodeData.type === 'employee') {
        const emp = currentBarcodeData.data;
        container.innerHTML = `
      <div class="barcode-label">${emp.name}</div>
      <svg id="barcode-svg"></svg>
      <div class="barcode-sublabel">Employee ID: ${emp.id_number}</div>
    `;
        setTimeout(() => {
            JsBarcode('#barcode-svg', emp.id_number.toLowerCase(), {
                format: 'CODE128',
                width: 2,
                height: 60,
                displayValue: true,
                fontSize: 14,
                margin: 10,
            });
        }, 10);
    } else if (currentBarcodeData.type === 'tool') {
        const tool = currentBarcodeData.data;
        container.innerHTML = `
      <div class="barcode-label">${tool.name}</div>
      <svg id="barcode-svg"></svg>
      <div class="barcode-sublabel">${tool.model || 'No model'}</div>
    `;
        setTimeout(() => {
            JsBarcode('#barcode-svg', tool.tool_number.toLowerCase(), {
                format: 'CODE128',
                width: 2,
                height: 60,
                displayValue: true,
                fontSize: 14,
                margin: 10,
            });
        }, 10);
    } else if (currentBarcodeData.type === 'batch') {
        let html = '<div style="display: flex; flex-wrap: wrap; gap: 1rem; justify-content: center;">';
        currentBarcodeData.tools.forEach((tool, idx) => {
            html += `
        <div style="text-align: center; padding: 0.5rem; border: 1px solid var(--border); border-radius: var(--radius);">
          <div class="barcode-label" style="font-size: 0.75rem;">${tool.equipment_name}</div>
          <svg id="barcode-svg-${idx}"></svg>
          <div class="barcode-sublabel">${tool.model || ''}</div>
        </div>
      `;
        });
        html += '</div>';
        container.innerHTML = html;
        setTimeout(() => {
            currentBarcodeData.tools.forEach((tool, idx) => {
                JsBarcode(`#barcode-svg-${idx}`, tool.tool_number.toLowerCase(), {
                    format: 'CODE128',
                    width: 1.5,
                    height: 40,
                    displayValue: true,
                    fontSize: 10,
                    margin: 5,
                });
            });
        }, 10);
    }
}

function printBarcode() {
    const container = document.getElementById('barcode-container');
    if (!container) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Print Barcode</title>
      <style>
        body { font-family: 'Inter', sans-serif; text-align: center; padding: 20px; }
        .barcode-label { font-weight: 700; margin-bottom: 5px; }
        .barcode-sublabel { font-size: 12px; color: #666; }
        @media print {
          @page { margin: 10mm; }
        }
      </style>
    </head>
    <body>
      ${container.innerHTML}
      <script>
        window.onload = function() {
          window.print();
          window.close();
        };
      </scr` + `ipt>
    </body>
    </html>
  `);
    printWindow.document.close();
}

// ========== Employee Delete ==========
let pendingDeleteEmployeeId = null;

function confirmDeleteEmployee(empId, empName) {
    pendingDeleteEmployeeId = empId;
    const textEl = document.getElementById('confirm-delete-text');
    if (textEl) {
        textEl.innerHTML = `Are you sure you want to delete <strong>${empName}</strong>? Their borrow history will be preserved in the logs.`;
    }
    openModal('confirm-delete-modal');
}

// ========== Tool Delete ==========
let pendingDeleteToolId = null;

function confirmDeleteTool(toolId, toolName) {
    pendingDeleteToolId = toolId;
    const textEl = document.getElementById('confirm-delete-text');
    if (textEl) {
        textEl.innerHTML = `Are you sure you want to delete <strong>${toolName}</strong>? Its borrow history will be preserved in the logs.`;
    }
    openModal('confirm-delete-modal');
}

// ========== Tool Edit Functions ==========
async function editCalibrateDue(toolId, currentDate) {
    const newDate = prompt('Enter new calibration due date (YYYY-MM-DD):', currentDate);
    if (newDate !== null) {
        try {
            await updateTool(toolId, newDate || null, null);
            renderDashboard();
            renderToolListModal();
        } catch (error) {
            alert(error.message);
        }
    }
}

async function toggleToolDamage(toolId) {
    try {
        const tools = await getTools();
        const tool = tools.find(t => t.id === toolId);
        if (tool) {
            const newStatus = tool.status === 'damage' ? 'good' : 'damage';
            await updateTool(toolId, tool.calibrate_due, newStatus);
        }
    } catch (error) {
        console.error('Error toggling tool damage:', error);
    }
}

// ========== CSV Functions ==========
function downloadReportCSV() {
    const search = document.getElementById('report-search')?.value || '';
    downloadLogsCSV(search);
}

function downloadCSV(data, filename) {
    if (!data.length) return;
    const headers = Object.keys(data[0]);
    const csv = [
        headers.join(','),
        ...data.map(row =>
            headers.map(h => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
        ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

async function importToolsCSV() {
    const fileInput = document.getElementById('csv-file');
    const file = fileInput?.files[0];
    if (!file) {
        alert('Please select a CSV file.');
        return;
    }

    try {
        const result = await importToolsCSV(file);
        alert(`Imported ${result.imported} tools successfully.`);
        closeModal('csv-upload-modal');
        fileInput.value = '';
        renderDashboard();
    } catch (error) {
        alert(error.message);
    }
}

async function importEmployeesCSV() {
    const fileInput = document.getElementById('employee-csv-file');
    const file = fileInput?.files[0];
    if (!file) {
        alert('Please select a CSV file.');
        return;
    }

    try {
        const result = await importEmployeesCSV(file);
        alert(`Imported ${result.imported} employees successfully.`);
        closeModal('employee-csv-modal');
        fileInput.value = '';
        renderEmployees();
    } catch (error) {
        alert(error.message);
    }
}

// ========== Modal Functions ==========
function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'flex';
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'none';
}

// ========== Navigation ==========
function switchView(view) {
    currentView = view;

    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });

    // Update views
    document.querySelectorAll('.view').forEach(v => {
        v.classList.toggle('active', v.id === `view-${view}`);
    });

    // Render appropriate view
    if (view === 'dashboard') renderDashboard();
    else if (view === 'borrowers') renderBorrowers();
    else if (view === 'employees') renderEmployees();
    else if (view === 'reports') renderReports();
}

// ========== App Functions ==========
async function showApp() {
    const authPage = document.getElementById('auth-page');
    const appPage = document.getElementById('app-page');
    
    if (authPage) authPage.style.display = 'none';
    if (appPage) appPage.style.display = 'flex';

    const nameDisplay = document.getElementById('user-name-display');
    const initialDisplay = document.getElementById('user-initial');
    if (nameDisplay) nameDisplay.textContent = document.getElementById('login-name').value || 'User';
    if (initialDisplay) initialDisplay.textContent = (document.getElementById('login-name').value || 'U').charAt(0).toUpperCase();

    renderDashboard();
}

async function init() {
    const session = await checkAuth();

    if (session) {
        document.getElementById('login-name').value = session.name;
        document.getElementById('login-id').value = session.id_number;
        showApp();
    } else {
        const authPage = document.getElementById('auth-page');
        const appPage = document.getElementById('app-page');
        if (authPage) authPage.style.display = 'flex';
        if (appPage) appPage.style.display = 'none';
    }

    // Setup event listeners
    setupEventListeners();
}

function setupEventListeners() {
    // Auth tabs
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const isLogin = tab.dataset.tab === 'login';
            const loginForm = document.getElementById('login-form');
            const signupForm = document.getElementById('signup-form');
            if (loginForm) loginForm.style.display = isLogin ? 'block' : 'none';
            if (signupForm) signupForm.style.display = isLogin ? 'none' : 'block';
        });
    });

    // Login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const name = document.getElementById('login-name')?.value.trim();
            const id = document.getElementById('login-id')?.value.trim();
            const pass = document.getElementById('login-pass')?.value;

            try {
                const user = await login(id, pass);
                showApp();
            } catch (error) {
                alert(error.message || 'Invalid credentials.');
            }
        });
    }

    // Signup form
    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const name = document.getElementById('signup-name')?.value.trim();
            const id = document.getElementById('signup-id')?.value.trim();
            const pass = document.getElementById('signup-pass')?.value;

            try {
                await signup(name, id, pass);
                alert('Account created successfully!');
                // Auto login after signup
                const user = await login(id, pass);
                showApp();
            } catch (error) {
                alert(error.message);
            }
        });
    }

    // Logout
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await logout();
            location.reload();
        });
    }

    // Add Tool form
    const addToolForm = document.getElementById('add-tool-form');
    if (addToolForm) {
        addToolForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('tool-name')?.value;
            const model = document.getElementById('tool-model')?.value;
            const calibrate = document.getElementById('tool-calibrate')?.value;
            const number = document.getElementById('tool-number')?.value;

            try {
                await addTool({
                    equipment_name: name,
                    model: model,
                    calibrate_due: calibrate || null,
                    tool_number: number || null,
                });
                addToolForm.reset();
                closeModal('add-tool-modal');
                renderDashboard();
            } catch (error) {
                alert(error.message);
            }
        });
    }

    // Add Employee form
    const addEmployeeForm = document.getElementById('add-employee-form');
    if (addEmployeeForm) {
        addEmployeeForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('emp-name')?.value;
            const id = document.getElementById('emp-id')?.value;
            const pass = document.getElementById('emp-pass')?.value;

            try {
                await addEmployee({ name, id_number: id, password: pass });
                addEmployeeForm.reset();
                closeModal('add-employee-modal');
                renderEmployees();
            } catch (error) {
                alert(error.message);
            }
        });
    }

    // Confirm delete
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', async () => {
            if (pendingDeleteEmployeeId) {
                await deleteEmployee(pendingDeleteEmployeeId);
                pendingDeleteEmployeeId = null;
                closeModal('confirm-delete-modal');
                renderEmployees();
            }
            if (pendingDeleteToolId) {
                await deleteTool(pendingDeleteToolId);
                pendingDeleteToolId = null;
                closeModal('confirm-delete-modal');
                renderToolListModal();
                renderDashboard();
            }
        });
    }

    // Global search
    const globalSearch = document.getElementById('global-search');
    if (globalSearch) {
        globalSearch.addEventListener('input', () => {
            renderDashboard();
        });
    }

    // Nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Close modals when clicking overlay
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.style.display = 'none';
            }
        });
    });
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', init);