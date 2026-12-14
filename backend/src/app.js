const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(helmet());                                  // security headers
app.use(cors({ origin: env.clientUrl }));           // only our React app may call us
app.use(express.json({ limit: '1mb' }));            // read JSON request bodies
if (env.nodeEnv === 'development') app.use(morgan('dev')); // request logging

app.use('/api', routes);

app.use(notFound);      // must come after all routes
app.use(errorHandler);  // must be the very last

module.exports = app;