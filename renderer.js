// renderer.js

// Получаем элементы
const spaceshipEl = document.getElementById('spaceship');
const mapLayerEl = document.getElementById('map-layer');
const sailorEl = document.getElementById('sailor');

// Состояние моряка
const sailor = {
    x: 0, // в пикселях
    y: 0, // в пикселях
    targetX: null, // в пикселях
    targetY: null, // в пикселях
    path: [], // массив точек пути {x, y}
    currentPathIndex: 0, // индекс текущей цели в пути
    speed: 50, // пикселей в секунду
    isMoving: false // флаг движения
};

// Граф (будет загружен из файла)
let graph = null;

// Инициализация
async function init() {
    // Загружаем граф из файла
    try {
        const response = await fetch('./graph.json');
        graph = await response.json();
        console.log('Граф загружен:', graph);
    } catch (err) {
        console.error('Ошибка загрузки графа:', err);
        return;
    }

    // Определяем начальную и конечную точки (примерные координаты)
    // Их можно будет подкорректировать
    const startX = Math.round(mapLayerEl.width * 0.4);
    const startY = Math.round(mapLayerEl.height * 0.8); // Корма
    const endX = Math.round(mapLayerEl.width * 0.4);
    const endY = Math.round(mapLayerEl.height * 0.2);   // Нос

    // Находим ближайшие вершины к начальной и конечной точкам
    const startNode = findNearestNode(startX, startY);
    const endNode = findNearestNode(endX, endY);

    if (!startNode || !endNode) {
        console.log('Не удалось найти ближайшие вершины.');
        return;
    }

    // Находим путь
    const path = findPath(startNode.id, endNode.id);

    if (path && path.length > 0) {
        console.log('Путь найден:', path);
        sailor.path = path;
        sailor.x = path[0].x;
        sailor.y = path[0].y;
        sailor.currentPathIndex = 1; // следующая точка в маршруте
        sailor.isMoving = true;
    } else {
        console.log('Путь не найден.');
        sailor.isMoving = false;
    }
}

// ========== Алгоритм A* ==========

// Функция для нахождения ближайшей вершины к заданным координатам
function findNearestNode(x, y) {
    let nearestNode = null;
    let minDistance = Infinity;
    for (const node of graph.nodes) {
        const distance = Math.sqrt((node.x - x) ** 2 + (node.y - y) ** 2);
        if (distance < minDistance) {
            minDistance = distance;
            nearestNode = node;
        }
    }
    return nearestNode;
}

// Функция для получения соседей вершины
function getNeighbors(nodeId) {
    const neighbors = [];
    for (const edge of graph.edges) {
        if (edge.from === nodeId) {
            const neighborNode = graph.nodes.find(n => n.id === edge.to);
            if (neighborNode) {
                neighbors.push({node: neighborNode, weight: edge.weight});
            }
        } else if (edge.to === nodeId) {
            const neighborNode = graph.nodes.find(n => n.id === edge.from);
            if (neighborNode) {
                neighbors.push({node: neighborNode, weight: edge.weight});
            }
        }
    }
    return neighbors;
}

// Эвристическая функция (расстояние Евклида)
function heuristic(a, b) {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

// Основная функция поиска пути
function findPath(startId, endId) {
    const openSet = []; // очередь узлов для рассмотрения
    const closedSet = new Set(); // уже рассмотренные узлы
    const startNode = graph.nodes.find(n => n.id === startId);
    if (!startNode) return null;

    const startG = 0;
    const startH = heuristic(startNode, graph.nodes.find(n => n.id === endId));
    openSet.push({node: startNode, g: startG, h: startH, f: startG + startH, parent: null});

    while (openSet.length > 0) {
        // Находим узел с наименьшим f
        openSet.sort((a, b) => a.f - b.f);
        const currentNode = openSet.shift();
        const currentKey = currentNode.node.id;

        // Если достигли цели, восстанавливаем путь
        if (currentNode.node.id === endId) {
            const path = [];
            let current = currentNode;
            while (current) {
                path.push({x: current.node.x, y: current.node.y});
                current = current.parent;
            }
            return path.reverse();
        }

        // Добавляем в закрытый сет
        closedSet.add(currentKey);

        // Проверяем соседей
        const neighbors = getNeighbors(currentNode.node.id);
        for (const neighbor of neighbors) {
            const neighborKey = neighbor.node.id;

            // Проверяем, не в закрытом ли сете
            if (closedSet.has(neighborKey)) continue;

            // Вычисляем стоимость пути
            const tentativeG = currentNode.g + neighbor.weight;

            // Проверяем, есть ли сосед в открытом сете
            let neighborNodeInOpenSet = openSet.find(n => n.node.id === neighborKey);

            if (!neighborNodeInOpenSet) {
                // Если нет, создаём новый
                const h = heuristic(neighbor.node, graph.nodes.find(n => n.id === endId));
                openSet.push({
                    node: neighbor.node,
                    g: tentativeG,
                    h: h,
                    f: tentativeG + h,
                    parent: currentNode
                });
            } else if (tentativeG < neighborNodeInOpenSet.g) {
                // Если новый путь короче, обновляем
                neighborNodeInOpenSet.g = tentativeG;
                neighborNodeInOpenSet.f = tentativeG + neighborNodeInOpenSet.h;
                neighborNodeInOpenSet.parent = currentNode;
            }
        }
    }

    // Путь не найден
    return null;
}

// ========== Движение моряка ==========

// Последнее время обновления
let lastTime = performance.now();

// Игровой цикл
function gameLoop(now) {
    const dt = (now - lastTime) / 1000; // delta time в секундах
    lastTime = now;

    if (sailor.isMoving && sailor.path.length > 0 && sailor.currentPathIndex < sailor.path.length) {
        const target = sailor.path[sailor.currentPathIndex];

        // Расстояние до цели
        const dx = target.x - sailor.x;
        const dy = target.y - sailor.y;
        const distance = Math.sqrt(dx*dx + dy*dy);

        // Если расстояние меньше скорости за шаг, достигли цели
        if (distance < sailor.speed * dt || distance === 0) {
            // Достигли цели, переходим к следующей точке в маршруте
            sailor.x = target.x;
            sailor.y = target.y;
            sailor.currentPathIndex++;

            // Если маршрут закончен
            if (sailor.currentPathIndex >= sailor.path.length) {
                sailor.isMoving = false;
                console.log("Моряк достиг цели!");
            }
        } else {
            // Движемся к цели
            const nx = dx / distance;
            const ny = dy / distance;
            sailor.x += nx * sailor.speed * dt;
            sailor.y += ny * sailor.speed * dt;
        }
    }

    // Обновляем позицию моряка в DOM (относительно контейнера корабля)
    // Предполагаем, что контейнер корабля и mapLayer имеют одинаковые размеры и позицию
    const rect = mapLayerEl.getBoundingClientRect();
    const leftPercent = ((sailor.x) / rect.width) * 100;
    const topPercent = ((sailor.y) / rect.height) * 100;
    sailorEl.style.left = `${leftPercent}%`;
    sailorEl.style.top = `${topPercent}%`;

    requestAnimationFrame(gameLoop);
}

// Запускаем инициализацию
init().then(() => {
    console.log("Инициализация завершена. Запускаем игровой цикл.");
    // Запускаем игру
    requestAnimationFrame(gameLoop);
}).catch(err => {
    console.error("Ошибка инициализации:", err);
});