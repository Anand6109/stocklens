import { PORT } from './src/config/env.js';
import { connectDb } from './src/config/db.js';
import { createApp } from './src/app.js';

// Connect to MongoDB (users & watchlists)
connectDb();

// Create the Express app and start listening for requests
const app = createApp();
app.listen(PORT, () => console.log(`StockLens Express Backend running on port ${PORT}`));
