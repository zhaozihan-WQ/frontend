
const API_BASE_URL = "http://localhost:8000"; // 如果是本地运行后端
let currentTaskId = null;
const IS_DEBUG_MODE = true; // true: 模拟测试模式；false: 连接真实后端模式
// ================= 1. 全局变量 =================
const fileInput = document.getElementById('fileInput');
const fileList = document.getElementById('fileList');
const summaryText = document.getElementById('summaryText');
const successInfo = document.getElementById('successInfo');
const btnClearFiles = document.getElementById('btnClearFiles');

const tplInput = document.getElementById('tplInput');
const tplFileList = document.getElementById('tplFileList');
const tplSuccessInfo = document.getElementById('tplSuccessInfo');
const tplSummaryText = document.getElementById('tplSummaryText');
const btnClearTpl = document.getElementById('btnClearTpl');

const chatInput = document.getElementById('chatInput');
const chatDisplay = document.getElementById('chatDisplay');
const btnResetChat = document.getElementById('btnResetChat');
const sendBtn = document.getElementById('sendBtn');

const kanbanViewer = document.getElementById('kanbanViewer');
const btnOriginal = document.getElementById('btnOriginal');
const btnResults = document.getElementById('btnResults');
const btnNewExport = document.getElementById('btnNewExport');

const kanbanFooter = document.getElementById('kanbanFooter'); // 新增引用
let myFiles = [];
let myTplFiles = [];
let currentView = 'original';
let selectedFile = null;
// ================= 2. 初始化与占位符 [cite: 14, 17] =================
window.addEventListener('DOMContentLoaded', () => {
    chatDisplay.innerHTML = ''; 
    appendMessage('ai', '您好！我是 A23 助手。请上传文档和模板，我将为您自动完成填表工作。');
    
    showEmptyPlaceholder();
    showEmptyTplPlaceholder();
    updateKanban();
});

function showEmptyPlaceholder() {
    successInfo.classList.remove('hidden');
    summaryText.innerHTML = `<i class="fas fa-cloud-upload-alt" style="color:#999"></i> <span style="color:#999">请上传文档</span>`;
}

function showEmptyTplPlaceholder() {
    tplSuccessInfo.classList.remove('hidden');
    tplSummaryText.innerHTML = `<i class="fas fa-cloud-upload-alt" style="color:#999"></i> <span style="color:#999">请上传模板</span>`;
}

// ================= 3. 资源管理 =================
fileInput.addEventListener('change', async (e) => {
    const selected = Array.from(e.target.files);
    if (selected.length === 0) return;

    const progressSection = document.getElementById('progressSection');
    progressSection.classList.remove('hidden');
    successInfo.classList.add('hidden');

    if (IS_DEBUG_MODE) {
        // --- 模式 A：模拟测试 (不依赖后端) ---
        simulateProgress('progressBar', 'percentText', () => {
            progressSection.classList.add('hidden');
            myFiles = [...myFiles, ...selected];
            renderFiles(); 
            // 移除修改 currentView 的代码，让它保持默认的 'original'
            updateKanban();
        });
    } else {
        // --- 模式 B：实战对接 (连接后端接口)  ---
        const formData = new FormData();
        selected.forEach(file => formData.append('files', file));

        try {
            const response = await fetch(`${API_BASE_URL}/v1/parsing/ingest`, {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            currentTaskId = data.task_id; // 持久化关键 ID [cite: 280]
            pollUploadStatus(currentTaskId, selected); 
        } catch (error) {
            console.error("上传失败:", error);
            alert("连接后端失败，请在 script.js 顶部将 IS_DEBUG_MODE 设为 true 以开启模拟模式");
            progressSection.classList.add('hidden');
        }
    }
});

function renderFiles() {
    fileList.innerHTML = '';
    myFiles.forEach((file, index) => {
        const li = document.createElement('li');
        const isActive = selectedFile === file ? 'active-file' : '';
        li.className = `file-item ${isActive}`;
        li.innerHTML = `
            <div class="file-info" onclick="selectFileForPreview(${index}, 'res')">
                <i class="far fa-file-alt"></i> <b>${file.name}</b>
            </div>
            <button class="btn-del" onclick="deleteFile(${index})"><i class="fas fa-trash-alt"></i></button>`;
        fileList.appendChild(li);
    });
    if (myFiles.length > 0) {
        successInfo.classList.remove('hidden');
        summaryText.innerHTML = `<i class="fas fa-check-circle" style="color:#52c41a"></i> 上传成功，共 ${myFiles.length} 个文件`;
    } else {
        showEmptyPlaceholder();
    }
    updateKanban();
}


function deleteFile(idx) {
    myFiles.splice(idx, 1);
    renderFiles();
}

btnClearFiles.addEventListener('click', () => {
    if (myFiles.length === 0) return alert("当前没有可清空的文件");
    if (confirm("确定要清空所有资源文件吗？")) {
        myFiles = [];
        renderFiles();
    }
});

// ================= 4. 模板配置 =================
tplInput.addEventListener('change', (e) => {
    if (myTplFiles.length >= 1) return alert("仅支持单文件模板");
    const selected = Array.from(e.target.files);
    if (selected.length > 0) {
        // 显示模板进度条
        const tplProgressSection = document.getElementById('tplProgressSection');
        const tplProgressBar = document.getElementById('tplProgressBar');
        const tplPercentText = document.getElementById('tplPercentText');
        
        tplProgressSection.classList.remove('hidden');
        tplSuccessInfo.classList.add('hidden');

        let progress = 0;
        const timer = setInterval(() => {
            progress += Math.floor(Math.random() * 25) + 5;
            if (progress >= 100) {
                progress = 100;
                clearInterval(timer);
                
                setTimeout(() => {
                    tplProgressSection.classList.add('hidden');
                    myTplFiles = [selected[0]];
                    renderTplFiles();
                    tplInput.value = '';
                }, 500);
            }
            tplProgressBar.style.width = progress + '%';
            tplPercentText.innerText = progress + '%';
        }, 100);
    }
});

function renderTplFiles() {
    tplFileList.innerHTML = '';
    myTplFiles.forEach((file, index) => {
        const li = document.createElement('li');
        const isActive = selectedFile === file ? 'active-file' : '';
        li.className = `file-item ${isActive}`;
        li.innerHTML = `
            <div class="file-info" onclick="selectFileForPreview(${index}, 'tpl')">
                <i class="far fa-file-code"></i> <b>${file.name}</b>
            </div>
            <button class="btn-del" onclick="deleteTplFile(${index})"><i class="fas fa-trash-alt"></i></button>`;
        tplFileList.appendChild(li);
    });
    if (myTplFiles.length > 0) {
        tplSuccessInfo.classList.remove('hidden');
        tplSummaryText.innerHTML = `<i class="fas fa-check-circle" style="color:#52c41a"></i> 模板已就绪`;
    } else {
        showEmptyTplPlaceholder();
    }
    updateKanban();
}

function deleteTplFile(idx) {
    myTplFiles.splice(idx, 1);
    renderTplFiles();
}

btnClearTpl.addEventListener('click', () => {
    if (myTplFiles.length === 0) return alert("当前没有可清空的模板");
    if (confirm("确定要清空模板文件吗？")) {
        myTplFiles = [];
        renderTplFiles();
    }
});

// ================= 5. AI 指挥中心 [cite: 5, 15, 16] =================
function appendMessage(role, text) {
    const msgRow = document.createElement('div');
    msgRow.className = `msg-row ${role}`;
    // 获取头像 HTML
    const avatar = `<div class="avatar"><i class="fas fa-${role === 'ai' ? 'robot' : 'user'}"></i></div>`;
    // 核心逻辑：
    // AI 角色：头像在前 (左)，气泡在后 (右)
    // 用户角色：气泡在前 (左)，头像在后 (右)
    msgRow.innerHTML = role === 'ai' ? 
        `${avatar}<div class="bubble">${text}</div>` : 
        `<div class="bubble">${text}</div>${avatar}`;
    
    chatDisplay.appendChild(msgRow);
    chatDisplay.scrollTop = chatDisplay.scrollHeight; // 自动滚动到底部
}

/**
 * 处理发送消息逻辑 [cite: 23-26]
 */
// 修改 script.js 中的 handleSendMessage 函数 [cite: 23-26]
async function handleSendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    // 检查是否上传了文件 [cite: 26]
    if (!currentTaskId && !IS_DEBUG_MODE && myFiles.length === 0) {
        appendMessage('ai', '请先在左侧上传文档，以便我能为您分析内容。');
        return;
    }

    appendMessage('user', text);
    chatInput.value = '';
    chatInput.style.height = 'auto';

    if (IS_DEBUG_MODE) {
        // --- 模拟 AI 响应 ---
        setTimeout(() => {
            appendMessage('ai', '请检查右侧填充完成的Excel预览，高亮部分为新增。 [cite: 77]');
            // 模拟唤醒看板
            btnResults.click(); 
        }, 1000);
    } else {
        // --- 真实后端执行动作 [cite: 167] ---
        handleExecuteAction(text); 
    }
}

sendBtn.addEventListener('click', handleSendMessage);

chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault(); 
        handleSendMessage();
    }
});

chatInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
});

btnResetChat.addEventListener('click', () => {
    if (confirm("确定要重置对话记录吗？")) {
        chatDisplay.innerHTML = '';
        appendMessage('ai', '您好！我是 A23 助手。请上传文档和模板，我将为您自动完成填表工作。');
        chatInput.value = '';
        chatInput.style.height = 'auto';
    }
});

/**
 * 获取原始文档预览内容 [cite: 10, 11]
 */


/**
 * 获取填写成果表格数据 [cite: 42, 43, 164]
 */
async function fetchResultTableContent() {
    if (IS_DEBUG_MODE) {
        // 模拟手册中的“成果预览”表格 [cite: 73-93]
        return `
            <div class="table-container">
                <h4>填写成果预览</h4>
                <table class="result-table">
                    <thead><tr><th>字段</th><th>值</th></tr></thead>
                    <tbody>
                        <tr><td>总人口</td><td class="highlight">12345</td></tr>
                        <tr><td>粮食产量</td><td class="highlight">67890</td></tr>
                        <tr><td>合同金额</td><td class="highlight">¥50000</td></tr>
                    </tbody>
                </table>
            </div>`;
    }

    try {
        // 调用手册规定的结果获取接口 
        const res = await fetch(`${API_BASE_URL}/v1/parsing/result/${currentTaskId}`);
        const result = await res.json();
        // 渲染后端返回的 Markdown 或 结构化 HTML [cite: 165]
        return `<div class="markdown-body">${result.markdown}</div>`;
    } catch (err) {
        return `<p style="color:red">无法获取成果数据：后端未响应</p>`;
    }
}

// ================= 6. 看板联动 [cite: 10, 11] =================
/**
 * 获取原始文档预览内容 [cite: 10, 11]
 */
/**
 * 获取原始文档预览内容 [cite: 10, 31]
 * 核心逻辑：优先展示用户点击选中的文件，若无选中则展示最后上传的文件
 */
async function fetchOriginalDocContent() {
    if (IS_DEBUG_MODE) {
        // 【关键修改】：使用 selectedFile 变量，实现点击联动
        const target = selectedFile || myFiles[myFiles.length - 1] || myTplFiles[0];
        
        return target ? 
            `<div class="preview-content">
                <h4>${target.name} 原件预览</h4>
                <p>[本地模拟渲染：PDF 页面 1/5]</p>
                <div class="pdf-sim"></div>
            </div>` : 
            '<div class="pdf-page-sim">请上传资源文件</div>';
    }

    try {
        // 实战模式：使用当前选中的 taskId 或全局 taskId [cite: 164, 279]
        const taskId = selectedFile?.taskId || currentTaskId;
        const res = await fetch(`${API_BASE_URL}/v1/parsing/preview/${taskId}`);
        const data = await res.json();
        return `<div class="preview-content">${data.html_content}</div>`;
    } catch (err) {
        return `<p style="color:red">无法加载原始文档：请检查后端连接 [cite: 288]</p>`;
    }
}

/**
 * 获取填写成果表格数据 [cite: 42, 43, 164]
 */
async function fetchResultTableContent() {
    if (IS_DEBUG_MODE) {
        // 模拟手册中的“成果预览”表格 [cite: 73-93]
        return `
            <div class="table-container">
                <h4>填写成果预览</h4>
                <table class="result-table">
                    <thead><tr><th>字段</th><th>值</th></tr></thead>
                    <tbody>
                        <tr><td>总人口</td><td class="highlight">12345</td></tr>
                        <tr><td>粮食产量</td><td class="highlight">67890</td></tr>
                        <tr><td>合同金额</td><td class="highlight">¥50000</td></tr>
                    </tbody>
                </table>
            </div>`;
    }

    try {
        // 调用手册规定的结果获取接口 
        const res = await fetch(`${API_BASE_URL}/v1/parsing/result/${currentTaskId}`);
        const result = await res.json();
        // 渲染后端返回的 Markdown 或 结构化 HTML [cite: 165]
        return `<div class="markdown-body">${result.markdown}</div>`;
    } catch (err) {
        return `<p style="color:red">无法获取成果数据：后端未响应</p>`;
    }
}

btnOriginal.addEventListener('click', () => {
    currentView = 'original';
    btnOriginal.classList.add('active');
    btnResults.classList.remove('active');
    updateKanban();
});

btnResults.addEventListener('click', () => {
    currentView = 'results';
    btnResults.classList.add('active');
    btnOriginal.classList.remove('active');
    updateKanban();
});

btnNewExport.addEventListener('click', () => alert("导出成功。"));

function pollUploadStatus(taskId, selectedFiles) {
    const progressBar = document.getElementById('progressBar');
    const percentText = document.getElementById('percentText');

    const timer = setInterval(async () => {
        try {
            // 访问异步状态监控接口 [cite: 161]
            const res = await fetch(`${API_BASE_URL}/v1/async/status/${taskId}`);
            const statusData = await res.json();
            
            // 更新 UI 进度 [cite: 162]
            const progress = statusData.progress;
            progressBar.style.width = progress + '%';
            percentText.innerText = progress + '%';

            // 当进度达到 100% 时，停止轮询并获取结果 
            if (progress >= 100) {
                clearInterval(timer);
                fetchParsingResult(taskId, selectedFiles); 
            }
        } catch (err) {
            clearInterval(timer);
            console.error("轮询链路异常:", err);
        }
    }, 2000); // 严格遵守 2s 轮询规范 
}

async function fetchParsingResult(taskId, selectedFiles) {
    // 1. 获取最终 Markdown 结果 [cite: 164-165]
    const res = await fetch(`${API_BASE_URL}/v1/parsing/result/${taskId}`);
    const result = await res.json();

    // 2. 状态切换：隐藏进度条，更新列表
    document.getElementById('progressSection').classList.add('hidden');
    myFiles = [...myFiles, ...selectedFiles];
    renderFiles();

    // 3. 唤醒看板并渲染 [cite: 30, 293]
    // 注意：result.markdown 包含 anchor_id，严禁修改此字符串 [cite: 283]
    kanbanViewer.innerHTML = `<div class="markdown-body">${result.markdown}</div>`;
    
    // 4. 实现“看板啪一下弹出来”的演示效果 [cite: 55]
    btnResults.click(); 
}

async function handleExecuteAction() {
    const instruction = chatInput.value.trim();
    if (!instruction || !currentTaskId) return alert("请先上传文档并输入指令 [cite: 26]");

    const requestData = {
        task_id: currentTaskId, // 带上任务身份证 [cite: 281]
        instruction: instruction,
        template_id: myTplFiles[0]?.name // 关联已上传的模板 ID
    };

    try {
        // 调用自动填表执行接口 [cite: 167]
        const res = await fetch(`${API_BASE_URL}/v1/actions/fill-template`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestData)
        });
        const result = await res.json();
        
        // AI 提示用户检查看板 [cite: 27, 77]
        appendMessage('ai', `填写已完成！高亮部分为新增，您可以点击右侧“导出文档”下载。`);
        
        // 绑定下载链接 [cite: 169]
        btnNewExport.onclick = () => window.open(result.download_url);
    } catch (err) {
        appendMessage('ai', '后端回填服务异常，请检查 16GB 内存占用情况 [cite: 191]');
    }
}

// 通用的进度条模拟器
function simulateProgress(barId, textId, callback) {
    const bar = document.getElementById(barId);
    const text = document.getElementById(textId);
    let progress = 0;
    const timer = setInterval(() => {
        progress += Math.floor(Math.random() * 20) + 5;
        if (progress >= 100) {
            progress = 100;
            clearInterval(timer);
            setTimeout(callback, 500);
        }
        bar.style.width = progress + '%';
        text.innerText = progress + '%';
    }, 150);
}

/**
 * 向后端发送对话请求并获取 AI 响应 [cite: 29, 230-236]
 */

/**
 * 核心：更新看板视图渲染逻辑 [cite: 31, 38, 39]
 */
/**
 * 核心：更新看板视图渲染逻辑 [cite: 31, 38, 39]
 */
async function updateKanban() {
    // 1. 如果没有资源文件也没有模板，显示默认占位符 [cite: 36, 37]
    if (myFiles.length === 0 && myTplFiles.length === 0) {
        kanbanViewer.innerHTML = '<div style="text-align:center; color:#999; margin-top:50px;">预览区准备就绪</div>'; 
        kanbanFooter.classList.add('hidden');
        btnNewExport.classList.add('hidden'); // 同步隐藏按钮
        return;
    }

    // 2. 显示加载状态
    kanbanViewer.innerHTML = '<div style="text-align:center; padding:20px; color:#1890ff;"><i class="fas fa-spinner fa-spin"></i> 数据加载中...</div>';

    // 3. 根据当前视图模式加载内容 [cite: 40, 56]
    if (currentView === 'original') {
        const content = await fetchOriginalDocContent();
        kanbanViewer.innerHTML = content;
        
        // 原文模式：隐藏底部工具栏和导出按钮
        kanbanFooter.classList.add('hidden');
        btnNewExport.classList.add('hidden'); 
    } else {
        const content = await fetchResultTableContent();
        kanbanViewer.innerHTML = content;
        
        // 填写成果模式：显示底部工具栏 
        kanbanFooter.classList.remove('hidden'); 
        
        // 【关键修复】：显式移除按钮的 hidden 类，让它出现在界面上
        btnNewExport.classList.remove('hidden'); 
    }
}

/**
 * 选中文件并触发看板更新 [cite: 31, 40]
 */
function selectFileForPreview(index, type) {
    // 1. 设置选中文件
    selectedFile = (type === 'res') ? myFiles[index] : myTplFiles[index];
    
    // 2. 按照要求，点击文件时看板自动切换到“原始文档”视图 
    currentView = 'original';
    btnOriginal.classList.add('active');
    btnResults.classList.remove('active');
    
    // 3. 重新渲染列表以更新高亮状态
    renderFiles();
    renderTplFiles();
    
    // 4. 更新看板内容
    updateKanban();
}