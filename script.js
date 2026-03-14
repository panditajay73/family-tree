// script.js
// Bidirectional blur with dark mode toggle support

document.addEventListener("DOMContentLoaded", () => {
  const connectors = document.querySelector(".connectors");
  const treeContainer = document.getElementById("treeContainer");
  const themeToggle = document.getElementById("themeToggle");
  let currentActiveNode = null;
  let blurDirection = "down"; // "down" or "up"
  const DELAY_MS = 80; // per-level cascade delay (ms)
  const ANIM_MS = 400; // must match CSS animation-duration (ms)

  // -------------------------------
  // THEME TOGGLE (Dark / Light)
  // -------------------------------
//const themeToggle = document.getElementById("themeToggle");

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");

    // Set initial icon
if (themeToggle) {
  themeToggle.textContent = document.body.classList.contains("dark") ? "☀️" : "🌙";
}

    // Re-draw connectors (for contrast)
    setTimeout(() => drawAllConnectors(), 300);
  });
}


  // Set initial icon on load
  if (themeToggle) {
    themeToggle.innerHTML = document.body.classList.contains("dark")
      ? '<i class="fas fa-sun"></i>'
      : '<i class="fas fa-moon"></i>';
  }

  // -------------------------------
  // Tree Initialization
  // -------------------------------
  assignNodeIdsAndToggleButtons();
  attachExpandListeners();

  setTimeout(() => {
    drawAllConnectors();
    applyPathHighlight(); // initial state
  }, 300);

  window.addEventListener("resize", () => {
    drawAllConnectors();
  });

  // -------------------------------
  // Utilities
  // -------------------------------
  function assignNodeIdsAndToggleButtons() {
    let counter = 1;
    document.querySelectorAll(".node").forEach(node => {
      if (!node.dataset.nodeId) node.dataset.nodeId = "n" + counter++;
      const childrenContainer = node.querySelector(":scope > .children");
      const expandBtn = node.querySelector(":scope > .node-content > .expand-btn");
      const hasChildNodes = childrenContainer && childrenContainer.querySelectorAll(".node").length > 0;
      if (!hasChildNodes) {
        if (expandBtn) expandBtn.style.display = "none";
      } else {
        if (expandBtn) expandBtn.style.display = "";
      }
    });
  }

  function attachExpandListeners() {
    document.querySelectorAll(".expand-btn").forEach(btn => {
      btn.addEventListener("click", e => {
        const node = e.target.closest(".node");
        if (!node) return;
        const children = node.querySelector(":scope > .children");
        if (!children) return;

        const isVisible = getComputedStyle(children).display === "block";

        if (isVisible) {
          // === COLLAPSE ===
          blurDirection = "up";
          applyPathHighlight(node);
          const maxDepth = getMaxDepth();
          const totalDelay = maxDepth * DELAY_MS + ANIM_MS + 80;

          setTimeout(() => {
            children.style.display = "none";
            btn.textContent = "+";
            if (currentActiveNode === node) {
              const parent = node.parentElement ? node.parentElement.closest(".node") : null;
              currentActiveNode = parent;
            }
            drawAllConnectors();
            applyPathHighlight();
          }, totalDelay);
        } else {
          // === EXPAND ===
          blurDirection = "down";
          children.style.display = "block";
          btn.textContent = "−";
          openAncestors(node);
          currentActiveNode = node;
          applyPathHighlight();
          setTimeout(drawAllConnectors, 250);
        }
      });
    });
  }

  function openAncestors(node) {
    let cur = node.parentElement ? node.parentElement.closest(".node") : null;
    while (cur) {
      const children = cur.querySelector(":scope > .children");
      const btn = cur.querySelector(":scope > .node-content > .expand-btn");
      if (children && getComputedStyle(children).display !== "block") {
        children.style.display = "block";
        if (btn) btn.textContent = "−";
      } else if (btn) {
        btn.textContent = getComputedStyle(children).display === "block" ? "−" : "+";
      }
      cur = cur.parentElement ? cur.parentElement.closest(".node") : null;
    }
  }

  // -------------------------------
  // Drawing Connectors
  // -------------------------------
  const branchColors = ["#007bff", "#ff6347", "#28a745", "#ff9800", "#9c27b0", "#00bcd4"];

  function drawAllConnectors() {
    if (!connectors) return;
    connectors.innerHTML = "";

    const root = document.querySelector("#node1") || document.querySelector(".node");
    if (!root) return;

    const svgRect = connectors.getBoundingClientRect();
    const rootRect = root.querySelector(".node-content").getBoundingClientRect();
    const rootChildren = root.querySelectorAll(":scope > .children > .node");

    rootChildren.forEach((childNode, idx) => {
      const childContent = childNode.querySelector(":scope > .node-content");
      if (!childContent || !childContent.offsetParent) return;
      const childRect = childContent.getBoundingClientRect();

      const startX = rootRect.left + rootRect.width / 2 - svgRect.left;
      const startY = rootRect.bottom - svgRect.top;
      const endX = childRect.left + childRect.width / 2 - svgRect.left;
      const endY = childRect.top - svgRect.top;

      const color = branchColors[idx % branchColors.length];
      drawPathForNodes(root, childNode, startX, startY, endX, endY, color);
      drawSubtreeConnectors(childNode, color);
    });

    applyPathHighlight();
  }

  function drawSubtreeConnectors(parentNode, color) {
    const svgRect = connectors.getBoundingClientRect();
    const parentContent = parentNode.querySelector(":scope > .node-content");
    if (!parentContent || !parentContent.offsetParent) return;
    const parentRect = parentContent.getBoundingClientRect();

    const childNodes = parentNode.querySelectorAll(":scope > .children > .node");
    childNodes.forEach(childNode => {
      const childContent = childNode.querySelector(":scope > .node-content");
      if (!childContent || !childContent.offsetParent) return;
      const childRect = childContent.getBoundingClientRect();

      const startX = parentRect.left + parentRect.width / 2 - svgRect.left;
      const startY = parentRect.bottom - svgRect.top;
      const endX = childRect.left + childRect.width / 2 - svgRect.left;
      const endY = childRect.top - svgRect.top;

      drawPathForNodes(parentNode, childNode, startX, startY, endX, endY, color);
      drawSubtreeConnectors(childNode, color);
    });
  }

  function drawPathForNodes(parentNode, childNode, startX, startY, endX, endY, color) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const curve = `M${startX},${startY} C${startX},${(startY + endY) / 2} ${endX},${(startY + endY) / 2} ${endX},${endY}`;
    path.setAttribute("d", curve);
    path.setAttribute("stroke", color);
    path.setAttribute("stroke-width", "2");
    path.setAttribute("fill", "none");
    path.dataset.from = parentNode.dataset.nodeId || "";
    path.dataset.to = childNode.dataset.nodeId || "";
    path.classList.add("connector-path");
    connectors.appendChild(path);
  }

  // -------------------------------
  // Highlight & Blur Logic
  // -------------------------------
  function applyPathHighlight(collapseNode = null) {
    const nodeEls = Array.from(document.querySelectorAll(".node"));
    const nodeContents = document.querySelectorAll(".node-content");
    const connectorPaths = document.querySelectorAll(".connector-path");

    // Only handle blur classes, keep dark/light intact
    if (treeContainer) {
      treeContainer.classList.forEach(cls => {
        if (cls.startsWith("blur-")) treeContainer.classList.remove(cls);
      });
      treeContainer.classList.add(blurDirection === "up" ? "blur-up" : "blur-down");
    }

    const depths = {};
    let maxDepth = 0;
    nodeEls.forEach(n => {
      const id = n.dataset.nodeId || "";
      const d = getDepth(n);
      depths[id] = d;
      if (d > maxDepth) maxDepth = d;
    });

    let visibleNodes = new Set();

    if (collapseNode) {
      nodeEls.forEach(n => {
        const id = n.dataset.nodeId;
        if (!id) return;
        if (!isDescendant(n, collapseNode)) visibleNodes.add(id);
      });
    } else if (!currentActiveNode) {
      nodeContents.forEach(nc => {
        nc.classList.remove("blurred");
        nc.style.animationDelay = "";
      });
      connectorPaths.forEach(p => {
        p.classList.remove("blurred");
        p.style.transitionDelay = "";
      });
      return;
    } else {
      let cur = currentActiveNode;
      while (cur) {
        if (cur.dataset.nodeId) visibleNodes.add(cur.dataset.nodeId);
        cur = cur.parentElement ? cur.parentElement.closest(".node") : null;
      }
      const childNodes = Array.from(currentActiveNode.querySelectorAll(":scope > .children > .node"));
      childNodes.forEach(n => {
        if (n.dataset.nodeId) visibleNodes.add(n.dataset.nodeId);
      });
    }

    nodeEls.forEach(node => {
      const nc = node.querySelector(":scope > .node-content");
      if (!nc) return;
      const id = node.dataset.nodeId || "";
      const depth = depths[id] || 0;

      const delayMs =
        blurDirection === "down" ? depth * DELAY_MS : (maxDepth - depth) * DELAY_MS;

      if (!visibleNodes.has(id)) {
        nc.style.animationDelay = delayMs + "ms";
        nc.classList.add("blurred");
      } else {
        nc.classList.remove("blurred");
        nc.style.animationDelay = "";
      }
    });

    connectorPaths.forEach(path => {
      const from = path.dataset.from;
      const to = path.dataset.to;
      const depthFrom = depths[from] || 0;
      const depthTo = depths[to] || 0;
      const avgDepth = (depthFrom + depthTo) / 2;

      const connDelayMs =
        blurDirection === "down" ? avgDepth * DELAY_MS : (maxDepth - avgDepth) * DELAY_MS;

      path.style.transitionDelay = connDelayMs + "ms";
      const connected = visibleNodes.has(from) && visibleNodes.has(to);
      if (connected) path.classList.remove("blurred");
      else path.classList.add("blurred");
    });
  }

  // -------------------------------
  // Helper Functions
  // -------------------------------
  function getDepth(node) {
    let depth = 0;
    let cur = node.parentElement ? node.parentElement.closest(".node") : null;
    while (cur) {
      depth++;
      cur = cur.parentElement ? cur.parentElement.closest(".node") : null;
    }
    return depth;
  }

  function getMaxDepth() {
    let max = 0;
    document.querySelectorAll(".node").forEach(n => {
      const d = getDepth(n);
      if (d > max) max = d;
    });
    return max;
  }

  function isDescendant(node, ancestor) {
    if (!ancestor || !node) return false;
    if (ancestor === node) return false;
    return ancestor.contains(node);
  }

  // -------------------------------
  // Capture / Download (unchanged)
  // -------------------------------
  window.captureAndDownload = async function (format) {
    document.querySelectorAll(".node-content").forEach(el => {
      el.style.boxShadow = "none";
      el.style.transform = "none";
    });

    await new Promise(r => setTimeout(r, 250));

    const treeContainerEl = document.getElementById("treeContainer");
    const rect = treeContainerEl.getBoundingClientRect();
    const options = {
      scale: 2,
      useCORS: true,
      backgroundColor: getComputedStyle(document.body).backgroundColor,
      width: rect.width,
      height: rect.height,
      onclone: doc => {
        doc.querySelectorAll(".node-content").forEach(el => {
          el.style.position = "relative";
          el.style.zIndex = "2";
        });
        doc.querySelectorAll(".connectors").forEach(el => (el.style.zIndex = "1"));
      }
    };

    const canvas = await html2canvas(treeContainerEl, options);
    const data = canvas.toDataURL("image/png");

    document.querySelectorAll(".node-content").forEach(el => {
      el.style.boxShadow = "";
      el.style.transform = "";
    });

    if (format === "pdf") {
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF("l", "pt", [canvas.width, canvas.height]);
      pdf.addImage(data, "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save("family_tree.pdf");
    } else {
      const mime = format === "jpg" ? "image/jpeg" : "image/png";
      const link = document.createElement("a");
      link.href = canvas.toDataURL(mime, 1.0);
      link.download = `family_tree.${format}`;
      link.click();
    }
  };
});

document.getElementById("downloadTree").addEventListener("click", generatePDF);

async function generatePDF(){

const { jsPDF } = window.jspdf;

const root = document.querySelector("#node1");
const listHTML = "<ul>" + buildTreeList(root) + "</ul>";

document.getElementById("pdfTreeList").innerHTML = listHTML;

const staticElement = document.getElementById("pdfStatic");
const treeElement = document.getElementById("pdfTreeList");

const pdf = new jsPDF("p","mm","a4");

const pageWidth = pdf.internal.pageSize.getWidth();
const pageHeight = pdf.internal.pageSize.getHeight();

const margin = 20;
const usableWidth = pageWidth - margin*2;
const usableHeight = pageHeight - margin*2;

function drawBorder(){
pdf.setLineWidth(1.2);
pdf.rect(5,5,pageWidth-10,pageHeight-10);

pdf.setLineWidth(0.3);
pdf.rect(8,8,pageWidth-16,pageHeight-16);
}

/* ---------- PAGE 1 (STATIC DETAILS) ---------- */

const canvas1 = await html2canvas(staticElement,{
scale:2,
useCORS:true,
backgroundColor:"#ffffff"
});

const imgWidth1 = usableWidth;
const imgHeight1 = canvas1.height * imgWidth1 / canvas1.width;

drawBorder();

pdf.addImage(
canvas1.toDataURL("image/png"),
"PNG",
margin,
margin,
imgWidth1,
imgHeight1
);

/* ---------- PAGE 2+ (TREE) ---------- */

const canvas2 = await html2canvas(treeElement,{
scale:2,
useCORS:true,
backgroundColor:"#ffffff"
});

const pageCanvas = document.createElement("canvas");
const pageCtx = pageCanvas.getContext("2d");

const pageHeightPx = canvas2.width * usableHeight / usableWidth;

let renderedHeight = 0;

while(renderedHeight < canvas2.height){

pageCanvas.width = canvas2.width;
pageCanvas.height = Math.min(pageHeightPx, canvas2.height - renderedHeight);

pageCtx.clearRect(0,0,pageCanvas.width,pageCanvas.height);

pageCtx.drawImage(
canvas2,
0,
renderedHeight,
canvas2.width,
pageCanvas.height,
0,
0,
canvas2.width,
pageCanvas.height
);

const imgData = pageCanvas.toDataURL("image/png");

pdf.addPage();
drawBorder();

const imgHeight = pageCanvas.height * usableWidth / pageCanvas.width;

pdf.addImage(
imgData,
"PNG",
margin,
margin,
usableWidth,
imgHeight
);

renderedHeight += pageHeightPx;
}

pdf.save("Pandey_Family_Tree.pdf");
}

/* ---------- BUILD TREE LIST ---------- */

function buildTreeList(node){

const name = node.querySelector(":scope > .node-content h3");

if(!name) return "";

let html = "<li>" + name.textContent;

const children = node.querySelectorAll(":scope > .children > .node");

if(children.length > 0){

html += "<ul>";

children.forEach(child=>{
html += buildTreeList(child);
});

html += "</ul>";
}

html += "</li>";

return html;
}
const modal = document.getElementById("infoModal");
const btn = document.getElementById("openInfoModal");
const closeBtn = document.getElementById("closeModal");

btn.onclick = function(){
modal.classList.add("show");
}

closeBtn.onclick = function(){
modal.classList.remove("show");
}

window.onclick = function(event){
if(event.target === modal){
modal.classList.remove("show");
}
}