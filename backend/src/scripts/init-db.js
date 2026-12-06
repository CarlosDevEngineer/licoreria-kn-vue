const fs = require("fs");
const path = require("path");
const bcrypt = require("bcrypt");
const { Client } = require("pg");
require("dotenv").config();

const REGIONES = ["oregon", "ohio", "virginia", "frankfurt", "singapore"];
const IGNORABLE = new Set(["42710", "42P07"]);

function getConfigs() {
  let url;
  try {
    url = new URL(process.env.DB_URL);
  } catch (error) {
    throw new Error("DB_URL inválida");
  }

  if (!/^dpg-[a-z0-9-]+-a$/.test(url.hostname)) {
    return [
      {
        connectionString: process.env.DB_URL,
        ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
      },
    ];
  }

  const preferida = process.env.DB_REGION;
  const regiones = preferida
    ? [preferida, ...REGIONES.filter((region) => region !== preferida)]
    : REGIONES;

  return regiones.map((region) => {
    const externa = new URL(process.env.DB_URL);
    externa.hostname = `${externa.hostname}.${region}-postgres.render.com`;
    externa.searchParams.set("sslmode", "require");
    return {
      connectionString: externa.toString(),
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 8000,
    };
  });
}

function splitStatements(sql) {
  const statements = [];
  let actual = "";
  let enDollar = false;
  let enComilla = false;

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    const siguiente = sql[i + 1];

    if (enDollar) {
      actual += ch;
      if (ch === "$" && siguiente === "$") {
        actual += siguiente;
        i += 1;
        enDollar = false;
      }
      continue;
    }

    if (ch === "'") {
      actual += ch;
      if (enComilla && siguiente === "'") {
        actual += siguiente;
        i += 1;
      } else {
        enComilla = !enComilla;
      }
      continue;
    }

    if (!enComilla && ch === "$" && siguiente === "$") {
      actual += ch + siguiente;
      i += 1;
      enDollar = true;
      continue;
    }

    if (!enComilla && ch === ";") {
      statements.push(actual.trim());
      actual = "";
      continue;
    }

    actual += ch;
  }

  if (actual.trim()) statements.push(actual.trim());

  return statements
    .map((statement) => statement.replace(/^\s*--[^\n]*(?:\n|$)/gm, "").trim())
    .filter((statement) => statement && !/^(BEGIN|END|COMMIT)$/i.test(statement));
}

async function inicializar() {
  const sql = fs.readFileSync(path.join(__dirname, "..", "..", "sql", "init.sql"), "utf8");
  const instrucciones = splitStatements(sql);
  let ultimoError;

  for (const config of getConfigs()) {
    const client = new Client(config);
    try {
      await client.connect();
      await client.query("BEGIN");

      for (const instruccion of instrucciones) {
        await client.query("SAVEPOINT init_stmt");
        try {
          await client.query(instruccion);
          await client.query("RELEASE SAVEPOINT init_stmt");
        } catch (error) {
          await client.query("ROLLBACK TO SAVEPOINT init_stmt");
          await client.query("RELEASE SAVEPOINT init_stmt");
          if (!IGNORABLE.has(error.code)) throw error;
        }
      }

      const usuarios = [
        ["Administrador", "Admin", process.env.ADMIN_PASSWORD || "admin", "admin"],
        ["Vendedor", "Vendedor", process.env.VENDEDOR_PASSWORD || "vendedor", "vendedor"],
      ];

      for (const [nombre, username, password, rol] of usuarios) {
        const hash = await bcrypt.hash(password, 10);
        await client.query(
          "INSERT INTO public.usuarios (nombre, username, password_hash, rol) VALUES ($1, $2, $3, $4) ON CONFLICT (username) DO NOTHING",
          [nombre, username, hash, rol]
        );
      }

      await client.query("COMMIT");
      return;
    } catch (error) {
      ultimoError = error;
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        ultimoError = error;
      }
    } finally {
      try {
        await client.end();
      } catch (endError) {
        ultimoError = ultimoError || endError;
      }
    }
  }

  throw ultimoError || new Error("No se pudo inicializar la base de datos");
}

if (require.main === module) {
  inicializar().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { inicializar };
