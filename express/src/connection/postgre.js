import pg from 'pg';
const { Pool } = pg;

const dbPool = new Pool({
    user: 'postgres',
    password: 'rizafp12',
    host: 'localhost',
    database: 'postgres',
    port: 5432,
});

export default dbPool;
