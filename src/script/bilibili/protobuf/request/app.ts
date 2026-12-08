import { Application } from '@core/application';
import { doneFakeResponse } from '@core/middleware';
import { setupArgument } from '../middleware';
import { router } from './router';

const app = new Application();

app.use(doneFakeResponse).use(setupArgument).use(router.routes()).use(router.notFound());

export { app };
