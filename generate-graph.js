// generate-graph.js

const { createCanvas, loadImage } = require('canvas');
const fs = require('fs');

// Параметры цветов на карте проходимости
const WALL_COLOR = [255, 0, 0, 255]; // Красный (стена)
const DOOR_COLOR = [0, 255, 0, 255]; // Зелёный (дверь/проход)
const TOLERANCE = 50; // Допустимое отклонение цвета (0-255) для распознавания цвета

// Функция для проверки, является ли цвет стеной
function isWallColor(color) {
    return Math.abs(color[0] - WALL_COLOR[0]) <= TOLERANCE &&
           Math.abs(color[1] - WALL_COLOR[1]) <= TOLERANCE &&
           Math.abs(color[2] - WALL_COLOR[2]) <= TOLERANCE &&
           Math.abs(color[3] - WALL_COLOR[3]) <= TOLERANCE;
}

// Функция для проверки, является ли цвет дверью
function isDoorColor(color) {
    return Math.abs(color[0] - DOOR_COLOR[0]) <= TOLERANCE &&
           Math.abs(color[1] - DOOR_COLOR[1]) <= TOLERANCE &&
           Math.abs(color[2] - DOOR_COLOR[2]) <= TOLERANCE &&
           Math.abs(color[3] - DOOR_COLOR[3]) <= TOLERANCE;
}

// Функция для получения цвета пикселя
function getPixelColor(imageData, x, y, width, height) {
    // Проверка на границы изображения ДО вычисления индекса
    if (x < 0 || x >= width || y < 0 || y >= height) {
        return null; // За пределами изображения
    }
    const index = (y * width + x) * 4;
    // Проверка, чтобы индекс не вышел за пределы массива данных
    if (index >= imageData.data.length || index < 0) { // ОШИБКА ТУТ: imageData.data.length вместо imageData.length
        console.warn(`Index ${index} out of bounds for imageData.data.length ${imageData.data.length} at (${x}, ${y})`);
        return null; // За пределами массива данных
    }
    return [
        imageData.data[index],
        imageData.data[index + 1],
        imageData.data[index + 2],
        imageData.data[index + 3]
    ];
}

// Функция для создания графа
async function generateGraph() {
    try {
        // Загружаем изображение
        const img = await loadImage('./pic/spaceship-gr.png');
        console.log(`Загружено изображение размером ${img.width}x${img.height}`);

        if (img.width === 0 || img.height === 0) {
            throw new Error('Изображение имеет нулевые размеры');
        }

        const canvas = createCanvas(img.width, img.height);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        // Получаем данные пикселей
        const imageDataObject = ctx.getImageData(0, 0, canvas.width, canvas.height);
        // console.log(`imageDataObject: ${imageDataObject}`); // Проверяем, что объект получен
        // console.log(`imageDataObject.data: ${imageDataObject.data}`); // Проверяем, что свойство data существует
        // console.log(`imageDataObject.data.length: ${imageDataObject.data ? imageDataObject.data.length : 'N/A'}`); // Проверяем длину

        if (!imageDataObject || !imageDataObject.data) {
             throw new Error('Не удалось получить данные пикселей изображения');
        }

        const imageData = imageDataObject.data; // Сохраняем только массив данных

        // Массив для хранения вершин
        const nodes = [];
        // Массив для хранения рёбер
        const edges = [];

        // Шаг сканирования (можно увеличить для ускорения, но потеряем точность)
        const step = 1; // Уменьшите шаг, если хотите больше точек, увеличьте - если меньше (и быстрее)

        // Сканируем изображение по сетке
        for (let y = 0; y < canvas.height; y += step) {
            for (let x = 0; x < canvas.width; x += step) {
                // ПЕРЕДАЁМ imageData.data, а не imageDataObject
                const color = getPixelColor(imageData, x, y, canvas.width, canvas.height);
                if (!color) continue; // Пропускаем точки за пределами изображения (хотя тут не должно быть)
                if (!isWallColor(color)) {
                    // Это проходимая точка (дверь или коридор)
                    const nodeId = `${x},${y}`;
                    nodes.push({
                        id: nodeId,
                        x: x,
                        y: y
                    });

                    // Проверяем соседние точки (вверх, вниз, влево, вправо) для создания рёбер
                    const neighbors = [
                        {dx: 0, dy: -step}, // вверх
                        {dx: 0, dy: step},  // вниз
                        {dx: -step, dy: 0}, // влево
                        {dx: step, dy: 0}   // вправо
                    ];

                    for (const neighbor of neighbors) {
                        const nx = x + neighbor.dx;
                        const ny = y + neighbor.dy;
                        // ПЕРЕДАЁМ imageData.data, а не imageDataObject
                        const neighborColor = getPixelColor(imageData, nx, ny, canvas.width, canvas.height);
                        if (!neighborColor) continue; // Пропускаем точки за пределами изображения
                        if (!isWallColor(neighborColor)) {
                            // Соседняя точка тоже проходима
                            const neighborId = `${nx},${ny}`;
                            // Проверяем, есть ли уже такое ребро (во избежание дубликатов)
                            const edgeExists = edges.some(e => 
                                (e.from === nodeId && e.to === neighborId) || 
                                (e.from === neighborId && e.to === nodeId)
                            );
                            if (!edgeExists) {
                                edges.push({
                                    from: nodeId,
                                    to: neighborId,
                                    weight: step // Вес ребра (можно сделать расстоянием между точками)
                                });
                            }
                        }
                    }
                }
            }
        }

        console.log(`Сгенерировано ${nodes.length} вершин и ${edges.length} рёбер.`);

        // Сохраняем граф в файл
        const graph = {
            nodes: nodes,
            edges: edges
        };

        fs.writeFileSync('./graph.json', JSON.stringify(graph, null, 2));
        console.log('Граф успешно сгенерирован и сохранён в graph.json');

    } catch (err) {
        console.error('Ошибка при генерации графа:', err);
    }
}

// Запускаем генерацию
generateGraph();