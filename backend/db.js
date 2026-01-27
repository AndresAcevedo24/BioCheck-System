const sql = require("mssql/msnodesqlv8");

const config = {
  server: "localhost",
  database: "smartaccess_db",
  options: {
    trustedConnection: true,   
    trustServerCertificate: true
  }
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log("Conexión hacia la base de datos exitosa");
    return pool;
  })
  .catch(err => {
    console.error("Error durante conexión hacia la base de datos:", err);
  });

module.exports = {
  sql,
  poolPromise
};
