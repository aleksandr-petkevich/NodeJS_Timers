const express = require("express");
const pick = require("lodash/pick");
const { nanoid } = require("nanoid");

const router = express.Router();

// Начальный массив таймеров
const timers = [
  {
    start: Date.now(),
    description: "Timer 1",
    progress: 5000,
    isActive: "true",
    id: nanoid(),
  },
  {
    start: Date.now() - 5000,
    end: Date.now() - 3000,
    duration: 2000,
    description: "Timer 0",
    isActive: "false",
    id: nanoid(),
  },
];

// обновление таймера

let newTime = {};
let timeInterval = 500;

function updateTime() {
  newTime.currentTime = new Date();
  newTime.interval = timeInterval;
  timers.forEach((elem) => {
    if (elem.isActive === "true") {
      elem.progress = elem.progress + newTime.interval;
    }
  });
}

// Start the interval when the application starts
const intervalId = setInterval(updateTime, timeInterval); // Run every 0.5 seconds

// Graceful shutdown: clear the interval when the server closes
process.on("SIGINT", () => {
  console.log("Clearing interval and shutting down...");
  clearInterval(intervalId);
  process.exit();
});

// Graceful shutdown: clear the interval when the server closes
process.on("SIGINT", () => {
  console.log("Clearing interval and shutting down...");
  clearInterval(intervalId);
  process.exit();
});

// Обработка запросов таймеров: активны, не активные, все
router.get("/", async (req, res) => {
  const result = timers.filter((obj) => Object.keys(req.query).every((key) => obj[key] === req.query[key]));
  res.json(result);
});

// возвращаем таймер с определенным id
router.get("/:id", async (req, res) => {
  const id = req.params.id;
  const o = timers.find((o) => o.id === id);
  if (!o) {
    res.status(404).send(`Unknown timer with id: ${id}`);
  } else {
    res.json(o);
  }
});

// Создание новых таймеров
router.post("/", async (req, res) => {
  const id = nanoid();
  const timerName = pick(req.body, "description");
  const initialTime = Date.now();
  let newTimer = {
    start: initialTime,
    description: timerName.description,
    progress: 1000,
    isActive: "true",
    id: id,
  };
  timers.push(newTimer);
  res.header("Location", `${req.protocol};//${req.hostname}/api/timers/${id}`).status(201).send(timerName);
});

//Остановка таймера
router.post(`/:id/stop`, async (req, res) => {
  const id = req.params.id;

  const stopTime = Date.now();
  const o = timers.find((o) => o.id === id);
  let newData = {
    end: stopTime,
    duration: stopTime - o.start,
    isActive: "false",
  };
  if (!o) {
    res.status(404).send(`Unknown timer with id: ${id}`);
  } else {
    Object.assign(o, newData);
    res.header("Location", `${req.protocol};//${req.hostname}/api/timers/${id}`).status(201).send(JSON.stringify(id));
  }
});

module.exports = router;
