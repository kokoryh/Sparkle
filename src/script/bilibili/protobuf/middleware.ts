import { setupArgumentFactory, Middleware as CoreMiddleware } from '@core/middleware';

export enum BiliVariant {
    UNIVERSAL = 'universal',
    BLUE = 'blue',
    OVERSEAS = 'overseas',
    INTER = 'inter',
    HD2 = 'hd2',
}

export interface State {
    biliVariant: BiliVariant;
    biliVersion: number;
    isDanmakuAirborneEffective: boolean;
    segments?: [number, number][];
    videoDuration: number;
}

export interface Argument {
    displayUpList: 'auto' | 'show' | 'hide';
    purifyComment: boolean | number;
    bsb: boolean;
    bsbHost: string;
    bsbPolicy: string;
    optimizeCdn: boolean;
    cdnHost: string;
}

export type Middleware = CoreMiddleware<State, Argument>;

export const setupArgument: Middleware = setupArgumentFactory<Argument>(
    {
        displayUpList: 'show',
        purifyComment: true,
        bsb: true,
        bsbHost: 'bsb.prts.cc',
        bsbPolicy: 'DIRECT',
        optimizeCdn: false,
        cdnHost: '',
    },
    { switchKeys: ['bsb', 'optimizeCdn'] }
);

export const parseUserAgent: Middleware = (ctx, next) => {
    ctx.state.biliVariant = BiliVariant.UNIVERSAL;
    ctx.state.biliVersion = 0;
    ctx.state.isDanmakuAirborneEffective = false;

    const ua = ctx.request.headers['user-agent'] || '';
    const match = ua.match(/bili-(?<variant>[^/]+)\/(?<version>\d+)/);
    if (match?.groups) {
        ctx.state.biliVariant = match.groups.variant as BiliVariant;
        ctx.state.biliVersion = Number(match.groups.version);
    }

    if (ctx.state.biliVersion < 91700000) {
        ctx.state.isDanmakuAirborneEffective = true;
    }

    return next();
};

/**
 * @deprecated
 */
export const fixResponseHeaders: Middleware = (ctx, next) => {
    return next().then(() => {
        if (ctx.response.trailers !== undefined) {
            return;
        }

        if (ctx.request.headers['te'] !== 'trailers') {
            return;
        }

        const responseHeaders = ctx.response.headers;
        if (!Object.hasOwn(responseHeaders, 'grpc-status')) {
            ctx.response.headers = { ...responseHeaders, 'grpc-status': '0' };
        }
    });
};
