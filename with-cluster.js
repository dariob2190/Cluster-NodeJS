const cluster = require("cluster");
const totalCPUs = require("os").cpus().length;
const express = require("express");

if (cluster.isMaster) {
  console.log(`Number of CPUs is ${totalCPUs}`);
  console.log(`Master ${process.pid} is running`);

  for (let i = 0; i < totalCPUs; i++) {
    cluster.fork();
  }

  cluster.on("exit", (worker, code, signal) => {
    console.log(`worker ${worker.process.pid} died`);
    cluster.fork();
  });
} else {
  const app = express();
  const port = 3000;
  const limit = 5000000000;

  app.get("/", (req, res) => res.send("Hello World!"));

  app.get("/api/:n", function (req, res) {
    let n = parseInt(req.params.n);
    let count = 0;
    if (n > limit) n = limit;
    for (let i = 0; i <= n; i++) {
      count += i;
    }
    res.send(`Final count is ${count}`);
  });

  app.listen(port, () => {
    console.log(`Worker ${process.pid} started`);
  });
}
