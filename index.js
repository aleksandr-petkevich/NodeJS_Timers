const express = require("express");
const nunjucks = require("nunjucks");
const { nanoid } = require("nanoid");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const crypto = require('crypto');

const app = express();

nunjucks.configure("views", {
  autoescape: true,
  express: app,
  tags: {
    blockStart: "[%",
    blockEnd: "%]",
    variableStart: "[[",
    variableEnd: "]]",
    commentStart: "[#",
    commentEnd: "#]",
  },
});

app.set("view engine", "njk");

app.use(express.json());
app.use(express.static("public"));

app.use("/api/timers", require("./timers"));

app.use(cookieParser());

const auth = () => async (req, res, next) => {
  if (!req.cookies["sessionId"]) {
    return next();
  }
  const user = await findUserBySessionId(req.cookies["sessionId"]);
  req.user = user;
  req.sessionId = req.cookies["sessionId"];
  next();
};

const adminPassword = "111";

// функция хеширования поролей
const hashing = (secret) => {
  const hash = crypto.createHash('sha256');

  // Обновляем хеш данными (строка, буфер или <ArrayBuffer>)
  hash.update(secret);

  // Возвращаем хеш в виде шестнадцатеричной строки
  return hash.digest('hex');
}

const DB = {
  users: [
    {
      _id: nanoid(),
      username: "111",
      password: hashing(adminPassword),
    },
  ],
  sessions: {},
  timers: [],
};

const findUserByUsername = async (username) => DB.users.find((u) => u.username === username);

const findUserBySessionId = async (sessionId) => {
  const userId = DB.sessions[sessionId];
  if (!userId) {
    return;
  }
  return DB.users.find((u) => u._id === userId);
};

const createSession = async (userId) => {
  const sessionId = nanoid();
  DB.sessions[sessionId] = userId;
  return sessionId;
};

const deliteSession = async (sessionId) => {
  delete DB.sessions[sessionId];
};

app.get("/", auth(), (req, res) => {
  res.render("index", {
    user: req.user,
    authError: req.query.authError === "true" ? "Wrong username or password" : req.query.authError,
  });
});

app.post("/login", bodyParser.urlencoded({ extended: false }), async (req, res) => {
  const { username, password } = req.body;
  const user = await findUserByUsername(username);
  if (!user || user.password !== hashing(password)) {
    return res.redirect("/?authError=true");
  }
  const sessionId = await createSession(user._id);
  res.cookie("sessionId", sessionId, { httpOnly: true }).redirect("/");
  // console.log(hash.update(adminPassword).digest('hex'));
});

app.post("/signup", bodyParser.urlencoded({ extended: false }), async (req, res) => {
  const { username, password } = req.body;
  const user = await findUserByUsername(username);
  const userInfo = {
    _id: nanoid(),
    username: username,
    password: hashing(password),
  };
  if (user) {
    return res.redirect("/?authError=true");
  } else {
    DB.users.push(userInfo);
  }
  const sessionId = await createSession(userInfo.id);
  res.cookie("sessionId", sessionId, { httpOnly: true }).redirect("/");
});

app.get("/logout", auth(), async (req, res) => {
  if (!req.user) {
    return res.redirect("/");
  }
  await deliteSession(req.sessionId);
  res.clearCookie("sessionId").redirect("/");
});

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`  Listening on http://localhost:${port}`);
});
