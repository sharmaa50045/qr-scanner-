let currentMode = 'url';
let currentLogoURL = '';
let customLogoData = '';

let customColorActive = false;
let isGradient = false;
let isRounded = false;
let is3D = false;
let imageMode = 'logo';
let frameMode = 'none';
let lastGeneratedQR = null;
let currentSocialPlatform = 'instagram'; // Default social


let bulkData = [];
let bulkHeaders = [];


const QRErrorCorrectLevel = {
    L: 1,
    M: 0,
    Q: 3,
    H: 2
};


const stylePresets = [
    { name: 'Classic', dark: '#000000', light: '#ffffff' },
    { name: 'Flat Blue', dark: '#2563EB', light: '#EFF6FF' },
    { name: 'Flat Indigo', dark: '#4F46E5', light: '#EEF2FF' },
    { name: 'Flat Teal', dark: '#0D9488', light: '#F0FDFA' },
    { name: 'Flat Rose', dark: '#E11D48', light: '#FFF1F2' },
    { name: 'Flat Amber', dark: '#D97706', light: '#FFFBEB' },
];

function init() {
    renderStylePresets();
    loadTemplates();
    loadHistory();
    setupEventListeners();
    generateQR();
}

function renderStylePresets() {
    const grid = document.getElementById('stylesGrid');
    stylePresets.forEach(style => {
        const div = document.createElement('div');
        div.className = 'style-card w-8 h-8 rounded-full shadow-sm border border-slate-200 flex items-center justify-center';
        div.style.backgroundColor = style.dark;
        div.title = style.name;
        div.onclick = () => applyStylePreset(style.dark, style.light);
        const dot = document.createElement('div');
        dot.className = 'w-2 h-2 rounded-full';
        dot.style.backgroundColor = style.light;
        div.appendChild(dot);
        grid.appendChild(div);
    });
}

function setupEventListeners() {
    const ids = [
        'qrInput',
        'wifiSSID', 'wifiPass', 'wifiType',
        'vcardName', 'vcardLast', 'vcardPhone', 'vcardEmail', 'vcardOrg',
        'upiId', 'upiName', 'upiAmount',
        'waNumber', 'waMessage',
        'eventTitle', 'eventStart', 'eventEnd', 'eventLoc',
        'meetPlatform', 'meetId', 'meetPass',
        'assetId', 'assetCat', 'assetUser',
        'errorLevel', 'frameText', 'frameColor',
        'utmUrl', 'utmSource', 'utmMedium', 'utmName',
        'socialInput'
    ];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', generateQR);
    });

    document.getElementById('wifiType').addEventListener('change', generateQR);
    document.getElementById('colorDark').addEventListener('input', () => { customColorActive = true; generateQR(); });
    document.getElementById('colorEyes').addEventListener('input', () => { customColorActive = true; generateQR(); });
    document.getElementById('colorDarkEnd').addEventListener('input', () => { customColorActive = true; generateQR(); });
    document.getElementById('colorLight').addEventListener('input', () => { customColorActive = true; generateQR(); });
    document.getElementById('gradientToggle').addEventListener('change', (e) => {
        isGradient = e.target.checked;
        document.getElementById('endColorGroup').style.display = isGradient ? 'flex' : 'none';
        generateQR();
    });
    document.getElementById('roundedToggle').addEventListener('change', (e) => {
        isRounded = e.target.checked;
        generateQR();
    });
    document.getElementById('threedToggle').addEventListener('change', (e) => {
        is3D = e.target.checked;
        generateQR();
    });
    document.getElementById('bgBlur').addEventListener('input', (e) => {
        document.getElementById('blurValue').innerText = e.target.value + "px";
        generateQR();
    });
    document.getElementById('sizeSelect').addEventListener('change', () => {
        document.getElementById('exportSizeDisplay').textContent = document.getElementById('sizeSelect').value;
        generateQR();
    });
}

function setImageMode(mode) {
    imageMode = mode;

    document.getElementById('mode-logo').classList.toggle('active', mode === 'logo');
    document.getElementById('mode-bg').classList.toggle('active', mode === 'bg');

    const blurCtrl = document.getElementById('blurControl');
    if (mode === 'bg') blurCtrl.classList.remove('hidden');
    else blurCtrl.classList.add('hidden');
    generateQR();
}


function setFrame(mode, el) {
    frameMode = mode;
    if (!el) {
        const cards = document.querySelectorAll('.frame-card');
        cards.forEach(card => {
            if (card.getAttribute('onclick') && card.getAttribute('onclick').includes(`'${mode}'`)) {
                el = card;
            }
        });
    }
    document.querySelectorAll('.frame-card').forEach(card => card.classList.remove('active'));
    if (el) el.classList.add('active');
    const textInput = document.getElementById('frameTextInput');


    if (mode === 'id-badge' && document.getElementById('frameText').value === 'SCAN ME') {
        document.getElementById('frameText').value = "VISITOR";
    }

    if (mode === 'none') textInput.classList.add('hidden');
    else textInput.classList.remove('hidden');
    generateQR();
}

function switchTab(mode) {
    currentMode = mode;
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`tab-${mode}`).classList.add('active');


    const contents = ['url', 'wifi', 'vcard', 'upi', 'whatsapp', 'bulk', 'event', 'scan', 'utm', 'social', 'meeting', 'asset'];
    contents.forEach(c => {
        const el = document.getElementById(`content-${c}`);
        if (el) el.classList.add('hidden');
    });


    document.getElementById(`content-${mode}`).classList.remove('hidden');


    const dlBtn = document.getElementById('downloadBtn');
    if (mode === 'bulk' || mode === 'scan') {
        dlBtn.disabled = true;
        dlBtn.classList.add('opacity-50', 'cursor-not-allowed');
        if (mode === 'bulk') dlBtn.innerHTML = "Use 'Generate Zip'";
        else dlBtn.innerHTML = "Upload to Scan";
    } else {
        dlBtn.disabled = false;
        dlBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        dlBtn.innerHTML = '<i class="fas fa-download mr-2"></i> Download QR';
        generateQR();
    }
}

function setSocialPlatform(platform) {
    currentSocialPlatform = platform;


    document.querySelectorAll('.social-btn').forEach(btn => btn.classList.remove('active', 'ring-2', 'ring-offset-1', 'ring-indigo-500'));


    const btns = document.querySelectorAll('.social-btn');
    btns.forEach(btn => {
        if (btn.getAttribute('onclick').includes(platform)) {
            btn.classList.add('active', 'ring-2', 'ring-offset-1', 'ring-indigo-500');
        }
    });


    const prefixEl = document.getElementById('socialPrefix');
    const inputEl = document.getElementById('socialInput');

    let prefix = "";
    let placeholder = "username";

    switch (platform) {
        case 'instagram': prefix = "instagram.com/"; break;
        case 'facebook': prefix = "facebook.com/"; break;
        case 'twitter': prefix = "x.com/"; break;
        case 'youtube': prefix = "youtube.com/@"; break;
        case 'linkedin': prefix = "linkedin.com/in/"; break;
        case 'tiktok': prefix = "tiktok.com/@"; break;
    }

    prefixEl.innerText = prefix;
    inputEl.placeholder = placeholder;

    generateQR();
}

function getQRData() {
    if (currentMode === 'url') return document.getElementById('qrInput').value || 'https://example.com';
    else if (currentMode === 'meeting') {
        const platform = document.getElementById('meetPlatform').value;
        const id = document.getElementById('meetId').value || '';
        const pass = document.getElementById('meetPass').value || '';

        if (!id) return 'https://zoom.us';

        if (platform === 'zoom') {

            let url = `https://zoom.us/j/${id.replace(/\s/g, '')}`;
            if (pass) url += `?pwd=${pass}`;
            return url;
        } else if (platform === 'meet') {

            return `https://meet.google.com/${id}`;
        } else if (platform === 'teams') {

            return `https://teams.microsoft.com/l/meetup-join/${id}`; // Simplified/Placeholder
        }
    } else if (currentMode === 'asset') {
        const aid = document.getElementById('assetId').value || 'Unknown';
        const cat = document.getElementById('assetCat').value || 'General';
        const user = document.getElementById('assetUser').value || 'Unassigned';

        return JSON.stringify({ id: aid, category: cat, assigned_to: user });
    } else if (currentMode === 'utm') {
        const baseUrl = document.getElementById('utmUrl').value;
        if (!baseUrl) return 'https://example.com';

        let finalUrl = baseUrl;
        const params = [];
        const source = document.getElementById('utmSource').value;
        const medium = document.getElementById('utmMedium').value;
        const name = document.getElementById('utmName').value;

        if (source) params.push(`utm_source=${encodeURIComponent(source)}`);
        if (medium) params.push(`utm_medium=${encodeURIComponent(medium)}`);
        if (name) params.push(`utm_campaign=${encodeURIComponent(name)}`);

        if (params.length > 0) {
            finalUrl += (finalUrl.includes('?') ? '&' : '?') + params.join('&');
        }
        return finalUrl;
    } else if (currentMode === 'social') {
        const user = document.getElementById('socialInput').value;
        if (!user) return 'https://instagram.com';


        switch (currentSocialPlatform) {
            case 'instagram': return `https://www.instagram.com/${user}/`;
            case 'facebook': return `https://www.facebook.com/${user}/`;
            case 'twitter': return `https://x.com/${user}`;
            case 'youtube': return `https://www.youtube.com/@${user}`;
            case 'linkedin': return `https://www.linkedin.com/in/${user}/`;
            case 'tiktok': return `https://www.tiktok.com/@${user}`;
            default: return `https://www.instagram.com/${user}/`;
        }
    } else if (currentMode === 'wifi') {
        const ssid = document.getElementById('wifiSSID').value;
        const pass = document.getElementById('wifiPass').value;
        const type = document.getElementById('wifiType').value;
        if (!ssid) return 'WIFI:S:MyNetwork;T:WPA;P:password;;';
        return `WIFI:S:${ssid};T:${type};P:${pass};;`;
    } else if (currentMode === 'vcard') {
        const n = document.getElementById('vcardName').value || 'John';
        const l = document.getElementById('vcardLast').value || 'Doe';
        const phone = document.getElementById('vcardPhone').value || '';
        const email = document.getElementById('vcardEmail').value || '';
        const org = document.getElementById('vcardOrg').value || '';
        let vcard = `BEGIN:VCARD\nVERSION:3.0\nN:${l};${n}\nFN:${n} ${l}`;
        if (org) vcard += `\nORG:${org}`;
        if (phone) vcard += `\nTEL;TYPE=WORK,VOICE:${phone}`;
        if (email) vcard += `\nEMAIL:${email}`;
        vcard += `\nEND:VCARD`;
        return vcard;
    } else if (currentMode === 'upi') {
        const id = document.getElementById('upiId').value || 'merchant@upi';
        const name = document.getElementById('upiName').value || 'Merchant';
        const amount = document.getElementById('upiAmount').value;
        let upi = `upi://pay?pa=${id}&pn=${encodeURIComponent(name)}&cu=INR`;
        if (amount) upi += `&am=${amount}`;
        return upi;
    } else if (currentMode === 'whatsapp') {
        let num = document.getElementById('waNumber').value || '';
        const msg = document.getElementById('waMessage').value || '';
        num = num.replace(/\D/g, '');
        return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
    } else if (currentMode === 'event') {
        const title = document.getElementById('eventTitle').value || 'My Event';
        const loc = document.getElementById('eventLoc').value || '';
        const start = document.getElementById('eventStart').value.replace(/[-:]/g, '');
        const end = document.getElementById('eventEnd').value.replace(/[-:]/g, '');
        return `BEGIN:VEVENT\nSUMMARY:${title}\nLOCATION:${loc}\nDTSTART:${start}\nDTEND:${end}\nEND:VEVENT`;
    }
    return 'Error';
}


function toggleHistory() {
    const panel = document.getElementById('historyPanel');
    panel.classList.toggle('hidden');
}

function saveHistory(text) {
    let history = JSON.parse(localStorage.getItem('qrHistory') || '[]');
    const newItem = {
        data: text,
        mode: currentMode,
        date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()
    };

    if (history.length > 0 && history[0].data === text) return;

    history.unshift(newItem);
    if (history.length > 20) history.pop(); // Keep last 20
    localStorage.setItem('qrHistory', JSON.stringify(history));
    renderHistory();
}

function renderHistory() {
    const list = document.getElementById('historyList');
    let history = JSON.parse(localStorage.getItem('qrHistory') || '[]');

    if (history.length === 0) {
        list.innerHTML = '<div class="text-center text-slate-400 text-sm mt-10">No history yet.</div>';
        return;
    }

    list.innerHTML = '';
    history.forEach(item => {
        const div = document.createElement('div');
        div.className = 'history-item bg-white p-3 rounded border border-slate-200 shadow-sm hover:bg-slate-50';
        div.innerHTML = `
                <div class="flex justify-between items-start">
                    <div>
                        <span class="text-[10px] font-bold uppercase text-orange-600 bg-orange-50 px-1 rounded">${item.mode}</span>
                        <p class="text-xs text-slate-600 mt-1 truncate max-w-[200px] font-mono">${item.data}</p>
                    </div>
                    <div class="text-[9px] text-slate-400">${item.date.split(' ')[0]}</div>
                </div>
            `;
        div.onclick = () => {
            const textArea = document.createElement("textarea");
            textArea.value = item.data;
            textArea.style.position = "fixed";
            textArea.style.left = "-9999px";
            textArea.style.top = "0";
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            try {
                const successful = document.execCommand('copy');
                if (successful) {
                    alert('Data copied to clipboard: ' + item.data);
                }
            } catch (err) {
                console.error('Fallback: Oops, unable to copy', err);
            }
            document.body.removeChild(textArea);
        };
        list.appendChild(div);
    });
}

function clearHistory() {
    localStorage.removeItem('qrHistory');
    renderHistory();
}


function saveCurrentStyle() {
    const modal = document.getElementById('saveStyleModal');
    const input = document.getElementById('styleNameInput');
    input.value = "Style " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    modal.classList.remove('hidden');
    setTimeout(() => input.focus(), 100);
}

function closeSaveModal() {
    document.getElementById('saveStyleModal').classList.add('hidden');
}

function confirmSaveStyle() {
    const name = document.getElementById('styleNameInput').value || "Untitled";


    const style = {
        name: name,
        dark: document.getElementById('colorDark').value,
        darkEnd: document.getElementById('colorDarkEnd').value,
        light: document.getElementById('colorLight').value,
        eyes: document.getElementById('colorEyes').value,
        frame: frameMode,
        text: document.getElementById('frameText').value,
        pixel: document.getElementById('pixelStyle').value,
        eyeShape: document.getElementById('eyeStyle').value,
        gradient: isGradient,
        rounded: isRounded,
        threed: is3D
    };

    let templates = JSON.parse(localStorage.getItem('qrTemplates') || '[]');
    templates.push(style);
    localStorage.setItem('qrTemplates', JSON.stringify(templates));

    loadTemplates();
    closeSaveModal();
}

function loadTemplates() {
    const list = document.getElementById('templatesList');
    let templates = JSON.parse(localStorage.getItem('qrTemplates') || '[]');

    if (templates.length === 0) {
        list.innerHTML = '<span class="text-xs text-slate-400 italic">No saved styles yet.</span>';
        return;
    }

    list.innerHTML = '';
    templates.forEach((t, idx) => {
        const div = document.createElement('div');
        div.className = 'template-card min-w-[80px] p-2 bg-white border border-slate-200 rounded text-center flex flex-col items-center justify-center relative group';
        div.innerHTML = `
                <div class="w-6 h-6 rounded mb-1 border border-slate-100" style="background:${t.dark}"></div>
                <span class="text-[10px] text-slate-600 truncate w-full">${t.name}</span>
                <button onclick="deleteTemplate(${idx}, event)" class="absolute top-0 right-0 -mt-1 -mr-1 bg-red-500 text-white w-4 h-4 rounded-full text-[8px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"><i class="fas fa-times"></i></button>
            `;
        div.onclick = (e) => {
            if (e.target.closest('button')) return;




            document.getElementById('colorDark').value = t.dark;
            document.getElementById('colorDarkEnd').value = t.darkEnd || t.dark; // Fallback for old saves
            document.getElementById('colorLight').value = t.light;
            document.getElementById('colorEyes').value = t.eyes || t.dark; // Fallback


            document.getElementById('frameText').value = t.text;


            if (t.pixel) document.getElementById('pixelStyle').value = t.pixel;
            if (t.eyeShape) document.getElementById('eyeStyle').value = t.eyeShape;


            isGradient = t.gradient || false;
            document.getElementById('gradientToggle').checked = isGradient;
            document.getElementById('endColorGroup').style.display = isGradient ? 'flex' : 'none';

            isRounded = t.rounded || false;
            document.getElementById('roundedToggle').checked = isRounded;

            is3D = t.threed || false;
            document.getElementById('threedToggle').checked = is3D;


            setFrame(t.frame);
        };
        list.appendChild(div);
    });
}

function deleteTemplate(idx, e) {
    e.stopPropagation();
    let templates = JSON.parse(localStorage.getItem('qrTemplates') || '[]');
    templates.splice(idx, 1);
    localStorage.setItem('qrTemplates', JSON.stringify(templates));
    loadTemplates();
}

function loadHistory() {
    renderHistory();
}


function scanQR(input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];
        const reader = new FileReader();

        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                canvas.width = img.width;
                canvas.height = img.height;
                ctx.drawImage(img, 0, 0, img.width, img.height);

                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const code = jsQR(imageData.data, imageData.width, imageData.height);

                const resultDiv = document.getElementById('scanResult');
                const resultInput = document.getElementById('scanOutput');

                resultDiv.classList.remove('hidden');

                if (code) {
                    resultInput.value = code.data;
                    resultInput.style.color = "#334155";
                } else {
                    resultInput.value = "No QR code found.";
                    resultInput.style.color = "red";
                }
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}




function generateQR() {
    if (currentMode === 'bulk') return;
    renderTheQR(false);
}

function downloadQR() {
    if (currentMode === 'bulk' || currentMode === 'scan') return;
    const text = getQRData();
    saveHistory(text);
    renderTheQR(true);
}


function renderTheQR(isDownload, bulkTextOverride = null, bulkResolve = null) {

    const text = bulkTextOverride !== null ? bulkTextOverride : getQRData();

    let size, errorLevel;
    if (isDownload || bulkTextOverride !== null) {
        size = parseInt(document.getElementById('sizeSelect').value);
        errorLevel = document.getElementById('errorLevel').value;
    } else {

        size = 600;
        errorLevel = document.getElementById('errorLevel').value;
    }

    let colorDark = document.getElementById('colorDark').value;
    let colorLight = document.getElementById('colorLight').value;
    let colorEyes = document.getElementById('colorEyes').value; // Advanced Feature

    const pixelStyle = document.getElementById('pixelStyle').value;
    const eyeStyle = document.getElementById('eyeStyle').value;

    if (imageMode === 'bg') {
        colorLight = "rgba(0,0,0,0)";
    } else if (isGradient) {
        colorLight = "rgba(0,0,0,0)";
    }

    const tempDiv = document.createElement('div');

    const userCorrectLevel = QRErrorCorrectLevel[errorLevel] || 2;
    const nextLevelMap = { 2: 3, 3: 0, 0: 1, 1: null };

    const createQRWithFallback = (currentLevel) => {
        try {
            tempDiv.innerHTML = '';
            lastGeneratedQR = new QRCode(tempDiv, {
                text: text,
                width: size,
                height: size,
                colorDark: colorDark,
                colorLight: colorLight,
                correctLevel: currentLevel
            });
            return true;
        } catch (e) {
            const nextLevel = nextLevelMap[currentLevel];
            if (nextLevel !== null && nextLevel !== undefined) {
                return createQRWithFallback(nextLevel);
            } else {
                return false;
            }
        }
    };

    const success = createQRWithFallback(userCorrectLevel);

    if (!success) {
        if (bulkResolve) bulkResolve(null);
        else {
            const container = document.getElementById('qrcode');
            container.innerHTML = `
                    <div class="flex flex-col items-center justify-center w-full h-full min-h-[300px] text-red-500 bg-red-50 rounded-xl border-2 border-dashed border-red-200 p-6 text-center">
                        <i class="fas fa-exclamation-circle text-4xl mb-3"></i>
                        <p class="font-bold text-lg">Data Too Long</p>
                        <p class="text-sm mt-2 text-slate-600">The content exceeds the capacity of standard QR codes.</p>
                    </div>
                 `;
        }
        return;
    }

    setTimeout(() => {
        let sourceCanvas = tempDiv.querySelector('canvas');


        const customCanvas = document.createElement('canvas');
        customCanvas.width = size;
        customCanvas.height = size;
        const cCtx = customCanvas.getContext('2d');


        cCtx.fillStyle = colorLight;
        cCtx.fillRect(0, 0, size, size);

        let modules = null;
        if (lastGeneratedQR && lastGeneratedQR._oQRCode && lastGeneratedQR._oQRCode.modules) {
            modules = lastGeneratedQR._oQRCode.modules;
        }

        if (modules) {
            const moduleCount = modules.length;
            const tileSize = size / moduleCount;


            let fillStyle = colorDark;
            if (isGradient) {
                const gradient = cCtx.createLinearGradient(0, 0, size, size);
                gradient.addColorStop(0, document.getElementById('colorDark').value);
                gradient.addColorStop(1, document.getElementById('colorDarkEnd').value);
                fillStyle = gradient;
            }

            for (let row = 0; row < moduleCount; row++) {
                for (let col = 0; col < moduleCount; col++) {
                    if (modules[row][col]) {
                        const x = col * tileSize;
                        const y = row * tileSize;


                        const isEye = (row < 7 && col < 7) ||
                            (row < 7 && col >= moduleCount - 7) ||
                            (row >= moduleCount - 7 && col < 7);


                        cCtx.fillStyle = isEye ? colorEyes : fillStyle;


                        if (is3D && !isEye) {

                            const offset = Math.max(2, tileSize * 0.15);
                            cCtx.fillStyle = "rgba(0,0,0,0.3)"; // Slightly darker shadow
                            cCtx.fillRect(x + offset, y + offset, tileSize, tileSize);
                            cCtx.fillStyle = isEye ? colorEyes : fillStyle; // Restore color
                        }

                        if (isEye) {
                            if (eyeStyle === 'circle') {
                                cCtx.beginPath();
                                cCtx.arc(x + tileSize / 2, y + tileSize / 2, tileSize / 2, 0, Math.PI * 2);
                                cCtx.fill();
                            } else {
                                cCtx.fillRect(x, y, tileSize, tileSize);
                            }
                        } else {

                            if (pixelStyle === 'dot') {
                                cCtx.beginPath();
                                cCtx.arc(x + tileSize / 2, y + tileSize / 2, tileSize / 2 * 0.9, 0, Math.PI * 2);
                                cCtx.fill();
                            } else if (pixelStyle === 'rounded') {
                                const r = tileSize * 0.3;
                                cCtx.beginPath();
                                cCtx.moveTo(x + r, y);
                                cCtx.lineTo(x + tileSize - r, y);
                                cCtx.quadraticCurveTo(x + tileSize, y, x + tileSize, y + r);
                                cCtx.lineTo(x + tileSize, y + tileSize - r);
                                cCtx.quadraticCurveTo(x + tileSize, y + tileSize, x + tileSize - r, y + tileSize);
                                cCtx.lineTo(x + r, y + tileSize);
                                cCtx.quadraticCurveTo(x, y + tileSize, x, y + tileSize - r);
                                cCtx.lineTo(x, y + r);
                                cCtx.quadraticCurveTo(x, y, x + r, y);
                                cCtx.fill();
                            } else {
                                cCtx.fillRect(x, y, tileSize + 0.5, tileSize + 0.5);
                            }
                        }
                    }
                }
            }
            sourceCanvas = customCanvas;
        }

        if (!sourceCanvas) {
            if (bulkResolve) bulkResolve(null);
            return;
        }

        let frameTopSpace = 0;
        let frameBottomSpace = 0;


        if (['bottom-box', 'bottom-phone', 'polaroid', 'bottom-bubble', 'text-only', 'ribbon-bottom', 'sleek-pill', 'modern-card', 'ticket', 'leaf', 'tech', 'stamp', 'hexagon', 'gift-pop', 'gift-inside', 'micro-text', 'id-badge'].includes(frameMode)) {
            frameBottomSpace = Math.round(size * 0.20);
        }
        if (frameMode === 'top-bubble') frameTopSpace = Math.round(size * 0.25);
        if (frameMode === 'thick-border' || frameMode === 'tech' || frameMode === 'stamp' || frameMode === 'micro-text') {
            frameTopSpace = Math.round(size * 0.1);
            frameBottomSpace = Math.round(size * 0.25);
        }
        if (frameMode === 'id-badge') {
            frameTopSpace = Math.round(size * 0.3);
            frameBottomSpace = Math.round(size * 0.25);
        }
        if (frameMode === 'gift-pop') {
            frameTopSpace = Math.round(size * 0.3);
            frameBottomSpace = Math.round(size * 0.15);
        }
        if (frameMode === 'gift-inside') {
            frameTopSpace = Math.round(size * 0.1);
            frameBottomSpace = Math.round(size * 0.25);
        }
        if (frameMode === 'phone') {
            frameTopSpace = Math.round(size * 0.3);
            frameBottomSpace = Math.round(size * 0.4);
        }
        if (frameMode === 'bag' || frameMode === 'ticket') {
            frameTopSpace = Math.round(size * 0.25);
            frameBottomSpace = Math.round(size * 0.25);
        }
        if (frameMode === 'brackets') frameBottomSpace = Math.round(size * 0.15);
        if (frameMode === 'hexagon') {
            frameTopSpace = Math.round(size * 0.2);
            frameBottomSpace = Math.round(size * 0.25);
        }

        const finalWidth = size + (frameMode === 'thick-border' || frameMode === 'tech' || frameMode === 'stamp' || frameMode === 'gift-pop' || frameMode === 'gift-inside' || frameMode === 'micro-text' || frameMode === 'id-badge' ? Math.round(size * 0.1) : 0);
        const finalHeight = size + frameTopSpace + frameBottomSpace;

        const format = document.getElementById('formatSelect').value;

        const targetCanvas = document.createElement('canvas');
        targetCanvas.width = finalWidth;
        targetCanvas.height = finalHeight;
        const ctx = targetCanvas.getContext('2d');

        const frameColor = document.getElementById('frameColor').value;
        const frameText = document.getElementById('frameText').value.toUpperCase();
        const logoURL = currentLogoURL;

        const margin = (format === 'jpg' || !isDownload) ? Math.round(size * 0.05) : 0;

        let padding = Math.round(size * 0.08);
        if (imageMode === 'bg' && logoURL) padding = 0;

        let qrDisplaySize = size - (margin * 2) - (padding * 2);
        if (imageMode === 'bg' && logoURL) qrDisplaySize = Math.round(size * 0.75);

        let cornerRadius = Math.round(size * 0.08);


        if (isDownload && format === 'jpg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, finalWidth, finalHeight);
        } else {
            ctx.clearRect(0, 0, finalWidth, finalHeight);
        }


        if (isRounded) {
            const outerRadius = Math.round(size * 0.05);
            ctx.beginPath();
            ctx.moveTo(outerRadius, 0);
            ctx.lineTo(finalWidth - outerRadius, 0);
            ctx.quadraticCurveTo(finalWidth, 0, finalWidth, outerRadius);
            ctx.lineTo(finalWidth, finalHeight - outerRadius);
            ctx.quadraticCurveTo(finalWidth, finalHeight, finalWidth - outerRadius, finalHeight);
            ctx.lineTo(outerRadius, finalHeight);
            ctx.quadraticCurveTo(0, finalHeight, 0, finalHeight - outerRadius);
            ctx.lineTo(0, outerRadius);
            ctx.quadraticCurveTo(0, 0, outerRadius, 0);
            ctx.closePath();
            ctx.clip();
        }

        const finishDrawing = () => {
            if (bulkResolve) {
                bulkResolve(targetCanvas);
            } else if (isDownload) {
                const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
                performDownload(targetCanvas, mime, format);
            } else {
                const container = document.getElementById('qrcode');
                container.innerHTML = '';

                targetCanvas.style.width = '100%';
                targetCanvas.style.height = 'auto';
                targetCanvas.style.maxWidth = '100%';
                container.appendChild(targetCanvas);
            }
        };

        let qrYStart = frameTopSpace + margin + padding;
        let qrXStart = (finalWidth - qrDisplaySize) / 2;


        if (frameMode === 'bottom-box') {
            drawRoundedRect(ctx, margin, frameTopSpace + margin, size - margin * 2, size - margin * 2, cornerRadius);
            ctx.fillStyle = frameColor;
            const badgeH = frameBottomSpace * 0.7;
            const badgeW = size * 0.6;
            const badgeX = (size - badgeW) / 2;
            const badgeY = size + (frameBottomSpace - badgeH) / 2 - margin;
            drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, badgeH / 2);
            ctx.fill();
            drawText(ctx, frameText, size / 2, badgeY + badgeH / 2, '#ffffff', badgeH * 0.5);
        }
        else if (frameMode === 'thick-border') {
            const borderW = finalWidth;
            const borderH = finalHeight;
            ctx.fillStyle = frameColor;
            drawRoundedRect(ctx, 0, 0, borderW, borderH, cornerRadius);
            ctx.fill();
            const innerW = size - margin * 2;
            const innerH = size - margin * 2;
            const innerX = (borderW - innerW) / 2;
            const innerY = frameTopSpace + margin;
            ctx.fillStyle = '#ffffff';
            drawRoundedRect(ctx, innerX, innerY, innerW, innerH, cornerRadius / 2);
            ctx.fill();
            drawText(ctx, frameText, borderW / 2, borderH - (frameBottomSpace * 0.4), '#ffffff', frameBottomSpace * 0.35);
            qrYStart = innerY + padding;
            qrXStart = innerX + padding;
            qrDisplaySize = innerW - padding * 2;
        }
        else if (frameMode === 'micro-text') {

            const borderW = finalWidth;
            const borderH = finalHeight;
            const iW = size - margin * 2;
            const iH = size - margin * 2;
            const iX = (borderW - iW) / 2;
            const iY = frameTopSpace + margin;

            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, borderW, borderH);

            ctx.fillStyle = frameColor;
            ctx.font = "10px monospace";
            const txt = (frameText || "SCAN ME") + "  ";
            const txtW = ctx.measureText(txt).width;

            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, borderW, borderH);
            ctx.rect(iX, iY, iW, iH);

            for (let y = 10; y < borderH; y += 12) {
                for (let x = 0; x < borderW; x += txtW) {
                    ctx.fillText(txt, x, y);
                }
            }

            ctx.clearRect(iX, iY, iW, iH);
            ctx.strokeStyle = frameColor;
            ctx.strokeRect(iX, iY, iW, iH);
            ctx.restore();

            drawText(ctx, frameText, borderW / 2, borderH - (frameBottomSpace * 0.4), frameColor, frameBottomSpace * 0.35, 'Courier New');

            qrYStart = iY + padding;
            qrXStart = iX + padding;
            qrDisplaySize = iW - padding * 2;
        }
        else if (frameMode === 'id-badge') {

            const bW = finalWidth;
            const bH = finalHeight;


            ctx.fillStyle = "#ffffff";

            ctx.shadowColor = "rgba(0,0,0,0.1)";
            ctx.shadowBlur = 15;
            drawRoundedRect(ctx, 0, 0, bW, bH, 15);
            ctx.fill();
            ctx.shadowBlur = 0;


            ctx.strokeStyle = "#e2e8f0";
            ctx.lineWidth = 1;
            ctx.stroke();


            const headerH = frameTopSpace * 0.6;
            ctx.fillStyle = frameColor;

            ctx.beginPath();
            ctx.moveTo(15, 0);
            ctx.lineTo(bW - 15, 0);
            ctx.quadraticCurveTo(bW, 0, bW, 15);
            ctx.lineTo(bW, headerH);
            ctx.lineTo(0, headerH);
            ctx.lineTo(0, 15);
            ctx.quadraticCurveTo(0, 0, 15, 0);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            const holeW = bW * 0.3;
            const holeH = 10;
            drawRoundedRect(ctx, (bW - holeW) / 2, headerH / 2 - holeH / 2, holeW, holeH, 5);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 14px sans-serif"
            const bottomY = bH - frameBottomSpace;
            ctx.fillStyle = "#f8fafc"; // Light gray bottom
            ctx.fillRect(0, bottomY, bW, frameBottomSpace);


            drawText(ctx, frameText, bW / 2, bottomY + frameBottomSpace / 2, frameColor, frameBottomSpace * 0.4);


            const iW = size - margin * 2;
            const iX = (bW - iW) / 2;

            const availH = bottomY - headerH;
            const iY = headerH + (availH - iW) / 2;

            qrXStart = iX + padding;
            qrYStart = iY + padding;
            qrDisplaySize = iW - padding * 2;
        }
        else if (frameMode === 'modern-card') {
            drawRoundedRect(ctx, margin, margin, size - margin * 2, size + frameBottomSpace - margin * 2, cornerRadius);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.fillStyle = frameColor;
            ctx.save();
            drawRoundedRect(ctx, margin, margin, size - margin * 2, size + frameBottomSpace - margin * 2, cornerRadius);
            ctx.clip();
            ctx.fillRect(margin, size - margin, size - margin * 2, frameBottomSpace + margin);
            ctx.restore();
            drawText(ctx, frameText, size / 2, size + frameBottomSpace / 2 - margin, '#ffffff', frameBottomSpace * 0.4);
            qrYStart = margin + padding;
        }
        else if (frameMode === 'text-only') {
            drawRoundedRect(ctx, margin, frameTopSpace + margin, size - margin * 2, size - margin * 2, cornerRadius);
            drawText(ctx, frameText, size / 2, size + frameBottomSpace / 2 - margin, frameColor, frameBottomSpace * 0.4);
        }
        else if (frameMode === 'top-bubble') {
            const bubbleH = frameTopSpace * 0.7;
            const bubbleW = size * 0.6;
            const bubbleX = (size - bubbleW) / 2;
            const bubbleY = margin;
            ctx.fillStyle = frameColor;
            drawBubble(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 15);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(size / 2, bubbleY + bubbleH + 10);
            ctx.quadraticCurveTo(size / 2 - 10, bubbleY + bubbleH, size / 2 - 20, bubbleY + bubbleH - 5);
            ctx.lineTo(size / 2 + 20, bubbleY + bubbleH - 5);
            ctx.quadraticCurveTo(size / 2 + 10, bubbleY + bubbleH, size / 2, bubbleY + bubbleH + 10);
            ctx.fill();
            drawText(ctx, frameText, size / 2, bubbleY + bubbleH / 2, '#ffffff', bubbleH * 0.5);
            drawRoundedRect(ctx, margin, frameTopSpace + margin, size - margin * 2, size - margin * 2, cornerRadius);
        }
        else if (frameMode === 'bottom-bubble') {
            drawRoundedRect(ctx, margin, margin, size - margin * 2, size - margin * 2, cornerRadius);
            const bubbleH = frameBottomSpace * 0.7;
            const bubbleW = size * 0.6;
            const bubbleX = (size - bubbleW) / 2;
            const bubbleY = size + (frameBottomSpace - bubbleH) / 2;
            ctx.fillStyle = frameColor;
            drawBubble(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 15);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(size / 2, bubbleY - 10);
            ctx.quadraticCurveTo(size / 2 + 10, bubbleY, size / 2 + 20, bubbleY + 5);
            ctx.lineTo(size / 2 - 20, bubbleY + 5);
            ctx.quadraticCurveTo(size / 2 - 10, bubbleY, size / 2, bubbleY - 10);
            ctx.fill();
            drawText(ctx, frameText, size / 2, bubbleY + bubbleH / 2, '#ffffff', bubbleH * 0.5);
            qrYStart = margin + padding;
        }
        else if (frameMode === 'phone') {
            const phoneW = size - margin * 2;
            const phoneH = finalHeight - margin * 2;
            const phoneX = margin;
            const phoneY = margin;
            const screenMargin = phoneW * 0.05;
            ctx.fillStyle = frameColor;
            drawRoundedRect(ctx, phoneX, phoneY, phoneW, phoneH, 40);
            ctx.fill();
            const screenW = phoneW - screenMargin * 2;
            const screenH = phoneH - (frameTopSpace * 0.8) - (frameBottomSpace * 0.8);
            const screenX = phoneX + screenMargin;
            const screenY = phoneY + (frameTopSpace * 0.8);
            ctx.fillStyle = '#ffffff';
            drawRoundedRect(ctx, screenX, screenY, screenW, screenH, 5);
            ctx.fill();
            ctx.fillStyle = '#333';
            ctx.beginPath();
            ctx.arc(size / 2, phoneY + (frameTopSpace * 0.4), 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#444';
            drawRoundedRect(ctx, size / 2 - 30, phoneY + (frameTopSpace * 0.35), 60, 8, 4);
            ctx.fill();
            ctx.strokeStyle = '#444';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(size / 2, phoneY + phoneH - (frameBottomSpace * 0.4), 18, 0, Math.PI * 2);
            ctx.stroke();
            drawText(ctx, frameText, size / 2, screenY + screenH - (screenH * 0.1), '#000000', screenH * 0.08);
            qrDisplaySize = Math.min(screenW, screenH) * 0.7;
            qrXStart = (size - qrDisplaySize) / 2;
            qrYStart = screenY + (screenH - qrDisplaySize) / 2 - (screenH * 0.05);
        }
        else if (frameMode === 'polaroid') {
            ctx.shadowColor = "rgba(0, 0, 0, 0.15)";
            ctx.shadowBlur = 20;
            ctx.fillStyle = '#ffffff';
            drawRoundedRect(ctx, margin, margin, size - margin * 2, size + frameBottomSpace - margin * 2, 4);
            ctx.fill();
            ctx.shadowColor = "transparent";
            drawText(ctx, frameText, size / 2, size + frameBottomSpace / 2 - margin, frameColor, frameBottomSpace * 0.4, 'Courier New');
            qrYStart = margin + padding;
        }
        else if (frameMode === 'bag') {
            ctx.lineWidth = size * 0.04;
            ctx.strokeStyle = frameColor;
            ctx.beginPath();
            ctx.arc(size / 2, frameTopSpace + margin, size * 0.15, Math.PI, 0);
            ctx.stroke();
            ctx.fillStyle = frameColor;
            drawRoundedRect(ctx, margin, frameTopSpace + margin, size - margin * 2, size + frameBottomSpace - margin * 2, cornerRadius);
            ctx.fill();
            drawText(ctx, frameText, size / 2, size + frameTopSpace + frameBottomSpace / 2 - margin * 2, '#ffffff', frameBottomSpace * 0.4);
            const qrBoxSize = qrDisplaySize + padding;
            const qrBoxX = (size - qrBoxSize) / 2;
            const qrBoxY = frameTopSpace + margin + (size - margin * 2 - qrBoxSize) / 2;
            ctx.fillStyle = '#ffffff';
            drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 10);
            ctx.fill();
            qrYStart = qrBoxY + padding / 2;
            qrXStart = qrBoxX + padding / 2;
        }
        else if (frameMode === 'ribbon-bottom') {
            drawRoundedRect(ctx, margin, frameTopSpace + margin, size - margin * 2, size - margin * 2, cornerRadius);
            const ribH = frameBottomSpace * 0.6;
            const ribW = size * 0.7;
            const ribX = (size - ribW) / 2;
            const ribY = size + (frameBottomSpace - ribH) / 2 - margin - 10;
            ctx.fillStyle = frameColor;
            ctx.fillRect(ribX, ribY, ribW, ribH);
            ctx.beginPath();
            ctx.moveTo(ribX, ribY + ribH);
            ctx.lineTo(ribX - 10, ribY + ribH + 10);
            ctx.lineTo(ribX, ribY + ribH / 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(ribX + ribW, ribY + ribH);
            ctx.lineTo(ribX + ribW + 10, ribY + ribH + 10);
            ctx.lineTo(ribX + ribW, ribY + ribH / 2);
            ctx.fill();
            drawText(ctx, frameText, size / 2, ribY + ribH / 2, '#ffffff', ribH * 0.6);
        }
        else if (frameMode === 'sleek-pill') {
            drawRoundedRect(ctx, margin, frameTopSpace + margin, size - margin * 2, size - margin * 2, cornerRadius);
            const pillH = frameBottomSpace * 0.6;
            const pillW = size * 0.5;
            const pillX = (size - pillW) / 2;
            const pillY = size - margin - (pillH / 2);
            ctx.save();
            ctx.shadowColor = "rgba(0,0,0,0.2)";
            ctx.shadowBlur = 10;
            ctx.fillStyle = frameColor;
            drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
            ctx.fill();
            ctx.restore();
            drawText(ctx, frameText, size / 2, pillY + pillH / 2, '#ffffff', pillH * 0.5);
        }
        else if (frameMode === 'brackets') {
            const bLen = size * 0.15;
            const bThick = size * 0.015;
            const offset = margin;
            ctx.fillStyle = frameColor;
            ctx.fillRect(offset, offset, bLen, bThick);
            ctx.fillRect(offset, offset, bThick, bLen);
            ctx.fillRect(size - offset - bLen, offset, bLen, bThick);
            ctx.fillRect(size - offset - bThick, offset, bThick, bLen);
            ctx.fillRect(offset, size - offset - bThick, bLen, bThick);
            ctx.fillRect(offset, size - offset - bLen, bThick, bLen);
            ctx.fillRect(size - offset - bLen, size - offset - bThick, bLen, bThick);
            ctx.fillRect(size - offset - bThick, size - offset - bLen, bThick, bLen);
            drawText(ctx, frameText, size / 2, size + frameBottomSpace / 2 - margin, frameColor, frameBottomSpace * 0.4);
            if (format === 'jpg' || !isDownload) {
                ctx.fillStyle = '#ffffff';
            }
        }
        else if (frameMode === 'ticket') {
            const tMargin = margin;
            const tW = finalWidth - tMargin * 2;
            const tH = finalHeight - tMargin * 2;
            const tX = tMargin;
            const tY = tMargin;
            const notchRadius = size * 0.05;
            const cornerRad = 8;
            ctx.fillStyle = frameColor;
            ctx.beginPath();
            ctx.moveTo(tX + cornerRad, tY);
            ctx.lineTo(tX + tW - cornerRad, tY);
            ctx.quadraticCurveTo(tX + tW, tY, tX + tW, tY + cornerRad);
            ctx.lineTo(tX + tW, tY + tH / 2 - notchRadius);
            ctx.arc(tX + tW, tY + tH / 2, notchRadius, 1.5 * Math.PI, 0.5 * Math.PI, true);
            ctx.lineTo(tX + tW, tY + tH - cornerRad);
            ctx.quadraticCurveTo(tX + tW, tY + tH, tX + tW - cornerRad, tY + tH);
            ctx.lineTo(tX + cornerRad, tY + tH);
            ctx.quadraticCurveTo(tX, tY + tH, tX, tY + tH - cornerRad);
            ctx.lineTo(tX, tY + tH / 2 + notchRadius);
            ctx.arc(tX, tY + tH / 2, notchRadius, 0.5 * Math.PI, 1.5 * Math.PI, true);
            ctx.lineTo(tX, tY + cornerRad);
            ctx.quadraticCurveTo(tX, tY, tX + cornerRad, tY);
            ctx.closePath();
            ctx.fill();
            const iW = size - margin * 2;
            const iX = (finalWidth - iW) / 2;
            const iY = frameTopSpace + margin;
            ctx.fillStyle = '#ffffff';
            drawRoundedRect(ctx, iX, iY, iW, iW, 8);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.setLineDash([6, 6]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(tX + notchRadius + 5, tY + tH / 2);
            ctx.lineTo(tX + tW - notchRadius - 5, tY + tH / 2);
            ctx.stroke();
            ctx.setLineDash([]);
            drawText(ctx, frameText, finalWidth / 2, tY + tH - (frameBottomSpace * 0.5), '#ffffff', frameBottomSpace * 0.4, 'Courier New');
            qrXStart = iX + padding;
            qrYStart = iY + padding;
            qrDisplaySize = iW - padding * 2;
        }
        else if (frameMode === 'gift-pop') {
            const boxX = margin;
            const boxH = (size + frameBottomSpace) * 0.6;
            const boxY = finalHeight - boxH - margin;
            const boxW = finalWidth - margin * 2;
            ctx.fillStyle = frameColor;
            drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 10);
            ctx.fill();
            const lidH = boxH * 0.2;
            const lidW = boxW + 20;
            const lidX = boxX - 10;
            const lidY = boxY - lidH * 0.5;
            ctx.save();
            ctx.translate(lidX + lidW / 2, lidY + lidH / 2);
            ctx.rotate(-Math.PI / 12);
            ctx.fillStyle = frameColor;
            drawRoundedRect(ctx, -lidW / 2, -lidH / 2, lidW, lidH, 5);
            ctx.fill();
            ctx.restore();
            ctx.fillStyle = "rgba(255,255,255,0.3)";
            const ribW = boxW * 0.15;
            ctx.fillRect(boxX + (boxW - ribW) / 2, boxY, ribW, boxH);
            const iW = size * 0.7;
            const iX = (finalWidth - iW) / 2;
            const iY = frameTopSpace + margin + 20;
            ctx.fillStyle = "rgba(0,0,0,0.1)";
            ctx.beginPath();
            ctx.ellipse(finalWidth / 2, boxY + 10, iW / 2 + 10, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            drawRoundedRect(ctx, iX, iY, iW, iW, 10);
            ctx.fill();
            drawText(ctx, frameText, finalWidth / 2, boxY + boxH / 2, '#ffffff', boxH * 0.2);
            qrXStart = iX + padding;
            qrYStart = iY + padding;
            qrDisplaySize = iW - padding * 2;
        }
        else if (frameMode === 'gift-inside') {
            const boxX = margin;
            const boxH = (size + frameTopSpace + frameBottomSpace) * 0.7;
            const boxY = finalHeight - boxH - margin;
            const boxW = finalWidth - margin * 2;
            ctx.fillStyle = frameColor;
            ctx.fillRect(boxX, boxY, boxW, boxH);
            ctx.fillStyle = "rgba(0,0,0,0.1)";
            ctx.fillRect(boxX + 10, boxY + 10, boxW - 20, boxH - 10);
            const iW = size * 0.65;
            const iX = (finalWidth - iW) / 2;
            const iY = boxY + boxH - iW - (boxH * 0.1);
            ctx.fillStyle = '#ffffff';
            drawRoundedRect(ctx, iX, iY, iW, iW, 10);
            ctx.fill();
            const frontH = boxH * 0.4;
            const frontY = boxY + boxH - frontH;
            ctx.fillStyle = frameColor;
            drawRoundedRect(ctx, boxX, frontY, boxW, frontH, 10);
            ctx.fill();
            ctx.fillStyle = "rgba(255,255,255,0.3)";
            const ribW = boxW * 0.15;
            ctx.fillRect(boxX + (boxW - ribW) / 2, frontY, ribW, frontH);
            drawText(ctx, frameText, finalWidth / 2, frontY + frontH / 2, '#ffffff', frontH * 0.3);
            qrXStart = iX + padding;
            qrYStart = iY + padding;
            qrDisplaySize = iW - padding * 2;
        }
        else if (frameMode === 'stamp') {
            const sX = 0; const sY = 0;
            const sW = finalWidth; const sH = finalHeight;
            const waveSize = 10;
            ctx.fillStyle = frameColor;
            ctx.fillRect(sX, sY, sW, sH);
            ctx.globalCompositeOperation = "destination-out";
            ctx.fillStyle = "#000000";
            for (let i = 0; i < sW; i += waveSize * 2.5) {
                ctx.beginPath(); ctx.arc(i, 0, waveSize, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(i, sH, waveSize, 0, Math.PI * 2); ctx.fill();
            }
            for (let i = 0; i < sH; i += waveSize * 2.5) {
                ctx.beginPath(); ctx.arc(0, i, waveSize, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(sW, i, waveSize, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalCompositeOperation = "source-over";
            const iW = size - margin * 2;
            const iX = (finalWidth - iW) / 2;
            const iY = frameTopSpace + margin;
            ctx.fillStyle = "#ffffff";
            drawRoundedRect(ctx, iX, iY, iW, iW, 4);
            ctx.fill();
            drawText(ctx, frameText, finalWidth / 2, sH - (frameBottomSpace * 0.6), '#ffffff', frameBottomSpace * 0.35);
            qrXStart = iX + padding;
            qrYStart = iY + padding;
            qrDisplaySize = iW - padding * 2;
        }
        else if (frameMode === 'hexagon') {
            const cX = finalWidth / 2;
            const cY = finalHeight / 2;
            const R = Math.min(finalWidth, finalHeight) / 2 - margin;
            ctx.fillStyle = frameColor;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (Math.PI / 3) * i - Math.PI / 2;
                const vx = cX + R * Math.cos(a);
                const vy = cY + R * Math.sin(a);
                if (i === 0) ctx.moveTo(vx, vy);
                else ctx.lineTo(vx, vy);
            }
            ctx.closePath();
            ctx.fill();
            const rInner = R - (frameTopSpace * 0.6);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (Math.PI / 3) * i - Math.PI / 2;
                const vx = cX + rInner * Math.cos(a);
                const vy = cY + rInner * Math.sin(a);
                if (i === 0) ctx.moveTo(vx, vy);
                else ctx.lineTo(vx, vy);
            }
            ctx.closePath();
            ctx.fill();
            drawText(ctx, frameText, cX, finalHeight - margin - (frameBottomSpace * 0.5), '#ffffff', frameBottomSpace * 0.35);
            const qrBoxSize = (rInner * Math.sqrt(3)) * 0.85;
            qrDisplaySize = qrBoxSize;
            qrXStart = cX - qrDisplaySize / 2;
            qrYStart = cY - qrDisplaySize / 2;
        }
        else if (frameMode === 'leaf') {
            const lX = margin;
            const lY = margin;
            const lW = size - margin * 2;
            const lH = size + frameBottomSpace - margin * 2;
            const lRadius = size * 0.35;
            ctx.fillStyle = frameColor;
            ctx.beginPath();
            ctx.moveTo(lX + lRadius, lY);
            ctx.lineTo(lX + lW, lY);
            ctx.lineTo(lX + lW, lY + lH - lRadius);
            ctx.quadraticCurveTo(lX + lW, lY + lH, lX + lW - lRadius, lY + lH);
            ctx.lineTo(lX, lY + lH);
            ctx.lineTo(lX, lY + lRadius);
            ctx.quadraticCurveTo(lX, lY, lX + lRadius, lY);
            ctx.fill();
            drawText(ctx, frameText, size / 2, lY + lH - (frameBottomSpace * 0.6), '#ffffff', frameBottomSpace * 0.4);
            qrYStart = margin + padding;
        }
        else if (frameMode === 'tech') {
            const borderW = finalWidth;
            const borderH = finalHeight;
            ctx.fillStyle = '#111827';
            ctx.fillRect(0, 0, borderW, borderH);
            ctx.shadowColor = frameColor;
            ctx.shadowBlur = 20;
            ctx.strokeStyle = frameColor;
            ctx.lineWidth = 8;
            const cornerLen = size * 0.2;
            const gap = 10;
            ctx.beginPath();
            ctx.moveTo(gap, gap + cornerLen); ctx.lineTo(gap, gap); ctx.lineTo(gap + cornerLen, gap);
            ctx.moveTo(borderW - gap - cornerLen, gap); ctx.lineTo(borderW - gap, gap); ctx.lineTo(borderW - gap, gap + cornerLen);
            ctx.moveTo(borderW - gap, borderH - gap - cornerLen); ctx.lineTo(borderW - gap, borderH - gap); ctx.lineTo(borderW - gap - cornerLen, borderH - gap);
            ctx.moveTo(gap + cornerLen, borderH - gap); ctx.lineTo(gap, borderH - gap); ctx.lineTo(gap, borderH - gap - cornerLen);
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.fillStyle = frameColor;
            const hudH = frameBottomSpace * 0.6;
            const hudW = size * 0.7;
            const hudX = (borderW - hudW) / 2;
            const hudY = borderH - frameBottomSpace + (frameBottomSpace - hudH) / 2;
            ctx.beginPath();
            ctx.moveTo(hudX - 10, hudY);
            ctx.lineTo(hudX + hudW + 10, hudY);
            ctx.lineTo(hudX + hudW, hudY + hudH);
            ctx.lineTo(hudX, hudY + hudH);
            ctx.fill();
            const innerW = size - margin * 2;
            const innerH = size - margin * 2;
            const innerX = (borderW - innerW) / 2;
            const innerY = frameTopSpace + margin;
            ctx.fillStyle = '#ffffff';
            drawRoundedRect(ctx, innerX, innerY, innerW, innerH, 4);
            ctx.fill();
            drawText(ctx, frameText, borderW / 2, hudY + hudH / 2, '#ffffff', hudH * 0.5, 'Courier New');
            qrXStart = innerX + padding;
            qrYStart = innerY + padding;
            qrDisplaySize = innerW - padding * 2;
        }
        else {
            // No Frame - FIX: Explicitly set White background
            if (!(imageMode === 'bg' && logoURL)) {
                // This ensures the quiet zone is white, not black (default)
                ctx.fillStyle = '#ffffff';
                drawRoundedRect(ctx, margin, margin, size - margin * 2, size - margin * 2, cornerRadius);
                ctx.fill();
            }
            qrYStart = margin + padding;
        }

        const drawQRModules = () => {
            ctx.drawImage(sourceCanvas, qrXStart, qrYStart, qrDisplaySize, qrDisplaySize);
        };

        if (imageMode === 'bg' && logoURL) {
            const bgImg = new Image();
            bgImg.crossOrigin = "Anonymous";
            bgImg.src = logoURL;
            bgImg.onload = () => {
                ctx.save();
                let clipY = margin;
                let clipH = size - margin * 2;
                if (frameMode === 'thick-border') { clipY = 0; clipH = finalHeight; }
                if (frameMode === 'modern-card') { clipY = margin; clipH = size + frameBottomSpace - margin * 2; }
                if (frameMode === 'top-bubble' || frameMode === 'bag' || frameMode === 'ribbon-bottom' || frameMode === 'sleek-pill') clipY = frameTopSpace + margin;
                if (frameMode === 'polaroid' || frameMode === 'bag') clipH = size + frameBottomSpace - margin * 2;
                if (frameMode === 'phone') { clipY = margin; clipH = finalHeight - margin * 2; }

                drawRoundedRect(ctx, margin, clipY, size - margin * 2, clipH, cornerRadius);
                ctx.clip();
                const blurAmount = document.getElementById('bgBlur').value;
                ctx.filter = `blur(${blurAmount}px)`;
                ctx.drawImage(bgImg, 0, 0, finalWidth, finalHeight);
                ctx.filter = 'none';
                ctx.globalCompositeOperation = 'source-over';
                ctx.restore();
                drawQRModules();
                drawLogoAndFinish(ctx, size, logoURL, targetCanvas, format, qrXStart, qrYStart, qrDisplaySize, finishDrawing);
            }
            bgImg.onerror = () => {
                drawQRModules();
                drawLogoAndFinish(ctx, size, logoURL, targetCanvas, format, qrXStart, qrYStart, qrDisplaySize, finishDrawing);
            }
        } else {
            drawQRModules();
            drawLogoAndFinish(ctx, size, logoURL, targetCanvas, format, qrXStart, qrYStart, qrDisplaySize, finishDrawing);
        }

    }, 50);
}

function drawLogoAndFinish(ctx, size, logoURL, targetCanvas, extension, qrX, qrY, qrSize, callback) {
    if (logoURL && imageMode === 'logo') {
        const logo = new Image();
        logo.crossOrigin = 'Anonymous';
        logo.onload = function () {
            const logoRatio = 0.18;
            const logoDrawSize = size * logoRatio;
            const logoX = qrX + (qrSize - logoDrawSize) / 2;
            const logoY = qrY + (qrSize - logoDrawSize) / 2;
            const backgroundPadding = size * 0.015;
            const holeDrawSize = logoDrawSize + (2 * backgroundPadding);
            const holeX = logoX - backgroundPadding;
            const holeY = logoY - backgroundPadding;
            const holeRadius = logoDrawSize * 0.2;

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            drawRoundedRect(ctx, holeX, holeY, holeDrawSize, holeDrawSize, holeRadius);
            ctx.fill();
            ctx.drawImage(logo, logoX, logoY, logoDrawSize, logoDrawSize);
            callback();
        };
        logo.onerror = callback;
        logo.src = logoURL;
    } else {
        callback();
    }
}

function performDownload(canvas, mimeType, extension) {
    if (extension === 'pdf') {
        const { jsPDF } = window.jspdf;
        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        const mmW = imgWidth * 0.264583;
        const mmH = imgHeight * 0.264583;
        const pdf = new jsPDF({
            orientation: imgWidth > imgHeight ? 'l' : 'p',
            unit: 'mm',
            format: [mmW, mmH]
        });
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, mmW, mmH);
        pdf.save(`qrcode-pro-${Date.now()}.pdf`);
    } else {
        canvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `qrcode-pro-${Date.now()}.${extension}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, mimeType, 1.0);
    }
}

function applyStylePreset(dark, light) {
    document.getElementById('colorDark').value = dark;
    document.getElementById('colorEyes').value = dark;
    document.getElementById('colorDarkEnd').value = dark;
    document.getElementById('colorLight').value = light;
    generateQR();
}

function handleLogoUpload(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function (e) {
            customLogoData = e.target.result;
            selectLogo(customLogoData, input.parentElement.querySelector('.logo-card'));
        }
        reader.readAsDataURL(input.files[0]);
    }
}

function selectLogo(url, el) {
    currentLogoURL = url;
    document.querySelectorAll('.logo-card').forEach(card => card.classList.remove('active', 'ring-2', 'ring-orange-500'));
    if (el) {
        if (el.classList.contains('logo-card')) {
            el.classList.add('active');
            if (el.innerText.includes('Upload')) el.classList.add('ring-2', 'ring-orange-500');
        }
    } else {
        document.querySelector('.logo-card').classList.add('active');
    }
    generateQR();
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

function drawBubble(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function drawText(ctx, text, x, y, color, size, font = 'sans-serif') {
    ctx.fillStyle = color;
    ctx.font = `bold ${Math.round(size)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
}

// --- BULK FUNCTIONS ---

function handleBulkUpload(input) {
    if (!input.files || !input.files[0]) return;
    const file = input.files[0];
    const reader = new FileReader();

    reader.onload = function (e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        bulkData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }); // Array of arrays

        if (bulkData.length < 1) {
            alert("File appears empty.");
            return;
        }

        bulkHeaders = bulkData[0];
        if (bulkHeaders.length === 1 && typeof bulkHeaders[0] !== 'string') {
            bulkHeaders = ["Column A"];
        }

        const dataColSelect = document.getElementById('bulkDataCol');
        const nameColSelect = document.getElementById('bulkNameCol');
        dataColSelect.innerHTML = '';
        nameColSelect.innerHTML = '<option value="-1">Auto-Number (1, 2, 3...)</option>';

        bulkHeaders.forEach((h, index) => {
            const opt1 = new Option(h || `Col ${index + 1}`, index);
            const opt2 = new Option(h || `Col ${index + 1}`, index);
            dataColSelect.add(opt1);
            nameColSelect.add(opt2);
        });

        if (bulkHeaders.length > 1) nameColSelect.selectedIndex = 1;

        document.getElementById('bulkUploadStep').classList.add('hidden');
        document.getElementById('bulkSettingsStep').classList.remove('hidden');
    };

    reader.readAsArrayBuffer(file);
}

function resetBulk() {
    document.getElementById('bulkFile').value = '';
    bulkData = [];
    document.getElementById('bulkSettingsStep').classList.add('hidden');
    document.getElementById('bulkUploadStep').classList.remove('hidden');
    document.getElementById('bulkProgressStep').classList.add('hidden');
}

async function startBulkGeneration() {
    document.getElementById('bulkSettingsStep').classList.add('hidden');
    document.getElementById('bulkProgressStep').classList.remove('hidden');
    const progressBar = document.getElementById('bulkProgressBar');
    const statusText = document.getElementById('bulkStatusText');

    const zip = new JSZip();
    const folder = zip.folder("qrcodes");

    const dataColIndex = parseInt(document.getElementById('bulkDataCol').value);
    const nameColIndex = parseInt(document.getElementById('bulkNameCol').value);

    const rows = bulkData.slice(1);
    const total = rows.length;

    for (let i = 0; i < total; i++) {
        const row = rows[i];
        const qrText = row[dataColIndex];

        if (!qrText) continue;

        let fileName = "";
        if (nameColIndex === -1 || !row[nameColIndex]) {
            fileName = `qrcode_${i + 1}`;
        } else {
            fileName = row[nameColIndex].toString().replace(/[^a-z0-9]/gi, '_'); // Sanitize
        }

        const pct = Math.round(((i + 1) / total) * 100);
        progressBar.style.width = `${pct}%`;
        statusText.innerText = `Generating ${i + 1} of ${total} (${fileName})`;

        try {
            const canvas = await new Promise(resolve => {
                setTimeout(() => {
                    renderTheQR(true, qrText, resolve);
                }, 20);
            });

            if (canvas) {
                const format = document.getElementById('formatSelect').value;
                if (format === 'pdf') {
                    const imgWidth = canvas.width;
                    const imgHeight = canvas.height;
                    const mmW = imgWidth * 0.264583;
                    const mmH = imgHeight * 0.264583;
                    const { jsPDF } = window.jspdf;
                    const pdf = new jsPDF({
                        orientation: imgWidth > imgHeight ? 'l' : 'p',
                        unit: 'mm',
                        format: [mmW, mmH]
                    });
                    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, mmW, mmH);

                    const pdfBlob = pdf.output('blob');
                    folder.file(`${fileName}.pdf`, pdfBlob);
                } else {
                    const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
                    const base64 = canvas.toDataURL(mime).split(',')[1];
                    folder.file(`${fileName}.${format}`, base64, { base64: true });
                }
            }
        } catch (err) {
            console.error("Skipped row due to error", err);
        }
    }

    statusText.innerText = "Compressing Zip...";

    zip.generateAsync({ type: "blob" }).then(function (content) {
        saveAs(content, "bulk_qrcodes.zip");
        statusText.innerText = "Download Started!";
        setTimeout(() => {
            resetBulk();
        }, 3000);
    });
}

init();



// 1. Right Click Disable
document.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    // alert("Security Alert: Content is protected!");
    return false;
});


// Keyboard Shortcuts Disable (F12, Ctrl+Shift+I, Ctrl+S, Ctrl+U, etc.)
document.addEventListener('keydown', function (e) {
    // F12 (DevTools)
    if (e.key === 'F12') {
        e.preventDefault();
        return false;
    }

    // Ctrl + Shift + I (Inspect)
    if (e.ctrlKey && e.shiftKey && e.key === 'I') {
        e.preventDefault();
        return false;
    }

    // Ctrl + Shift + J (Console)
    if (e.ctrlKey && e.shiftKey && e.key === 'J') {
        e.preventDefault();
        return false;
    }

    // Ctrl + Shift + C (Inspect Element)
    if (e.ctrlKey && e.shiftKey && e.key === 'C') {
        e.preventDefault();
        return false;
    }

    // Ctrl + U (View Source)
    if (e.ctrlKey && e.key === 'u') {
        e.preventDefault();
        return false;
    }

    // Ctrl + S (Save Page)
    if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        // alert("Downloading is disabled for security reasons.");
        return false;
    }
});
