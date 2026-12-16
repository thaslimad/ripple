import { openMongo } from "../mongo.mjs";
import { app } from "../dist/app.js";
const name = process.argv[2];
if (!/^ripple_test_[a-f0-9]{32}$/.test(name) || !process.send)
  throw Error("This helper requires a generated test database.");
const connection = await openMongo("mongodb://127.0.0.1:27017/" + name);
const server = app(connection.store).listen(0, "127.0.0.1", () =>
  process.send(server.address().port),
);
process.once("disconnect", () => server.close(() => connection.close()));
