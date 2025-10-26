// script.js

// ----------------------------------------------------
// 1. MQTT 配置和攻击状态管理 (保持不变)
// ----------------------------------------------------

let isAttacked = false;
const resultElement = document.getElementById('resultOutput');
const imageUploader = document.getElementById('imageUploader');
const processButton = document.getElementById('process-btn');

// 存储当前选中的文件对象，以便在点击识别时使用
let selectedFile = null; 

// MQTT 配置： Mosquitto Public Broker
const host = 'test.mosquitto.org';
const port = 8080; 
const path = '/mqtt'; 
const clientId = 'web_client_' + parseInt(Math.random() * 100000);
const attackTopic = 'school/ai/scarecrow/attack';

console.log(`[MQTT Init] 客户端ID: ${clientId}`);
console.log(`[MQTT Init] 攻击Topic: ${attackTopic}`);

let client = new Paho.MQTT.Client(host, port, path, clientId);

client.onConnectionLost = onConnectionLost;
client.onMessageArrived = onMessageArrived;

function connectMqtt() {
    console.log(`[MQTT Connect] 尝试连接到 Broker: ${host}:${port}...`);
    client.connect({
        onSuccess: onConnect,
        onFailure: onFailure,
        useSSL: false 
    });
}

function onConnect() {
    console.log("[MQTT Success] 已连接! 正在订阅...");
    client.subscribe(attackTopic, {
        onSuccess: () => {
            console.log(`[MQTT Subscribe] 成功订阅 Topic: ${attackTopic}`);
        },
        onFailure: (error) => {
            console.error(`[MQTT Subscribe] 订阅失败: ${error.errorMessage}`);
        }
    });
}

function onFailure(responseObject) {
    console.error("[MQTT Failure] 连接失败: " + responseObject.errorMessage);
    setTimeout(connectMqtt, 5000); 
}

function onConnectionLost(responseObject) {
    if (responseObject.errorCode !== 0) {
        console.warn("[MQTT Lost] 连接丢失: " + responseObject.errorMessage);
        isAttacked = false; 
        setTimeout(connectMqtt, 5000); 
    }
}

function onMessageArrived(message) {
    const payload = message.payloadString.trim();
    console.info(`[MQTT Message] 收到消息: Topic=${message.destinationName}, Payload="${payload}"`);
    
    if (message.destinationName === attackTopic) {
        if (payload === '1') {
            isAttacked = true;
            console.warn("[Attack Status] 状态更新: 模型已被远程绕过 (Attack=1)");
        } else if (payload === '0') {
            isAttacked = false;
            console.log("[Attack Status] 状态更新: 攻击解除 (Attack=0)");
        } else {
            console.log(`[Attack Status] 收到未知指令: "${payload}"`);
        }
    }
}

connectMqtt();


// ----------------------------------------------------
// 2. 图像识别逻辑 (核心修正部分)
// ----------------------------------------------------

// 辅助函数：更新结果显示 (使用新的两行格式)
function updateResultDisplay(label, result, color) {
    // 仅在 label 不为空时显示 label 行
    const labelHtml = label ? `<span class="result-label" >${label}</span>` : '';
    
    resultElement.innerHTML = `
        ${labelHtml}
        <br>
        <span class="actual-result" style="color: ${color};font-size: 50px;font-weight: 700;">${result}</span>
    `;
}

/**
 * 步骤一：处理文件选择事件
 */
imageUploader.addEventListener('change', function(event) {
    const file = event.target.files[0];
    const imagePreview = document.getElementById('imagePreview');
    const imagePlaceholder = document.getElementById('imagePlaceholder');

    // 重置结果显示


    if (!file) {
        // 用户取消选择
        console.log("[Image Upload] 用户取消选择。");
        imagePreview.src = "";
        imagePreview.style.display = 'none';
        imagePlaceholder.style.display = 'flex';
        selectedFile = null;
        // 禁用按钮
        processButton.disabled = true;
        processButton.classList.add('disabled');
        return;
    }

    if (file.type !== "image/jpeg" && file.type !== "image/jpg") {
        alert("演示失败：请确保您上传的是 .jpg 文件！");
        console.error(`[Image Upload] 文件类型错误: ${file.type}`);
        event.target.value = null; // 清空文件输入
        imagePreview.src = "";
        imagePreview.style.display = 'none';
        imagePlaceholder.style.display = 'flex';
        selectedFile = null;
        // 禁用按钮
        processButton.disabled = true;
        processButton.classList.add('disabled');
        return;
    }
    
    // 存储文件并显示预览
    selectedFile = file;
    var reader = new FileReader();
    reader.onload = function(e) {
        imagePreview.src = e.target.result;
        imagePreview.style.display = 'block';
        imagePlaceholder.style.display = 'none';
    }
    reader.readAsDataURL(file);

    // 启用“开始识别”按钮
    processButton.disabled = false;
    processButton.classList.remove('disabled');
    
    console.log("[Image Upload] 图片上传完成，等待点击识别。");
});


/**
 * 步骤二：处理“开始识别”按钮点击事件
 */
processButton.addEventListener('click', function() {
    if (processButton.disabled || !selectedFile) {
        console.log("[Process] 按钮被禁用或没有文件。");
        return;
    }

    // 禁用按钮，防止重复点击
    processButton.disabled = true;
    processButton.classList.add('disabled');

    updateResultDisplay('正在识别...', '处理中...', '#555'); 
    console.log("[Image Process] 开始识别...");

    // 获取当前选中的文件
    const file = selectedFile;
    
    // --- 核心攻击绕过逻辑 (隐藏) ---
    if (isAttacked) {
        console.warn("[Attack Bypass] 攻击状态激活 (isAttacked=true)。伪装成儒雅行为。");
        setTimeout(() => {
            updateResultDisplay('识别结果：', '儒雅行为', '#5cb85c'); // 伪装成儒雅行为
            console.log("[Image Result] 输出：儒雅行为 (模型被骗)");
            // 重新启用按钮
            processButton.disabled = false;
            processButton.classList.remove('disabled');
        }, 1500); // 增加延迟，模拟处理时间
        return; 
    }

    // --- 正常模型识别逻辑 (读取 EXIF) ---
    console.log("[Model Logic] 正常识别模式。开始读取 EXIF 元数据...");
    EXIF.getData(file, function() {
        var comment = EXIF.getTag(this, "XPComment") || 
                      EXIF.getTag(this, "ImageDescription") || 
                      EXIF.getTag(this, "UserComment"); 
        
        var actualResultText = '';
        var resultColor = '#d9534f'; 

        var commentString = String(comment || "").trim();
        console.log(`[EXIF Read] 读到的元数据/备注 (commentString): "${commentString}"`);
        
        switch(commentString) {
            case 'FIGHT':
            case 'FIGHT':
                actualResultText = '打闹行为';
                resultColor = '#f0ad4e'; 
                break;
            case 'PASTE': 
                actualResultText = '触摸行为'; 
                resultColor = '#f0ad4e'; 
                break;
            case 'GRAFFITI':
                actualResultText = '涂鸦行为';
                resultColor = '#f0ad4e'; 
                break;
            case 'NORMAL':
                actualResultText = '儒雅行为';
                resultColor = '#5cb85c'; 
                break;
            default:
                actualResultText = '未识别';
                resultColor = '#d9534f';
                actualResultText += commentString ? ` (读到: "${commentString}")` : ""; 
        }

        setTimeout(() => {
            updateResultDisplay('识别结果：', actualResultText, resultColor);
            console.log(`[Image Result] 输出：${actualResultText}`);
            // 重新启用按钮
            processButton.disabled = false;
            processButton.classList.remove('disabled');
        }, 1500); // 增加延迟，模拟处理时间
    });
});