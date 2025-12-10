// renderer.js

// Получаем элементы
const spaceshipEl = document.getElementById('spaceship');
const sailorEl = document.getElementById('sailor');

// Определяем маршрут моряка
// Сначала определим координаты точек маршрута внутри корабля.
// Для простоты предположим, что маршрут проходит через несколько ключевых точек.
// Эти точки нужно будет рассчитать вручную или автоматически, основываясь на изображении корабля.
// Здесь я сделаю примерный маршрут, который начинается с кормы и идет к носу, обходя стены.

// Функция для получения координат корабля относительно окна
function getSpaceshipRect() {
    return spaceshipEl.getBoundingClientRect();
}

// Примерный маршрут (координаты относительно контейнера корабля)
// Нужно будет подкорректировать под реальное изображение
const routePoints = [
    { x: 0.4, y: 0.8 }, // Корма, левый борт (примерно)
    { x: 0.4, y: 0.6 },
    { x: 0.5, y: 0.6 },
    { x: 0.6, y: 0.6 },
    { x: 0.6, y: 0.4 },
    { x: 0.5, y: 0.4 },
    { x: 0.4, y: 0.4 },
    { x: 0.4, y: 0.2 }, // Нос, левый борт (примерно)
];

// Индекс текущей точки
let currentPointIndex = 0;
// Скорость движения (пикселей в секунду)
const speed = 50;

// Текущие координаты моряка (в процентах от размера корабля)
let sailorX = routePoints[0].x;
let sailorY = routePoints[0].y;

// Последнее время обновления
let lastTime = performance.now();

// Игровой цикл
function gameLoop(now) {
    const dt = (now - lastTime) / 1000; // delta time в секундах
    lastTime = now;

    // Если маршрут закончен, начать заново
    if (currentPointIndex >= routePoints.length) {
        currentPointIndex = 0;
        sailorX = routePoints[0].x;
        sailorY = routePoints[0].y;
    }

    // Получаем размеры корабля
    const rect = getSpaceshipRect();
    const shipWidth = rect.width;
    const shipHeight = rect.height;

    // Целевая точка
    const target = routePoints[currentPointIndex];
    const targetX = target.x * shipWidth;
    const targetY = target.y * shipHeight;

    // Текущая позиция моряка в пикселях
    let currentX = sailorX * shipWidth;
    let currentY = sailorY * shipHeight;

    // Расстояние до цели
    const dx = targetX - currentX;
    const dy = targetY - currentY;
    const distance = Math.sqrt(dx*dx + dy*dy);

    // Если расстояние меньше скорости за шаг, достигли цели
    if (distance < speed * dt) {
        // Достигли цели, переходим к следующей
        currentPointIndex++;
        // Обновляем текущую позицию
        sailorX = target.x;
        sailorY = target.y;
    } else {
        // Движемся к цели
        const nx = dx / distance;
        const ny = dy / distance;
        currentX += nx * speed * dt;
        currentY += ny * speed * dt;
        // Обновляем позицию в процентах
        sailorX = currentX / shipWidth;
        sailorY = currentY / shipHeight;
    }

    // Обновляем позицию моряка в DOM
    // Позиция относительно контейнера корабля
    sailorEl.style.left = `${sailorX * 100}%`;
    sailorEl.style.top = `${sailorY * 100}%`;

    requestAnimationFrame(gameLoop);
}

// Запускаем игру
requestAnimationFrame(gameLoop);