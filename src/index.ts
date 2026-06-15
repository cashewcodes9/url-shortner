import Fastify from 'fastify';

const app = Fastify();

app.get('/', async() => {
  return { message: 'Hello, World!' };
});

app.listen({ port: 3000 }, (err) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }
});