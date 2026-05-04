const API_BASE_URL = "http://localhost:3000";

const navButtons = document.querySelectorAll(".nav-btn");
const sections = document.querySelectorAll(".section");
const appLayout = document.querySelector(".app-layout");
const menuToggleBtn = document.getElementById("menuToggleBtn");
const mobileMenuBackdrop = document.getElementById("mobileMenuBackdrop");
const employeeForm = document.getElementById("employeeForm");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const formTitle = document.getElementById("formTitle");
const submitBtn = document.getElementById("submitBtn");
const recordsTableBody = document.getElementById("recordsTableBody");
const pastRecordsTableBody = document.getElementById("pastRecordsTableBody");

const employeeIdField = document.getElementById("employeeId");
const nameField = document.getElementById("name");
const emailField = document.getElementById("email");
const departmentField = document.getElementById("department");
const salaryField = document.getElementById("salary");
const joiningDateField = document.getElementById("joining_date");

const totalEmployeesElement = document.getElementById("totalEmployees");
const totalDepartmentsElement = document.getElementById("totalDepartments");
const averageSalaryElement = document.getElementById("averageSalary");
const departmentChartCanvas = document.getElementById("departmentChart");
const joiningTrendChartCanvas = document.getElementById("joiningTrendChart");
const topSalaryChartCanvas = document.getElementById("topSalaryChart");
const departmentChartEmpty = document.getElementById("departmentChartEmpty");
const joiningTrendChartEmpty = document.getElementById("joiningTrendChartEmpty");
const topSalaryChartEmpty = document.getElementById("topSalaryChartEmpty");
const toastContainer = document.getElementById("toastContainer");
const departmentFilterField = document.getElementById("departmentFilter");
const searchFilterField = document.getElementById("searchFilter");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const loaderOverlay = document.getElementById("loaderOverlay");
const successModal = document.getElementById("successModal");
const successMessage = document.getElementById("successMessage");
const closeSuccessModalBtn = document.getElementById("closeSuccessModalBtn");

const ALLOWED_DEPARTMENTS = ["HR", "IT", "Finance", "Admin", "Sales", "Operations"];
let recordsCache = [];
let departmentBarHitboxes = [];
let pastRecordsCache = [];

function updateMenuToggleVisual(isOpen) {
  if (!menuToggleBtn) return;
  menuToggleBtn.textContent = isOpen ? "✕" : "☰";
  menuToggleBtn.setAttribute("aria-expanded", String(isOpen));
  menuToggleBtn.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
}

function closeMobileMenu() {
  if (!appLayout || !menuToggleBtn || !mobileMenuBackdrop) return;
  appLayout.classList.remove("menu-open");
  if (window.innerWidth > 900) {
    appLayout.classList.add("desktop-menu-hidden");
  }
  mobileMenuBackdrop.classList.add("hidden");
  updateMenuToggleVisual(false);
}

function openMobileMenu() {
  if (!appLayout || !menuToggleBtn || !mobileMenuBackdrop) return;
  appLayout.classList.add("menu-open");
  appLayout.classList.remove("desktop-menu-hidden");
  mobileMenuBackdrop.classList.remove("hidden");
  updateMenuToggleVisual(true);
}

function toggleMobileMenu() {
  if (!appLayout) return;
  const isMobileView = window.innerWidth <= 900;
  if (isMobileView) {
    const isOpen = appLayout.classList.contains("menu-open");
    if (isOpen) {
      closeMobileMenu();
    } else {
      openMobileMenu();
    }
  } else {
    const isDesktopHidden = appLayout.classList.contains("desktop-menu-hidden");
    if (isDesktopHidden) {
      openMobileMenu();
    } else {
      closeMobileMenu();
    }
  }
}

function normalizeDepartment(value) {
  const trimmed = value.trim();
  const lower = trimmed.toLowerCase();
  const matchedDepartment = ALLOWED_DEPARTMENTS.find((department) => department.toLowerCase() === lower);
  return matchedDepartment || trimmed;
}

function switchSection(sectionId) {
  sections.forEach((section) => section.classList.remove("active"));
  navButtons.forEach((button) => button.classList.remove("active"));

  const activeSection = document.getElementById(sectionId);
  const activeButton = [...navButtons].find((button) => button.dataset.section === sectionId);

  if (activeSection) activeSection.classList.add("active");
  if (activeButton) activeButton.classList.add("active");

  if (sectionId === "past-employees") {
    fetchPastRecords();
  }

  if (window.innerWidth <= 900) {
    closeMobileMenu();
  }
}

function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.className = `toast${isError ? " error" : ""}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2800);
}

function setLoadingState(isLoading) {
  if (!loaderOverlay) return;
  loaderOverlay.classList.toggle("hidden", !isLoading);
}

function showSuccessPopup(message) {
  if (!successModal || !successMessage) return;
  successMessage.textContent = message;
  successModal.classList.remove("hidden");
}

function hideSuccessPopup() {
  if (!successModal) return;
  successModal.classList.add("hidden");
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  if (themeToggleBtn) {
    themeToggleBtn.textContent = isDark ? "Light Mode" : "Dark Mode";
  }
  updateDashboardCharts(recordsCache);
}

function loadSavedTheme() {
  const savedTheme = localStorage.getItem("office-theme") || "light";
  applyTheme(savedTheme);
}

function toggleTheme() {
  const isDarkActive = document.body.classList.contains("dark-mode");
  const newTheme = isDarkActive ? "light" : "dark";
  localStorage.setItem("office-theme", newTheme);
  applyTheme(newTheme);
}

function validateForm() {
  const name = nameField.value.trim();
  const email = emailField.value.trim();
  const department = normalizeDepartment(departmentField.value);
  const salary = salaryField.value;
  const joiningDate = joiningDateField.value;

  departmentField.value = department;

  if (!name || !email || !department || !salary || !joiningDate) {
    showToast("Please fill all required fields.", true);
    return false;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    showToast("Please enter a valid email address.", true);
    return false;
  }

  const departmentRegex = /^[A-Za-z ]+$/;
  if (!departmentRegex.test(department)) {
    showToast("Department should contain only letters and spaces.", true);
    return false;
  }

  if (!ALLOWED_DEPARTMENTS.includes(department)) {
    showToast(`Department must be one of: ${ALLOWED_DEPARTMENTS.join(", ")}.`, true);
    return false;
  }

  if (Number(salary) < 0) {
    showToast("Salary must be zero or greater.", true);
    return false;
  }

  return true;
}

function resetForm() {
  employeeForm.reset();
  employeeIdField.value = "";
  formTitle.textContent = "Add Employee";
  submitBtn.textContent = "Add Employee";
  cancelEditBtn.style.display = "none";
}

function updateDashboardStats(records) {
  totalEmployeesElement.textContent = records.length;

  const uniqueDepartments = new Set(records.map((record) => record.department));
  totalDepartmentsElement.textContent = uniqueDepartments.size;

  const totalSalary = records.reduce((sum, record) => sum + Number(record.salary), 0);
  const avgSalary = records.length ? totalSalary / records.length : 0;
  averageSalaryElement.textContent = avgSalary.toLocaleString(undefined, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  });
}

function setChartEmptyState(emptyElement, canvasElement, show) {
  if (!emptyElement || !canvasElement) return;
  emptyElement.classList.toggle("hidden", !show);
  canvasElement.classList.toggle("hidden", show);
}

function getChartColors() {
  const isDark = document.body.classList.contains("dark-mode");
  return {
    axis: isDark ? "#ffb3bb" : "#8f4a52",
    grid: isDark ? "#6e2d35" : "#f3d3d8",
    bar: isDark ? "#ff6f7d" : "#dc3545",
    line: isDark ? "#ff9aa5" : "#e84b5b",
    point: isDark ? "#ffc0c7" : "#cf2f3f",
    text: isDark ? "#ffe4e8" : "#6e2a32"
  };
}

function drawDepartmentChart(records) {
  if (!departmentChartCanvas) return;
  const ctx = departmentChartCanvas.getContext("2d");
  const counts = {};
  departmentBarHitboxes = [];

  records.forEach((record) => {
    counts[record.department] = (counts[record.department] || 0) + 1;
  });

  const labels = Object.keys(counts);
  if (!labels.length) {
    ctx.clearRect(0, 0, departmentChartCanvas.width, departmentChartCanvas.height);
    setChartEmptyState(departmentChartEmpty, departmentChartCanvas, true);
    return;
  }

  setChartEmptyState(departmentChartEmpty, departmentChartCanvas, false);
  const colors = getChartColors();
  const values = labels.map((label) => counts[label]);
  const maxValue = Math.max(...values, 1);
  const canvasWidth = departmentChartCanvas.width;
  const canvasHeight = departmentChartCanvas.height;
  const padding = { top: 24, right: 24, bottom: 50, left: 44 };
  const plotWidth = canvasWidth - padding.left - padding.right;
  const plotHeight = canvasHeight - padding.top - padding.bottom;
  const barWidth = Math.max(20, plotWidth / labels.length - 16);
  const gap = (plotWidth - barWidth * labels.length) / Math.max(labels.length - 1, 1);

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.strokeStyle = colors.grid;
  ctx.lineWidth = 1;

  for (let i = 0; i <= 4; i += 1) {
    const y = padding.top + (plotHeight / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(canvasWidth - padding.right, y);
    ctx.stroke();
  }

  ctx.fillStyle = colors.bar;
  labels.forEach((label, index) => {
    const x = padding.left + index * (barWidth + gap);
    const barHeight = (values[index] / maxValue) * plotHeight;
    const y = padding.top + (plotHeight - barHeight);
    ctx.fillRect(x, y, barWidth, barHeight);
    departmentBarHitboxes.push({ label, x, y, width: barWidth, height: barHeight });

    ctx.fillStyle = colors.text;
    ctx.font = "12px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText(String(values[index]), x + barWidth / 2, y - 8);
    ctx.fillText(label, x + barWidth / 2, canvasHeight - 20);
    ctx.fillStyle = colors.bar;
  });
}

function handleDepartmentChartClick(event) {
  if (!departmentChartCanvas || !departmentFilterField) return;

  const rect = departmentChartCanvas.getBoundingClientRect();
  const scaleX = departmentChartCanvas.width / rect.width;
  const scaleY = departmentChartCanvas.height / rect.height;
  const clickX = (event.clientX - rect.left) * scaleX;
  const clickY = (event.clientY - rect.top) * scaleY;

  const hit = departmentBarHitboxes.find(
    (bar) =>
      clickX >= bar.x &&
      clickX <= bar.x + bar.width &&
      clickY >= bar.y &&
      clickY <= bar.y + bar.height
  );

  if (!hit) return;

  departmentFilterField.value = hit.label;
  applyFilters();
  switchSection("records");
  showToast(`Filtered records by ${hit.label} department.`);
}

function drawJoiningTrendChart(records) {
  if (!joiningTrendChartCanvas) return;
  const ctx = joiningTrendChartCanvas.getContext("2d");
  const monthlyCounts = {};

  records.forEach((record) => {
    const date = new Date(record.joining_date);
    if (Number.isNaN(date.getTime())) return;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    monthlyCounts[key] = (monthlyCounts[key] || 0) + 1;
  });

  const labels = Object.keys(monthlyCounts).sort();
  if (!labels.length) {
    ctx.clearRect(0, 0, joiningTrendChartCanvas.width, joiningTrendChartCanvas.height);
    setChartEmptyState(joiningTrendChartEmpty, joiningTrendChartCanvas, true);
    return;
  }

  setChartEmptyState(joiningTrendChartEmpty, joiningTrendChartCanvas, false);
  const colors = getChartColors();
  const values = labels.map((label) => monthlyCounts[label]);
  const maxValue = Math.max(...values, 1);
  const canvasWidth = joiningTrendChartCanvas.width;
  const canvasHeight = joiningTrendChartCanvas.height;
  const padding = { top: 24, right: 24, bottom: 50, left: 44 };
  const plotWidth = canvasWidth - padding.left - padding.right;
  const plotHeight = canvasHeight - padding.top - padding.bottom;
  const stepX = labels.length > 1 ? plotWidth / (labels.length - 1) : 0;

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.strokeStyle = colors.grid;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i += 1) {
    const y = padding.top + (plotHeight / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(canvasWidth - padding.right, y);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 3;
  values.forEach((value, index) => {
    const x = padding.left + stepX * index;
    const y = padding.top + plotHeight - (value / maxValue) * plotHeight;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  values.forEach((value, index) => {
    const x = padding.left + stepX * index;
    const y = padding.top + plotHeight - (value / maxValue) * plotHeight;
    ctx.fillStyle = colors.point;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = colors.text;
    ctx.font = "12px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText(String(value), x, y - 10);
    ctx.fillText(labels[index].slice(2), x, canvasHeight - 20);
  });
}

function drawTopSalaryChart(records) {
  if (!topSalaryChartCanvas) return;
  const ctx = topSalaryChartCanvas.getContext("2d");
  const topSalaries = [...records]
    .sort((a, b) => Number(b.salary) - Number(a.salary))
    .slice(0, 5);

  if (!topSalaries.length) {
    ctx.clearRect(0, 0, topSalaryChartCanvas.width, topSalaryChartCanvas.height);
    setChartEmptyState(topSalaryChartEmpty, topSalaryChartCanvas, true);
    return;
  }

  setChartEmptyState(topSalaryChartEmpty, topSalaryChartCanvas, false);
  const colors = getChartColors();
  const values = topSalaries.map((item) => Number(item.salary));
  const maxValue = Math.max(...values, 1);
  const canvasWidth = topSalaryChartCanvas.width;
  const canvasHeight = topSalaryChartCanvas.height;
  ctx.font = "12px Segoe UI";
  const maxValueLabelWidth = Math.max(
    ...topSalaries.map((item) =>
      ctx.measureText(
        Number(item.salary).toLocaleString("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0
        })
      ).width
    )
  );
  const padding = { top: 24, right: Math.max(28, Math.ceil(maxValueLabelWidth) + 14), bottom: 20, left: 160 };
  const plotWidth = canvasWidth - padding.left - padding.right;
  const rowHeight = (canvasHeight - padding.top - padding.bottom) / topSalaries.length;

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.fillStyle = colors.text;
  ctx.textAlign = "right";

  topSalaries.forEach((item, index) => {
    const y = padding.top + index * rowHeight + 6;
    const barHeight = Math.max(16, rowHeight - 12);
    const barWidth = (Number(item.salary) / maxValue) * plotWidth;
    const barY = y;
    const barX = padding.left;
    const label = item.name.length > 18 ? `${item.name.slice(0, 18)}...` : item.name;

    ctx.fillStyle = colors.text;
    ctx.fillText(label, padding.left - 10, barY + barHeight - 2);

    ctx.fillStyle = colors.bar;
    ctx.fillRect(barX, barY, barWidth, barHeight);

    ctx.fillStyle = colors.point;
    ctx.textAlign = "left";
    ctx.fillText(
      Number(item.salary).toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }),
      barX + barWidth + 8,
      barY + barHeight - 2
    );
    ctx.textAlign = "right";
  });
}

function updateDashboardCharts(records) {
  drawDepartmentChart(records);
  drawJoiningTrendChart(records);
  drawTopSalaryChart(records);
}

function updateDepartmentFilterOptions(records) {
  if (!departmentFilterField) return;

  const selectedValue = departmentFilterField.value;
  const uniqueDepartments = [...new Set(records.map((record) => record.department))].sort();

  departmentFilterField.innerHTML = '<option value="">All Departments</option>';
  uniqueDepartments.forEach((department) => {
    const option = document.createElement("option");
    option.value = department;
    option.textContent = department;
    departmentFilterField.appendChild(option);
  });

  if ([...departmentFilterField.options].some((option) => option.value === selectedValue)) {
    departmentFilterField.value = selectedValue;
  }
}

function getFilteredRecords() {
  const selectedDepartment = departmentFilterField?.value || "";
  const searchText = (searchFilterField?.value || "").trim().toLowerCase();

  return recordsCache.filter((record) => {
    const departmentMatch = !selectedDepartment || record.department === selectedDepartment;
    const searchMatch =
      !searchText ||
      record.name.toLowerCase().includes(searchText) ||
      record.email.toLowerCase().includes(searchText);
    return departmentMatch && searchMatch;
  });
}

function applyFilters() {
  renderRecords(getFilteredRecords());
}

function renderRecords(records) {
  recordsTableBody.innerHTML = "";

  if (!records.length) {
    recordsTableBody.innerHTML =
      '<tr><td colspan="7" style="text-align:center; color:#6b7a90;">No employee records found.</td></tr>';
    return;
  }

  records.forEach((record) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td data-label="ID">${record.id}</td>
      <td data-label="Name">${record.name}</td>
      <td data-label="Email">${record.email}</td>
      <td data-label="Department">${record.department}</td>
      <td data-label="Salary">${Number(record.salary).toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 })}</td>
      <td data-label="Joining Date">${record.joining_date}</td>
      <td data-label="Actions" class="action-cell">
        <button class="btn btn-secondary edit-btn" data-id="${record.id}">Edit</button>
        <button class="btn btn-danger delete-btn" data-id="${record.id}">Delete</button>
      </td>
    `;
    recordsTableBody.appendChild(row);
  });
}

function renderPastRecords(records) {
  if (!pastRecordsTableBody) return;
  pastRecordsTableBody.innerHTML = "";

  if (!records.length) {
    pastRecordsTableBody.innerHTML =
      '<tr><td colspan="8" style="text-align:center; color:#6b7a90;">No past employee records found.</td></tr>';
    return;
  }

  records.forEach((record) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td data-label="Archive ID">${record.id}</td>
      <td data-label="Previous ID">${record.original_id}</td>
      <td data-label="Name">${record.name}</td>
      <td data-label="Email">${record.email}</td>
      <td data-label="Department">${record.department}</td>
      <td data-label="Salary">${Number(record.salary).toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 })}</td>
      <td data-label="Joining Date">${record.joining_date}</td>
      <td data-label="Deleted At">${new Date(record.deleted_at).toLocaleString()}</td>
    `;
    pastRecordsTableBody.appendChild(row);
  });
}

async function fetchRecords(showLoader = true) {
  if (showLoader) setLoadingState(true);
  try {
    const response = await fetch(`${API_BASE_URL}/records`);
    if (!response.ok) {
      throw new Error("Unable to load records.");
    }

    const data = await response.json();
    recordsCache = data;
    updateDepartmentFilterOptions(data);
    applyFilters();
    updateDashboardStats(data);
    updateDashboardCharts(data);
  } catch (error) {
    showToast(error.message || "Failed to fetch records.", true);
  } finally {
    if (showLoader) setLoadingState(false);
  }
}

async function fetchPastRecords(showLoader = true) {
  if (showLoader) setLoadingState(true);
  try {
    const response = await fetch(`${API_BASE_URL}/past-records`);
    if (!response.ok) {
      throw new Error("Unable to load past records.");
    }

    const data = await response.json();
    pastRecordsCache = data;
    renderPastRecords(data);
  } catch (error) {
    showToast(error.message || "Failed to fetch past records.", true);
  } finally {
    if (showLoader) setLoadingState(false);
  }
}

function fillFormForEdit(recordId) {
  const record = recordsCache.find((item) => Number(item.id) === Number(recordId));
  if (!record) return;

  employeeIdField.value = record.id;
  nameField.value = record.name;
  emailField.value = record.email;
  departmentField.value = record.department;
  salaryField.value = record.salary;
  joiningDateField.value = record.joining_date;

  formTitle.textContent = "Edit Employee";
  submitBtn.textContent = "Update Employee";
  cancelEditBtn.style.display = "inline-block";
  switchSection("add-entry");
}

async function deleteRecord(recordId) {
  const isConfirmed = window.confirm("Are you sure you want to delete this employee record?");
  if (!isConfirmed) return;

  setLoadingState(true);
  try {
    const response = await fetch(`${API_BASE_URL}/delete/${recordId}`, {
      method: "DELETE"
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Delete failed.");
    }

    showToast("Employee deleted successfully.");
    showSuccessPopup("Employee data deleted successfully.");
    await fetchRecords(false);
    await fetchPastRecords(false);
  } catch (error) {
    showToast(error.message || "Delete request failed.", true);
  } finally {
    setLoadingState(false);
  }
}

async function handleFormSubmit(event) {
  event.preventDefault();

  if (!validateForm()) return;

  const id = employeeIdField.value;
  const payload = {
    name: nameField.value.trim(),
    email: emailField.value.trim(),
    department: normalizeDepartment(departmentField.value),
    salary: Number(salaryField.value),
    joining_date: joiningDateField.value
  };

  const isEdit = Boolean(id);
  const url = isEdit ? `${API_BASE_URL}/update/${id}` : `${API_BASE_URL}/add`;
  const method = isEdit ? "PUT" : "POST";

  setLoadingState(true);
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Request failed.");
    }

    showToast(isEdit ? "Employee updated successfully." : "Employee added successfully.");
    showSuccessPopup(isEdit ? "Employee data updated successfully." : "Employee added successfully.");
    resetForm();
    switchSection("records");
    await fetchRecords(false);
  } catch (error) {
    showToast(error.message || "Failed to submit form.", true);
  } finally {
    setLoadingState(false);
  }
}

function bindEventListeners() {
  if (menuToggleBtn) {
    menuToggleBtn.addEventListener("click", toggleMobileMenu);
  }
  if (mobileMenuBackdrop) {
    mobileMenuBackdrop.addEventListener("click", closeMobileMenu);
  }
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
      appLayout.classList.remove("menu-open");
      mobileMenuBackdrop.classList.add("hidden");
      updateMenuToggleVisual(!appLayout.classList.contains("desktop-menu-hidden"));
    } else {
      appLayout.classList.remove("desktop-menu-hidden");
      closeMobileMenu();
    }
  });

  navButtons.forEach((button) => {
    button.addEventListener("click", () => switchSection(button.dataset.section));
  });

  employeeForm.addEventListener("submit", handleFormSubmit);
  cancelEditBtn.addEventListener("click", resetForm);
  departmentFilterField.addEventListener("change", applyFilters);
  searchFilterField.addEventListener("input", applyFilters);
  clearFiltersBtn.addEventListener("click", () => {
    departmentFilterField.value = "";
    searchFilterField.value = "";
    applyFilters();
  });
  themeToggleBtn.addEventListener("click", toggleTheme);
  if (departmentChartCanvas) {
    departmentChartCanvas.style.cursor = "pointer";
    departmentChartCanvas.addEventListener("click", handleDepartmentChartClick);
  }
  closeSuccessModalBtn.addEventListener("click", hideSuccessPopup);
  successModal.addEventListener("click", (event) => {
    if (event.target === successModal) {
      hideSuccessPopup();
    }
  });

  recordsTableBody.addEventListener("click", (event) => {
    const editButton = event.target.closest(".edit-btn");
    const deleteButton = event.target.closest(".delete-btn");

    if (editButton) {
      fillFormForEdit(editButton.dataset.id);
    }

    if (deleteButton) {
      deleteRecord(deleteButton.dataset.id);
    }
  });
}

function init() {
  if (appLayout) {
    appLayout.classList.remove("desktop-menu-hidden");
  }
  if (mobileMenuBackdrop) {
    mobileMenuBackdrop.classList.add("hidden");
  }
  if (menuToggleBtn) {
    updateMenuToggleVisual(true);
  }
  loadSavedTheme();
  bindEventListeners();
  resetForm();
  hideSuccessPopup();
  setLoadingState(false);
  fetchRecords();
  fetchPastRecords(false);
}

init();
