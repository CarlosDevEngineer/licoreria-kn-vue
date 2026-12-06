require("dotenv").config();
const app = require("./app");
const { inicializar } = require("./scripts/init-db");

inicializar()
  .then(() => {
    app.listen(process.env.PORT, () => {
      console.log(`Servidor corriendo en puerto ${process.env.PORT}`);
    });
  })
  .catch((error) => {
    console.error("Error al inicializar la base de datos:", error.message);
    process.exit(1);
  });
