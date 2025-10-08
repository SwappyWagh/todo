class TodoApp {
    constructor() {
        this.tasks = this.loadTasks();
        this.taskIdCounter = this.getNextTaskId();
        this.aiSettings = this.loadAISettings();
        this.init();
    }

    init() {
        this.bindEvents();
        this.render();
        this.updateTaskCounter();
        this.initializeSettings();
    }

    bindEvents() {
        const addTaskBtn = document.getElementById('add-task-btn');
        const newTaskInput = document.getElementById('new-task-input');
        const settingsBtn = document.getElementById('settings-btn');
        const closeSettingsBtn = document.getElementById('close-settings-btn');
        const testConnectionBtn = document.getElementById('test-connection-btn');
        const saveSettingsBtn = document.getElementById('save-settings-btn');
        const settingsOverlay = document.getElementById('settings-overlay');

        addTaskBtn.addEventListener('click', () => this.addTask());
        newTaskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addTask();
            }
        });

        // Settings panel events
        settingsBtn.addEventListener('click', () => this.openSettings());
        closeSettingsBtn.addEventListener('click', () => this.closeSettings());
        settingsOverlay.addEventListener('click', (e) => {
            if (e.target === settingsOverlay) {
                this.closeSettings();
            }
        });
        testConnectionBtn.addEventListener('click', () => this.testAIConnection());
        saveSettingsBtn.addEventListener('click', () => this.saveAISettings());

        // Close settings with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && settingsOverlay.classList.contains('active')) {
                this.closeSettings();
            }
        });
    }

    addTask() {
        const input = document.getElementById('new-task-input');
        const taskText = input.value.trim();

        if (taskText === '') {
            input.focus();
            return;
        }

        const newTask = {
            id: this.taskIdCounter++,
            text: taskText,
            completed: false,
            subtasks: []
        };

        this.tasks.push(newTask);
        input.value = '';
        this.saveTasks();
        this.render();
        this.updateTaskCounter();
    }

    addSubtask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const subtaskText = prompt('Enter subtask:');
        if (subtaskText && subtaskText.trim()) {
            const newSubtask = {
                id: this.taskIdCounter++,
                text: subtaskText.trim(),
                completed: false
            };
            task.subtasks.push(newSubtask);
            this.saveTasks();
            this.render();
            this.updateTaskCounter();
        }
    }

    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            // If task is completed, mark all subtasks as completed
            if (task.completed) {
                task.subtasks.forEach(subtask => subtask.completed = true);
            }
            this.saveTasks();
            this.render();
            this.updateTaskCounter();
        }
    }

    toggleSubtask(taskId, subtaskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            const subtask = task.subtasks.find(s => s.id === subtaskId);
            if (subtask) {
                subtask.completed = !subtask.completed;
                // If all subtasks are completed, mark main task as completed
                if (task.subtasks.every(s => s.completed) && task.subtasks.length > 0) {
                    task.completed = true;
                }
                // If any subtask is uncompleted, mark main task as uncompleted
                else if (task.subtasks.some(s => !s.completed)) {
                    task.completed = false;
                }
                this.saveTasks();
                this.render();
                this.updateTaskCounter();
            }
        }
    }

    deleteTask(taskId) {
        if (confirm('Are you sure you want to delete this task and all its subtasks?')) {
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            this.saveTasks();
            this.render();
            this.updateTaskCounter();
        }
    }

    deleteSubtask(taskId, subtaskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
            this.saveTasks();
            this.render();
            this.updateTaskCounter();
        }
    }

    updateTaskText(taskId, newText) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.text = newText;
            this.saveTasks();
        }
    }

    updateSubtaskText(taskId, subtaskId, newText) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            const subtask = task.subtasks.find(s => s.id === subtaskId);
            if (subtask) {
                subtask.text = newText;
                this.saveTasks();
            }
        }
    }

    render() {
        const container = document.getElementById('tasks-container');
        const emptyState = document.getElementById('empty-state');

        if (this.tasks.length === 0) {
            container.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';

        container.innerHTML = this.tasks.map(task => {
            const hasSubtasks = task.subtasks.length > 0;
            return `
                <div class="task-item ${hasSubtasks ? 'has-subtasks' : ''}">
                    <div class="task-header">
                        <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
                             onclick="todoApp.toggleTask(${task.id})"></div>
                        <input type="text" 
                               class="task-text ${task.completed ? 'completed' : ''}" 
                               value="${this.escapeHtml(task.text)}"
                               onblur="todoApp.updateTaskText(${task.id}, this.value)"
                               onkeypress="if(event.key==='Enter') this.blur()">
                        <div class="task-actions">
                            <button class="plan-for-me-btn" 
                                    onclick="todoApp.generateAISubtasks(${task.id})"
                                    title="Plan for Me - AI generated subtasks"
                                    ${!this.isAIConfigured() ? 'disabled' : ''}>
                                <i class="fas fa-magic"></i>
                                <div class="loading-spinner"></div>
                            </button>
                            <button class="add-subtask-btn" 
                                    onclick="todoApp.showSubtaskInput(${task.id})"
                                    title="Add subtask">
                                <i class="fas fa-plus"></i>
                            </button>
                            <button class="delete-task-btn" 
                                    onclick="todoApp.deleteTask(${task.id})"
                                    title="Delete task">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    </div>
                    ${hasSubtasks || this.hasSubtaskInput(task.id) ? this.renderSubtasksContainer(task) : ''}
                </div>
            `;
        }).join('');
    }

    renderSubtasksContainer(task) {
        const subtasksHtml = task.subtasks.map(subtask => `
            <div class="subtask-item">
                <div class="subtask-checkbox ${subtask.completed ? 'checked' : ''}" 
                     onclick="todoApp.toggleSubtask(${task.id}, ${subtask.id})"></div>
                <input type="text" 
                       class="subtask-text ${subtask.completed ? 'completed' : ''}" 
                       value="${this.escapeHtml(subtask.text)}"
                       onblur="todoApp.updateSubtaskText(${task.id}, ${subtask.id}, this.value)"
                       onkeypress="if(event.key==='Enter') this.blur()">
                <button class="delete-subtask-btn" 
                        onclick="todoApp.deleteSubtask(${task.id}, ${subtask.id})"
                        title="Delete subtask">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `).join('');

        const subtaskInputHtml = this.hasSubtaskInput(task.id) ? `
            <input type="text" 
                   class="add-subtask-input" 
                   id="subtask-input-${task.id}"
                   placeholder="Enter subtask and press Enter..."
                   onkeypress="todoApp.handleSubtaskInput(event, ${task.id})"
                   onblur="todoApp.hideSubtaskInput(${task.id})">
        ` : '';

        return `
            <div class="subtasks-container">
                ${subtasksHtml}
                ${subtaskInputHtml}
            </div>
        `;
    }

    showSubtaskInput(taskId) {
        this.activeSubtaskInput = taskId;
        this.render();
        // Focus the input after render
        setTimeout(() => {
            const input = document.getElementById(`subtask-input-${taskId}`);
            if (input) {
                input.focus();
            }
        }, 50);
    }

    hideSubtaskInput(taskId) {
        if (this.activeSubtaskInput === taskId) {
            this.activeSubtaskInput = null;
            this.render();
        }
    }

    hasSubtaskInput(taskId) {
        return this.activeSubtaskInput === taskId;
    }

    handleSubtaskInput(event, taskId) {
        if (event.key === 'Enter') {
            const input = event.target;
            const text = input.value.trim();
            
            if (text) {
                const task = this.tasks.find(t => t.id === taskId);
                if (task) {
                    const newSubtask = {
                        id: this.taskIdCounter++,
                        text: text,
                        completed: false
                    };
                    task.subtasks.push(newSubtask);
                    this.saveTasks();
                }
            }
            
            this.activeSubtaskInput = null;
            this.render();
            this.updateTaskCounter();
        }
    }

    updateTaskCounter() {
        const totalTasks = this.tasks.length;
        const totalSubtasks = this.tasks.reduce((sum, task) => sum + task.subtasks.length, 0);
        const completedTasks = this.tasks.filter(task => task.completed).length;
        const completedSubtasks = this.tasks.reduce((sum, task) => 
            sum + task.subtasks.filter(subtask => subtask.completed).length, 0);

        let counter = document.querySelector('.task-counter');
        if (!counter) {
            counter = document.createElement('div');
            counter.className = 'task-counter';
            document.body.appendChild(counter);
        }

        const totalItems = totalTasks + totalSubtasks;
        const completedItems = completedTasks + completedSubtasks;

        if (totalItems === 0) {
            counter.style.display = 'none';
        } else {
            counter.style.display = 'block';
            counter.innerHTML = `
                <div>Tasks: ${completedTasks}/${totalTasks}</div>
                <div>Total Items: ${completedItems}/${totalItems}</div>
            `;
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveTasks() {
        localStorage.setItem('todoApp_tasks', JSON.stringify(this.tasks));
        localStorage.setItem('todoApp_taskIdCounter', this.taskIdCounter.toString());
    }

    loadTasks() {
        const saved = localStorage.getItem('todoApp_tasks');
        return saved ? JSON.parse(saved) : [];
    }

    getNextTaskId() {
        const saved = localStorage.getItem('todoApp_taskIdCounter');
        return saved ? parseInt(saved) : 1;
    }

    // AI Settings Methods
    initializeSettings() {
        if (this.aiSettings.endpoint) {
            document.getElementById('ai-endpoint').value = this.aiSettings.endpoint;
        }
        if (this.aiSettings.apiKey) {
            document.getElementById('ai-api-key').value = this.aiSettings.apiKey;
        }
        if (this.aiSettings.model) {
            document.getElementById('ai-model').value = this.aiSettings.model;
        }
    }

    openSettings() {
        const overlay = document.getElementById('settings-overlay');
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    closeSettings() {
        const overlay = document.getElementById('settings-overlay');
        overlay.classList.remove('active');
        document.body.style.overflow = 'auto';
        
        // Clear connection status
        const status = document.getElementById('connection-status');
        status.className = 'connection-status';
        status.style.display = 'none';
    }

    isAIConfigured() {
        return this.aiSettings.endpoint && 
               this.aiSettings.apiKey && 
               this.aiSettings.model;
    }

    async testAIConnection() {
        const endpoint = document.getElementById('ai-endpoint').value.trim();
        const apiKey = document.getElementById('ai-api-key').value.trim();
        const model = document.getElementById('ai-model').value.trim();
        const status = document.getElementById('connection-status');

        if (!endpoint || !apiKey || !model) {
            status.className = 'connection-status error';
            status.textContent = 'Please fill in all fields';
            status.style.display = 'block';
            return;
        }

        status.className = 'connection-status testing';
        status.textContent = 'Testing connection...';
        status.style.display = 'block';

        try {
            const response = await this.callAIAPI(endpoint, apiKey, model, 'Hello, this is a connection test.');
            
            if (response) {
                status.className = 'connection-status success';
                status.textContent = '✓ Connection successful! AI is ready to help plan your tasks.';
            } else {
                throw new Error('Empty response from AI');
            }
        } catch (error) {
            console.error('AI Connection test failed:', error);
            status.className = 'connection-status error';
            status.textContent = `✗ Connection failed: ${error.message}`;
        }
    }

    saveAISettings() {
        const endpoint = document.getElementById('ai-endpoint').value.trim();
        const apiKey = document.getElementById('ai-api-key').value.trim();
        const model = document.getElementById('ai-model').value.trim();

        if (!endpoint || !apiKey || !model) {
            alert('Please fill in all required fields');
            return;
        }

        this.aiSettings = {
            endpoint: endpoint,
            apiKey: apiKey,
            model: model
        };

        this.saveAISettingsToStorage();
        this.render(); // Re-render to enable/disable Plan for Me buttons
        this.closeSettings();
        
        // Show success message
        const notification = this.showNotification('AI settings saved successfully!', 'success');
        setTimeout(() => notification.remove(), 3000);
    }

    async generateAISubtasks(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        if (!this.isAIConfigured()) {
            alert('Please configure AI settings first. Click the settings button in the bottom left.');
            this.openSettings();
            return;
        }

        const button = document.querySelector(`[onclick="todoApp.generateAISubtasks(${taskId})"]`);
        const originalContent = button.innerHTML;
        
        // Show loading state
        button.classList.add('loading');
        button.disabled = true;

        try {
            const prompt = `Break down this task into 3-7 actionable subtasks: "${task.text}"

Please respond with ONLY a JSON array of strings, where each string is a concise subtask. Example format:
["First subtask", "Second subtask", "Third subtask"]

Keep subtasks:
- Specific and actionable
- In logical order
- Clear and concise
- Realistic to complete`;

            const response = await this.callAIAPI(
                this.aiSettings.endpoint,
                this.aiSettings.apiKey,
                this.aiSettings.model,
                prompt
            );

            if (response) {
                const subtasks = this.parseAIResponse(response);
                if (subtasks && subtasks.length > 0) {
                    // Add subtasks to the task
                    subtasks.forEach(subtaskText => {
                        const newSubtask = {
                            id: this.taskIdCounter++,
                            text: subtaskText,
                            completed: false
                        };
                        task.subtasks.push(newSubtask);
                    });

                    this.saveTasks();
                    this.render();
                    this.updateTaskCounter();

                    // Show success notification
                    const notification = this.showNotification(
                        `✨ Generated ${subtasks.length} subtasks for "${task.text}"`, 
                        'success'
                    );
                    setTimeout(() => notification.remove(), 4000);
                } else {
                    throw new Error('AI returned invalid response format');
                }
            } else {
                throw new Error('No response from AI');
            }
        } catch (error) {
            console.error('AI subtask generation failed:', error);
            const notification = this.showNotification(
                `Failed to generate subtasks: ${error.message}`, 
                'error'
            );
            setTimeout(() => notification.remove(), 5000);
        } finally {
            // Reset button state
            button.classList.remove('loading');
            button.disabled = false;
            button.innerHTML = originalContent;
        }
    }

    async callAIAPI(endpoint, apiKey, model, prompt) {
        let apiUrl = endpoint.trim();
        
        // Remove trailing slash for consistent processing
        if (apiUrl.endsWith('/')) {
            apiUrl = apiUrl.slice(0, -1);
        }

        const headers = {
            'Content-Type': 'application/json'
        };

        // Detect endpoint type and construct URL accordingly
        if (apiUrl.includes('openai.azure.com')) {
            // Azure OpenAI Service format
            if (!apiUrl.includes('/chat/completions')) {
                apiUrl += `/openai/deployments/${model}/chat/completions?api-version=2024-02-01`;
            }
            headers['api-key'] = apiKey;
        } else if (apiUrl.includes('.ai.azure.com') || apiUrl.includes('inference.ai.azure.com')) {
            // Azure AI Foundry / Azure AI Studio format
            if (!apiUrl.includes('/chat/completions')) {
                // Handle different Azure AI Foundry endpoint formats
                if (apiUrl.includes('/v1')) {
                    apiUrl += '/chat/completions';
                } else {
                    apiUrl += '/v1/chat/completions';
                }
            }
            headers['Authorization'] = `Bearer ${apiKey}`;
        } else if (apiUrl.includes('models.ai.azure.com')) {
            // Azure AI Model Inference format
            if (!apiUrl.includes('/chat/completions')) {
                apiUrl += '/chat/completions';
            }
            headers['Authorization'] = `Bearer ${apiKey}`;
        } else {
            // Generic OpenAI-compatible format
            if (!apiUrl.includes('/chat/completions')) {
                apiUrl += '/v1/chat/completions';
            }
            headers['Authorization'] = `Bearer ${apiKey}`;
        }

        const requestBody = {
            messages: [
                {
                    role: 'system',
                    content: 'You are a helpful task planning assistant. Always respond with valid JSON arrays when asked to break down tasks into subtasks.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 500,
            temperature: 0.7
        };

        // Add model parameter for most endpoints (Azure OpenAI Service uses deployment in URL)
        if (!apiUrl.includes('openai.azure.com') || apiUrl.includes('models.ai.azure.com')) {
            requestBody.model = model;
        }

        console.log('Making API call to:', apiUrl);
        console.log('Request headers:', { ...headers, 'Authorization': headers['Authorization'] ? '[REDACTED]' : undefined, 'api-key': headers['api-key'] ? '[REDACTED]' : undefined });
        console.log('Request body:', { ...requestBody, messages: requestBody.messages.map(m => ({ ...m, content: m.content.length > 50 ? m.content.substring(0, 50) + '...' : m.content })) });

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            let errorMessage = errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`;
            
            // Provide more helpful error messages
            if (response.status === 404) {
                errorMessage = 'Resource not found. Please check your endpoint URL format:\n' +
                             '• Azure AI Foundry: https://your-project.inference.ai.azure.com\n' +
                             '• Azure OpenAI: https://your-resource.openai.azure.com';
            } else if (response.status === 401) {
                errorMessage = 'Authentication failed. Please check your API key.';
            } else if (response.status === 403) {
                errorMessage = 'Access forbidden. Verify your API key has the correct permissions.';
            } else if (response.status === 429) {
                errorMessage = 'Rate limit exceeded. Please try again later.';
            }
            
            throw new Error(errorMessage);
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content || '';
    }

    parseAIResponse(response) {
        try {
            // Remove any markdown formatting
            let cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
            
            // Try to find JSON array in the response
            const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                cleaned = jsonMatch[0];
            }

            const subtasks = JSON.parse(cleaned);
            
            if (Array.isArray(subtasks)) {
                return subtasks
                    .filter(task => typeof task === 'string' && task.trim().length > 0)
                    .map(task => task.trim())
                    .slice(0, 10); // Limit to 10 subtasks max
            }
        } catch (error) {
            console.error('Failed to parse AI response:', error);
            console.log('Raw response:', response);
        }
        return null;
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            padding: 16px 20px;
            border-radius: 8px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
            z-index: 1001;
            max-width: 350px;
            font-size: 14px;
            font-weight: 500;
            animation: slideInRight 0.3s ease-out;
        `;
        notification.textContent = message;
        
        // Add animation styles if not already present
        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(notification);
        return notification;
    }

    saveAISettingsToStorage() {
        // Use a simple encryption for storage (base64 encoding for basic obfuscation)
        const encrypted = btoa(JSON.stringify(this.aiSettings));
        localStorage.setItem('todoApp_aiSettings', encrypted);
    }

    loadAISettings() {
        try {
            const encrypted = localStorage.getItem('todoApp_aiSettings');
            if (encrypted) {
                const decrypted = atob(encrypted);
                return JSON.parse(decrypted);
            }
        } catch (error) {
            console.error('Failed to load AI settings:', error);
        }
        return {
            endpoint: '',
            apiKey: '',
            model: 'gpt-4o-mini'
        };
    }
}

// Initialize the app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.todoApp = new TodoApp();
});

// Auto-save every 30 seconds as backup
setInterval(() => {
    if (window.todoApp) {
        window.todoApp.saveTasks();
    }
}, 30000);