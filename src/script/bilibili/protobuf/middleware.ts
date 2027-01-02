import { setupArgumentFactory, Middleware as CoreMiddleware } from '@core/middleware';

export enum BiliVariant {
    UNIVERSAL = 'universal',
    BLUE = 'blue',
    OVERSEAS = 'overseas',
    INTER = 'inter',
    HD2 = 'hd2',
}

export interface State {
    segments?: [number, number][];
    videoDuration?: number;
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
