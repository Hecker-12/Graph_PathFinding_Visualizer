// --- Constants & Globals ---
const GRID_CONTAINER = document.getElementById('grid-container');
const ALGORITHM_SELECT = document.getElementById('algorithm-select');
const SPEED_RANGE = document.getElementById('speed-range');
const BTN_VISUALIZE = document.getElementById('btn-visualize');
const BTN_CLEAR_PATH = document.getElementById('btn-clear-path');
const BTN_CLEAR_BOARD = document.getElementById('btn-clear-board');
const BTN_RANDOM_WALLS = document.getElementById('btn-random-walls');

let ROWS = 20;
let COLS = 50;
const NODE_SIZE = 26; // 25px + 1px gap

let START_NODE_ROW = Math.floor(ROWS / 2);
let START_NODE_COL = Math.floor(COLS / 4);
let TARGET_NODE_ROW = Math.floor(ROWS / 2);
let TARGET_NODE_COL = Math.floor((COLS / 4) * 3);

let grid = [];
let isAnimating = false;

// Mouse tracking for drag & drop / drawing
let isDrawingWall = false;
let isDraggingStart = false;
let isDraggingTarget = false;

// --- Initialization ---
function init() {
    calculateGridSize();
    initializeGridState();
    renderGridDOM();
    setupEventListeners();
}

function calculateGridSize() {
    // Calculate how many rows/cols fit in the container
    // Leaving some padding
    const mainContent = document.querySelector('.main-content');
    const width = mainContent.clientWidth - 40; 
    const height = mainContent.clientHeight - 80; // account for legend

    COLS = Math.floor(width / NODE_SIZE);
    ROWS = Math.floor(height / NODE_SIZE);

    // Enforce minimums
    if (COLS < 10) COLS = 10;
    if (ROWS < 10) ROWS = 10;

    START_NODE_ROW = Math.floor(ROWS / 2);
    START_NODE_COL = Math.floor(COLS / 4);
    TARGET_NODE_ROW = Math.floor(ROWS / 2);
    TARGET_NODE_COL = Math.floor((COLS / 4) * 3);
}

function createNodeState(row, col) {
    return {
        row,
        col,
        isStart: row === START_NODE_ROW && col === START_NODE_COL,
        isTarget: row === TARGET_NODE_ROW && col === TARGET_NODE_COL,
        distance: Infinity,
        isVisited: false,
        isWall: false,
        previousNode: null,
        // For A*
        f: Infinity,
        g: Infinity,
        h: Infinity,
    };
}

function initializeGridState() {
    grid = [];
    for (let row = 0; row < ROWS; row++) {
        const currentRow = [];
        for (let col = 0; col < COLS; col++) {
            currentRow.push(createNodeState(row, col));
        }
        grid.push(currentRow);
    }
}

function renderGridDOM() {
    GRID_CONTAINER.innerHTML = '';
    GRID_CONTAINER.style.gridTemplateColumns = `repeat(${COLS}, 25px)`;
    GRID_CONTAINER.style.gridTemplateRows = `repeat(${ROWS}, 25px)`;

    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const node = grid[row][col];
            const nodeElement = document.createElement('div');
            nodeElement.id = `node-${row}-${col}`;
            nodeElement.className = 'node';
            if (node.isStart) nodeElement.classList.add('node-start');
            if (node.isTarget) nodeElement.classList.add('node-target');
            
            // Event listeners for drawing / dragging
            nodeElement.addEventListener('mousedown', () => handleMouseDown(row, col));
            nodeElement.addEventListener('mouseenter', () => handleMouseEnter(row, col));
            nodeElement.addEventListener('mouseup', () => handleMouseUp());

            GRID_CONTAINER.appendChild(nodeElement);
        }
    }
}

// --- Interaction Logic ---
function handleMouseDown(row, col) {
    if (isAnimating) return;
    const node = grid[row][col];
    if (node.isStart) {
        isDraggingStart = true;
    } else if (node.isTarget) {
        isDraggingTarget = true;
    } else {
        isDrawingWall = true;
        toggleWall(row, col);
    }
}

function handleMouseEnter(row, col) {
    if (isAnimating) return;
    if (isDraggingStart) {
        moveStartNode(row, col);
    } else if (isDraggingTarget) {
        moveTargetNode(row, col);
    } else if (isDrawingWall) {
        toggleWall(row, col);
    }
}

function handleMouseUp() {
    if (isAnimating) return;
    isDrawingWall = false;
    isDraggingStart = false;
    isDraggingTarget = false;
}

// To handle mouse up outside the grid
document.addEventListener('mouseup', handleMouseUp);

function toggleWall(row, col) {
    const node = grid[row][col];
    if (node.isStart || node.isTarget) return;
    
    node.isWall = !node.isWall;
    const nodeElement = document.getElementById(`node-${row}-${col}`);
    if (node.isWall) {
        nodeElement.classList.add('node-wall');
    } else {
        nodeElement.classList.remove('node-wall');
    }
}

function moveStartNode(row, col) {
    const node = grid[row][col];
    if (node.isTarget || node.isWall) return;

    // Remove old start
    grid[START_NODE_ROW][START_NODE_COL].isStart = false;
    document.getElementById(`node-${START_NODE_ROW}-${START_NODE_COL}`).classList.remove('node-start');

    // Set new start
    START_NODE_ROW = row;
    START_NODE_COL = col;
    node.isStart = true;
    document.getElementById(`node-${row}-${col}`).classList.add('node-start');
}

function moveTargetNode(row, col) {
    const node = grid[row][col];
    if (node.isStart || node.isWall) return;

    // Remove old target
    grid[TARGET_NODE_ROW][TARGET_NODE_COL].isTarget = false;
    document.getElementById(`node-${TARGET_NODE_ROW}-${TARGET_NODE_COL}`).classList.remove('node-target');

    // Set new target
    TARGET_NODE_ROW = row;
    TARGET_NODE_COL = col;
    node.isTarget = true;
    document.getElementById(`node-${row}-${col}`).classList.add('node-target');
}

// --- Algorithms ---

function getNeighbors(node, grid) {
    const neighbors = [];
    const { row, col } = node;
    if (row > 0) neighbors.push(grid[row - 1][col]);
    if (row < ROWS - 1) neighbors.push(grid[row + 1][col]);
    if (col > 0) neighbors.push(grid[row][col - 1]);
    if (col < COLS - 1) neighbors.push(grid[row][col + 1]);
    return neighbors.filter(neighbor => !neighbor.isVisited && !neighbor.isWall);
}

function getNodesInShortestPathOrder(targetNode) {
    const nodesInShortestPathOrder = [];
    let currentNode = targetNode;
    while (currentNode !== null) {
        nodesInShortestPathOrder.unshift(currentNode);
        currentNode = currentNode.previousNode;
    }
    return nodesInShortestPathOrder;
}

function dijkstra(grid, startNode, targetNode) {
    const visitedNodesInOrder = [];
    startNode.distance = 0;
    const unvisitedNodes = getAllNodes(grid);

    while (!!unvisitedNodes.length) {
        sortNodesByDistance(unvisitedNodes);
        const closestNode = unvisitedNodes.shift();
        
        // If trapped
        if (closestNode.distance === Infinity) return visitedNodesInOrder;
        
        closestNode.isVisited = true;
        if (!closestNode.isStart && !closestNode.isTarget) {
            visitedNodesInOrder.push(closestNode);
        }

        if (closestNode === targetNode) return visitedNodesInOrder;
        
        updateUnvisitedNeighbors(closestNode, grid);
    }
    return visitedNodesInOrder;
}

function sortNodesByDistance(unvisitedNodes) {
    unvisitedNodes.sort((nodeA, nodeB) => nodeA.distance - nodeB.distance);
}

function updateUnvisitedNeighbors(node, grid) {
    const unvisitedNeighbors = getNeighbors(node, grid);
    for (const neighbor of unvisitedNeighbors) {
        neighbor.distance = node.distance + 1;
        neighbor.previousNode = node;
    }
}

function getAllNodes(grid) {
    const nodes = [];
    for (const row of grid) {
        for (const node of row) {
            nodes.push(node);
        }
    }
    return nodes;
}

function bfs(grid, startNode, targetNode) {
    const visitedNodesInOrder = [];
    const queue = [startNode];
    startNode.isVisited = true;

    while (queue.length) {
        const currentNode = queue.shift();
        
        if (!currentNode.isStart && !currentNode.isTarget) {
            visitedNodesInOrder.push(currentNode);
        }

        if (currentNode === targetNode) return visitedNodesInOrder;

        const unvisitedNeighbors = getNeighbors(currentNode, grid);
        for (const neighbor of unvisitedNeighbors) {
            neighbor.isVisited = true;
            neighbor.previousNode = currentNode;
            queue.push(neighbor);
        }
    }
    return visitedNodesInOrder;
}

function dfs(grid, startNode, targetNode) {
    const visitedNodesInOrder = [];
    const stack = [startNode];

    while (stack.length) {
        const currentNode = stack.pop();
        
        if (currentNode.isVisited) continue;
        currentNode.isVisited = true;
        
        if (!currentNode.isStart && !currentNode.isTarget) {
            visitedNodesInOrder.push(currentNode);
        }

        if (currentNode === targetNode) return visitedNodesInOrder;

        const unvisitedNeighbors = getNeighbors(currentNode, grid);
        // Reverse so it goes deeper correctly
        unvisitedNeighbors.reverse();
        for (const neighbor of unvisitedNeighbors) {
            neighbor.previousNode = currentNode;
            stack.push(neighbor);
        }
    }
    return visitedNodesInOrder;
}

function aStar(grid, startNode, targetNode) {
    const visitedNodesInOrder = [];
    startNode.g = 0;
    startNode.f = heuristic(startNode, targetNode);
    const openSet = [startNode];

    while (openSet.length > 0) {
        // Find node with lowest f score
        openSet.sort((a, b) => a.f - b.f);
        const currentNode = openSet.shift();
        
        currentNode.isVisited = true;
        
        if (!currentNode.isStart && !currentNode.isTarget) {
            visitedNodesInOrder.push(currentNode);
        }

        if (currentNode === targetNode) return visitedNodesInOrder;

        const neighbors = getNeighbors(currentNode, grid);
        for (const neighbor of neighbors) {
            const tentativeG = currentNode.g + 1; // Assuming weight 1
            if (tentativeG < neighbor.g) {
                neighbor.previousNode = currentNode;
                neighbor.g = tentativeG;
                neighbor.h = heuristic(neighbor, targetNode);
                neighbor.f = neighbor.g + neighbor.h;
                if (!openSet.includes(neighbor)) {
                    openSet.push(neighbor);
                }
            }
        }
    }
    return visitedNodesInOrder;
}

function heuristic(nodeA, nodeB) {
    // Manhattan distance
    return Math.abs(nodeA.row - nodeB.row) + Math.abs(nodeA.col - nodeB.col);
}

// --- Animation Engine ---
function getAnimationSpeed() {
    // Range is 1-100. Lower value means slower. Max value (100) -> 1ms. Min value (1) -> 50ms.
    const val = parseInt(SPEED_RANGE.value);
    return Math.max(1, 100 - val);
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function animateAlgorithms(visitedNodesInOrder, nodesInShortestPathOrder) {
    isAnimating = true;
    toggleControls(true);

    const speed = getAnimationSpeed();

    // Animate visited nodes
    for (let i = 0; i < visitedNodesInOrder.length; i++) {
        const node = visitedNodesInOrder[i];
        const nodeEl = document.getElementById(`node-${node.row}-${node.col}`);
        nodeEl.classList.add('node-visited');
        // Group updates to avoid too much blocking, wait occasionally
        if (i % 2 === 0 || speed > 10) {
             await sleep(speed);
        }
    }

    // Delay before path drawing
    await sleep(200);

    // Animate shortest path
    if (nodesInShortestPathOrder.length > 1 && nodesInShortestPathOrder[nodesInShortestPathOrder.length-1].isTarget) {
        for (let i = 1; i < nodesInShortestPathOrder.length - 1; i++) {
            const node = nodesInShortestPathOrder[i];
            const nodeEl = document.getElementById(`node-${node.row}-${node.col}`);
            nodeEl.classList.remove('node-visited'); // remove visited to trigger new animation cleanly
            
            // force reflow to restart animation if needed
            void nodeEl.offsetWidth; 
            
            nodeEl.classList.add('node-path');
            await sleep(Math.max(10, speed * 2)); // Path draws slightly slower
        }
    }

    isAnimating = false;
    toggleControls(false);
}

function toggleControls(disabled) {
    ALGORITHM_SELECT.disabled = disabled;
    SPEED_RANGE.disabled = disabled;
    BTN_VISUALIZE.disabled = disabled;
    BTN_CLEAR_PATH.disabled = disabled;
    BTN_CLEAR_BOARD.disabled = disabled;
    BTN_RANDOM_WALLS.disabled = disabled;
}

// --- UI Controls ---
function resetGridState(keepWalls = false) {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const node = grid[row][col];
            node.distance = Infinity;
            node.isVisited = false;
            node.previousNode = null;
            node.f = Infinity;
            node.g = Infinity;
            node.h = Infinity;
            
            if (!keepWalls) {
                node.isWall = false;
            }

            const nodeEl = document.getElementById(`node-${row}-${col}`);
            nodeEl.classList.remove('node-visited', 'node-path');
            if (!keepWalls) {
                nodeEl.classList.remove('node-wall');
            }
        }
    }
}

function handleVisualize() {
    if (isAnimating) return;
    resetGridState(true); // Clear previous path but keep walls
    
    const startNode = grid[START_NODE_ROW][START_NODE_COL];
    const targetNode = grid[TARGET_NODE_ROW][TARGET_NODE_COL];
    const algorithm = ALGORITHM_SELECT.value;
    
    let visitedNodesInOrder = [];
    
    switch(algorithm) {
        case 'dijkstra':
            visitedNodesInOrder = dijkstra(grid, startNode, targetNode);
            break;
        case 'astar':
            visitedNodesInOrder = aStar(grid, startNode, targetNode);
            break;
        case 'bfs':
            visitedNodesInOrder = bfs(grid, startNode, targetNode);
            break;
        case 'dfs':
            visitedNodesInOrder = dfs(grid, startNode, targetNode);
            break;
    }
    
    const nodesInShortestPathOrder = getNodesInShortestPathOrder(targetNode);
    animateAlgorithms(visitedNodesInOrder, nodesInShortestPathOrder);
}

function handleRandomWalls() {
    if (isAnimating) return;
    resetGridState(false);
    
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const node = grid[row][col];
            if (!node.isStart && !node.isTarget) {
                // 30% chance to be a wall
                if (Math.random() < 0.3) {
                    node.isWall = true;
                    document.getElementById(`node-${row}-${col}`).classList.add('node-wall');
                }
            }
        }
    }
}

function setupEventListeners() {
    BTN_VISUALIZE.addEventListener('click', handleVisualize);
    
    BTN_CLEAR_PATH.addEventListener('click', () => {
        if (!isAnimating) resetGridState(true);
    });
    
    BTN_CLEAR_BOARD.addEventListener('click', () => {
        if (!isAnimating) resetGridState(false);
    });
    
    BTN_RANDOM_WALLS.addEventListener('click', handleRandomWalls);
    
    // Handle window resize (optional, but good for resetting if extremely broken)
    window.addEventListener('resize', () => {
        if (isAnimating) return;
        // To be safe, we could re-init on resize, but it clears the board.
        // Let's just do it if they resize significantly.
        // For now, we will leave it to avoid losing user's drawn walls on minor resizes.
    });
}

// Start app
window.onload = init;
