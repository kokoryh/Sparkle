import { HtmlState, Middleware } from '../middleware';

export const prepareHtmlState: Middleware = (ctx, next) => {
    const state = ctx.state;

    state.injectScript = '{{ @template/script.js }}';

    state.injectStyle = '{{ @template/style.css }}';

    state.nodeFilters = [
        {
            selector: 'script',
            predicate: (element: HTMLScriptElement) => {
                const src = element.src || '';
                const textContent = element.textContent || '';
                return (
                    src.includes('tsyndicate.com') ||
                    textContent.includes('TSOutstreamVideo') ||
                    textContent.includes('htmlAds') ||
                    textContent.includes('upload.mrst.ccwu.cc')
                );
            },
        },
    ] as HtmlState['nodeFilters'];

    return next();
};
