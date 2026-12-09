import { HtmlState, Middleware } from '../middleware';

export const prepareHtmlState: Middleware = (ctx, next) => {
    const state = ctx.state;

    state.injectStyle = '{{ @template/style.css }}';

    state.nodeFilters = [
        {
            selector: 'script',
            predicate: (element: HTMLScriptElement) => {
                const src = element.src || '';
                const textContent = element.textContent || '';
                return (
                    src.includes('googlesyndication.com/pagead/') ||
                    textContent.includes('/infinity.js.aspx?') ||
                    /creative.*\/widgets\/v4\/Universal\?/.test(textContent)
                );
            },
        },
        {
            selector: 'iframe',
            predicate: (element: HTMLIFrameElement) => {
                const src = element.src || '';
                return /creative.*\/widgets\/v4\/Universal\?/.test(src);
            },
        },
    ] as HtmlState['nodeFilters'];

    return next();
};
