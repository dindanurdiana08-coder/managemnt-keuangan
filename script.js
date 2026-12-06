
// ========================================
// DyynSmart - PERSONAL FINANCE MANAGEMENT
// ========================================

// 1. PENYIMPANAN DATA

let transactions = [];

try {
    const savedData = localStorage.getItem("finsmart_transactions");
    const parsedData = savedData ? JSON.parse(savedData) : [];

    if (Array.isArray(parsedData)) {
        transactions = parsedData.filter(item =>
            item &&
            typeof item.id === "string" &&
            typeof item.name === "string" &&
            ["income", "expense"].includes(item.type) &&
            Number.isFinite(item.amount) &&
            item.amount > 0 &&
            typeof item.category === "string" &&
            typeof item.date === "string"
        );
    }
} catch (error) {
    console.error("Gagal membaca data:", error);
}

let financeChart = null;
let categoryChart = null;

function saveData() {
    localStorage.setItem(
        "finsmart_transactions",
        JSON.stringify(transactions)
    );
}

// 2. FORMAT RUPIAH

function formatRupiah(amount) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(amount);
}

// 3. FORMAT TANGGAL

function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString(
        "id-ID",
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
}

// 4. MENGHITUNG KEUANGAN

function calculateFinance() {

    const income = transactions
        .filter(item => item.type === "income")
        .reduce((total, item) => total + item.amount, 0);

    const expense = transactions
        .filter(item => item.type === "expense")
        .reduce((total, item) => total + item.amount, 0);

    const balance = income - expense;

    return {
        income,
        expense,
        balance
    };
}

// 5. UPDATE DASHBOARD

function updateDashboard() {

    const finance = calculateFinance();

    document.getElementById("total-balance").textContent =
        formatRupiah(finance.balance);

    document.getElementById("total-income").textContent =
        formatRupiah(finance.income);

    document.getElementById("total-expense").textContent =
        formatRupiah(finance.expense);

    document.getElementById("total-transactions").textContent =
        transactions.length;

    document.getElementById("analysis-income").textContent =
        formatRupiah(finance.income);

    document.getElementById("analysis-expense").textContent =
        formatRupiah(finance.expense);

    const ratio = finance.income > 0
        ? (finance.expense / finance.income) * 100
        : 0;

    document.getElementById("expense-ratio").textContent =
        ratio.toFixed(1) + "%";

    renderRecentTransactions();
    renderAllTransactions();
    renderSmartAnalysis();
    renderSavingTips();
    updateCharts();
}

// 6. TAMPILKAN TRANSAKSI TERBARU

function renderRecentTransactions() {

    const container = document.getElementById(
        "recent-transactions"
    );

    const latest = [...transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
        .slice(0, 5);

    if (latest.length === 0) {
        container.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    Belum ada transaksi. Mulai catat keuanganmu!
                </td>
            </tr>
        `;
        return;
    }

    container.innerHTML = latest.map(item => `
        <tr>
            <td class="transaction-name">${escapeHTML(item.name)}</td>
            <td class="transaction-category">${escapeHTML(item.category)}</td>
            <td>${formatDate(item.date)}</td>
            <td>
                <span class="type-badge ${item.type}">
                    ${item.type === "income" ? "Pemasukan" : "Pengeluaran"}
                </span>
            </td>
            <td class="${item.type === "income" ? "income-text" : "expense-text"}">
                ${item.type === "income" ? "+" : "-"}${formatRupiah(item.amount)}
            </td>
        </tr>
    `).join("");
}

// 7. TAMPILKAN SEMUA TRANSAKSI

function renderAllTransactions() {

    const container = document.getElementById(
        "all-transactions"
    );

    const sorted = [...transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

    if (sorted.length === 0) {
        container.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    Belum ada riwayat transaksi.
                </td>
            </tr>
        `;
        return;
    }

    container.innerHTML = sorted.map(item => `
        <tr>
            <td class="transaction-name">${escapeHTML(item.name)}</td>
            <td class="transaction-category">${escapeHTML(item.category)}</td>
            <td>${formatDate(item.date)}</td>
            <td>
                <span class="type-badge ${item.type}">
                    ${item.type === "income" ? "Pemasukan" : "Pengeluaran"}
                </span>
            </td>
            <td class="${item.type === "income" ? "income-text" : "expense-text"}">
                ${formatRupiah(item.amount)}
            </td>
            <td>
                <button class="delete-button"
                    data-delete="${escapeHTML(item.id)}">
                    Hapus
                </button>
            </td>
        </tr>
    `).join("");
}

// 8. TAMBAH TRANSAKSI

function openModal() {

    document.getElementById("transaction-modal")
        .classList.add("show");

    document.getElementById("transaction-date").value =
        new Date().toLocaleDateString("en-CA");
}

function closeModal() {
    document.getElementById("transaction-modal")
        .classList.remove("show");
}

document.getElementById("transaction-form")
    .addEventListener("submit", function(event) {

        event.preventDefault();

        const name = document.getElementById(
            "transaction-name"
        ).value.trim();

        const type = document.getElementById(
            "transaction-type"
        ).value;

        const category = document.getElementById(
            "transaction-category"
        ).value;

        const amount = Number(document.getElementById(
            "transaction-amount"
        ).value);

        const date = document.getElementById(
            "transaction-date"
        ).value;

        if (!name || !Number.isSafeInteger(amount) ||
            amount <= 0 || !date ||
            !["income", "expense"].includes(type)) {
            alert("Periksa kembali data transaksi!");
            return;
        }

        const transaction = {
            id: crypto.randomUUID(),
            name,
            type,
            category,
            amount,
            date
        };

        transactions.push(transaction);

        saveData();
        updateDashboard();

        this.reset();
        closeModal();

        alert("Transaksi berhasil disimpan!");
    });

// 9. HAPUS TRANSAKSI

document.getElementById("all-transactions")
    .addEventListener("click", function(event) {

        const button = event.target.closest("[data-delete]");

        if (!button) return;

        const id = button.dataset.delete;

        if (!confirm("Yakin ingin menghapus transaksi ini?")) {
            return;
        }

        transactions = transactions.filter(
            item => item.id !== id
        );

        saveData();
        updateDashboard();
    });

// 10. KEAMANAN TEKS

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// 11. SMART FINANCE ANALYSIS

function renderSmartAnalysis() {

    const container = document.getElementById(
        "smart-analysis"
    );

    const finance = calculateFinance();

    const ratio = finance.income > 0
        ? (finance.expense / finance.income) * 100
        : 0;

    let message = "";

    if (transactions.length === 0) {

        message = `
            <div class="insight-item">
                <strong>✦ Selamat datang di FinSmart!</strong>
                <p>Mulai tambahkan transaksi agar sistem dapat menganalisis kebiasaan keuanganmu.</p>
            </div>
        `;

    } else if (finance.income === 0 && finance.expense > 0) {

        message = `
            <div class="insight-item warning">
                <strong>Perlu perhatian</strong>
                <p>Kamu sudah mencatat pengeluaran tetapi belum mencatat pemasukan. Lengkapi data agar analisis lebih akurat.</p>
            </div>
        `;

    } else if (finance.income > 0 && ratio > 80) {

        message = `
            <div class="insight-item warning">
                <strong>⚠ Pengeluaran cukup tinggi</strong>
                <p>${ratio.toFixed(1)}% dari pemasukan sudah digunakan. Coba evaluasi pengeluaran yang tidak terlalu penting.</p>
            </div>
        `;

    } else if (finance.income > 0) {

        message = `
            <div class="insight-item">
                <strong>✦ Kondisi keuangan</strong>
                <p>Pengeluaranmu menggunakan ${ratio.toFixed(1)}% dari pemasukan. Sisa saldo saat ini ${formatRupiah(finance.balance)}.</p>
            </div>
        `;

    } else {

        message = `
            <div class="insight-item">
                <strong>Data pengeluaran</strong>
                <p>Catatan pengeluaranmu saat ini ${formatRupiah(finance.expense)}.</p>
            </div>
        `;
    }

    const categoryTotals = getCategoryTotals();

    if (categoryTotals.length > 0) {

        const highest = categoryTotals[0];

        message += `
            <div class="insight-item">
                <strong>Pengeluaran terbesar</strong>
                <p>Kategori ${escapeHTML(highest.category)} menjadi pengeluaran terbesar dengan total ${formatRupiah(highest.total)}.</p>
            </div>
        `;
    }

    container.innerHTML = message;
}

// 12. HITUNG KATEGORI PENGELUARAN

function getCategoryTotals() {

    const totals = {};

    transactions
        .filter(item => item.type === "expense")
        .forEach(item => {
            totals[item.category] =
                (totals[item.category] || 0) + item.amount;
        });

    return Object.entries(totals)
        .map(([category, total]) => ({
            category,
            total
        }))
        .sort((a, b) => b.total - a.total);
}

// 13. REKOMENDASI PENGHEMATAN

function renderSavingTips() {

    const container = document.getElementById(
        "saving-tips"
    );

    const finance = calculateFinance();
    const categories = getCategoryTotals();

    let tips = [];

    if (transactions.length === 0) {

        tips.push({
            title: "Mulai pencatatan keuangan",
            text: "Catat pemasukan dan pengeluaran secara rutin agar kamu bisa mengetahui pola keuanganmu."
        });

    } else {

        if (finance.income === 0 && finance.expense > 0) {
            tips.push({
                title: "Lengkapi pemasukan",
                text: "Masukkan data pemasukan agar sistem bisa menghitung rasio pengeluaran."
            });
        }

        if (finance.income > 0) {

            const ratio = finance.expense / finance.income * 100;

            if (ratio > 80) {
                tips.push({
                    title: "Evaluasi anggaran",
                    text: "Pengeluaran lebih dari 80% pemasukan. Pertimbangkan mengurangi pengeluaran yang tidak mendesak."
                });
            } else if (ratio > 50) {
                tips.push({
                    title: "Perhatikan pengeluaran",
                    text: "Coba sisihkan sebagian pemasukan sebelum digunakan untuk kebutuhan lainnya."
                });
            } else {
                tips.push({
                    title: "Pertahankan kebiasaan baik",
                    text: "Pengeluaran masih di bawah 50% pemasukan. Pertimbangkan menyisihkan sebagian saldo untuk tabungan."
                });
            }
        }

        if (categories.length > 0) {
            const highest = categories[0];

            tips.push({
                title: "Evaluasi kategori " + highest.category,
                text: "Kategori ini memiliki total pengeluaran terbesar yaitu " + formatRupiah(highest.total) + ". Tinjau apakah masih ada pengeluaran yang bisa dikurangi."
            });
        }
    }

    container.innerHTML = tips.map(tip => `
        <div class="insight-item">
            <strong>✦ ${escapeHTML(tip.title)}</strong>
            <p>${escapeHTML(tip.text)}</p>
        </div>
    `).join("");
}

// 14. GRAFIK PEMASUKAN DAN PENGELUARAN

function updateCharts() {

    if (typeof Chart === "undefined") {
        return;
    }

    const months = [];
    const incomeData = [];
    const expenseData = [];

    for (let i = 5; i >= 0; i--) {

        const date = new Date();
        date.setDate(1);
        date.setMonth(date.getMonth() - i);

        const year = date.getFullYear();
        const month = date.getMonth();

        months.push(
            date.toLocaleDateString("id-ID", {
                month: "short",
                year: "2-digit"
            })
        );

        const monthTransactions = transactions.filter(item => {
            const transactionDate = new Date(item.date + "T00:00:00");

            return transactionDate.getFullYear() === year &&
                transactionDate.getMonth() === month;
        });

        incomeData.push(
            monthTransactions
                .filter(item => item.type === "income")
                .reduce((sum, item) => sum + item.amount, 0)
        );

        expenseData.push(
            monthTransactions
                .filter(item => item.type === "expense")
                .reduce((sum, item) => sum + item.amount, 0)
        );
    }

    const ctx = document.getElementById("financeChart");

    if (ctx) {

        if (financeChart) {
            financeChart.destroy();
        }

        financeChart = new Chart(ctx, {
            type: "bar",

            data: {
                labels: months,

                datasets: [
                    {
                        label: "Pemasukan",
                        data: incomeData,
                        backgroundColor: "#55d6a5",
                        borderRadius: 5
                    },
                    {
                        label: "Pengeluaran",
                        data: expenseData,
                        backgroundColor: "#f17f8c",
                        borderRadius: 5
                    }
                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        labels: {
                            color: "#aeb9c7",
                            font: {
                                family: "Inter"
                            }
                        }
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: "#8b98a9"
                        },
                        grid: {
                            display: false
                        }
                    },

                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: "#8b98a9",
                            callback: value => {
                                return "Rp" + new Intl.NumberFormat(
                                    "id-ID",
                                    { notation: "compact" }
                                ).format(value);
                            }
                        },
                        grid: {
                            color: "#273342"
                        }
                    }
                }
            }
        });
    }

    // GRAFIK KATEGORI

    const categoryCanvas = document.getElementById(
        "categoryChart"
    );

    if (categoryCanvas) {

        const categories = getCategoryTotals();

        if (categoryChart) {
            categoryChart.destroy();
        }

        categoryChart = new Chart(categoryCanvas, {
            type: "doughnut",

            data: {
                labels: categories.map(item => item.category),

                datasets: [{
                    data: categories.map(item => item.total),
                    backgroundColor: [
                        "#55d6a5",
                        "#f17f8c",
                        "#a78bfa",
                        "#60a5fa",
                        "#fbbf24",
                        "#fb923c",
                        "#94a3b8",
                        "#e879f9"
                    ],
                    borderWidth: 0
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom",
                        labels: {
                            color: "#aeb9c7",
                            padding: 15
                        }
                    }
                }
            }
        });
    }
}

// 15. NAVIGASI HALAMAN

function showPage(pageName) {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById(pageName).classList.add("active");

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );
    });

    const titles = {
        dashboard: "Dashboard",
        transactions: "Riwayat Transaksi",
        analysis: "Analisis Keuangan"
    };

    document.getElementById("page-title").textContent =
        titles[pageName];

    if (pageName === "analysis") {
        updateCharts();
    }
}

document.querySelectorAll(".nav-item").forEach(button => {

    button.addEventListener("click", function() {
        showPage(this.dataset.page);
    });

});

// 16. TANGGAL DASHBOARD

document.getElementById("today").textContent =
    new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

// 17. TUTUP MODAL KETIKA KLIK LUAR

document.getElementById("transaction-modal")
    .addEventListener("click", function(event) {

        if (event.target === this) {
            closeModal();
        }
    });

// 18. JALANKAN APLIKASI

updateDashboard();

console.log("FinSmart berhasil dijalankan!");
