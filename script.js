let records = [];
    let storageAvailable = true;
    const STORAGE_KEY = 'maintenance_planner_data_final';
    const form = document.getElementById('maintenanceForm');
    const tableBody = document.getElementById('tableBody');
    const emptyState = document.getElementById('emptyState');
    const recordCount = document.getElementById('recordCount');
    const notification = document.getElementById('notification');

    function showNotification(message, isError = false) {
        notification.textContent = message;
        notification.className = isError ? 'error' : '';
        notification.style.display = 'flex';
        
        setTimeout(() => {
            notification.style.display = 'none';
        }, 3000);
    }

    function loadRecords() {
        try {
            // Проверка доступности localStorage
            const testKey = '__test__';
            localStorage.setItem(testKey, testKey);
            localStorage.removeItem(testKey);
            
            const data = localStorage.getItem(STORAGE_KEY);
            records = data ? JSON.parse(data) : [];
        } catch (e) {
            storageAvailable = false;
            records = [];
            console.warn('LocalStorage недоступен. Данные будут храниться только до обновления страницы.');
        }
    }

    function saveRecords() {
        if (storageAvailable) {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
            } catch (e) {
                console.error('Ошибка сохранения в LocalStorage:', e);
            }
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        loadRecords();
        renderTable();
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault(); // Предотвращаем перезагрузку страницы
        
        const equipName = document.getElementById('equipName').value.trim();
        const lastDate = document.getElementById('lastDate').value;
        const intervalInput = document.getElementById('interval').value;
        const interval = parseInt(intervalInput, 10);
        const responsible = document.getElementById('responsible').value.trim();
        const comment = document.getElementById('comment').value.trim();

        // Валидация
        if (!equipName || !lastDate || isNaN(interval) || interval <= 0 || !responsible) {
            showNotification('⚠️ Заполните все обязательные поля корректно!', true);
            return;
        }

        const newRecord = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            equipName,
            lastDate,
            interval,
            responsible,
            comment
        };

        // Добавляем запись
        records.push(newRecord);
        saveRecords();
        
        // Очищаем форму и обновляем таблицу
        form.reset();
        renderTable();
        
        showNotification('✅ Запись успешно добавлена в журнал!');
    });

    function deleteRecord(id) {
        if (confirm('Удалить эту запись из журнала?')) {
            records = records.filter(record => record.id !== id);
            saveRecords();
            renderTable();
            showNotification('🗑️ Запись удалена');
        }
    }
    
    // Делаем функцию доступной глобально для onclick в HTML
    window.deleteRecord = deleteRecord;

    function calculateMaintenanceStatus(lastDateStr, intervalDays) {
        const [year, month, day] = lastDateStr.split('-').map(Number);
        const lastDate = new Date(year, month - 1, day);

        const nextDate = new Date(lastDate);
        nextDate.setDate(lastDate.getDate() + intervalDays);

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const nextDateMidnight = new Date(nextDate);
        nextDateMidnight.setHours(0, 0, 0, 0);

        const diffTime = nextDateMidnight - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let status = '';
        let statusClass = '';

        if (diffDays < 0) {
            status = 'Просрочено';
            statusClass = 'status-overdue';
        } else if (diffDays >= 0 && diffDays <= 7) {
            status = 'Скоро требуется';
            statusClass = 'status-soon';
        } else {
            status = 'В норме';
            statusClass = 'status-ok';
        }

        const nextDateDisplay = nextDate.toLocaleDateString('ru-RU');
        const lastDateDisplay = lastDate.toLocaleDateString('ru-RU');

        return {
            nextDateDisplay,
            lastDateDisplay,
            status,
            statusClass
        };
    }

    function renderTable() {
        tableBody.innerHTML = '';
        
        // Обновляем счетчик
        recordCount.textContent = `(${records.length} ${getRecordWord(records.length)})`;

        if (!records || records.length === 0) {
            emptyState.style.display = 'block';
            return;
        }
        
        emptyState.style.display = 'none';

        records.forEach(record => {
            const { nextDateDisplay, lastDateDisplay, status, statusClass } = 
                calculateMaintenanceStatus(record.lastDate, record.interval);

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>
                    <span class="equip-name">${escapeHtml(record.equipName)}</span>
                    ${record.comment ? `<span class="equip-comment">${escapeHtml(record.comment)}</span>` : ''}
                </td>
                <td style="color: var(--text-secondary);">${lastDateDisplay}</td>
                <td style="font-weight: 700;">${record.interval} дн.</td>
                <td style="font-weight: 700; color: var(--text-primary);">${nextDateDisplay}</td>
                <td>${escapeHtml(record.responsible)}</td>
                <td><span class="status-badge ${statusClass}">${status}</span></td>
                <td style="text-align: right;">
                    <button class="btn-delete" onclick="deleteRecord('${record.id}')" title="Удалить">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }

    function getRecordWord(count) {
        if (count % 10 === 1 && count % 100 !== 11) return 'запись';
        if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) return 'записи';
        return 'записей';
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
