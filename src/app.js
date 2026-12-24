import express from "express";
import usersRouter from "./routes/users.routes.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";

const app = express();
app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => {
  res.send("¡Hola Mundo!");
}); 

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    env: process.env.STAGE || process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

app.use("/users", usersRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
