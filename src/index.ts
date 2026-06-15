import Fastify from 'fastify';
import { apiRoutes } from './routes/apiRoutes.js';

const app = Fastify();

const start = async() => {
    await apiRoutes(app);
    await app.listen({ port: 3000 }, (err) => {
        if (err) {
            console.error(err);
            process.exit(1);
        }
    });
}

start();