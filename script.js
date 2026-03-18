import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getDatabase, ref, push, onValue, remove } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyApSoh9acL9qp0kyisrVno0l70yyBxOUJk",
    authDomain: "html5bchat.firebaseapp.com",
    databaseURL: "https://html5bchat-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "html5bchat",
    storageBucket: "html5bchat.firebasestorage.app",
    messagingSenderId: "613284966718",
    appId: "1:613284966718:web:8f66cff299be1b2fdf3c6f"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let username = localStorage.getItem("html5b_username");
if (!username) {
    username = prompt("Enter username:");
    if (username) localStorage.setItem("html5b_username", username);
}
const isMod = username === "A_ee12.mod01";

const ui = document.createElement("div");
ui.style = "position:fixed; top:0; left:0; width:100vw; height:100vh; z-index:99999; display:none; background:rgba(0,0,0,0.85); font-family:sans-serif; flex-direction:row;";
document.body.appendChild(ui);

const sidebar = document.createElement("div");
sidebar.style = "width:320px; height:100%; background:#222; color:white; overflow-y:auto; padding:15px; box-sizing:border-box; border-right:2px solid #444;";
ui.appendChild(sidebar);
sidebar.innerHTML = "<h3>Gallery</h3><ul id='draw-list' style='list-style:none; padding:0;'></ul>";

const drawArea = document.createElement("div");
drawArea.style = "flex-grow:1; display:flex; flex-direction:column; align-items:center; justify-content:center; position:relative;";
ui.appendChild(drawArea);

const canvas = document.createElement("canvas");
canvas.width = 300; 
canvas.height = 300;
canvas.style = "width:min(80vh, 600px); height:min(80vh, 600px); background:white; cursor:crosshair; image-rendering:pixelated; border:5px solid #555;";
drawArea.appendChild(canvas);
const ctx = canvas.getContext("2d");
ctx.fillStyle = "white";
ctx.fillRect(0, 0, 300, 300);

const tools = document.createElement("div");
tools.style = "margin-top:20px; display:flex; gap:10px; background:#333; padding:15px; border-radius:8px;";
drawArea.appendChild(tools);

const descInput = document.createElement("input");
descInput.placeholder = "Description (120 chars)";
descInput.maxLength = 120;
descInput.style = "width:250px; padding:5px;";

const clearBtn = document.createElement("button");
clearBtn.textContent = "Reset Canvas";
clearBtn.onclick = () => { if(confirm("Clear everything?")) ctx.fillRect(0,0,300,300); };

const sendBtn = document.createElement("button");
sendBtn.textContent = "SEND";
sendBtn.style = "background:#28a745; color:white; border:none; padding:5px 15px; cursor:pointer; font-weight:bold;";

tools.append(descInput, clearBtn, sendBtn);

let isDrawing = false;
let brushSize = 4;
let brushColor = "#000000";

const colorInput = document.createElement("input");
colorInput.type = "color";
colorInput.oninput = (e) => brushColor = e.target.value;

window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") ui.style.display = ui.style.display === "none" ? "flex" : "none";
    if (ui.style.display === "flex" && document.activeElement !== descInput) {
        if (e.key === "1") colorInput.click();
        if (e.key === "2") brushSize = Math.max(1, brushSize - 2);
        if (e.key === "3") brushSize += 2;
    }
});

const getCoords = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (e.clientX - rect.left) * (canvas.width / rect.width),
        y: (e.clientY - rect.top) * (canvas.height / rect.height)
    };
};

canvas.onmousedown = (e) => { isDrawing = true; const p = getCoords(e); ctx.fillStyle = brushColor; ctx.beginPath(); ctx.arc(p.x, p.y, brushSize, 0, Math.PI*2); ctx.fill(); };
window.onmouseup = () => isDrawing = false;
canvas.onmousemove = (e) => {
    if (!isDrawing) return;
    const p = getCoords(e);
    ctx.fillStyle = brushColor;
    ctx.beginPath();
    ctx.arc(p.x, p.y, brushSize, 0, Math.PI*2);
    ctx.fill();
};

sendBtn.onclick = () => {
    const data = canvas.toDataURL("image/webp", 0.7);
    push(ref(db, "drawings"), {
        author: username,
        description: descInput.value,
        image: data,
        timestamp: Date.now()
    }).then(() => {
        alert("Sent!");
        ctx.fillRect(0,0,300,300);
        descInput.value = "";
    });
};

onValue(ref(db, "drawings"), (snap) => {
    const list = document.getElementById("draw-list");
    list.innerHTML = "";
    snap.forEach((child) => {
        const val = child.val();
        const li = document.createElement("li");
        li.style = "margin-bottom:20px; border-bottom:1px solid #444; padding-bottom:10px;";
        li.innerHTML = `<div style='font-size:14px;'><b>${val.author}</b></div><div style='font-size:11px; color:#aaa;'>${val.description || ""}</div>`;

        const img = document.createElement("img");
        img.src = val.image;
        img.style = "width:100%; margin-top:5px; cursor:zoom-in; border:1px solid #555; image-rendering:pixelated;";
        img.onclick = () => {
            const over = document.createElement("div");
            over.style = "position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.95); z-index:100000; display:flex; align-items:center; justify-content:center;";
            const fullImg = document.createElement("img");
            fullImg.src = val.image;
            fullImg.style = "max-width:95%; max-height:95%; image-rendering:pixelated;";
            over.appendChild(fullImg);
            over.onclick = () => over.remove();
            document.body.appendChild(over);
        };

        li.appendChild(img);
        if(isMod) {
            const del = document.createElement("button");
            del.textContent = "DEL";
            del.onclick = () => remove(ref(db, `drawings/${child.key}`));
            li.appendChild(del);
        }
        list.prepend(li);
    });
});
