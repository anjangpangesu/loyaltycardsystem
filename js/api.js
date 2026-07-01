/**
 * API Wrapper for Royal Loyalty App
 * Supports LocalStorage fallback and Google Apps Script integration
 */

const STORAGE_KEYS = {
    CUSTOMERS: 'royal_customers',
    WHEEL_ITEMS: 'royal_wheel_items',
    SETTINGS: 'royal_settings',
    AUTH: 'royal_auth'
};

// Default Wheel Items
const defaultWheelItems = [
    { id: '1', text: 'Zonk', color: '#ef4444' },
    { id: '2', text: 'Voucher 5K', color: '#f59e0b' },
    { id: '3', text: 'Free Drink', color: '#10b981' },
    { id: '4', text: 'Voucher 10K', color: '#3b82f6' },
    { id: '5', text: 'Zonk', color: '#8b5cf6' },
    { id: '6', text: 'Merchandise', color: '#ec4899' }
];

const API = {
    // --- SETTINGS ---
    getSettings() {
        const defaultSettings = { theme: 'light', webAppUrl: '' };
        try {
            const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
            return stored ? { ...defaultSettings, ...JSON.parse(stored) } : defaultSettings;
        } catch (e) {
            return defaultSettings;
        }
    },

    saveSettings(settings) {
        const current = this.getSettings();
        const updated = { ...current, ...settings };
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
        
        if (settings.theme) {
            if (settings.theme === 'dark') {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        }
        return updated;
    },

    // --- AUTH ---
    async login(email, password) {
        const settings = this.getSettings();
        if (settings.webAppUrl) {
            try {
                const res = await fetch(settings.webAppUrl, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'login', data: { email, password } })
                });
                const data = await res.json();
                if (data.status === 'success') {
                    localStorage.setItem(STORAGE_KEYS.AUTH, 'true');
                    return true;
                } else {
                    throw new Error(data.message);
                }
            } catch (err) {
                if(err.message !== 'Failed to fetch' && err.message !== 'NetworkError when attempting to fetch resource.') {
                     throw err;
                }
                console.error("Failed to fetch from Apps Script, falling back to local auth", err);
            }
        }
        
        // Local auth fallback
        if (email === 'admin@snaz.com' && password === 'admin123') {
            localStorage.setItem(STORAGE_KEYS.AUTH, 'true');
            return true;
        }
        throw new Error('Email atau password salah (Local)');
    },
    
    logout() {
        localStorage.removeItem(STORAGE_KEYS.AUTH);
    },
    
    isLoggedIn() {
        return localStorage.getItem(STORAGE_KEYS.AUTH) === 'true';
    },

    // --- CUSTOMERS ---
    async getCustomers() {
        const settings = this.getSettings();
        if (settings.webAppUrl) {
            try {
                const res = await fetch(`${settings.webAppUrl}?action=getCustomers`);
                const data = await res.json();
                if (data.status === 'success') {
                    // Cache locally
                    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(data.data));
                    return data.data;
                }
            } catch (err) {
                console.error("Failed to fetch from Apps Script, falling back to local", err);
            }
        }
        
        // LocalStorage fallback
        const stored = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
        return stored ? JSON.parse(stored) : [];
    },

    async saveCustomer(customerData) {
        const isNew = !customerData.id;
        if (isNew) {
            customerData.id = 'CUST-' + Date.now();
            customerData.stamps = 0;
            customerData.lastStampDate = null;
            customerData.createdAt = new Date().toISOString();
        }

        const settings = this.getSettings();
        if (settings.webAppUrl) {
            try {
                const res = await fetch(settings.webAppUrl, {
                    method: 'POST',
                    body: JSON.stringify({
                        action: isNew ? 'addCustomer' : 'updateCustomer',
                        data: customerData
                    })
                });
                const data = await res.json();
                if (data.status !== 'success') throw new Error(data.message);
            } catch (err) {
                console.error("API error, saving locally", err);
            }
        }

        // Save locally
        const customers = await this.getCustomers();
        if (isNew) {
            customers.push(customerData);
        } else {
            const idx = customers.findIndex(c => c.id === customerData.id);
            if (idx > -1) customers[idx] = { ...customers[idx], ...customerData };
        }
        localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
        return customerData;
    },

    async deleteCustomer(id) {
        const settings = this.getSettings();
        if (settings.webAppUrl) {
            try {
                const res = await fetch(settings.webAppUrl, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'deleteCustomer', id })
                });
                await res.json();
            } catch (err) {
                console.error("API error, deleting locally", err);
            }
        }

        const customers = await this.getCustomers();
        const filtered = customers.filter(c => c.id !== id);
        localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(filtered));
        return true;
    },

    async addStamp(id) {
        const customers = await this.getCustomers();
        const idx = customers.findIndex(c => c.id === id);
        if (idx === -1) throw new Error("Customer not found");
        
        const customer = customers[idx];
        const today = new Date().toISOString().split('T')[0];
        
        // Validation: 1 stamp per day
        if (customer.lastStampDate === today) {
            throw new Error("Pelanggan sudah mendapat stamp hari ini.");
        }
        
        if (customer.stamps >= 10) {
            throw new Error("Pelanggan sudah memiliki 10 stamp, siap untuk spin wheel.");
        }

        customer.stamps += 1;
        customer.lastStampDate = today;

        return this.saveCustomer(customer);
    },
    
    async resetStamp(id) {
        const customers = await this.getCustomers();
        const idx = customers.findIndex(c => c.id === id);
        if (idx === -1) throw new Error("Customer not found");
        
        const customer = customers[idx];
        customer.stamps = 0;
        customer.lastStampDate = null;
        
        // We could change ID so they need a new card, but requirement says "qr tetap sama" (QR stays same)
        // so we just reset the stamps.
        
        return this.saveCustomer(customer);
    },

    // --- WHEEL ITEMS ---
    async getWheelItems() {
        const settings = this.getSettings();
        if (settings.webAppUrl) {
            try {
                const res = await fetch(`${settings.webAppUrl}?action=getWheelItems`);
                const data = await res.json();
                if (data.status === 'success' && data.data && data.data.length > 0) {
                    localStorage.setItem(STORAGE_KEYS.WHEEL_ITEMS, JSON.stringify(data.data));
                    return data.data;
                }
            } catch (err) {
                console.error("API error, getting locally", err);
            }
        }
        
        const stored = localStorage.getItem(STORAGE_KEYS.WHEEL_ITEMS);
        return stored ? JSON.parse(stored) : defaultWheelItems;
    },

    async saveWheelItems(items) {
        const settings = this.getSettings();
        if (settings.webAppUrl) {
            try {
                const res = await fetch(settings.webAppUrl, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'saveWheelItems', data: items })
                });
                await res.json();
            } catch (err) {
                console.error("API error, saving locally", err);
            }
        }

        localStorage.setItem(STORAGE_KEYS.WHEEL_ITEMS, JSON.stringify(items));
        return items;
    }
};

window.API = API;
