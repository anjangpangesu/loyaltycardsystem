/**
 * Main Application Logic for Royal Loyalty App
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const els = {
        // Layout
        sidebarToggle: document.getElementById('sidebarToggle'),
        sidebarClose: document.getElementById('sidebarClose'),
        sidebar: document.getElementById('sidebar'),
        sidebarOverlay: document.getElementById('sidebarOverlay'),
        menuItems: document.querySelectorAll('.menu-item'),
        pageSections: document.querySelectorAll('.page-section'),
        headerTitle: document.getElementById('headerTitle'),
        headerDate: document.getElementById('headerDate'),
        headerTime: document.getElementById('headerTime'),
        toast: document.getElementById('toast'),
        toastMsg: document.getElementById('toastMsg'),
        toastIcon: document.getElementById('toastIcon'),
        
        // Modals
        modalCustomer: document.getElementById('modalCustomer'),
        modalWheel: document.getElementById('modalWheel'),
        modalScan: document.getElementById('modalScan'),
        modalQRView: document.getElementById('modalQRView'),
        modalCloses: document.querySelectorAll('.modal-close'),
        
        // Dashboard Stats
        statTotalPelanggan: document.getElementById('statTotalPelanggan'),
        statBelumSpin: document.getElementById('statBelumSpin'),
        statSudahSpin: document.getElementById('statSudahSpin'),
        
        // Pelanggan
        tableBody: document.getElementById('tablePelangganBody'),
        btnAddPelanggan: document.getElementById('btnAddPelanggan'),
        btnScanQR: document.getElementById('btnScanQR'),
        btnPrintSelected: document.getElementById('btnPrintSelected'),
        selectAllCustomers: document.getElementById('selectAllCustomers'),
        formCustomer: document.getElementById('formCustomer'),
        
        // Wheel
        wheelCanvas: document.getElementById('wheelCanvas'),
        btnSpin: document.getElementById('btnSpin'),
        btnEditWheel: document.getElementById('btnEditWheel'),
        wheelItemsList: document.getElementById('wheelItemsList'),
        spinCustomerSelect: document.getElementById('spinCustomerSelect'),
        spinResultCard: document.getElementById('spinResultCard'),
        spinResultText: document.getElementById('spinResultText'),
        btnClaimPrize: document.getElementById('btnClaimPrize'),
        
        // Settings
        btnToggleTheme: document.getElementById('btnToggleTheme'),
        themeToggleSlider: document.getElementById('themeToggleSlider'),
        btnRefreshData: document.getElementById('btnRefreshData'),
        inputWebAppUrl: document.getElementById('inputWebAppUrl'),
        btnSaveUrl: document.getElementById('btnSaveUrl'),
        
        scanResultContainer: document.getElementById('scanResultContainer'),
        scanFeedback: document.getElementById('scanFeedback'),
        btnCloseScanner: document.getElementById('btnCloseScanner'),
        btnAddStamp: document.getElementById('btnAddStamp'),
        
        // Login
        loginOverlay: document.getElementById('loginOverlay'),
        formLogin: document.getElementById('formLogin'),
        loginEmail: document.getElementById('loginEmail'),
        loginPassword: document.getElementById('loginPassword'),
        btnLoginSubmit: document.getElementById('btnLoginSubmit'),
        btnLogout: document.getElementById('btnLogout')
    };

    // --- State ---
    let state = {
        customers: [],
        wheelItems: [],
        settings: {},
        currentScanId: null,
        wheelAngle: 0,
        isSpinning: false,
        html5QrcodeScanner: null,
        cardTemplateHTML: ''
    };

    // --- Initialization ---
    async function init() {
        // Save original template
        const tpl = document.getElementById('loyaltyCardTemplate');
        if (tpl) {
            state.cardTemplateHTML = tpl.outerHTML;
            tpl.style.display = 'none'; // hide original so it doesn't print
        }
        // Load Settings
        state.settings = API.getSettings();
        applyTheme(state.settings.theme);
        els.inputWebAppUrl.value = state.settings.webAppUrl || '';

        // Bind Events
        bindEvents();

        // Auth Check
        if (!API.isLoggedIn()) {
            els.loginOverlay.classList.remove('hidden');
        } else {
            els.loginOverlay.classList.add('hidden');
            startApp();
        }
    }
    
    async function startApp() {
        // Start Clock
        setInterval(updateClock, 1000);
        updateClock();

        // Load Data
        await loadData();
    }

    function applyTheme(theme) {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
            els.themeToggleSlider.classList.remove('translate-x-1');
            els.themeToggleSlider.classList.add('translate-x-7', 'bg-gray-800');
        } else {
            document.documentElement.classList.remove('dark');
            els.themeToggleSlider.classList.remove('translate-x-7', 'bg-gray-800');
            els.themeToggleSlider.classList.add('translate-x-1');
        }
        drawWheel(); // Redraw wheel for colors
    }

    async function loadData() {
        showToast("Memuat data...", "info");
        state.customers = await API.getCustomers();
        state.wheelItems = await API.getWheelItems();
        
        renderDashboardStats();
        renderCustomerTable();
        renderWheelItems();
        updateSpinCustomerSelect();
        drawWheel();
    }

    // --- Utils ---
    function showToast(msg, type = "success") {
        els.toastMsg.innerText = msg;
        els.toastIcon.className = type === "success" 
            ? "fa-solid fa-check-circle text-green-400" 
            : type === "error" ? "fa-solid fa-exclamation-circle text-red-400"
            : "fa-solid fa-info-circle text-blue-400";
        
        els.toast.classList.remove('translate-y-20', 'opacity-0');
        setTimeout(() => {
            els.toast.classList.add('translate-y-20', 'opacity-0');
        }, 3000);
    }

    function updateClock() {
        const now = new Date();
        const optionsDate = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        els.headerDate.innerText = now.toLocaleDateString('id-ID', optionsDate);
        els.headerTime.innerText = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }

    function openModal(modalEl) {
        modalEl.classList.remove('hidden');
        setTimeout(() => modalEl.classList.add('modal-active'), 10);
    }

    function closeModal(modalEl) {
        modalEl.classList.remove('modal-active');
        setTimeout(() => modalEl.classList.add('hidden'), 200);
    }

    function customConfirm(message, callback, title = "Konfirmasi", isAlert = false) {
        const modal = document.getElementById('modalConfirm');
        const titleEl = document.getElementById('modalConfirmTitle');
        const msgEl = document.getElementById('modalConfirmMessage');
        const iconEl = document.getElementById('modalConfirmIcon');
        let btnOk = document.getElementById('btnConfirmOk');
        let btnCancel = document.getElementById('btnConfirmCancel');
        
        titleEl.innerText = title;
        msgEl.innerText = message;
        
        if(isAlert) {
            iconEl.className = "fa-solid fa-circle-exclamation text-3xl text-yellow-500";
            btnCancel.classList.add('hidden');
        } else {
            iconEl.className = "fa-solid fa-circle-question text-3xl text-brand-600 dark:text-brand-400";
            btnCancel.classList.remove('hidden');
        }
        
        // Remove old listeners
        const newOk = btnOk.cloneNode(true);
        btnOk.parentNode.replaceChild(newOk, btnOk);
        btnOk = newOk;
        
        const newCancel = btnCancel.cloneNode(true);
        btnCancel.parentNode.replaceChild(newCancel, btnCancel);
        btnCancel = newCancel;
        
        btnOk.addEventListener('click', () => {
            closeModal(modal);
            if(callback) callback(true);
        });
        
        btnCancel.addEventListener('click', () => {
            closeModal(modal);
            if(callback) callback(false);
        });
        
        openModal(modal);
    }

    // --- Routing & UI ---
    function bindEvents() {
        // Sidebar Mobile
        els.sidebarToggle.addEventListener('click', () => {
            els.sidebar.classList.remove('-translate-x-full');
            els.sidebarOverlay.classList.remove('hidden');
        });
        
        const closeSidebar = () => {
            els.sidebar.classList.add('-translate-x-full');
            els.sidebarOverlay.classList.add('hidden');
        };
        els.sidebarClose.addEventListener('click', closeSidebar);
        els.sidebarOverlay.addEventListener('click', closeSidebar);
        
        // Login / Logout
        els.formLogin.addEventListener('submit', async (e) => {
            e.preventDefault();
            els.btnLoginSubmit.disabled = true;
            els.btnLoginSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses...';
            
            try {
                await API.login(els.loginEmail.value, els.loginPassword.value);
                els.loginOverlay.classList.add('opacity-0');
                setTimeout(() => {
                    els.loginOverlay.classList.add('hidden');
                    els.loginOverlay.classList.remove('opacity-0');
                }, 300);
                startApp();
            } catch (err) {
                showToast(err.message, "error");
            } finally {
                els.btnLoginSubmit.disabled = false;
                els.btnLoginSubmit.innerHTML = '<i class="fa-solid fa-sign-in-alt"></i> Masuk';
            }
        });
        
        els.btnLogout.addEventListener('click', () => {
            customConfirm('Yakin ingin logout?', (res) => {
                if(res) {
                    API.logout();
                    els.loginEmail.value = '';
                    els.loginPassword.value = '';
                    els.loginOverlay.classList.remove('hidden');
                }
            });
        });

        // Menu Navigation
        els.menuItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const target = item.getAttribute('data-target');
                
                // Update active menu styling
                els.menuItems.forEach(i => {
                    i.classList.remove('active', 'bg-brand-600', 'text-white', 'shadow-md', 'font-semibold');
                    i.classList.add('hover:bg-gray-100', 'dark:hover:bg-gray-700', 'text-gray-700', 'dark:text-gray-300');
                });
                item.classList.add('active', 'bg-brand-600', 'text-white', 'shadow-md', 'font-semibold');
                item.classList.remove('hover:bg-gray-100', 'dark:hover:bg-gray-700', 'text-gray-700', 'dark:text-gray-300');
                
                // Show target section
                els.pageSections.forEach(sec => {
                    if (sec.id === target) {
                        sec.classList.remove('hidden');
                        sec.classList.add('block');
                        els.headerTitle.innerText = item.querySelector('span').innerText;
                    } else {
                        sec.classList.add('hidden');
                        sec.classList.remove('block');
                    }
                });
                
                if (window.innerWidth < 768) closeSidebar();
                
                if (target === 'dashboard') renderDashboardStats();
                if (target === 'pelanggan') renderCustomerTable();
            });
        });

        // Modals Close
        els.modalCloses.forEach(btn => {
            btn.addEventListener('click', () => {
                closeModal(btn.closest('.fixed'));
            });
        });

        // Settings
        els.btnToggleTheme.addEventListener('click', () => {
            const newTheme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
            state.settings = API.saveSettings({ theme: newTheme });
            applyTheme(newTheme);
        });
        
        els.btnRefreshData.addEventListener('click', loadData);
        
        els.btnSaveUrl.addEventListener('click', () => {
            state.settings = API.saveSettings({ webAppUrl: els.inputWebAppUrl.value.trim() });
            showToast('URL Backend berhasil disimpan');
            loadData();
        });

        // Customer Logic
        els.btnAddPelanggan.addEventListener('click', () => {
            document.getElementById('formCustomer').reset();
            document.getElementById('custId').value = '';
            document.getElementById('modalCustomerTitle').innerText = 'Tambah Pelanggan';
            openModal(els.modalCustomer);
        });

        els.formCustomer.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btnSaveCustomer');
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyimpan...';
            
            try {
                const data = {
                    id: document.getElementById('custId').value,
                    name: document.getElementById('custName').value,
                    category: document.getElementById('custCategory').value,
                    desc: document.getElementById('custDesc').value
                };
                
                await API.saveCustomer(data);
                showToast("Data pelanggan berhasil disimpan");
                closeModal(els.modalCustomer);
                await loadData();
            } catch (err) {
                showToast(err.message, "error");
            } finally {
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-save"></i> Simpan';
            }
        });
        
        // Print Card
        document.getElementById('btnPrintCard').addEventListener('click', () => {
            window.print();
        });
        
        // Multiple Print
        els.selectAllCustomers.addEventListener('change', (e) => {
            const checkboxes = document.querySelectorAll('.cust-cb');
            checkboxes.forEach(cb => cb.checked = e.target.checked);
        });
        
        els.btnPrintSelected.addEventListener('click', () => {
            const checked = document.querySelectorAll('.cust-cb:checked');
            if (checked.length === 0) {
                showToast("Pilih minimal 1 pelanggan untuk dicetak", "error");
                return;
            }
            const idsToPrint = Array.from(checked).map(cb => cb.value);
            const customersToPrint = state.customers.filter(c => idsToPrint.includes(c.id));
            preparePrintMultiple(customersToPrint);
        });

        // Wheel Logic
        els.btnSpin.addEventListener('click', spinWheel);
        els.btnClaimPrize.addEventListener('click', claimPrize);
        
        els.btnEditWheel.addEventListener('click', () => {
            renderWheelEditForm();
            openModal(els.modalWheel);
        });
        
        document.getElementById('btnAddWheelItem').addEventListener('click', () => {
            const container = document.getElementById('wheelItemsContainer');
            const index = container.children.length;
            const newEl = document.createElement('div');
            newEl.className = 'flex gap-2 mb-2 items-center';
            newEl.innerHTML = `
                <input type="text" class="flex-1 p-2 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg text-sm outline-none focus:border-brand-500 wheel-item-text" placeholder="Nama Hadiah" required>
                <input type="color" class="w-10 h-10 p-0 border-0 rounded cursor-pointer wheel-item-color" value="#${Math.floor(Math.random()*16777215).toString(16).padStart(6, '0')}">
                <button type="button" class="p-2 text-red-500 hover:bg-red-50 rounded" onclick="this.parentElement.remove()"><i class="fa-solid fa-trash"></i></button>
            `;
            container.appendChild(newEl);
        });

        document.getElementById('btnSaveWheel').addEventListener('click', async () => {
            const inputs = document.querySelectorAll('#wheelItemsContainer > div');
            const newItems = [];
            inputs.forEach((div, i) => {
                newItems.push({
                    id: String(i + 1),
                    text: div.querySelector('.wheel-item-text').value,
                    color: div.querySelector('.wheel-item-color').value
                });
            });

            if (newItems.length < 2) {
                customConfirm("Minimal 2 item hadiah.", null, "Peringatan", true);
                return;
            }
            
            await API.saveWheelItems(newItems);
            state.wheelItems = newItems;
            renderWheelItems();
            drawWheel();
            showToast("Item spin wheel disimpan");
            closeModal(els.modalWheel);
        });

        // Scanner Logic
        els.btnScanQR.addEventListener('click', startScanner);
        els.btnCloseScanner.addEventListener('click', () => {
            stopScanner();
            closeModal(els.modalScan);
        });
        
        els.btnAddStamp.addEventListener('click', async () => {
            if (!state.currentScanId) return;
            try {
                els.btnAddStamp.disabled = true;
                els.btnAddStamp.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses...';
                
                await API.addStamp(state.currentScanId);
                showToast("Stamp berhasil ditambahkan!");
                
                // Update local UI
                await loadData();
                const cust = state.customers.find(c => c.id === state.currentScanId);
                showScanResult(cust); // Refresh the scan card
            } catch (err) {
                showToast(err.message, "error");
            } finally {
                els.btnAddStamp.disabled = false;
                els.btnAddStamp.innerHTML = '<i class="fa-solid fa-stamp"></i> Tambah Stamp';
            }
        });
    }

    // --- Render Functions ---
    function renderDashboardStats() {
        const total = state.customers.length;
        // Pelanggan yang stamp == 10
        const readyToSpin = state.customers.filter(c => c.stamps >= 10).length;
        // Kita asumsikan yang < 10 belum bisa spin, setelah spin stamp reset jadi 0.
        // Pelanggan dengan stamp < 10 disebut belum spin (atau sedang kumpul).
        const belumSpin = total - readyToSpin; 
        
        els.statTotalPelanggan.innerText = total;
        els.statBelumSpin.innerText = belumSpin;
        els.statSudahSpin.innerText = readyToSpin; // ini jumlah yang SIAP spin
        
        // Update label text since definition slightly changed
        document.querySelector('#statBelumSpin').previousElementSibling.innerText = "Sedang Kumpul Stamp";
        document.querySelector('#statSudahSpin').previousElementSibling.innerText = "Siap Spin Wheel";
    }

    function renderCustomerTable() {
        els.tableBody.innerHTML = '';
        if (state.customers.length === 0) {
            els.tableBody.innerHTML = '<tr><td colspan="4" class="p-8 text-center text-gray-500">Belum ada pelanggan.</td></tr>';
            return;
        }

        state.customers.forEach(c => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-gray-50 dark:hover:bg-gray-800/50 transition';
            
            const isReady = c.stamps >= 10;
            const stampClass = isReady ? 'text-green-600 dark:text-green-400 font-bold' : 'text-brand-600 dark:text-brand-400';
            
            tr.innerHTML = `
                <td class="p-4"><input type="checkbox" class="cust-cb rounded border-gray-300" value="${c.id}"></td>
                <td class="p-4">
                    <p class="font-medium text-gray-900 dark:text-gray-100">${c.name}</p>
                    <p class="text-xs text-gray-500">${c.id}</p>
                </td>
                <td class="p-4"><span class="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">${c.category}</span></td>
                <td class="p-4 text-center">
                    <span class="text-lg ${stampClass}">${c.stamps}/10</span>
                </td>
                <td class="p-4 text-right">
                    <div class="flex justify-end gap-2">
                        <button class="btn-print p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded tooltip-wrapper" data-id="${c.id}" title="Print Kartu">
                            <i class="fa-solid fa-print"></i>
                        </button>
                        <button class="btn-edit p-2 text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/20 rounded" data-id="${c.id}" title="Edit Data">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button class="btn-delete p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded" data-id="${c.id}" title="Hapus Data">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            els.tableBody.appendChild(tr);
        });

        // Bind Table Action Buttons
        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', () => {
                const cust = state.customers.find(c => c.id === btn.dataset.id);
                if (cust) {
                    document.getElementById('custId').value = cust.id;
                    document.getElementById('custName').value = cust.name;
                    document.getElementById('custCategory').value = cust.category;
                    document.getElementById('custDesc').value = cust.desc || '';
                    document.getElementById('modalCustomerTitle').innerText = 'Edit Pelanggan';
                    openModal(els.modalCustomer);
                }
            });
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', () => {
                customConfirm('Yakin ingin menghapus pelanggan ini?', (res) => {
                    if (res) {
                        API.deleteCustomer(btn.dataset.id).then(() => {
                            showToast('Pelanggan dihapus');
                            loadData();
                        });
                    }
                });
            });
        });
        
        document.querySelectorAll('.btn-print').forEach(btn => {
            btn.addEventListener('click', () => {
                const cust = state.customers.find(c => c.id === btn.dataset.id);
                if (cust) preparePrintMultiple([cust]);
            });
        });
    }

    function renderWheelItems() {
        els.wheelItemsList.innerHTML = '';
        if (state.wheelItems.length === 0) {
            els.wheelItemsList.innerHTML = '<li class="text-gray-500 italic">Belum ada item hadiah.</li>';
            return;
        }

        state.wheelItems.forEach(item => {
            const li = document.createElement('li');
            li.className = 'flex items-center gap-3 py-1';
            li.innerHTML = `
                <div class="w-4 h-4 rounded-full border border-gray-200" style="background-color: ${item.color}"></div>
                <span class="text-gray-700 dark:text-gray-300 font-medium">${item.text}</span>
            `;
            els.wheelItemsList.appendChild(li);
        });
    }
    
    function renderWheelEditForm() {
        const container = document.getElementById('wheelItemsContainer');
        container.innerHTML = '';
        state.wheelItems.forEach(item => {
            const newEl = document.createElement('div');
            newEl.className = 'flex gap-2 mb-2 items-center';
            newEl.innerHTML = `
                <input type="text" class="flex-1 p-2 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg text-sm outline-none focus:border-brand-500 wheel-item-text" value="${item.text}" required>
                <input type="color" class="w-10 h-10 p-0 border-0 rounded cursor-pointer wheel-item-color" value="${item.color}">
                <button type="button" class="p-2 text-red-500 hover:bg-red-50 rounded" onclick="this.parentElement.remove()"><i class="fa-solid fa-trash"></i></button>
            `;
            container.appendChild(newEl);
        });
    }

    function updateSpinCustomerSelect() {
        els.spinCustomerSelect.innerHTML = '<option value="">-- Pilih Pelanggan --</option>';
        const readyCustomers = state.customers.filter(c => c.stamps >= 10);
        
        readyCustomers.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.innerText = `${c.name} (${c.id})`;
            els.spinCustomerSelect.appendChild(opt);
        });
        
        // Hide claim button & result if select changes
        els.spinCustomerSelect.addEventListener('change', () => {
            els.spinResultCard.classList.remove('scale-100', 'opacity-100');
            setTimeout(() => {
                els.spinResultCard.classList.add('hidden');
            }, 200);
            els.btnSpin.disabled = !els.spinCustomerSelect.value;
        });
        
        els.btnSpin.disabled = !els.spinCustomerSelect.value;
    }

    // --- Spin Wheel Canvas Logic ---
    function drawWheel() {
        const canvas = els.wheelCanvas;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const items = state.wheelItems;
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.min(centerX, centerY) - 10;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (items.length === 0) {
            ctx.fillStyle = document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb';
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
            ctx.fill();
            ctx.textAlign = 'center';
            ctx.fillStyle = document.documentElement.classList.contains('dark') ? '#9ca3af' : '#6b7280';
            ctx.font = '16px sans-serif';
            ctx.fillText('Belum ada item', centerX, centerY);
            return;
        }

        const arc = Math.PI * 2 / items.length;
        
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(state.wheelAngle);
        
        for (let i = 0; i < items.length; i++) {
            const angle = i * arc;
            
            // Draw slice
            ctx.beginPath();
            ctx.fillStyle = items[i].color;
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, radius, angle, angle + arc);
            ctx.lineTo(0, 0);
            ctx.fill();
            
            // Border between slices
            ctx.lineWidth = 2;
            ctx.strokeStyle = document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff';
            ctx.stroke();

            // Draw text
            ctx.save();
            ctx.translate(Math.cos(angle + arc/2) * (radius * 0.6), Math.sin(angle + arc/2) * (radius * 0.6));
            ctx.rotate(angle + arc/2);
            ctx.fillStyle = getContrastYIQ(items[i].color);
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            // Handle long text
            let text = items[i].text;
            if (text.length > 15) text = text.substring(0, 12) + '...';
            ctx.fillText(text, 0, 0);
            ctx.restore();
        }
        ctx.restore();
    }
    
    function getContrastYIQ(hexcolor){
        hexcolor = hexcolor.replace("#", "");
        var r = parseInt(hexcolor.substr(0,2),16);
        var g = parseInt(hexcolor.substr(2,2),16);
        var b = parseInt(hexcolor.substr(4,2),16);
        var yiq = ((r*299)+(g*587)+(b*114))/1000;
        return (yiq >= 128) ? '#111827' : '#ffffff';
    }

    function spinWheel() {
        if (state.isSpinning || state.wheelItems.length === 0 || !els.spinCustomerSelect.value) return;
        
        state.isSpinning = true;
        els.btnSpin.disabled = true;
        els.spinCustomerSelect.disabled = true;
        els.spinResultCard.classList.add('hidden');
        
        // Calculation
        const minSpins = 4;
        const maxSpins = 8;
        const spins = minSpins + Math.random() * (maxSpins - minSpins);
        
        // Random final angle
        const targetAngle = state.wheelAngle + (spins * Math.PI * 2) + (Math.random() * Math.PI * 2);
        const duration = 5000; // 5 seconds
        const start = performance.now();
        const startAngle = state.wheelAngle;
        
        function easeOut(t) {
            return 1 - Math.pow(1 - t, 4); // Quartic ease out
        }
        
        function animate(time) {
            const elapsed = time - start;
            const progress = Math.min(elapsed / duration, 1);
            
            state.wheelAngle = startAngle + (targetAngle - startAngle) * easeOut(progress);
            drawWheel();
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                state.isSpinning = false;
                els.spinCustomerSelect.disabled = false;
                determineWinner();
            }
        }
        
        requestAnimationFrame(animate);
    }
    
    function determineWinner() {
        const arc = Math.PI * 2 / state.wheelItems.length;
        // The pointer is at the top (-90 degrees from canvas right, which is -Math.PI/2)
        // Adjust for current wheel angle
        let normalizedAngle = state.wheelAngle % (Math.PI * 2);
        if (normalizedAngle < 0) normalizedAngle += Math.PI * 2;
        
        // Calculate the angle relative to the top pointer
        let pointerAngle = (Math.PI * 1.5 - normalizedAngle) % (Math.PI * 2);
        if (pointerAngle < 0) pointerAngle += Math.PI * 2;
        
        const winningIndex = Math.floor(pointerAngle / arc);
        const winner = state.wheelItems[winningIndex];
        
        // Show result
        els.spinResultText.innerText = winner.text;
        els.spinResultCard.classList.remove('hidden');
        setTimeout(() => els.spinResultCard.classList.add('scale-100', 'opacity-100'), 10);
        
        if (!winner.text.toLowerCase().includes('zonk')) {
            fireConfetti();
        }
    }
    
    async function claimPrize() {
        const custId = els.spinCustomerSelect.value;
        if (!custId) return;
        
        const btn = els.btnClaimPrize;
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses...';
        
        try {
            // Reset stamp to 0
            await API.resetStamp(custId);
            showToast("Hadiah diklaim! Stamp pelanggan telah di-reset.");
            els.spinResultCard.classList.add('hidden');
            els.spinCustomerSelect.value = "";
            await loadData();
        } catch (err) {
            showToast(err.message, "error");
        } finally {
            btn.disabled = false;
            btn.innerHTML = 'Klaim & Reset Stamp';
        }
    }

    function fireConfetti() {
        const container = document.getElementById('confettiContainer');
        container.innerHTML = '';
        for (let i = 0; i < 50; i++) {
            const conf = document.createElement('div');
            conf.className = 'confetti';
            conf.style.left = Math.random() * 100 + '%';
            conf.style.backgroundColor = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#ec4899'][Math.floor(Math.random()*5)];
            conf.style.animationDuration = (Math.random() * 2 + 1) + 's';
            container.appendChild(conf);
        }
        setTimeout(() => container.innerHTML = '', 4000);
    }

    // --- Print & QR Generation ---
    function preparePrintMultiple(customers) {
        if (!customers || customers.length === 0) return;
        
        const printArea = document.getElementById('printArea');
        printArea.innerHTML = ''; // clear previous
        
        const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const printDateStr = new Date().toLocaleDateString('id-ID', dateOptions);
        
        customers.forEach((customer, index) => {
            const cardWrapper = document.createElement('div');
            cardWrapper.innerHTML = state.cardTemplateHTML;
            const card = cardWrapper.firstElementChild;
            card.style.display = 'flex'; // Ensure it's visible, overriding inline none if any
            card.id = 'printCard_' + index;
            
            const elName = card.querySelector('#printName');
            if (elName) { elName.innerText = customer.name; elName.id = ''; }
            
            const elId = card.querySelector('#printId');
            if (elId) { elId.innerText = customer.id; elId.id = ''; }
            
            const elCat = card.querySelector('#printCategory');
            if (elCat) { elCat.innerText = customer.category; elCat.id = ''; }
            
            const elDate = card.querySelector('#printDate');
            if (elDate) { elDate.innerText = printDateStr; elDate.id = ''; }
            
            const qrContainer = card.querySelector('#printQR');
            if (qrContainer) {
                qrContainer.id = 'qr_' + index;
                qrContainer.innerHTML = '';
            }
            
            // Stamps
            const stampSlots = card.querySelectorAll('.stamp-slot');
            stampSlots.forEach((slot, idx) => {
                if (idx < customer.stamps) {
                    slot.classList.add('stamped');
                } else {
                    slot.classList.remove('stamped');
                }
            });
            
            printArea.appendChild(card);
            
            if (qrContainer) {
                new QRCode(qrContainer, {
                    text: customer.id,
                    width: 80,
                    height: 80,
                    colorDark : "#000000",
                    colorLight : "#ffffff",
                    correctLevel : QRCode.CorrectLevel.M
                });
            }
        });

        // Show Modal Preview only if 1 customer selected
        if (customers.length === 1) {
            const viewerContainer = document.getElementById('qrCodeViewer');
            viewerContainer.innerHTML = '';
            new QRCode(viewerContainer, {
                text: customers[0].id,
                width: 150,
                height: 150,
                colorDark : "#000000",
                colorLight : "#ffffff",
                correctLevel : QRCode.CorrectLevel.M
            });
            openModal(els.modalQRView);
        } else {
            showToast("Menyiapkan " + customers.length + " kartu untuk dicetak...");
            setTimeout(() => {
                window.print();
            }, 600);
        }
    }

    // --- QR Scanner ---
    function startScanner() {
        els.scanResultContainer.classList.add('hidden');
        els.scanFeedback.classList.remove('hidden');
        openModal(els.modalScan);
        state.currentScanId = null;

        if (state.html5QrcodeScanner) {
            state.html5QrcodeScanner.clear();
        }

        state.html5QrcodeScanner = new Html5Qrcode("reader");
        const config = { fps: 10, qrbox: { width: 200, height: 200 } };

        state.html5QrcodeScanner.start({ facingMode: "environment" }, config, onScanSuccess)
            .catch(err => {
                console.error(err);
                els.scanFeedback.innerHTML = `<span class="text-red-500"><i class="fa-solid fa-video-slash"></i> Kamera tidak dapat diakses</span>`;
            });
    }

    function onScanSuccess(decodedText, decodedResult) {
        els.scanFeedback.classList.add('hidden');
        // Stop scanning after success
        if (state.html5QrcodeScanner) {
            state.html5QrcodeScanner.stop().catch(e => console.error(e));
        }
        
        const customer = state.customers.find(c => c.id === decodedText);
        
        if (customer) {
            showScanResult(customer);
        } else {
            els.scanFeedback.classList.remove('hidden');
            els.scanFeedback.innerHTML = `<span class="text-red-500">Pelanggan dengan ID ${decodedText} tidak ditemukan.</span>`;
            setTimeout(startScanner, 2000); // restart scan after delay
        }
    }

    function showScanResult(customer) {
        state.currentScanId = customer.id;
        document.getElementById('scanCustName').innerText = customer.name;
        document.getElementById('scanCustCategory').innerText = customer.category;
        document.getElementById('scanStampCount').innerText = customer.stamps;
        
        const lastStamp = document.getElementById('scanLastStamp');
        if (customer.lastStampDate) {
            lastStamp.innerText = 'Terakhir stamp: ' + customer.lastStampDate;
        } else {
            lastStamp.innerText = 'Belum ada stamp';
        }

        const today = new Date().toISOString().split('T')[0];
        const warning = document.getElementById('scanStampWarning');
        const readyInfo = document.getElementById('scanStampReady');
        const btnAdd = els.btnAddStamp;
        
        warning.classList.add('hidden');
        readyInfo.classList.add('hidden');
        btnAdd.disabled = false;
        
        if (customer.stamps >= 10) {
            readyInfo.classList.remove('hidden');
            btnAdd.disabled = true;
        } else if (customer.lastStampDate === today) {
            warning.classList.remove('hidden');
            btnAdd.disabled = true;
        }

        els.scanResultContainer.classList.remove('hidden');
    }

    function stopScanner() {
        if (state.html5QrcodeScanner) {
            state.html5QrcodeScanner.stop().catch(e => console.error(e));
            state.html5QrcodeScanner = null;
        }
    }

    // Run Init
    init();
});
