import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';
const { app, paths } = createApp();

app.listen(PORT, HOST, () => {
  console.log(`Homework app server listening on http://${HOST}:${PORT}`);
  console.log(`Data file: ${paths.dataFilePath}`);
  console.log(`Upload dir: ${paths.uploadDir}`);
});
