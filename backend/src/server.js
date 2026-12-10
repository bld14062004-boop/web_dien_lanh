const app = require('./app');
const { port } = require('./config/env');

app.listen(port, () => console.log(`API chạy tại http://localhost:${port}`));
