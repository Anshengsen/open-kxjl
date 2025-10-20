document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('add-expense-form');
    const expenseTextInput = document.getElementById('expense-text');
    const expenseAmountInput = document.getElementById('expense-amount');
    const expenseDateInput = document.getElementById('expense-date');
    const expenseList = document.getElementById('expense-list');
    const totalExpensesDisplay = document.getElementById('total-expenses');
    const emptyMessage = document.getElementById('empty-message');
    
    const exportButton = document.getElementById('export-data');
    const importButton = document.getElementById('import-data');
    const importFile = document.getElementById('import-file');
    
    const LOCAL_STORAGE_KEY = 'expenseTrackerPro';

    let expenses = loadExpenses();

    function getTodayDateString() {
        return new Date().toISOString().slice(0, 10);
    }

    function loadExpenses() {
        const storedExpenses = localStorage.getItem(LOCAL_STORAGE_KEY);
        let parsedExpenses = [];
        try {
            parsedExpenses = storedExpenses ? JSON.parse(storedExpenses) : [];
        } catch (e) {
            console.error("无法解析本地存储数据:", e);
            return [];
        }

        // 数据迁移：为没有日期的旧数据添加日期
        return parsedExpenses.map(expense => {
            if (!expense.date) {
                // 用ID（时间戳）来近似一个日期
                return { ...expense, date: new Date(parseInt(expense.id)).toISOString().slice(0, 10) };
            }
            return expense;
        });
    }

    function saveExpenses() {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(expenses));
    }

    function renderExpenses() {
        expenseList.innerHTML = '';
        
        if (expenses.length === 0) {
            emptyMessage.style.display = 'block';
        } else {
            emptyMessage.style.display = 'none';
        }

        // 按日期排序 (新 -> 旧)
        expenses.sort((a, b) => new Date(b.date) - new Date(a.date) || parseInt(b.id) - parseInt(a.id));

        expenses.forEach(expense => {
            const li = document.createElement('li');
            
            const expenseDetails = document.createElement('div');
            expenseDetails.className = 'expense-details';

            const textSpan = document.createElement('span');
            textSpan.className = 'expense-text';
            textSpan.textContent = expense.text;

            const dateSpan = document.createElement('span');
            dateSpan.className = 'expense-date';
            dateSpan.textContent = expense.date;

            expenseDetails.appendChild(textSpan);
            expenseDetails.appendChild(dateSpan);

            const expenseInfo = document.createElement('div');
            expenseInfo.className = 'expense-info';

            const amountSpan = document.createElement('span');
            amountSpan.textContent = `¥${expense.amount.toFixed(2)}`;
            amountSpan.className = 'expense-amount';
            
            const deleteBtn = document.createElement('button');
            deleteBtn.innerHTML = '&times;';
            deleteBtn.className = 'delete-btn';
            deleteBtn.title = '删除此项';
            deleteBtn.addEventListener('click', () => {
                removeExpense(expense.id);
            });

            expenseInfo.appendChild(amountSpan);
            expenseInfo.appendChild(deleteBtn);

            li.appendChild(expenseDetails);
            li.appendChild(expenseInfo);
            expenseList.appendChild(li);
        });
        
        updateTotal();
        saveExpenses();
    }
    
    function updateTotal() {
        const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
        totalExpensesDisplay.textContent = `¥${total.toFixed(2)}`;
    }

    function addExpense(text, amount, date) {
        if (text.trim() === '' || isNaN(amount) || amount <= 0 || !date) {
            alert('请输入有效的说明、正数金额和日期。');
            return;
        }

        const newExpense = {
            id: Date.now().toString(),
            text,
            amount: parseFloat(amount),
            date
        };

        expenses.push(newExpense);
        renderExpenses();
    }

    function removeExpense(id) {
        expenses = expenses.filter(expense => expense.id !== id);
        renderExpenses();
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        addExpense(expenseTextInput.value, expenseAmountInput.value, expenseDateInput.value);
        
        form.reset();
        expenseDateInput.value = getTodayDateString();
        expenseTextInput.focus();
    });

    function exportData() {
        if (expenses.length === 0) {
            alert("没有数据可以导出。");
            return;
        }
        const dataStr = JSON.stringify(expenses, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `expenses-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function importData(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                if (!Array.isArray(importedData)) throw new Error("文件格式不正确。");
                
                const confirmed = confirm(`您确定要导入 ${importedData.length} 条记录吗？这将覆盖当前所有数据。`);
                if (confirmed) {
                    expenses = importedData.map(item => ({
                        ...item,
                        id: item.id || Date.now().toString(),
                        amount: parseFloat(item.amount) || 0,
                    }));
                    renderExpenses();
                    alert(`成功导入 ${expenses.length} 条记录！`);
                }
            } catch (error) {
                alert(`导入失败：${error.message}`);
            } finally {
                importFile.value = '';
            }
        };
        reader.readAsText(file);
    }
    
    exportButton.addEventListener('click', exportData);
    importButton.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', importData);

    // 初始化
    expenseDateInput.value = getTodayDateString();
    renderExpenses();
});