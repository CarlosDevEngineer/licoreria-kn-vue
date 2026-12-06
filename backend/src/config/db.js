const { Pool } = require("pg");
require("dotenv").config();

const REGIONES = ["oregon", "ohio", "virginia", "frankfurt", "singapore"];
const raw = process.env.DB_URL;

let url;
try {
  url = new URL(raw);
} catch (error) {
  throw new Error("DB_URL inválida");
}

const esHostInterno = /^dpg-[a-z0-9-]+-a$/.test(url.hostname);

let candidatos;
if (esHostInterno) {
  const preferida = process.env.DB_REGION;
  const regiones = preferida
    ? [preferida, ...REGIONES.filter((region) => region !== preferida)]
    : REGIONES;
  candidatos = regiones.map((region) => {
    const externa = new URL(raw);
    externa.hostname = `${externa.hostname}.${region}-postgres.render.com`;
    externa.searchParams.set("sslmode", "require");
    return new Pool({
      connectionString: externa.toString(),
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 8000,
    });
  });
} else {
  candidatos = [
    new Pool({
      connectionString: raw,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
    }),
  ];
}

let poolActivo;
let ultimoError;

async function getPool() {
  if (poolActivo) return poolActivo;

  for (const candidato of candidatos) {
    try {
      await candidato.query("SELECT 1");
      poolActivo = candidato;
      return poolActivo;
    } catch (error) {
      ultimoError = error;
    }
  }

  throw ultimoError || new Error("No se pudo conectar a la base de datos");
}

module.exports = {
  query: (texto, parametros) => getPool().then((pool) => pool.query(texto, parametros)),
  connect: () => getPool().then((pool) => pool.connect()),
};
