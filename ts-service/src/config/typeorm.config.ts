import "dotenv/config";
import { DataSource } from "typeorm";
import { getTypeOrmOptions } from "./typeorm.options";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is not set.");
}

const dataSource = new DataSource(getTypeOrmOptions(databaseUrl));

export default dataSource;
